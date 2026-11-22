import { describe, expect, it, vi } from "vitest";

import type { AskMikoProviderRequest } from "@/application/ask-miko";
import { OpenAIAskMikoProvider } from "./openai-ask-miko-provider";

const testCenterRequest: AskMikoProviderRequest = {
  contractVersion: "ask-miko-provider-request.v1",
  contextKind: "test_center_question_review",
  courseProfileId: "toefl_itp_level_1",
  promptVersion: "ask-miko-test-center.2026-11-22.v4",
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
      expect(body.input[0].content).toContain("speaking directly to one TOEFL ITP Level 1 learner");
      expect(body.input[0].content).toContain("Never give advice to a teacher");
      expect(body.input[0].content).toContain("consider them when helping the learner");
      expect(body.input[0].content).toContain("Never repeat the exact correct option text anywhere in the reply");
      expect(body.input[0].content).toContain("begin with a concise frame explaining what the relevant language concept does");
      expect(body.input[0].content).toContain("natural, connected Bahasa Indonesia with clear transitions");
      expect(body.input[0].content).toContain("quote only the shortest sufficient original-English excerpt");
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
      promptVersion: "ask-miko-homepage.2026-11-22.v3",
      messageText: "How do I find the main idea?",
      conversationHistory: [],
    };
    const fetchImplementation = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.store).toBe(false);
      expect(body.input[0].content).toContain("Use Bahasa Indonesia as the medium of instruction");
      expect(body.input[0].content).toContain("Preserve original English question text");
      expect(body.input[0].content).toContain("do not answer it or turn it into an unsolicited translation lesson");
      expect(body.input[0].content).toContain("begin with one concise big-picture frame");
      expect(body.input[0].content).toContain("narrating the reasoning in natural, connected Bahasa Indonesia");
      expect(body.input[0].content).toContain("For a pasted multiple-choice question, first guide the visitor through the concept, source clue, and reasoning, then give the answer at the end");
      expect(body.input[0].content).toContain("quote only the shortest sufficient original-English excerpt");
      expect(body.input[0].content).toContain("Make clear where to look and how that clue supports the answer");
      expect(JSON.stringify(body)).not.toContain("teaserSessionHash");
      return new Response(JSON.stringify({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Look for the sentence that summarizes the paragraph." }) }] }] }), { status: 200 });
    });

    await expect(new OpenAIAskMikoProvider({ apiKey: "test-key", model: "test-model", fetchImplementation }).answer(request)).resolves.toMatchObject({ replyText: "Look for the sentence that summarizes the paragraph." });
  });

  it("rejects malformed provider envelopes instead of exposing unvalidated output", async () => {
    const provider = new OpenAIAskMikoProvider({ apiKey: "test-key", model: "test-model", fetchImplementation: vi.fn(async () => new Response(JSON.stringify({ status: "incomplete", output: [] }), { status: 200 })) });
    await expect(provider.answer(testCenterRequest)).rejects.toMatchObject({ safeCode: "provider_incomplete_response" });
  });
});
