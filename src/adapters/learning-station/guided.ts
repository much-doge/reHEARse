import { getPool } from "@/adapters/db/client";

type Submission = { requestId: string; step: number; picked: number[]; version: "guided-dog.v1" };

export async function saveGuided(owner: string, input: Submission) {
  const args = [owner, input.requestId, input.version, input.step, input.picked];
  const db = getPool();
  const inserted = await db.query(
    `INSERT INTO learning_station_guided (learner_id, request_id, version, step, picked)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT (learner_id,request_id) DO NOTHING`, args);
  if (inserted.rowCount) return true;
  const replay = await db.query(
    `SELECT 1 FROM learning_station_guided WHERE learner_id=$1 AND request_id=$2
      AND version=$3 AND step=$4 AND picked=$5`, args);
  return replay.rowCount === 1;
}

export async function guidedHistory(owner: string, before: string | null) {
  const { rows } = await getPool().query(
    `SELECT id::text AS cursor, step, picked, created_at AS "createdAt"
      FROM learning_station_guided WHERE learner_id=$1 AND version='guided-dog.v1'
      AND ($2::bigint IS NULL OR id < $2) ORDER BY id DESC LIMIT 21`, [owner, before]);
  return { version: "guided-dog.v1", entries: rows.slice(0,20), more: rows.length > 20 };
}
