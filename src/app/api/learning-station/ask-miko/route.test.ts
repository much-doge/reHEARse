import { beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const api = vi.hoisted(() => ({
  currentUser: vi.fn(), hasStationAccess: vi.fn(), getPool: vi.fn(), reflection: vi.fn(), getLearningRun: vi.fn(),
  askMikoLearningStationTurn: vi.fn(), readLearningStationAskMikoConversation: vi.fn(), generationView: vi.fn(),
  LearningStationError: class extends Error { constructor(readonly code: string, readonly status = 400) { super(code); } },
}));
vi.mock("@/lib/session", () => ({ currentUser: api.currentUser }));
vi.mock("@/lib/same-origin", () => ({ isSameOriginRequest: () => true }));
vi.mock("@/adapters/learning-station/access", () => ({ hasStationAccess: api.hasStationAccess }));
vi.mock("@/adapters/db/client", () => ({ getPool: api.getPool }));
vi.mock("@/adapters/learning-station/postgres-learning-station", () => ({
  reflection: api.reflection, getLearningRun: api.getLearningRun, LearningStationError: api.LearningStationError,
}));
vi.mock("@/adapters/learning-station/ask-miko-store", () => ({
  askMikoLearningStationTurn: api.askMikoLearningStationTurn, readLearningStationAskMikoConversation: api.readLearningStationAskMikoConversation,
}));
vi.mock("@/adapters/feedback/ask-miko-jobs", () => ({ generationView: api.generationView }));
vi.mock("@/adapters/feedback/ask-miko-provider-factory", () => ({ createAskMikoProvider: vi.fn() }));

const learnerId = "5a8bf73d-15a8-4ee4-9b8e-490fd50fb5d4";
const runId = "f25db6a7-71cf-42a6-97a0-f3229848ee42";
const instanceId = "be760609-6f56-4c31-948f-0b17d1741d42";
const clientMessageId = "55770231-0904-4d7c-8e45-63dce20a1846";
const conversation = { contractVersion: "learning-station-ask-miko-conversation.v1", conversationId: "f1d13e61-7036-40de-a628-7f412c880110", stage: "explore", lessonRevision: "sentence-foundations.01.01.v3", messages: [] };

function request(method: "POST" | "GET", url = "https://example.org/api/learning-station/ask-miko", body?: unknown, headers: Record<string, string> = {}) {
  return new Request(url, {
    method,
    headers: { host: "example.org", origin: "https://example.org", ...(method === "POST" ? { "content-type": "application/json" } : {}), ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("PUBLIC_APP_ORIGIN", "https://example.org");
  api.currentUser.mockResolvedValue({ role: "learner", id: learnerId });
  api.hasStationAccess.mockResolvedValue(true);
  api.getPool.mockReturnValue({ query: vi.fn().mockResolvedValue({ rowCount: 1 }) });
  api.getLearningRun.mockResolvedValue({ instances: [{ id: instanceId, contentVersion: "sentence-foundations.01.01.v3" }] });
  api.askMikoLearningStationTurn.mockResolvedValue(conversation);
  api.readLearningStationAskMikoConversation.mockResolvedValue(conversation);
  api.generationView.mockImplementation(async (value) => value);
});

it("accepts a versioned lesson help turn and uses the configured async generation contract", async () => {
  const response = await POST(request("POST", undefined, {
    contractVersion: "learning-station-ask-miko-request.v1", kind: "ask", stage: "explore", messageText: "Why does the subject include the describing words?", clientMessageId,
  }, { prefer: "respond-async" }));
  expect(response.status).toBe(202);
  expect(api.askMikoLearningStationTurn).toHaveBeenCalledWith(
    learnerId,
    { stage: "explore", lessonRevision: "sentence-foundations.01.01.v3" },
    "Why does the subject include the describing words?", clientMessageId, expect.any(Function), "", undefined, true,
  );
  expect((await response.json()).conversation.contractVersion).toBe("learning-station-ask-miko-conversation.v1");
});

it("loads the exact saved practice scope and pins its question revision", async () => {
  const response = await GET(request("GET", `https://example.org/api/learning-station/ask-miko?contractVersion=learning-station-ask-miko-read.v1&stage=practice&runId=${runId}&instanceId=${instanceId}`));
  expect(response.status).toBe(200);
  expect(api.getLearningRun).toHaveBeenCalledWith(learnerId, runId);
  expect(api.readLearningStationAskMikoConversation).toHaveBeenCalledWith(learnerId, {
    stage: "practice", lessonRevision: "sentence-foundations.01.01.v3", runId, instanceId,
  });
});

it("does not start a conversation for a run that is not owned by the learner", async () => {
  api.getLearningRun.mockRejectedValue(new api.LearningStationError("run_unavailable", 404));
  const response = await POST(request("POST", undefined, {
    contractVersion: "learning-station-ask-miko-request.v1", kind: "ask", stage: "practice", runId, instanceId,
    messageText: "Help me with this question.", clientMessageId,
  }));
  expect(response.status).toBe(404);
  expect(api.askMikoLearningStationTurn).not.toHaveBeenCalled();
});

it("keeps the existing learner help rate limit on free-form turns", async () => {
  api.getPool.mockReturnValue({ query: vi.fn().mockResolvedValue({ rowCount: 0 }) });
  const response = await POST(request("POST", undefined, {
    contractVersion: "learning-station-ask-miko-request.v1", kind: "ask", stage: "explore", messageText: "Help me understand this lesson.", clientMessageId,
  }));
  expect(response.status).toBe(429);
  expect(api.askMikoLearningStationTurn).not.toHaveBeenCalled();
});

it("rejects a practice request without both authorized run and question IDs", async () => {
  const response = await POST(request("POST", undefined, {
    contractVersion: "learning-station-ask-miko-request.v1", kind: "ask", stage: "practice", messageText: "Give me a clue", clientMessageId,
  }));
  expect(response.status).toBe(400);
  expect(api.askMikoLearningStationTurn).not.toHaveBeenCalled();
});

it("keeps deterministic progress reporting on its prior response path", async () => {
  api.reflection.mockResolvedValue({ contractVersion: "station-reflection.v1", lines: ["saved", "work", "next"] });
  const response = await POST(request("POST", undefined, { kind: "report", runId }));
  expect(response.status).toBe(200);
  expect(api.reflection).toHaveBeenCalledWith(learnerId, runId);
  expect(api.askMikoLearningStationTurn).not.toHaveBeenCalled();
});

it("denies non-learners and unassigned learners before reading or generating a conversation", async () => {
  api.currentUser.mockResolvedValue({ role: "teacher", id: learnerId });
  expect((await GET(request("GET", "https://example.org/api/learning-station/ask-miko?contractVersion=learning-station-ask-miko-read.v1&stage=explore"))).status).toBe(403);
  api.currentUser.mockResolvedValue({ role: "learner", id: learnerId });
  api.hasStationAccess.mockResolvedValue(false);
  expect((await POST(request("POST", undefined, { contractVersion: "learning-station-ask-miko-request.v1", kind: "ask", stage: "explore", messageText: "Help", clientMessageId }))).status).toBe(403);
  expect(api.readLearningStationAskMikoConversation).not.toHaveBeenCalled();
  expect(api.askMikoLearningStationTurn).not.toHaveBeenCalled();
});

it("returns an honest provider failure with the saved conversation and no reply text", async () => {
  api.askMikoLearningStationTurn.mockResolvedValue({ ...conversation, retryMessageId: clientMessageId, errorCode: "provider_unavailable" });
  const response = await POST(request("POST", undefined, { contractVersion: "learning-station-ask-miko-request.v1", kind: "ask", stage: "guided", messageText: "Can you give another example?", clientMessageId }));
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ error: "provider_unavailable", conversation: { retryMessageId: clientMessageId, messages: [] } });
});
