import type { ManagedScoreAttempt, ScoreResultData } from "@protefl/adapters/postgres-resources";

export type ScorePoint = {
  attemptId: string;
  number: number;
  completedAt: string | null;
  correct: number;
  total: number;
  percent: number;
  converted: number[] | null;
  sections: Record<string, { correct: number; total: number }>;
};

export function scoreFromResult(result: ScoreResultData | null | undefined): Omit<ScorePoint, "attemptId" | "number" | "completedAt"> | null {
  const summary = result?.total ?? result?.summary;
  if (!summary) return null;
  const total = "questions" in summary ? summary.questions : summary.total;
  if (!total) return null;
  const sections = Object.fromEntries(
    Object.entries(result?.sections ?? {}).map(([section, value]) => [section, { correct: value.correct, total: value.total }]),
  );
  return { correct: summary.correct, total, percent: Math.round((summary.correct / total) * 100), converted: summary.converted ?? result?.total?.converted ?? null, sections };
}

export function scoreHistory(attempts: ManagedScoreAttempt[]): ScorePoint[] {
  return attempts
    .filter((attempt) => attempt.status === "completed" && !attempt.archivedAt)
    .map((attempt) => {
      const score = scoreFromResult(attempt.effectiveResult ?? attempt.result);
      return score ? { ...score, attemptId: attempt.id, number: attempt.number, completedAt: attempt.completedAt } : null;
    })
    .filter((point): point is ScorePoint => Boolean(point))
    .sort((left, right) => left.number - right.number);
}

export function scoreDelta(points: ScorePoint[]): number | null {
  return points.length > 1 ? points.at(-1)!.percent - points.at(-2)!.percent : null;
}

export function sectionLabel(section: string): string {
  return section === "structure" ? "Structure" : section.charAt(0).toUpperCase() + section.slice(1);
}
