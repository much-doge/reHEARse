import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  admit: vi.fn().mockResolvedValue(true),
  cookie: "a".repeat(43),
  setCookie: vi.fn(),
  read: vi.fn(),
  turn: vi.fn(),
}));

vi.mock("@/adapters/identity/public-limit", () => ({ admitPublicRequest: mocks.admit }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (mocks.cookie ? { value: mocks.cookie } : undefined),
    set: (_name: string, value: string, _options: unknown) => { mocks.cookie = value; mocks.setCookie(value, _options); },
  }),
}));

vi.mock("@/adapters/feedback/ask-miko-teaser-store", () => ({
  readAskMikoTeaser: mocks.read,
  askMikoTeaserTurn: mocks.turn,
}));

import { GET, POST } from "./route";

const emptyView = {
  contractVersion: "ask-miko-teaser-view.v2",
  conversationId: null,
  messages: [],
  exchangeCount: 0,
  teaserExchangeLimit: 10,
  retentionExpiresAt: null,
  sessionExpiresAt: null,
};

describe("public Ask Miko teaser session expiry", () => {
  beforeEach(() => {
    mocks.cookie = "a".repeat(43);
    mocks.setCookie.mockClear();
    mocks.read.mockReset();
    mocks.turn.mockReset();
  });

  it("establishes the anonymous cookie before a first POST can disconnect", async () => {
    mocks.cookie = "";
    mocks.read.mockResolvedValueOnce(emptyView);
    await GET();
    expect(mocks.setCookie).toHaveBeenCalledOnce();
    expect(mocks.turn).not.toHaveBeenCalled();
  });
  it("rotates an expired cookie to a fresh empty chat on read", async () => {
    mocks.read.mockResolvedValueOnce({ ...emptyView, sessionExpired: true }).mockResolvedValueOnce(emptyView);

    const response = await GET();

    expect(response.status).toBe(200);
    expect((await response.json()).teaser).toEqual(emptyView);
    expect(mocks.read).toHaveBeenCalledTimes(2);
    expect(mocks.setCookie).toHaveBeenCalledOnce();
    expect(mocks.cookie).not.toBe("a".repeat(43));
  });

  it("expires a pending retry with its old chat and returns the fresh chat", async () => {
    mocks.read.mockResolvedValueOnce({ ...emptyView, sessionExpired: true }).mockResolvedValueOnce(emptyView);
    const request = new Request("https://rehearse.example/api/ask-miko/teaser", {
      method: "POST",
      headers: { origin: "https://rehearse.example", host: "rehearse.example", "content-type": "application/json" },
      body: JSON.stringify({ contractVersion: "ask-miko-teaser-request.v1", messageText: "Please explain this item again", retryMessageId: "00000000-0000-4000-8000-000000000000" }),
    });

    const response = await POST(request);

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ teaser: emptyView, error: "session_expired" });
    expect(mocks.turn).not.toHaveBeenCalled();
    expect(mocks.setCookie).toHaveBeenCalledOnce();
  });
});

it("rejects a fresh cookie-free request before any provider work", async () => {
  mocks.cookie = "";
  mocks.turn.mockClear();
  mocks.admit.mockResolvedValueOnce(false);
  const response = await POST(new Request("https://rehearse.example/api/ask-miko/teaser", {
    method: "POST",
    headers: { origin: "https://rehearse.example", host: "rehearse.example" },
    body: JSON.stringify({ contractVersion: "ask-miko-teaser-request.v1", messageText: "Help" }),
  }));
  expect(response.status).toBe(429);
  expect(response.headers.get("retry-after")).toBe("300");
  expect(mocks.turn).not.toHaveBeenCalled();
});
