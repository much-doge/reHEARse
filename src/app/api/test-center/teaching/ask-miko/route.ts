import { z } from "zod";

import { appendTeacherAskMikoMessage, listTeacherAskMikoTopics, readTeacherAskMikoConversation } from "@protefl/adapters/postgres-diagnostic";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" };
const identitySchema = z.object({ resourceId: z.uuid(), candidateActorId: z.uuid(), attemptId: z.uuid(), section: z.enum(["listening", "structure", "reading"]), questionNumber: z.number().int().positive() });
const messageSchema = identitySchema.extend({ messageText: z.string().trim().min(1).max(4000), clientMessageId: z.uuid() });

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers });
  if (user.role !== "teacher" && user.role !== "admin") return Response.json({ error: "not_found" }, { status: 404, headers });
  const params = new URL(request.url).searchParams;
  if (params.get("view") === "topics") {
    const query = z.object({
      attemptId: z.uuid().optional(),
      order: z.enum(["latest", "oldest"]),
      page: z.coerce.number().int().min(1).max(10000),
    }).safeParse({ attemptId: params.get("attemptId") ?? undefined, order: params.get("order") ?? "latest", page: params.get("page") ?? 1 });
    if (!query.success) return Response.json({ error: "invalid_request" }, { status: 400, headers });
    try {
      return Response.json(await listTeacherAskMikoTopics(user.id, query.data.order, query.data.page, query.data.attemptId), { headers });
    } catch {
      return Response.json({ error: "conversation_unavailable" }, { status: 503, headers });
    }
  }
  const parsed = identitySchema.safeParse({ resourceId: params.get("resourceId"), candidateActorId: params.get("candidateActorId"), attemptId: params.get("attemptId"), section: params.get("section"), questionNumber: Number(params.get("questionNumber")) });
  if (!parsed.success) return Response.json({ error: "not_found" }, { status: 404, headers });
  const conversation = await readTeacherAskMikoConversation(user.id, user.role, parsed.data.resourceId, parsed.data.candidateActorId, parsed.data.attemptId, parsed.data.section, parsed.data.questionNumber);
  return conversation ? Response.json({ conversation }, { headers }) : Response.json({ error: "not_found" }, { status: 404, headers });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "origin_rejected" }, { status: 403, headers });
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers });
  if (user.role !== "teacher" && user.role !== "admin") return Response.json({ error: "not_found" }, { status: 404, headers });
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > 12_000) return Response.json({ error: "invalid_request" }, { status: 413, headers });
    let value: unknown;
    try { value = JSON.parse(raw); } catch { return Response.json({ error: "invalid_request" }, { status: 400, headers }); }
    const parsed = messageSchema.safeParse(value);
    if (!parsed.success) return Response.json({ error: "invalid_request" }, { status: 400, headers });
    const { resourceId, candidateActorId, attemptId, section, questionNumber, messageText, clientMessageId } = parsed.data;
    const conversation = await appendTeacherAskMikoMessage(user.id, user.role, resourceId, candidateActorId, attemptId, section, questionNumber, messageText, clientMessageId);
    return Response.json({ conversation }, { headers });
  } catch (error) {
    if (error instanceof Error && error.message === "question_unavailable") return Response.json({ error: "not_found" }, { status: 404, headers });
    return Response.json({ error: "conversation_unavailable" }, { status: 503, headers });
  }
}
