import { Pool } from "pg";
import { expect, it } from "vitest";
import { practiceHistory } from "./practice-history";

const database = process.env.STATION_TEST_DATABASE_URL;
it.skipIf(!database)("keeps the older generated set reachable from a newer start without sharing answers", async () => {
  const pool = new Pool({ connectionString: database });
  const client = await pool.connect();
  try {
    await client.query(`BEGIN;
      CREATE TEMP TABLE learning_station_run(id text, learner_id text, unit_id text, created_at timestamptz);
      CREATE TEMP TABLE learning_station_question_instance(id text, run_id text, learner_id text, ordinal int, question_kind text, snapshot jsonb);
      CREATE TEMP TABLE learning_station_response_event(instance_id text, run_id text, learner_id text, event_type text, event_data jsonb);
      INSERT INTO learning_station_run VALUES
        ('a','me','unit','2026-12-01'), ('b','me','unit','2026-12-02'),
        ('foreign','other','unit','2026-12-03'), ('else','me','other','2026-12-04');
      INSERT INTO learning_station_question_instance
        SELECT id||n, id, learner_id, n, CASE WHEN n<=6 THEN 'authored' ELSE 'generated' END,
          CASE WHEN n<=6 THEN '{}' ELSE '{"generationBasis":{"batch":1}}' END::jsonb
        FROM learning_station_run CROSS JOIN generate_series(1,16) n WHERE id!='b' OR n<=6;
      INSERT INTO learning_station_response_event
        SELECT id,run_id,learner_id,'reveal','{}' FROM learning_station_question_instance
        WHERE run_id='a' AND ordinal<=6;
      INSERT INTO learning_station_response_event VALUES
        ('b1','b','me','answer','{"correct":true}'),
        ('b2','b','me','answer','{"correct":false}'),
        ('a7','a','me','advance','{}'), ('a7','a','me','clue','{}');`);
    const list = await practiceHistory(client, "me", "unit");
    expect(list.runs.map(r => r.id)).toEqual(["b","a"]);
    expect(list.runs[0].sets).toEqual([{batch:0,total:6,saved:1,targetId:"b2"}]);
    expect(list.runs[1].sets).toEqual([
      {batch:0,total:6,saved:6,targetId:"a1"},
      {batch:1,total:10,saved:0,targetId:"a7"},
    ]);
    await client.query(`INSERT INTO learning_station_response_event VALUES
      ('a7','a','me','uncertainty','{}'), ('a8','a','me','revision','{"correct":true}');
      INSERT INTO learning_station_question_instance VALUES ('old','a','me',17,'generated','{}')`);
    expect((await practiceHistory(client,"me","unit")).runs[1].sets.slice(1)).toEqual([
      {batch:1,total:10,saved:2,targetId:"a9"},
      {batch:-1,total:1,saved:0,targetId:"old"},
    ]);
  } finally {
    await client.query("ROLLBACK");
    client.release();
    await pool.end();
  }
});
