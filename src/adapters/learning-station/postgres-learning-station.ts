import { subjectMilestone, type CheckEvidence } from "@/domain/learning-station/subject-milestones";
import { practiceHistory } from "./practice-history";
import { selectionSignal } from "@/domain/learning-station/selection-signal";
import { randomInt } from "node:crypto";
import { subjectLabels } from "@/domain/learning-station/subject-labels";
import { checkpoint, guidedTargets, cues, planBatch, priorities, type Focus } from "@/domain/learning-station/adaptive";
import { composeBatch, choose } from "./studio-provider";
import type { PoolClient } from "pg";

import { getPool } from "@/adapters/db/client";
import { authoredQuestions, clueForSelection, evaluateSelection, type QuestionSnapshot } from "@/domain/learning-station/private-content";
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
  // Events are ordered by their append-only ID. A new clue replaces the
  // previous answer hint, and a later revision replaces that clue.
  const clue = latest && (latest.event_type === "clue" || latest.event_data.correct === false)
    ? clueForSelection(row.snapshot, (latest.event_data.selectedTokenIds as string[] | undefined) ?? [])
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
    signal: selectionSignal(row.snapshot.answerTokenIds, safeEvents.at(-1)),
    currentSelection: latest ? (latest.event_data.selectedTokenIds as string[] | undefined) ?? [] : [],
    currentOutcome: eventCorrectness(events),
    clue,
    revealed: isRevealed,
    solution: isRevealed ? { tokenIds: row.snapshot.answerTokenIds, text: row.snapshot.answerText, basis: row.snapshot.answerBasis } : null,
    answeredCorrectly: eventCorrectness(events) === "correct",
    closed: isRevealed || eventCorrectness(events) === "correct" || eventCorrectness(events) === "uncertain",
    batch: row.snapshot.generationBasis.batch ?? (row.question_kind === "generated" ? -1 : 0),
    ...(eventCorrectness(events) === "correct" ? {labels:subjectLabels(row.snapshot)} : {}),
    cue: row.snapshot.generationBasis.batch === -2 ? null : cues[row.snapshot.generationBasis.focus as Focus] ?? null,
  };
}

async function publicRun(client: PoolClient, learnerId: string, runId: string): Promise<LearningRunView> {
  const run = await runForLearner(client, learnerId, runId);
  const [instances, events] = await Promise.all([instancesForRun(client, run.id), eventsForRun(client, run.id)]);
  const projected = project(instances, events);
  const practices = await practiceHistory(client, learnerId, run.unit_id);
  const checks = practices.runs.some(r=>r.sets.some(s=>s.batch===-2 && s.saved===s.total))
    ? (await client.query<CheckEvidence>(`
        WITH answers AS (
          SELECT q.run_id, q.id,
            (array_agg(e.event_type='answer' AND e.event_data->>'correct'='true' ORDER BY e.id))[1] AS first_try,
            min(e.created_at) FILTER (WHERE e.event_type IN ('reveal','uncertainty')
              OR (e.event_type IN ('answer','revision') AND e.event_data->>'correct'='true')) AS closed
          FROM learning_station_question_instance q
          JOIN learning_station_run r ON r.id=q.run_id AND r.learner_id=q.learner_id
          JOIN learning_station_response_event e ON e.instance_id=q.id AND e.learner_id=q.learner_id
          WHERE r.learner_id=$1 AND r.unit_id=$2 AND q.snapshot #>> '{generationBasis,family}'='subject-check.v1'
          GROUP BY q.run_id,q.id
        )
        SELECT run_id AS run, bool_and(first_try IS TRUE) AS "firstTry", max(closed)::text AS completed
        FROM answers GROUP BY run_id HAVING count(closed)=3`,[learnerId,unit.id])).rows : [];
  const active = projected.find((question) => !question.closed) ?? null;
  return {
    milestone: subjectMilestone(checks),
    practices,
    runId: run.id,
    unitId: run.unit_id,
    templateVersion: run.template_version,
    createdAt: new Date(run.created_at).toISOString(),
    instances: projected,
    activeInstanceId: active?.id ?? null,
    canAdvance: active === null,
  };
}

export async function createLearningRun(learnerId: string, requestId: string, check = false): Promise<LearningRunView> {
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
      let questions = authoredQuestions;
      if (check) {
        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [learnerId]);
        const past = await client.query<{sentence:string}>(`
          SELECT q.snapshot->>'sentence' AS sentence FROM learning_station_question_instance q
          JOIN learning_station_run r ON r.id=q.run_id AND r.learner_id=q.learner_id
          WHERE r.learner_id=$1 AND r.unit_id=$2`,[learnerId,unit.id]);
        const fresh = checkpoint(new Set(past.rows.map(row=>row.sentence)), randomInt(432));
        if (fresh.includes(null)) throw new LearningStationError("check_exhausted",409);
        questions = fresh.filter(q=>q!==null);
      }
      for (const [index, question] of questions.entries()) {
        await client.query(
          `INSERT INTO learning_station_question_instance
             (run_id,learner_id,ordinal,question_kind,content_version,generator_version,snapshot)
           VALUES ($1,$2,$3,'authored',$4,NULL,$5::jsonb)`,
          [run.id, learnerId, index + 1, question.contentVersion, JSON.stringify(question)],
        );
      }
    }
    const result = await publicRun(client, learnerId, run.id);
    if ((result.instances[0]?.batch === -2) !== check) throw new LearningStationError("idempotency_conflict",409);
    return result;
  });
}

export async function getLearningRun(learnerId: string, runId: string): Promise<LearningRunView> {
  return transaction((client) => publicRun(client, learnerId, runId));
}

// This server-only read keeps the immutable answer basis out of public run DTOs.
// Callers must pass the selected item through the release policy before provider use.
export async function askMikoPracticeQuestion(learnerId: string, runId: string, instanceId: string) {
  const run = await getLearningRun(learnerId, runId);
  const question = run.instances.find((item) => item.id === instanceId);
  if (!question) throw new LearningStationError("question_unavailable", 404);
  const result = await getPool().query<{ snapshot: QuestionSnapshot }>(
    `SELECT q.snapshot FROM learning_station_question_instance q
       JOIN learning_station_run r ON r.id=q.run_id AND r.learner_id=q.learner_id
      WHERE r.learner_id=$1 AND r.id=$2 AND q.id=$3`, [learnerId, runId, instanceId],
  );
  const snapshot = result.rows[0]?.snapshot;
  if (!snapshot) throw new LearningStationError("question_unavailable", 404);
  return { question, privateAnswer: { text: snapshot.answerText, basis: snapshot.answerBasis } };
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
          ? "That selection brings the complete subject together. Let’s move on."
          : input.action === "answer" ? clueForSelection(questionRow.snapshot, selected)
            : input.action === "uncertainty" ? "It is fine to be unsure. Read the sentence again, ask for one clue, or reveal the worked explanation."
              : null;
      return { run: await publicRun(client, input.learnerId, input.runId), feedback };
    }
    const currentActive = project(await instancesForRun(client, input.runId), events).find(item => !item.closed);
    if (currentActive?.id !== input.instanceId || current.closed) {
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
        ? "That selection brings the complete subject together. Let’s move on."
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


function project(rows: InstanceRow[], events: EventRow[]) {
  const grouped = new Map<string, EventRow[]>();
  for (const event of events) {
    const list = grouped.get(event.instance_id) ?? [];
    list.push(event);
    grouped.set(event.instance_id, list);
  }
  return rows.map(row => publicInstance(row, grouped.get(row.id) ?? []));
}

async function evidence(client: PoolClient, runId: string) {
  const rows = await instancesForRun(client, runId);
  const events = await eventsForRun(client, runId);
  const views = project(rows, events);
  return { events, views, history: rows.map((row,i) => ({question:row.snapshot, events:views[i].events})) };
}

// Bound the instructional memory to recent compatible items, regardless of run.
// The original runs remain intact and reviewable.
async function unitMemory(client:PoolClient, learnerId:string) {
  const recent = await client.query<InstanceRow>(`
    SELECT q.* FROM learning_station_question_instance q
    JOIN learning_station_run r ON r.id=q.run_id AND r.learner_id=q.learner_id
    WHERE r.learner_id=$1 AND r.unit_id=$2 AND q.content_version=$3
    ORDER BY q.created_at DESC,q.ordinal DESC,q.id DESC LIMIT 80`,[learnerId,unit.id,unit.version]);
  const rows = recent.rows.reverse();
  const events = await client.query<EventRow>(
    "SELECT id,instance_id,event_type,event_data,created_at FROM learning_station_response_event WHERE learner_id=$1 AND instance_id=ANY($2::uuid[]) ORDER BY id",
    [learnerId,rows.map(r=>r.id)]);
  const views = project(rows,events.rows);
  const history = rows.map((row,i)=>({question:row.snapshot,events:views[i].events}));
  // Earlier guided choices stop directing practice once a generated example
  // has been attempted. A new guided visit may suggest support again.
  const lastPractice = history.flatMap(h=>h.question.kind==="generated" ? h.events.map(e=>e.createdAt) : []).sort().at(-1);
  const guided = await client.query<{step:number;picked:number[]}>(`
    SELECT DISTINCT ON (step) step,picked FROM learning_station_guided
    WHERE learner_id=$1 AND version='guided-dog.v1'
      AND created_at>greatest(now()-interval '14 days',$2::timestamptz)
    ORDER BY step,id DESC`,[learnerId,lastPractice]);
  return {history,guided:guidedTargets(guided.rows)};
}

export async function advanceLearningRun(input: { learnerId: string; runId: string; requestId: string }) {
  const {learnerId,runId,requestId} = input;
  const prepared = await transaction(async client => {
    await runForLearner(client,learnerId,runId);
    const {events,views} = await evidence(client,runId);
    const prior = await client.query("SELECT event_type FROM learning_station_response_event WHERE run_id=$1 AND idempotency_key=$2",[runId,requestId]);
    if (prior.rows.length) {
      if (prior.rows[0].event_type !== "advance") throw new LearningStationError("idempotency_conflict",409);
      return null;
    }
    if (!views.length || views.some(item=>!item.closed)) throw new LearningStationError("finish_question_first",409);
    const batch = Math.max(0,views.at(-1)?.batch ?? 0)+1;
    const {history,guided} = await unitMemory(client,learnerId);
    return {batch,through:events.at(-1)?.id, plan:planBatch(history,batch,randomInt(432),guided)};
  });
  if (!prepared) return getLearningRun(learnerId,runId);
  // Never hold a connection or lock while a provider is working.
  const questions = await composeBatch(prepared.plan);
  return transaction(async client => {
    await runForLearner(client,learnerId,runId,true);
    const events = await eventsForRun(client,runId);
    if (events.at(-1)?.id !== prepared.through) return publicRun(client,learnerId,runId);
    const rows = await instancesForRun(client,runId);
    const ordinal = (rows.at(-1)?.ordinal ?? 0)+1;
    const inserted = await client.query<{id:string;ordinal:number}>(
      `INSERT INTO learning_station_question_instance
       (run_id,learner_id,ordinal,question_kind,content_version,generator_version,snapshot)
       SELECT $1,$2,($3::integer+n-1)::integer,'generated',q->>'contentVersion',q->>'generatorVersion',q
       FROM jsonb_array_elements($4::jsonb) WITH ORDINALITY AS batch(q,n) RETURNING id,ordinal`,
      [runId,learnerId,ordinal,JSON.stringify(questions)]);
    await client.query(
      `INSERT INTO learning_station_response_event
       (run_id,instance_id,learner_id,idempotency_key,event_type,event_data)
       VALUES ($1,$2,$3,$4,'advance',$5::jsonb)`,
      [runId,inserted.rows.find(row=>row.ordinal===ordinal)!.id,learnerId,requestId,JSON.stringify({ordinal,batch:prepared.batch})]);
    return publicRun(client,learnerId,runId);
  });
}

export async function latestPractice(learnerId:string) {
  const result = await getPool().query(
    `SELECT r.id FROM learning_station_run r
     WHERE r.learner_id=$1 AND r.unit_id=$2
     ORDER BY greatest(r.created_at, (
       SELECT max(e.created_at) FROM learning_station_response_event e
       WHERE e.run_id=r.id AND e.learner_id=r.learner_id
     )) DESC, r.id DESC LIMIT 1`, [learnerId,unit.id],
  );
  return result.rows[0] ? getLearningRun(learnerId,result.rows[0].id) : null;
}

export async function reflection(learnerId:string,runId:string) {
  const version="station-reflection.v1";
  const record = await transaction(async client=>{
    await runForLearner(client,learnerId,runId);
    const {events,views} = await evidence(client,runId);
    const {history} = await unitMemory(client,learnerId);
    const through = events.filter(e=>e.event_type!=="advance").at(-1)?.id;
    if (!through) throw new LearningStationError("practice_first",409);
    const saved = await client.query("SELECT lines,source FROM learning_station_reflection WHERE run_id=$1 AND learner_id=$2 AND through_event=$3 AND contract_version=$4",[runId,learnerId,through,version]);
    const observed = views.filter(view=>view.events.length);
    const revised = observed.find(view=>view.events.some(e=>e.type==="revision" && e.correct));
    const independent = observed.find(view=>view.events[0]?.correct);
    const example = revised ?? independent ?? observed.at(-1)!;
    const fact = revised ? "We found the whole subject after revising our choice." : independent ? "We found the subject on our first try here." : "We explored which words belong together.";
    return {through, saved:saved.rows[0], sentence:example.sentence, fact, targets:priorities(history)};
  });
  if (record.saved) return record.saved;
  const groups = [[record.fact, "In this example, " + record.fact.replace(/^We /,"we ")],record.targets.map(t=>cues[t])];
  const picks=await choose("Write a short inclusive English learning reflection by selecting a grounded observation and a relevant next step. Prefer the first target unless a more specific one fits. No grades or claims of mastery.",groups,groups.map(g=>g.length));
  const lines=[record.sentence,...groups.map((group,i)=>group[picks?.[i] ?? 0])];
  await getPool().query("INSERT INTO learning_station_reflection(run_id,learner_id,through_event,contract_version,source,lines) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING",[runId,learnerId,record.through,version,picks?"model":"local",JSON.stringify(lines)]);
  return (await getPool().query("SELECT lines,source FROM learning_station_reflection WHERE run_id=$1 AND learner_id=$2 AND through_event=$3 AND contract_version=$4",[runId,learnerId,record.through,version])).rows[0];
}
