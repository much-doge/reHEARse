import type { ManagedScoreAttempt, ManagedScoreCandidate, ScoreResultData } from "@protefl/adapters/postgres-resources";

export type ScoreRange = {
  low: number;
  high: number;
  basis: "source" | "estimated" | "unknown";
  sourceLabel?: string;
};

export type SectionScore = {
  correct: number;
  denominator: number;
  range: ScoreRange | null;
};

export type ScoreView = {
  incorrect: number | null;
  unanswered: number | null;
  correct: number;
  denominator: number;
  percent: number;
  range: ScoreRange | null;
  sections: Record<string, SectionScore>;
};

export type TimelineAdjustment = {
  section: string;
  completedAt: string | null;
  applied: boolean;
};

export type TimelineEvent = {
  sequence: number;
  attemptId: string;
  assignmentId: string;
  localNumber: number;
  completedAt: string | null;
  deliveryScope: "full" | "listening" | "structure" | "reading";
  packageId: string;
  packageCode: string;
  packageTitle: string;
  packageVersion: number;
  scoreStatus: "available" | "missing" | "invalid";
  original: ScoreView | null;
  effective: ScoreView | null;
  deltaPp: number | null;
  adjustments: TimelineAdjustment[];
};

export type AccountAssignment = {
  assignmentId: string;
  assignmentTitle: string;
  packageId: string;
  packageCode: string;
  packageTitle: string;
  deliveryScope: "full" | "listening" | "structure" | "reading";
};

export type AccountActivity = {
  assignmentId: string;
  kind: "root" | "teacherReset" | "practice";
  scope: string;
  parentAttemptId?: string;
};

export type AccountScoreHistory = {
  actorId: string;
  name: string;
  email: string;
  assignments: AccountAssignment[];
  testsTaken: number;
  fullCount: number;
  sectionCount: number;
  scoredCount: number;
  packageCount: number;
  latestScoredAttemptId: string | null;
  deltaPp: number | null;
  active: AccountActivity[];
  timeline: TimelineEvent[];
};

export type AccountScoreHistorySnapshot = {
  schema: "account-score-history.v1";
  coverage: "managed-diagnostics";
  accounts: AccountScoreHistory[];
};

const isInteger = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value);

function normalizeRange(raw: unknown, conversion: unknown): ScoreRange | null {
  if (!Array.isArray(raw) || raw.length === 0 || !raw.every(isInteger)) return null;
  const values = raw as number[];
  const low = Math.min(...values);
  const high = Math.max(...values);
  if (low < 0 || high < 0 || high < low) return null;
  const basis = typeof conversion === "object" && conversion !== null && "basis" in conversion
    ? String((conversion as { basis?: unknown }).basis)
    : "unknown";
  const source = typeof conversion === "object" && conversion !== null && "source" in conversion
    ? String((conversion as { source?: unknown }).source)
    : "";
  return {
    low,
    high,
    basis: basis === "source" || basis === "estimated" ? basis : "unknown",
    ...(source ? { sourceLabel: source } : {}),
  };
}

export function readScoreView(result: ScoreResultData | null | undefined): ScoreView | null {
  const summary = result?.total ?? result?.summary;
  if (!summary) return null;
  const denominator = "questions" in summary ? summary.questions : summary.total;
  if (!isInteger(summary.correct) || !isInteger(denominator) || denominator <= 0 || summary.correct < 0 || summary.correct > denominator) return null;
  const sections = Object.fromEntries(
    Object.entries(result?.sections ?? {}).flatMap(([section, value]) => {
      if (!isInteger(value.correct) || !isInteger(value.total) || value.total <= 0 || value.correct < 0 || value.correct > value.total) return [];
      return [[section, {
        correct: value.correct,
        denominator: value.total,
        range: normalizeRange(value.converted, null),
      } satisfies SectionScore]];
    }),
  );
  const reconciled = isInteger(summary.incorrect) && isInteger(summary.omitted)
    && summary.incorrect >= 0 && summary.omitted >= 0
    && summary.correct + summary.incorrect + summary.omitted === denominator;
  return {
    incorrect: reconciled ? summary.incorrect : null,
    unanswered: reconciled ? summary.omitted : null,
    correct: summary.correct,
    denominator,
    percent: (summary.correct / denominator) * 100,
    range: normalizeRange(result?.convertedTotal ?? summary.converted ?? result?.total?.converted, result?.convertedTotalConversion),
    sections,
  };
}

function eventForAttempt(candidate: ManagedScoreCandidate, attempt: ManagedScoreAttempt): TimelineEvent {
  const original = readScoreView(attempt.result);
  const effective = readScoreView(attempt.effectiveResult ?? attempt.result);
  const adjustments = (attempt.retakes ?? [])
    .filter((retry) => retry.teacherIssuedRestart && !retry.archivedAt && retry.status === "completed" && retry.result)
    .map((retry) => ({ section: retry.section, completedAt: retry.completedAt, applied: Boolean(attempt.effectiveResult) }));
  return {
    sequence: 0,
    attemptId: attempt.id,
    assignmentId: candidate.assignmentId,
    localNumber: attempt.number,
    completedAt: attempt.completedAt,
    deliveryScope: attempt.deliveryScope,
    packageId: attempt.resourceId || candidate.resourceId,
    packageCode: attempt.packageCode || candidate.resourceCode,
    packageTitle: candidate.resourceTitle,
    packageVersion: attempt.packageVersion,
    scoreStatus: attempt.result ? (original ? "available" : "invalid") : "missing",
    original,
    effective,
    deltaPp: null,
    adjustments,
  };
}

export function comparableResults(a: TimelineEvent, b: TimelineEvent) {
  return !!a.effective && !!b.effective && a.scoreStatus === "available" && b.scoreStatus === "available"
    && a.packageCode === b.packageCode && a.packageVersion === b.packageVersion
    && a.deliveryScope === b.deliveryScope && a.effective.denominator === b.effective.denominator;
}

function chronological(left: TimelineEvent, right: TimelineEvent): number {
  const leftTime = left.completedAt ?? "";
  const rightTime = right.completedAt ?? "";
  if (leftTime !== rightTime) return leftTime.localeCompare(rightTime);
  return left.attemptId.localeCompare(right.attemptId);
}

export function buildAccountScoreHistory(candidates: ManagedScoreCandidate[]): AccountScoreHistorySnapshot {
  const byActor = new Map<string, AccountScoreHistory>();
  for (const candidate of candidates) {
    const account = byActor.get(candidate.actorId) ?? {
      actorId: candidate.actorId,
      name: candidate.name,
      email: candidate.email,
      assignments: [],
      testsTaken: 0,
      fullCount: 0,
      sectionCount: 0,
      scoredCount: 0,
      packageCount: 0,
      latestScoredAttemptId: null,
      deltaPp: null,
      active: [],
      timeline: [],
    };
    account.assignments.push({
      assignmentId: candidate.assignmentId,
      assignmentTitle: candidate.assignmentTitle,
      packageId: candidate.resourceId,
      packageCode: candidate.resourceCode,
      packageTitle: candidate.resourceTitle,
      deliveryScope: candidate.deliveryScope,
    });
    for (const attempt of candidate.attempts) {
      if (attempt.archivedAt) continue;
      if (attempt.status === "completed") {
        for (const retry of attempt.retakes ?? []) {
          if (!retry.archivedAt && retry.status === "in_progress") {
            account.active.push({
              assignmentId: candidate.assignmentId,
              kind: retry.teacherIssuedRestart ? "teacherReset" : "practice",
              scope: retry.section,
              parentAttemptId: attempt.id,
            });
          }
        }
      }
      if (attempt.status === "in_progress") {
        account.active.push({ assignmentId: candidate.assignmentId, kind: "root", scope: attempt.deliveryScope });
        continue;
      }
      if (attempt.status !== "completed") continue;
      account.timeline.push(eventForAttempt(candidate, attempt));
    }
    byActor.set(candidate.actorId, account);
  }

  return {
    schema: "account-score-history.v1",
    coverage: "managed-diagnostics",
    accounts: Array.from(byActor.values()).map((account) => {
      const timeline = account.timeline.sort(chronological).map((event, index) => ({ ...event, sequence: index + 1 }));
      const scored = timeline.filter((event) => event.effective && event.scoreStatus === "available");
      const packages = new Set(timeline.map((event) => event.packageCode));
      const latest = scored.at(-1) ?? null;
      const previous = scored.at(-2) ?? null;
      const lastEvent = timeline.at(-1);
      const deltaPp = lastEvent?.scoreStatus === "available" && latest && previous && comparableResults(latest, previous)
        ? latest.effective!.percent - previous.effective!.percent
        : null;
      return {
        ...account,
        timeline: timeline.map((event, index) => {
          const prior = index > 0 ? timeline[index - 1] : null;
          return {
            ...event,
            deltaPp: prior && prior.effective && event.effective && comparableResults(prior, event)
              ? event.effective.percent - prior.effective.percent
              : null,
          };
        }),
        testsTaken: timeline.length,
        fullCount: timeline.filter((event) => event.deliveryScope === "full").length,
        sectionCount: timeline.filter((event) => event.deliveryScope !== "full").length,
        scoredCount: scored.length,
        packageCount: packages.size,
        latestScoredAttemptId: latest?.attemptId ?? null,
        deltaPp,
      };
    }).sort((left, right) => left.name.localeCompare(right.name, "en") || left.actorId.localeCompare(right.actorId)),
  };
}
