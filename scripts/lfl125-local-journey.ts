/** Guarded synthetic-clock PostgreSQL acceptance; never run against production. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { getPool } from "../src/adapters/db/client";
import { hashPassword } from "../src/adapters/identity/password";
import { createSession } from "../src/adapters/identity/auth-service";
import { issueResourceInvite, claimResource, setResourceStatus } from "../apps/protefl-center/src/adapters/postgres-resources";
import { applyDiagnosticAction, diagnosticAttemptState, diagnosticListeningTiming, setDiagnosticPauseSetting, startOrResumeDiagnostic, startSectionRetake, updateDiagnosticPlayback } from "../apps/protefl-center/src/adapters/postgres-diagnostic";
import { PLAYBACK_CONTRACT, type PlaybackCommand, type PlaybackSession } from "../apps/protefl-center/src/application/listening-session";
const url = new URL(process.env.DATABASE_URL!);
assert.equal(url.hostname,"127.0.0.1"); assert.equal(url.port,"15464"); assert.equal(url.pathname,"/rehearse_lfl124");
const db=getPool(), run=randomUUID(), actors:Record<string,string>={}, tests:string[]=[];
const fixtures:Record<string,unknown>={};
try {
  const password="Local-Recovery-125!";
  for (const role of ["admin","teacher","learner","outsider"]) {
    actors[role]=(await db.query("INSERT INTO app_user(email,display_name,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id",[`lfl125-${role}-${run}@example.invalid`,`Local recovery ${role}`,await hashPassword(password),role==="outsider"?"learner":role])).rows[0].id;
  }
  await assert.rejects(setDiagnosticPauseSetting(actors.teacher,false),/admin_required/);
  const resource=async(code:string)=>String((await db.query("SELECT id FROM protefl_resource WHERE code=$1",[code])).rows[0].id);
  async function setup(code:string,mode:"autoplay"|"question_click") {
    const r=await resource(code);await setResourceStatus(r,"published",actors.admin,"admin");
    const invite=await issueResourceInvite(r,actors.teacher,"teacher","Local recovery "+mode,mode,false,"listening"); await claimResource(actors.learner,invite.code);
    const assignment=(await db.query("SELECT id FROM protefl_resource_assignment WHERE resource_id=$1 AND actor_id=$2 ORDER BY assigned_at DESC LIMIT 1",[r,actors.learner])).rows[0].id;
    const id=(await startOrResumeDiagnostic(actors.learner,assignment,code)).attemptId;
    await applyDiagnosticAction(actors.learner,id,{type:"begin_section",requestId:randomUUID()});
    const owner=randomUUID();let state:PlaybackSession;
    const command=(type:PlaybackCommand["type"],extra:Partial<PlaybackCommand>={})=>({contract:PLAYBACK_CONTRACT,requestId:randomUUID(),owner,revision:state?.revision??0,type,...extra});
    async function send(type:PlaybackCommand["type"],extra:Partial<PlaybackCommand>={},elapsed=0) {
      if(elapsed) await db.query("UPDATE protefl_diagnostic_playback SET session_data=jsonb_set(session_data,'{updatedAt}',to_jsonb((extract(epoch from clock_timestamp())*1000)::bigint-$2::bigint)) WHERE attempt_id=$1",[id,elapsed]);
      state=await updateDiagnosticPlayback(actors.learner,id,command(type,extra));return state;
    }
    state=await send("claim");
    return {id,owner,send,command,get state(){return state;},assignment};
  }
  // Pin disabled controls at Begin; changing global preference never rewrites an attempt.
  await setDiagnosticPauseSetting(actors.admin,false);
  const pinned=await setup("toefl-exercise-package-1","autoplay");
  await setDiagnosticPauseSetting(actors.admin,true);
  assert.equal((await diagnosticAttemptState(actors.learner,pinned.id))!.playbackPauseEnabled,false);
  await pinned.send("play"); await assert.rejects(pinned.send("pause",{reason:"user"}),/playback_pause_disabled/);
  await pinned.send("pause",{reason:"interruption"});tests.push("admin-only pause toggle pinned; interruption resume allowed");
  for(const code of ["toefl-exercise-package-1","ets-volume1-practice-test-a","ets-volume3-practice-test-a","ets-toefl-pbt-2005-05-listening"]) {
    const timing=await diagnosticListeningTiming(code);
    const h=await setup(code,"autoplay");
    assert.equal((await diagnosticAttemptState(actors.learner,h.id))!.listeningRecoveryPolicy,"checkpoint-v1");
    await assert.rejects(updateDiagnosticPlayback(actors.outsider,h.id,h.command("claim")),/attempt_unavailable/);
    await h.send("play");
    await assert.rejects(h.send("tick",{positionMs:90_000}),/playback_invalid/);
    const c=h.command("tick",{positionMs:1000});
    await db.query("UPDATE protefl_diagnostic_playback SET session_data=jsonb_set(session_data,'{updatedAt}',to_jsonb((extract(epoch from clock_timestamp())*1000)::bigint-1000)) WHERE attempt_id=$1",[h.id]);
    const first=await updateDiagnosticPlayback(actors.learner,h.id,c);
    assert.deepEqual(await updateDiagnosticPlayback(actors.learner,h.id,c),first);
    await assert.rejects(updateDiagnosticPlayback(actors.learner,h.id,{...c,positionMs:1200}),/playback_conflict/);
    await h.send("claim"); // reclaims accepted state after lost response
    assert.equal(h.state.positionMs,1000);
    await assert.rejects(h.send("tick",{revision:0}),/playback_conflict/);
    const otherOwner=randomUUID();await h.send("takeover",{owner:otherOwner});
    await assert.rejects(h.send("tick"),/playback_owned/);await h.send("takeover");
    await h.send("play");
    const q=timing.questions[0];
    // Synthetic clock advances actual source map without waiting for a 30-minute recording.
    for(let position=3000;position<q.answerWindowStartMs;position+=2000) await h.send("tick",{positionMs:position},2000);
    let p=h.state.positionMs;
    while(p<q.answerWindowStartMs+4000){p=Math.min(q.answerWindowStartMs+4000,p+1500);await h.send("tick",{positionMs:p},2000);}
    assert.equal(h.state.question,1);assert.equal(h.state.phase,"answer");
    await applyDiagnosticAction(actors.learner,h.id,{type:"answer",section:"listening",question:1,choice:"A",playbackOwner:h.owner,requestId:randomUUID()});
    const before=h.state.remainingMs;await h.send("pause",{reason:"user",positionMs:h.state.positionMs});
    await h.send("claim",{},90_000);assert.equal(h.state.remainingMs,before);
    await h.send("play");
    // Save a few more seconds, lose the heartbeat lease, then restore from the server.
    await h.send("tick",{positionMs:h.state.positionMs+1500},1500);
    const saved=h.state.positionMs;
    await assert.rejects(h.send("tick",{positionMs:saved+8000},8000),/playback_expired/);
    await h.send("claim");assert.equal(h.state.positionMs,saved);
    const restored=await diagnosticAttemptState(actors.learner,h.id);assert.equal((restored!.playback as PlaybackSession).positionMs,saved);assert.equal((restored!.answers as Record<string,string>)["listening:1"],"A");
    await assert.rejects(applyDiagnosticAction(actors.learner,h.id,{type:"finish_section",requestId:randomUUID()}),/listening_incomplete/);
    tests.push(code+": ownership, idempotency, jump denial, window pause, expired lease, saved-answer restore");
    if(code==="toefl-exercise-package-1") fixtures.autoplay={id:h.id,assignment:h.assignment,owner:h.owner};
    const click=await setup(code,"question_click");
    await click.send("segment",{question:31,withContext:true});const segment=timing.questions.find(x=>x.question===31)!;
    assert.equal(click.state.positionMs,segment.contextStartMs);await click.send("play");
    for(let p=click.state.positionMs;p<segment.questionAudioEndMs;){p=Math.min(segment.questionAudioEndMs,p+2000);await click.send("tick",{positionMs:p},2000);}
    assert(click.state.heard.includes(31));await click.send("claim",{},60_000);assert.equal(click.state.question,31);assert.equal(click.state.positionMs,segment.questionAudioEndMs);
    await applyDiagnosticAction(actors.learner,click.id,{type:"answer",section:"listening",question:31,choice:"B",playbackOwner:click.owner,requestId:randomUUID()});
    tests.push(code+": question-click B context/end/question restored with answer access");
    if(code==="toefl-exercise-package-1") fixtures.questionClick={id:click.id,assignment:click.assignment};
  }
  // Synthetic completion fixture: this is API/result compatibility, not a claim of listening.
  const parent=(fixtures.autoplay as {id:string}).id;
  const playback=(await db.query("SELECT session_data FROM protefl_diagnostic_playback WHERE attempt_id=$1",[parent])).rows[0].session_data as PlaybackSession;
  playback.heard=Array.from({length:50},(_,i)=>i+1); playback.phase="completed"; playback.playing=false;
  await db.query("UPDATE protefl_diagnostic_playback SET session_data=$2 WHERE attempt_id=$1",[parent,playback]);
  for(const question of playback.heard) await db.query("INSERT INTO protefl_diagnostic_event(attempt_id,event_type,section,question_number,event_data,idempotency_key) VALUES($1,'audio_played','listening',$2,'{}',$3)",[parent,question,randomUUID()]);
  const finishRequest={type:"finish_section" as const,requestId:randomUUID()};
  await applyDiagnosticAction(actors.learner,parent,finishRequest);
  await applyDiagnosticAction(actors.learner,parent,finishRequest); // accepted final retry after completion
  const resultBefore=JSON.stringify((await diagnosticAttemptState(actors.learner,parent))!.sectionAssignmentResult);
  const child=(await startSectionRetake(actors.learner,(fixtures.autoplay as {assignment:string}).assignment,parent,"listening")).attemptId;
  await applyDiagnosticAction(actors.learner,child,{type:"begin_section",requestId:randomUUID()});
  const owner=randomUUID();let cursor:PlaybackSession;
  const send=async(type:PlaybackCommand["type"],positionMs?:number,elapsed=0)=>{
    if(elapsed)await db.query("UPDATE protefl_diagnostic_playback SET session_data=jsonb_set(session_data,'{updatedAt}',to_jsonb((extract(epoch from clock_timestamp())*1000)::bigint-$2::bigint)) WHERE attempt_id=$1",[child,elapsed]);
    cursor=await updateDiagnosticPlayback(actors.learner,child,{contract:PLAYBACK_CONTRACT,requestId:randomUUID(),owner,revision:cursor?.revision??0,type,positionMs});return cursor;
  };
  cursor=await send("claim");await send("play");
  const firstQuestion=cursor.question;
  for(let p=cursor.positionMs;cursor.phase==="audio";){p=Math.min(cursor.endMs,p+2000);await send("tick",p,2000);}
  assert.equal(cursor.phase,"answer");await send("tick",cursor.positionMs,2000);await send("pause");
  const remaining=cursor.remainingMs;await send("claim",undefined,60_000);assert.equal(cursor.remainingMs,remaining);await send("play");
  while(cursor.phase==="answer")await send("tick",cursor.positionMs,2000);
  assert(cursor.closed.includes(firstQuestion));await send("play");assert.notEqual(cursor.question,firstQuestion);
  assert.equal(JSON.stringify((await diagnosticAttemptState(actors.learner,parent))!.sectionAssignmentResult),resultBefore);
  tests.push("focused retry response-time recovery, next-item cursor, immutable parent and duplicate final completion");
  fixtures.focused={id:child,assignment:(fixtures.autoplay as {assignment:string}).assignment};
  const learner=await createSession(actors.learner), teacher=await createSession(actors.teacher),admin=await createSession(actors.admin);
  await writeFile(".secrets/lfl125-journey.json",JSON.stringify({actors,fixtures,sessions:{learner:learner.token,teacher:teacher.token,admin:admin.token},tests,password},null,2),{mode:0o600});
  console.log("Passed "+tests.length+" PostgreSQL scenarios across four real package maps; private browser fixtures saved.");
} finally {await db.end();}
