import { z } from "zod";

import { teacherDiagnosticReviewItem, teacherDiagnosticAudioCode } from "@protefl/adapters/postgres-diagnostic";
import { diagnosticAudioRedirectUrl, openDiagnosticAudio } from "@/adapters/media/diagnostic-audio";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headersBase = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" };
const schema = z.object({
  resourceId: z.uuid(),
  candidateActorId: z.uuid(),
  attemptId: z.uuid(),
  section: z.enum(["listening", "structure", "reading"]),
  question: z.number().int().positive(),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "origin_rejected" }, { status: 403, headers: headersBase });
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers: headersBase });
  if (user.role !== "teacher" && user.role !== "admin") return Response.json({ error: "not_found" }, { status: 404, headers: headersBase });
  try {
    const raw = await request.text();
    if (raw.length > 1024) return Response.json({ error: "invalid_request" }, { status: 413, headers: headersBase });
    const parsed = schema.safeParse(JSON.parse(raw));
    if (!parsed.success) return Response.json({ error: "invalid_request" }, { status: 400, headers: headersBase });
    const item = await teacherDiagnosticReviewItem(
      user.id,
      user.role,
      parsed.data.resourceId,
      parsed.data.candidateActorId,
      parsed.data.attemptId,
      parsed.data.section,
      String(parsed.data.question),
    );
    return item ? Response.json({ item }, { headers: headersBase }) : Response.json({ error: "not_found" }, { status: 404, headers: headersBase });
  } catch {
    return Response.json({ error: "review_unavailable" }, { status: 503, headers: headersBase });
  }
}

export async function GET(request: Request) {
  const headers = {
    ...headersBase,
    "Accept-Ranges": "bytes",
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff",
  };
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers: headersBase });
  if (user.role !== "teacher" && user.role !== "admin") return Response.json({ error: "not_found" }, { status: 404, headers: headersBase });
  const params = new URL(request.url).searchParams;
  const parsed = z.object({ resourceId: z.uuid(), candidateActorId: z.uuid(), attemptId: z.uuid() }).safeParse({
    resourceId: params.get("resourceId"), candidateActorId: params.get("candidateActorId"), attemptId: params.get("attemptId"),
  });
  if (!parsed.success) return Response.json({ error: "not_found" }, { status: 404, headers: headersBase });
  const code = await teacherDiagnosticAudioCode(user.id, user.role, parsed.data.resourceId, parsed.data.candidateActorId, parsed.data.attemptId);
  if (!code) return Response.json({ error: "not_found" }, { status: 404, headers: headersBase });
  const redirect = diagnosticAudioRedirectUrl(code);
  if (redirect) return new Response(null, { status: 302, headers: { ...headers, Location: redirect } });
  let audio;
  try {
    audio = await openDiagnosticAudio(code, request.headers.get("range"));
  } catch {
    return Response.json({ error: "media_unavailable" }, { status: 503, headers: headersBase });
  }
  if (!audio) return Response.json({ error: "not_found" }, { status: 404, headers: headersBase });
  if (audio.status === 416) {
    return new Response(null, { status: 416, headers: { ...headers, "Content-Type": audio.contentType, "Content-Range": audio.contentRange ?? "bytes */0" } });
  }
  return new Response(audio.body, {
    status: audio.status,
    headers: {
      ...headers,
      "Content-Type": audio.contentType,
      ...(audio.contentLength !== undefined ? { "Content-Length": String(audio.contentLength) } : {}),
      ...(audio.contentRange ? { "Content-Range": audio.contentRange } : {}),
    },
  });
}
