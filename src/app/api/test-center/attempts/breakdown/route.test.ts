import { expect, it, vi } from "vitest";

const { currentUser, getAttemptResultBreakdown } = vi.hoisted(() => ({ currentUser: vi.fn(), getAttemptResultBreakdown: vi.fn() }));
vi.mock("@/lib/session", () => ({ currentUser }));
vi.mock("@protefl/adapters/postgres-attempt-history", () => ({ getAttemptResultBreakdown }));

import { POST } from "./route";

const ids = {
  resourceId: "11111111-1111-4111-8111-111111111111",
  assignmentId: "22222222-2222-4222-8222-222222222222",
  actorId: "33333333-3333-4333-8333-333333333333",
  attemptId: "44444444-4444-4444-8444-444444444444",
  basis: "current",
};
const request = (body: unknown, origin = "http://localhost:3000") => new Request("http://localhost:3000/api/test-center/attempts/breakdown", {
  method: "POST", headers: { "content-type": "application/json", origin, host: "localhost:3000" }, body: JSON.stringify(body),
});
it("requires a staff session before returning a breakdown", async () => {
  currentUser.mockResolvedValueOnce(null);
  const response = await POST(request(ids));
  expect(response.status).toBe(401);
  expect(getAttemptResultBreakdown).not.toHaveBeenCalled();
});

it("rejects non-staff roles and cross-origin requests", async () => {
  currentUser.mockResolvedValueOnce({ id: ids.actorId, role: "learner" });
  expect((await POST(request(ids))).status).toBe(404);
  currentUser.mockResolvedValueOnce({ id: ids.actorId, role: "teacher" });
  expect((await POST(request(ids, "https://other.example"))).status).toBe(403);
  expect(getAttemptResultBreakdown).not.toHaveBeenCalled();
});

it("validates the request, uses the signed-in staff scope, and never caches the result", async () => {
  currentUser.mockResolvedValue({ id: "staff-id", role: "teacher" });
  getAttemptResultBreakdown.mockResolvedValue({ schema: "attempt-breakdown.v1", overall: { correct: 2 } });
  expect((await POST(request({ ...ids, unexpected: true }))).status).toBe(400);
  const response = await POST(request(ids));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(getAttemptResultBreakdown).toHaveBeenCalledWith("staff-id", "teacher", ids.resourceId, ids.assignmentId, ids.actorId, ids.attemptId, "current");
});
