import { listManagedScoreHistory } from "@protefl/adapters/postgres-resources";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers });
  if (user.role !== "teacher" && user.role !== "admin") {
    return Response.json({ error: "not_found" }, { status: 404, headers });
  }
  try {
    return Response.json({ candidates: await listManagedScoreHistory(user.id, user.role) }, { headers });
  } catch {
    return Response.json({ error: "score_history_unavailable" }, { status: 503, headers });
  }
}
