import { z } from "zod";
import { getAttemptResultBreakdown } from "@protefl/adapters/postgres-attempt-history";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const schema = z.strictObject({
  resourceId: z.uuid(), assignmentId: z.uuid(), actorId: z.uuid(), attemptId: z.uuid(), basis: z.enum(["original", "current"]),
});

export async function POST(request: Request) {
  const error = (status: number, code: string) => Response.json({ error: code }, { status, headers });
  if (!isSameOriginRequest(request)) return error(403, "origin_rejected");
  const user = await currentUser();
  if (!user) return error(401, "authentication_required");
  if (user.role !== "teacher" && user.role !== "admin") return error(404, "not_found");
  if (!request.headers.get("content-type")?.startsWith("application/json")) return error(415, "content_type_required");
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return error(400, "invalid_request");
    body = JSON.parse(raw);
  } catch {
    return error(400, "invalid_request");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return error(400, "invalid_request");
  try {
    const breakdown = await getAttemptResultBreakdown(user.id, user.role, parsed.data.resourceId, parsed.data.assignmentId, parsed.data.actorId, parsed.data.attemptId, parsed.data.basis);
    return breakdown ? Response.json(breakdown, { headers }) : error(404, "not_found");
  } catch {
    return error(503, "attempt_breakdown_unavailable");
  }
}
