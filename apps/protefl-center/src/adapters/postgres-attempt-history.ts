import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getPool } from "@/adapters/db/client";
import { diagnosticPackage, diagnosticPackagePath, type DiagnosticPackageDescriptor, type DiagnosticSection } from "@protefl/application/diagnostic-package";
import { effectiveDiagnosticResult, type CompletedSectionReset, type FullDiagnosticResult } from "@protefl/application/diagnostic-effective-result";
import { buildAttemptResultBreakdown, type AttemptResultBreakdown, type DiagnosticSectionName, type PinnedQuestionGroup } from "@protefl/application/attempt-result-breakdown";
import type { AttemptPage, AttemptQuery, AttemptRow } from "@/lib/attempt-history";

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
        ELSE (dr.result_data#>>'{summary,correct}') || ' / ' || (dr.result_data#>>'{summary,total}') END,
      'resultFacts', jsonb_build_object(
        'total',dr.result_data->'total','summary',dr.result_data->'summary',
        'sections',dr.result_data->'sections','section',dr.result_data->>'section',
        'scope',f.scope,
        'resets',coalesce((SELECT jsonb_agg(jsonb_build_object('section',reset.scope,'summary',reset_result.result_data->'summary') ORDER BY reset.completed_at,reset.id)
          FROM protefl_diagnostic_attempt reset JOIN protefl_diagnostic_result reset_result ON reset_result.attempt_id=reset.id
          JOIN protefl_diagnostic_attempt root ON root.id=f.id
          WHERE reset.parent_attempt_id=f.id AND reset.teacher_restarted_by IS NOT NULL AND reset.status='completed'
            AND reset.archived_at IS NULL AND reset.package_version=f."packageVersion"
            AND reset.content_hash=root.content_hash AND reset.answer_key_hash=root.answer_key_hash
            AND reset_result.package_version=f."packageVersion"),'[]'::jsonb)
      )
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
  const rawPage = result.rows[0] as Omit<AttemptPage, "rows" | "contractVersion" | "page" | "pageSize"> & { rows: Array<Record<string, unknown>> };
  const rows = rawPage.rows.map((item) => {
    const facts = item.resultFacts;
    const scoreLabel = compactCurrentScoreLabel(facts);
    const safe = { ...item };
    delete safe.resultFacts;
    delete safe.scoreLabel;
    return { ...safe, scoreLabel } as unknown as AttemptRow;
  });
  return { contractVersion: "attempt-history.v1", page: query.page, pageSize, ...rawPage, rows };
}

type ResultSummaryFacts = { correct?: unknown; incorrect?: unknown; omitted?: unknown; total?: unknown; questions?: unknown };
type AttemptSummaryFacts = { total?: unknown; summary?: unknown; sections?: unknown; section?: unknown; scope?: unknown; resets?: unknown };
type CompactCounts = { correct: number; incorrect: number | null; unanswered: number | null; total: number };
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function compactCounts(raw: unknown): CompactCounts | null {
  if (!isObject(raw)) return null;
  const summary = raw as ResultSummaryFacts;
  const total = isCount(summary.questions) ? summary.questions : summary.total;
  if (!isCount(summary.correct) || !isCount(total) || summary.correct > total) return null;
  const incorrect = isCount(summary.incorrect) ? summary.incorrect : null;
  const unanswered = isCount(summary.omitted) ? summary.omitted : null;
  if (incorrect !== null && incorrect > total || unanswered !== null && unanswered > total) return null;
  if (incorrect !== null && unanswered !== null && summary.correct + incorrect + unanswered !== total) return null;
  return { correct: summary.correct, incorrect, unanswered, total };
}

function compactCurrentScoreLabel(raw: unknown): string | null {
  if (!isObject(raw)) return null;
  const facts = raw as AttemptSummaryFacts;
  const sectionCounts = new Map<string, CompactCounts>();
  if (isObject(facts.sections)) {
    for (const [section, value] of Object.entries(facts.sections)) {
      const counts = compactCounts(value);
      if (counts) sectionCounts.set(section, counts);
    }
  }
  if (!sectionCounts.size && typeof facts.section === "string") {
    const counts = compactCounts(facts.summary);
    if (counts) sectionCounts.set(facts.section, counts);
  }
  const resetCounts = new Map<string, CompactCounts>();
  if (Array.isArray(facts.resets)) {
    for (const value of facts.resets) {
      if (!isObject(value) || typeof value.section !== "string") continue;
      const counts = compactCounts(value.summary);
      if (counts) resetCounts.set(value.section, counts);
    }
  }
  const completeRootSections = facts.scope !== "full" || sectionCounts.size === 3;
  if (!completeRootSections) sectionCounts.clear();
  if (completeRootSections) for (const [section, counts] of resetCounts) sectionCounts.set(section, counts);

  let counts: CompactCounts | null = null;
  if (sectionCounts.size) {
    const values = [...sectionCounts.values()];
    counts = {
      correct: values.reduce((sum, item) => sum + item.correct, 0),
      incorrect: values.every((item) => item.incorrect !== null) ? values.reduce((sum, item) => sum + item.incorrect!, 0) : null,
      unanswered: values.every((item) => item.unanswered !== null) ? values.reduce((sum, item) => sum + item.unanswered!, 0) : null,
      total: values.reduce((sum, item) => sum + item.total, 0),
    };
  } else if (Array.isArray(facts.resets) && facts.resets.length) {
    return "Current result unavailable after section reset";
  } else {
    counts = compactCounts(facts.total) ?? compactCounts(facts.summary);
  }
  if (!counts) return resetCounts.size ? "Current result unavailable after section reset" : null;
  const categories = counts.incorrect !== null && counts.unanswered !== null
    ? ` · ${counts.incorrect} incorrect · ${counts.unanswered} unanswered`
    : " · incorrect and unanswered detail unavailable";
  return `Current · ${counts.correct} / ${counts.total} correct${categories}`;
}

export type FollowupAction = "wait" | "open" | "resolve";
export type FollowupReason = "awaiting_result" | "check_later" | "result_unavailable" | "reset_due" | "unfinished";
export type FollowupQueueItem = {
  id: string; actorId: string; name: string; resourceTitle: string; assignmentTitle: string;
  status: string; activityAt: string; reason: "result_unavailable" | "reset_due" | "unfinished" | "reset_monitoring" | "recent_activity" | "multiple_assignments";
  queue: "open" | "monitoring" | "waiting"; nextCheckAt: string | null; dueAt: string | null; followupReason: FollowupReason | null;
};

const followupQueueQuery = `
WITH grants AS (
  SELECT a.*, coalesce(l.resource_id,a.resource_id) AS package_id,
    count(*) FILTER (WHERE a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())) OVER (PARTITION BY a.actor_id) AS active_count
  FROM protefl_resource_assignment a JOIN protefl_resource r ON r.id=a.resource_id AND r.kind='diagnostic_package'
  LEFT JOIN protefl_diagnostic_legacy_resource l ON l.legacy_resource_id=a.resource_id
  WHERE a.revoked_at IS NULL AND a.starts_at<=now() AND ($2='admin' OR a.assigned_by=$1)
), roots AS (
  SELECT d.id,d.actor_id AS "actorId",u.display_name AS name,r.title AS "resourceTitle",
    coalesce(a.assignment_title,r.title) AS "assignmentTitle",d.status,d.created_at,
    greatest(d.created_at,coalesce(last_event.created_at,d.created_at),coalesce(last_playback.updated_at,d.created_at),coalesce(reset_activity.activity,d.created_at)) AS activity,
    greatest(coalesce(last_event.created_at,'-infinity'::timestamptz),coalesce(last_playback.updated_at,'-infinity'::timestamptz),coalesce(reset_activity.activity,'-infinity'::timestamptz)) AS recorded_activity,
    a.ends_at,a.active_count,(reset_activity.activity IS NOT NULL) AS pending_reset
  FROM grants a JOIN protefl_diagnostic_attempt d ON d.assignment_id=a.id AND d.actor_id=a.actor_id
    AND d.resource_id=a.resource_id AND d.parent_attempt_id IS NULL AND d.archived_at IS NULL
  JOIN app_user u ON u.id=d.actor_id JOIN protefl_resource r ON r.id=a.package_id
  LEFT JOIN LATERAL (SELECT created_at FROM protefl_diagnostic_event WHERE attempt_id=d.id ORDER BY id DESC LIMIT 1) last_event ON true
  LEFT JOIN protefl_diagnostic_playback last_playback ON last_playback.attempt_id=d.id
  LEFT JOIN LATERAL (SELECT max(greatest(reset.created_at,coalesce(event.created_at,reset.created_at),coalesce(playback.updated_at,reset.created_at))) AS activity
    FROM protefl_diagnostic_attempt reset
    LEFT JOIN LATERAL (SELECT created_at FROM protefl_diagnostic_event WHERE attempt_id=reset.id ORDER BY id DESC LIMIT 1) event ON true
    LEFT JOIN protefl_diagnostic_playback playback ON playback.attempt_id=reset.id
    WHERE reset.parent_attempt_id=d.id AND reset.teacher_restarted_by IS NOT NULL AND reset.status='in_progress' AND reset.archived_at IS NULL) reset_activity ON true
), states AS (
 SELECT r.*, CASE
   WHEN r.status='completed' AND (dr.attempt_id IS NULL OR
     coalesce(dr.result_data#>>'{total,correct}',dr.result_data#>>'{summary,correct}') IS NULL OR
     coalesce(dr.result_data#>>'{total,questions}',dr.result_data#>>'{summary,total}') IS NULL) THEN 'result_unavailable'
   WHEN r.pending_reset AND r.ends_at IS NOT NULL AND r.ends_at<=now()+interval '24 hours' THEN 'reset_due'
   WHEN (r.status='in_progress' OR r.pending_reset) AND r.activity<=now()-interval '24 hours' THEN 'unfinished'
   ELSE NULL END AS issue,
   CASE WHEN r.pending_reset THEN 'reset_monitoring' WHEN r.recorded_activity>=now()-interval '15 minutes' THEN 'recent_activity'
        WHEN r.active_count>1 THEN 'multiple_assignments' ELSE NULL END AS signal,
   f.created_at AS saved_at, f.action AS saved_action,f.reason AS saved_reason,f.next_check_at
 FROM roots r LEFT JOIN protefl_diagnostic_result dr ON dr.attempt_id=r.id
 LEFT JOIN LATERAL (SELECT action,reason,next_check_at,created_at FROM protefl_attempt_followup_event WHERE attempt_id=r.id AND staff_id=$1 ORDER BY id DESC LIMIT 1) f ON true
)
SELECT id,"actorId",name,"resourceTitle","assignmentTitle",status,activity AS "activityAt",ends_at AS "dueAt",
  CASE WHEN saved_action='resolve' AND saved_reason=issue AND saved_at>=activity THEN CASE WHEN signal IS NOT NULL THEN 'monitoring' END
       WHEN saved_action='wait' AND next_check_at>now() AND issue IS NOT NULL AND (ends_at IS NULL OR ends_at>now()) AND (issue<>'reset_due' OR saved_reason='check_later' AND ends_at<=saved_at+interval '24 hours')
         AND (issue<>'result_unavailable' OR saved_reason='awaiting_result') THEN 'waiting'
       WHEN issue IS NOT NULL THEN 'open' WHEN signal IS NOT NULL THEN 'monitoring' ELSE NULL END AS queue,
  CASE WHEN saved_action='resolve' AND saved_reason=issue AND saved_at>=activity THEN signal ELSE coalesce(issue,signal) END AS reason,
  CASE WHEN saved_action='wait' THEN least(next_check_at,ends_at) END AS "nextCheckAt",saved_reason AS "followupReason"
FROM states WHERE (issue IS NOT NULL OR signal IS NOT NULL) AND (ends_at IS NULL OR ends_at>now() OR pending_reset OR issue='result_unavailable')
  AND (saved_action IS DISTINCT FROM 'resolve' OR saved_reason IS DISTINCT FROM issue OR saved_at<activity OR signal IS NOT NULL)
ORDER BY CASE WHEN saved_action='wait' AND next_check_at>now() AND issue IS NOT NULL AND (ends_at IS NULL OR ends_at>now()) AND (issue<>'reset_due' OR saved_reason='check_later' AND ends_at<=saved_at+interval '24 hours')
    AND (issue<>'result_unavailable' OR saved_reason='awaiting_result') THEN 3
  WHEN issue='result_unavailable' THEN 0 WHEN issue='reset_due' THEN 1 WHEN issue='unfinished' THEN 2 ELSE 4 END,
  CASE WHEN issue='reset_due' THEN ends_at END ASC NULLS LAST,activity ASC,id`;

export async function listAttemptFollowups(staffId: string, role: "teacher" | "admin"): Promise<FollowupQueueItem[]> {
  const result = await getPool().query(followupQueueQuery, [staffId, role]);
  return result.rows.map((row) => ({
    id: String(row.id), actorId: String(row.actorId), name: String(row.name), resourceTitle: String(row.resourceTitle),
    assignmentTitle: String(row.assignmentTitle), status: String(row.status), activityAt: new Date(row.activityAt).toISOString(),
    reason: String(row.reason) as FollowupQueueItem["reason"], queue: String(row.queue) as FollowupQueueItem["queue"],
    nextCheckAt: row.nextCheckAt ? new Date(row.nextCheckAt).toISOString() : null,
    dueAt: row.dueAt ? new Date(row.dueAt).toISOString() : null,
    followupReason: row.followupReason as FollowupReason | null,
  }));
}

export async function recordAttemptFollowup(
  staffId: string, role: "teacher" | "admin", attemptId: string, action: FollowupAction,
  reason: FollowupReason | null, nextCheckAt: string | null,
): Promise<boolean> {
  const result = await getPool().query(
    `WITH eligible AS (${followupQueueQuery})
     INSERT INTO protefl_attempt_followup_event(attempt_id,staff_id,action,reason,next_check_at)
     SELECT id,$1,$4,$5,$6 FROM eligible
     WHERE id=$3 AND (
       ($4='open' AND queue='waiting')
       OR ($4='resolve' AND queue IN ('open','waiting') AND reason=$5)
       OR ($4='wait' AND queue='open' AND ("dueAt" IS NULL OR "dueAt">now())
           AND $5=CASE WHEN reason='result_unavailable' THEN 'awaiting_result' ELSE 'check_later' END)
     )
     RETURNING id`, [staffId, role, attemptId, action, reason, nextCheckAt],
  );
  return result.rowCount === 1;
}

type PackageQuestionData = {
  listening?: Array<{ number?: number; part?: "A" | "B" | "C" }>;
  structure?: { completion?: Array<{ number?: number }>; errorIdentification?: Array<{ number?: number }> };
  reading?: { questions?: unknown[]; passages?: Array<{ id?: string; questions?: [number, number] }> };
};
type PackageManifest = { version: number; sourceFiles: Array<{ path: string; sha256: string }> };
type AttemptResultRecord = {
  id: string;
  packageCode: string;
  packageVersion: number;
  contentHash: string;
  answerKeyHash: string;
  status: string;
  deliveryScope: DiagnosticSection | "full";
  scope: DiagnosticSection | "full";
  selectedQuestions: number[] | null;
  resultVersion: string | null;
  resultPackageVersion: number | null;
  result: unknown | null;
};
type ResetResultRecord = {
  id: string; scope: string; status: string; archived_at: Date | null; package_version: number;
  content_hash: string; answer_key_hash: string; teacher_restarted_by: string | null;
  result_version: string | null; result_package_version: number | null; result_data: unknown | null;
};

async function pinnedQuestionGroups(descriptor: DiagnosticPackageDescriptor): Promise<{ groups: Partial<Record<DiagnosticSectionName, PinnedQuestionGroup[]>>; manifest: PackageManifest }> {
  const directory = diagnosticPackagePath(descriptor.code);
  if (!directory) throw new Error("package_revision_unavailable");
  const [manifestText, questionsBytes] = await Promise.all([
    readFile(join(directory, descriptor.files.manifest), "utf8"),
    readFile(join(directory, descriptor.files.questions)),
  ]);
  const manifest = JSON.parse(manifestText) as PackageManifest;
  const questionHash = createHash("sha256").update(questionsBytes).digest("hex");
  if (manifest.sourceFiles?.find((file) => file.path === descriptor.files.questions)?.sha256 !== questionHash) throw new Error("package_revision_unavailable");
  const content = JSON.parse(questionsBytes.toString("utf8")) as PackageQuestionData;
  const groups: Partial<Record<DiagnosticSectionName, PinnedQuestionGroup[]>> = {};
  const listening = content.listening ?? [];
  const listeningParts = new Map<string, number[]>();
  let listeningValid = listening.length > 0;
  listening.forEach((item) => {
    const number = item.number;
    if (!Number.isInteger(number) || number! < 1 || number! > descriptor.questionCounts.listening || !(item.part === "A" || item.part === "B" || item.part === "C")) { listeningValid = false; return; }
    listeningParts.set(item.part, [...(listeningParts.get(item.part) ?? []), number!]);
  });
  listeningValid &&= listening.length === descriptor.questionCounts.listening && new Set([...listeningParts.values()].flat()).size === listening.length;
  groups.listening = listeningValid ? ["A", "B", "C"].flatMap((part) => {
    const numbers = listeningParts.get(part) ?? [];
    return numbers.length ? [{ id: `listening-${part.toLowerCase()}`, label: `Listening Part ${part}`, questions: numbers }] : [];
  }) : [];
  const completion = content.structure?.completion ?? [];
  const errorIdentification = content.structure?.errorIdentification ?? [];
  const structureGroups: PinnedQuestionGroup[] = [];
  const questionNumbers = [...completion, ...errorIdentification].map((item) => item.number);
  const structureValid = questionNumbers.length === descriptor.questionCounts.structure && questionNumbers.every((number) => Number.isInteger(number) && number! >= 1 && number! <= descriptor.questionCounts.structure)
    && new Set(questionNumbers).size === questionNumbers.length;
  if (structureValid && completion.length) structureGroups.push({ id: "structure-a", label: "Structure Part A · Sentence completion", questions: completion.map((item) => item.number!) });
  if (structureValid && errorIdentification.length) structureGroups.push({ id: "structure-b", label: "Structure Part B · Error identification", questions: errorIdentification.map((item) => item.number!) });
  groups.structure = structureGroups;
  const readingCount = content.reading?.questions?.length ?? 0;
  const passages = content.reading?.passages ?? [];
  const rangesValid = passages.length > 0 && passages.every((passage) => {
    const range = passage.questions;
    return Array.isArray(range) && range.length === 2 && range.every(Number.isInteger) && range[0] >= 1 && range[1] >= range[0] && range[1] <= readingCount;
  });
  const readingGroups = rangesValid ? passages.flatMap((passage, index) => {
    const range = passage.questions!;
    return [{ id: `reading-${index + 1}`, label: `Reading Passage ${index + 1}`, questions: Array.from({ length: range[1] - range[0] + 1 }, (_, offset) => range[0] + offset) }];
  }) : [];
  groups.reading = readingGroups.length && readingGroups.flatMap(group => group.questions).length === readingCount && new Set(readingGroups.flatMap((group) => group.questions)).size === readingCount
    && readingCount === descriptor.questionCounts.reading ? readingGroups : [];
  for (const section of ["listening", "structure", "reading"] as const) {
    if (!descriptor.supportedSections.includes(section)) delete groups[section];
  }
  return { groups, manifest };
}

function manifestHashes(manifest: PackageManifest, descriptor: DiagnosticPackageDescriptor) {
  const hashFor = (path: string) => manifest.sourceFiles?.find((file) => file.path === path)?.sha256 ?? null;
  const contentHash = createHash("sha256").update(manifest.sourceFiles.map((file) => `${file.path}:${file.sha256}`).join("\n")).digest("hex");
  return { contentHash, answerKeyHash: hashFor(descriptor.files.answerKey) };
}

export async function getAttemptResultBreakdown(
  staffId: string,
  role: "teacher" | "admin",
  resourceId: string,
  assignmentId: string,
  actorId: string,
  attemptId: string,
  basis: "original" | "current",
): Promise<AttemptResultBreakdown | null> {
  const result = await getPool().query(
    `SELECT d.id,d.package_version,d.content_hash,d.answer_key_hash,d.status,d.delivery_scope,d.scope,d.selected_questions,
       protefl_diagnostic_attempt_code(d.resource_id,d.package_version) AS package_code,
       dr.result_version,dr.package_version AS result_package_version,dr.result_data
     FROM protefl_diagnostic_attempt d
     JOIN protefl_resource r ON r.id=d.resource_id AND r.kind='diagnostic_package'
     JOIN protefl_resource_assignment a ON a.id=d.assignment_id AND a.resource_id=d.resource_id AND a.actor_id=d.actor_id
     LEFT JOIN protefl_diagnostic_result dr ON dr.attempt_id=d.id
     WHERE d.id=$1 AND d.resource_id=$2 AND d.assignment_id=$3 AND d.actor_id=$4
       AND d.parent_attempt_id IS NULL AND a.revoked_at IS NULL AND ($6='admin' OR a.assigned_by=$5)
     LIMIT 1`, [attemptId, resourceId, assignmentId, actorId, staffId, role],
  );
  const raw = result.rows[0];
  if (!raw) return null;
  const record: AttemptResultRecord = {
    id: String(raw.id), packageCode: String(raw.package_code ?? ""), packageVersion: Number(raw.package_version),
    contentHash: String(raw.content_hash), answerKeyHash: String(raw.answer_key_hash), status: String(raw.status),
    deliveryScope: raw.delivery_scope as AttemptResultRecord["deliveryScope"], scope: raw.scope as AttemptResultRecord["scope"],
    selectedQuestions: Array.isArray(raw.selected_questions) ? raw.selected_questions.map(Number) : null,
    resultVersion: raw.result_version ? String(raw.result_version) : null,
    resultPackageVersion: raw.result_package_version == null ? null : Number(raw.result_package_version), result: raw.result_data ?? null,
  };
  const descriptor = diagnosticPackage(record.packageCode);
  if (!descriptor) return null;
  let packageData: Awaited<ReturnType<typeof pinnedQuestionGroups>>;
  let resetRows: ResetResultRecord[];
  try {
    const [loadedPackage, resetQuery] = await Promise.all([
      pinnedQuestionGroups(descriptor),
      getPool().query<ResetResultRecord>(
      `SELECT d.id,d.scope,d.status,d.archived_at,d.package_version,d.content_hash,d.answer_key_hash,d.teacher_restarted_by,
         dr.result_version,dr.package_version AS result_package_version,dr.result_data,dr.created_at
       FROM protefl_diagnostic_attempt d
       LEFT JOIN protefl_diagnostic_result dr ON dr.attempt_id=d.id
       WHERE d.parent_attempt_id=$1 AND d.assignment_id=$2 AND d.actor_id=$3 AND d.resource_id=$4
       ORDER BY d.completed_at,d.id`, [record.id, assignmentId, actorId, resourceId],
      ),
    ]);
    packageData = loadedPackage;
    resetRows = resetQuery.rows;
  } catch {
    return buildAttemptResultBreakdown({ packageCode: record.packageCode, packageVersion: record.packageVersion, basis, basisLabel: basis === "current" ? "Current result" : "Original submission", rootAttemptId: record.id, resultAttemptIds: [record.id], result: null, groups: {}, unavailableReason: "revision_unavailable" });
  }
  const hashes = manifestHashes(packageData.manifest, descriptor);
  if (packageData.manifest.version !== record.packageVersion || hashes.contentHash !== record.contentHash || hashes.answerKeyHash !== record.answerKeyHash || (record.result !== null && record.resultPackageVersion !== record.packageVersion)) {
    return buildAttemptResultBreakdown({ packageCode: record.packageCode, packageVersion: record.packageVersion, basis, basisLabel: basis === "current" ? "Current result" : "Original submission", rootAttemptId: record.id, resultAttemptIds: [record.id], result: null, groups: {}, unavailableReason: "revision_unavailable" });
  }
  let currentResult = record.result;
  let resultAttemptIds = [record.id];
  if (basis === "current" && record.result && typeof record.result === "object"  ) {
    const completed = resetRows.filter((item) => item.status === "completed" && !item.archived_at && item.result_data && item.package_version === record.packageVersion && item.content_hash === record.contentHash && item.answer_key_hash === record.answerKeyHash && item.result_package_version === record.packageVersion);
    const eligible = completed.filter((item) => item.teacher_restarted_by != null);
    const resetRecords = eligible.flatMap((item) => {
      const value = item.result_data as Record<string, unknown>;
      if (!value.summary || !Array.isArray(value.review)) return [];
      return [{ id: String(item.id), section: item.scope as DiagnosticSection, result: value }];
    });
    if (resetRecords.length) {
      const latestBySection = new Map<DiagnosticSection, (typeof resetRecords)[number]>();
      for (const reset of resetRecords) latestBySection.set(reset.section, reset);
      const applied = [...latestBySection.values()];
      if (record.deliveryScope !== "full") {
        const replacement = latestBySection.get(record.deliveryScope);
        if (replacement) {
          currentResult = { ...replacement.result, section: replacement.section };
          resultAttemptIds = [record.id, replacement.id];
        }
      } else if ("sections" in record.result && Array.isArray((record.result as FullDiagnosticResult).review)) {
        currentResult = effectiveDiagnosticResult(record.result as FullDiagnosticResult, applied.map(({ section, result: resetResult }) => ({ section, result: resetResult })) as CompletedSectionReset[]);
        resultAttemptIds = [record.id, ...applied.map((reset) => reset.id)];
      } else {
        currentResult = null;
      }
    }
  }
  return buildAttemptResultBreakdown({
    packageCode: record.packageCode, packageVersion: record.packageVersion, basis,
    basisLabel: basis === "current" ? (resultAttemptIds.length > 1 ? "Current result · completed section resets applied" : "Current result · no completed reset applied") : "Original submission",
    rootAttemptId: record.id, resultAttemptIds, result: basis === "current" ? currentResult : record.result,
    groups: record.deliveryScope === "full" ? packageData.groups : { [record.deliveryScope]: packageData.groups[record.deliveryScope] }, selectedQuestions: record.selectedQuestions,
    inProgress: record.status === "in_progress",
  });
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
