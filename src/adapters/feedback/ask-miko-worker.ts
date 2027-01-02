import { getPool } from "@/adapters/db/client";
import { askMikoLearnerTurn } from "@protefl/adapters/postgres-diagnostic";
import type { AskMikoProvider } from "@/application/ask-miko";
import { askMikoTeaserTurn } from "./ask-miko-teaser-store";
import { createAskMikoProvider } from "./ask-miko-provider-factory";
import { askMikoLearningStationTurn } from "@/adapters/learning-station/ask-miko-store";

// Lease exceeds the maximum provider deadline. No DB transaction across inference.
export async function processMikoJob(provider: AskMikoProvider | (() => AskMikoProvider) = createAskMikoProvider) {
  const db = getPool();
  const { rows: [job] } = await db.query(`WITH due AS (
    SELECT message_id FROM ask_miko_generation WHERE tries<2 AND available_at<=now()
    ORDER BY available_at LIMIT 1 FOR UPDATE SKIP LOCKED
  ) UPDATE ask_miko_generation g SET available_at=now()+interval '315 seconds', tries=tries+1
    FROM due WHERE g.message_id=due.message_id RETURNING g.*`);
  if (!job) {
    await db.query("DELETE FROM ask_miko_generation WHERE tries=2 AND available_at<=now()");
    return false;
  }
  const key = [job.message_id, job.accepted_at, job.tries];
  const guard = "message_id=$1 AND date_trunc('milliseconds',accepted_at)=$2 AND tries=$3";
  const model = process.env.OPENAI_MODEL?.trim() ?? "test";
  let failed = false;
  try {
    if (job.visitor_id) {
      const { rows: [turn] } = await db.query(`SELECT c.session_hash,m.message_text FROM ask_miko_teaser_message m
        JOIN ask_miko_teaser_conversation c ON c.id=m.conversation_id WHERE m.id=$1`, [job.message_id]);
      if (turn) failed = !!(await askMikoTeaserTurn(turn.session_hash, turn.message_text, provider, model, job.message_id)).errorCode;
    } else if (job.learning_station_message_id) {
      const { rows: [turn] } = await db.query(`SELECT c.learner_id,c.stage,c.lesson_revision,c.run_id,c.instance_id,m.message_text,m.client_message_id
        FROM learning_station_ask_miko_message m
        JOIN learning_station_ask_miko_conversation c ON c.id=m.conversation_id
        WHERE m.id=$1 AND m.message_role='learner'`, [job.learning_station_message_id]);
      if (turn) {
        const result = await askMikoLearningStationTurn(turn.learner_id,
          { stage: turn.stage, lessonRevision: turn.lesson_revision, runId: turn.run_id ?? undefined, instanceId: turn.instance_id ?? undefined },
          turn.message_text, turn.client_message_id, provider, model, job.learning_station_message_id);
        failed = "errorCode" in result;
      }
    } else {
      const { rows: [turn] } = await db.query(`SELECT d.actor_id,c.attempt_id,c.section,c.question_number,m.message_text,m.client_message_id
        FROM ask_miko_conversation_message m JOIN ask_miko_question_conversation c ON c.id=m.conversation_id
        JOIN protefl_diagnostic_attempt d ON d.id=c.attempt_id WHERE m.id=$1`, [job.message_id]);
      if (turn) {
        const result = await askMikoLearnerTurn(turn.actor_id, turn.attempt_id, turn.section, turn.question_number,
          turn.message_text, provider, model, job.message_id, turn.client_message_id);
        failed = "errorCode" in result;
      }
    }
  } catch (error) {
    failed = !(error instanceof Error && ["question_unavailable", "run_unavailable", "conversation_unavailable", "station_assignment_required", "retry_unavailable", "retry_required", "teaser_session_expired", "teaser_limit_reached"].includes(error.message));
  }
  if (failed && job.tries < 2) {
    await db.query(`UPDATE ask_miko_generation SET available_at=now()+interval '2 seconds' WHERE ${guard}`, key);
  } else {
    if (failed) console.warn("ask_miko_background_exhausted");
    await db.query(`DELETE FROM ask_miko_generation WHERE ${guard}`, key);
  }
  return true;
}

export function startMikoWorker() {
  let active = 0;
  async function tick() {
    if (active >= 6) return;
    active++;
    try { if (await processMikoJob()) setImmediate(tick); }
    catch { console.warn("ask_miko_queue_unavailable"); }
    finally { active--; }
  }
  setInterval(tick, 750).unref();
}
