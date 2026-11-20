/** Local synthetic HTTP load probe. Does not play recordings or grade attempts. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { getPool } from "../src/adapters/db/client";
import { claimResource, issueResourceInvite } from "../apps/protefl-center/src/adapters/postgres-resources";
import { applyDiagnosticAction, startOrResumeDiagnostic } from "../apps/protefl-center/src/adapters/postgres-diagnostic";
const url = new URL(process.env.DATABASE_URL!);
assert.equal(url.hostname,"127.0.0.1"); assert.equal(url.port,"15464"); assert.equal(url.pathname,"/rehearse_lfl124");
const fixture=JSON.parse(await readFile(".secrets/lfl125-journey.json","utf8"));
const base="http://127.0.0.1:3021",db=getPool(),code="toefl-exercise-package-1";
const elapsed:number[]=[];
type Client={id:string;owner:string;revision:number};const clients:Client[]=[];
async function request(client:Client,type:string,positionMs=0){
 const start=performance.now();const response=await fetch(base+"/api/test-center/diagnostic/run/"+client.id+"/playback",{method:"POST",headers:{Origin:base,"Content-Type":"application/json",Cookie:"rehearse_session="+fixture.sessions.learner},body:JSON.stringify({contract:"diagnostic-listening-playback.v1",requestId:randomUUID(),owner:client.owner,revision:client.revision,type,positionMs})});
 assert.equal(response.status,200);const data=await response.json();client.revision=data.playback.revision;if(type==="tick")elapsed.push(performance.now()-start);
}
try{
 const resource=(await db.query("SELECT id FROM protefl_resource WHERE code=$1",[code])).rows[0].id;
 for(let i=0;i<30;i++){
  const invite=await issueResourceInvite(resource,fixture.actors.teacher,"teacher","Local playback load "+i,"autoplay",false,"listening");await claimResource(fixture.actors.learner,invite.code);
  const assignment=(await db.query("SELECT id FROM protefl_resource_assignment WHERE resource_id=$1 AND actor_id=$2 ORDER BY assigned_at DESC LIMIT 1",[resource,fixture.actors.learner])).rows[0].id;
  const id=(await startOrResumeDiagnostic(fixture.actors.learner,assignment,code)).attemptId;
  await applyDiagnosticAction(fixture.actors.learner,id,{type:"begin_section",requestId:randomUUID()});clients.push({id,owner:randomUUID(),revision:0});
 }
 await Promise.all(clients.map(c=>request(c,"claim")));await Promise.all(clients.map(c=>request(c,"play")));
 for(let round=1;round<=3;round++){await new Promise(resolve=>setTimeout(resolve,1500));await Promise.all(clients.map(c=>request(c,"tick",round*1500)));}
 await Promise.all(clients.map(c=>request(c,"pause",4500)));
 elapsed.sort((a,b)=>a-b);console.log(JSON.stringify({clients:30,heartbeats:elapsed.length,p50Ms:Math.round(elapsed[Math.floor(elapsed.length*.5)]),p95Ms:Math.round(elapsed[Math.floor(elapsed.length*.95)]),maxMs:Math.round(elapsed.at(-1)!),scope:"localhost production runner; synthetic positions; shared synthetic actor; no audio load"}));
}finally{await db.end();}
