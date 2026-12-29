// Genuine local PG17/GoTrue/PostgREST after all previously signed cases.
// Research only: never use hosted credentials or a real campaign.
import assert from "node:assert/strict";
import {randomUUID,createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const e=process.env;
for(const [k,v] of Object.entries({GITHUB_ACTIONS:"true",CI:"true",DNDNEXT_P13_LOCAL_CI_CONFIRM:"P13_DISPOSABLE_REAL_GOTRUE_ONLY",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres"}))assert.equal(e[k],v);
assert.match(e.DNDNEXT_P13_LOCAL_URL||"",/^http:\/\/127\.0\.0\.1:54321\/?$/);
assert.ok(e.DNDNEXT_P13_LOCAL_ANON_KEY);
for(const key of ["PGSERVICE","PGSERVICEFILE","PGHOSTADDR","PGOPTIONS"])assert.ok(!e[key]);
const PINS={
  "scripts/fixtures/p1_3_live_admin_source_pg16.sql": "ba91eae0467cea47b7bbcb221f0691d386ba5c6d",
  "scripts/fixtures/tc2_reservation_candidate.sql": "4b668ed643692c0a0dae146806b35f691b79230d",
  "scripts/fixtures/tc2_bridge_candidate.sql": "9eb010c3dd781c07ac689ca814335fa2517751d8",
  "scripts/fixtures/tc2_bridge_clock_candidate.sql": "f9555b68c5c7a087ccb7446ea4a509c49a22fb97",
  "sql/20260710_02_character_progression_foundation.sql": "b1b9781e06e9210a30c520b7f531bce7cbdbd82a",
  "sql/20260802_03_character_sheet_spell_resources.sql": "f96a3788334fe306374dfd4b5fdf4e00992d3924",
  "sql/20260802_04_tactical_character_resource_bridge_core.sql": "def507fd104d67eecbb966c9e9e1c0eec7b1ebbb",
  "sql/20260802_05_tactical_character_resource_bridge_profile.sql": "46ebe5ac6a9f448bb51d48ab81e7d9c33e519efa",
  "sql/20260802_06_character_resource_active_encounter_lock.sql": "be7844fe16b14b73f4fb03f68069f9eb0af3dbf8"
};
const sources={};
for(const [path,sha] of Object.entries(PINS)){
 const b=readFileSync(new URL("../"+path,import.meta.url));
 assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha,path);
 sources[path]=b.toString();
}
function psql(args,input){
 const p=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt",...args],{input,encoding:"utf8",timeout:30000,env:{...e,PGUSER:"postgres"}});
 if(p.status!==0)throw Error("Disposable DB: "+p.stderr);
 return p.stdout.trim();
}
const db=sql=>psql(["-c",sql]);
const load=path=>psql(["-c","SET tc2.signed_disposable='yes'","-f",path]);
const run=sql=>psql([],sql);
const fixture="scripts/fixtures/";
const fragment=(path,name)=>{
 const src=sources[path],start=src.indexOf("CREATE FUNCTION private."+name+"(");
 assert.ok(start>=0,name);
 const end=src.indexOf("$$;",src.indexOf("AS $$",start)+5);
 assert.ok(end>start,name);return src.slice(start,end+3);
};
load(fixture+"tc2_signed_bridge_setup_pg17.sql");
const perm=sources["sql/20260710_02_character_progression_foundation.sql"];
const start=perm.indexOf("create or replace function private.can_manage_character_progression_v1("),end=perm.indexOf("$$;",perm.indexOf("as $$",start)+5);
assert.ok(start>=0&&end>start);
run(perm.slice(start,end+3)+"\nREVOKE ALL ON FUNCTION private.can_manage_character_progression_v1(uuid) FROM PUBLIC,anon,authenticated;");
load(fixture+"p1_3_live_admin_source_pg16.sql");
for(const path of Object.keys(PINS).filter(p=>p.includes("sql/20260802_")))load(path);
const prior=sources[fixture+"tc2_reservation_candidate.sql"];
run(prior.slice(prior.indexOf("ALTER TABLE public.encounters"),prior.indexOf("CREATE TABLE private.tc2_resources")));
for(const name of ["tc2_lock","tc2_reserved","tc2_pause","tc2_finish"])run(fragment(fixture+"tc2_reservation_candidate.sql",name));
for(const name of ["tc2_bridge_check_conflict","tc2_bridge_assert_parity","tc2_bridge_start","tc2_bridge_resume","tc2_bridge_lock_sheet","tc2_bridge_sheet"])run(fragment(fixture+"tc2_bridge_candidate.sql",name));
for(const name of ["tc2_bridge_clock_lock","tc2_bridge_clock_start","tc2_bridge_clock_pause","tc2_bridge_clock_resume","tc2_bridge_clock_finish"])run(fragment(fixture+"tc2_bridge_clock_candidate.sql",name));
load(fixture+"tc2_signed_bridge_candidate_pg17.sql");
console.log("PASS TC2 joined nine source pins and actual four resource migrations with signed dependencies");

const id=n=>"00000000-0000-0000-0000-"+String(n).padStart(12,"0");
const E=id(770001),A=id(770002),B=id(770003),C=id(770004),D=id(770005),CL=id(770006),AS=id(770007),E2=id(770008),A2=id(770009);
const accounts=[];
for(let i=0;i<4;i++){
 const who=createClient(e.DNDNEXT_P13_LOCAL_URL,e.DNDNEXT_P13_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="tc2-joined-"+randomUUID()+"@example.invalid",password="Temp-"+randomUUID()+"-X9!";
 assert.ifError((await who.auth.signUp({email,password})).error);assert.ifError((await who.auth.signInWithPassword({email,password})).error);
 const u=await who.auth.getUser(),claims=await who.auth.getClaims();assert.ifError(u.error);assert.ifError(claims.error);
 assert.equal(u.data.user.id,claims.data.claims.sub);assert.equal(claims.data.claims.role,"authenticated");
 accounts.push({who,uid:u.data.user.id});
}
const [gm,actor,reactor,outsider]=accounts;
assert.equal(new Set(accounts.map(x=>x.uid)).size,4);
db(`INSERT INTO public.p13_auth_admins VALUES('${gm.uid}');
 INSERT INTO public.characters(id,name,kind) VALUES('${C}','Joined caster','npc'),('${D}','Joined reactor','npc');
 INSERT INTO public.character_permissions(character_id,user_id,can_edit) VALUES('${C}','${actor.uid}',true);
 INSERT INTO public.class_catalog VALUES('${CL}','joined-cleric','Joined cleric','synthetic','synthetic','full','wis');
 INSERT INTO public.class_level_progression VALUES('${CL}',3,'[3,2]'::jsonb);
 INSERT INTO public.character_progression VALUES('${C}','${CL}',3),('${D}','${CL}',3);
 INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat)
 VALUES('${AS}','${C}','${id(2011)}','class','cleric',true,false,'wis');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}'),('${E2}','draft',0,0,'${id(333)}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${C}','Joined caster',1,20,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${D}','Joined reactor',20,20,false,'${reactor.uid}',10,1,0,'enemy'),
 ('${A2}','${E2}','${C}','Joined contender',20,20,false,'${actor.uid}',10,0,0,'players');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}'),('${E2}');`);
const ok=r=>{assert.ifError(r.error);return r.data},fail=(r,re)=>{assert.ok(r.error);assert.match(r.error.message,re)};
const life=(who,op,epoch=null,seconds=null,enc=E)=>who.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:enc,p_op:op,p_epoch:epoch,p_seconds:seconds});
const cast=(who,epoch,request=randomUUID(),level=1)=>who.who.rpc("tc2_signed_bridge_cure_v1",{p_actor:A,p_target:A,p_assignment:AS,p_level:level,p_epoch:epoch,p_request:request});
const sheet=(who,op="use")=>who.who.rpc("tc2_signed_bridge_sheet_v1",{p_c:C,p_kind:"slot",p_operation:op,p_pool:"spellcasting",p_level:1,p_assignment:null});
const finish=(who,p,epoch,reason="manual")=>who.who.rpc("tc2_finish_turn_research_v1",{p_actor:p,p_epoch:epoch,p_reason:reason,p_request:randomUUID()});
const move=(who,request=randomUUID())=>who.who.rpc("tc2_clock_move_research_v1",{p_actor:A,p_epoch:1,p_path:[{q:-1,r:0}],p_request:request});
const pass=(who,w)=>who.who.rpc("tc2_clock_pass_research_v1",{p_window:w,p_epoch:1,p_request:randomUUID()});
const state=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
const slots=(expected)=>{assert.equal(db(`SELECT slots_remaining FROM public.character_spell_slots WHERE character_id='${C}' AND pool_key='spellcasting' AND slot_level=1`),String(expected));assert.equal(db(`SELECT slots_remaining FROM public.encounter_spell_slots WHERE participant_id='${A}' AND pool_key='spellcasting' AND slot_level=1`),String(expected))};
fail(await life(actor,"start",null,90),/GM required/);
fail(await sheet(outsider),/permission required/);
fail(await actor.who.rpc("admin_start_encounter_v1",{p_encounter_id:E}),/permission denied|schema cache/i);
fail(await actor.who.rpc("update_character_spell_slot_v1",{p_character_id:C,p_pool_key:"spellcasting",p_slot_level:1,p_operation:"use"}),/permission denied|schema cache/i);
ok(await life(gm,"start",null,90));slots(3);
assert.equal(db(`SELECT phase FROM public.encounters WHERE id='${E}'`),"turns");
fail(await life(gm,"start",null,90,E2),/reservation conflict/);
fail(await cast(outsider,1),/controller required/);
fail(await sheet(actor),/reserved resource/);
const opened=ok(await move(actor));assert.ok(opened.reactionRequired);assert.equal(state().acted,false);
const held=state().held_remaining_ms;assert.ok(held>0);
ok(await life(gm,"pause",1));assert.equal(state().held_remaining_ms,held);
fail(await life(actor,"resume",1),/GM required/);
fail(await life(gm,"resume",2),/stale lifecycle/);
fail(await cast(actor,1),/held, expired, or stale/);
fail(await sheet(actor,"restore"),/reserved resource/);
db(`UPDATE public.encounter_spell_slots SET slots_remaining=2 WHERE participant_id='${A}' AND pool_key='spellcasting' AND slot_level=1`);
fail(await life(gm,"resume",1),/resource mismatch/);assert.equal(state().held_remaining_ms,held);
db(`UPDATE public.encounter_spell_slots SET slots_remaining=3 WHERE participant_id='${A}' AND pool_key='spellcasting' AND slot_level=1`);
const snapshot=db(`SELECT jsonb_agg(to_jsonb(t) ORDER BY slot_level) FROM public.encounter_spell_slots t WHERE participant_id='${A}'`);
ok(await life(gm,"resume",1));assert.equal(state().held_remaining_ms,held);assert.equal(state().deadline,null);
assert.equal(db(`SELECT jsonb_agg(to_jsonb(t) ORDER BY slot_level) FROM public.encounter_spell_slots t WHERE participant_id='${A}'`),snapshot);
ok(await pass(reactor,opened.reactionWindowId));assert.equal(state().held_remaining_ms,null);assert.ok(state().deadline);assert.equal(state().acted,false);
console.log("PASS TC2 joined genuine GM Start/Pause/Resume, real Move/Pass hold, reservation and resource rollback");

const req=randomUUID();const result=ok(await cast(actor,1,req));assert.equal(result.spellKey,"cure-wounds|xphb");
assert.equal(result.slotRemaining,2);slots(2);assert.equal(state().acted,true);
assert.ok(Number(db(`SELECT current_hp FROM public.encounter_participants WHERE id='${A}'`))>1);
assert.deepEqual(ok(await cast(actor,1,req)),result);slots(2);
fail(await cast(actor,1,req,2),/P13_REQUEST_CONFLICT/);
fail(await cast(actor,1),/Action already spent|spell slot has already been expended/i);slots(2);
assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='spell_cast'`),"1");
db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
const timed=ok(await finish(gm,A,1,"timeout"));assert.equal(timed.missed,false);assert.equal(timed.misses,0);
ok(await finish(reactor,B,2));assert.equal(state().epoch,3);assert.equal(state().acted,false);
assert.deepEqual(ok(await cast(actor,1,req)),result);assert.equal(state().acted,false);slots(2);
fail(await cast(actor,1),/held, expired, or stale/);
console.log("PASS TC2 joined original Cure Wounds real slot mirror, receipt and immutable replay; timeout without strike");

ok(await life(gm,"finish",3));assert.equal(state().deadline,null);assert.equal(state().held_remaining_ms,null);
assert.equal(state().epoch,4);
ok(await sheet(actor,"restore"));
assert.equal(db(`SELECT slots_remaining FROM public.character_spell_slots WHERE character_id='${C}' AND pool_key='spellcasting' AND slot_level=1`),"3");
ok(await life(gm,"start",null,null,E2));
assert.equal(db(`SELECT slots_remaining FROM public.encounter_spell_slots WHERE participant_id='${A2}' AND pool_key='spellcasting' AND slot_level=1`),"3");
assert.equal(db(`SELECT deadline IS NULL FROM private.tc2_turn_research WHERE encounter_id='${E2}'`),"t");
ok(await life(gm,"finish",1,null,E2));
console.log("PASS TC2 joined source resolution invalidates timer and releases sheet and other staged encounter");
