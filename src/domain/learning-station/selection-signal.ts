import type { LearningAnswerEventView, SelectionSignal } from "./contracts";

export function selectionSignal(expected: readonly string[], latest?: LearningAnswerEventView): SelectionSignal | null {
  if (!latest || (latest.type !== "answer" && latest.type !== "revision")) return null;
  const selected = latest.selectedTokenIds;
  if (!selected.length) return null;
  // Even a select-all submission must not produce a map of the private key.
  const extra = selected.find(id => !expected.includes(id));
  if (extra) return { version: "selection.v1", kind: "incorrect", marked: [extra] };
  return { version: "selection.v1", kind: latest.correct ? "correct" : "partial", marked: selected };
}
