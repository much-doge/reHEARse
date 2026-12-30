import { getPool } from "@/adapters/db/client";

export async function hasStationAccess(learnerId: string) {
  const result = await getPool().query(
    "SELECT 1 FROM learning_station_assignment WHERE learner_id=$1 AND revoked_at IS NULL",
    [learnerId],
  );
  return result.rowCount === 1;
}

export type StationMember = { id: string; name: string; email: string; grant: string | null };

export async function stationMembers(query: string, offset: number): Promise<StationMember[]> {
  const result = await getPool().query<StationMember>(
    `SELECT u.id, u.display_name AS name, u.email, a.id AS grant
       FROM app_user u LEFT JOIN learning_station_assignment a
         ON a.learner_id=u.id AND a.revoked_at IS NULL
      WHERE u.role='learner' AND
        (($1='' AND a.id IS NOT NULL) OR ($1<>'' AND
          (strpos(lower(u.email),lower($1))>0 OR strpos(lower(u.display_name),lower($1))>0)))
      ORDER BY lower(u.display_name),u.id LIMIT 21 OFFSET $2`, [query, offset],
  );
  return result.rows;
}

export async function assignStation(staff: string, learner: string) {
  return (await getPool().query(
    `INSERT INTO learning_station_assignment (learner_id,assigned_by)
     SELECT id,$1 FROM app_user WHERE id=$2 AND role='learner' ON CONFLICT DO NOTHING`,
    [staff, learner],
  )).rowCount === 1;
}

export async function revokeStation(staff: string, grant: string) {
  return (await getPool().query(
    `UPDATE learning_station_assignment SET revoked_by=$1, revoked_at=now()
     WHERE id=$2 AND revoked_at IS NULL`, [staff, grant],
  )).rowCount === 1;
}
