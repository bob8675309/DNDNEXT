// Signed local GoTrue/PostgREST end-turn research only, after historical P1.3 suite.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const e=process.env;
assert.equal(e.GITHUB_ACTIONS,"true");
assert.equal(e.CI,"true");
assert.equal(e.DNDNEXT_P13_LOCAL_CI_CONFIRM,"P13_DISPOSABLE_REAL_GOTRUE_ONLY");
assert.equal(e.PGHOST,"127.0.0.1");
assert.equal(e.PGPORT,"54322");
assert.equal(e.PGDATABASE,"postgres");
assert.match(e.DNDNEXT_P13_LOCAL_URL||"",/^http:\/\/127\.0\.0\.1:54321\/?$/);
assert.ok(e.DNDNEXT_P13_LOCAL_ANON_KEY);
const id=n=>"00000000-0000-0000-0000-"+String(n).padStart(12,"0");
const E=id(700001),A=id(710001),B=id(710002),C=id(720001),D=id(720002);
function db(sql){
 const p=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-c",sql],{
  encoding:"utf8",timeout:15000,env:{...e,PGUSER:"postgres"}
 });
 if(p.status!==0)throw Error("Disposable SQL failed: "+p.stderr);
 return p.stdout.trim();
}
const client=()=>createClient(e.DNDNEXT_P13_LOCAL_URL,e.DNDNEXT_P13_LOCAL_ANON_KEY,{
 auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
});
const accounts=[];
for(let i=0;i<5;i++){
 const who=client(),email="tc2-turn-"+randomUUID()+"@example.invalid",password="TempTC2-"+randomUUID()+"-X9!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 assert.ifError((await who.auth.signInWithPassword({email,password})).error);
 const user=await who.auth.getUser(),claims=await who.auth.getClaims();
 assert.ifError(user.error);assert.ifError(claims.error);
 assert.equal(user.data.user.id,claims.data.claims.sub);assert.equal(claims.data.claims.role,"authenticated");
 accounts.push({who,uid:user.data.user.id});
}
const [gm,player,other,delegate,outsider]=accounts;
assert.equal(new Set(accounts.map(a=>a.uid)).size,5);
db(`INSERT INTO public.p13_auth_admins(user_id) VALUES('${gm.uid}');
 INSERT INTO public.characters(id,name,kind) VALUES('${C}','TC2 test A','npc'),('${D}','TC2 test B','npc');
 INSERT INTO public.encounters(id,status,round,turn_index,active_participant_id,map_id)
 VALUES('${E}','active',1,0,'${A}','${id(333)}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team,action_available)
 VALUES('${A}','${E}','${C}','TC2 A',20,20,false,'${player.uid}',20,0,0,'players',true),
 ('${B}','${E}','${D}','TC2 B',20,20,false,'${other.uid}',10,1,0,'players',true);
 INSERT INTO private.tc2_turn_research(encounter_id) VALUES('${E}');
 INSERT INTO private.tc2_eligible_research VALUES('${E}','${delegate.uid}');
 INSERT INTO public.encounter_conditions(participant_id,condition_key,remaining_target_turn_ends) VALUES('${A}','tc2_expiring',1);
 INSERT INTO public.encounter_timed_effects(encounter_id,participant_id,source_participant_id,expiry_trigger,effect_key,remaining_target_turn_starts)
 VALUES('${E}','${A}','${B}','target_turn_end','tc2_expiring_effect',1);`);
const end=(a,p,epoch,reason="manual",request=randomUUID())=>a.who.rpc("tc2_finish_turn_research_v1",{
 p_actor:p,p_epoch:epoch,p_reason:reason,p_request:request
});
const intervene=(a,p,u)=>a.who.rpc("tc2_intervene_research_v1",{p_actor:p,p_controller:u});
const pass=r=>{assert.ifError(r.error);return r.data};
const fail=(r,pattern)=>{assert.ok(r.error);assert.match(r.error.message,pattern)};
const epoch=()=>Number(db(`SELECT epoch FROM private.tc2_turn_research WHERE encounter_id='${E}'`));
const expire=()=>db(`UPDATE private.tc2_turn_research SET duration_seconds=90,deadline=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
const misses=()=>Number(db(`SELECT misses FROM private.tc2_misses_research WHERE participant_id='${A}'`));
fail(await end(gm,A,1,"timeout"),/deadline not elapsed/);
fail(await end(outsider,A,1),/controller or GM required/);
const both=await Promise.all([end(player,A,1),end(player,A,1)]);
assert.equal(both.filter(r=>!r.error).length,1);
fail(both.find(r=>r.error),/stale or inactive/);assert.equal(epoch(),2);
assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type IN ('condition_expired','effect_expired')`),"2");
pass(await end(other,B,2));assert.equal(epoch(),3);
console.log("PASS TC2 signed default-off, direct control, one concurrent End Turn and exact effects");
expire();
fail(await end(player,A,3,"timeout"),/controller or GM required/);
// Existing pending reaction must block even at an elapsed deadline.
const W=id(730001);
db(`INSERT INTO public.encounter_reaction_windows(id,encounter_id,mover_participant_id,reactor_participant_id,round,turn_index,from_q,from_r,to_q,to_r)
 VALUES('${W}','${E}','${A}','${B}',2,0,0,0,-1,0)`);
fail(await end(gm,A,3,"timeout"),/reaction pending/);assert.equal(epoch(),3);
db(`UPDATE public.encounter_reaction_windows SET status='resolved' WHERE id='${W}'`);
const req=randomUUID(),first=pass(await end(gm,A,3,"timeout",req));
assert.equal(first.missed,true);assert.equal(misses(),1);
assert.deepEqual(pass(await end(gm,A,3,"timeout",req)),first);assert.equal(epoch(),4);
fail(await end(gm,A,3,"timeout"),/stale or inactive/);
pass(await end(other,B,4));pass(await end(player,A,5));assert.equal(misses(),0);
pass(await end(other,B,6));
expire();pass(await end(gm,A,7,"timeout"));assert.equal(misses(),1);
pass(await end(other,B,8));expire();pass(await end(gm,A,9,"timeout"));assert.equal(misses(),2);
assert.equal(db(`SELECT controller_user_id FROM public.encounter_participants WHERE id='${A}'`),player.uid);
pass(await end(other,B,10));assert.equal(epoch(),11);
fail(await end(player,A,11),/GM decision pending/);
fail(await intervene(player,A,delegate.uid),/GM required/);
fail(await intervene(gm,A,outsider.uid),/invalid intervention/);
pass(await intervene(gm,A,delegate.uid));
assert.equal(db(`SELECT controller_user_id FROM public.encounter_participants WHERE id='${A}'`),delegate.uid);
assert.equal(misses(),0);
assert.equal(db(`SELECT count(*) FROM private.tc2_intervention_research WHERE encounter_id='${E}' AND gm_id='${gm.uid}' AND old_controller='${player.uid}' AND new_controller='${delegate.uid}'`),"1");
assert.equal(db(`SELECT count(*) FROM public.character_permissions WHERE character_id='${C}' AND user_id='${delegate.uid}'`),"0");
fail(await end(player,A,11),/controller or GM required/);
pass(await end(delegate,A,11));assert.equal(epoch(),12);
console.log("PASS TC2 signed GM-only timeout, reaction hold, replay/stale, streak reset, two misses and audited scoped delegation");
