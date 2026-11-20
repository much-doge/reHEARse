/** Localhost-only HTTP journey; reads protected synthetic fixtures. */
import fs from'node:fs';import assert from'node:assert/strict';import{randomUUID}from'node:crypto';
const base=process.env.LFL125_TEST_ORIGIN??'http://127.0.0.1:3019';assert(['http://127.0.0.1:3019','http://127.0.0.1:3021'].includes(base),'Local fixture origin required');const f=JSON.parse(fs.readFileSync('.secrets/lfl125-journey.json'));let count=0;
const id=f.fixtures.focused.id;
const command={contract:'diagnostic-listening-playback.v1',requestId:randomUUID(),owner:randomUUID(),revision:0,type:'claim'};
async function post(path,body,role,status,origin=base){const r=await fetch(base+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(role?{Cookie:'rehearse_session='+f.sessions[role]}:{})},body:JSON.stringify(body)});assert.equal(r.status,status,`${path}: ${r.status}`);count++;return r.json();}
const path='/api/test-center/diagnostic/run/'+id+'/playback';
await post(path,command,null,401);await post(path,command,'teacher',404);await post(path,command,'learner',403,'http://foreign.invalid');
const first=await post(path,command,'learner',200),duplicate=await post(path,command,'learner',200);assert.deepEqual(duplicate,first);
await post(path,{...command,positionMs:1},'learner',409);
await post(path,{...command,requestId:randomUUID(),owner:randomUUID(),type:'tick'},'learner',409);
await post(path,{...command,requestId:randomUUID(),junk:true},'learner',400);
await post(path,{...command,requestId:randomUUID(),owner:'x'.repeat(3000)},'learner',413);
await post('/api/test-center/playback-policy',{pauseEnabled:false},'teacher',403);
await post('/api/test-center/playback-policy',{pauseEnabled:false},'learner',403);
await post('/api/test-center/playback-policy',{pauseEnabled:false},'admin',200);
await post('/api/test-center/playback-policy',{pauseEnabled:true},'admin',200);
await post('/api/test-center/playback-policy',{pauseEnabled:'yes'},'admin',400);
for(const role of ['admin','teacher']){const r=await fetch(base+'/test-center/teaching',{headers:{Cookie:'rehearse_session='+f.sessions[role]}});assert.equal(r.status,200);const html=await r.text();assert.equal(html.includes('Allow Play/Pause in Test Center'),role==='admin');count++;}
console.log(`Passed ${count} HTTP assertions: authorization, origin, duplicate acknowledgements, schemas, limits and admin-only controls.`);
