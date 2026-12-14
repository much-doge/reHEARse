import { buildAccountScoreHistory } from "@protefl/application/account-score-history";
import { listManagedScoreHistory } from "@protefl/adapters/postgres-resources";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers });
  if (user.role !== "teacher" && user.role !== "admin") {
    return Response.json({ error: "not_found" }, { status: 404, headers });
  }
  const view = new URL(request.url).searchParams.get("view");
  if (view && view !== "accounts-v1") return Response.json({ error: "invalid_request" }, { status: 400, headers });
  try {
    const candidates = await listManagedScoreHistory(user.id, user.role);
    return Response.json(view === "accounts-v1"
      ? buildAccountScoreHistory(candidates)
      : { candidates }, { headers });
  } catch {
    return Response.json({ error: "score_history_unavailable" }, { status: 503, headers });
  }
}
