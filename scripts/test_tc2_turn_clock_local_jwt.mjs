// Signed local disposable clock acceptance; no hosted access.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const e=process.env;
assert.equal(e.GITHUB_ACTIONS,"true");assert.equal(e.CI,"true");
assert.equal(e.DNDNEXT_P13_LOCAL_CI_CONFIRM,"P13_DISPOSABLE_REAL_GOTRUE_ONLY");
assert.equal(e.PGHOST,"127.0.0.1");assert.equal(e.PGPORT,"54322");assert.equal(e.PGDATABASE,"postgres");
assert.match(e.DNDNEXT_P13_LOCAL_URL||"",/^http:\/\/127\.0\.0\.1:54321\/?$/);
assert.ok(e.DNDNEXT_P13_LOCAL_ANON_KEY);
const id=n=>"00000000-0000-0000-0000-"+String(n).padStart(12,"0");
const E=id(740001),A=id(741001),B=id(741002),C=id(742001),D=id(742002);
function db(sql){
 const p=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-c",sql],{
  encoding:"utf8",timeout:15000,env:{...e,PGUSER:"postgres"}
 });
 if(p.status!==0)throw Error("Disposable SQL failed: "+p.stderr);
 return p.stdout.trim();
}
const accounts=[];
for(let i=0;i<4;i++){
 const who=createClient(e.DNDNEXT_P13_LOCAL_URL,e.DNDNEXT_P13_LOCAL_ANON_KEY,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
 });
 const email="tc2-clock-"+randomUUID()+"@example.invalid",password="TempTC2-"+randomUUID()+"-X9!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 assert.ifError((await who.auth.signInWithPassword({email,password})).error);
 const u=await who.auth.getUser(),claims=await who.auth.getClaims();
 assert.ifError(u.error);assert.ifError(claims.error);
 assert.equal(u.data.user.id,claims.data.claims.sub);assert.equal(claims.data.claims.role,"authenticated");
 accounts.push({who,uid:u.data.user.id});
}
const [gm,actor,reactor,outsider]=accounts;
assert.equal(new Set(accounts.map(a=>a.uid)).size,4);
db(`INSERT INTO public.p13_auth_admins(user_id) VALUES('${gm.uid}');
 INSERT INTO public.characters(id,name,kind) VALUES('${C}','Clock A','npc'),('${D}','Clock B','npc');
 INSERT INTO public.encounters(id,status,round,turn_index,active_participant_id,map_id)
 VALUES('${E}','active',1,0,'${A}','${id(333)}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team,action_available)
 VALUES('${A}','${E}','${C}','Clock A',20,20,false,'${actor.uid}',20,0,0,'players',true),
 ('${B}','${E}','${D}','Clock B',20,20,false,'${reactor.uid}',10,1,0,'enemy',true);
 INSERT INTO private.tc2_turn_research(encounter_id,duration_seconds,deadline)
 VALUES('${E}',90,clock_timestamp()+interval '90 seconds');`);
const state=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
const pause=(a,on,epoch=1)=>a.who.rpc("tc2_clock_pause_research_v1",{p_e:E,p_epoch:epoch,p_pause:on});
const core=(a,p,epoch,action,request=randomUUID())=>a.who.rpc("tc2_clock_core_research_v1",{p_actor:p,p_epoch:epoch,p_action:action,p_request:request});
const move=(a,p,epoch,path,request=randomUUID())=>a.who.rpc("tc2_clock_move_research_v1",{p_actor:p,p_epoch:epoch,p_path:path,p_request:request});
const reaction=(a,w,epoch,request=randomUUID())=>a.who.rpc("tc2_clock_pass_research_v1",{p_window:w,p_epoch:epoch,p_request:request});
const finish=(a,p,epoch,reason="manual",request=randomUUID())=>a.who.rpc("tc2_finish_turn_research_v1",{p_actor:p,p_epoch:epoch,p_reason:reason,p_request:request});
const ok=r=>{assert.ifError(r.error);return r.data};
const fail=(r,p)=>{assert.ok(r.error);assert.match(r.error.message,p)};
const remaining=()=>Number(db(`SELECT floor(extract(epoch FROM (deadline-clock_timestamp()))*1000)::bigint FROM private.tc2_turn_research WHERE encounter_id='${E}'`));
const resumed=held=>{const left=remaining();assert.ok(left<=held+30 && left>held-3000,`not retained: ${left}/${held}`);assert.equal(state().held_remaining_ms,null)};
fail(await pause(actor,true),/GM required/);
fail(await core(outsider,A,1,"dash"),/controller required/);
fail(await core(actor,A,1,"unsupported"),/invalid action/);assert.equal(state().acted,false);
ok(await pause(gm,true));
let held=state().held_remaining_ms;assert.ok(held>0&&held<=90000);assert.equal(state().deadline,null);
await new Promise(r=>setTimeout(r,150));assert.equal(state().held_remaining_ms,held);
fail(await core(actor,A,1,"dash"),/held, expired, or stale/);
fail(await finish(gm,A,1,"timeout"),/stale or inactive/);
fail(await pause(gm,true),/invalid pause transition/);assert.equal(state().held_remaining_ms,held);
ok(await pause(gm,false));resumed(held);
console.log("PASS TC2 signed GM pause/resume preserves persisted milliseconds and blocks actions");

// Exact original Move opens one pending window but has not spent movement yet.
const path=[{q:-1,r:0}],moveReq=randomUUID();
const opened=ok(await move(actor,A,1,path,moveReq));assert.equal(opened.reactionRequired,true);
assert.equal(state().acted,false);assert.equal(state().deadline,null);
held=state().held_remaining_ms;assert.ok(held>0);
assert.deepEqual(ok(await move(actor,A,1,path,moveReq)),opened);assert.equal(state().held_remaining_ms,held);
fail(await finish(gm,A,1,"timeout"),/reaction pending/);
ok(await pause(gm,true));assert.equal(state().held_remaining_ms,held);
fail(await reaction(reactor,opened.reactionWindowId,1),/stale or paused reaction/);
ok(await pause(gm,false));assert.equal(state().held_remaining_ms,held);assert.equal(state().deadline,null);
fail(await reaction(outsider,opened.reactionWindowId,1),/controller required/);
ok(await reaction(reactor,opened.reactionWindowId,1));resumed(held);
assert.equal(state().acted,false); // reaction by another participant is not an action by mover
const movement=ok(await move(actor,A,1,path));assert.equal(movement.reactionRequired,false);
assert.equal(state().acted,true);assert.equal(db(`SELECT q FROM public.encounter_participants WHERE id='${A}'`),"-1");
console.log("PASS TC2 exact Move and Pass freeze nested pause/reaction; only committed movement counts");

const actionReq=randomUUID(),action=ok(await core(actor,A,1,"dash",actionReq));assert.equal(action.actionAvailable,false);
assert.deepEqual(ok(await core(actor,A,1,"dash",actionReq)),action);
fail(await core(actor,A,1,"dodge"),/Action already spent/);
assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='core_action'`),"1");
assert.equal(state().acted,true);
// Trusted fixture sets the server deadline in the past; no client clock operand.
const expire=()=>db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
expire();const timeout=ok(await finish(gm,A,1,"timeout"));assert.equal(timeout.missed,false);assert.equal(timeout.misses,0);
assert.equal(state().epoch,2);assert.equal(state().acted,false);
expire();const missed=ok(await finish(gm,B,2,"timeout"));assert.equal(missed.missed,true);assert.equal(missed.misses,1);
assert.equal(state().epoch,3);assert.equal(state().acted,false);
// Old authorized replay remains immutable but cannot count as participation in the next turn.
assert.deepEqual(ok(await core(actor,A,1,"dash",actionReq)),action);assert.equal(state().acted,false);
fail(await core(actor,A,3,"dash",actionReq),/P13_REQUEST_CONFLICT/);assert.equal(state().acted,false);
fail(await core(actor,A,1,"dash"),/held, expired, or stale/);
console.log("PASS TC2 accepted core receipt, timeout without strike, next-turn reset and immutable stale replay");
// A fresh core action alone must earn participation, without any movement receipt.
const solo=ok(await core(actor,A,3,"dodge"));assert.equal(solo.actionAvailable,false);assert.equal(state().acted,true);
expire();const soloTimeout=ok(await finish(gm,A,3,"timeout"));assert.equal(soloTimeout.missed,false);assert.equal(soloTimeout.misses,0);
console.log("PASS TC2 standalone accepted core action prevents a missed-turn strike");

// Same real clock path, separate synthetic encounters with hidden reactors.
// The existing P1.3 "Unknown Events" projection is a research policy, not a
// finalized player-visible timing or concealment policy.
function hiddenEncounter(n){
 const encounter=id(n),mover=id(n+1),hidden=id(n+2),c=id(n+3),d=id(n+4);
 db(`INSERT INTO public.characters(id,name,kind) VALUES('${c}','Hidden-clock mover','npc'),('${d}','Hidden-clock reactor','npc');
 INSERT INTO public.encounters(id,status,round,turn_index,active_participant_id,map_id)
 VALUES('${encounter}','active',1,0,'${mover}','${id(333)}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team,action_available)
 VALUES('${mover}','${encounter}','${c}','Hidden-clock mover',20,20,false,'${actor.uid}',20,0,0,'players',true),
 ('${hidden}','${encounter}','${d}','Hidden-clock reactor',20,20,true,'${reactor.uid}',10,1,0,'enemy',true);
 INSERT INTO private.tc2_turn_research(encounter_id,duration_seconds,deadline)
 VALUES('${encounter}',90,clock_timestamp()+interval '90 seconds');`);
 return {encounter,mover,hidden};
}
const hidden=hiddenEncounter(750001),hreq=randomUUID();
const hstate=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${hidden.encounter}'`));
const hiddenCall=(who=actor,req=hreq,step=path)=>move(who,hidden.mover,1,step,req);
const opaque=r=>assert.deepEqual(ok(r),{requestId:hreq,notice:"Unknown Events"});
assert.deepEqual(ok(await actor.who.from("encounter_participants").select("id").eq("id",hidden.hidden)),[]);
opaque(await hiddenCall());
const hwindow=db(`SELECT id FROM public.encounter_reaction_windows WHERE encounter_id='${hidden.encounter}' AND status='pending'`);
assert.match(hwindow,/^[0-9a-f-]{36}$/i);
assert.equal(db(`SELECT result->>'reactorParticipantId' FROM private.p13_guarded_commands WHERE request_id='${hreq}'`),hidden.hidden);
const hheld=hstate().held_remaining_ms;
assert.ok(hheld>0);assert.equal(hstate().deadline,null);assert.equal(hstate().acted,false);
opaque(await hiddenCall());assert.equal(hstate().held_remaining_ms,hheld);
fail(await hiddenCall(outsider),/controller required/);
fail(await hiddenCall(actor,hreq,[{q:0,r:-1}]),/P13_REQUEST_CONFLICT/);
fail(await finish(gm,hidden.mover,1,"timeout"),/reaction pending/);
assert.equal(db(`SELECT count(*) FROM public.encounter_reaction_windows WHERE encounter_id='${hidden.encounter}'`),"1");
console.log("PASS TC2 hidden first execution and replay project existing opaque notice, preserve one real W and held clock");
// Current visibility, not visibility at first execution, determines the reply.
db(`UPDATE public.encounter_participants SET is_hidden=false WHERE id='${hidden.hidden}'`);
const revealed=ok(await hiddenCall());assert.equal(revealed.reactorParticipantId,hidden.hidden);assert.equal(revealed.reactionWindowId,hwindow);
db(`UPDATE public.encounter_participants SET is_hidden=true WHERE id='${hidden.hidden}'`);opaque(await hiddenCall());
db(`UPDATE public.encounter_participants SET controller_user_id=NULL WHERE id='${hidden.mover}'`);
fail(await hiddenCall(),/controller required/);
db(`UPDATE public.encounter_participants SET controller_user_id='${actor.uid}' WHERE id='${hidden.mover}'`);
opaque(await hiddenCall());
const rawLedger=await actor.who.from("encounter_command_requests").select("result").eq("request_id",hreq);
assert.ok(rawLedger.error,"player unexpectedly read raw source result");
ok(await reaction(reactor,hwindow,1));
assert.equal(hstate().held_remaining_ms,null);assert.ok(hstate().deadline);assert.equal(hstate().acted,false);
opaque(await hiddenCall());assert.equal(hstate().acted,false);
const hmove=ok(await hiddenCall(actor,randomUUID()));
assert.equal(hmove.reactionRequired,false);assert.equal(hstate().acted,true);
assert.equal(db(`SELECT q FROM public.encounter_participants WHERE id='${hidden.mover}'`),"-1");
console.log("PASS TC2 visibility changes and revocation rechecked; hidden Pass resumes and committed Move earns credit");
const gmHidden=hiddenEncounter(760001),gmRequest=randomUUID();
const gmResult=ok(await move(gm,gmHidden.mover,1,path,gmRequest));
assert.equal(gmResult.reactorParticipantId,gmHidden.hidden);assert.ok(gmResult.reactionWindowId);
assert.deepEqual(ok(await move(gm,gmHidden.mover,1,path,gmRequest)),gmResult);
fail(await move(actor,gmHidden.mover,1,path,gmRequest),/P13_REQUEST_REJECTED/);
console.log("PASS TC2 GM retains authorized hidden reactor details without exposing them through player replay");
