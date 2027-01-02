import type { Pool, PoolClient } from "pg";
import { AskMikoProviderError, validateAskMikoReply, type AskMikoProvider, type AskMikoProviderTurn } from "@/application/ask-miko";
import { getPool } from "@/adapters/db/client";
import { queueLearningStationMiko } from "@/adapters/feedback/ask-miko-jobs";
import { askMikoPracticeQuestion, LearningStationError } from "@/adapters/learning-station/postgres-learning-station";
import { unit } from "@/domain/learning-station/subjects";
import { buildLearningStationAskMikoContext, containsUnreleasedAnswer } from "./ask-miko-context";

export type LearningStationAskMikoScope = {
  stage: "explore" | "guided" | "practice";
  lessonRevision: string;
  runId?: string;
  instanceId?: string;
};
export type LearningStationAskMikoMessage = {
  messageId: string;
  clientMessageId?: string;
  messageRole: "learner" | "ask_miko";
  messageText: string;
  createdAt: string;
};
export type LearningStationAskMikoConversation = {
  contractVersion: "learning-station-ask-miko-conversation.v1";
  conversationId: string | null;
  stage: LearningStationAskMikoScope["stage"];
  lessonRevision: string;
  messages: LearningStationAskMikoMessage[];
  generatingSince?: string;
  retryMessageId?: string;
  errorCode?: string;
};

type AskMikoQueryable = Pool | PoolClient;

function unavailable() { return new LearningStationError("conversation_unavailable", 404); }

async function assertScope(client: AskMikoQueryable, learnerId: string, scope: LearningStationAskMikoScope, lock = false) {
  const assignment = await client.query(
    `SELECT id FROM learning_station_assignment WHERE learner_id=$1 AND revoked_at IS NULL ${lock ? "FOR SHARE" : ""}`,
    [learnerId],
  );
  if (!assignment.rowCount) throw new LearningStationError("station_assignment_required", 403);
  if (scope.stage === "practice") {
    if (!scope.runId || !scope.instanceId) throw unavailable();
    const question = await client.query(
      `SELECT 1 FROM learning_station_run r
         JOIN learning_station_question_instance q ON q.run_id=r.id AND q.learner_id=r.learner_id
        WHERE r.id=$1 AND r.learner_id=$2 AND q.id=$3 AND q.content_version=$4`,
      [scope.runId, learnerId, scope.instanceId, scope.lessonRevision],
    );
    if (!question.rowCount) throw unavailable();
  } else if (scope.runId || scope.instanceId || scope.lessonRevision !== unit.version) throw unavailable();
}

function scopeValues(learnerId: string, scope: LearningStationAskMikoScope) {
  return [learnerId, unit.id, scope.stage, scope.lessonRevision, scope.runId ?? null, scope.instanceId ?? null];
}
const scopePredicate = `learner_id=$1 AND unit_id=$2 AND stage=$3 AND lesson_revision=$4
  AND (($5::uuid IS NULL AND run_id IS NULL) OR run_id=$5)
  AND (($6::uuid IS NULL AND instance_id IS NULL) OR instance_id=$6)`;

async function findConversation(client: AskMikoQueryable, learnerId: string, scope: LearningStationAskMikoScope, lock = false) {
  return client.query<{ id: string }>(
    `SELECT id FROM learning_station_ask_miko_conversation WHERE ${scopePredicate} ${lock ? "FOR UPDATE" : ""}`,
    scopeValues(learnerId, scope),
  );
}

async function loadConversation(learnerId: string, scope: LearningStationAskMikoScope, conversationId: string | null): Promise<LearningStationAskMikoConversation> {
  if (!conversationId) return { contractVersion: "learning-station-ask-miko-conversation.v1", conversationId: null, stage: scope.stage, lessonRevision: scope.lessonRevision, messages: [] };
  const rows = await getPool().query(
    `SELECT id,client_message_id,message_role,message_text,created_at
       FROM learning_station_ask_miko_message WHERE conversation_id=$1 ORDER BY sequence_number`, [conversationId],
  );
  const messages = rows.rows.map((row) => ({
    messageId: String(row.id),
    ...(row.client_message_id ? { clientMessageId: String(row.client_message_id) } : {}),
    messageRole: row.message_role as LearningStationAskMikoMessage["messageRole"],
    messageText: String(row.message_text),
    createdAt: new Date(row.created_at).toISOString(),
  }));
  const lastLearnerIndex = messages.findLastIndex((message) => message.messageRole === "learner");
  const unanswered = lastLearnerIndex >= 0 && !messages.slice(lastLearnerIndex + 1).some((message) => message.messageRole === "ask_miko");
  return {
    contractVersion: "learning-station-ask-miko-conversation.v1", conversationId, stage: scope.stage, lessonRevision: scope.lessonRevision, messages,
    ...(unanswered ? { retryMessageId: messages[lastLearnerIndex].messageId } : {}),
  };
}

export async function readLearningStationAskMikoConversation(learnerId: string, scope: LearningStationAskMikoScope) {
  const pool = getPool();
  await assertScope(pool, learnerId, scope);
  const found = await findConversation(pool, learnerId, scope);
  return loadConversation(learnerId, scope, found.rows[0] ? String(found.rows[0].id) : null);
}

export async function askMikoLearningStationTurn(
  learnerId: string,
  scope: LearningStationAskMikoScope,
  messageText: string,
  clientMessageId: string,
  provider: AskMikoProvider | (() => AskMikoProvider),
  providerModel: string,
  retryMessageId?: string,
  background = false,
) {
  const pool = getPool();
  const client = await pool.connect();
  let conversationId = "";
  let learnerMessageId = "";
  let history: AskMikoProviderTurn[] = [];
  let alreadyAnswered = false;
  try {
    await client.query("BEGIN");
    await assertScope(client, learnerId, scope, true);
    await client.query(
      `INSERT INTO learning_station_ask_miko_conversation(learner_id,unit_id,stage,lesson_revision,run_id,instance_id)
       VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`, scopeValues(learnerId, scope),
    );
    const conversation = await findConversation(client, learnerId, scope, true);
    if (!conversation.rowCount) throw unavailable();
    conversationId = String(conversation.rows[0].id);
    const prior = await client.query(
      `SELECT id,client_message_id,message_role,message_text FROM learning_station_ask_miko_message
        WHERE conversation_id=$1 ORDER BY sequence_number FOR UPDATE`, [conversationId],
    );
    const messages = prior.rows;
    const lastLearnerIndex = messages.findLastIndex((row) => row.message_role === "learner");
    const pending = lastLearnerIndex >= 0 && !messages.slice(lastLearnerIndex + 1).some((row) => row.message_role === "ask_miko") ? messages[lastLearnerIndex] : null;
    if (retryMessageId) {
      if (!pending || String(pending.id) !== retryMessageId || String(pending.message_text) !== messageText || (pending.client_message_id && String(pending.client_message_id) !== clientMessageId)) throw new LearningStationError("retry_unavailable", 404);
      learnerMessageId = retryMessageId;
      history = messages.slice(0, lastLearnerIndex).map((row) => ({ messageRole: row.message_role as AskMikoProviderTurn["messageRole"], messageText: String(row.message_text) }));
    } else {
      const existingIndex = clientMessageId ? messages.findIndex((row) => row.message_role === "learner" && String(row.client_message_id ?? "") === clientMessageId) : -1;
      if (existingIndex >= 0) {
        if (String(messages[existingIndex].message_text) !== messageText) throw new LearningStationError("retry_unavailable", 404);
        learnerMessageId = String(messages[existingIndex].id);
        alreadyAnswered = messages.slice(existingIndex + 1).some((row) => row.message_role === "ask_miko");
        if (!alreadyAnswered) history = messages.filter((_, index) => index !== existingIndex).map((row) => ({ messageRole: row.message_role as AskMikoProviderTurn["messageRole"], messageText: String(row.message_text) }));
      } else {
        if (pending) throw new LearningStationError("retry_required", 409);
        const sequence = Number((await client.query("SELECT coalesce(max(sequence_number),0)::int+1 AS sequence FROM learning_station_ask_miko_message WHERE conversation_id=$1", [conversationId])).rows[0].sequence);
        const inserted = await client.query(
          `INSERT INTO learning_station_ask_miko_message(conversation_id,sequence_number,message_role,message_text,contract_version,client_message_id)
           VALUES($1,$2,'learner',$3,'learning-station-ask-miko-message.v1',$4) RETURNING id`, [conversationId, sequence, messageText, clientMessageId],
        );
        learnerMessageId = String(inserted.rows[0].id);
        history = messages.map((row) => ({ messageRole: row.message_role as AskMikoProviderTurn["messageRole"], messageText: String(row.message_text) }));
      }
    }
    if (background && !alreadyAnswered) await queueLearningStationMiko(client, learnerMessageId);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally { client.release(); }

  if (alreadyAnswered) return loadConversation(learnerId, scope, conversationId);
  if (background) return { ...(await loadConversation(learnerId, scope, conversationId)), retryMessageId: learnerMessageId };

  try {
    await assertScope(pool, learnerId, scope);
    const practiceSource = scope.stage === "practice"
      ? await askMikoPracticeQuestion(learnerId, scope.runId!, scope.instanceId!)
      : undefined;
    const learningContext = buildLearningStationAskMikoContext({
      stage: scope.stage, messageText, history,
      ...(practiceSource ? { question: practiceSource.question, privateAnswer: practiceSource.privateAnswer } : {}),
    });
    const preReleasePractice = scope.stage === "practice" && practiceSource && !practiceSource.question.revealed;
    const request = {
      contractVersion: "ask-miko-learning-station-provider-request.v1" as const,
      contextKind: "learning_station" as const,
      promptVersion: "ask-miko-learning-station.2027-01-03.v2" as const,
      // Before Reveal, the model gets a general clue task and saved outcome only.
      // The exact learner turn and previous dialogue remain in the private, visible
      // transcript but cannot smuggle the hidden item or answer into provider input.
      messageText: preReleasePractice
        ? "Give one useful, general clue for the current practice objective using only the saved response state. Do not identify or reconstruct the hidden practice item or keyed answer."
        : messageText,
      conversationHistory: preReleasePractice ? [] : history,
      learningContext,
    };
    const activeProvider = typeof provider === "function" ? provider() : provider;
    const reply = validateAskMikoReply(await activeProvider.answer(request));
    if (reply.replyText.length > 20_000) throw new AskMikoProviderError("Ask Miko reply is too long", "provider_schema_invalid");
    if (practiceSource && !learningContext.practice?.answerRelease && containsUnreleasedAnswer(reply.replyText, practiceSource.privateAnswer.text)) {
      throw new AskMikoProviderError("Ask Miko did not preserve the practice answer gate", "provider_answer_gate_violation");
    }
    const writer = await pool.connect();
    try {
      await writer.query("BEGIN");
      await assertScope(writer, learnerId, scope, true);
      await writer.query("SELECT id FROM learning_station_ask_miko_conversation WHERE id=$1 FOR UPDATE", [conversationId]);
      const pending = await writer.query(
        `SELECT learner.id FROM learning_station_ask_miko_message learner
          WHERE learner.conversation_id=$1 AND learner.id=$2 AND learner.message_role='learner'
            AND NOT EXISTS (SELECT 1 FROM learning_station_ask_miko_message answer
              WHERE answer.conversation_id=learner.conversation_id AND answer.message_role='ask_miko'
                AND answer.sequence_number>learner.sequence_number)
          FOR UPDATE OF learner`, [conversationId, learnerMessageId],
      );
      if (pending.rowCount) {
        const sequence = Number((await writer.query("SELECT coalesce(max(sequence_number),0)::int+1 AS sequence FROM learning_station_ask_miko_message WHERE conversation_id=$1", [conversationId])).rows[0].sequence);
        await writer.query(
          `INSERT INTO learning_station_ask_miko_message(conversation_id,sequence_number,message_role,message_text,contract_version,prompt_version,provider_name,model_name)
           VALUES($1,$2,'ask_miko',$3,'learning-station-ask-miko-message.v1','ask-miko-learning-station.2027-01-03.v2','openai',$4)`,
          [conversationId, sequence, reply.replyText, providerModel],
        );
      }
      await writer.query("COMMIT");
    } catch (error) {
      await writer.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally { writer.release(); }
  } catch (error) {
    const safeCode = error instanceof AskMikoProviderError
      ? /^[a-z0-9_]+$/.test(error.safeCode) ? error.safeCode : "provider_error"
      : "ask_miko_internal_error";
    console.warn(JSON.stringify({ event: "ask_miko_generation_failed", contextKind: "learning_station", code: safeCode }));
    return { ...(await loadConversation(learnerId, scope, conversationId)), retryMessageId: learnerMessageId, errorCode: "provider_unavailable" };
  }
  return loadConversation(learnerId, scope, conversationId);
}
