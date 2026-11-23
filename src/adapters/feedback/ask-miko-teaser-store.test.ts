import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const state: { sessionHash: string | null; createdAt: Date | null; retentionExpiresAt: Date | null; exchangeCount: number; conversationId: string | null; messages: Array<{ id: string; message_role: string; message_text: string; created_at: Date }> } = {
    sessionHash: null,
    createdAt: null,
    retentionExpiresAt: null,
    exchangeCount: 0,
    conversationId: null,
    messages: [],
  };
  const query = vi.fn(async (rawSql: string, params: unknown[] = []) => {
    const sql = rawSql.replace(/\s+/g, " ").trim();
    if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) return { rows: [] };
    if (sql.startsWith("DELETE FROM ask_miko_teaser_session")) return { rows: [] };
    if (sql.startsWith("INSERT INTO ask_miko_teaser_session")) {
      if (!state.sessionHash) {
        state.sessionHash = String(params[0]);
        state.createdAt = new Date();
        state.retentionExpiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
      }
      return { rows: [] };
    }
    if (sql.startsWith("SELECT exchange_count,created_at,retention_expires_at")) {
      return state.sessionHash === String(params[0]) ? { rows: [{ exchange_count: state.exchangeCount, created_at: state.createdAt, retention_expires_at: state.retentionExpiresAt }] } : { rows: [] };
    }
    if (sql.startsWith("SELECT $1::timestamptz+interval")) return { rows: [{ expired: false }] };
    if (sql.startsWith("INSERT INTO ask_miko_teaser_conversation")) {
      state.conversationId ??= "conversation-1";
      return { rows: [] };
    }
    if (sql.startsWith("SELECT id FROM ask_miko_teaser_conversation WHERE session_hash")) return { rows: [{ id: state.conversationId }] };
    if (sql.startsWith("SELECT id FROM ask_miko_teaser_conversation WHERE id")) return { rows: [{ id: state.conversationId }] };
    if (sql.startsWith("SELECT id,message_role,message_text FROM ask_miko_teaser_message")) return { rows: state.messages };
    if (sql.startsWith("SELECT id,message_role FROM ask_miko_teaser_message")) return { rows: state.messages.length ? [state.messages.at(-1)] : [] };
    if (sql.startsWith("SELECT coalesce(max(sequence_number)")) return { rows: [{ sequence: state.messages.length + 1 }] };
    if (sql.startsWith("INSERT INTO ask_miko_teaser_message")) {
      const messageRole = sql.includes("'ask_miko'") ? "ask_miko" : "visitor";
      const inserted = { id: `${messageRole}-${state.messages.length + 1}`, message_role: messageRole, message_text: String(params[2]), created_at: new Date() };
      state.messages.push(inserted);
      return { rows: messageRole === "visitor" ? [{ id: inserted.id }] : [] };
    }
    if (sql.startsWith("SELECT (created_at+interval '72 hours'>now()) AS active")) return { rows: [{ active: true }] };
    if (sql.startsWith("UPDATE ask_miko_teaser_session SET exchange_count")) {
      if (state.exchangeCount < Number(params[1])) state.exchangeCount += 1;
      return { rows: [] };
    }
    if (sql.startsWith("SELECT s.exchange_count,s.created_at,s.retention_expires_at,c.id")) {
      return state.sessionHash === String(params[0]) ? { rows: [{ exchange_count: state.exchangeCount, created_at: state.createdAt, retention_expires_at: state.retentionExpiresAt, id: state.conversationId, session_expires_at: new Date(state.createdAt!.getTime() + 72 * 60 * 60 * 1000), session_expired: false }] } : { rows: [] };
    }
    if (sql.startsWith("SELECT id,message_role,message_text,created_at FROM ask_miko_teaser_message")) return { rows: state.messages };
    throw new Error(`Unhandled teaser test query: ${sql}`);
  });
  const pool = { query, connect: async () => ({ query, release: vi.fn() }) };
  return { state, query, pool };
});

vi.mock("@/adapters/db/client", () => ({ getPool: () => fake.pool }));

import { askMikoTeaserTurn, teaserExchangeLimit } from "./ask-miko-teaser-store";

describe("public Ask Miko exchange policy", () => {
  beforeEach(() => {
    fake.state.sessionHash = null;
    fake.state.createdAt = null;
    fake.state.retentionExpiresAt = null;
    fake.state.exchangeCount = 0;
    fake.state.conversationId = null;
    fake.state.messages = [];
    fake.query.mockClear();
  });

  it("allows ten successful exchanges and rejects an eleventh prompt", async () => {
    const provider = { answer: vi.fn(async () => ({ contractVersion: "ask-miko-provider-reply.v1" as const, replyText: "A useful explanation." })) };
    expect(teaserExchangeLimit).toBe(10);
    for (let turn = 1; turn <= 10; turn += 1) {
      const view = await askMikoTeaserTurn("a".repeat(64), `Question ${turn}`, provider, "test-model");
      expect(view.exchangeCount).toBe(turn);
    }
    await expect(askMikoTeaserTurn("a".repeat(64), "Question 11", provider, "test-model")).rejects.toThrow("teaser_limit_reached");
    expect(fake.state.messages).toHaveLength(20);
  });

  it("keeps failed replies retryable without counting or duplicating the visitor turn", async () => {
    const provider = { answer: vi.fn().mockRejectedValueOnce(new Error("temporary provider failure")).mockResolvedValueOnce({ contractVersion: "ask-miko-provider-reply.v1" as const, replyText: "A useful explanation." }) };
    const failed = await askMikoTeaserTurn("b".repeat(64), "Please explain this.", provider, "test-model");
    expect(failed.exchangeCount).toBe(0);
    expect(failed.retryMessageId).toBe("visitor-1");

    const retried = await askMikoTeaserTurn("b".repeat(64), "Please explain this.", provider, "test-model", failed.retryMessageId);

    expect(retried.exchangeCount).toBe(1);
    expect(fake.state.messages.map((message) => message.message_role)).toEqual(["visitor", "ask_miko"]);
    expect(provider.answer).toHaveBeenCalledTimes(2);
  });
});
