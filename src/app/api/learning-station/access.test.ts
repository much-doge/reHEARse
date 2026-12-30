import { expect, test, vi } from "vitest";
import { GET, POST } from "./route";
import { POST as help } from "./ask-miko/route";
import { hasStationAccess } from "@/adapters/learning-station/access";

vi.mock("@/lib/session", () => ({ currentUser: async () => ({ role: "learner", id: "learner" }) }));
vi.mock("@/adapters/learning-station/access", () => ({ hasStationAccess: vi.fn(async () => false) }));

test("unassigned learners cannot read practice, start, ask for help or request a report", async () => {
  const origin = process.env.PUBLIC_APP_ORIGIN || "https://example.org";
  const route = origin + "/api/learning-station";
  const post = (body: object) => new Request(route, {
    method: "POST", headers: { origin, host: new URL(origin).host, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  for (const response of [
    await GET(new Request(route)),
    await POST(post({ kind: "begin", requestId: crypto.randomUUID() })),
    await help(post({ kind: "ask", stage: "explore", message: "What is a noun?" })),
    await help(post({ kind: "report", runId: crypto.randomUUID() })),
  ]) {
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "station_assignment_required" });
    expect(response.headers.get("cache-control")).toContain("no-store");
  }
  expect(hasStationAccess).toHaveBeenCalledWith("learner");
});
