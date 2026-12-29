import type { PoolClient } from "pg";

import { getPool } from "@/adapters/db/client";
import { authoredQuestions, clueForSelection, evaluateSelection, makeAdaptiveQuestion, type LearningSignal, type QuestionSnapshot } from "@/domain/learning-station/private-content";
import type { LearningActionReply, LearningQuestionView, LearningRunView } from "@/domain/learning-station/contracts";
import { unit } from "@/domain/learning-station/subjects";

export class LearningStationError extends Error {
  constructor(readonly code: string, readonly status = 400) { super(code); }
}

type RunRow = { id: string; learner_id: string; unit_id: string; template_version: string; created_at: Date };
type InstanceRow = { id: string; run_id: string; ordinal: number; question_kind: "authored" | "generated"; snapshot: QuestionSnapshot; created_at: Date };
type EventRow = { id: string; instance_id: string; event_type: string; event_data: Record<string, unknown>; created_at: Date };
type LearningEventType = "answer" | "revision" | "uncertainty" | "clue" | "reveal" | "advance";

async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const value = await work(client);
    await client.query("COMMIT");
    return value;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally { client.release(); }
}

async function runForLearner(client: PoolClient, learnerId: string, runId: string, lock = false) {
  const result = await client.query<RunRow>(
    `SELECT id, learner_id, unit_id, template_version, created_at
       FROM learning_station_run WHERE id=$1 AND learner_id=$2 ${lock ? "FOR UPDATE" : ""}`,
    [runId, learnerId],
  );
  if (!result.rows[0]) throw new LearningStationError("run_unavailable", 404);
  return result.rows[0];
}

async function instancesForRun(client: PoolClient, runId: string) {
  const result = await client.query<InstanceRow>(
    `SELECT id,run_id,ordinal,question_kind,snapshot,created_at
       FROM learning_station_question_instance WHERE run_id=$1 ORDER BY ordinal`, [runId],
  );
  return result.rows;
}

async function eventsForRun(client: PoolClient, runId: string) {
  const result = await client.query<EventRow>(
    `SELECT id,instance_id,event_type,event_data,created_at
       FROM learning_station_response_event WHERE run_id=$1 ORDER BY id`, [runId],
  );
  return result.rows;
}

function eventCorrectness(events: EventRow[]): "correct" | "incorrect" | "uncertain" | null {
  for (const event of [...events].reverse()) {
    if (event.event_type === "answer" || event.event_type === "revision") return event.event_data.correct === true ? "correct" : "incorrect";
    if (event.event_type === "uncertainty") return "uncertain";
  }
  return null;
}

function latestSelection(events: EventRow[]) {
  return [...events].reverse().find((event) => event.event_type === "answer" || event.event_type === "revision" || event.event_type === "clue");
}

function publicInstance(row: InstanceRow, allEvents: EventRow[]): LearningQuestionView {
  const events = allEvents.filter((event) => event.instance_id === row.id);
  const latest = latestSelection(events);
  const isRevealed = events.some((event) => event.event_type === "reveal");
  const safeEvents = events.filter((event) => event.event_type !== "advance").map((event) => ({
    type: event.event_type as "answer" | "revision" | "uncertainty" | "clue" | "reveal",
    selectedTokenIds: Array.isArray(event.event_data.selectedTokenIds) ? event.event_data.selectedTokenIds.filter((id): id is string => typeof id === "string") : [],
    correct: event.event_type === "answer" || event.event_type === "revision" ? event.event_data.correct === true : null,
    createdAt: event.created_at.toISOString(),
  }));
  const clueEvent = [...events].reverse().find((event) => event.event_type === "clue");
  const answerEvent = [...events].reverse().find((event) => event.event_type === "answer" || event.event_type === "revision");
  const clue = answerEvent && answerEvent.event_data.correct !== true
    ? clueForSelection(row.snapshot, (answerEvent.event_data.selectedTokenIds as string[] | undefined) ?? [])
    : clueEvent && (!answerEvent || Number(clueEvent.id) > Number(answerEvent.id))
      ? clueForSelection(row.snapshot, (clueEvent.event_data.selectedTokenIds as string[] | undefined) ?? [])
      : null;
  return {
    id: row.id,
    ordinal: row.ordinal,
    kind: row.question_kind,
    contentVersion: row.snapshot.contentVersion,
    generatorVersion: row.snapshot.generatorVersion,
    supportLevel: row.snapshot.supportLevel,
    prompt: row.snapshot.prompt,
    sentence: row.snapshot.sentence,
    tokens: row.snapshot.tokens,
    events: safeEvents,
    currentSelection: latest ? (latest.event_data.selectedTokenIds as string[] | undefined) ?? [] : [],
    currentOutcome: eventCorrectness(events),
    clue,
    revealed: isRevealed,
    solution: isRevealed ? { tokenIds: row.snapshot.answerTokenIds, text: row.snapshot.answerText, basis: row.snapshot.answerBasis } : null,
    answeredCorrectly: eventCorrectness(events) === "correct",
    closed: isRevealed || eventCorrectness(events) === "correct",
  };
}

async function publicRun(client: PoolClient, learnerId: string, runId: string): Promise<LearningRunView> {
  const run = await runForLearner(client, learnerId, runId);
  const [instances, events] = await Promise.all([instancesForRun(client, run.id), eventsForRun(client, run.id)]);
  const projected = instances.map((row) => publicInstance(row, events));
  const active = projected.find((question) => !question.closed) ?? null;
  return {
    runId: run.id,
    unitId: run.unit_id,
    templateVersion: run.template_version,
    createdAt: new Date(run.created_at).toISOString(),
    instances: projected,
    activeInstanceId: active?.id ?? null,
    canAdvance: active === null,
  };
}

export async function createLearningRun(learnerId: string, requestId: string): Promise<LearningRunView> {
  return transaction(async (client) => {
    const inserted = await client.query<RunRow>(
      `INSERT INTO learning_station_run (learner_id,unit_id,template_version,start_key)
       VALUES ($1,$2,$3,$4) ON CONFLICT (learner_id,start_key) DO NOTHING
       RETURNING id,learner_id,unit_id,template_version,created_at`,
      [learnerId, unit.id, unit.version, requestId],
    );
    const run = inserted.rows[0] ?? (await client.query<RunRow>(
      `SELECT id,learner_id,unit_id,template_version,created_at
         FROM learning_station_run WHERE learner_id=$1 AND start_key=$2`, [learnerId, requestId],
    )).rows[0];
    if (!run) throw new LearningStationError("run_create_failed", 503);
    if (inserted.rows[0]) {
      for (const [index, question] of authoredQuestions.entries()) {
        await client.query(
          `INSERT INTO learning_station_question_instance
             (run_id,learner_id,ordinal,question_kind,content_version,generator_version,snapshot)
           VALUES ($1,$2,$3,'authored',$4,NULL,$5::jsonb)`,
          [run.id, learnerId, index + 1, question.contentVersion, JSON.stringify(question)],
        );
      }
    }
    return publicRun(client, learnerId, run.id);
  });
}

export async function getLearningRun(learnerId: string, runId: string): Promise<LearningRunView> {
  return transaction((client) => publicRun(client, learnerId, runId));
}

function validateTokenSelection(question: QuestionSnapshot, ids: string[]) {
  if (ids.length > question.tokens.length || new Set(ids).size !== ids.length || ids.some((id) => !question.tokens.some((token) => token.id === id))) {
    throw new LearningStationError("selection_invalid", 400);
  }
}

export async function recordLearningEvent(input: {
  learnerId: string; runId: string; instanceId: string; requestId: string;
  action: "answer" | "uncertainty" | "clue" | "reveal"; selectedTokenIds?: string[];
}): Promise<LearningActionReply> {
  return transaction(async (client) => {
    await runForLearner(client, input.learnerId, input.runId, true);
    const questionResult = await client.query<InstanceRow>(
      `SELECT id,run_id,ordinal,question_kind,snapshot,created_at
         FROM learning_station_question_instance WHERE id=$1 AND run_id=$2`, [input.instanceId, input.runId],
    );
    const questionRow = questionResult.rows[0];
    if (!questionRow) throw new LearningStationError("question_unavailable", 404);
    const selected = input.selectedTokenIds ?? [];
    validateTokenSelection(questionRow.snapshot, selected);
    const events = await eventsForRun(client, input.runId);
    const current = publicInstance(questionRow, events.filter((event) => event.instance_id === questionRow.id));
    const previous = await client.query<EventRow>(
      `SELECT id,instance_id,event_type,event_data,created_at FROM learning_station_response_event
        WHERE run_id=$1 AND idempotency_key=$2`,
      [input.runId, input.requestId],
    );
    if (previous.rows[0]) {
      const existing = previous.rows[0];
      const matchesType = input.action === "answer"
        ? existing.event_type === "answer" || existing.event_type === "revision"
        : existing.event_type === input.action;
      const existingSelection = Array.isArray(existing.event_data.selectedTokenIds) ? existing.event_data.selectedTokenIds : [];
      if (existing.instance_id !== input.instanceId || !matchesType || JSON.stringify(existingSelection) !== JSON.stringify(selected)) {
        throw new LearningStationError("idempotency_conflict", 409);
      }
      const feedback = input.action === "clue" ? clueForSelection(questionRow.snapshot, selected)
        : input.action === "answer" && existing.event_data.correct === true
          ? "That selection brings the complete subject together. You can move on or reveal the worked explanation."
          : input.action === "answer" ? clueForSelection(questionRow.snapshot, selected)
            : input.action === "uncertainty" ? "It is fine to be unsure. Read the sentence again, ask for one clue, or reveal the worked explanation."
              : null;
      return { run: await publicRun(client, input.learnerId, input.runId), feedback };
    }
    const currentActive = instancesForRun(client, input.runId).then((rows) => rows.find((row) => {
      const rowEvents = events.filter((event) => event.instance_id === row.id);
      return !publicInstance(row, rowEvents).closed;
    }));
    if ((await currentActive)?.id !== input.instanceId || current.revealed || current.answeredCorrectly) {
      throw new LearningStationError("question_closed", 409);
    }
    let eventType: LearningEventType = input.action;
    let eventData: Record<string, unknown> = {};
    let feedback: string | null = null;
    if (input.action === "answer") {
      const hasPriorAnswer = events.some((event) => event.instance_id === input.instanceId && (event.event_type === "answer" || event.event_type === "revision"));
      eventType = hasPriorAnswer ? "revision" : "answer";
      eventData = { selectedTokenIds: selected, correct: evaluateSelection(questionRow.snapshot, selected) };
      feedback = eventData.correct === true
        ? "That selection brings the complete subject together. You can move on or reveal the worked explanation."
        : clueForSelection(questionRow.snapshot, selected);
    } else if (input.action === "uncertainty") {
      eventType = "uncertainty";
      feedback = "It is fine to be unsure. Read the sentence again, ask for one clue, or reveal the worked explanation.";
    } else if (input.action === "clue") {
      eventData = { selectedTokenIds: selected };
      feedback = clueForSelection(questionRow.snapshot, selected);
    }
    await client.query(
      `INSERT INTO learning_station_response_event
         (run_id,instance_id,learner_id,idempotency_key,event_type,event_data)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
      [input.runId, input.instanceId, input.learnerId, input.requestId, eventType, JSON.stringify(eventData)],
    );
    return { run: await publicRun(client, input.learnerId, input.runId), feedback };
  });
}

export async function revealLearningAnswer(input: { learnerId: string; runId: string; instanceId: string; requestId: string }) {
  return recordLearningEvent({ ...input, action: "reveal" });
}

export async function advanceLearningRun(input: { learnerId: string; runId: string; requestId: string }) {
  return transaction(async (client) => {
    await runForLearner(client, input.learnerId, input.runId, true);
    const existingEvent = await client.query<EventRow>(
      `SELECT id,instance_id,event_type,event_data,created_at FROM learning_station_response_event
        WHERE run_id=$1 AND idempotency_key=$2`, [input.runId, input.requestId],
    );
    if (existingEvent.rows[0]) {
      if (existingEvent.rows[0].event_type !== "advance") throw new LearningStationError("idempotency_conflict", 409);
      return publicRun(client, input.learnerId, input.runId);
    }
    const instances = await instancesForRun(client, input.runId);
    const events = await eventsForRun(client, input.runId);
    const projected = instances.map((row) => publicInstance(row, events.filter((event) => event.instance_id === row.id)));
    if (projected.some((question) => !question.closed)) throw new LearningStationError("finish_question_first", 409);
    const openAdaptive = instances.find((row) => row.question_kind === "generated" && !publicInstance(row, events.filter((event) => event.instance_id === row.id)).closed);
    if (openAdaptive) return publicRun(client, input.learnerId, input.runId);
    const ordinal = (instances.at(-1)?.ordinal ?? 0) + 1;
    const latestSignal = projected.map((question) => eventCorrectness(events.filter((event) => event.instance_id === question.id))).filter((value): value is LearningSignal => value !== null).at(-1) ?? "uncertain";
    const question = makeAdaptiveQuestion(input.runId, ordinal, latestSignal);
    const inserted = await client.query<{ id: string }>(
      `INSERT INTO learning_station_question_instance
         (run_id,learner_id,ordinal,question_kind,content_version,generator_version,snapshot)
       VALUES ($1,$2,$3,'generated',$4,$5,$6::jsonb) RETURNING id`,
      [input.runId, input.learnerId, ordinal, question.contentVersion, question.generatorVersion, JSON.stringify(question)],
    );
    await client.query(
      `INSERT INTO learning_station_response_event
         (run_id,instance_id,learner_id,idempotency_key,event_type,event_data)
       VALUES ($1,$2,$3,$4,'advance',$5::jsonb)`,
      [input.runId, inserted.rows[0].id, input.learnerId, input.requestId, JSON.stringify({ ordinal, signal: latestSignal })],
    );
    return publicRun(client, input.learnerId, input.runId);
  });
}
