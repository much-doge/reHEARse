import { beforeEach, expect, it, vi } from "vitest";

const { currentUser, listAttemptFollowups, recordAttemptFollowup } = vi.hoisted(() => ({ currentUser: vi.fn(), listAttemptFollowups: vi.fn(), recordAttemptFollowup: vi.fn() }));
vi.mock("@/lib/session", () => ({ currentUser }));
vi.mock("@protefl/adapters/postgres-attempt-history", () => ({ listAttemptFollowups, recordAttemptFollowup }));

import { GET, POST } from "./route";

const attemptId = "44444444-4444-4444-8444-444444444444";
function request(body?: unknown, origin = "https://example.org") {
  return new Request("https://example.org/api/test-center/attempts/followups", {
    method: body === undefined ? "GET" : "POST",
    headers: { origin, host: "example.org", "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
beforeEach(() => { vi.clearAllMocks(); currentUser.mockResolvedValue({ id: "teacher", role: "teacher" }); });

it("returns only the signed-in staff queue and reports failed reads", async () => {
  listAttemptFollowups.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error("private"));
  expect((await GET(request())).headers.get("cache-control")).toContain("no-store");
  expect(listAttemptFollowups).toHaveBeenCalledWith("teacher", "teacher");
  const failed = await GET(request());
  expect(failed.status).toBe(503);
  expect(await failed.text()).not.toContain("private");
});

it("requires staff and a valid timed waiting transition", async () => {
  currentUser.mockResolvedValueOnce({ id: attemptId, role: "learner" });
  recordAttemptFollowup.mockResolvedValue(true);
  expect((await POST(request({ operation: "save", attemptId, action: "resolve", reason: null, nextCheckAt: null }))).status).toBe(404);
  expect((await POST(request({ operation: "save", attemptId, action: "wait", reason: "check_later", nextCheckAt: new Date(Date.now() + 120_000).toISOString() }))).status).toBe(200);
  expect(recordAttemptFollowup).toHaveBeenCalledWith("teacher", "teacher", attemptId, "wait", "check_later", expect.any(String));
  expect((await POST(request({ operation: "save", attemptId, action: "wait", reason: null, nextCheckAt: null }))).status).toBe(400);
  expect((await POST(request({ operation: "save", attemptId, action: "resolve", reason: null, nextCheckAt: null }, "https://other.invalid"))).status).toBe(403);
});
