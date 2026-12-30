import { expect, it } from "vitest";
import { selectionSignal } from "./selection-signal";
import { authoredQuestions, evaluateSelection } from "./private-content";

it("marks only the checked selection and never maps a whole sentence to its key", () => {
  for (const q of authoredQuestions) {
    const key = q.answerTokenIds;
    expect(selectionSignal(key)).toBeNull();
    for (const type of ["clue", "uncertainty", "reveal"] as const)
      expect(selectionSignal(key, { type, selectedTokenIds: key, correct: null, createdAt: "" })).toBeNull();
    for (const selected of [key, key.slice(1), q.tokens.map(t => t.id), [q.tokens.at(-1)!.id]]) {
      if (!selected.length) continue;
      const correct = evaluateSelection(q, selected);
      for (const type of ["answer", "revision"] as const) {
        const signal = selectionSignal(key, {type, selectedTokenIds: selected, correct, createdAt: ""})!;
        const extras = selected.filter(id => !key.includes(id));
        expect(signal.kind).toBe(extras.length ? "incorrect" : correct ? "correct" : "partial");
        expect(signal.marked).toEqual(extras.length ? extras.slice(0, 1) : selected);
      }
    }
  }
});
