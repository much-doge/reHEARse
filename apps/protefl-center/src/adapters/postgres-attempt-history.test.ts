import { beforeEach, expect, it, vi } from "vitest";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/adapters/db/client", () => ({ getPool: () => ({ query }) }));

import { listAttemptHistory } from "./postgres-attempt-history";

const counts = { correct: 1, incorrect: 1, omitted: 1, total: 3 };
const row = (resultFacts: unknown) => ({ id: "root", actorId: "learner", name: "Local Learner", email: "private@example.invalid",
  resourceId: "package", resourceTitle: "Fixture", assignedResourceId: "package", assignmentId: "assignment", assignmentTitle: "Fixture",
  number: 1, scope: "full", status: "completed", currentSection: "completed", createdAt: "2026-01-01T00:00:00Z", completedAt: "2026-01-01T01:00:00Z",
  archivedAt: null, packageVersion: 1, packageCode: "fixture", activityAt: "2026-01-01T01:00:00Z", activitySource: "Submitted", flags: [],
  hasConversation: false, attemptCount: 1, participantCount: 1, packageCount: 1, inProgressCount: 0, assignmentCount: 1,
  retakeCount: 0, pendingSections: [], retries: [], scoreLabel: "old label", resultFacts });
const list = async (item: ReturnType<typeof row>) => {
  query.mockResolvedValueOnce({ rows: [{ total: 1, rows: [item], packages: [], counts: {} }] });
  return listAttemptHistory("staff", "teacher", { view: "attempt", page: 1 });
};

beforeEach(() => vi.clearAllMocks());

it("projects the newest completed reset into the compact current result without returning raw score facts", async () => {
  const page = await list(row({
    sections: { listening: { ...counts, correct: 20, incorrect: 5, omitted: 5, total: 30 },
      structure: { ...counts, correct: 22, incorrect: 10, omitted: 8, total: 40 },
      reading: { ...counts, correct: 32, incorrect: 10, omitted: 8, total: 50 } },
    resets: [{ section: "structure", summary: { ...counts, correct: 24, incorrect: 9, omitted: 7, total: 40 } },
      { section: "structure", summary: { ...counts, correct: 25, incorrect: 8, omitted: 7, total: 40 } }],
  }));
  expect(page.rows[0].scoreLabel).toBe("Current · 77 / 120 correct · 23 incorrect · 20 unanswered");
  expect(page.rows[0]).not.toHaveProperty("resultFacts");
});

it("keeps legacy correct and total values without inferring incorrect or unanswered", async () => {
  const page = await list(row({ total: { correct: 7, questions: 9 } }));
  expect(page.rows[0].scoreLabel).toBe("Current · 7 / 9 correct · incorrect and unanswered detail unavailable");
});

it("does not invent a score label for a missing result", async () => {
  const page = await list(row(null));
  expect(page.rows[0].scoreLabel).toBeNull();
});
