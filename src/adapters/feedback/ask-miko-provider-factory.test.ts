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

afterEach(() => vi.unstubAllGlobals());

describe("createAskMikoProvider runtime defaults", () => {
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
