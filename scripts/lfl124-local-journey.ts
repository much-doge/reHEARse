import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { getPool } from "../src/adapters/db/client";
import { hashPassword } from "../src/adapters/identity/password";
import { createSession } from "../src/adapters/identity/auth-service";
import { issueResourceInvite, claimResource, setResourceStatus } from "../apps/protefl-center/src/adapters/postgres-resources";
import { startOrResumeDiagnostic, applyDiagnosticAction, diagnosticAttemptState, protectedDiagnosticItem, startSectionRetake, restartCandidateDiagnosticSection, diagnosticWorkspace, teacherDiagnosticReviewItem, type DiagnosticAction } from "../apps/protefl-center/src/adapters/postgres-diagnostic";

const url = new URL(process.env.DATABASE_URL ?? "http://invalid");
assert.equal(url.hostname, "127.0.0.1"); assert.equal(url.port, "15464"); assert.equal(url.pathname, "/rehearse_lfl124");
const db = getPool();
const code = "toefl-exercise-package-1";
type Section = "listening" | "structure" | "reading";
type Choice = "A" | "B" | "C" | "D";
const sections: Section[] = ["listening", "structure", "reading"];
const keys = JSON.parse(await readFile("apps/protefl-center/content/toefl-exercise-package-1-v1/metadata/answer-key-exercise-v1.json", "utf8")).sections as Record<Section, Choice[]>;
const timeline = JSON.parse(await readFile("apps/protefl-center/content/toefl-exercise-package-1-v1/metadata/listening-pauses-v1.json", "utf8")) as { pauses: Array<{ answerWindowStartMs: number }> };
const run = randomBytes(5).toString("hex"); const password = `Local-${randomBytes(20).toString("hex")}`;
const actors: Record<string,string> = {};
const results: string[] = [];
const snapshots: Record<string,string> = {};
async function action(actor: string, id: string, body: Omit<DiagnosticAction,"requestId">) { await applyDiagnosticAction(actor,id,{...body,requestId:randomUUID()} as DiagnosticAction); }
async function finish(id: string, wrong = false) {
  let state = await diagnosticAttemptState(actors.learner,id); assert(state);
  while (state.status !== "completed") {
    const section = state.currentSection as Section;
    assert(sections.includes(section));
    await action(actors.learner,id,{type:"begin_section"});
    const selected = state.selectedQuestions as number[] | null;
    const questions = selected ?? keys[section].map((_,i)=>i+1);
    if (section === "listening") await assert.rejects(action(actors.learner,id,{type:"finish_section"}), /listening_incomplete/);
    for (const question of questions) {
      if (section === "listening") await applyDiagnosticAction(actors.learner,id,{type:"audio_played",question,positionMs:timeline.pauses[question-1].answerWindowStartMs,requestId:randomUUID()});
      const key = keys[section][question-1]; const choice = wrong && question===1 ? key==="A"?"B":"A" : key;
      const requestId = randomUUID();
      const body: DiagnosticAction = {type:"answer",section,question,choice,requestId};
      await applyDiagnosticAction(actors.learner,id,body);
      if (question===questions[0]) await applyDiagnosticAction(actors.learner,id,body);
    }
    await action(actors.learner,id,{type:section==="reading"?"submit":"finish_section"});
    state=await diagnosticAttemptState(actors.learner,id); assert(state);
  }
  assert.equal(state.status,"completed"); return state;
}
try {
  for (const role of ["teacher","learner","outsider","admin"]) {
    const row=await db.query("INSERT INTO app_user(email,display_name,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id", [`lfl124-${role}-${run}@example.invalid`,`LFL124 ${role}`,await hashPassword(password),role==="teacher"?"teacher":role==="admin"?"admin":"learner"]);
    actors[role]=String(row.rows[0].id);
  }
  const resource=String((await db.query("SELECT id FROM protefl_resource WHERE code=$1 AND version=1",[code])).rows[0].id);
  await setResourceStatus(resource,"published",actors.admin,"admin");
  const assignments: Record<string,string>={};
  for (const scope of ["full",...sections] as const) {
    const invite=await issueResourceInvite(resource,actors.teacher,"teacher",`LFL124 ${scope}`,"question_click",false,scope);
    await claimResource(actors.learner,invite.code);
    assignments[scope]=String((await db.query("SELECT id FROM protefl_resource_assignment WHERE resource_id=$1 AND actor_id=$2 AND delivery_scope=$3 ORDER BY assigned_at DESC LIMIT 1",[resource,actors.learner,scope])).rows[0].id);
    const started=await startOrResumeDiagnostic(actors.learner,assignments[scope],code);
    assert.equal((await startOrResumeDiagnostic(actors.learner,assignments[scope],code)).attemptId,started.attemptId);
    assert.equal(await protectedDiagnosticItem(actors.outsider,started.attemptId,"listening","1"),null);
    if (scope==="full") {
      const item=await protectedDiagnosticItem(actors.learner,started.attemptId,"listening","1"); assert(item);
      assert.equal("prompt" in item.item ? item.item.prompt : undefined,"");
      assert(!JSON.stringify(item).includes("correctAnswer"));
      assert.equal(await protectedDiagnosticItem(actors.learner,started.attemptId,"reading","1"),null);
    }
    await finish(started.attemptId,true);
    snapshots[scope]=started.attemptId;
    const original=(await db.query("SELECT result_data::text AS data FROM protefl_diagnostic_result WHERE attempt_id=$1",[started.attemptId])).rows[0].data;
    for (const section of scope==="full"?sections:[scope]) {
      const retry1=await startSectionRetake(actors.learner,assignments[scope],started.attemptId,section);
      assert.deepEqual((await diagnosticAttemptState(actors.learner,retry1.attemptId))?.selectedQuestions,[1]);
      await finish(retry1.attemptId,true);
      const retry2=await startSectionRetake(actors.learner,assignments[scope],retry1.attemptId,section);
      await finish(retry2.attemptId);
      await assert.rejects(startSectionRetake(actors.learner,assignments[scope],retry2.attemptId,section),/no_missed_questions/);
    }
    const resets=[];
    for (const section of scope==="full"?sections:[scope]) {
      const reset=await restartCandidateDiagnosticSection(resource,assignments[scope],actors.learner,started.attemptId,section,actors.teacher,"teacher");
      const duplicate=await restartCandidateDiagnosticSection(resource,assignments[scope],actors.learner,started.attemptId,section,actors.teacher,"teacher");
      assert.equal(reset.attemptId,duplicate.attemptId);resets.push(reset);
    }
    const workspace=await diagnosticWorkspace(actors.learner,assignments[scope]);assert(workspace);
    for (const reset of resets) await finish(reset.attemptId);
    assert.equal((await db.query("SELECT result_data::text AS data FROM protefl_diagnostic_result WHERE attempt_id=$1",[started.attemptId])).rows[0].data,original);
    const retake=await startOrResumeDiagnostic(actors.learner,assignments[scope],code,true);await finish(retake.attemptId);
    if(scope==="full") {
      const review=await teacherDiagnosticReviewItem(actors.teacher,"teacher",resource,actors.learner,started.attemptId,"structure","16");assert(review);
      await writeFile('.secrets/lfl124-structure-review.json',JSON.stringify(review),{mode:0o600});
    }
    results.push(`${scope}: completion, repeat retry, zero-missed gate, section reset, duplicate reset, immutable original result, whole retake passed`);
  }
  const sessions={teacher:await createSession(actors.teacher),learner:await createSession(actors.learner)};
  await writeFile('.secrets/lfl124-journey.json',JSON.stringify({actors,assignments,snapshots,sessions,password,run,results},null,2),{mode:0o600});
  console.log(JSON.stringify({passed:results,counts:(await db.query("SELECT (SELECT count(*) FROM protefl_diagnostic_attempt) AS attempts,(SELECT count(*) FROM protefl_diagnostic_result) AS results")).rows[0]}));
} finally { await db.end(); }
