import { z } from "zod";
import { updateDiagnosticPlayback } from "@protefl/adapters/postgres-diagnostic";
import { PLAYBACK_CONTRACT } from "@protefl/application/listening-session";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const schema = z.object({ contract: z.literal(PLAYBACK_CONTRACT), requestId: z.uuid(), owner: z.uuid(), revision: z.number().int().nonnegative(), type: z.enum(["claim", "takeover", "play", "pause", "tick", "segment"]), positionMs: z.number().int().nonnegative().optional(), question: z.number().int().min(1).max(50).optional(), withContext: z.boolean().optional(), reason: z.enum(["user", "interruption"]).optional() }).strict();
export async function POST(request: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "origin_rejected" }, { status: 403, headers });
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers });
  const { attemptId } = await params;
  if (!z.uuid().safeParse(attemptId).success) return Response.json({ error: "not_found" }, { status: 404, headers });
  try {
    const raw = await request.text();
    if (raw.length > 2048) return Response.json({ error: "invalid_request" }, { status: 413, headers });
    const command = schema.safeParse(JSON.parse(raw));
    if (!command.success) return Response.json({ error: "invalid_request" }, { status: 400, headers });
    return Response.json({ playback: await updateDiagnosticPlayback(user.id, attemptId, command.data) }, { headers });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "attempt_unavailable") return Response.json({ error: "not_found" }, { status: 404, headers });
    if (code.startsWith("playback_")) return Response.json({ error: code }, { status: 409, headers });
    return Response.json({ error: "playback_unavailable" }, { status: 503, headers });
  }
}
