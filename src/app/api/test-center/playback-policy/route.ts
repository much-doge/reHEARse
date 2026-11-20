import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";
import { setDiagnosticPauseSetting } from "@protefl/adapters/postgres-diagnostic";
const headers = { "Cache-Control": "private, no-store" };
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "origin_rejected" }, { status: 403, headers });
  const user = await currentUser();
  if (!user || user.role !== "admin") return Response.json({ error: "admin_required" }, { status: 403, headers });
  try {
    const raw = await request.text();
    if (raw.length > 128) throw new Error("invalid_request");
    const body = JSON.parse(raw);
    if (typeof body.pauseEnabled !== "boolean") throw new Error("invalid_request");
    await setDiagnosticPauseSetting(user.id, body.pauseEnabled);
    return Response.json({ pauseEnabled: body.pauseEnabled }, { headers });
  } catch { return Response.json({ error: "invalid_request" }, { status: 400, headers }); }
}
