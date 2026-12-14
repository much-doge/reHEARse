import { beforeEach, describe, expect, it, vi } from "vitest";

const { currentUser, listManagedScoreHistory } = vi.hoisted(() => ({
  currentUser: vi.fn(),
  listManagedScoreHistory: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ currentUser }));
vi.mock("@protefl/adapters/postgres-resources", () => ({ listManagedScoreHistory }));

import { GET } from "./route";

const request = (url = "http://localhost/api/test-center/scores") => new Request(url);

describe("GET /api/test-center/scores", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentUser.mockResolvedValue({ id: "teacher-id", role: "teacher" });
    listManagedScoreHistory.mockResolvedValue([]);
  });

  it("denies signed-out users and learners", async () => {
    currentUser.mockResolvedValueOnce(null);
    expect((await GET(request())).status).toBe(401);
    currentUser.mockResolvedValueOnce({ id: "learner-id", role: "learner" });
    expect((await GET(request())).status).toBe(404);
    expect(listManagedScoreHistory).not.toHaveBeenCalled();
  });

  it("uses the authenticated staff identity for history", async () => {
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(listManagedScoreHistory).toHaveBeenCalledWith("teacher-id", "teacher");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({ candidates: [] });
  });

  it("exposes the account snapshot only when explicitly requested", async () => {
    const response = await GET(request("http://localhost/api/test-center/scores?view=accounts-v1"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      schema: "account-score-history.v1",
      coverage: "managed-diagnostics",
      accounts: [],
    });
    expect((await GET(request("http://localhost/api/test-center/scores?view=unknown"))).status).toBe(400);
  });

  it("fails closed without exposing database errors", async () => {
    listManagedScoreHistory.mockRejectedValueOnce(new Error("database details"));
    const response = await GET(request());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "score_history_unavailable" });
  });
});
