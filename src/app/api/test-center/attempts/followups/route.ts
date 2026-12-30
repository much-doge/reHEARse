import { z } from "zod";
import { listAttemptFollowups, recordAttemptFollowup } from "@protefl/adapters/postgres-attempt-history";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const schema = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("list") }),
  z.strictObject({ operation: z.literal("save"), attemptId: z.uuid(), action: z.enum(["wait", "open", "resolve"]),
  reason: z.enum(["awaiting_result", "check_later", "result_unavailable", "reset_due", "unfinished"]).nullable(),
  nextCheckAt: z.iso.datetime().nullable() }),
]);

type StaffUser = NonNullable<Awaited<ReturnType<typeof currentUser>>> & { role: "teacher" | "admin" };
function authorized(user: Awaited<ReturnType<typeof currentUser>>): user is StaffUser {
  return !!user && (user.role === "teacher" || user.role === "admin");
}

export async function GET(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "origin_rejected" }, { status: 403, headers });
  const user = await currentUser();
  if (!authorized(user)) return Response.json({ error: user ? "not_found" : "authentication_required" }, { status: user ? 404 : 401, headers });
  try { return Response.json({ items: await listAttemptFollowups(user.id, user.role) }, { headers }); }
  catch { return Response.json({ error: "followups_unavailable" }, { status: 503, headers }); }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "origin_rejected" }, { status: 403, headers });
  const user = await currentUser();
  if (!authorized(user)) return Response.json({ error: user ? "not_found" : "authentication_required" }, { status: user ? 404 : 401, headers });
  if (!request.headers.get("content-type")?.startsWith("application/json")) return Response.json({ error: "content_type_required" }, { status: 415, headers });
  let body: unknown;
  try { const raw = await request.text(); if (raw.length > 2048) throw new Error(); body = JSON.parse(raw); }
  catch { return Response.json({ error: "invalid_request" }, { status: 400, headers }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "invalid_request" }, { status: 400, headers });
  if (parsed.data.operation === "list") {
    try { return Response.json({ items: await listAttemptFollowups(user.id, user.role) }, { headers }); }
    catch { return Response.json({ error: "followups_unavailable" }, { status: 503, headers }); }
  }
  const value = parsed.data;
  if (value.operation !== "save") return Response.json({ error: "invalid_request" }, { status: 400, headers });
  if (value.action === "wait") {
    if (!(value.reason === "awaiting_result" || value.reason === "check_later") || !value.nextCheckAt) return Response.json({ error: "invalid_request" }, { status: 400, headers });
    const time = Date.parse(value.nextCheckAt);
    if (time < Date.now() + 60_000 || time > Date.now() + 30 * 86_400_000) return Response.json({ error: "invalid_request" }, { status: 400, headers });
  } else if (value.action === "resolve" ? !(value.reason === "result_unavailable" || value.reason === "reset_due" || value.reason === "unfinished") || value.nextCheckAt !== null : value.reason !== null || value.nextCheckAt !== null) return Response.json({ error: "invalid_request" }, { status: 400, headers });
  try {
    const saved = await recordAttemptFollowup(user.id, user.role, value.attemptId, value.action, value.reason, value.nextCheckAt);
    return saved ? Response.json({ saved: true }, { headers }) : Response.json({ error: "not_found" }, { status: 404, headers });
  } catch { return Response.json({ error: "followup_save_unavailable" }, { status: 503, headers }); }
}
