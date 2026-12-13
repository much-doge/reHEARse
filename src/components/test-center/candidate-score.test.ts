import { describe, expect, it } from "vitest";

import { candidateProgressLabel, scoreResultLabel } from "./candidate-score";

const completed = {
  status: "completed",
  result: { summary: { correct: 12, total: 50 } },
};
const inProgress = { status: "in_progress", result: null };

describe("teacher candidate score label", () => {
  it("shows both the last completed score and the active retake", () => {
    expect(candidateProgressLabel(inProgress, completed)).toBe(
      "Latest completed · 12 / 50 correct · Current attempt in progress",
    );
  });

  it("shows the latest completed score when no retake is active", () => {
    expect(candidateProgressLabel(completed, completed)).toBe("Latest · 12 / 50 correct");
  });

  it("does not invent a score for an unstarted or only in-progress candidate", () => {
    expect(candidateProgressLabel(null, null)).toBe("Not started");
    expect(candidateProgressLabel(inProgress, null)).toBe("Attempt in progress");
  });

  it("has an explicit fallback for a completed result without score fields", () => {
    expect(scoreResultLabel({})).toBeNull();
    expect(candidateProgressLabel(inProgress, { status: "completed", result: {} })).toBe(
      "Latest completed · Completed · Current attempt in progress",
    );
  });

  it("labels a completed latest attempt even when its result is absent", () => {
    expect(candidateProgressLabel({ status: "completed", result: null }, completed)).toBe(
      "Latest · Completed",
    );
  });
});
