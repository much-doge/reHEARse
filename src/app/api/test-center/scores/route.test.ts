import { beforeEach, describe, expect, it, vi } from "vitest";

const { currentUser, listManagedScoreHistory } = vi.hoisted(() => ({
  currentUser: vi.fn(),
  listManagedScoreHistory: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ currentUser }));
vi.mock("@protefl/adapters/postgres-resources", () => ({ listManagedScoreHistory }));

import { GET } from "./route";

describe("GET /api/test-center/scores", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentUser.mockResolvedValue({ id: "teacher-id", role: "teacher" });
    listManagedScoreHistory.mockResolvedValue([]);
  });

  it("denies signed-out users and learners", async () => {
    currentUser.mockResolvedValueOnce(null);
    expect((await GET()).status).toBe(401);
    currentUser.mockResolvedValueOnce({ id: "learner-id", role: "learner" });
    expect((await GET()).status).toBe(404);
    expect(listManagedScoreHistory).not.toHaveBeenCalled();
  });

  it("uses the authenticated staff identity for history", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(listManagedScoreHistory).toHaveBeenCalledWith("teacher-id", "teacher");
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("fails closed without exposing database errors", async () => {
    listManagedScoreHistory.mockRejectedValueOnce(new Error("database details"));
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "score_history_unavailable" });
  });
});
