import { describe, expect, it } from "vitest";

import { scoreDelta, scoreFromResult, scoreHistory, sectionLabel } from "./score-history";

const result = (correct: number, total: number) => ({
  total: { correct, incorrect: total - correct, omitted: 0, questions: total },
  sections: { listening: { correct: correct / 2, incorrect: 0, omitted: 0, total: total / 2 } },
});

describe("score history", () => {
  it("normalizes a full result into a percentage and section scores", () => {
    expect(scoreFromResult(result(12, 50))).toEqual({
      correct: 12,
      total: 50,
      percent: 24,
      converted: null,
      sections: { listening: { correct: 6, total: 25 } },
    });
  });

  it("uses the effective section-retake result when present", () => {
    const attempts = [
      { id: "a1", number: 1, status: "completed", archivedAt: null, completedAt: "2026-12-01", result: result(10, 50), effectiveResult: result(14, 50), retakes: [] },
      { id: "a2", number: 2, status: "completed", archivedAt: null, completedAt: "2026-12-02", result: result(12, 50), retakes: [] },
      { id: "a3", number: 3, status: "in_progress", archivedAt: null, completedAt: null, result: null, retakes: [] },
    ] as never;
    const points = scoreHistory(attempts);
    expect(points.map((point) => point.percent)).toEqual([28, 24]);
    expect(scoreDelta(points)).toBe(-4);
  });

  it("returns no point for a section result without a question count", () => {
    expect(scoreFromResult({ summary: { correct: 1, incorrect: 0, omitted: 0, total: 0 } })).toBeNull();
    expect(scoreFromResult(null)).toBeNull();
  });

  it("labels sections consistently", () => {
    expect(sectionLabel("structure")).toBe("Structure");
    expect(sectionLabel("reading")).toBe("Reading");
  });
});
