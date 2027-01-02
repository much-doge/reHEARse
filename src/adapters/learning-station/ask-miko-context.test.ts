import { describe, expect, it } from "vitest";
import type { LearningQuestionView } from "@/domain/learning-station/contracts";
import { buildLearningStationAskMikoContext, containsUnreleasedAnswer, isExplicitAnswerRequest } from "./ask-miko-context";

const question: LearningQuestionView = {
  id: "private-instance-id",
  ordinal: 1,
  batch: 0,
  cue: null,
  kind: "authored",
  contentVersion: "sentence-foundations.01.01.v3",
  generatorVersion: null,
  supportLevel: "guided",
  prompt: "Which words form the complete subject?",
  sentence: "The small black dog runs to the gate.",
  tokens: ["The", "small", "black", "dog", "runs", "to", "the", "gate."].map((text, index) => ({ id: `word-${index + 1}`, text })),
  events: [],
  currentSelection: [],
  currentOutcome: null,
  clue: null,
  revealed: false,
  solution: null,
  answeredCorrectly: false,
  closed: false,
  signal: null,
};
const privateAnswer = { text: "The small black dog", basis: "The whole noun group names who runs." };

describe("Learning Station Ask Miko context", () => {
  it("selects only the authored material for the current non-practice stage", () => {
    const explore = buildLearningStationAskMikoContext({ stage: "explore", messageText: "Why?" });
    const guided = buildLearningStationAskMikoContext({ stage: "guided", messageText: "Why?" });
    expect(explore.materials.map((material) => material.title)).toEqual(["One thing to notice", "A quiet example", "A sentence to open", "What you need"]);
    expect(guided.materials.map((material) => material.title)).toEqual(["One thing to notice", "A sentence to open", "Try the question"]);
    expect(explore.lessonRevision).toBe("sentence-foundations.01.01.v3");
    expect(JSON.stringify({ explore, guided })).not.toContain("learnerId");
    expect(JSON.stringify({ explore, guided })).not.toContain("runId");
  });

  it("does not include draft selections, hidden answers, or answer-release material before a saved result", () => {
    const context = buildLearningStationAskMikoContext({
      stage: "practice", messageText: "What is the answer?", question, privateAnswer,
    });
    expect(context.practice?.savedResponse).toEqual({ state: "not_submitted", selectedWords: [], feedback: null });
    expect(context.practice).not.toHaveProperty("sentence");
    expect(context.practice).not.toHaveProperty("answerRelease");
    expect(JSON.stringify(context)).not.toContain(privateAnswer.basis);
  });

  it("uses only the saved outcome before Reveal and omits dynamic practice material", () => {
    const saved: LearningQuestionView = {
      ...question,
      events: [{ type: "answer", selectedTokenIds: ["word-1", "word-2"], correct: false, createdAt: "2027-01-02T00:00:00.000Z" }],
      currentSelection: ["word-1", "word-2"],
      currentOutcome: "incorrect",
      clue: "Keep the whole noun group together.",
    };
    const context = buildLearningStationAskMikoContext({
      stage: "practice",
      messageText: "The small black dog runs to the gate. Tell me the answer.",
      history: [{ messageRole: "ask_miko", messageText: "The small black dog is the answer." }],
      question: saved,
      privateAnswer,
    });
    expect(context.practice?.savedResponse).toEqual({ state: "incorrect", selectedWords: [], feedback: null });
    expect(context.practice?.prompt).not.toBe(saved.prompt);
    expect(context.materials.map((material) => material.title)).toEqual(["One thing to notice", "Take the idea elsewhere"]);
    expect(context.practice).not.toHaveProperty("sentence");
    expect(context.practice).not.toHaveProperty("answerRelease");
    expect(JSON.stringify(context)).not.toContain("Which words form the complete subject?");
    expect(JSON.stringify(context)).not.toContain("The small black dog runs to the gate.");
    expect(JSON.stringify(context)).not.toContain("Keep the whole noun group together.");
    expect(JSON.stringify(context)).not.toContain("little orange cat");
    expect(JSON.stringify(context)).not.toContain(privateAnswer.text);
  });

  it("keeps an explicit clue request at clue level even after a saved response", () => {
    const saved: LearningQuestionView = {
      ...question,
      events: [{ type: "answer", selectedTokenIds: ["word-1"], correct: false, createdAt: "2027-01-02T00:00:00.000Z" }],
      currentSelection: ["word-1"], currentOutcome: "incorrect", clue: "Keep the whole noun group together.",
    };
    const context = buildLearningStationAskMikoContext({ stage: "practice", messageText: "Can I get a clue, not the answer?", question: saved, privateAnswer });
    expect(context.practice).not.toHaveProperty("sentence");
    expect(context.practice?.answerRelease).toBeUndefined();
    expect(isExplicitAnswerRequest("Can I get a clue, not the answer?", [])).toBe(false);
  });

  it("does not release an answer from an unsaved clue event, but permits it after explicit reveal", () => {
    const clueOnly: LearningQuestionView = {
      ...question,
      events: [{ type: "clue", selectedTokenIds: ["word-1"], correct: null, createdAt: "2027-01-02T00:00:00.000Z" }],
      currentSelection: ["word-1"], clue: "Look for who or what the sentence is about.",
    };
    const clueContext = buildLearningStationAskMikoContext({ stage: "practice", messageText: "Tell me the answer.", question: clueOnly, privateAnswer });
    expect(clueContext.practice?.savedResponse.state).toBe("not_submitted");
    expect(clueContext.practice).not.toHaveProperty("sentence");
    expect(clueContext.practice).not.toHaveProperty("answerRelease");
    const revealed: LearningQuestionView = { ...question, events: [{ type: "reveal", selectedTokenIds: [], correct: null, createdAt: "2027-01-02T00:00:00.000Z" }], revealed: true, solution: privateAnswer as LearningQuestionView["solution"] };
    expect(buildLearningStationAskMikoContext({ stage: "practice", messageText: "Tell me the answer.", question: revealed, privateAnswer }).practice?.answerRelease).toEqual(privateAnswer);
    const revealedClue = buildLearningStationAskMikoContext({ stage: "practice", messageText: "Please give me a clue, not the answer.", question: revealed, privateAnswer });
    expect(revealedClue.practice).not.toHaveProperty("sentence");
    expect(revealedClue.practice).not.toHaveProperty("answerRelease");
    const declinedAnswer = buildLearningStationAskMikoContext({ stage: "practice", messageText: "Don't tell me the answer; explain how I can find it.", question: revealed, privateAnswer });
    expect(declinedAnswer.practice).not.toHaveProperty("sentence");
    expect(declinedAnswer.practice).not.toHaveProperty("answerRelease");
    const declinedAnswerWithCurlyApostrophe = buildLearningStationAskMikoContext({ stage: "practice", messageText: "Don’t tell me the answer; explain how I can find it.", question: revealed, privateAnswer });
    expect(declinedAnswerWithCurlyApostrophe.practice).not.toHaveProperty("sentence");
    expect(declinedAnswerWithCurlyApostrophe.practice).not.toHaveProperty("answerRelease");
  });

  it("keeps answers hidden after a correct or uncertain submission until explicit reveal", () => {
    for (const outcome of ["correct", "uncertain"] as const) {
      const saved: LearningQuestionView = {
        ...question,
        events: [{ type: outcome === "correct" ? "answer" : "uncertainty", selectedTokenIds: ["word-1"], correct: outcome === "correct" ? true : null, createdAt: "2027-01-02T00:00:00.000Z" }],
        currentSelection: ["word-1"], currentOutcome: outcome, clue: "Look for who or what the sentence is about.",
      };
      const context = buildLearningStationAskMikoContext({ stage: "practice", messageText: "Please show me the answer.", question: saved, privateAnswer });
      expect(context.practice?.savedResponse.state).toBe(outcome);
      expect(context.practice).not.toHaveProperty("sentence");
      expect(context.practice).not.toHaveProperty("answerRelease");
    }
  });

  it("recognizes plain-language answer requests and safe continuations of an answer offer", () => {
    expect(isExplicitAnswerRequest("Can I have the answer, please?", [])).toBe(true);
    expect(isExplicitAnswerRequest("I need the solution now.", [])).toBe(true);
    expect(isExplicitAnswerRequest("Show me the complete subject.", [])).toBe(true);
    expect(isExplicitAnswerRequest("Which words form the complete subject?", [])).toBe(true);
    expect(isExplicitAnswerRequest("What should I select?", [])).toBe(true);
    expect(isExplicitAnswerRequest("Please show me which words belong together.", [])).toBe(true);
    expect(isExplicitAnswerRequest("Don't tell me the answer; explain how I can find it.", [])).toBe(false);
    expect(isExplicitAnswerRequest("Don’t tell me the answer; explain how I can find it.", [])).toBe(false);
    expect(isExplicitAnswerRequest("Please don't show me the complete subject; give me a clue.", [])).toBe(false);
    expect(isExplicitAnswerRequest("Please don’t show me the complete subject; give me a clue.", [])).toBe(false);
    expect(isExplicitAnswerRequest("Yes, please.", [{ messageRole: "ask_miko", messageText: "I can show you the answer if you want." }])).toBe(true);
    expect(isExplicitAnswerRequest("Yes, please.", [{ messageRole: "ask_miko", messageText: "The answer is not released yet. Here is a clue." }])).toBe(false);
  });

  it("detects an unreleased full answer in output without confusing punctuation", () => {
    expect(containsUnreleasedAnswer("The small, black dog belongs together.", privateAnswer.text)).toBe(true);
    expect(containsUnreleasedAnswer("Small black dog is the complete group.", privateAnswer.text)).toBe(true);
    expect(containsUnreleasedAnswer("It is a dog, and it is small and black.", privateAnswer.text)).toBe(true);
    expect(containsUnreleasedAnswer("Look for the whole noun group.", privateAnswer.text)).toBe(false);
  });
});
