import { afterEach, describe, expect, it, vi } from "vitest";

import type { AskMikoProviderRequest } from "@/application/ask-miko";
import { createAskMikoProvider } from "./ask-miko-provider-factory";

const request: AskMikoProviderRequest = {
  contractVersion: "ask-miko-provider-request.v1",
  contextKind: "homepage_teaser",
  courseProfileId: "toefl_itp_level_1",
  promptVersion: "ask-miko-homepage.2026-11-22.v2",
  messageText: "Explain the sentence clue.",
  conversationHistory: [],
};

afterEach(() => vi.unstubAllGlobals());

describe("createAskMikoProvider runtime defaults", () => {
  it("sends medium reasoning and the 4,000-token cap while retaining the app hard limit", async () => {
    const fetchImplementation = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.model).toBe("gpt-5-nano");
      expect(body.reasoning).toEqual({ effort: "medium" });
      expect(body.max_output_tokens).toBe(4_000);
      return new Response(JSON.stringify({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Look at how the ideas connect." }) }] }] }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchImplementation);

    const provider = createAskMikoProvider({ NODE_ENV: "test", FEEDBACK_PROVIDER: "openai", OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-5-nano" });
    await expect(provider.answer(request)).resolves.toMatchObject({ replyText: "Look at how the ideas connect." });
  });

  it("clamps a larger configured output budget to 4,000 tokens", async () => {
    const fetchImplementation = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.max_output_tokens).toBe(4_000);
      return new Response(JSON.stringify({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Check the relationship between the clauses." }) }] }] }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchImplementation);

    const provider = createAskMikoProvider({ NODE_ENV: "test", FEEDBACK_PROVIDER: "openai", OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-5-nano", OPENAI_MAX_OUTPUT_TOKENS: "8000" });
    await expect(provider.answer(request)).resolves.toMatchObject({ contractVersion: "ask-miko-provider-reply.v1" });
  });
});
