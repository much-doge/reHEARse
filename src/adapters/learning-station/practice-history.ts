import type { PoolClient } from "pg";
import type { PracticeList, PracticeSetSummary } from "@/domain/learning-station/contracts";

// Items close in order. Resume the first open item, or review from the first
// item when complete. No sentence text, answers or other learners' data.
export async function practiceHistory(client: PoolClient, learnerId: string, unitId: string): Promise<PracticeList> {
  const result = await client.query<{ id: string; created_at: Date; sets: PracticeSetSummary[] }>(
    `WITH questions AS (
       SELECT r.id AS run_id, r.created_at, q.id, q.ordinal,
         q.snapshot #>> '{generationBasis,focus}' AS focus,
         COALESCE((q.snapshot #>> '{generationBasis,batch}')::integer,
                  CASE WHEN q.question_kind='generated' THEN -1 ELSE 0 END) AS batch,
         EXISTS (
           SELECT 1 FROM learning_station_response_event e
            WHERE e.instance_id=q.id AND e.learner_id=r.learner_id AND e.run_id=r.id
              AND (e.event_type IN ('uncertainty','reveal')
                OR (e.event_type IN ('answer','revision') AND e.event_data->'correct'='true'::jsonb))
         ) AS closed
       FROM learning_station_run r JOIN learning_station_question_instance q
         ON q.run_id=r.id AND q.learner_id=r.learner_id
       WHERE r.learner_id=$1 AND r.unit_id=$2
     ), batches AS (
       SELECT run_id, created_at, batch, min(ordinal) AS start_at, (array_agg(focus ORDER BY ordinal))[1] AS focus,
              count(*) AS total, count(*) FILTER (WHERE closed) AS saved,
              (array_agg(id ORDER BY closed, ordinal))[1] AS destination
       FROM questions GROUP BY run_id, created_at, batch
     )
     SELECT run_id AS id, created_at,
            jsonb_agg(jsonb_strip_nulls(jsonb_build_object('batch',batch,'total',total,'saved',saved,
                                         'topic', CASE WHEN batch > 0 THEN focus END,
                                         'targetId',destination)) ORDER BY start_at) AS sets
     FROM batches GROUP BY run_id, created_at ORDER BY created_at DESC, run_id DESC`,
    [learnerId, unitId],
  );
  return {
    version: "practice-list.v2",
    runs: result.rows.map(row => ({ id: row.id, createdAt: row.created_at.toISOString(), sets: row.sets })),
  };
}
