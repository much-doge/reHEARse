import { beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const api = vi.hoisted(() => ({
  currentUser: vi.fn(), hasStationAccess: vi.fn(), guidedHistory: vi.fn(), saveGuided: vi.fn(),
}));
vi.mock("@/lib/session", () => api);
vi.mock("@/adapters/learning-station/access", () => api);
vi.mock("@/adapters/learning-station/guided", () => api);

const url = "https://example.org/api/learning-station/guided";
const input = { version: "guided-dog.v1", requestId: crypto.randomUUID(), step: 1, picked: [2] };
function submit(value: unknown, origin = "https://example.org") {
  return POST(new Request(url, { method: "POST", headers: { host: "example.org", origin,
    "content-type": "application/json" }, body: JSON.stringify(value) }));
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("PUBLIC_APP_ORIGIN", "https://example.org");
  api.currentUser.mockResolvedValue({ role: "learner", id: "owner" });
  api.hasStationAccess.mockResolvedValue(true);
  api.saveGuided.mockResolvedValue(true);
  api.guidedHistory.mockResolvedValue({ entries: [] });
});

it("only reads the signed-in learner's page and never takes a learner ID from the submission", async () => {
  expect((await GET(new Request(url + "?before=20&owner=someone"))).status).toBe(200);
  expect(api.guidedHistory).toHaveBeenCalledWith("owner", "20");
  expect((await submit({ ...input, owner: "someone" })).status).toBe(400);
  expect((await submit(input)).status).toBe(200);
  expect(api.saveGuided).toHaveBeenCalledWith("owner", input);
  api.saveGuided.mockResolvedValue(false);
  expect((await submit(input)).status).toBe(409);
});

it("refuses staff, revoked access and cross-origin writes", async () => {
  expect((await submit(input, "https://elsewhere.org")).status).toBe(403);
  api.currentUser.mockResolvedValueOnce({ role: "teacher" });
  expect((await submit(input)).status).toBe(403);
  api.hasStationAccess.mockResolvedValue(false);
  expect((await GET(new Request(url))).status).toBe(403);
  expect((await submit(input)).status).toBe(403);
  expect(api.saveGuided).not.toHaveBeenCalled();
  expect(api.guidedHistory).not.toHaveBeenCalled();
});

it("rejects empty, repeated, out-of-range and free-text choices", async () => {
  for (const picked of [[], [2,2], [4], ["dog"]]) {
    expect((await submit({ ...input, picked })).status).toBe(400);
  }
  expect(api.saveGuided).not.toHaveBeenCalled();
});
