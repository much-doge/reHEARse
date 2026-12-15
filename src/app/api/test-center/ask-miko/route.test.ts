import { beforeEach, describe, expect, it, vi } from "vitest";

const { askMikoLearnerTurn, readAskMikoConversation, createAskMikoProvider, currentUser, isSameOriginRequest } = vi.hoisted(() => ({
  askMikoLearnerTurn: vi.fn(),
  readAskMikoConversation: vi.fn(),
  createAskMikoProvider: vi.fn(() => ({ answer: vi.fn() })),
  currentUser: vi.fn(),
  isSameOriginRequest: vi.fn(() => true),
}));

vi.mock("@protefl/adapters/postgres-diagnostic", () => ({ askMikoLearnerTurn, readAskMikoConversation }));
vi.mock("@/adapters/feedback/ask-miko-provider-factory", () => ({ createAskMikoProvider }));
vi.mock("@/lib/session", () => ({ currentUser }));
vi.mock("@/lib/same-origin", () => ({ isSameOriginRequest }));

import { GET, POST } from "./route";

const attemptId = "11111111-1111-4111-8111-111111111111";
const clientMessageId = "22222222-2222-4222-8222-222222222222";
const conversation = { conversationId: "33333333-3333-4333-8333-333333333333", packageVersion: 1, messages: [] };

describe("learner Ask Miko API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isSameOriginRequest.mockReturnValue(true);
    currentUser.mockResolvedValue({ id: "learner-id", role: "learner" });
    readAskMikoConversation.mockResolvedValue(conversation);
    askMikoLearnerTurn.mockResolvedValue(conversation);
  });

  it("requires a signed-in learner to read their question conversation", async () => {
    currentUser.mockResolvedValueOnce(null);
    const unauthenticated = await GET(new Request(`http://localhost/api/test-center/ask-miko?attemptId=${attemptId}&section=reading&questionNumber=1`));
    expect(unauthenticated.status).toBe(401);

    currentUser.mockResolvedValueOnce({ id: "teacher-id", role: "teacher" });
    const wrongRole = await GET(new Request(`http://localhost/api/test-center/ask-miko?attemptId=${attemptId}&section=reading&questionNumber=1`));
    expect(wrongRole.status).toBe(403);
    expect(readAskMikoConversation).not.toHaveBeenCalled();
  });

  it("reads by authenticated learner ownership and returns no-store headers", async () => {
    const response = await GET(new Request(`http://localhost/api/test-center/ask-miko?attemptId=${attemptId}&section=reading&questionNumber=1`));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(readAskMikoConversation).toHaveBeenCalledWith("learner-id", attemptId, "reading", 1);
    await expect(response.json()).resolves.toEqual({ conversation });
  });

  it("requires same-origin and a client message id before creating a learner turn", async () => {
    isSameOriginRequest.mockReturnValueOnce(false);
    const rejectedOrigin = await POST(new Request("http://localhost/api/test-center/ask-miko", { method: "POST", body: "{}" }));
    expect(rejectedOrigin.status).toBe(403);

    const invalidPayload = await POST(new Request("http://localhost/api/test-center/ask-miko", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attemptId, section: "reading", questionNumber: 1, messageText: "Help me reason this out." }) }));
    expect(invalidPayload.status).toBe(400);
    expect(askMikoLearnerTurn).not.toHaveBeenCalled();
  });

  it("opts into durable generation for the browser", async () => {
    await POST(new Request("http://localhost/api/test-center/ask-miko", {
      method: "POST", headers: { Prefer: "respond-async" },
      body: JSON.stringify({ attemptId, section: "reading", questionNumber: 1, messageText: "Help", clientMessageId }),
    }));
    expect(askMikoLearnerTurn.mock.calls.at(-1)?.[9]).toBe(true);
  });
  it("passes the stable retry id and server-owned attempt context to the tutor operation", async () => {
    const response = await POST(new Request("http://localhost/api/test-center/ask-miko", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attemptId, section: "reading", questionNumber: 1, messageText: "Help me reason this out.", clientMessageId }),
    }));
    expect(response.status).toBe(200);
    expect(askMikoLearnerTurn).toHaveBeenCalledWith("learner-id", attemptId, "reading", 1, "Help me reason this out.", createAskMikoProvider, "", undefined, clientMessageId, false);
    await expect(response.json()).resolves.toEqual({ conversation });
  });
});
