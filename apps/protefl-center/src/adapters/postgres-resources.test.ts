import { beforeEach, describe, expect, it, vi } from "vitest";

const { clientQuery, connect, poolQuery } = vi.hoisted(() => ({
  clientQuery: vi.fn(),
  connect: vi.fn(),
  poolQuery: vi.fn(),
}));
vi.mock("@/adapters/db/client", () => ({ getPool: () => ({ connect, query: poolQuery }) }));
vi.mock("@/adapters/identity/password", () => ({ hashPassword: vi.fn() }));

import { archiveCandidateDiagnostic, claimResource, getManagedQuestionAnalytics, issueResourceInvite, listManagedResources } from "./postgres-resources";
import { restartCandidateDiagnosticSection } from "./postgres-diagnostic";

const actor = "11111111-1111-4111-8111-111111111111";
const staff = "22222222-2222-4222-8222-222222222222";
const resource = "33333333-3333-4333-8333-333333333333";
const assignment = "66666666-6666-4666-8666-666666666666";

describe("assignment title pinning and diagnostic archive boundaries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    connect.mockResolvedValue({ query: clientQuery, release: vi.fn() });
  });

  it("loads counts without a roster, then scopes a requested roster to the canonical package and teacher", async () => {
    const catalog = { rows: [{ id: resource, created_at: new Date(), assigned_count: 5 }] };
    poolQuery.mockResolvedValueOnce(catalog).mockResolvedValueOnce({ rows: [] });
    const cards = await listManagedResources(staff, "teacher", "catalog");
    expect(poolQuery).toHaveBeenCalledTimes(1);
    expect(cards[0]).toMatchObject({ assignedCount: 5 });
    expect(cards[0].candidates).toBeUndefined();
    poolQuery.mockReset().mockResolvedValueOnce(catalog).mockResolvedValueOnce({ rows: [] });
    const opened = await listManagedResources(staff, "teacher", resource);
    expect(opened[0].candidates).toEqual([]);
    expect(poolQuery.mock.calls[1][1]).toEqual([staff, "teacher", resource]);
    expect(poolQuery.mock.calls[1][0]).toContain("COALESCE(legacy.resource_id,a.resource_id)=$3");
    expect(poolQuery.mock.calls[1][0]).toContain("a.assigned_by=$1");
  });

  it("keeps question bodies and reset children out of Teaching while preserving adjusted totals", async () => {
    const summary = { correct: 1, incorrect: 1, omitted: 0, total: 2, converted: [40, 44] };
    const privateData = { answers: { 1: "SENTINEL" }, review: [{ section: "reading", selected: "SENTINEL" }] };
    poolQuery.mockResolvedValueOnce({ rows: [{ id: "r", created_at: new Date() }] }).mockResolvedValueOnce({ rows: [{
      resource_id: "r", latest_attempt: { status: "in_progress", result: null },
      latest_completed_attempt: {
        result: { sections: { listening: summary, reading: summary, structure: summary }, total: { correct: 3 }, ...privateData },
        retakes: [{ status: "completed", teacherIssuedRestart: true, section: "reading", result: { summary: { ...summary, correct: 2, incorrect: 0 }, ...privateData } }],
      },
    }] });
    const data = await listManagedResources(staff, "teacher");
    expect(JSON.stringify(data)).not.toContain("SENTINEL");
    expect(data[0].candidates?.[0].latestCompletedAttempt).toMatchObject({ result: { total: { correct: 3 } }, effectiveResult: { total: { correct: 4 }, convertedTotal: [400, 440] }, retakes: [] });
    expect(poolQuery.mock.calls[1][0]).not.toMatch(/'result',(?:completed|retry)_result\.result_data/);
  });

  it("lets teachers see published diagnostic packages before the first code is issued", async () => {
    poolQuery.mockResolvedValueOnce({ rowCount: 0, rows: [] }).mockResolvedValueOnce({ rowCount: 0, rows: [] });

    await expect(listManagedResources(staff, "teacher")).resolves.toEqual([]);

    expect(poolQuery.mock.calls[0]?.[0]).toContain("r.status='published' AND r.kind='diagnostic_package'");
    expect(poolQuery.mock.calls[0]?.[0]).toContain("NOT EXISTS (SELECT 1 FROM protefl_diagnostic_legacy_resource legacy WHERE legacy.legacy_resource_id=r.id)");
    expect(poolQuery.mock.calls[1]?.[0]).toContain("COALESCE(legacy.resource_id,a.resource_id) AS resource_id");
  });

  it("lets a teacher issue a code for a published package before it has assignments", async () => {
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql === "BEGIN" || sql === "COMMIT") return { rowCount: 0, rows: [] };
      if (sql.includes("SELECT r.id,r.status,r.kind")) return { rowCount: 1, rows: [{ id: resource, status: "published", kind: "diagnostic_package" }] };
      if (sql.includes("INSERT INTO protefl_resource_invite")) return { rowCount: 1, rows: [{ id: "77777777-7777-4777-8777-777777777777" }] };
      return { rowCount: 1, rows: [] };
    });

    const result = await issueResourceInvite(resource, staff, "teacher", "Volume 1 classroom");

    expect(result).toMatchObject({ assignmentTitle: "Volume 1 classroom", deliveryScope: "full", inviteKind: "private" });
    const select = clientQuery.mock.calls.find(([sql]) => String(sql).includes("SELECT r.id,r.status,r.kind"));
    expect(select?.[0]).toContain("r.status='published' AND r.kind='diagnostic_package'");
    expect(clientQuery).toHaveBeenCalledWith("COMMIT");
  });

  it.each(["private", "classroom"] as const)("copies the invite title when a %s code is claimed", async (inviteKind) => {
    poolQuery.mockResolvedValue({ rowCount: 1, rows: [{ attempt_count: 1 }] });
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("SELECT i.*,r.status")) return { rowCount: 1, rows: [{ id: resource, resource_id: resource, created_by: staff, status: "published", not_expired: true, invite_kind: inviteKind, claimed_at: null, claimed_by: null, listening_mode: "question_click", show_listening_question_text: true, delivery_scope: "reading", assignment_title: "November Reading Group" }] };
      if (sql.includes("SELECT id FROM protefl_resource_assignment")) return { rowCount: 0, rows: [] };
      if (sql.includes("INSERT INTO protefl_resource_assignment")) return { rowCount: 1, rows: [] };
      return { rowCount: 1, rows: [] };
    });

    await claimResource(actor, "ABCDEFGHJK");

    const insert = clientQuery.mock.calls.find(([sql]) => String(sql).includes("INSERT INTO protefl_resource_assignment"));
    expect(insert?.[1]).toEqual([resource, actor, staff, resource, "question_click", true, "reading", "November Reading Group"]);
    expect(clientQuery).toHaveBeenCalledWith("COMMIT");
  });

  it("rolls back and creates no archive batch when the teacher did not issue the assignment", async () => {
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql === "BEGIN" || sql === "ROLLBACK") return { rowCount: 0, rows: [] };
      if (sql.includes("SELECT a.id FROM protefl_resource_assignment")) return { rowCount: 0, rows: [] };
      return { rowCount: 0, rows: [] };
    });

    await expect(archiveCandidateDiagnostic(resource, assignment, actor, staff, "teacher")).rejects.toThrow("assignment_unavailable");

    const authorization = clientQuery.mock.calls.find(([sql]) => String(sql).includes("SELECT a.id FROM protefl_resource_assignment"));
    expect(authorization?.[0]).toContain("r.kind='diagnostic_package'");
    expect(authorization?.[0]).toContain("a.assigned_by=$4");
    expect(clientQuery.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO protefl_diagnostic_attempt_archive"))).toBe(false);
    expect(clientQuery).toHaveBeenCalledWith("ROLLBACK");
  });

  it("rejects a stale restart when another child appeared during confirmation", async () => {
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("SELECT a.id FROM protefl_resource_assignment")) return { rowCount: 1 };
      if (sql.includes("SELECT id FROM protefl_diagnostic_attempt")) return { rowCount: 2, rows: [{id:"root"}, {id:"new"}] };
      return { rowCount: 0 };
    });
    await expect(archiveCandidateDiagnostic(resource, assignment, actor, staff, "teacher", ["root"]))
      .rejects.toThrow("attempt_history_changed");
    expect(clientQuery).toHaveBeenCalledWith("ROLLBACK");
    expect(clientQuery.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO"))).toBe(false);
  });

  it("archives every unarchived diagnostic attempt for an authorized assignment in one batch", async () => {
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql === "BEGIN" || sql === "COMMIT") return { rowCount: 0, rows: [] };
      if (sql.includes("SELECT a.id FROM protefl_resource_assignment")) return { rowCount: 1, rows: [{ id: resource }] };
      if (sql.includes("SELECT id FROM protefl_diagnostic_attempt")) return { rowCount: 3, rows: [{ id: "root-listening" }, { id: "root-reading" }, { id: "child-retake" }] };
      if (sql.includes("INSERT INTO protefl_diagnostic_attempt_archive")) return { rowCount: 1, rows: [{ id: "batch-id", archived_at: new Date("2026-11-10T00:00:00Z") }] };
      return { rowCount: 3, rows: [] };
    });

    const result = await archiveCandidateDiagnostic(resource, assignment, actor, staff, "admin");

    expect(result.archivedAttempts).toBe(3);
    const select = clientQuery.mock.calls.find(([sql]) => String(sql).includes("SELECT id FROM protefl_diagnostic_attempt"));
    expect(select?.[0]).toContain("archived_at IS NULL");
    expect(select?.[0]).not.toContain("scope='full'");
    const update = clientQuery.mock.calls.find(([sql]) => String(sql).includes("UPDATE protefl_diagnostic_attempt"));
    expect(update?.[0]).not.toContain("parent_attempt_id");
    expect(clientQuery).toHaveBeenCalledWith("COMMIT");
  });

  it("creates an authorized full-section reset without changing the completed parent", async () => {
    const parent = "44444444-4444-4444-8444-444444444444";
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql === "BEGIN" || sql === "COMMIT") return { rowCount: 0, rows: [] };
      if (sql.includes("AS resource_code,r.status AS resource_status")) return { rowCount: 1, rows: [{
        id: parent, package_version: 1, resource_code: "ets-volume3-practice-test-a", content_hash: "content", answer_key_hash: "answers",
        score_table_hash: "scores", timing_map_hash: "timing", assigned_listening_mode: "autoplay",
        assigned_show_question_text: true, scope: "full", delivery_scope: "full",
      }] };
      if (sql.includes("status='in_progress'")) return { rowCount: 0, rows: [] };
      if (sql.includes("max(attempt_number)")) return { rowCount: 1, rows: [{ number: 3 }] };
      if (sql.includes("max(section_retake_number)")) return { rowCount: 1, rows: [{ number: 1 }] };
      if (sql.includes("INSERT INTO protefl_diagnostic_attempt")) return { rowCount: 1, rows: [{ id: "55555555-5555-4555-8555-555555555555", attempt_number: 4, section_retake_number: 2, created_at: new Date("2026-11-10T07:00:00Z") }] };
      return { rowCount: 0, rows: [] };
    });

    const result = await restartCandidateDiagnosticSection(resource, assignment, actor, parent, "structure", staff, "teacher");

    expect(result).toMatchObject({ attemptNumber: 4, sectionRetakeNumber: 2, section: "structure" });
    const authorization = clientQuery.mock.calls.find(([sql]) => String(sql).includes("AS resource_code,r.status AS resource_status"));
    expect(authorization?.[0]).toContain("a.assigned_by=$5");
    expect(authorization?.[0]).toContain("d.parent_attempt_id IS NULL");
    const insert = clientQuery.mock.calls.find(([sql]) => String(sql).includes("INSERT INTO protefl_diagnostic_attempt"));
    expect(insert?.[0]).toContain("selected_questions,delivery_scope,teacher_restarted_by");
    expect(insert?.[0]).toContain("$15,$16");
    expect(insert?.[1]?.at(-1)).toBe(staff);
    expect(clientQuery).toHaveBeenCalledWith("COMMIT");
  });

  it("allows a section reset while a different section is active", async () => {
    const parent = "44444444-4444-4444-8444-444444444444";
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql === "BEGIN" || sql === "COMMIT") return { rowCount: 0, rows: [] };
      if (sql.includes("AS resource_code,r.status AS resource_status")) return { rowCount: 1, rows: [{
        id: parent, package_version: 1, resource_code: "ets-volume3-practice-test-a", content_hash: "content", answer_key_hash: "answers",
        score_table_hash: "scores", timing_map_hash: "timing", assigned_listening_mode: "autoplay",
        assigned_show_question_text: true, scope: "full", delivery_scope: "full",
      }] };
      if (sql.includes("scope=$3")) return { rowCount: 0, rows: [] };
      if (sql.includes("max(attempt_number)")) return { rowCount: 1, rows: [{ number: 3 }] };
      if (sql.includes("max(section_retake_number)")) return { rowCount: 1, rows: [{ number: 1 }] };
      if (sql.includes("INSERT INTO protefl_diagnostic_attempt")) return { rowCount: 1, rows: [{ id: "55555555-5555-4555-8555-555555555555", attempt_number: 4, section_retake_number: 2, created_at: new Date("2026-11-10T07:00:00Z") }] };
      return { rowCount: 0, rows: [] };
    });

    await expect(restartCandidateDiagnosticSection(resource, assignment, actor, parent, "reading", staff, "admin")).resolves.toMatchObject({ section: "reading" });
    expect(clientQuery.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO protefl_diagnostic_attempt"))).toBe(true);
    expect(clientQuery).toHaveBeenCalledWith("COMMIT");
  });

  it("creates a reset child for a completed section-only root", async () => {
    const parent = "44444444-4444-4444-8444-444444444444";
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql === "BEGIN" || sql === "COMMIT") return { rowCount: 0, rows: [] };
      if (sql.includes("AS resource_code,r.status AS resource_status")) return { rowCount: 1, rows: [{
        id: parent, package_version: 1, resource_code: "ets-volume3-practice-test-a", content_hash: "content", answer_key_hash: "answers",
        score_table_hash: "scores", timing_map_hash: "timing", assigned_listening_mode: "question_click",
        assigned_show_question_text: true, scope: "reading", delivery_scope: "reading",
      }] };
      if (sql.includes("status='in_progress'")) return { rowCount: 0, rows: [] };
      if (sql.includes("max(attempt_number)")) return { rowCount: 1, rows: [{ number: 1 }] };
      if (sql.includes("max(section_retake_number)")) return { rowCount: 1, rows: [{ number: 0 }] };
      if (sql.includes("INSERT INTO protefl_diagnostic_attempt")) return { rowCount: 1, rows: [{ id: "55555555-5555-4555-8555-555555555555", attempt_number: 2, section_retake_number: 1, created_at: new Date("2026-11-10T07:00:00Z") }] };
      return { rowCount: 0, rows: [] };
    });

    await expect(restartCandidateDiagnosticSection(resource, assignment, actor, parent, "reading", staff, "teacher")).resolves.toMatchObject({ section: "reading", attemptNumber: 2 });
    const insert = clientQuery.mock.calls.find(([sql]) => String(sql).includes("INSERT INTO protefl_diagnostic_attempt"));
    expect(insert?.[1]).toContain("reading");
  });

  it("selects the latest completed root when a newer root is still in progress", async () => {
    poolQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("SELECT code FROM protefl_resource")) return { rowCount: 1, rows: [{ code: "ets-volume3-practice-test-a" }] };
      return {
        rowCount: 1,
        rows: [{
          id: "77777777-7777-4777-8777-777777777777",
          assignment_id: assignment,
          actor_id: actor,
          status: "completed",
          attempt_number: 1,
          result_data: {
            sections: { listening: { correct: 1, incorrect: 0, omitted: 49, total: 50 } },
            review: [{ section: "listening", question: 1, selected: "A", correctAnswer: "A", correct: true }],
          },
          resets: [],
        }],
      };
    });

    const analytics = await getManagedQuestionAnalytics(resource, [assignment], staff, "teacher");

    expect(analytics.completedAttempts).toBe(1);
    const query = poolQuery.mock.calls.find(([sql]) => String(sql).includes("SELECT DISTINCT ON (d.assignment_id)"));
    expect(query?.[0]).toContain("d.status='completed'");
    expect(query?.[0]).toContain("root_result.result_data IS NOT NULL");
  });
});
