import { z } from "zod";
import { hasStationAccess } from "@/adapters/learning-station/access";
import { guidedHistory, saveGuided } from "@/adapters/learning-station/guided";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";

const submission = z.object({
  version: z.literal("guided-dog.v1"), requestId: z.uuid(),
  step: z.int().min(0).max(2),
  picked: z.array(z.int().min(0).max(3)).min(1).max(4).refine(ids => new Set(ids).size === ids.length),
}).strict();

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
}

async function handle(request: Request) {
  try {
    const user = await currentUser();
    if (!user) return reply(null, 401);
    if (user.role !== "learner" || !await hasStationAccess(user.id)) return reply(null, 403);
    if (request.method === "GET") {
      const before = new URL(request.url).searchParams.get("before");
      if (before !== null && !/^[1-9]\d{0,18}$/.test(before)) return reply(null, 400);
      if (before && BigInt(before) > BigInt("9223372036854775807")) return reply(null, 400);
      return reply(await guidedHistory(user.id, before));
    }
    if (!isSameOriginRequest(request)) return reply(null, 403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply(null, 415);
    const raw = await request.text();
    if (raw.length > 1024) return reply(null, 413);
    let value: unknown;
    try { value = JSON.parse(raw); } catch { return reply(null, 400); }
    const parsed = submission.safeParse(value);
    if (!parsed.success) return reply(null, 400);
    return await saveGuided(user.id, parsed.data) ? reply({ saved: true }) : reply(null, 409);
  } catch { return reply(null, 503); }
}

export { handle as GET, handle as POST };
