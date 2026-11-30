import { beforeEach, describe, expect, it, vi } from "vitest";

const { clientQuery, connect, poolQuery } = vi.hoisted(() => ({
  clientQuery: vi.fn(),
  connect: vi.fn(),
  poolQuery: vi.fn(),
}));

vi.mock("@/adapters/db/client", () => ({ getPool: () => ({ connect, query: poolQuery }) }));

import { diagnosticWorkspace, isStandaloneSectionAttempt, startOrResumeDiagnostic, startSectionRetake, teacherDiagnosticReviewItem } from "./postgres-diagnostic";

const actor = "11111111-1111-4111-8111-111111111111";
const assignment = "22222222-2222-4222-8222-222222222222";
const source = "33333333-3333-4333-8333-333333333333";
const retake = "44444444-4444-4444-8444-444444444444";
const resource = "55555555-5555-4555-8555-555555555555";

describe("diagnostic section retake assignment boundaries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    connect.mockResolvedValue({ query: clientQuery, release: vi.fn() });
    poolQuery.mockReset();
  });

  it("pins an eligible new start to the published revision rather than the assignment URL", async () => {
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("a.show_listening_question_text,a.delivery_scope")) return { rows: [{
        id: resource, assignment_id: assignment, status: "published", version: 3,
        revision_code: "toefl-exercise-package-2-v3", delivery_scope: "full",
        listening_mode: "question_click", show_listening_question_text: true,
      }] };
      if (sql.includes("max(attempt_number)")) return { rows: [{ number: 0 }] };
      if (sql.includes("INSERT INTO protefl_diagnostic_attempt")) return { rows: [{ id: retake }] };
      return { rows: [], rowCount: 0 };
    });
    await expect(startOrResumeDiagnostic(actor, assignment, "toefl-exercise-package-2-reviewed"))
      .resolves.toEqual({ attemptId: retake, resumed: false });
    const insert = clientQuery.mock.calls.find(([sql]) => String(sql).includes("INSERT INTO protefl_diagnostic_attempt"));
    expect(insert?.[1].slice(0, 6)).toEqual([resource, assignment, actor, 1, true, 3]);
  });

  it("classifies a section-only root separately from a child reset", () => {
    expect(isStandaloneSectionAttempt({ scope: "reading", delivery_scope: "reading", parent_attempt_id: null })).toBe(true);
    expect(isStandaloneSectionAttempt({ scope: "reading", delivery_scope: "full", parent_attempt_id: null })).toBe(false);
    expect(isStandaloneSectionAttempt({ scope: "reading", delivery_scope: "reading", parent_attempt_id: source })).toBe(false);
    expect(isStandaloneSectionAttempt({ scope: "full", delivery_scope: "full", parent_attempt_id: null })).toBe(false);
    expect(isStandaloneSectionAttempt({ scope: "full", delivery_scope: "listening", parent_attempt_id: null })).toBe(true);
    expect(isStandaloneSectionAttempt({ scope: "full", delivery_scope: "reading", parent_attempt_id: source })).toBe(false);
  });

  it("does not resume an active retake from a different section", async () => {
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql === "BEGIN" || sql === "COMMIT") return { rowCount: 0, rows: [] };
      if (sql.includes("SELECT d.id,d.assignment_id,d.scope")) {
        return { rowCount: 1, rows: [{ id: source, assignment_id: assignment, scope: "full", parent_attempt_id: null, status: "completed", code: "ets-volume3-practice-test-a" }] };
      }
      if (sql.includes("SELECT d.*,r.status AS resource_status")) {
        return { rowCount: 1, rows: [{
          id: source, resource_id: "55555555-5555-4555-8555-555555555555", assignment_id: assignment,
          actor_id: actor, package_version: 1, resource_version: 1, revision_code: "ets-volume3-practice-test-a", resource_status: "published",
          assigned_listening_mode: "question_click", assigned_show_question_text: true,
          delivery_scope: "full", content_hash: "content", answer_key_hash: "answers",
          score_table_hash: "scores", timing_map_hash: "timing",
        }] };
      }
      if (sql.includes("SELECT result_data FROM protefl_diagnostic_result")) {
        return { rowCount: 1, rows: [{ result_data: { review: [{ section: "reading", question: 3, correct: false }] } }] };
      }
      if (sql.includes("scope=$3") && sql.includes("status='in_progress'")) return { rowCount: 0, rows: [] };
      if (sql.includes("max(attempt_number)")) return { rowCount: 1, rows: [{ number: 2 }] };
      if (sql.includes("max(section_retake_number)")) return { rowCount: 1, rows: [{ number: 0 }] };
      if (sql.includes("INSERT INTO protefl_diagnostic_attempt")) return { rowCount: 1, rows: [{ id: retake }] };
      return { rowCount: 0, rows: [] };
    });

    await expect(startSectionRetake(actor, assignment, source, "reading")).resolves.toEqual({ attemptId: retake, resumed: false });

    const activeLookup = clientQuery.mock.calls.find(([sql]) => String(sql).includes("status='in_progress'"));
    expect(activeLookup?.[0]).toContain("scope=$3");
    expect(activeLookup?.[1]).toEqual([assignment, actor, "reading"]);
    expect(clientQuery).toHaveBeenCalledWith("COMMIT");
  });

  it("starts a missed-question retake from a Listening-only assignment root stored as full scope", async () => {
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql === "BEGIN" || sql === "COMMIT") return { rowCount: 0, rows: [] };
      if (sql.includes("SELECT d.id,d.assignment_id,d.scope,d.delivery_scope")) return { rowCount: 1, rows: [{
        id: source, assignment_id: assignment, scope: "full", delivery_scope: "listening",
        parent_attempt_id: null, status: "completed", code: "ets-toefl-pbt-2005-05-listening",
      }] };
      if (sql.includes("SELECT d.*,r.status AS resource_status")) return { rowCount: 1, rows: [{
        id: source, resource_id: "55555555-5555-4555-8555-555555555555", assignment_id: assignment,
        actor_id: actor, scope: "full", delivery_scope: "listening", parent_attempt_id: null,
        package_version: 1, resource_version: 1, revision_code: "ets-toefl-pbt-2005-05-listening", resource_status: "published", assignment_delivery_scope: "listening",
        assigned_listening_mode: "autoplay", assigned_show_question_text: true,
      }] };
      if (sql.includes("SELECT result_data FROM protefl_diagnostic_result")) return { rowCount: 1, rows: [{ result_data: {
        review: [
          { section: "listening", question: 1, correct: true },
          { section: "listening", question: 2, correct: false },
          { section: "listening", question: 3, correct: false },
        ],
      } }] };
      if (sql.includes("scope=$3") && sql.includes("status='in_progress'")) return { rowCount: 0, rows: [] };
      if (sql.includes("max(attempt_number)")) return { rowCount: 1, rows: [{ number: 1 }] };
      if (sql.includes("max(section_retake_number)")) return { rowCount: 1, rows: [{ number: 0 }] };
      if (sql.includes("INSERT INTO protefl_diagnostic_attempt")) return { rowCount: 1, rows: [{ id: retake }] };
      return { rowCount: 0, rows: [] };
    });

    await expect(startSectionRetake(actor, assignment, source, "listening")).resolves.toEqual({ attemptId: retake, resumed: false });

    const parentLookup = clientQuery.mock.calls.find(([sql]) => String(sql).includes("assignment_delivery_scope"));
    expect(parentLookup?.[0]).toContain("d.scope='full' AND d.delivery_scope=$3 AND d.parent_attempt_id IS NULL AND a.delivery_scope=$3");
    const insert = clientQuery.mock.calls.find(([sql]) => String(sql).includes("INSERT INTO protefl_diagnostic_attempt"));
    expect(insert?.[1]).toContain(JSON.stringify([2, 3]));
    expect(insert?.[1]).toContain("listening");
    expect(insert?.[1]?.[11]).toBe(source);
    expect(clientQuery).toHaveBeenCalledWith("COMMIT");
  });

  it("returns every active attempt for a learner assignment instead of picking one child", async () => {
    poolQuery.mockResolvedValueOnce({ rowCount: 2, rows: [
      { id: source, attempt_number: 2, status: "in_progress", scope: "structure", delivery_scope: "full", parent_attempt_id: "root", section_retake_number: 1, current_section: "structure", created_at: new Date("2026-11-15T01:00:00Z"), completed_at: null },
      { id: retake, attempt_number: 3, status: "in_progress", scope: "reading", delivery_scope: "full", parent_attempt_id: "root", section_retake_number: 1, current_section: "reading", created_at: new Date("2026-11-15T01:01:00Z"), completed_at: null },
    ] });

    await expect(diagnosticWorkspace(actor, assignment)).resolves.toEqual([
      expect.objectContaining({ id: source, scope: "structure", currentSection: "structure" }),
      expect.objectContaining({ id: retake, scope: "reading", currentSection: "reading" }),
    ]);
    expect(poolQuery.mock.calls[0]?.[0]).toContain("d.status='in_progress'");
    expect(poolQuery.mock.calls[0]?.[0]).toContain("d.archived_at IS NULL");
  });

  it("returns complete grouped transcript context only through teacher review", async () => {
    poolQuery.mockResolvedValueOnce({ rowCount: 1, rows: [{
      id: source,
      code: "ets-volume3-practice-test-a",
      package_version: 1,
      status: "completed",
      archived_at: null,
      selected_questions: null,
      result_data: { review: [{ section: "listening", question: 42, selected: "A", correctAnswer: "C", correct: false }] },
    }] });

    const item = await teacherDiagnosticReviewItem("staff", "teacher", resource, actor, source, "listening", "42");

    expect(item).toMatchObject({
      section: "listening",
      transcript: {
        groupType: "talk",
        questions: [42, 46],
        questionCue: expect.any(String),
        source: { kind: "published-script" },
      },
    });
    expect(item?.transcript).toBeDefined();
    expect(item!.transcript!.segments.length).toBeGreaterThan(0);
    expect(item!.transcript!.segments.map((segment) => segment.text).join(" ")).toContain("Mesopotamian");
    expect(poolQuery.mock.calls[0]?.[0]).toContain("$5='admin' OR a.assigned_by=$4");
  });
});
