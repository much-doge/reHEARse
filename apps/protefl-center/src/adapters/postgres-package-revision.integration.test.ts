import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

const { getPool, currentUser } = vi.hoisted(() => ({ getPool: vi.fn(), currentUser: vi.fn() }));
vi.mock("@/adapters/db/client", () => ({ getPool }));
vi.mock("@/lib/session", () => ({ currentUser, requireUser: currentUser }));

import { diagnosticAssignment, diagnosticAudioCode, diagnosticListeningTiming, protectedDiagnosticItem, startOrResumeDiagnostic, restartCandidateDiagnosticSection, teacherDiagnosticReviewItem } from "./postgres-diagnostic";
import { assignedResources } from "./postgres-resources";
import { AssignedResources } from "@/components/test-center/resources";
import DiagnosticTestPage from "@/app/test-center/diagnostic/[packageCode]/page";
import { POST as attemptPost } from "@/app/api/test-center/diagnostic/attempt/[packageCode]/route";
import { GET as runGet } from "@/app/api/test-center/diagnostic/run/[attemptId]/route";

// Opt-in: point at PGlite's ESM entry point. No database URL is accepted.
const postgresModule = process.env.LFL170_PGLITE_MODULE;
const original = "toefl-exercise-package-2";
const reviewed = "toefl-exercise-package-2-reviewed";
const corrected = "toefl-exercise-package-2-v3";

it.skipIf(!postgresModule)("recovers existing Package 2 grants without changing attempts or enabling new legacy grants", async () => {
  const { PGlite } = await import(postgresModule!);
  const db = new PGlite();
  const query = async (sql: string, args: unknown[] = []) => {
    const result = await db.query(sql, args);
    return { ...result, rowCount: result.affectedRows ?? result.rows.length };
  };
  getPool.mockReturnValue({ query, connect: async () => ({ query, release() {} }) });
  try {
    for (const file of (await readdir("migrations")).sort().filter(file => /^0[0-5][0-9]_.*\.sql$/.test(file))) {
      await db.exec(await readFile(`migrations/${file}`, "utf8"));
    }
    const grant = async (code: string, actor: string) => (await query(
      `INSERT INTO protefl_resource_assignment(resource_id,actor_id,assignment_kind,delivery_scope)
       SELECT id,$2,'historical','full' FROM protefl_resource WHERE code=$1 RETURNING id`, [code, actor],
    )).rows[0].id as string;
    const eligible = randomUUID(), active = randomUUID(), v3Candidate = randomUUID(), revoked = randomUUID(), completed = randomUUID();
    const oldAssignment = await grant(reviewed, eligible);
    const activeAssignment = await grant(reviewed, active);
    const v3Assignment = await grant(corrected, v3Candidate);
    const revokedAssignment = await grant(reviewed, revoked);
    const completedAssignment = await grant(reviewed, completed);
    await query("UPDATE protefl_resource_assignment SET assignment_title='miko - beta 1' WHERE id=$1", [completedAssignment]);
    await query("UPDATE protefl_resource_assignment SET revoked_at=now() WHERE id=$1", [revokedAssignment]);
    const seedAttempt = async (code: string, version: number, actor: string, assignmentId: string) => (await query(
      `INSERT INTO protefl_diagnostic_attempt(resource_id,actor_id,assignment_id,attempt_number,is_primary,package_version,
        content_hash,answer_key_hash,score_table_hash,timing_map_hash,listening_mode,listening_started_at,show_listening_question_text)
       SELECT id,$2,$3,1,true,$4,repeat('a',64),repeat('b',64),repeat('c',64),repeat('d',64),'autoplay',now(),true
       FROM protefl_resource WHERE code=$1 RETURNING id`, [code, actor, assignmentId, version],
    )).rows[0].id as string;
    const activeAttempt = await seedAttempt(reviewed, 2, active, activeAssignment);
    const v3Attempt = await seedAttempt(corrected, 3, v3Candidate, v3Assignment);
    const completedAttempt = await seedAttempt(reviewed, 2, completed, completedAssignment);
    await query("UPDATE protefl_diagnostic_attempt SET status='completed',current_section='completed',completed_at=now() WHERE id=$1", [completedAttempt]);
    const priorResult = { review: [{ section: "listening", question: 27, selected: "A", correctAnswer: "B", correct: false }] };
    await query("INSERT INTO protefl_diagnostic_result(attempt_id,is_primary,result_version,package_version,result_data) VALUES($1,true,'fixture.v2',2,$2)", [completedAttempt, priorResult]);
    const assignmentsBefore = (await query("SELECT * FROM protefl_resource_assignment ORDER BY id")).rows;
    const attemptsBefore = (await query("SELECT * FROM protefl_diagnostic_attempt ORDER BY id")).rows;
    const migration = (await readdir("migrations")).find(file => file.startsWith("060_"));
    if (migration) await db.exec(await readFile(`migrations/${migration}`, "utf8"));
    expect((await query("SELECT code FROM protefl_resource WHERE code=ANY($1::text[]) AND status='published'", [[original, reviewed, corrected]])).rows).toEqual([{ code: original }]);
    expect((await query("SELECT * FROM protefl_resource_assignment ORDER BY id")).rows).toEqual(assignmentsBefore);
    expect((await query("SELECT * FROM protefl_diagnostic_attempt ORDER BY id")).rows).toEqual(attemptsBefore);
    expect(await assignedResources(eligible)).toMatchObject([{ assignmentId: oldAssignment, code: reviewed, version: 3 }]);
    expect(await diagnosticAssignment(eligible, oldAssignment, reviewed)).toMatchObject({ id: oldAssignment, revisionCode: corrected, version: 3 });
    expect(await diagnosticAssignment(eligible, oldAssignment, original)).toMatchObject({ id: oldAssignment });
    expect(await diagnosticAssignment(revoked, revokedAssignment, reviewed)).toBeNull();
    expect(await diagnosticAssignment(active, oldAssignment, reviewed)).toBeNull();
    expect(await startOrResumeDiagnostic(active, activeAssignment, reviewed)).toEqual({ attemptId: activeAttempt, resumed: true });
    expect(await startOrResumeDiagnostic(v3Candidate, v3Assignment, corrected)).toEqual({ attemptId: v3Attempt, resumed: true });
    expect(await diagnosticAudioCode(active, activeAttempt)).toBe(reviewed);
    expect(await diagnosticAudioCode(v3Candidate, v3Attempt)).toBe(corrected);
    currentUser.mockResolvedValue({ id: active, role: "learner" });
    const inProgress = await runGet(new Request("http://localhost"), { params: Promise.resolve({ attemptId: activeAttempt }) });
    expect(await inProgress.json()).toMatchObject({ state: { id: activeAttempt, packageVersion: 2, delivery: { timing: await diagnosticListeningTiming(reviewed) } } });
    currentUser.mockResolvedValue({ id: completed, role: "learner" });
    const card = renderToStaticMarkup(createElement(AssignedResources, { resources: await assignedResources(completed), canManage: false }));
    expect(card).toContain("miko - beta 1");
    expect(card).toContain("Your previous attempt is available to continue or review.");
    const cardHref = card.match(/href="([^"]+\?assignment=[^"]+)"/)?.[1];
    expect(cardHref).toBe(`/test-center/diagnostic/${reviewed}?assignment=${completedAssignment}`);
    const cardUrl = new URL(cardHref!, "http://localhost:3000");
    const params = Promise.resolve({ packageCode: cardUrl.pathname.split("/").at(-1)! });
    const page = await DiagnosticTestPage({ params, searchParams: Promise.resolve({ assignment: cardUrl.searchParams.get("assignment")! }) });
    const workspace = page.props.children[1].props;
    expect(workspace.initial).toMatchObject({ id: completedAttempt, packageVersion: 2, status: "completed", result: { review: [{ question: 27, correct: false }] } });
    const priorRun = await runGet(new Request(cardUrl), { params: Promise.resolve({ attemptId: completedAttempt }) });
    expect(priorRun.status).toBe(200);
    expect(await priorRun.json()).toMatchObject({ state: { id: completedAttempt, packageVersion: 2 } });
    const requestRetake = (action: string) => attemptPost(new Request(new URL(`/api/test-center/diagnostic/attempt/${reviewed}`, cardUrl), {
      method: "POST", headers: { "content-type": "application/json", origin: cardUrl.origin, host: cardUrl.host },
      body: JSON.stringify({ action, assignmentId: completedAssignment, sourceAttemptId: completedAttempt, section: "listening" }),
    }), { params });
    expect((await requestRetake("start")).status).toBe(409);
    const permittedRetake = await requestRetake("retake_section");
    expect(permittedRetake.status).toBe(200);
    const focused = await permittedRetake.json();
    expect(focused.resumed).toBe(false);
    expect((await query("SELECT package_version,selected_questions FROM protefl_diagnostic_attempt WHERE id=$1", [focused.attemptId])).rows)
      .toEqual([{ package_version: 3, selected_questions: [27] }]);
    expect(await (await requestRetake("retake_section")).json()).toEqual({ attemptId: focused.attemptId, resumed: true });
    expect((await query("SELECT result_data FROM protefl_diagnostic_result WHERE attempt_id=$1", [completedAttempt])).rows).toEqual([{ result_data: priorResult }]);
    const completedResource = (await diagnosticAssignment(completed, completedAssignment, reviewed))!.resourceId;
    const historicalReview = await teacherDiagnosticReviewItem(randomUUID(), "admin", completedResource, completed, completedAttempt, "listening", "27");
    expect(historicalReview?.question).toEqual(priorResult.review[0]);
    const reset = await restartCandidateDiagnosticSection(completedResource, completedAssignment, completed, completedAttempt, "reading", randomUUID(), "admin");
    expect((await query("SELECT package_version,parent_attempt_id FROM protefl_diagnostic_attempt WHERE id=$1", [reset.attemptId])).rows)
      .toEqual([{ package_version: 2, parent_attempt_id: completedAttempt }]);
    const historicalItem = await protectedDiagnosticItem(active, activeAttempt, "listening", "27");
    const started = await startOrResumeDiagnostic(eligible, oldAssignment, reviewed);
    expect(started.resumed).toBe(false);
    const currentItem = await protectedDiagnosticItem(eligible, started.attemptId, "listening", "27");
    expect(currentItem).not.toEqual(historicalItem);
    expect((await query("SELECT package_version FROM protefl_diagnostic_attempt WHERE id=$1", [started.attemptId])).rows).toEqual([{ package_version: 3 }]);
    expect(await startOrResumeDiagnostic(eligible, oldAssignment, reviewed)).toEqual({ attemptId: started.attemptId, resumed: true });
    expect((await query("SELECT * FROM protefl_resource_assignment ORDER BY id")).rows).toEqual(assignmentsBefore);
  } finally {
    await db.close();
  }
}, 60_000);
