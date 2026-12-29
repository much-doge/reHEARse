import { queueMiko } from "@/adapters/feedback/ask-miko-jobs";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { PoolClient } from "pg";

import { getPool } from "@/adapters/db/client";
import { attemptMatchesAssignmentScope, completesAfterSection, listeningAudioCompleted, listeningAudioPositionAllowed } from "../application/diagnostic-delivery";
import { effectiveDiagnosticResult, type CompletedSectionReset, type FullDiagnosticResult } from "../application/diagnostic-effective-result";
import { convertedTotalRange, projectMissingScoreConversions, resolvedSectionScore, type ScoreConversionEvidence, type ScoreConversionTable } from "../application/diagnostic-scoring";
import { diagnosticPackage, diagnosticPackagePath, type DiagnosticPackageDescriptor } from "../application/diagnostic-package";
import { AskMikoProviderError, type AskMikoMessageRole, type AskMikoProvider, type AskMikoProviderTurn, type AskMikoQuestionContext } from "@/application/ask-miko";

import { listeningTimelineV1 } from "../application/listening-landmarks";
import { advancePlayback, initialPlayback, playbackAnswerAllowed, type PlaybackCommand, type PlaybackConfig, type PlaybackSession } from "../application/listening-session";

const defaultPackageCode = "ets-volume3-practice-test-a";
export type DiagnosticSection = "listening" | "structure" | "reading";
type Section = DiagnosticSection;
type Choice = "A" | "B" | "C" | "D";
type Keys = Record<Section, Choice[]>;
type StandardItem = { number: number; prompt: string; options: Record<Choice, string>; sourcePage: number; part?: "A" | "B" | "C" };
type ErrorItem = { number: number; prompt?: string; exactTokenSpacing?: boolean; tokens: Array<{ text: string; choice?: Choice }>; options: Record<Choice, string>; sourcePage: number };
type Passage = { id: string; questions: [number, number]; sourcePage: number; lines: Array<{ text: string; line: number | null; paragraphStart: boolean }> };
type ItemPackage = { listening: StandardItem[]; structure: { completion: StandardItem[]; errorIdentification: ErrorItem[] }; reading: { passages: Passage[]; questions: StandardItem[] } };
type ListeningMapItem = {
  question: number;
  groupId: string;
  groupType: "question" | "conversation" | "talk";
  questionAudioStartMs: number;
  spokenQuestionClipStartMs?: number;
  sharedEndMs?: number;
  questionAudioEndMs: number;
  contextStartMs: number;
  answerWindowStartMs: number;
  answerWindowEndMs: number;
};
type ListeningTranscriptFile = {
  source: { kind: string; label: string; note: string; location?: string; url?: string };
  groups: Array<{ id: string; type: "question" | "conversation" | "talk"; questions: [number, number]; segments: Array<{ speaker: string; text: string }> }>;
  questions: Array<{ question: number; groupId: string; questionCue: string }>;
};

export type AskMikoVisibleMessage = { messageId: string; clientMessageId?: string; messageRole: Exclude<AskMikoMessageRole, "visitor">; messageText: string; createdAt: string };
export type AskMikoConversationView = { conversationId: string; packageVersion: number; messages: AskMikoVisibleMessage[] };
export type AskMikoTeacherConversationView = AskMikoConversationView & { lastLearnerReadAt: string | null };

function visibleAskMikoMessage(row: Record<string, unknown>): AskMikoVisibleMessage {
  return { messageId: String(row.id), ...(row.client_message_id ? { clientMessageId: String(row.client_message_id) } : {}), messageRole: row.message_role as AskMikoVisibleMessage["messageRole"], messageText: String(row.message_text), createdAt: new Date(String(row.created_at)).toISOString() };
}

function pendingAskMikoLearnerIndex(messages: AskMikoVisibleMessage[]) {
  let lastAskMikoIndex = -1;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].messageRole === "ask_miko") { lastAskMikoIndex = index; break; }
  }
  for (let index = messages.length - 1; index > lastAskMikoIndex; index -= 1) {
    if (messages[index].messageRole === "learner") return index;
  }
  return -1;
}

async function askMikoQuestionContext(actorId: string, attemptId: string, sectionValue: string, questionValue: number): Promise<AskMikoQuestionContext | null> {
  if (!(sectionValue === "listening" || sectionValue === "structure" || sectionValue === "reading") || !Number.isInteger(questionValue)) return null;
  const section = sectionValue as Section;
  const questionNumber = questionValue;
  const attempt = await diagnosticAttempt(actorId, attemptId);
  if (!attempt || attempt.status !== "completed" || !validQuestion(section, questionNumber, String(attempt.resource_code))) return null;
  const hashes = await pinnedPackageHashes(String(attempt.resource_code));
  if (hashes.version !== Number(attempt.package_version) || hashes.contentHash !== attempt.content_hash || hashes.answerKeyHash !== attempt.answer_key_hash) return null;
  if (Array.isArray(attempt.selected_questions) && !attempt.selected_questions.map(Number).includes(questionNumber)) return null;
  const result = await getPool().query("SELECT result_data FROM protefl_diagnostic_result WHERE attempt_id=$1", [attemptId]);
  const review = (result.rows[0]?.result_data?.review ?? []).find((item: { section: string; question: number }) => item.section === section && Number(item.question) === questionNumber) as { selected: Choice | null; correct: boolean } | undefined;
  if (!review || review.correct) return null;
  const code = String(attempt.resource_code);
  const descriptor = packageDescriptor(code);
  const [content, keyFile] = await Promise.all([
    packageJson<ItemPackage>(code, descriptor.files.questions),
    packageJson<{ sections: Keys }>(code, descriptor.files.answerKey),
  ]);
  let item: StandardItem | ErrorItem;
  let sourceContext: string | null = null;
  let underlinedTextByOption: Partial<Record<Choice, string>> | undefined;
  if (section === "listening") {
    item = content.listening[questionNumber - 1];
    const transcriptFile = await packageJson<ListeningTranscriptFile>(code, descriptor.files.teacherTranscript);
    const transcriptQuestion = transcriptFile.questions.find((entry) => entry.question === questionNumber);
    const transcriptGroup = transcriptQuestion ? transcriptFile.groups.find((entry) => entry.id === transcriptQuestion.groupId) : null;
    if (!transcriptQuestion || !transcriptGroup) return null;
    sourceContext = transcriptGroup.segments.map((segment) => `${segment.speaker}: ${segment.text}`).join("\n") + `\nQuestion cue: ${transcriptQuestion.questionCue}`;
    if (attempt.show_listening_question_text === false) item = { ...item, prompt: "" };
  } else if (section === "structure") {
    item = questionNumber <= 15 ? content.structure.completion[questionNumber - 1] : content.structure.errorIdentification[questionNumber - 16];
    if (questionNumber > 15) {
      const errorItem = item as ErrorItem;
      const phrases: Partial<Record<Choice, string>> = {};
      for (const token of errorItem.tokens) {
        if (token.choice) phrases[token.choice] = (phrases[token.choice] ?? "") + (errorItem.exactTokenSpacing ? "" : " ") + token.text;
      }
      underlinedTextByOption = Object.fromEntries(Object.entries(phrases).map(([choice, text]) => [choice, text?.trim()])) as Partial<Record<Choice, string>>;
    }
  } else {
    item = content.reading.questions[questionNumber - 1];
    const passage = content.reading.passages.find((candidate) => questionNumber >= candidate.questions[0] && questionNumber <= candidate.questions[1]);
    sourceContext = passage?.lines.map((line) => line.text).join("\n") ?? null;
  }
  const correctOptionLetter = keyFile.sections[section][questionNumber - 1];
  if (!item || !correctOptionLetter) return null;
  const questionText = "prompt" in item && item.prompt
    ? item.prompt
    : "tokens" in item
      ? item.tokens.map((token) => token.text).join(item.exactTokenSpacing ? "" : " ")
      : item.prompt;
  return {
    section, questionNumber, responseOutcome: review.selected ? "incorrect" : "omitted", questionText, sourceContext, options: item.options, underlinedTextByOption,
    selectedOptionLetter: review.selected,
    selectedOptionText: review.selected ? item.options[review.selected] : null,
    correctOptionLetter, correctOptionText: item.options[correctOptionLetter],
  };
}

async function loadAskMikoConversation(conversationId: string, packageVersion: number, client?: PoolClient): Promise<AskMikoConversationView> {
  const result = await (client ?? getPool()).query("SELECT id,client_message_id,message_role,message_text,created_at FROM ask_miko_conversation_message WHERE conversation_id=$1 ORDER BY sequence_number", [conversationId]);
  return { conversationId, packageVersion, messages: result.rows.map(visibleAskMikoMessage) };
}

export async function readAskMikoConversation(actorId: string, attemptId: string, section: string, questionNumber: number) {
  const context = await askMikoQuestionContext(actorId, attemptId, section, questionNumber);
  if (!context) return null;
  const attempt = await diagnosticAttempt(actorId, attemptId);
  if (!attempt) return null;
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
    `SELECT c.id,c.package_version FROM ask_miko_question_conversation c
      JOIN protefl_diagnostic_attempt d ON d.id=c.attempt_id
      JOIN protefl_resource_assignment a ON a.id=d.assignment_id
     WHERE c.attempt_id=$1 AND c.section=$2 AND c.question_number=$3 AND d.actor_id=$4
       AND d.status='completed' AND d.archived_at IS NULL AND a.actor_id=$4 AND a.revoked_at IS NULL
       AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())
     FOR UPDATE OF c`,
    [attemptId, section, questionNumber, actorId],
  );
    if (!result.rows[0]) {
      await client.query("COMMIT");
      return { conversationId: null, packageVersion: Number(attempt.package_version), messages: [] };
    }
    const conversation = await loadAskMikoConversation(String(result.rows[0].id), Number(result.rows[0].package_version), client);
    await client.query("UPDATE ask_miko_question_conversation SET last_learner_read_at=clock_timestamp() WHERE id=$1", [result.rows[0].id]);
    await client.query("COMMIT");
    const pendingIndex = pendingAskMikoLearnerIndex(conversation.messages);
    const pendingMessage = pendingIndex >= 0 ? conversation.messages[pendingIndex] : null;
    return pendingMessage ? { ...conversation, retryMessageId: pendingMessage.messageId } : conversation;
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

async function teacherAskMikoAttempt(staffActorId: string, staffRole: "teacher" | "admin", resourceId: string, candidateActorId: string, attemptId: string, section: string, questionNumber: number) {
  if (!(section === "listening" || section === "structure" || section === "reading") || !Number.isInteger(questionNumber)) return null;
  const result = await getPool().query(
    `SELECT d.package_version,dr.result_data
       FROM protefl_diagnostic_attempt d
       JOIN protefl_resource r ON r.id=d.resource_id
       JOIN protefl_resource_assignment a ON a.id=d.assignment_id
       JOIN protefl_diagnostic_result dr ON dr.attempt_id=d.id
      WHERE d.id=$1 AND d.resource_id=$2 AND d.actor_id=$3 AND d.status='completed'
        AND d.archived_at IS NULL AND r.kind='diagnostic_package'
        AND a.revoked_at IS NULL AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())
        AND a.assigned_by=$4 AND ($5 IN ('teacher','admin'))`,
    [attemptId, resourceId, candidateActorId, staffActorId, staffRole],
  );
  const attempt = result.rows[0];
  const review = attempt?.result_data?.review?.find((item: { section: string; question: number }) => item.section === section && Number(item.question) === questionNumber);
  return review && !review.correct ? { packageVersion: Number(attempt.package_version) } : null;
}

export type TeacherAskMikoTopic = {
  conversationId: string;
  resourceId: string;
  candidateActorId: string;
  candidateName: string;
  attemptId: string;
  attemptNumber: number;
  packageTitle: string;
  packageCode: string;
  packageVersion: number;
  section: "listening" | "structure" | "reading";
  questionNumber: number;
  lastActivity: string;
  lastRole: "learner" | "teacher" | "ask_miko";
};

export async function listTeacherAskMikoTopics(staffActorId: string, order: "latest" | "oldest", page: number, attemptId?: string) {
  const pageSize = 20;
  const direction = order === "oldest" ? "ASC" : "DESC";
  const { rows } = await getPool().query(
    `SELECT c.id AS conversation_id,d.resource_id,d.actor_id,u.display_name,
       d.id AS attempt_id,d.attempt_number,r.title,
       protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS package_code,
       c.package_version,c.section,c.question_number,latest.created_at,latest.message_role
     FROM ask_miko_question_conversation c
     JOIN protefl_diagnostic_attempt d ON d.id=c.attempt_id
     JOIN protefl_resource_assignment a ON a.id=d.assignment_id
     JOIN protefl_resource r ON r.id=d.resource_id
     JOIN app_user u ON u.id=d.actor_id
     JOIN LATERAL (
       SELECT m.created_at,m.message_role FROM ask_miko_conversation_message m
       WHERE m.conversation_id=c.id ORDER BY m.sequence_number DESC LIMIT 1
     ) latest ON true
     WHERE a.assigned_by=$1 AND a.revoked_at IS NULL
       AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())
       AND d.status='completed' AND d.archived_at IS NULL AND r.kind='diagnostic_package'
       AND EXISTS (SELECT 1 FROM ask_miko_conversation_message m WHERE m.conversation_id=c.id AND m.message_role='learner')
       AND ($4::uuid IS NULL OR d.id=$4)
     ORDER BY latest.created_at ${direction},c.id ${direction}
     LIMIT $2 OFFSET $3`,
    [staffActorId, pageSize + 1, (page - 1) * pageSize, attemptId ?? null],
  );
  const topics: TeacherAskMikoTopic[] = rows.slice(0, pageSize).map(row => ({
    conversationId: row.conversation_id, resourceId: row.resource_id, candidateActorId: row.actor_id,
    candidateName: row.display_name, attemptId: row.attempt_id, attemptNumber: row.attempt_number,
    packageTitle: row.title, packageCode: row.package_code, packageVersion: row.package_version,
    section: row.section, questionNumber: row.question_number,
    lastActivity: new Date(row.created_at).toISOString(), lastRole: row.message_role,
  }));
  return { topics, hasNext: rows.length > pageSize };
}

export async function readTeacherAskMikoConversation(staffActorId: string, staffRole: "teacher" | "admin", resourceId: string, candidateActorId: string, attemptId: string, section: string, questionNumber: number): Promise<AskMikoTeacherConversationView | null> {
  const authorized = await teacherAskMikoAttempt(staffActorId, staffRole, resourceId, candidateActorId, attemptId, section, questionNumber);
  if (!authorized) return null;
  const result = await getPool().query(
    `SELECT id,package_version,last_learner_read_at FROM ask_miko_question_conversation
      WHERE attempt_id=$1 AND section=$2 AND question_number=$3`, [attemptId, section, questionNumber],
  );
  if (!result.rows[0]) return { conversationId: "", packageVersion: authorized.packageVersion, messages: [], lastLearnerReadAt: null };
  const conversation = await loadAskMikoConversation(String(result.rows[0].id), Number(result.rows[0].package_version));
  return { ...conversation, lastLearnerReadAt: result.rows[0].last_learner_read_at ? new Date(result.rows[0].last_learner_read_at).toISOString() : null };
}

export async function appendTeacherAskMikoMessage(staffActorId: string, staffRole: "teacher" | "admin", resourceId: string, candidateActorId: string, attemptId: string, section: string, questionNumber: number, messageText: string, clientMessageId: string) {
  const authorized = await teacherAskMikoAttempt(staffActorId, staffRole, resourceId, candidateActorId, attemptId, section, questionNumber);
  if (!authorized) throw new Error("question_unavailable");
  const client = await getPool().connect();
  let conversationId = "";
  try {
    await client.query("BEGIN");
    const locked = await client.query(
      `SELECT d.package_version FROM protefl_diagnostic_attempt d
        JOIN protefl_resource_assignment a ON a.id=d.assignment_id
       WHERE d.id=$1 AND d.resource_id=$2 AND d.actor_id=$3 AND d.status='completed' AND d.archived_at IS NULL
         AND a.revoked_at IS NULL AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now()) AND a.assigned_by=$4
       FOR UPDATE OF d`, [attemptId, resourceId, candidateActorId, staffActorId],
    );
    if (!locked.rowCount) throw new Error("question_unavailable");
    await client.query(
      `INSERT INTO ask_miko_question_conversation(attempt_id,section,question_number,package_version,course_profile_id)
       VALUES($1,$2,$3,$4,'toefl_itp_level_1') ON CONFLICT(attempt_id,section,question_number) DO NOTHING`,
      [attemptId, section, questionNumber, Number(locked.rows[0].package_version)],
    );
    const conversation = await client.query(
      "SELECT id FROM ask_miko_question_conversation WHERE attempt_id=$1 AND section=$2 AND question_number=$3 FOR UPDATE",
      [attemptId, section, questionNumber],
    );
    conversationId = String(conversation.rows[0].id);
    const existing = await client.query("SELECT id FROM ask_miko_conversation_message WHERE conversation_id=$1 AND message_role='teacher' AND client_message_id=$2", [conversationId, clientMessageId]);
    if (!existing.rowCount) {
      const sequence = Number((await client.query("SELECT coalesce(max(sequence_number),0)::int+1 AS sequence FROM ask_miko_conversation_message WHERE conversation_id=$1", [conversationId])).rows[0].sequence);
      await client.query(
        `INSERT INTO ask_miko_conversation_message(conversation_id,sequence_number,message_role,message_text,contract_version,teacher_actor_id,client_message_id)
         VALUES($1,$2,'teacher',$3,'ask-miko-message.v1',$4,$5)`, [conversationId, sequence, messageText, staffActorId, clientMessageId],
      );
    } else {
      const saved = await client.query("SELECT message_text,teacher_actor_id FROM ask_miko_conversation_message WHERE id=$1", [existing.rows[0].id]);
      if (String(saved.rows[0]?.message_text) !== messageText || String(saved.rows[0]?.teacher_actor_id) !== staffActorId) throw new Error("retry_unavailable");
    }
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
  return loadAskMikoConversation(conversationId, authorized.packageVersion);
}

function candidateSafeResult<T>(value: T): T {
  if (Array.isArray(value)) return value.map(candidateSafeResult) as T;
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .filter(([key]) => !["correctAnswer", "correctOptionLetter", "correctOptionText"].includes(key))
    .map(([key, child]) => [key, candidateSafeResult(child)])) as T;
}

export async function askMikoLearnerTurn(
  actorId: string,
  attemptId: string,
  section: string,
  questionNumber: number,
  messageText: string,
  provider: AskMikoProvider | (() => AskMikoProvider),
  providerModel: string,
  retryMessageId?: string,
  clientMessageId?: string,
  background = false,
) {
  const questionContext = await askMikoQuestionContext(actorId, attemptId, section, questionNumber);
  if (!questionContext) throw new Error("question_unavailable");
  const db = getPool();
  const client = await db.connect();
  let conversationId = "";
  let learnerMessageId = "";
  let history: AskMikoProviderTurn[] = [];
  let packageVersion = 0;
  let alreadyAnswered = false;
  try {
    await client.query("BEGIN");
    const authorized = await client.query(
      `SELECT d.package_version FROM protefl_diagnostic_attempt d
       JOIN protefl_resource_assignment a ON a.id=d.assignment_id
       WHERE d.id=$1 AND d.actor_id=$2 AND d.status='completed' AND d.archived_at IS NULL
         AND a.actor_id=$2 AND a.revoked_at IS NULL AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())
       FOR UPDATE OF d`, [attemptId, actorId],
    );
    if (!authorized.rowCount) throw new Error("question_unavailable");
    packageVersion = Number(authorized.rows[0].package_version);
    await client.query(
      `INSERT INTO ask_miko_question_conversation(attempt_id,section,question_number,package_version,course_profile_id)
       VALUES($1,$2,$3,$4,'toefl_itp_level_1') ON CONFLICT(attempt_id,section,question_number) DO NOTHING`,
      [attemptId, section, questionNumber, packageVersion],
    );
    const conversation = await client.query(
      "SELECT id,package_version FROM ask_miko_question_conversation WHERE attempt_id=$1 AND section=$2 AND question_number=$3 FOR UPDATE",
      [attemptId, section, questionNumber],
    );
    conversationId = String(conversation.rows[0].id);
    packageVersion = Number(conversation.rows[0].package_version);
    const prior = await client.query("SELECT id,client_message_id,message_role,message_text,created_at FROM ask_miko_conversation_message WHERE conversation_id=$1 ORDER BY sequence_number", [conversationId]);
    const messages = prior.rows;
    const visibleMessages = messages.map(visibleAskMikoMessage);
    const pendingIndex = pendingAskMikoLearnerIndex(visibleMessages);
    const pendingMessage = pendingIndex >= 0 ? messages[pendingIndex] : null;
    if (retryMessageId) {
      if (!pendingMessage || String(pendingMessage.id) !== retryMessageId || String(pendingMessage.message_text) !== messageText || (pendingMessage.client_message_id && String(pendingMessage.client_message_id) !== clientMessageId)) throw new Error("retry_unavailable");
      if (!pendingMessage.client_message_id) await client.query("UPDATE ask_miko_conversation_message SET client_message_id=$2 WHERE id=$1 AND client_message_id IS NULL", [retryMessageId, clientMessageId]);
      learnerMessageId = retryMessageId;
      history = messages.filter((_, index) => index !== pendingIndex).map((row) => ({ messageRole: row.message_role as AskMikoProviderTurn["messageRole"], messageText: String(row.message_text) }));
    } else {
      const existingIndex = clientMessageId ? messages.findIndex((row) => row.message_role === "learner" && String(row.client_message_id ?? "") === clientMessageId) : -1;
      if (existingIndex >= 0) {
        if (String(messages[existingIndex].message_text) !== messageText) throw new Error("retry_unavailable");
        learnerMessageId = String(messages[existingIndex].id);
        alreadyAnswered = messages.slice(existingIndex + 1).some((row) => row.message_role === "ask_miko");
        if (!alreadyAnswered) history = messages.filter((_, index) => index !== existingIndex).map((row) => ({ messageRole: row.message_role as AskMikoProviderTurn["messageRole"], messageText: String(row.message_text) }));
      } else {
        if (pendingMessage) throw new Error("retry_required");
        const sequence = Number((await client.query("SELECT coalesce(max(sequence_number),0)::int+1 AS sequence FROM ask_miko_conversation_message WHERE conversation_id=$1", [conversationId])).rows[0].sequence);
        const inserted = await client.query(
          `INSERT INTO ask_miko_conversation_message(conversation_id,sequence_number,message_role,message_text,contract_version,client_message_id)
           VALUES($1,$2,'learner',$3,'ask-miko-message.v1',$4) RETURNING id`,
          [conversationId, sequence, messageText, clientMessageId ?? null],
        );
        learnerMessageId = String(inserted.rows[0].id);
        history = messages.map((row) => ({ messageRole: row.message_role as AskMikoProviderTurn["messageRole"], messageText: String(row.message_text) }));
      }
    }
    if (background && !alreadyAnswered) await queueMiko(client, learnerMessageId, false);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }

  if (background && !alreadyAnswered) return { ...await loadAskMikoConversation(conversationId, packageVersion), retryMessageId: learnerMessageId };
  if (alreadyAnswered) return loadAskMikoConversation(conversationId, packageVersion);

  const request = {
    contractVersion: "ask-miko-provider-request.v1" as const,
    contextKind: "test_center_question_review" as const,
    courseProfileId: "toefl_itp_level_1" as const,
    promptVersion: "ask-miko-test-center.2026-12-15.v10" as const,
    messageText,
    conversationHistory: history,
    questionContext,
  };
  try {
    const activeProvider = typeof provider === "function" ? provider() : provider;
    const reply = await activeProvider.answer(request);
    const writer = await db.connect();
    try {
      await writer.query("BEGIN");
      await writer.query("SELECT id FROM ask_miko_question_conversation WHERE id=$1 FOR UPDATE", [conversationId]);
      const pending = await writer.query(
        `SELECT learner.id FROM ask_miko_conversation_message learner
          WHERE learner.conversation_id=$1 AND learner.id=$2 AND learner.message_role='learner'
            AND NOT EXISTS (SELECT 1 FROM ask_miko_conversation_message answer
              WHERE answer.conversation_id=learner.conversation_id AND answer.message_role='ask_miko'
                AND answer.sequence_number>learner.sequence_number)
          FOR UPDATE OF learner`, [conversationId, learnerMessageId],
      );
      if (pending.rowCount) {
        const sequence = Number((await writer.query("SELECT coalesce(max(sequence_number),0)::int+1 AS sequence FROM ask_miko_conversation_message WHERE conversation_id=$1", [conversationId])).rows[0].sequence);
        await writer.query(
          `INSERT INTO ask_miko_conversation_message(conversation_id,sequence_number,message_role,message_text,contract_version,prompt_version,provider_name,model_name)
           VALUES($1,$2,'ask_miko',$3,'ask-miko-message.v1','ask-miko-test-center.2026-12-15.v10','openai',$4)`,
          [conversationId, sequence, reply.replyText, providerModel],
        );
      }
      await writer.query("COMMIT");
    } catch (error) { await writer.query("ROLLBACK"); throw error; }
    finally { writer.release(); }
  } catch (error) {
    const safeCode = error instanceof AskMikoProviderError
      ? /^[a-z0-9_]+$/.test(error.safeCode) ? error.safeCode : "provider_error"
      : "ask_miko_internal_error";
    console.warn(JSON.stringify({ event: "ask_miko_generation_failed", contextKind: "test_center_question_review", code: safeCode }));
    const transcript = await loadAskMikoConversation(conversationId, packageVersion);
    return { ...transcript, learnerMessageId, retryMessageId: learnerMessageId, errorCode: "provider_unavailable" };
  }
  const transcript = await loadAskMikoConversation(conversationId, packageVersion);
  return { ...transcript, learnerMessageId };
}

export type DiagnosticInstructions = {
  listening: { overview: string; partA: string; partB: string; partC: string };
  structure: { overview: string; time: string; partA: string; partB: string };
  reading: { overview: string; time: string; basis: string };
};

function packageDescriptor(code = defaultPackageCode): DiagnosticPackageDescriptor {
  const descriptor = diagnosticPackage(code);
  if (!descriptor) throw new Error("package_not_registered");
  return descriptor;
}
function packageRoot(code = defaultPackageCode) {
  return diagnosticPackagePath(code) ?? join(process.cwd(), "apps/protefl-center/content/__missing__");
}
async function packageJson<T>(code: string, name: string): Promise<T> {
  return JSON.parse(await readFile(join(/*turbopackIgnore: true*/ packageRoot(code), name), "utf8")) as T;
}
async function packageScoreTables(descriptor: DiagnosticPackageDescriptor) {
  const source = await packageJson<ScoreConversionTable>(descriptor.code, descriptor.files.scoreConversion);
  if (!descriptor.scoreConversionFallback) return { source, fallback: null };
  const fallbackDescriptor = packageDescriptor(descriptor.scoreConversionFallback.packageCode);
  const table = await packageJson<ScoreConversionTable>(fallbackDescriptor.code, fallbackDescriptor.files.scoreConversion);
  return { source, fallback: { table, label: descriptor.scoreConversionFallback.label } };
}

async function projectedScoreConversions(code: string, value: unknown) {
  const descriptor = packageDescriptor(code);
  const tables = await packageScoreTables(descriptor);
  return projectMissingScoreConversions(value, descriptor.supportedSections, tables.source, tables.fallback);
}
async function pinnedPackageHashes(code = defaultPackageCode) {
  const descriptor = packageDescriptor(code);
  const manifest = await packageJson<{ version: number; sourceFiles: Array<{ path: string; sha256: string }> }>(code, descriptor.files.manifest);
  const hashFor = (name: string) => manifest.sourceFiles.find((file) => file.path === name)?.sha256;
  const answerKeyHash = hashFor(descriptor.files.answerKey);
  const scoreTableHash = hashFor(descriptor.files.scoreConversion);
  const pausesHash = hashFor(descriptor.files.listeningPauses);
  const questionMapHash = hashFor(descriptor.files.listeningQuestionMap);
  if (!answerKeyHash || !scoreTableHash || !pausesHash || !questionMapHash) throw new Error("package_manifest_invalid");
  const contentHash = createHash("sha256").update(manifest.sourceFiles.map((file) => file.path + ":" + file.sha256).join("\n")).digest("hex");
  const timingMapHash = createHash("sha256").update(pausesHash + ":" + questionMapHash).digest("hex");
  return { version: manifest.version, contentHash, answerKeyHash, scoreTableHash, timingMapHash };
}
function validQuestion(section: Section, number: number, code = defaultPackageCode) {
  return Number.isInteger(number) && number >= 1 && number <= (packageDescriptor(code).questionCounts[section] ?? 0);
}
const answerQuery = "SELECT DISTINCT ON(section,question_number) section,question_number,answer_choice FROM protefl_diagnostic_event WHERE attempt_id=$1 AND event_type='answer' ORDER BY section,question_number,id DESC";

export function isStandaloneSectionAttempt(attempt: Pick<{ scope: string; delivery_scope: string; parent_attempt_id: unknown }, "scope" | "delivery_scope" | "parent_attempt_id">) {
  return attempt.delivery_scope !== "full" && !attempt.parent_attempt_id
    && (attempt.scope === "full" || attempt.scope === attempt.delivery_scope);
}

async function calculateSectionResult(client: PoolClient, attemptId: string, section: Section) {
  const attempt = (await client.query("SELECT selected_questions,protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS code FROM protefl_diagnostic_attempt d WHERE d.id=$1", [attemptId])).rows[0];
  const descriptor = packageDescriptor(String(attempt?.code ?? ""));
  const [keyFile, scoreTables, rows] = await Promise.all([
    packageJson<{ sections: Keys }>(descriptor.code, descriptor.files.answerKey),
    packageScoreTables(descriptor),
    client.query(answerQuery, [attemptId]),
  ]);
  const answers = new Map<number, Choice>();
  for (const row of rows.rows) if (row.section === section) answers.set(Number(row.question_number), row.answer_choice);
  const selectedQuestions = Array.isArray(attempt?.selected_questions) ? attempt.selected_questions.map(Number) as number[] : null;
  const questionNumbers = selectedQuestions ?? keyFile.sections[section].map((_, index) => index + 1);
  let correct = 0;
  for (const question of questionNumbers) if (answers.get(question) === keyFile.sections[section][question - 1]) correct += 1;
  const answered = questionNumbers.filter((question) => answers.has(question)).length;
  const total = questionNumbers.length;
  const resolvedScore = resolvedSectionScore(scoreTables.source, scoreTables.fallback, section, correct);
  const summary = {
    correct,
    incorrect: answered - correct,
    omitted: total - answered,
    total,
    converted: resolvedScore?.range ?? null,
    conversion: resolvedScore?.conversion ?? null,
  };
  const review = questionNumbers.map((question) => {
    const correctAnswer = keyFile.sections[section][question - 1];
    const selected = answers.get(question) ?? null;
    return { section, question, selected, correctAnswer, correct: selected === correctAnswer };
  });
  return { section, summary, review, answers: Object.fromEntries(answers) };
}

export async function diagnosticAssignment(actorId: string, assignmentId: string | undefined, requestedPackageCode: string) {
  packageDescriptor(requestedPackageCode);
  const assignmentFilter = assignmentId ? "a.id=$1 AND a.actor_id=$2 AND $3 IN (r.code,r.identity_code)" : "a.actor_id=$1 AND $2 IN (r.code,r.identity_code)";
  const values = assignmentId ? [assignmentId, actorId, requestedPackageCode] : [actorId, requestedPackageCode];
  const result = await getPool().query(
    `SELECT r.id,a.id AS assignment_id,r.code,r.revision_code,r.version,r.title,r.status,COALESCE(a.assignment_title,r.title) AS assignment_title,a.listening_mode,a.delivery_scope,EXISTS(SELECT 1 FROM protefl_diagnostic_attempt d WHERE d.assignment_id=a.id AND d.archived_at IS NULL) AS has_attempt
     FROM protefl_resource_assignment a JOIN protefl_resource_delivery r ON r.id=a.resource_id
     WHERE ${assignmentFilter} AND r.kind='diagnostic_package' AND a.revoked_at IS NULL
       AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())
       AND (r.status='published' OR EXISTS(SELECT 1 FROM protefl_diagnostic_attempt d WHERE d.assignment_id=a.id AND d.archived_at IS NULL))
     ORDER BY EXISTS(SELECT 1 FROM protefl_diagnostic_attempt d WHERE d.assignment_id=a.id AND d.status='in_progress' AND d.archived_at IS NULL) DESC, a.assigned_at DESC LIMIT 1`,
    values,
  );
  const row = result.rows[0];
  return row ? { id: String(row.assignment_id), resourceId: String(row.id), code: row.code as string, revisionCode: row.revision_code as string, version: Number(row.version), title: row.title as string, assignmentTitle: row.assignment_title as string, status: row.status as string, listeningMode: row.listening_mode as "autoplay" | "question_click", deliveryScope: row.delivery_scope as "full" | Section, hasAttempt: row.has_attempt === true } : null;
}

export async function diagnosticInstructions(requestedPackageCode: string) {
  const descriptor = packageDescriptor(requestedPackageCode);
  return packageJson<DiagnosticInstructions>(descriptor.code, descriptor.files.instructions);
}

export async function diagnosticListeningTiming(requestedPackageCode: string, version = 1) {
  const descriptor = packageDescriptor(requestedPackageCode);
  const [timing, raw] = await Promise.all([
    packageJson<{ audioDurationMs: number; pauses: Array<{ question: number; answerWindowStartMs: number; answerWindowEndMs: number; durationMs: number }> }>(descriptor.code, descriptor.files.listeningPauses),
    readFile(join(/*turbopackIgnore: true*/ packageRoot(descriptor.code), descriptor.files.listeningQuestionMap)),
  ]);
  const map = JSON.parse(raw.toString("utf8")) as { questions: PlaybackConfig["items"] };
  // Historical attempts retain their source map and original windows. Only add
  // safety cuts for selective playback, so a saved range cannot leak a prompt.
  if (version === 0) {
    const cuts = listeningTimelineV1(map.questions, createHash("sha256").update(raw).digest("hex"));
    return { ...timing, questions: map.questions.map((item, index) => ({
      ...item, sharedEndMs: cuts[index].sharedEndMs,
      spokenQuestionClipStartMs: item.spokenQuestionClipStartMs ?? cuts[index].spokenQuestionClipStartMs,
    })) };
  }
  if (version !== 1) throw new Error("listening_timeline_unregistered");
  return { ...timing, questions: listeningTimelineV1(map.questions, createHash("sha256").update(raw).digest("hex")) };
}

export async function protectedDiagnosticItem(actorId: string, attemptId: string, sectionValue: string, questionValue: string) {
  if (!(sectionValue === "listening" || sectionValue === "structure" || sectionValue === "reading")) return null;
  const section = sectionValue as Section;
  const question = Number(questionValue);
  const attempt = await diagnosticAttempt(actorId, attemptId);
  if (!attempt) return null;
  const code = String(attempt.resource_code);
  const descriptor = packageDescriptor(code);
  if (!validQuestion(section, question, code) || (attempt.status !== "completed" && attempt.current_section !== section)) return null;
  if (Array.isArray(attempt.selected_questions) && !attempt.selected_questions.map(Number).includes(question)) return null;
  const content = await packageJson<ItemPackage>(code, descriptor.files.questions);
  if (section === "listening") {
    const item = content.listening[question - 1];
    return { section, item: attempt.show_listening_question_text ? item : { ...item, prompt: "" } };
  }
  if (section === "structure") return { section, part: question <= 15 ? "completion" : "errorIdentification", item: question <= 15 ? content.structure.completion[question - 1] : content.structure.errorIdentification[question - 16] };
  const passage = content.reading.passages.find((candidate) => question >= candidate.questions[0] && question <= candidate.questions[1]);
  return { section, item: content.reading.questions[question - 1], passage };
}

export async function teacherDiagnosticReviewItem(
  staffActorId: string,
  staffRole: "teacher" | "admin",
  resourceId: string,
  candidateActorId: string,
  attemptId: string,
  sectionValue: string,
  questionValue: string,
) {
  if (!(sectionValue === "listening" || sectionValue === "structure" || sectionValue === "reading")) return null;
  const section = sectionValue as Section;
  const question = Number(questionValue);
  const result = await getPool().query(
    `SELECT d.id,d.package_version,d.status,d.archived_at,d.selected_questions,d.listening_timeline_version,protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS code,dr.result_data
     FROM protefl_diagnostic_attempt d
     JOIN protefl_resource r ON r.id=d.resource_id
     JOIN protefl_resource_assignment a ON a.id=d.assignment_id
     LEFT JOIN protefl_diagnostic_result dr ON dr.attempt_id=d.id
     WHERE d.id=$1 AND d.resource_id=$2 AND d.actor_id=$3
       AND r.kind='diagnostic_package'
       AND a.revoked_at IS NULL AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())
       AND ($5='admin' OR a.assigned_by=$4)
     LIMIT 1`,
    [attemptId, resourceId, candidateActorId, staffActorId, staffRole],
  );
  const row = result.rows[0];
  const code = String(row?.code ?? "");
  const descriptor = diagnosticPackage(code);
  if (!row || !descriptor || !validQuestion(section, question, code)) return null;
  if (Array.isArray(row.selected_questions) && !row.selected_questions.map(Number).includes(question)) return null;
  let reviewItem = (row.result_data?.review ?? []).find((item: { section: string; question: number }) => item.section === section && Number(item.question) === question) as { section: string; question: number; selected: Choice | null; correctAnswer: Choice; correct: boolean } | undefined;
  if (!reviewItem) {
    const answer = await getPool().query(
      `SELECT answer_choice FROM protefl_diagnostic_event
       WHERE attempt_id=$1 AND event_type='answer' AND section=$2 AND question_number=$3
       ORDER BY id DESC LIMIT 1`,
      [attemptId, section, question],
    );
    if (!answer.rows[0]) return null;
    const keyFile = await packageJson<{ sections: Keys }>(code, descriptor.files.answerKey);
    const selected = answer.rows[0].answer_choice as Choice;
    const correctAnswer = keyFile.sections[section][question - 1];
    reviewItem = { section, question, selected, correctAnswer, correct: selected === correctAnswer };
  }
  const content = await packageJson<ItemPackage>(code, descriptor.files.questions);
  if (section === "listening") {
    const [map, transcriptFile] = await Promise.all([
      row.listening_timeline_version === 0
        ? packageJson<{ questions: ListeningMapItem[] }>(code, descriptor.files.listeningQuestionMap)
        : diagnosticListeningTiming(code, row.listening_timeline_version) as Promise<{ questions: ListeningMapItem[] }>,
      packageJson<ListeningTranscriptFile>(code, descriptor.files.teacherTranscript),
    ]);
    const timing = map.questions[question - 1];
    if (!timing) return null;
    const group = map.questions.filter((entry) => entry.groupId === timing.groupId);
    const transcriptQuestion = transcriptFile.questions.find((entry) => entry.question === question);
    const transcriptGroup = transcriptQuestion ? transcriptFile.groups.find((entry) => entry.id === transcriptQuestion.groupId) : null;
    if (!transcriptQuestion || !transcriptGroup || !transcriptGroup.segments.length) return null;
    return {
      section,
      question: reviewItem,
      item: content.listening[question - 1],
      audio: {
        groupId: timing.groupId,
        groupType: timing.groupType,
        contextStartMs: timing.contextStartMs,
        contextEndMs: group[0].sharedEndMs ?? Math.max(...group.map((entry) => entry.questionAudioEndMs)),
        questionStartMs: timing.spokenQuestionClipStartMs ?? timing.questionAudioStartMs,
        questionEndMs: timing.questionAudioEndMs,
      },
      transcript: {
        groupType: transcriptGroup.type,
        questions: transcriptGroup.questions,
        segments: transcriptGroup.segments,
        questionCue: transcriptQuestion.questionCue,
        source: transcriptFile.source,
      },
    };
  }
  if (section === "structure") return {
    section,
    question: reviewItem,
    part: question <= 15 ? "completion" : "errorIdentification",
    item: question <= 15 ? content.structure.completion[question - 1] : content.structure.errorIdentification[question - 16],
  };
  const passage = content.reading.passages.find((candidate) => question >= candidate.questions[0] && question <= candidate.questions[1]);
  return { section, question: reviewItem, item: content.reading.questions[question - 1], passage };
}

/**
 * LFL-160 option B: authorization only. Byte delivery lives in
 * `@/adapters/media/diagnostic-audio`, which streams ranged object-storage or
 * bundled audio without loading the whole asset into memory.
 */
export async function teacherDiagnosticAudioCode(
  staffActorId: string,
  staffRole: "teacher" | "admin",
  resourceId: string,
  candidateActorId: string,
  attemptId: string,
) {
  const authorized = await getPool().query(
    `SELECT protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS code
     FROM protefl_diagnostic_attempt d
     JOIN protefl_resource r ON r.id=d.resource_id
     JOIN protefl_resource_assignment a ON a.id=d.assignment_id
     WHERE d.id=$1 AND d.resource_id=$2 AND d.actor_id=$3 AND r.kind='diagnostic_package'
       AND a.revoked_at IS NULL AND ($5='admin' OR a.assigned_by=$4)
     LIMIT 1`,
    [attemptId, resourceId, candidateActorId, staffActorId, staffRole],
  );
  const code = String(authorized.rows[0]?.code ?? "");
  return code && diagnosticPackage(code) ? code : null;
}

export async function diagnosticAudioCode(actorId: string, id: string) {
  const attempt = await diagnosticAttempt(actorId, id);
  if (!attempt || attempt.current_section !== "listening" || !attempt.listening_started_at) return null;
  const code = String(attempt.resource_code ?? "");
  return code && diagnosticPackage(code) ? code : null;
}

export async function latestDiagnosticAttemptState(actorId: string, assignmentId: string) {
  const active = await getPool().query(
    "SELECT d.id FROM protefl_diagnostic_attempt d WHERE d.assignment_id=$1 AND d.actor_id=$2 AND d.status='in_progress' AND d.archived_at IS NULL ORDER BY d.attempt_number DESC LIMIT 1",
    [assignmentId, actorId],
  );
  if (active.rows[0]) return diagnosticAttemptState(actorId, String(active.rows[0].id));
  const full = await getPool().query(
    "SELECT d.id FROM protefl_diagnostic_attempt d WHERE d.assignment_id=$1 AND d.actor_id=$2 AND d.scope='full' AND d.archived_at IS NULL ORDER BY d.attempt_number DESC LIMIT 1",
    [assignmentId, actorId],
  );
  return full.rows[0] ? diagnosticAttemptState(actorId, String(full.rows[0].id)) : null;
}

export type DiagnosticWorkspaceAttempt = {
  id: string;
  attemptNumber: number;
  status: "in_progress" | "completed";
  scope: "full" | Section;
  deliveryScope: "full" | Section;
  parentAttemptId: string | null;
  sectionRetakeNumber: number | null;
  currentSection: "listening" | "structure" | "reading" | "completed";
  createdAt: string;
  completedAt: string | null;
};

/**
 * Return every active attempt that belongs to this exact assignment. The
 * learner UI must not choose an arbitrary child when a teacher has issued
 * independent section resets; the caller can open a selected ID through the
 * existing ownership-checked attempt route.
 */
export async function diagnosticWorkspace(actorId: string, assignmentId: string) {
  const result = await getPool().query(
    `SELECT d.id,d.attempt_number,d.status,d.scope,d.delivery_scope,d.parent_attempt_id,
            d.section_retake_number,d.current_section,d.created_at,d.completed_at
       FROM protefl_diagnostic_attempt d
       JOIN protefl_resource_assignment a ON a.id=d.assignment_id
      WHERE d.assignment_id=$1 AND d.actor_id=$2 AND a.actor_id=$2
        AND a.revoked_at IS NULL
        AND d.status='in_progress' AND d.archived_at IS NULL
      ORDER BY d.attempt_number ASC`,
    [assignmentId, actorId],
  );
  return result.rows.map((row) => ({
    id: String(row.id),
    attemptNumber: Number(row.attempt_number),
    status: row.status as "in_progress" | "completed",
    scope: row.scope as "full" | Section,
    deliveryScope: row.delivery_scope as "full" | Section,
    parentAttemptId: row.parent_attempt_id ? String(row.parent_attempt_id) : null,
    sectionRetakeNumber: row.section_retake_number == null ? null : Number(row.section_retake_number),
    currentSection: row.current_section as "listening" | "structure" | "reading" | "completed",
    createdAt: new Date(row.created_at).toISOString(),
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null,
  })) satisfies DiagnosticWorkspaceAttempt[];
}

export async function diagnosticAssignmentHistory(actorId: string, assignmentId: string) {
  const result = await getPool().query(
    `SELECT d.id,d.attempt_number,d.status,d.scope,d.delivery_scope,d.created_at,d.completed_at,r.result_data
     FROM protefl_diagnostic_attempt d LEFT JOIN protefl_diagnostic_result r ON r.attempt_id=d.id
     WHERE d.assignment_id=$1 AND d.actor_id=$2 AND d.archived_at IS NULL ORDER BY d.attempt_number DESC`, [assignmentId, actorId],
  );
  return result.rows.map((row) => ({ id: String(row.id), attemptNumber: Number(row.attempt_number), status: row.status as string, scope: row.scope as string, deliveryScope: row.delivery_scope as "full" | Section, createdAt: new Date(row.created_at).toISOString(), completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null, result: candidateSafeResult(row.result_data ?? null) }));
}

export async function diagnosticAttempt(actorId: string, id: string) {
  const result = await getPool().query(
    "SELECT d.*,protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS resource_code,r.revision_identity_id,now() AS server_now FROM protefl_diagnostic_attempt d JOIN protefl_resource_assignment a ON a.id=d.assignment_id JOIN protefl_resource_delivery r ON r.id=d.resource_id WHERE d.id=$1 AND d.actor_id=$2 AND d.archived_at IS NULL AND a.revoked_at IS NULL AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now()) LIMIT 1",
    [id, actorId],
  );
  const attempt = result.rows[0];
  return attempt && diagnosticPackage(String(attempt.resource_code ?? "")) ? attempt : null;
}

export async function startOrResumeDiagnostic(actorId: string, assignmentId: string, requestedPackageCode: string, retake = false) {
  packageDescriptor(requestedPackageCode);
  const db = getPool();
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const access = (await client.query(
      "SELECT a.id AS assignment_id,r.id,r.status,r.version,r.revision_code,a.listening_mode,a.show_listening_question_text,a.delivery_scope FROM protefl_resource_assignment a JOIN protefl_resource_delivery r ON r.id=a.resource_id WHERE a.id=$1 AND a.actor_id=$2 AND $3 IN (r.code,r.identity_code) AND r.kind='diagnostic_package' AND a.revoked_at IS NULL AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now()) FOR UPDATE OF a",
      [assignmentId, actorId, requestedPackageCode],
    )).rows[0];
    if (!access) throw new Error("resource_unavailable");
    const active = (await client.query("SELECT id,delivery_scope FROM protefl_diagnostic_attempt WHERE assignment_id=$1 AND actor_id=$2 AND status='in_progress' AND archived_at IS NULL AND delivery_scope=$3 ORDER BY attempt_number DESC LIMIT 1 FOR UPDATE", [access.assignment_id, actorId, access.delivery_scope])).rows[0];
    if (active) {
      if (!attemptMatchesAssignmentScope(active.delivery_scope, access.delivery_scope)) throw new Error("assignment_scope_conflict");
      await client.query("COMMIT");
      return { attemptId: String(active.id), resumed: true };
    }
    const conflictingActive = (await client.query("SELECT delivery_scope FROM protefl_diagnostic_attempt WHERE assignment_id=$1 AND actor_id=$2 AND status='in_progress' AND archived_at IS NULL ORDER BY attempt_number DESC LIMIT 1 FOR UPDATE", [access.assignment_id, actorId])).rows[0];
    if (conflictingActive && !attemptMatchesAssignmentScope(conflictingActive.delivery_scope, access.delivery_scope)) throw new Error("assignment_scope_conflict");
    const latest = (await client.query("SELECT id,attempt_number,status,delivery_scope FROM protefl_diagnostic_attempt WHERE assignment_id=$1 AND actor_id=$2 AND scope='full' AND archived_at IS NULL ORDER BY attempt_number DESC LIMIT 1 FOR UPDATE", [access.assignment_id, actorId])).rows[0];
    if (latest && !attemptMatchesAssignmentScope(latest.delivery_scope, access.delivery_scope)) throw new Error("assignment_scope_conflict");
    // Hiding a resource stops new starts and retakes, but does not strand an
    // already assigned candidate who needs to resume an interrupted attempt.
    if (access.status !== "published") throw new Error("resource_unavailable");
    if ((latest && (!retake || latest.status !== "completed")) || (!latest && retake)) throw new Error("attempt_unavailable");
    const sequence = (await client.query("SELECT coalesce(max(attempt_number),0)::int AS number FROM protefl_diagnostic_attempt WHERE assignment_id=$1 AND actor_id=$2", [access.assignment_id, actorId])).rows[0];
    const number = Number(sequence.number) + 1;
    const primary = !(await client.query("SELECT 1 FROM protefl_diagnostic_attempt WHERE assignment_id=$1 AND actor_id=$2 AND is_primary=true AND archived_at IS NULL LIMIT 1", [access.assignment_id, actorId])).rowCount;
    const hashes = await pinnedPackageHashes(String(access.revision_code));
    if (hashes.version !== Number(access.version)) throw new Error("resource_unavailable");
    const inserted = (await client.query(
      "INSERT INTO protefl_diagnostic_attempt(resource_id,assignment_id,actor_id,attempt_number,is_primary,package_version,content_hash,answer_key_hash,score_table_hash,timing_map_hash,listening_mode,show_listening_question_text,delivery_scope,current_section) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id",
      [access.id, access.assignment_id, actorId, number, primary, access.version, hashes.contentHash, hashes.answerKeyHash, hashes.scoreTableHash, hashes.timingMapHash, access.listening_mode, access.show_listening_question_text, access.delivery_scope, access.delivery_scope === "full" ? "listening" : access.delivery_scope],
    )).rows[0];
    await client.query("COMMIT");
    return { attemptId: String(inserted.id), resumed: false };
  } catch (error) {
    await client.query("ROLLBACK");
    if (error instanceof Error && error.message === "resource_unavailable") throw error;
    throw new Error("attempt_unavailable");
  } finally {
    client.release();
  }
}

export async function startSectionRetake(actorId: string, assignmentId: string, sourceAttemptId: string, section: Section) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const source = (await client.query(
      "SELECT d.id,d.assignment_id,d.scope,d.delivery_scope,d.parent_attempt_id,d.status FROM protefl_diagnostic_attempt d WHERE d.id=$1 AND d.assignment_id=$2 AND d.actor_id=$3 AND d.archived_at IS NULL",
      [sourceAttemptId, assignmentId, actorId],
    )).rows[0];
    if (!source || source.status !== "completed" || (source.scope !== "full" && source.scope !== section)) throw new Error("attempt_unavailable");
    const standaloneSectionRoot = source.parent_attempt_id == null && source.delivery_scope === section
      && (source.scope === section || source.scope === "full");
    const parentAttemptId = source.scope === "full" || standaloneSectionRoot ? source.id : source.parent_attempt_id;
    if (!parentAttemptId) throw new Error("attempt_unavailable");
    const parent = (await client.query(
      "SELECT d.*,r.status AS resource_status,r.version AS resource_version,r.revision_code,a.listening_mode AS assigned_listening_mode,a.delivery_scope AS assignment_delivery_scope FROM protefl_diagnostic_attempt d JOIN protefl_resource_assignment a ON a.id=d.assignment_id JOIN protefl_resource_delivery r ON r.id=d.resource_id WHERE d.id=$1 AND d.actor_id=$2 AND d.status='completed' AND d.archived_at IS NULL AND ((d.scope='full' AND d.delivery_scope='full' AND a.delivery_scope='full') OR (d.scope='full' AND d.delivery_scope=$3 AND d.parent_attempt_id IS NULL AND a.delivery_scope=$3) OR (d.scope=$3 AND d.delivery_scope=$3 AND d.parent_attempt_id IS NULL AND a.delivery_scope=$3)) AND a.revoked_at IS NULL AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now()) FOR UPDATE OF d,a",
      [parentAttemptId, actorId, section],
    )).rows[0];
    if (!parent || parent.resource_status !== "published") throw new Error("attempt_unavailable");
    const parentResult = (await client.query("SELECT result_data FROM protefl_diagnostic_result WHERE attempt_id=$1", [sourceAttemptId])).rows[0]?.result_data;
    const selectedQuestions = (parentResult?.review ?? []).filter((item: { section: string; correct: boolean }) => item.section === section && !item.correct).map((item: { question: number }) => Number(item.question));
    if (!selectedQuestions.length) throw new Error("no_missed_questions");
    // Section retakes are independent lanes. Resume only an active retake for
    // the requested section; an active Listening retake must not hijack a
    // learner who just selected Structure or Reading.
    const active = (await client.query("SELECT id FROM protefl_diagnostic_attempt WHERE assignment_id=$1 AND actor_id=$2 AND scope=$3 AND status='in_progress' AND archived_at IS NULL ORDER BY attempt_number DESC LIMIT 1 FOR UPDATE", [parent.assignment_id, actorId, section])).rows[0];
    if (active) {
      await client.query("COMMIT");
      return { attemptId: String(active.id), resumed: true };
    }
    const sequence = (await client.query("SELECT coalesce(max(attempt_number),0)::int AS number FROM protefl_diagnostic_attempt WHERE assignment_id=$1 AND actor_id=$2", [parent.assignment_id, actorId])).rows[0];
    const retake = (await client.query("SELECT coalesce(max(section_retake_number),0)::int AS number FROM protefl_diagnostic_attempt WHERE parent_attempt_id=$1 AND scope=$2", [parentAttemptId, section])).rows[0];
    const revisionCode = String(parent.revision_code);
    const hashes = await pinnedPackageHashes(revisionCode);
    if (hashes.version !== Number(parent.resource_version) || selectedQuestions.some((question: number) => !validQuestion(section, question, revisionCode))) throw new Error("attempt_unavailable");
    const inserted = (await client.query(
      "INSERT INTO protefl_diagnostic_attempt(resource_id,assignment_id,actor_id,attempt_number,is_primary,package_version,content_hash,answer_key_hash,score_table_hash,timing_map_hash,listening_mode,scope,parent_attempt_id,section_retake_number,current_section,show_listening_question_text,selected_questions,delivery_scope) VALUES($1,$2,$3,$4,false,$5,$6,$7,$8,$9,$10,$11,$12,$13,$11,$14,$15,$16) RETURNING id",
      [parent.resource_id, parent.assignment_id, actorId, Number(sequence.number) + 1, hashes.version, hashes.contentHash, hashes.answerKeyHash, hashes.scoreTableHash, hashes.timingMapHash, parent.assigned_listening_mode, section, parentAttemptId, Number(retake.number) + 1, parent.show_listening_question_text, JSON.stringify(selectedQuestions), parent.delivery_scope],
    )).rows[0];
    await client.query("COMMIT");
    return { attemptId: String(inserted.id), resumed: false };
  } catch (error) {
    await client.query("ROLLBACK");
    if (error instanceof Error && ["attempt_unavailable", "no_missed_questions"].includes(error.message)) throw error;
    throw new Error("attempt_unavailable");
  } finally {
    client.release();
  }
}

export async function restartCandidateDiagnosticSection(
  resourceId: string,
  assignmentId: string,
  candidateActorId: string,
  parentAttemptId: string,
  section: DiagnosticSection,
  staffActorId: string,
  staffRole: "teacher" | "admin",
) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const parent = (await client.query(
      `SELECT d.*,protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS resource_code,r.status AS resource_status,
         a.listening_mode AS assigned_listening_mode,a.show_listening_question_text AS assigned_show_question_text
       FROM protefl_diagnostic_attempt d
       JOIN protefl_resource_assignment a ON a.id=d.assignment_id
       JOIN protefl_resource_delivery r ON r.id=d.resource_id
       WHERE d.id=$1 AND d.resource_id=$2 AND d.assignment_id=$3 AND d.actor_id=$4
         AND d.parent_attempt_id IS NULL AND d.status='completed' AND d.archived_at IS NULL
         AND r.kind='diagnostic_package' AND r.status='published' AND a.revoked_at IS NULL
         AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())
         AND ($6='admin' OR a.assigned_by=$5)
       FOR UPDATE OF d,a`,
      [parentAttemptId, resourceId, assignmentId, candidateActorId, staffActorId, staffRole],
    )).rows[0];
    if (!parent || !(
      (parent.scope === "full" && (parent.delivery_scope === "full" || parent.delivery_scope === section))
      || (parent.scope === section && parent.delivery_scope === section)
    )) throw new Error("section_restart_unavailable");

    const active = await client.query(
      `SELECT id FROM protefl_diagnostic_attempt
       WHERE parent_attempt_id=$1 AND actor_id=$2 AND scope=$3
         AND teacher_restarted_by IS NOT NULL
         AND status='in_progress' AND archived_at IS NULL
       LIMIT 1 FOR UPDATE`,
      [parentAttemptId, candidateActorId, section],
    );
    if (active.rowCount) {
      const existing = await client.query(
        "SELECT id,attempt_number,section_retake_number,created_at FROM protefl_diagnostic_attempt WHERE id=$1",
        [active.rows[0].id],
      );
      await client.query("COMMIT");
      const row = existing.rows[0];
      return {
        attemptId: String(row.id), attemptNumber: Number(row.attempt_number),
        sectionRetakeNumber: Number(row.section_retake_number), section,
        createdAt: new Date(row.created_at).toISOString(), existing: true,
      };
    }

    const conflictingActive = await client.query(
      `SELECT id FROM protefl_diagnostic_attempt
       WHERE parent_attempt_id=$1 AND actor_id=$2 AND scope=$3
         AND teacher_restarted_by IS NULL
         AND status='in_progress' AND archived_at IS NULL
       LIMIT 1 FOR UPDATE`,
      [parentAttemptId, candidateActorId, section],
    );
    if (conflictingActive.rowCount) throw new Error("active_attempt_exists");

    const sequence = (await client.query(
      "SELECT coalesce(max(attempt_number),0)::int AS number FROM protefl_diagnostic_attempt WHERE assignment_id=(SELECT assignment_id FROM protefl_diagnostic_attempt WHERE id=$1) AND actor_id=$2",
      [parentAttemptId, candidateActorId],
    )).rows[0];
    const restart = (await client.query(
      "SELECT coalesce(max(section_retake_number),0)::int AS number FROM protefl_diagnostic_attempt WHERE parent_attempt_id=$1 AND scope=$2",
      [parentAttemptId, section],
    )).rows[0];
    const hashes = await pinnedPackageHashes(String(parent.resource_code ?? ""));
    if (hashes.version !== Number(parent.package_version))
      throw new Error("section_restart_unavailable");

    const inserted = (await client.query(
      `INSERT INTO protefl_diagnostic_attempt(
         resource_id,assignment_id,actor_id,attempt_number,is_primary,package_version,content_hash,answer_key_hash,
         score_table_hash,timing_map_hash,listening_mode,scope,parent_attempt_id,section_retake_number,
         current_section,show_listening_question_text,selected_questions,delivery_scope,teacher_restarted_by
       ) VALUES($1,$2,$3,$4,false,$5,$6,$7,$8,$9,$10,$11,$12,$13,$11,$14,NULL,$15,$16)
       RETURNING id,attempt_number,section_retake_number,created_at`,
      [
        resourceId, parent.assignment_id, candidateActorId, Number(sequence.number) + 1, parent.package_version,
        parent.content_hash, parent.answer_key_hash, parent.score_table_hash, parent.timing_map_hash,
        parent.assigned_listening_mode, section, parentAttemptId, Number(restart.number) + 1,
        parent.assigned_show_question_text, parent.delivery_scope, staffActorId,
      ],
    )).rows[0];
    await client.query("COMMIT");
    return {
      attemptId: String(inserted.id), attemptNumber: Number(inserted.attempt_number),
      sectionRetakeNumber: Number(inserted.section_retake_number), section, existing: false,
      createdAt: new Date(inserted.created_at).toISOString(),
    };
  } catch (error) {
    await client.query("ROLLBACK");
    if (error instanceof Error && ["section_restart_unavailable", "active_attempt_exists"].includes(error.message)) throw error;
    throw new Error("section_restart_unavailable");
  } finally {
    client.release();
  }
}

export type DiagnosticAction =
  | { type: "begin_section"; requestId: string }
  | { type: "answer"; section: Section; question: number; choice: Choice; requestId: string; playbackOwner?: string }
  | { type: "audio_played"; question: number; positionMs: number; requestId: string }
  | { type: "finish_section"; requestId: string }
  | { type: "submit"; requestId: string };

export async function applyDiagnosticAction(actorId: string, attemptId: string, action: DiagnosticAction) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const attempt = (await client.query(
      "SELECT d.*,protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS resource_code,now() AS server_now FROM protefl_diagnostic_attempt d JOIN protefl_resource_assignment a ON a.id=d.assignment_id JOIN protefl_resource r ON r.id=d.resource_id WHERE d.id=$1 AND d.actor_id=$2 AND d.archived_at IS NULL AND a.revoked_at IS NULL AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now()) FOR UPDATE OF d",
      [attemptId, actorId],
    )).rows[0];
    if (!attempt) throw new Error("attempt_unavailable");
    const descriptor = packageDescriptor(String(attempt.resource_code ?? ""));
    const duplicate = await client.query("SELECT id FROM protefl_diagnostic_event WHERE attempt_id=$1 AND idempotency_key=$2", [attemptId, action.requestId]);
    if (duplicate.rowCount) {
      await client.query("COMMIT");
      return;
    }
    if (attempt.status !== "in_progress") throw new Error("attempt_unavailable");
    let eventType = "";
    let section: Section | null = null;
    let question: number | null = null;
    let choice: Choice | null = null;
    let eventData: Record<string, string | number | boolean> = {};
    if (action.type === "begin_section") {
      if (attempt.current_section === "listening" && !attempt.listening_started_at) {
        await client.query("UPDATE protefl_diagnostic_attempt SET listening_started_at=now(),playback_pause_enabled=(SELECT pause_enabled FROM protefl_playback_settings WHERE singleton=true) WHERE id=$1", [attemptId]); section = "listening";
      } else if (attempt.current_section === "structure" && !attempt.structure_started_at) {
        await client.query("UPDATE protefl_diagnostic_attempt SET structure_started_at=now(),structure_deadline_at=now()+interval '25 minutes' WHERE id=$1", [attemptId]); section = "structure";
      } else if (attempt.current_section === "reading" && !attempt.reading_started_at) {
        await client.query("UPDATE protefl_diagnostic_attempt SET reading_started_at=now(),reading_deadline_at=now()+interval '55 minutes' WHERE id=$1", [attemptId]); section = "reading";
      } else throw new Error("action_unavailable");
      eventType = "section_started";
    } else if (action.type === "answer") {
      if (attempt.current_section !== action.section || !validQuestion(action.section, action.question, descriptor.code)) throw new Error("action_unavailable");
      if (Array.isArray(attempt.selected_questions) && !attempt.selected_questions.map(Number).includes(action.question)) throw new Error("action_unavailable");
      if (action.section === "listening" && attempt.listening_recovery_policy === "checkpoint-v1") {
        const playback = (await client.query("SELECT session_data FROM protefl_diagnostic_playback WHERE attempt_id=$1", [attemptId])).rows[0]?.session_data as PlaybackSession | undefined;
        if (!playback || playback.owner !== action.playbackOwner || !playbackAnswerAllowed(playback, await playbackConfig(descriptor.code, attempt), action.question, new Date(attempt.server_now).getTime())) throw new Error("action_unavailable");
      }
      if (action.section === "listening" && attempt.listening_mode === "autoplay" && attempt.listening_recovery_policy !== "checkpoint-v1") {
        const window = await client.query(
          "SELECT created_at FROM protefl_diagnostic_event WHERE attempt_id=$1 AND event_type='audio_played' AND question_number=$2 AND event_data->>'final' IS DISTINCT FROM 'true' ORDER BY id DESC LIMIT 1",
          [attemptId, action.question],
        );
        if (!window.rows[0] || new Date(window.rows[0].created_at).getTime() + 12_000 < new Date(attempt.server_now).getTime()) throw new Error("action_unavailable");
      }
      if (action.section === "listening" && attempt.listening_mode === "question_click") {
        const heard = await client.query("SELECT id FROM protefl_diagnostic_event WHERE attempt_id=$1 AND event_type='audio_played' AND question_number=$2 LIMIT 1", [attemptId, action.question]);
        if (!heard.rowCount) throw new Error("action_unavailable");
      }
      if (action.section === "listening" && !attempt.listening_started_at) throw new Error("action_unavailable");
      if (action.section === "structure" && (!attempt.structure_started_at || new Date(attempt.structure_deadline_at).getTime() < new Date(attempt.server_now).getTime())) throw new Error("action_unavailable");
      if (action.section === "reading" && (!attempt.reading_started_at || new Date(attempt.reading_deadline_at).getTime() < new Date(attempt.server_now).getTime())) throw new Error("action_unavailable");
      eventType = "answer"; section = action.section; question = action.question; choice = action.choice;
    } else if (action.type === "audio_played") {
      if (attempt.listening_recovery_policy === "checkpoint-v1") throw new Error("action_unavailable");
      const timeline = await packageJson<{ audioDurationMs: number; pauses: Array<{ question: number; answerWindowStartMs: number }> }>(descriptor.code, descriptor.files.listeningPauses);
      if (attempt.current_section !== "listening" || !attempt.listening_started_at || !validQuestion("listening", action.question, descriptor.code) || !listeningAudioPositionAllowed(action.positionMs, timeline.audioDurationMs)) throw new Error("action_unavailable");
      const selectedQuestions = Array.isArray(attempt.selected_questions) ? attempt.selected_questions.map(Number) as number[] : null;
      if (selectedQuestions && !selectedQuestions.includes(action.question)) throw new Error("action_unavailable");
      if (attempt.listening_mode === "autoplay") {
        const expected = timeline.pauses[action.question - 1];
        const prior = await client.query("SELECT question_number FROM protefl_diagnostic_event WHERE attempt_id=$1 AND event_type='audio_played' AND event_data->>'final' IS DISTINCT FROM 'true' ORDER BY id DESC LIMIT 1", [attemptId]);
        const lastQuestion = Number(prior.rows[0]?.question_number ?? 0);
        const finalMarker = action.question === 50 && action.positionMs >= timeline.audioDurationMs - 1000 && lastQuestion === 50;
        const expectedQuestion = selectedQuestions
          ? selectedQuestions[lastQuestion ? selectedQuestions.indexOf(lastQuestion) + 1 : 0]
          : lastQuestion + 1;
        const sequential = action.question === expectedQuestion;
        const positioned = expected && Math.abs(action.positionMs - expected.answerWindowStartMs) <= 500;
        const elapsed = new Date(attempt.server_now).getTime() - new Date(attempt.listening_started_at).getTime();
        const elapsedValid = selectedQuestions || elapsed >= expected.answerWindowStartMs - 1000;
        if ((!finalMarker && (!sequential || !positioned || !elapsedValid)) || (finalMarker && !sequential && lastQuestion !== 50)) throw new Error("action_unavailable");
        eventData = finalMarker ? { positionMs: action.positionMs, final: true } : { positionMs: action.positionMs };
      } else eventData = { positionMs: action.positionMs };
      eventType = "audio_played"; section = "listening"; question = action.question;
    } else if (action.type === "finish_section") {
      if (attempt.current_section === "listening" && attempt.listening_started_at) {
        if (attempt.listening_recovery_policy === "checkpoint-v1") {
          const playback = (await client.query("SELECT session_data FROM protefl_diagnostic_playback WHERE attempt_id=$1", [attemptId])).rows[0]?.session_data as PlaybackSession | undefined;
          const expected = Array.isArray(attempt.selected_questions) ? attempt.selected_questions.length : 50;
          if (!playback || (attempt.listening_mode === "question_click" ? playback.heard.length < expected : playback.phase !== "completed")) throw new Error("listening_incomplete");
        }
        const selectedCount = Array.isArray(attempt.selected_questions) ? attempt.selected_questions.length : 50;
        if (attempt.listening_mode === "question_click") {
          const heard = await client.query("SELECT count(DISTINCT question_number)::int AS count FROM protefl_diagnostic_event WHERE attempt_id=$1 AND event_type='audio_played'", [attemptId]);
          if (Number(heard.rows[0].count) < selectedCount) throw new Error("listening_incomplete");
        } else if (attempt.listening_recovery_policy !== "checkpoint-v1") {
          if (Array.isArray(attempt.selected_questions)) {
            const heard = await client.query("SELECT count(DISTINCT question_number)::int AS count FROM protefl_diagnostic_event WHERE attempt_id=$1 AND event_type='audio_played'", [attemptId]);
            if (Number(heard.rows[0].count) < selectedCount) throw new Error("listening_incomplete");
          } else {
            const progress = await client.query("SELECT max((event_data->>'positionMs')::int) AS position FROM protefl_diagnostic_event WHERE attempt_id=$1 AND event_type='audio_played'", [attemptId]);
            const audioPosition = Number(progress.rows[0].position ?? 0);
            const elapsed = new Date(attempt.server_now).getTime() - new Date(attempt.listening_started_at).getTime();
            const timeline = await packageJson<{ audioDurationMs: number }>(descriptor.code, descriptor.files.listeningPauses);
            if (!listeningAudioCompleted(audioPosition, elapsed, timeline.audioDurationMs)) throw new Error("listening_incomplete");
          }
        }
        section = "listening";
        if (completesAfterSection(attempt.scope, attempt.delivery_scope, "listening")) {
          const resultData = await calculateSectionResult(client, attemptId, "listening");
          await client.query("INSERT INTO protefl_diagnostic_result(attempt_id,is_primary,result_version,package_version,result_data) VALUES($1,$2,$3,$4,$5)", [attemptId, attempt.is_primary, attempt.scope === "listening" ? attempt.teacher_restarted_by ? descriptor.resultVersions.sectionReset : descriptor.resultVersions.sectionRetake : descriptor.resultVersions.sectionAssignment, attempt.package_version, JSON.stringify(resultData)]);
          await client.query("UPDATE protefl_diagnostic_attempt SET status='completed',current_section='completed',completed_at=now() WHERE id=$1", [attemptId]);
          eventType = "diagnostic_submitted";
        } else {
          await client.query("UPDATE protefl_diagnostic_attempt SET current_section='structure' WHERE id=$1", [attemptId]);
          eventType = "section_finished";
        }
      } else if (attempt.current_section === "structure" && attempt.structure_started_at) {
        section = "structure";
        if (completesAfterSection(attempt.scope, attempt.delivery_scope, "structure")) {
          const resultData = await calculateSectionResult(client, attemptId, "structure");
          await client.query("INSERT INTO protefl_diagnostic_result(attempt_id,is_primary,result_version,package_version,result_data) VALUES($1,$2,$3,$4,$5)", [attemptId, attempt.is_primary, attempt.scope === "structure" ? attempt.teacher_restarted_by ? descriptor.resultVersions.sectionReset : descriptor.resultVersions.sectionRetake : descriptor.resultVersions.sectionAssignment, attempt.package_version, JSON.stringify(resultData)]);
          await client.query("UPDATE protefl_diagnostic_attempt SET status='completed',current_section='completed',completed_at=now() WHERE id=$1", [attemptId]);
          eventType = "diagnostic_submitted";
        } else {
          await client.query("UPDATE protefl_diagnostic_attempt SET current_section='reading' WHERE id=$1", [attemptId]);
          eventType = "section_finished";
        }
      } else throw new Error("action_unavailable");
    } else {
      if (attempt.current_section !== "reading" || !attempt.reading_started_at) throw new Error("action_unavailable");
      if (completesAfterSection(attempt.scope, attempt.delivery_scope, "reading")) {
        const resultData = await calculateSectionResult(client, attemptId, "reading");
        await client.query("INSERT INTO protefl_diagnostic_result(attempt_id,is_primary,result_version,package_version,result_data) VALUES($1,$2,$3,$4,$5)", [attemptId, attempt.is_primary, attempt.scope === "reading" ? attempt.teacher_restarted_by ? descriptor.resultVersions.sectionReset : descriptor.resultVersions.sectionRetake : descriptor.resultVersions.sectionAssignment, attempt.package_version, JSON.stringify(resultData)]);
        await client.query("UPDATE protefl_diagnostic_attempt SET status='completed',current_section='completed',completed_at=now() WHERE id=$1", [attemptId]);
        eventType = "diagnostic_submitted"; section = "reading";
      } else {
      const [keyFile, scoreTables] = await Promise.all([
        packageJson<{ sections: Keys }>(descriptor.code, descriptor.files.answerKey),
        packageScoreTables(descriptor),
      ]);
      const rows = (await client.query(answerQuery, [attemptId])).rows;
      const answers = new Map<string, Choice>();
      for (const row of rows) answers.set(row.section + ":" + row.question_number, row.answer_choice);
      const sections = {} as Record<Section, { correct: number; incorrect: number; omitted: number; total: number; converted: [number, number] | null; conversion: ScoreConversionEvidence | null }>;
      let totalCorrect = 0, incorrect = 0, omitted = 0;
      for (const name of ["listening", "structure", "reading"] as const) {
        const count = keyFile.sections[name].length;
        let correct = 0, answered = 0;
        keyFile.sections[name].forEach((key, index) => {
          const response = answers.get(name + ":" + (index + 1));
          if (response) { answered += 1; if (response === key) correct += 1; }
        });
        const resolvedScore = resolvedSectionScore(scoreTables.source, scoreTables.fallback, name, correct);
        sections[name] = { correct, incorrect: answered - correct, omitted: count - answered, total: count, converted: resolvedScore?.range ?? null, conversion: resolvedScore?.conversion ?? null };
        totalCorrect += correct; incorrect += answered - correct; omitted += count - answered;

      }
      const review = (Object.keys(keyFile.sections) as Section[]).flatMap((name) => keyFile.sections[name].map((correctAnswer, index) => {
        const question = index + 1;
        const selected = answers.get(name + ":" + question) ?? null;
        return { section: name, question, selected, correctAnswer, correct: selected === correctAnswer };
      }));
      const totalRange = convertedTotalRange([sections.listening.converted, sections.structure.converted, sections.reading.converted]);
      const estimated = Object.values(sections).some((item) => item.conversion?.basis === "estimated");
      const convertedTotalConversion = totalRange ? {
        basis: estimated ? "estimated" as const : "source" as const,
        source: estimated ? descriptor.scoreConversionFallback?.label ?? "Approved score crosswalk" : scoreTables.source.source ?? "Package source table",
      } : null;
      const resultData = { sections, total: { correct: totalCorrect, incorrect, omitted, questions: 140 }, convertedTotal: totalRange, convertedTotalConversion, answers: Object.fromEntries(answers), review };
      await client.query("INSERT INTO protefl_diagnostic_result(attempt_id,is_primary,result_version,package_version,result_data) VALUES($1,$2,$3,$4,$5)", [attemptId, attempt.is_primary, descriptor.resultVersions.full, attempt.package_version, JSON.stringify(resultData)]);
      await client.query("UPDATE protefl_diagnostic_attempt SET status='completed',current_section='completed',completed_at=now() WHERE id=$1", [attemptId]);
      eventType = "diagnostic_submitted"; section = "reading";
      }
    }
    await client.query(
      "INSERT INTO protefl_diagnostic_event(attempt_id,idempotency_key,event_type,section,question_number,answer_choice,event_data) VALUES($1,$2,$3,$4,$5,$6,$7)",
      [attemptId, action.requestId, eventType, section, question, choice, JSON.stringify(eventData)],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    if (error instanceof Error && ["listening_incomplete", "action_unavailable", "attempt_unavailable"].includes(error.message)) throw error;
    throw new Error("diagnostic_unavailable");
  } finally {
    client.release();
  }
}

export async function diagnosticAttemptState(actorId: string, attemptId: string, includeDelivery = true) {
  const attempt = await diagnosticAttempt(actorId, attemptId);
  if (!attempt) return null;
  const events = (await getPool().query("SELECT section,question_number,answer_choice,event_type,event_data FROM protefl_diagnostic_event WHERE attempt_id=$1 ORDER BY id", [attemptId])).rows;
  const answers = new Map<string, Choice>(), heard = new Set<number>();
  let lastListeningPositionMs = 0;
  for (const event of events) {
    if (event.event_type === "answer") answers.set(event.section + ":" + event.question_number, event.answer_choice);
    if (event.event_type === "audio_played" && event.question_number) {
      heard.add(Number(event.question_number));
      lastListeningPositionMs = Math.max(lastListeningPositionMs, Number(event.event_data?.positionMs ?? 0));
    }
  }
  const state: Record<string, unknown> = {
    id: String(attempt.id), attemptNumber: Number(attempt.attempt_number), isPrimary: attempt.is_primary === true,
    scope: attempt.scope as "full" | Section,
    deliveryScope: attempt.delivery_scope as "full" | Section,
    parentAttemptId: attempt.parent_attempt_id ? String(attempt.parent_attempt_id) : null,
    sectionRetakeNumber: attempt.section_retake_number ? Number(attempt.section_retake_number) : null,
    packageVersion: Number(attempt.package_version),
    status: attempt.status, currentSection: attempt.current_section, listeningMode: attempt.listening_mode,
    showListeningQuestionText: attempt.show_listening_question_text !== false,
    selectedQuestions: Array.isArray(attempt.selected_questions) ? attempt.selected_questions.map(Number) : null,
    teacherIssuedRestart: attempt.teacher_restarted_by != null,
    listeningStartedAt: attempt.listening_started_at ? new Date(attempt.listening_started_at).toISOString() : null,
    structureStartedAt: attempt.structure_started_at ? new Date(attempt.structure_started_at).toISOString() : null,
    structureDeadlineAt: attempt.structure_deadline_at ? new Date(attempt.structure_deadline_at).toISOString() : null,
    readingStartedAt: attempt.reading_started_at ? new Date(attempt.reading_started_at).toISOString() : null,
    readingDeadlineAt: attempt.reading_deadline_at ? new Date(attempt.reading_deadline_at).toISOString() : null,
    serverTime: new Date(attempt.server_now ?? Date.now()).toISOString(),
    listeningRecoveryPolicy: attempt.listening_recovery_policy ?? "legacy", playbackPauseEnabled: attempt.playback_pause_enabled !== false,
    answers: Object.fromEntries(answers), heardListeningQuestions: [...heard].sort((a, b) => a - b), lastListeningPositionMs,
  };
  if (includeDelivery && (attempt.revision_identity_id || attempt.listening_timeline_version === 0)) {
    const [instructions, timing] = await Promise.all([
      diagnosticInstructions(attempt.resource_code), diagnosticListeningTiming(attempt.resource_code, attempt.listening_timeline_version),
    ]);
    state.delivery = { instructions, timing };
  }
  if (attempt.status === "in_progress" && attempt.current_section === "listening") {
    state.playback = (await getPool().query("SELECT session_data FROM protefl_diagnostic_playback WHERE attempt_id=$1", [attemptId])).rows[0]?.session_data ?? null;
  }
  if (attempt.status === "completed") {
    const result = await getPool().query("SELECT result_data FROM protefl_diagnostic_result WHERE attempt_id=$1", [attemptId]);
    if (result.rows[0]) {
      if (isStandaloneSectionAttempt(attempt)) state.sectionAssignmentResult = result.rows[0].result_data;
      else if (attempt.scope !== "full") state.sectionRetakeResult = result.rows[0].result_data;
      else if (attempt.delivery_scope !== "full") state.sectionAssignmentResult = result.rows[0].result_data;
      else state.result = result.rows[0].result_data;
    }
  }
  if (attempt.status === "completed" && isStandaloneSectionAttempt(attempt)) {
    const latestSectionReset = await getPool().query(
      `SELECT r.result_data
         FROM protefl_diagnostic_attempt d
         JOIN protefl_diagnostic_result r ON r.attempt_id=d.id
        WHERE d.parent_attempt_id=$1 AND d.actor_id=$2 AND d.scope=$3
          AND d.teacher_restarted_by IS NOT NULL AND d.status='completed' AND d.archived_at IS NULL
        ORDER BY d.completed_at DESC,d.attempt_number DESC LIMIT 1`,
      [attempt.id, actorId, attempt.delivery_scope],
    );
    if (latestSectionReset.rows[0]) state.sectionAssignmentResult = latestSectionReset.rows[0].result_data;
  }
  const primary = await getPool().query(
      "SELECT d.id,r.result_data,protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS code FROM protefl_diagnostic_attempt d JOIN protefl_diagnostic_result r ON r.attempt_id=d.id WHERE d.assignment_id=$1 AND d.actor_id=$2 AND d.is_primary=true AND d.archived_at IS NULL",
      [attempt.assignment_id, actorId],
  );
  if (primary.rows[0]) {
    state.primaryAttemptId = String(primary.rows[0].id);
    if (attempt.is_primary !== true) state.primaryResult = attempt.status === "completed"
      ? await projectedScoreConversions(primary.rows[0].code, primary.rows[0].result_data)
      : primary.rows[0].result_data;
  }
  const rootAttemptId = attempt.parent_attempt_id ? String(attempt.parent_attempt_id) : String(attempt.id);
  const pendingResets = await getPool().query(
    `SELECT id,attempt_number,scope,section_retake_number,current_section,created_at
       FROM protefl_diagnostic_attempt
      WHERE parent_attempt_id=$1 AND actor_id=$2 AND teacher_restarted_by IS NOT NULL
        AND status='in_progress' AND archived_at IS NULL
      ORDER BY attempt_number`,
    [rootAttemptId, actorId],
  );
  state.pendingSectionResets = pendingResets.rows.map((row) => ({
    id: String(row.id), attemptNumber: Number(row.attempt_number), section: row.scope as Section,
    sectionRetakeNumber: Number(row.section_retake_number), currentSection: row.current_section as Section,
    createdAt: new Date(row.created_at).toISOString(),
  }));
  if ((attempt.scope === "full" || isStandaloneSectionAttempt(attempt)) && attempt.status === "completed") {
    const retakes = await getPool().query(
      "SELECT d.id,d.scope,d.section_retake_number,d.completed_at,d.teacher_restarted_by,r.result_data,protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS code FROM protefl_diagnostic_attempt d JOIN protefl_diagnostic_result r ON r.attempt_id=d.id WHERE d.parent_attempt_id=$1 AND d.status='completed' AND d.archived_at IS NULL ORDER BY d.completed_at,d.attempt_number",
      [attemptId],
    );
    state.sectionRetakes = await Promise.all(retakes.rows.map(async (row) => ({
      id: String(row.id), section: row.scope as Section, number: Number(row.section_retake_number), teacherIssuedRestart: row.teacher_restarted_by != null, completedAt: new Date(row.completed_at).toISOString(), result: await projectedScoreConversions(row.code, row.result_data),
    })));
    const teacherResets = retakes.rows.filter((row) => row.teacher_restarted_by != null).map((row) => ({ section: row.scope, result: row.result_data })) as CompletedSectionReset[];
    if (teacherResets.length && state.result) state.effectiveResult = effectiveDiagnosticResult(state.result as FullDiagnosticResult, teacherResets);
  }
  if (attempt.status === "completed") {
    const packageCode = String(attempt.resource_code ?? "");
    for (const key of ["result", "effectiveResult", "sectionAssignmentResult", "sectionRetakeResult"] as const) {
      if (state[key]) state[key] = await projectedScoreConversions(packageCode, state[key]);
    }
  }
  if (attempt.status === "completed") {
    const unread = await getPool().query(
      `SELECT c.attempt_id,c.section,c.question_number
         FROM ask_miko_question_conversation c
        WHERE c.attempt_id = ANY($1::uuid[])
          AND EXISTS (
            SELECT 1 FROM ask_miko_conversation_message m
             WHERE m.conversation_id=c.id AND m.message_role='teacher'
               AND m.created_at>coalesce(c.last_learner_read_at,'-infinity'::timestamptz)
          )`,
      [[String(attempt.id), ...(Array.isArray(state.sectionRetakes) ? (state.sectionRetakes as Array<{ id: string }>).map((retake) => retake.id) : [])]],
    );
    state.unreadAskMikoQuestions = unread.rows.map((row) => ({ attemptId: String(row.attempt_id), section: row.section as Section, questionNumber: Number(row.question_number) }));
  }
  return candidateSafeResult(state);
}

/** LFL-125: the attempt lock is shared with answer/finish actions. */
async function playbackConfig(code: string, attempt: { listening_mode: "autoplay" | "question_click"; selected_questions: unknown; playback_pause_enabled?: boolean; listening_timeline_version?: number }): Promise<PlaybackConfig> {
  const timing = await diagnosticListeningTiming(code, attempt.listening_timeline_version);
  return { durationMs: timing.audioDurationMs, pauseEnabled: attempt.playback_pause_enabled !== false, items: timing.questions, selected: Array.isArray(attempt.selected_questions) ? attempt.selected_questions.map(Number) : null, mode: attempt.listening_mode };
}

export async function updateDiagnosticPlayback(actorId: string, attemptId: string, command: PlaybackCommand) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const attempt = (await client.query(
      `SELECT d.*,protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS resource_code,now() AS server_now
       FROM protefl_diagnostic_attempt d JOIN protefl_resource_assignment a ON a.id=d.assignment_id
       JOIN protefl_resource r ON r.id=d.resource_id WHERE d.id=$1 AND d.actor_id=$2
       AND d.status='in_progress' AND d.current_section='listening' AND d.listening_started_at IS NOT NULL
       AND d.archived_at IS NULL AND a.revoked_at IS NULL AND a.starts_at<=now()
       AND (a.ends_at IS NULL OR a.ends_at>now()) FOR UPDATE OF d`, [attemptId, actorId],
    )).rows[0];
    if (!attempt) throw new Error("attempt_unavailable");
    const code = String(attempt.resource_code), hashes = await pinnedPackageHashes(code);
    if (attempt.content_hash !== hashes.contentHash || attempt.timing_map_hash !== hashes.timingMapHash) throw new Error("playback_package_changed");
    const config = await playbackConfig(code, attempt), now = new Date(attempt.server_now).getTime();
    const configurationHash = createHash("sha256").update(JSON.stringify({ mode: config.mode, selected: config.selected, pauseEnabled: config.pauseEnabled, policy: attempt.listening_recovery_policy, timeline: attempt.listening_timeline_version || undefined })).digest("hex");
    const row = (await client.query("SELECT * FROM protefl_diagnostic_playback WHERE attempt_id=$1 FOR UPDATE", [attemptId])).rows[0];
    if (row && (row.content_hash !== attempt.content_hash || row.timing_map_hash !== attempt.timing_map_hash || row.configuration_hash !== configurationHash)) throw new Error("playback_package_changed");
    const acks: Array<{ id: string; fingerprint: string; state: PlaybackSession }> = row?.acknowledgements ?? [];
    const fingerprint = createHash("sha256").update(JSON.stringify(command)).digest("hex");
    const duplicate = acks.find(x => x.id === command.requestId);
    if (duplicate) {
      if (duplicate.fingerprint !== fingerprint) throw new Error("playback_conflict");
      await client.query("COMMIT"); return duplicate.state;
    }
    const priorEvents = row ? [] : (await client.query("SELECT question_number,event_data FROM protefl_diagnostic_event WHERE attempt_id=$1 AND event_type='audio_played' ORDER BY id", [attemptId])).rows;
    const seedPosition = Math.max(0, ...priorEvents.map(x => Number(x.event_data?.positionMs ?? 0)));
    const prior: PlaybackSession = row?.session_data ?? initialPlayback(config, now, seedPosition, priorEvents.map(x => Number(x.question_number)));
    if (!row && !["claim", "takeover"].includes(command.type)) throw new Error("playback_conflict");
    const next = advancePlayback(prior, command, config, now);
    // Compatibility markers only; the checkpoint row is the precise cursor.
    for (const question of next.heard.filter(x => !prior.heard.includes(x))) {
      const positionMs = config.items.find(x => x.question === question)!.answerWindowStartMs;
      await client.query("INSERT INTO protefl_diagnostic_event(attempt_id,event_type,section,question_number,event_data,idempotency_key) VALUES($1,'audio_played','listening',$2,$3,$4)", [attemptId, question, { positionMs }, randomUUID()]);
    }
    if (next.phase === "completed" && prior.phase !== "completed" && attempt.listening_recovery_policy === "legacy" && !config.selected?.length && config.mode === "autoplay") {
      await client.query("INSERT INTO protefl_diagnostic_event(attempt_id,event_type,section,question_number,event_data,idempotency_key) VALUES($1,'audio_played','listening',$4,$2,$3)", [attemptId, { positionMs: config.durationMs, final: true }, randomUUID(), config.items.at(-1)!.question]);
    }
    acks.push({ id: command.requestId, fingerprint, state: next });
    await client.query(`INSERT INTO protefl_diagnostic_playback(attempt_id,content_hash,timing_map_hash,session_data,acknowledgements,configuration_hash)
      VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(attempt_id) DO UPDATE SET session_data=$4,acknowledgements=$5,updated_at=now()`,
      [attemptId, attempt.content_hash, attempt.timing_map_hash, next, JSON.stringify(acks.slice(-16)), configurationHash]);
    await client.query("COMMIT"); return next;
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

export async function diagnosticPauseSetting() {
  return (await getPool().query("SELECT pause_enabled FROM protefl_playback_settings WHERE singleton=true")).rows[0]?.pause_enabled !== false;
}
export async function setDiagnosticPauseSetting(actorId: string, enabled: boolean) {
  const changed = await getPool().query("UPDATE protefl_playback_settings SET pause_enabled=$2,updated_by=$1,updated_at=now() WHERE singleton=true AND EXISTS(SELECT 1 FROM app_user WHERE id=$1 AND role='admin') RETURNING pause_enabled", [actorId, enabled]);
  if (!changed.rowCount) throw new Error("admin_required");
}
