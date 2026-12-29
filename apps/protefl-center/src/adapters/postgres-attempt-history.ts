import { getPool } from "@/adapters/db/client";
import type { AttemptPage, AttemptQuery } from "@/lib/attempt-history";

// All views, counts, filters and CSV share a single authorized snapshot.
// Assignment visibility matches the package roster. Expiry additionally
// restricts current grants and forum links, not historical score access.
const historyQuery = `
WITH grants AS MATERIALIZED (
  SELECT a.id, a.actor_id, a.resource_id, a.assigned_by, a.assignment_title,
    coalesce(l.resource_id,a.resource_id) AS package_id,
    a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now()) AS active
  FROM protefl_resource_assignment a
  JOIN protefl_resource r ON r.id=a.resource_id AND r.kind='diagnostic_package'
  LEFT JOIN protefl_diagnostic_legacy_resource l ON l.legacy_resource_id=a.resource_id
  WHERE a.revoked_at IS NULL AND ($2='admin' OR a.assigned_by=$1)
), accessible AS (
  SELECT *, count(*) FILTER (WHERE active) OVER (PARTITION BY actor_id) AS active_count FROM grants
), roots AS MATERIALIZED (
  SELECT d.id, d.actor_id AS "actorId", u.display_name AS name, u.email,
    a.package_id AS "resourceId", r.title AS "resourceTitle", a.resource_id AS "assignedResourceId",
    a.id AS "assignmentId", coalesce(a.assignment_title,r.title) AS "assignmentTitle",
    d.attempt_number AS number, d.delivery_scope AS scope, d.current_section AS "currentSection",
    CASE WHEN d.archived_at IS NOT NULL THEN 'archived' ELSE d.status END AS status,
    d.package_version AS "packageVersion",
    coalesce(protefl_diagnostic_attempt_code(d.resource_id,d.package_version),'Unknown revision') AS "packageCode",
    d.created_at AS "createdAt", d.completed_at AS "completedAt", d.archived_at AS "archivedAt",
    a.active AND a.active_count>1 AS multiple,
    a.active AND a.assigned_by=$1 AND d.status='completed' AND d.archived_at IS NULL AS forum
  FROM accessible a
  JOIN protefl_diagnostic_attempt d ON d.assignment_id=a.id AND d.actor_id=a.actor_id
    AND d.resource_id=a.resource_id AND d.parent_attempt_id IS NULL
  JOIN app_user u ON u.id=d.actor_id
  JOIN protefl_resource r ON r.id=a.package_id
), selected AS (
  SELECT * FROM roots
  WHERE ($3::uuid IS NULL OR "resourceId"=$3) AND ($4::uuid IS NULL OR "actorId"=$4)
    AND ($5='' OR scope=$5) AND ($6='' OR status=$6)
    AND ($7='' OR strpos(lower(concat_ws(' ',name,email,"resourceTitle","assignmentTitle","packageCode")),lower($7))>0)
), family AS (
  SELECT s.id AS root, t.id,t.scope,t.section_retake_number,t.status,t.teacher_restarted_by,
    t.created_at,t.completed_at,t.archived_at,p.updated_at,e.created_at AS event_at,
    CASE WHEN p.session_data->>'phase' IN ('audio','answer') AND p.session_data->>'question' ~ '^[1-9][0-9]?$'
      THEN p.session_data->>'question' END AS checkpoint_question,
    e.question_number AS event_question,e.section AS event_section
  FROM selected s JOIN protefl_diagnostic_attempt t ON t.assignment_id=s."assignmentId"
    AND t.actor_id=s."actorId" AND t.resource_id=s."assignedResourceId" AND t.package_version=s."packageVersion"
    AND coalesce(t.parent_attempt_id,t.id)=s.id
  LEFT JOIN protefl_diagnostic_playback p ON p.attempt_id=t.id
  LEFT JOIN LATERAL (
    SELECT created_at,question_number,section FROM protefl_diagnostic_event WHERE attempt_id=t.id ORDER BY id DESC LIMIT 1
  ) e ON true
), summaries AS (
  SELECT root, max(greatest(created_at,completed_at,archived_at,updated_at,event_at)) AS activity,
    max(updated_at) AS checkpoint, max(event_at) AS event, max(completed_at) AS submitted,
    (array_agg(checkpoint_question ORDER BY updated_at DESC NULLS LAST,id))[1] AS checkpoint_question,
    (array_agg(concat_ws(' ',initcap(event_section),'question',event_question)
        ORDER BY event_at DESC NULLS LAST,id) FILTER (WHERE event_question IS NOT NULL))[1] AS last_question,
    max(event_at) FILTER (WHERE event_question IS NOT NULL) AS last_question_at,
    max(archived_at) AS archived, count(*) FILTER (WHERE root<>id) AS "retakeCount",
    coalesce(array_agg(scope ORDER BY scope) FILTER (WHERE root<>id AND teacher_restarted_by IS NOT NULL
      AND status='in_progress' AND archived_at IS NULL),'{}') AS "pendingSections",
    coalesce(jsonb_agg(jsonb_build_object('id',id,'section',scope,'number',section_retake_number,
      'teacherIssuedRestart',teacher_restarted_by IS NOT NULL,'status',status,'createdAt',created_at,
      'completedAt',completed_at,'archivedAt',archived_at) ORDER BY created_at DESC,id DESC)
      FILTER (WHERE root<>id),'[]') AS retries
  FROM family GROUP BY root
), flagged AS MATERIALIZED (
  SELECT s.*, m."retakeCount", m."pendingSections", m.retries, m.activity AS "activityAt",
    CASE m.activity WHEN m.archived THEN 'Archived' WHEN m.submitted THEN 'Submitted'
      WHEN m.checkpoint THEN concat('Listening checkpoint', ' · Question ' || m.checkpoint_question)
      WHEN m.last_question_at THEN m.last_question WHEN m.event THEN 'Test event'
      WHEN s."createdAt" THEN 'Started' ELSE 'Retake started' END AS "activitySource",
    CASE WHEN s.status='archived' THEN ARRAY[]::text[] ELSE array_remove(ARRAY[
      CASE WHEN s.status='in_progress' AND m.activity<=now()-interval '24 hours' THEN 'unfinished' END,
      CASE WHEN cardinality(m."pendingSections")>0 THEN 'pending' END,
      CASE WHEN s.status='completed' AND (result.attempt_id IS NULL OR
        coalesce(result.result_data#>>'{total,correct}',result.result_data#>>'{summary,correct}') IS NULL OR
        coalesce(result.result_data#>>'{total,questions}',result.result_data#>>'{summary,total}') IS NULL) THEN 'missing' END,
      CASE WHEN s.multiple THEN 'multiple' END,
      CASE WHEN m.activity BETWEEN now()-interval '15 minutes' AND now() THEN 'recent' END
    ],NULL) END AS flags
  FROM selected s JOIN summaries m ON m.root=s.id
  LEFT JOIN protefl_diagnostic_result result ON result.attempt_id=s.id
  WHERE ($8::date IS NULL OR m.activity >= ($8::date::timestamp AT TIME ZONE 'Asia/Jakarta'))
    AND ($9::date IS NULL OR m.activity < (($9::date+1)::timestamp AT TIME ZONE 'Asia/Jakarta'))
), matching AS (
  SELECT *, CASE $10 WHEN 'participant' THEN "actorId" WHEN 'package' THEN "resourceId" ELSE id END AS group_id
  FROM flagged WHERE $11='' OR ($11='any' AND cardinality(flags)>0) OR $11=ANY(flags)
), groups AS (
  SELECT (array_agg(id ORDER BY "activityAt" DESC,id DESC))[1] AS id,
    count(*) AS "attemptCount",count(DISTINCT "actorId") AS "participantCount",
    count(DISTINCT "resourceId") AS "packageCount",count(DISTINCT "assignmentId") AS "assignmentCount",
    count(*) FILTER (WHERE status='in_progress') AS "inProgressCount", max("activityAt") AS latest
  FROM matching GROUP BY group_id
), paged AS (
  SELECT * FROM groups ORDER BY latest DESC,id DESC LIMIT $12 OFFSET $13
), items AS (
  SELECT (to_jsonb(f)-'multiple'-'forum') || (to_jsonb(g)-'latest') ||
    jsonb_build_object('hasConversation',coalesce(f.forum,false) AND EXISTS (
      SELECT 1 FROM ask_miko_question_conversation c JOIN ask_miko_conversation_message m ON m.conversation_id=c.id
      WHERE c.attempt_id=f.id AND m.message_role='learner'),
      'scoreLabel', CASE WHEN dr.result_data->'total' ? 'questions'
        THEN (dr.result_data#>>'{total,correct}') || ' / ' || (dr.result_data#>>'{total,questions}')
        ELSE (dr.result_data#>>'{summary,correct}') || ' / ' || (dr.result_data#>>'{summary,total}') END
    ) AS item, g.latest, g.id
  FROM paged g JOIN flagged f USING(id)
  LEFT JOIN protefl_diagnostic_result dr ON dr.attempt_id=g.id
)
SELECT (SELECT count(*)::int FROM groups) AS total,
  coalesce((SELECT jsonb_agg(item ORDER BY latest DESC,id DESC) FROM items),'[]') AS rows,
  coalesce((SELECT jsonb_agg(p ORDER BY p.title,p.id) FROM
    (SELECT DISTINCT "resourceId" AS id,"resourceTitle" AS title FROM roots) p),'[]') AS packages,
  (SELECT jsonb_build_object('any',count(*) FILTER (WHERE cardinality(flags)>0),
    'unfinished',count(*) FILTER (WHERE 'unfinished'=ANY(flags)),
    'pending',count(*) FILTER (WHERE 'pending'=ANY(flags)),
    'missing',count(*) FILTER (WHERE 'missing'=ANY(flags)),
    'multiple',count(*) FILTER (WHERE 'multiple'=ANY(flags)),
    'recent',count(*) FILTER (WHERE 'recent'=ANY(flags))) FROM flagged) AS counts`;

export async function listAttemptHistory(staffId: string, role: "teacher" | "admin", query: AttemptQuery): Promise<AttemptPage> {
  const pageSize = 25;
  const result = await getPool().query(historyQuery, [
    staffId, role, query.resourceId || null, query.actorId || null, query.scope || "", query.status || "",
    query.q?.trim() || "", query.from || null, query.to || null, query.csv ? "attempt" : query.view,
    query.attention || "", query.csv ? null : pageSize, query.csv ? 0 : (query.page-1)*pageSize,
  ]);
  return { contractVersion: "attempt-history.v1", page: query.page, pageSize, ...result.rows[0] };
}

// Confirmation must never require loading a result or a response payload.
export async function restartPreview(resourceId: string, assignmentId: string, actorId: string, staffId: string, role: "teacher" | "admin") {
  const result = await getPool().query(
    `SELECT d.id, d.attempt_number AS number, d.status, d.archived_at AS "archivedAt",
      coalesce((SELECT jsonb_agg(jsonb_build_object(
        'id',c.id,'number',c.section_retake_number,'status',c.status,'section',c.scope,
        'archivedAt',c.archived_at,'teacherIssuedRestart',c.teacher_restarted_by IS NOT NULL)
        ORDER BY c.created_at,c.id) FROM protefl_diagnostic_attempt c
        WHERE c.parent_attempt_id=d.id AND c.assignment_id=a.id AND c.actor_id=a.actor_id
        AND c.archived_at IS NULL),'[]') AS retakes
    FROM protefl_resource_assignment a
    JOIN protefl_diagnostic_attempt d ON d.assignment_id=a.id AND d.actor_id=a.actor_id
    WHERE a.resource_id=$1 AND a.id=$2 AND a.actor_id=$3 AND a.revoked_at IS NULL
      AND ($5='admin' OR a.assigned_by=$4)
      AND d.parent_attempt_id IS NULL AND d.archived_at IS NULL
    ORDER BY d.attempt_number`, [resourceId,assignmentId,actorId,staffId,role]);
  return result.rowCount ? { attempts: result.rows } : null;
}
