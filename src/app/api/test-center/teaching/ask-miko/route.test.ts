import { beforeEach, describe, expect, it, vi } from "vitest";

const { appendTeacherAskMikoMessage, listTeacherAskMikoTopics, readTeacherAskMikoConversation, currentUser, isSameOriginRequest } = vi.hoisted(() => ({
  appendTeacherAskMikoMessage: vi.fn(),
  listTeacherAskMikoTopics: vi.fn(),
  readTeacherAskMikoConversation: vi.fn(),
  currentUser: vi.fn(),
  isSameOriginRequest: vi.fn(() => true),
}));

vi.mock("@protefl/adapters/postgres-diagnostic", () => ({ appendTeacherAskMikoMessage, listTeacherAskMikoTopics, readTeacherAskMikoConversation }));
vi.mock("@/lib/session", () => ({ currentUser }));
vi.mock("@/lib/same-origin", () => ({ isSameOriginRequest }));

import { GET, POST } from "./route";

const resourceId = "11111111-1111-4111-8111-111111111111";
const candidateActorId = "22222222-2222-4222-8222-222222222222";
const attemptId = "33333333-3333-4333-8333-333333333333";
const clientMessageId = "44444444-4444-4444-8444-444444444444";
const conversation = { conversationId: "55555555-5555-4555-8555-555555555555", packageVersion: 1, messages: [] };

describe("assigned-teacher Ask Miko API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isSameOriginRequest.mockReturnValue(true);
    currentUser.mockResolvedValue({ id: "teacher-id", role: "teacher" });
    readTeacherAskMikoConversation.mockResolvedValue(conversation);
    appendTeacherAskMikoMessage.mockResolvedValue(conversation);
  });

  const query = `resourceId=${resourceId}&candidateActorId=${candidateActorId}&attemptId=${attemptId}&section=structure&questionNumber=21`;

  it("denies learners and unassigned contexts at the route boundary", async () => {
    currentUser.mockResolvedValueOnce(null);
    expect((await GET(new Request(`http://localhost/api/test-center/teaching/ask-miko?${query}`))).status).toBe(401);
    currentUser.mockResolvedValueOnce({ id: "learner-id", role: "learner" });
    expect((await GET(new Request(`http://localhost/api/test-center/teaching/ask-miko?${query}`))).status).toBe(404);
    expect(readTeacherAskMikoConversation).not.toHaveBeenCalled();
  });

  it("uses the authenticated assigned teacher identity for reads", async () => {
    const response = await GET(new Request(`http://localhost/api/test-center/teaching/ask-miko?${query}`));
    expect(response.status).toBe(200);
    expect(readTeacherAskMikoConversation).toHaveBeenCalledWith("teacher-id", "teacher", resourceId, candidateActorId, attemptId, "structure", 21);
  });

  it("rejects foreign-origin and missing-id writes", async () => {
    isSameOriginRequest.mockReturnValueOnce(false);
    expect((await POST(new Request("http://localhost/api/test-center/teaching/ask-miko", { method: "POST", body: "{}" }))).status).toBe(403);
    const invalid = await POST(new Request("http://localhost/api/test-center/teaching/ask-miko", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resourceId, candidateActorId, attemptId, section: "structure", questionNumber: 21, messageText: "Check the word form." }) }));
    expect(invalid.status).toBe(400);
    expect(appendTeacherAskMikoMessage).not.toHaveBeenCalled();
  });

  it("stores teacher replies through the authorized append operation with the retry id", async () => {
    const response = await POST(new Request("http://localhost/api/test-center/teaching/ask-miko", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resourceId, candidateActorId, attemptId, section: "structure", questionNumber: 21, messageText: "Check the word form.", clientMessageId }),
    }));
    expect(response.status).toBe(200);
    expect(appendTeacherAskMikoMessage).toHaveBeenCalledWith("teacher-id", "teacher", resourceId, candidateActorId, attemptId, "structure", 21, "Check the word form.", clientMessageId);
  });
});


describe("Ask Miko topic discovery", () => {
  it("keeps the list scoped to the signed-in issuer and validates paging", async () => {
    currentUser.mockResolvedValue({ id: "issuer", role: "admin" });
    listTeacherAskMikoTopics.mockResolvedValue({ topics: [], hasNext: false });
    const valid = await GET(new Request("https://example.test/api/test-center/teaching/ask-miko?view=topics&order=oldest&page=2"));
    expect(valid.status).toBe(200);
    expect(valid.headers.get("cache-control")).toContain("no-store");
    expect(listTeacherAskMikoTopics).toHaveBeenCalledWith("issuer", "oldest", 2, undefined);
    const attempt = "66666666-6666-4666-8666-666666666666";
    const scoped = await GET(new Request("https://example.test/api/test-center/teaching/ask-miko?view=topics&attemptId=" + attempt));
    expect(scoped.status).toBe(200);
    expect(listTeacherAskMikoTopics).toHaveBeenCalledWith("issuer", "latest", 1, attempt);
    const invalid = await GET(new Request("https://example.test/api/test-center/teaching/ask-miko?view=topics&page=0"));
    expect(invalid.status).toBe(400);
  });

  it("keeps the topic list private from signed-out users and learners", async () => {
    const request = new Request("https://example.test/api/test-center/teaching/ask-miko?view=topics");
    currentUser.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "learner", role: "learner" });
    expect((await GET(request)).status).toBe(401);
    expect((await GET(request)).status).toBe(404);
  });
});
