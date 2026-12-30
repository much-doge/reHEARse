import { describe, expect, it } from "vitest";
import { blocks, compositions, unit, validComposition } from "./subjects";
import { authoredQuestions, clueForSelection, evaluateSelection } from "./private-content";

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

  it("starts every run with reviewed fixed snapshots whose subject spans are valid", () => {
    expect(authoredQuestions.length).toBeGreaterThan(0);
    expect(authoredQuestions.every(question => question.kind === "authored")).toBe(true);
    for (const question of authoredQuestions) {
      const selected = question.answerTokenIds.map((id) => question.tokens.find((token) => token.id === id)?.text);
      expect(selected.join(" ")).toBe(question.answerText);
      expect(evaluateSelection(question, question.answerTokenIds)).toBe(true);
      expect(evaluateSelection(question, question.answerTokenIds.slice(1))).toBe(false);
      expect(question.answerBasis).not.toBe("");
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
