import type { ManagedScoreCandidate } from "@protefl/adapters/postgres-resources";
import { describe, expect, it } from "vitest";

import { buildAccountScoreHistory, readScoreView } from "./account-score-history";

const actorId = "11111111-1111-4111-8111-111111111111";
const result = (correct: number, questions: number, packageSection = false) => ({
  ...(packageSection
    ? { summary: { correct, incorrect: 0, omitted: 0, total: questions, converted: [36, 39] } }
    : { total: { correct, incorrect: questions - correct, omitted: 0, questions } }),
});
const attempt = (id: string, number: number, scope: "full" | "listening" | "structure" | "reading", completedAt: string, score: ReturnType<typeof result> | null, retakes: Array<{ id: string; section: string; status: string; teacherIssuedRestart: boolean; completedAt: string | null; archivedAt: string | null; result: ReturnType<typeof result> | null }> = [], packageCode = "package-a") => ({
  id, number, status: "completed", scope, deliveryScope: scope, resourceId: "resource-a", packageCode, packageVersion: 1,
  createdAt: completedAt, completedAt, archivedAt: null, result: score, retakes,
});
const candidate = (assignmentId: string, resourceCode: string, attempts: ReturnType<typeof attempt>[]) => ({
  resourceId: "resource-a", resourceCode, resourceTitle: `${resourceCode} title`, assignmentId, assignmentTitle: assignmentId,
  actorId, name: "Synthetic Candidate", email: "candidate@example.test", deliveryScope: "full" as const, attempts,
} as unknown as ManagedScoreCandidate);

describe("account score history", () => {
  it("groups assignments into one account and one chronological timeline", () => {
    const snapshot = buildAccountScoreHistory([
      candidate("assignment-a", "package-a", [attempt("a1", 1, "full", "2026-01-01T00:00:00Z", result(84, 140))]),
      candidate("assignment-b", "package-b", [attempt("b1", 1, "full", "2026-01-02T00:00:00Z", result(98, 140), [], "package-b")]),
      candidate("assignment-c", "package-a", [attempt("c1", 1, "listening", "2026-01-03T00:00:00Z", result(35, 50, true))]),
    ]);
    const [account] = snapshot.accounts;
    expect(account.testsTaken).toBe(3);
    expect(account.fullCount).toBe(2);
    expect(account.sectionCount).toBe(1);
    expect(account.packageCount).toBe(2);
    expect(account.timeline.map((event) => event.sequence)).toEqual([1, 2, 3]);
    expect(account.timeline.map((event) => event.effective?.percent)).toEqual([60, 70, 70]);
    expect(account.timeline[1].deltaPp).toBeNull(); // A different package is not comparable.
    expect(account.timeline[2].deltaPp).toBeNull();
  });

  it("keeps missing results as completed tests without inventing a score", () => {
    const snapshot = buildAccountScoreHistory([candidate("assignment-a", "package-a", [
      attempt("a1", 1, "full", "2026-01-01T00:00:00Z", result(84, 140)),
      attempt("a2", 2, "full", "2026-01-02T00:00:00Z", null),
    ])]);
    const [account] = snapshot.accounts;
    expect(account.testsTaken).toBe(2);
    expect(account.scoredCount).toBe(1);
    expect(account.latestScoredAttemptId).toBe("a1");
    expect(account.deltaPp).toBeNull();
    expect(account.timeline[1].scoreStatus).toBe("missing");
    expect(account.timeline[1].effective).toBeNull();
  });

  it("counts an active teacher reset on a completed root without hiding the score", () => {
    const snapshot = buildAccountScoreHistory([candidate("assignment-a", "package-a", [
      attempt("a1", 1, "full", "2026-01-01T00:00:00Z", result(84, 140), [{
        id: "retry", section: "listening", status: "in_progress", teacherIssuedRestart: true,
        completedAt: null, archivedAt: null, result: null,
      }]),
    ])]);
    const [account] = snapshot.accounts;
    expect(account.testsTaken).toBe(1);
    expect(account.active).toEqual([{ assignmentId: "assignment-a", kind: "teacherReset", scope: "listening", parentAttemptId: "a1" }]);
    expect(account.timeline[0].effective?.correct).toBe(84);
  });

  it("normalizes a source-backed converted range", () => {
    expect(readScoreView(result(35, 50, true))?.range).toEqual({ low: 36, high: 39, basis: "unknown" });
  });
});

it("restricts changes to identical package revisions, scope and denominator", () => {
  const first = attempt("one",1,"full","2026-01-01T00:00:00Z",result(80,140));
  const second = attempt("two",2,"full","2026-01-02T00:00:00Z",result(94,140));
  const compare = (later: typeof first) => buildAccountScoreHistory([candidate("a","package-a",[first,later])]).accounts[0];
  expect(compare(second).deltaPp).toBeCloseTo(10);
  expect(compare({...second,packageVersion:2}).deltaPp).toBeNull();
  expect(compare({...second,result:result(72,100)}).deltaPp).toBeNull();
  expect(compare(second).timeline[1].effective).toMatchObject({incorrect:46,unanswered:0});
  expect(readScoreView(result(35,50,true))).toMatchObject({incorrect:null,unanswered:null});
});
