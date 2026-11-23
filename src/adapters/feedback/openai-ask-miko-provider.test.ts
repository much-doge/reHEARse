import { describe, expect, it, vi } from "vitest";

import type { AskMikoProviderRequest } from "@/application/ask-miko";
import { OpenAIAskMikoProvider } from "./openai-ask-miko-provider";

const testCenterRequest: AskMikoProviderRequest = {
  contractVersion: "ask-miko-provider-request.v1",
  contextKind: "test_center_question_review",
  courseProfileId: "toefl_itp_level_1",
  promptVersion: "ask-miko-test-center.2026-11-23.v8",
  messageText: "Can you help me reason through this?",
  conversationHistory: [{ messageRole: "teacher", messageText: "Look at the word after were." }],
  questionContext: {
    section: "structure",
    questionNumber: 21,
    responseOutcome: "incorrect",
    questionText: "The students were please with the result.",
    underlinedTextByOption: { A: "The students", B: "were", C: "please", D: "with the result" },
    sourceContext: null,
    options: { A: "The students", B: "were", C: "please", D: "with the result" },
    selectedOptionLetter: "A",
    selectedOptionText: "The students",
    correctOptionLetter: "C",
    correctOptionText: "please",
  },
};

describe("OpenAIAskMikoProvider", () => {
  it("sends the exact learner context with underlines and no identity or client retry IDs", async () => {
    const fetchImplementation = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      const requestText = body.input[1].content as string;
      const request = JSON.parse(requestText);
      expect(body.store).toBe(false);
      expect(body.text.format.strict).toBe(true);
      expect(body.input[0].content).toContain("speaking directly to a learner who is reviewing one missed TOEFL ITP Level 1 question");
      expect(body.input[0].content).toContain("including any teacher guidance");
      expect(body.input[0].content).toContain("context_summary");
      expect(body.input[0].content).toContain("quote, compare, transform, and explain every option freely");
      expect(body.input[0].content).toContain("When the learner asks for the answer, state it clearly and directly");
      expect(body.input[0].content).toContain("substantial, pedagogical, narratively engaging explanation");
      expect(body.input[0].content).not.toContain("do not announce its letter");
      expect(body.input[0].content).toContain("there is no required opening, sequence, heading, quotation length, or response length");
      expect(body.input[0].content).toContain("Speak naturally in Bahasa Indonesia as the medium of instruction");
      expect(body).not.toHaveProperty("max_output_tokens");
      expect(body.text).not.toHaveProperty("verbosity");
      expect(request.questionContext.questionText).toBe("The students were please with the result.");
      expect(request.questionContext.underlinedTextByOption).toEqual({ A: "The students", B: "were", C: "please", D: "with the result" });
      expect(request.conversationHistory).toEqual([{ messageRole: "teacher", messageText: "Look at the word after were." }]);
      expect(request.questionContext.correctOptionLetter).toBe("C");
      expect(request.questionContext.correctOptionText).toBe("please");
      expect(requestText).not.toContain("clientMessageId");
      expect(requestText).not.toContain("learnerId");
      return new Response(JSON.stringify({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Periksa fungsi kata yang mengikuti were." }) }] }] }), { status: 200 });
    });
    const provider = new OpenAIAskMikoProvider({ apiKey: "test-key", model: "test-model", fetchImplementation });

    await expect(provider.answer(testCenterRequest)).resolves.toEqual({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Periksa fungsi kata yang mengikuti were." });
  });

  it("uses the Indonesian contextual tutor instructions and disables provider storage for the teaser", async () => {
    const request: AskMikoProviderRequest = {
      contractVersion: "ask-miko-provider-request.v1",
      contextKind: "homepage_teaser",
      courseProfileId: "toefl_itp_level_1",
      promptVersion: "ask-miko-homepage.2026-11-23.v4",
      messageText: "How do I find the main idea?",
      conversationHistory: [],
    };
    const fetchImplementation = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.store).toBe(false);
      expect(body.input[0].content).toContain("Use Bahasa Indonesia as the medium of instruction");
      expect(body.input[0].content).toContain("preserving original English questions, answer options, passages");
      expect(body.input[0].content).toContain("main focus on this homepage is TOEFL ITP Level 1");
      expect(body.input[0].content).toContain("You may also help with adjacent or ordinary questions when useful");
      expect(body.input[0].content).toContain("choose what helps rather than following a fixed order or template");
      expect(body.input[0].content).not.toContain("Give a short, friendly Bahasa Indonesia redirect");
      expect(JSON.stringify(body)).not.toContain("teaserSessionHash");
      return new Response(JSON.stringify({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Look for the sentence that summarizes the paragraph." }) }] }] }), { status: 200 });
    });

    await expect(new OpenAIAskMikoProvider({ apiKey: "test-key", model: "test-model", fetchImplementation }).answer(request)).resolves.toMatchObject({ replyText: "Look for the sentence that summarizes the paragraph." });
  });

  it("compacts only the provider payload while preserving recent turns and the complete question context", async () => {
    const olderTurns = Array.from({ length: 42 }, (_, index) => ({
      messageRole: index % 2 === 0 ? "learner" as const : "ask_miko" as const,
      messageText: `${index}: ${"This is an earlier teaching turn that should remain available through continuity context. ".repeat(35)}`,
    }));
    const request: AskMikoProviderRequest = { ...testCenterRequest, messageText: "boleh", conversationHistory: [...olderTurns, { messageRole: "teacher", messageText: "Keep noticing the word after were." }] };
    const fetchImplementation = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      const requestText = body.input[1].content as string;
      const bounded = JSON.parse(requestText) as Extract<AskMikoProviderRequest, { contextKind: "test_center_question_review" }>;
      expect(Buffer.byteLength(requestText, "utf8")).toBeLessThanOrEqual(80_000);
      expect(bounded.messageText).toBe("boleh");
      expect(bounded.questionContext).toEqual(testCenterRequest.questionContext);
      expect(bounded.conversationHistory[0]?.messageRole).toBe("context_summary");
      expect(bounded.conversationHistory[0]?.messageText).toContain("learner:");
      expect(bounded.conversationHistory.at(-1)).toEqual({ messageRole: "teacher", messageText: "Keep noticing the word after were." });
      expect(requestText).not.toContain("clientMessageId");
      return new Response(JSON.stringify({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Perhatikan petunjuk yang sudah kita bahas." }) }] }] }), { status: 200 });
    });
    await expect(new OpenAIAskMikoProvider({ apiKey: "test-key", model: "test-model", fetchImplementation }).answer(request)).resolves.toMatchObject({ replyText: "Perhatikan petunjuk yang sudah kita bahas." });
    expect(request.conversationHistory).toHaveLength(43);
    expect(request.conversationHistory.at(-1)).toEqual({ messageRole: "teacher", messageText: "Keep noticing the word after were." });
  });

  it("rejects malformed provider envelopes instead of exposing unvalidated output", async () => {
    const provider = new OpenAIAskMikoProvider({ apiKey: "test-key", model: "test-model", fetchImplementation: vi.fn(async () => new Response(JSON.stringify({ status: "incomplete", output: [] }), { status: 200 })) });
    await expect(provider.answer(testCenterRequest)).rejects.toMatchObject({ safeCode: "provider_incomplete_response" });
  });

  it("fails honestly when the question context itself cannot fit", async () => {
    const request: AskMikoProviderRequest = {
      ...testCenterRequest,
      conversationHistory: [],
      questionContext: { ...testCenterRequest.questionContext, questionText: "x".repeat(90_000) },
    };
    const fetchImplementation = vi.fn();
    await expect(new OpenAIAskMikoProvider({ apiKey: "test-key", model: "test-model", fetchImplementation }).answer(request)).rejects.toMatchObject({ safeCode: "review_input_too_large" });
    expect(fetchImplementation).not.toHaveBeenCalled();
  });
});
