import { describe, expect, it } from "vitest";
import { blocks, compositions, unit, validComposition } from "./subjects";
import { authoredQuestions, clueForSelection, evaluateSelection, makeAdaptiveQuestion } from "./private-content";

describe("sentence foundations", () => {
  it("keeps this unit on the complete subject and composes reusable blocks in more than one order", () => {
    expect(unit.target).toBe("Find the complete subject");
    expect(blocks).toHaveLength(7);
    expect(new Set(compositions.open)).toEqual(new Set(blocks.map((block) => block.id)));
    expect(new Set(compositions.questionFirst)).toEqual(new Set(blocks.map((block) => block.id)));
    expect(compositions.open).not.toEqual(compositions.questionFirst);
    expect(validComposition(["practice", "example", "purpose"])).toBe(true);
    expect(validComposition(["practice", "practice"])).toBe(false);
    expect(validComposition(["unsupported"])).toBe(false);
  });

  it("starts every run with exactly three fixed snapshots whose subject spans are valid", () => {
    expect(authoredQuestions).toHaveLength(3);
    expect(authoredQuestions.map((question) => question.kind)).toEqual(["authored", "authored", "authored"]);
    for (const question of authoredQuestions) {
      const selected = question.answerTokenIds.map((id) => question.tokens.find((token) => token.id === id)?.text);
      expect(selected.join(" ")).toBe(question.answerText);
      expect(evaluateSelection(question, question.answerTokenIds)).toBe(true);
      expect(evaluateSelection(question, question.answerTokenIds.slice(1))).toBe(false);
      expect(question.answerBasis).not.toBe("");
    }
  });

  it("adapts locally and deterministically while keeping support and transfer grammatical", () => {
    const supported = makeAdaptiveQuestion("run-1", 4, "incorrect");
    expect(supported).toEqual(makeAdaptiveQuestion("run-1", 4, "incorrect"));
    expect(supported.supportLevel).toBe("guided");
    const transfer = makeAdaptiveQuestion("run-1", 4, "correct");
    expect(transfer.supportLevel).toBe("transfer");
    expect(transfer.generatorVersion).toBe("subject-span-grammar.v1");
    for (const question of [supported, transfer, makeAdaptiveQuestion("run-1", 4, "uncertain")]) {
      expect(question.tokens.map((token) => token.text).join(" ")).toBe(question.sentence);
      expect(question.answerTokenIds.map((id) => question.tokens.find((token) => token.id === id)?.text).join(" ")).toBe(question.answerText);
      expect(question.answerTokenIds.length).toBeGreaterThan(1);
      expect(question.sentence.endsWith(".")).toBe(true);
    }
  });

  it("offers a bounded clue without echoing the answer span", () => {
    const question = authoredQuestions[0];
    const clue = clueForSelection(question, ["word-5", "word-6"]);
    expect(clue).toMatch(/what happens/i);
    expect(clue).not.toContain(question.answerText);
    expect(clueForSelection(question, []).length).toBeGreaterThan(20);
  });
});
