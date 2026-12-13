export type ScoreResult = {
  total?: { correct: number; questions: number };
  summary?: { correct: number; total: number };
};

export type ScoreAttempt = {
  status: string;
  result: ScoreResult | null;
  effectiveResult?: ScoreResult | null;
};

export function scoreResultLabel(result: ScoreResult | null): string | null {
  const correct = result?.total?.correct ?? result?.summary?.correct;
  const total = result?.total?.questions ?? result?.summary?.total;
  return correct === undefined || total === undefined ? null : `${correct} / ${total} correct`;
}

/**
 * The teacher row must not lose the last completed score when a section retake
 * is the newest attempt. `latestCompleted` is the server's completed root
 * attempt, not the newest in-progress child.
 */
export function candidateProgressLabel(
  latest: ScoreAttempt | null | undefined,
  latestCompleted: ScoreAttempt | null | undefined,
): string {
  if (!latest) return latestCompleted ? `Latest completed · ${scoreResultLabel(latestCompleted.effectiveResult ?? latestCompleted.result) ?? "Completed"}` : "Not started";
  if (latest.status === "completed") {
    return `Latest · ${scoreResultLabel(latest.effectiveResult ?? latest.result) ?? "Completed"}`;
  }
  if (latestCompleted && latestCompleted !== latest) {
    return `Latest completed · ${scoreResultLabel(latestCompleted.effectiveResult ?? latestCompleted.result) ?? "Completed"} · Current attempt in progress`;
  }
  return "Attempt in progress";
}
