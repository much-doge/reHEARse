import { diagnosticAudioCode } from "@protefl/adapters/postgres-diagnostic";
import { diagnosticAudioRedirectUrl, openDiagnosticAudio } from "@/adapters/media/diagnostic-audio";
import { currentUser } from "@/lib/session";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * LFL-160 option B: every request re-checks the learner's session, active
 * assignment, owning attempt and Listening state, then streams the requested
 * byte range. Bytes come from private object storage when the package
 * descriptor names an object, otherwise from the bundled file by range. The
 * whole asset is never read into memory.
 */
export async function GET(request: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const headers = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Accept-Ranges": "bytes" };
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers });
  const { attemptId } = await params;
  if (!z.uuid().safeParse(attemptId).success) return Response.json({ error: "not_found" }, { status: 404, headers });
  const code = await diagnosticAudioCode(user.id, attemptId);
  if (!code) return Response.json({ error: "not_found" }, { status: 404, headers });
  // Option A (D071): authorize first, then let the browser fetch the bytes
  // from the media/CDN path so the class does not cross this host's uplink.
  const redirect = diagnosticAudioRedirectUrl(code);
  if (redirect) return new Response(null, { status: 302, headers: { ...headers, Location: redirect } });
  let audio;
  try {
    audio = await openDiagnosticAudio(code, request.headers.get("range"));
  } catch {
    return Response.json({ error: "media_unavailable" }, { status: 503, headers });
  }
  if (!audio) return Response.json({ error: "not_found" }, { status: 404, headers });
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
