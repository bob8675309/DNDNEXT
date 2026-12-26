// P1.3 independent readback of existing local signed reaction fixtures.
// No mutation; controlled roll/stats, not a universal gameplay/lock proof.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { projectVitalityShadow } from "./lib/vitalityShadow.mjs";

const pins = {
  "scripts/fixtures/p1_3_unarmed_reaction_attack_research_pg17.sql": "bef16ebbf3328119280573b42deecc5f86fa3415",
  "scripts/fixtures/p1_3_reaction_attack_damage_live_pg17.sql": "f70585c121d55211945e42034d60d623f610a699",
  "scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql": "a68db51080e97da134b1985fb2a14b03323ad94d",
  "scripts/fixtures/p1_3_turn_move_reaction_guarded_pg17.sql": "cf7914e95a1b9b36243689426c86cfb4fc12e7bd",
  "scripts/fixtures/p1_3_guarded_replay_candidate_pg17.sql": "8c4fc561b79910de0c9335e9f09bda999a7fee3c",
  "scripts/test_p1_3_unarmed_reaction_attack_local_jwt.mjs": "563ab0bf9dc9bd82e3ceed316b2544035326ebcc",
  "scripts/test_p1_3_turn_move_reaction_local_jwt.mjs": "a3cef4efadf826c765c8032497e7953e50dfebe5",
  "scripts/fixtures/p1_3_opportunity_attack_live_source_pg16.sql": "62c76b301aa8cffa0a01dff71124f24fc78cea72",
  "scripts/fixtures/p1_3_opportunity_attack_setup_pg16.sql": "8c6a15a769782ba5e9ba57d5221c64e60bc14551",
  "scripts/fixtures/p1_3_opportunity_attack_race_pg16.sh": "437553317cfcb4e7a2d3476c0bbcab90359b1557"
};
const id = n => "00000000-0000-0000-0000-" + String(n).padStart(12,"0");
function verifyPins(){
 for(const [p,h] of Object.entries(pins)){
   const b=readFileSync(p);
   assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),h,p);
 }
 console.log("PASS ten exact original-main P1.3 reaction source and fixture identities");
}
function verifyRows(rows){
 assert.ok(Array.isArray(rows));
 assert.deepEqual(rows.map(r=>r.windowId),Array.from({length:8},(_,i)=>id(5120+i*10)));
 const ids=new Set();
 for(let i=0;i<rows.length;i++){
   const r=rows[i],n=i+12,mover=id(1000+10*n),reactor=id(1001+10*n);
   assert.equal(r.encounterId,id(900+n));assert.equal(r.moverId,mover);assert.equal(r.reactorId,reactor);
   assert.equal(r.active,mover);assert.equal(r.moverAction,true);assert.equal(r.reactorAction,true);
   assert.equal(r.moverQ,0);assert.equal(r.moverR,0);assert.equal(r.maxHp,20);
   assert.equal(r.hidden,n===14);
   const pending=n===13||n===14;
   assert.equal(r.status,pending?"pending":"resolved");
   assert.equal(r.version,pending?0:1);
   assert.equal(r.legacy.length,pending?0:1);
   assert.equal(r.guarded.length,pending?0:1);
   assert.equal(r.logs.length,pending?0:1);
   if(pending){
     assert.equal(r.result,null);assert.equal(r.choice,null);
     assert.equal(r.hp,20);assert.equal(r.tempHp,0);assert.equal(r.defeated,false);
     assert.equal(r.reactionAvailable,n===14);
     continue;
   }
   assert.ok(r.choice==="attack"||(n===17&&r.choice==="pass"));
   const result=r.result,legacy=r.legacy[0],guard=r.guarded[0],log=r.logs[0];
   assert.equal(typeof result.requestId,"string");assert.match(result.requestId,/^[0-9a-f-]{36}$/i);
   assert.ok(!ids.has(result.requestId));ids.add(result.requestId);
   assert.equal(result.windowId,r.windowId);assert.equal(result.choice,r.choice);
   assert.equal(legacy.requestId,result.requestId);assert.equal(guard.requestId,result.requestId);
   assert.equal(legacy.actor,reactor);assert.equal(guard.actor,reactor);
   assert.equal(legacy.family,"reaction");assert.equal(guard.family,"reaction");
   assert.ok(legacy.requestedBy);assert.equal(legacy.requestedBy,guard.requestedBy);
   assert.deepEqual(guard.intent,{family:"reaction",version:"candidate-v1",windowId:r.windowId,choice:r.choice,weaponInstanceId:null});
   assert.deepEqual(legacy.result,result);assert.deepEqual(guard.result,result);assert.deepEqual(log.detail,result);
   assert.equal(log.actor,reactor);assert.equal(log.target,mover);
   assert.equal(log.event,r.choice==="attack"?"opportunity_attack":"reaction_pass");
   assert.equal(result.reactionSpent,r.choice==="attack");assert.equal(r.reactionAvailable,r.choice==="pass");
   let expected={id:mover,hp:20,maxHp:20,tempHp:0,defeated:false};
   if(r.choice==="pass")assert.equal(result.attack,null);
   else {
     const a=result.attack,d=a.damage;
     assert.equal(a.reactorId,reactor);assert.equal(a.moverId,mover);assert.equal(a.inventoryItemId,null);
     assert.equal(a.roll,15);assert.equal(a.total,20);assert.equal(a.hit,true);assert.equal(a.critical,false);
     assert.equal(a.rawDamage,4);assert.equal(a.damageType,"bludgeoning");
     assert.equal(d.targetId,mover);assert.equal(d.damageType,"bludgeoning");assert.equal(d.rawDamage,4);
     assert.equal(d.resistant,n===18);assert.equal(d.immune,n===19);assert.equal(d.vulnerable,false);
     assert.equal(d.equipmentResistance,false);assert.equal(d.flatReductionAvailable,0);assert.deepEqual(d.mitigationSources,[]);
     const p=projectVitalityShadow(expected,{kind:"damage",amount:4,damageType:"bludgeoning",mitigation:{
       damageType:"bludgeoning",resistant:n===18,equipmentResistance:false,immune:n===19,vulnerable:false,flatReduction:0}});
     assert.deepEqual([d.damageAfterResistance,d.flatReductionApplied,d.damageAfterFlatReduction,d.damage],[p.result.afterResistance,p.result.flatApplied,p.result.afterFlat,p.result.damage]);
     assert.deepEqual([d.targetHp,d.targetTempHp,d.defeated],[p.state.hp,p.state.tempHp,p.state.defeated]);
     expected=p.state;
   }
   assert.deepEqual([r.hp,r.tempHp,r.defeated],[expected.hp,expected.tempHp,expected.defeated]);
 }
 assert.equal(ids.size,6);
}
function synthetic(){
 return Array.from({length:8},(_,i)=>{
   const n=i+12,pending=n===13||n===14,choice=pending?null:n===17?"pass":"attack";
   const mover=id(1000+10*n),reactor=id(1001+10*n),windowId=id(5120+i*10),requestId=id(6000+n);
   const damage=n===18?2:n===19?0:4, hp=choice==="attack"?20-damage:20;
   const attack=choice!=="attack"?null:{reactorId:reactor,moverId:mover,inventoryItemId:null,roll:15,total:20,hit:true,critical:false,
     rawDamage:4,damageType:"bludgeoning",damage:{targetId:mover,damageType:"bludgeoning",rawDamage:4,resistant:n===18,immune:n===19,vulnerable:false,
     equipmentResistance:false,flatReductionAvailable:0,mitigationSources:[],damageAfterResistance:damage,flatReductionApplied:0,damageAfterFlatReduction:damage,damage,targetHp:hp,targetTempHp:0,defeated:false}};
   const result=pending?null:{requestId,windowId,choice,attack,reactionSpent:choice==="attack"};
   const common={requestId,actor:reactor,family:"reaction",requestedBy:id(42),result:structuredClone(result)};
   return {windowId,encounterId:id(900+n),moverId:mover,reactorId:reactor,active:mover,moverAction:true,reactorAction:true,
     moverQ:0,moverR:0,maxHp:20,hidden:n===14,status:pending?"pending":"resolved",version:pending?0:1,choice,result,hp,tempHp:0,defeated:false,
     reactionAvailable:choice==="pass"||n===14,
     legacy:pending?[]:[structuredClone(common)],guarded:pending?[]:[{...structuredClone(common),intent:{family:"reaction",version:"candidate-v1",windowId,choice,weaponInstanceId:null}}],
     logs:pending?[]:[{actor:reactor,target:mover,event:choice==="attack"?"opportunity_attack":"reaction_pass",detail:structuredClone(result)}]};
 });
}
function selfTest(){
 const rows=synthetic();verifyRows(rows);
 for(const mutate of [
  r=>r[0].legacy.push(r[0].legacy[0]),r=>r[0].guarded[0].intent.choice="pass",r=>r[0].hp++,
  r=>r[0].logs[0].detail.requestId=id(500),r=>r[1].guarded.push(r[0].guarded[0]),r=>r[0].reactionAvailable=true,
  r=>r[0].version++,r=>r[7].result.attack.damage.immune=false,r=>r[5].moverQ=-1,
  r=>r[0].guarded[0].requestedBy=id(99)
 ]){const bad=structuredClone(rows);mutate(bad);assert.throws(()=>verifyRows(bad));}
 console.log("PASS synthetic reaction receipt verifier: eight windows, ten negative controls (not signed acceptance)");
}
function signed(){
 const e=process.env;
 assert.ok(e.GITHUB_ACTIONS==="true"&&e.CI==="true"&&e.DNDNEXT_P13_LOCAL_CI_CONFIRM==="P13_DISPOSABLE_REAL_GOTRUE_ONLY"&&e.PGHOST==="127.0.0.1"&&e.PGPORT==="54322"&&e.PGDATABASE==="postgres"&&e.PGUSER==="postgres"&&e.PGPASSWORD==="postgres"&&e.DNDNEXT_P13_LOCAL_URL==="http://127.0.0.1:54321","refusing non-disposable connection");
 const q=`select coalesce(json_agg(json_build_object(
  'windowId',w.id,'encounterId',e.id,'moverId',m.id,'reactorId',a.id,'active',e.active_participant_id,
  'moverAction',m.action_available,'reactorAction',a.action_available,'moverQ',m.q,'moverR',m.r,
  'maxHp',m.max_hp,'hidden',m.is_hidden,'status',w.status,'version',e.version,'choice',w.choice,'result',w.result,
  'hp',m.current_hp,'tempHp',m.temp_hp,'defeated',m.is_defeated,'reactionAvailable',a.reaction_available,
  'legacy',(select coalesce(json_agg(json_build_object('requestId',r.request_id,'actor',r.participant_id,'family',r.command_type,'requestedBy',r.requested_by,'result',r.result)),'[]'::json) from public.encounter_command_requests r where r.encounter_id=e.id),
  'guarded',(select coalesce(json_agg(json_build_object('requestId',g.request_id,'actor',g.actor_id,'family',g.family,'requestedBy',g.requested_by,'intent',g.canonical_intent,'result',g.result)),'[]'::json) from private.p13_guarded_commands g where g.encounter_id=e.id),
  'logs',(select coalesce(json_agg(json_build_object('actor',l.actor_participant_id,'target',l.target_participant_id,'event',l.event_type,'detail',l.detail)),'[]'::json) from public.encounter_combat_log l where l.encounter_id=e.id)) order by w.id),'[]'::json)
 from public.encounter_reaction_windows w join public.encounters e on e.id=w.encounter_id
 join public.encounter_participants m on m.id=w.mover_participant_id
 join public.encounter_participants a on a.id=w.reactor_participant_id
 where w.id in (select public.p13_auth_uuid(n) from generate_series(5120,5190,10)n);`;
 const r=spawnSync("psql",["-X","-w","-h","127.0.0.1","-p","54322","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1","-qAt","-c",q],{encoding:"utf8",env:{...e,PGOPTIONS:"-c default_transaction_read_only=on"}});
 assert.equal(r.status,0,"disposable read-only reaction query failed");
 verifyRows(JSON.parse(r.stdout));
 console.log("PASS shared vitality vs genuine signed reactions: eight windows, six settlements, two denial rollbacks, legacy/typed ledger/window/log/state parity");
}
if(process.argv[2]==="--verify")verifyPins();
else if(process.argv[2]==="--self-test")selfTest();
else if(process.argv[2]==="--signed")signed();
else throw Error("Use --verify, --self-test or --signed in disposable CI");
