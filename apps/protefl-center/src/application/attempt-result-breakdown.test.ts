import { expect, it } from "vitest";
import { buildAttemptResultBreakdown, type PinnedQuestionGroup } from "./attempt-result-breakdown";

const groups: Partial<Record<"listening" | "structure" | "reading", PinnedQuestionGroup[]>> = {
  listening: [{ id: "listening-a", label: "Listening Part A", questions: [1, 2] }, { id: "listening-b", label: "Listening Part B", questions: [3] }],
  structure: [{ id: "structure-a", label: "Structure Part A", questions: [1, 2] }, { id: "structure-b", label: "Structure Part B", questions: [3] }],
  reading: [{ id: "reading-1", label: "Reading Passage 1", questions: [1, 2, 3] }],
};
const base = { packageCode: "fixture", packageVersion: 1, basis: "current" as const, basisLabel: "Current result", rootAttemptId: "root", resultAttemptIds: ["root"], groups };

it("reconciles correct, incorrect, unanswered and pinned part counts from the exact review", () => {
  const review = [
    { section: "listening", question: 1, selected: "A", correct: true }, { section: "listening", question: 2, selected: null, correct: false }, { section: "listening", question: 3, selected: "B", correct: false },
    { section: "structure", question: 1, selected: "C", correct: true }, { section: "structure", question: 2, selected: "D", correct: true }, { section: "structure", question: 3, selected: null, correct: false },
    { section: "reading", question: 1, selected: "A", correct: false }, { section: "reading", question: 2, selected: "B", correct: true }, { section: "reading", question: 3, selected: "C", correct: false },
  ];
  const result = buildAttemptResultBreakdown({ ...base, result: { review }, resultAttemptIds: ["root", "reset-reading"] });
  expect(result.overall).toEqual({ correct: 4, incorrect: 3, unanswered: 2, total: 9 });
  expect(result.sections[0].groups.map(group => group.counts)).toEqual([
    { correct: 1, incorrect: 0, unanswered: 1, total: 2 }, { correct: 0, incorrect: 1, unanswered: 0, total: 1 },
  ]);
  expect(result.sections[1].groups[1].questionOutcomes).toEqual([{ number: 3, outcome: "unanswered" }]);
  expect(result.status).toBe("available");
});

it("does not infer incorrect or unanswered counts from a legacy correct and total pair", () => {
  const result = buildAttemptResultBreakdown({ ...base, result: { total: { correct: 7, questions: 9 } } });
  expect(result.overall).toEqual({ correct: 7, incorrect: null, unanswered: null, total: 9 });
  expect(result.sections.every(section => section.groups.every(group => group.counts === null))).toBe(true);
  expect(result.status).toBe("partial");
});

it("distinguishes missing, in-progress, and unverifiable package results", () => {
  expect(buildAttemptResultBreakdown({ ...base, result: null }).unavailableReason).toBe("result_missing");
  expect(buildAttemptResultBreakdown({ ...base, result: null, inProgress: true }).status).toBe("in_progress");
  expect(buildAttemptResultBreakdown({ ...base, result: null, unavailableReason: "revision_unavailable" }).unavailableReason).toBe("revision_unavailable");
});

it("keeps single-section submissions separate from unassigned sections", () => {
  const summary = { correct: 2, incorrect: 1, omitted: 0, total: 3 };
  const result = buildAttemptResultBreakdown({ ...base, result: { section: "structure", summary } });
  expect(result.sections.map(s => s.section)).toEqual(["structure"]);
  expect(result.overall).toEqual({ correct: 2, incorrect: 1, unanswered: 0, total: 3 });
  const legacy = buildAttemptResultBreakdown({ ...base, groups: {}, result: { section: "structure", summary } });
  expect(legacy.sections[0].counts).toEqual(result.overall);
  expect(legacy.sections[0].groups).toEqual([]);
});

it("does not fabricate item counts from ambiguous or conflicting evidence", () => {
  const review = [1,2,3].map(question => ({ section:"structure", question, selected:"A", correct:true }));
  const summary = { correct: 2, incorrect: 1, omitted: 0, total: 3 };
  const conflicting = buildAttemptResultBreakdown({ ...base, result: { section:"structure", summary, review } });
  expect(conflicting.sections[0].groups).toEqual([]);
  for (const rows of [[...review, review[0]], [{ ...review[0], selected: undefined }, ...review.slice(1)]]) {
    const result = buildAttemptResultBreakdown({ ...base, result: { section:"structure", review:rows } });
    expect(result.sections[0].groups[0].counts).toBeNull();
  }
});
