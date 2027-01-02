import type { PoolClient } from "pg";
import { getPool } from "@/adapters/db/client";

export async function queueMiko(client: PoolClient, id: string, visitor: boolean) {
  await client.query(`INSERT INTO ask_miko_generation(message_id, visitor_id, learner_id)
    VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [id, visitor ? id : null, visitor ? null : id]);
}

export async function queueLearningStationMiko(client: PoolClient, id: string) {
  await client.query(`INSERT INTO ask_miko_generation(message_id, visitor_id, learner_id, learning_station_message_id)
    VALUES ($1,NULL,NULL,$1) ON CONFLICT DO NOTHING`, [id]);
}

// Only decorate an already authorized transcript. Never accept a job ID from a reader.
export async function generationView<T extends { messages: unknown[]; retryMessageId?: string }>(view: T, refresh?: () => Promise<T | null>) {
  if (!view.retryMessageId) return view;
  const result = await getPool().query("SELECT accepted_at FROM ask_miko_generation WHERE message_id=$1", [view.retryMessageId]);
  // A worker may have committed the reply between the transcript and queue reads.
  if (!result.rowCount) {
    if (!refresh) return view;
    const latest = await refresh();
    if (!latest) throw new Error("question_unavailable");
    return latest;
  }
  return { ...view, retryMessageId: undefined, generatingSince: result.rows[0].accepted_at.toISOString() as string };
}
