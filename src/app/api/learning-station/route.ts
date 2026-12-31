import { hasStationAccess } from "@/adapters/learning-station/access";
import { z } from "zod";

import { advanceLearningRun, latestPractice, createLearningRun, getLearningRun, LearningStationError, recordLearningEvent } from "@/adapters/learning-station/postgres-learning-station";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };
const requestId = z.uuid();
const runId = z.uuid();
const tokenId = z.string().regex(/^word-[1-9][0-9]?$/);
const actionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("checkpoint"), requestId }).strict(),
  z.object({ kind: z.literal("begin"), requestId }).strict(),
  z.object({ kind: z.literal("event"), requestId, runId, instanceId: z.uuid(), action: z.enum(["answer", "uncertainty", "clue", "reveal"]), selectedTokenIds: z.array(tokenId).max(30).optional() }).strict().superRefine((value, context) => {
    if (value.action === "answer" && !value.selectedTokenIds?.length) {
      context.addIssue({ code: "custom", path: ["selectedTokenIds"], message: "An answer needs at least one selected word." });
    }
    if ((value.action === "uncertainty" || value.action === "reveal") && value.selectedTokenIds?.length) {
      context.addIssue({ code: "custom", path: ["selectedTokenIds"], message: "This action does not carry a word selection." });
    }
  }),
  z.object({ kind: z.literal("advance"), requestId, runId }).strict(),
]);

function failure(error: unknown) {
  const known = error instanceof LearningStationError;
  return Response.json({ error: known ? error.code : "learning_station_unavailable" }, {
    status: known ? error.status : 503,
    headers,
  });
}

export async function GET(request: Request) {
  try {
    const user = await currentUser();
    if (!user) throw new LearningStationError("authentication_required", 401);
    if (user.role !== "learner") throw new LearningStationError("learner_role_required", 403);
    if (!(await hasStationAccess(user.id))) throw new LearningStationError("station_assignment_required", 403);
    const value = new URL(request.url).searchParams.get("runId");
    if (value === null) return Response.json(await latestPractice(user.id), { headers });
    const parsed = runId.safeParse(value);
    if (!parsed.success) throw new LearningStationError("run_id_required", 400);
    return Response.json(await getLearningRun(user.id, parsed.data), { headers });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) throw new LearningStationError("origin_rejected", 403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new LearningStationError("content_type_required", 415);
    const raw = await request.text();
    if (raw.length > 4096) throw new LearningStationError("request_too_large", 413);
    let json: unknown;
    try { json = JSON.parse(raw); } catch { throw new LearningStationError("invalid_request", 400); }
    const parsed = actionSchema.safeParse(json);
    if (!parsed.success) throw new LearningStationError("invalid_request", 400);
    const user = await currentUser();
    if (!user) throw new LearningStationError("authentication_required", 401);
    if (user.role !== "learner") throw new LearningStationError("learner_role_required", 403);
    if (!(await hasStationAccess(user.id))) throw new LearningStationError("station_assignment_required", 403);
    const action = parsed.data;
    if (action.kind === "begin" || action.kind === "checkpoint") return Response.json(await createLearningRun(user.id, action.requestId, action.kind === "checkpoint"), { headers });
    if (action.kind === "advance") return Response.json(await advanceLearningRun({ learnerId: user.id, runId: action.runId, requestId: action.requestId }), { headers });
    return Response.json(await recordLearningEvent({
      learnerId: user.id,
      runId: action.runId,
      instanceId: action.instanceId,
      requestId: action.requestId,
      action: action.action,
      selectedTokenIds: action.selectedTokenIds,
    }), { headers });
  } catch (error) { return failure(error); }
}
