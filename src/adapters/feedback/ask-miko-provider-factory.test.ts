import { afterEach, describe, expect, it, vi } from "vitest";

import type { AskMikoProviderRequest } from "@/application/ask-miko";
import { createAskMikoProvider } from "./ask-miko-provider-factory";

const request: AskMikoProviderRequest = {
  contractVersion: "ask-miko-provider-request.v1",
  contextKind: "homepage_teaser",
  courseProfileId: "toefl_itp_level_1",
  promptVersion: "ask-miko-homepage.2026-11-23.v4",
  messageText: "Explain the sentence clue.",
  conversationHistory: [],
};

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("createAskMikoProvider runtime defaults", () => {
  it("defaults Ask Miko to a 90-second request timeout independently of general feedback", async () => {
    vi.useFakeTimers();
    const fetchImplementation = vi.fn((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    vi.stubGlobal("fetch", fetchImplementation);
    const provider = createAskMikoProvider({ NODE_ENV: "test", FEEDBACK_PROVIDER: "openai", OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-5-nano", OPENAI_TIMEOUT_MS: "30000" });
    const pending = expect(provider.answer(request)).rejects.toMatchObject({ safeCode: "provider_timeout" });
    await vi.advanceTimersByTimeAsync(89_999);
    expect(fetchImplementation).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(fetchImplementation).toHaveBeenCalledOnce();
  });

  it("honors the Ask Miko timeout override and rejects values above its bound", async () => {
    vi.useFakeTimers();
    const fetchImplementation = vi.fn((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    vi.stubGlobal("fetch", fetchImplementation);
    const provider = createAskMikoProvider({ NODE_ENV: "test", FEEDBACK_PROVIDER: "openai", OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-5-nano", OPENAI_TIMEOUT_MS: "30000", ASK_MIKO_TIMEOUT_MS: "60000" });
    const pending = expect(provider.answer(request)).rejects.toMatchObject({ safeCode: "provider_timeout" });
    await vi.advanceTimersByTimeAsync(59_999);
    expect(fetchImplementation).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(() => createAskMikoProvider({ NODE_ENV: "test", FEEDBACK_PROVIDER: "openai", OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-5-nano", ASK_MIKO_TIMEOUT_MS: "300001" })).toThrow("Invalid Ask Miko provider limit");
  });

  it("sends medium reasoning without an app-defined output-token ceiling", async () => {
    const fetchImplementation = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.model).toBe("gpt-5-nano");
      expect(body.reasoning).toEqual({ effort: "medium" });
      expect(body).not.toHaveProperty("max_output_tokens");
      return new Response(JSON.stringify({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Look at how the ideas connect." }) }] }] }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchImplementation);

    const provider = createAskMikoProvider({ NODE_ENV: "test", FEEDBACK_PROVIDER: "openai", OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-5-nano" });
    await expect(provider.answer(request)).resolves.toMatchObject({ replyText: "Look at how the ideas connect." });
  });

  it("ignores the legacy output-token setting", async () => {
    const fetchImplementation = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body).not.toHaveProperty("max_output_tokens");
      return new Response(JSON.stringify({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Check the relationship between the clauses." }) }] }] }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchImplementation);

    const provider = createAskMikoProvider({ NODE_ENV: "test", FEEDBACK_PROVIDER: "openai", OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-5-nano", OPENAI_MAX_OUTPUT_TOKENS: "8000" });
    await expect(provider.answer(request)).resolves.toMatchObject({ contractVersion: "ask-miko-provider-reply.v1" });
  });
});
