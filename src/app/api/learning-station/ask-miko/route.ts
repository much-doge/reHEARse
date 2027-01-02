import { generationView } from "@/adapters/feedback/ask-miko-jobs";
import { createAskMikoProvider } from "@/adapters/feedback/ask-miko-provider-factory";
import { getPool } from "@/adapters/db/client";
import { hasStationAccess } from "@/adapters/learning-station/access";
import { getLearningRun, LearningStationError, reflection } from "@/adapters/learning-station/postgres-learning-station";
import { askMikoLearningStationTurn, readLearningStationAskMikoConversation, type LearningStationAskMikoScope } from "@/adapters/learning-station/ask-miko-store";
import { unit } from "@/domain/learning-station/subjects";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });
const reportSchema = z.object({ kind: z.literal("report"), runId: z.uuid() }).strict();
const helpSchema = z.object({
  contractVersion: z.literal("learning-station-ask-miko-request.v1"),
  kind: z.literal("ask"),
  messageText: z.string().trim().min(1).max(4000),
  stage: z.enum(["explore", "guided", "practice"]),
  runId: z.uuid().optional(),
  instanceId: z.uuid().optional(),
  clientMessageId: z.uuid(),
  retryMessageId: z.uuid().optional(),
}).strict().superRefine((value, context) => {
  if (value.stage === "practice" && (!value.runId || !value.instanceId)) context.addIssue({ code: "custom", path: ["runId"], message: "practice_scope_required" });
  if (value.stage !== "practice" && (value.runId || value.instanceId)) context.addIssue({ code: "custom", path: ["runId"], message: "lesson_scope_has_no_run" });
});
const readSchema = z.object({
  contractVersion: z.literal("learning-station-ask-miko-read.v1"),
  stage: z.enum(["explore", "guided", "practice"]),
  runId: z.uuid().optional(),
  instanceId: z.uuid().optional(),
}).strict().superRefine((value, context) => {
  if (value.stage === "practice" && (!value.runId || !value.instanceId)) context.addIssue({ code: "custom", path: ["runId"], message: "practice_scope_required" });
  if (value.stage !== "practice" && (value.runId || value.instanceId)) context.addIssue({ code: "custom", path: ["runId"], message: "lesson_scope_has_no_run" });
});

async function learner(): Promise<{ user: NonNullable<Awaited<ReturnType<typeof currentUser>>> } | { response: Response }> {
  const user = await currentUser();
  if (!user) return { response: reply({ error: "authentication_required" }, 401) };
  if (user.role !== "learner") return { response: reply({ error: "learner_role_required" }, 403) };
  if (!(await hasStationAccess(user.id))) return { response: reply({ error: "station_assignment_required" }, 403) };
  return { user };
}

async function scopeFor(learnerId: string, value: { stage: "explore" | "guided" | "practice"; runId?: string; instanceId?: string }): Promise<LearningStationAskMikoScope> {
  if (value.stage !== "practice") return { stage: value.stage, lessonRevision: unit.version };
  const run = await getLearningRun(learnerId, value.runId!);
  const question = run.instances.find((item) => item.id === value.instanceId);
  if (!question) throw new LearningStationError("question_unavailable", 404);
  return { stage: "practice", lessonRevision: question.contentVersion, runId: value.runId, instanceId: value.instanceId };
}

export async function GET(request: Request) {
  try {
    const auth = await learner();
    if ("response" in auth) return auth.response;
    const params = new URL(request.url).searchParams;
    const parsed = readSchema.safeParse({ contractVersion: params.get("contractVersion"), stage: params.get("stage"), runId: params.get("runId") ?? undefined, instanceId: params.get("instanceId") ?? undefined });
    if (!parsed.success) return reply({ error: "invalid_request" }, 400);
    const scope = await scopeFor(auth.user.id, parsed.data);
    const conversation = await readLearningStationAskMikoConversation(auth.user.id, scope);
    return reply({ conversation: await generationView(conversation, () => readLearningStationAskMikoConversation(auth.user.id, scope)) });
  } catch (error) {
    return error instanceof LearningStationError ? reply({ error: error.code }, error.status) : reply({ error: "ask_miko_unavailable" }, 503);
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return reply({ error: "origin_rejected" }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "invalid_content" }, 415);
  try {
    const auth = await learner();
    if ("response" in auth) return auth.response;
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > 20_000) return reply({ error: "request_too_large" }, 413);
    let value: unknown;
    try { value = JSON.parse(raw); }
    catch { return reply({ error: "invalid_request" }, 400); }
    const report = reportSchema.safeParse(value);
    const help = helpSchema.safeParse(value);
    if (!report.success && !help.success) return reply({ error: "invalid_request" }, 400);

    const admitted = await getPool().query(`INSERT INTO learning_station_help_window AS w(learner_id,requests)
      VALUES($1,1) ON CONFLICT(learner_id) DO UPDATE SET
        requests=CASE WHEN w.opened_at<=now()-interval '1 minute' THEN 1 ELSE w.requests+1 END,
        opened_at=CASE WHEN w.opened_at<=now()-interval '1 minute' THEN now() ELSE w.opened_at END
      WHERE w.requests<12 OR w.opened_at<=now()-interval '1 minute' RETURNING requests`, [auth.user.id]);
    if (!admitted.rowCount) return reply({ error: "try_later" }, 429);
    if (report.success) return reply(await reflection(auth.user.id, report.data.runId));
    if (!help.success) return reply({ error: "invalid_request" }, 400);

    const data = help.data;
    const scope = await scopeFor(auth.user.id, data);
    const background = request.headers.get("prefer") === "respond-async";
    const model = process.env.OPENAI_MODEL?.trim() ?? "";
    const conversation = await askMikoLearningStationTurn(
      auth.user.id, scope, data.messageText, data.clientMessageId, createAskMikoProvider, model, data.retryMessageId, background,
    );
    if ("errorCode" in conversation) return reply({ conversation, error: conversation.errorCode }, 503);
    if (background) return reply({ conversation: await generationView(conversation, () => readLearningStationAskMikoConversation(auth.user.id, scope)) }, 202);
    return reply({ conversation });
  } catch (error) {
    if (error instanceof LearningStationError) return reply({ error: error.code }, error.status);
    const code = error instanceof Error ? error.message : "";
    if (["retry_unavailable", "retry_required"].includes(code)) return reply({ error: code }, code === "retry_required" ? 409 : 404);
    return reply({ error: "ask_miko_unavailable" }, 503);
  }
}
