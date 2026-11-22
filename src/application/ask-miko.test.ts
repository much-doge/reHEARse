import { describe, expect, it } from "vitest";

import { AskMikoProviderError, replyGivesKey, validateAskMikoReply, type AskMikoQuestionContext } from "./ask-miko";

const questionContext: AskMikoQuestionContext = {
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
};

describe("Ask Miko learner reply boundary", () => {
  it.each([
    "Jawaban yang benar adalah C.",
    "The correct option is C.",
    "Choose option C.",
    "They were please about it.",
  ])("rejects a reply that reveals the key or exact keyed text: %s", (replyText) => {
    expect(replyGivesKey(replyText, questionContext)).toBe(true);
  });

  it("allows a concept hint that guides the learner without naming the key", () => {
    expect(replyGivesKey("Periksa bentuk kata setelah were; di sini dibutuhkan kata sifat.", questionContext)).toBe(false);
  });

  it("normalizes a valid reply while preserving its visible wording", () => {
    expect(validateAskMikoReply({ contractVersion: "ask-miko-provider-reply.v1", replyText: "  Perhatikan fungsi kata setelah were.  " })).toEqual({
      contractVersion: "ask-miko-provider-reply.v1",
      replyText: "Perhatikan fungsi kata setelah were.",
    });
  });

  it("fails closed on malformed or oversized provider output", () => {
    expect(() => validateAskMikoReply({ contractVersion: "other.v1", replyText: "hint" })).toThrowError(AskMikoProviderError);
    expect(() => validateAskMikoReply({ contractVersion: "ask-miko-provider-reply.v1", replyText: "   " })).toThrowError(AskMikoProviderError);
    expect(() => validateAskMikoReply({ contractVersion: "ask-miko-provider-reply.v1", replyText: "x".repeat(6001) })).toThrowError(AskMikoProviderError);
  });
});
