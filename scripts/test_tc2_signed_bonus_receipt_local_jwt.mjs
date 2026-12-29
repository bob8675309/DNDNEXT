// After the joined source-backed reaction suite. Genuine local JWTs only.
import assert from "node:assert/strict";
import {randomUUID,createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const e=process.env;
for(const [k,v] of Object.entries({GITHUB_ACTIONS:"true",CI:"true",DNDNEXT_P13_LOCAL_CI_CONFIRM:"P13_DISPOSABLE_REAL_GOTRUE_ONLY",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres"}))assert.equal(e[k],v);
assert.match(e.DNDNEXT_P13_LOCAL_URL||"",/^http:\/\/127\.0\.0\.1:54321\/?$/);assert.ok(e.DNDNEXT_P13_LOCAL_ANON_KEY);
for(const key of ["PGSERVICE","PGSERVICEFILE","PGHOSTADDR","PGOPTIONS"])assert.ok(!e[key]);
const original=readFileSync(new URL("./fixtures/p1_3_public_cast_v13_source_pg16.sql",import.meta.url));
assert.equal(createHash("sha1").update("blob "+original.length+"\0").update(original).digest("hex"),"81fe579c2053725cc6526538a7c46d81c2c98a7f");
function psql(args){const p=spawnSync("psql",["-X","-qAt","-v","ON_ERROR_STOP=1",...args],{encoding:"utf8",timeout:20000,env:{...e,PGUSER:"postgres"}});if(p.status!==0)throw Error("Disposable SQL: "+p.stderr);return p.stdout.trim()}
const db=sql=>psql(["-c",sql]);
psql(["-c","SET tc2.signed_disposable='yes'","-f","scripts/fixtures/tc2_signed_bonus_receipt_pg17.sql"]);
const id=n=>"00000000-0000-0000-0000-"+String(n).padStart(12,"0");
const E=id(800001),A=id(800002),B=id(800003),C=id(800004),D=id(800005),CL=id(800006),HW=id(800007),CW=id(800008),DEF=id(800009);
const accounts=[];
for(let i=0;i<4;i++){
 const who=createClient(e.DNDNEXT_P13_LOCAL_URL,e.DNDNEXT_P13_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="tc2-bonus-"+randomUUID()+"@example.invalid",password="Temp-"+randomUUID()+"-X9!";
 assert.ifError((await who.auth.signUp({email,password})).error);assert.ifError((await who.auth.signInWithPassword({email,password})).error);
 const u=await who.auth.getUser(),claims=await who.auth.getClaims();assert.ifError(u.error);assert.ifError(claims.error);
 assert.equal(u.data.user.id,claims.data.claims.sub);assert.equal(claims.data.claims.role,"authenticated");accounts.push({who,uid:u.data.user.id});
}
const [gm,actor,ally,outsider]=accounts;
assert.equal(new Set(accounts.map(a=>a.uid)).size,4);
db(`INSERT INTO public.p13_auth_admins VALUES('${gm.uid}');
 INSERT INTO public.characters(id,name,kind) VALUES('${C}','Bonus caster','npc'),('${D}','Bonus ally','npc');
 INSERT INTO public.class_catalog VALUES('${CL}','cleric','Bonus cleric','synthetic','synthetic','full','wis');
 INSERT INTO public.class_level_progression VALUES('${CL}',3,'[3,2]'::jsonb);
 INSERT INTO public.character_progression VALUES('${C}','${CL}',3);
 INSERT INTO public.spells_catalog(id,spell_key,name,source,level,classes)
 VALUES('${DEF}','healing-word|xphb','Healing Word','XPHB',1,ARRAY['cleric']);
 INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat)
 VALUES('${HW}','${C}','${DEF}','class','cleric',true,false,'wis'),('${CW}','${C}','${id(2011)}','class','cleric',true,false,'wis');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${C}','Bonus caster',20,20,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${D}','Bonus ally',1,100,false,'${ally.uid}',10,1,0,'players');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');`);
const ok=r=>{assert.ifError(r.error);return r.data},fail=(r,p)=>{assert.ok(r.error);assert.match(r.error.message,p)};
const life=(op,epoch=null,seconds=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:seconds});
const finish=(who,p,epoch,reason="manual")=>who.who.rpc("tc2_finish_turn_research_v1",{p_actor:p,p_epoch:epoch,p_reason:reason,p_request:randomUUID()});
const hw=(who,epoch,req=randomUUID(),level=1,target=B,assignment=HW)=>who.who.rpc("tc2_signed_bonus_receipt_v1",{p_actor:A,p_target:target,p_assignment:assignment,p_level:level,p_epoch:epoch,p_request:req});
const cw=(epoch,req=randomUUID())=>actor.who.rpc("tc2_signed_bridge_cure_v1",{p_actor:A,p_target:B,p_assignment:CW,p_level:1,p_epoch:epoch,p_request:req});
const state=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
const hp=()=>Number(db(`SELECT current_hp FROM public.encounter_participants WHERE id='${B}'`));
const logs=()=>Number(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='spell_cast'`));
const budget=(action,bonus)=>assert.equal(db(`SELECT action_available::int||','||bonus_action_available::int FROM public.encounter_participants WHERE id='${A}'`),action+","+bonus);
const slots=n=>{assert.equal(db(`SELECT slots_remaining FROM public.character_spell_slots WHERE character_id='${C}' AND pool_key='spellcasting' AND slot_level=1`),String(n));assert.equal(db(`SELECT slots_remaining FROM public.encounter_spell_slots WHERE participant_id='${A}' AND pool_key='spellcasting' AND slot_level=1`),String(n))};
const noReceipt=req=>{assert.equal(db(`SELECT count(*) FROM private.p13_guarded_commands WHERE request_id='${req}'`),"0");assert.equal(db(`SELECT count(*) FROM public.encounter_command_requests WHERE request_id='${req}'`),"0")};
assert.equal(db(`SELECT count(*) FROM public.character_permissions WHERE character_id='${C}' AND user_id='${actor.uid}'`),"0");
ok(await life("start",null,90));slots(3);budget(1,1);
fail(await actor.who.rpc("encounter_cast_spell_v13",{p_caster_id:A,p_assignment_id:HW,p_target_id:B,p_slot_level:1,p_request_id:randomUUID()}),/permission denied|schema cache/i);
fail(await hw(outsider,1),/controller required/);
fail(await hw(actor,1,randomUUID(),1,B,CW),/unsupported bonus spell/);
fail(await hw(actor,2),/held, expired, or stale/);
db(`UPDATE public.encounter_participants SET is_hidden=true WHERE id='${B}'`);
fail(await hw(actor,1),/P13_REQUEST_REJECTED/);
db(`UPDATE public.encounter_participants SET is_hidden=false WHERE id='${B}'`);
ok(await life("pause",1));fail(await hw(actor,1),/held, expired, or stale/);ok(await life("resume",1));
// Synthetic corruption only: deliberately bypass the mirror in this isolated SQL session.
db(`BEGIN; SET LOCAL dndnext.resource_bridge_sync='on'; UPDATE public.encounter_spell_slots SET slots_remaining=2 WHERE participant_id='${A}' AND slot_level=1; COMMIT;`);
const bad=randomUUID();fail(await hw(actor,1,bad),/resource mismatch/);noReceipt(bad);
db(`UPDATE public.encounter_spell_slots SET slots_remaining=3 WHERE participant_id='${A}' AND slot_level=1`);
db(`UPDATE public.character_spells SET prepared=false WHERE id='${HW}'`);
const unprepared=randomUUID();fail(await hw(actor,1,unprepared),/not currently prepared/);noReceipt(unprepared);
db(`UPDATE public.character_spells SET prepared=true WHERE id='${HW}'`);
assert.equal(state().acted,false);assert.equal(hp(),1);assert.equal(logs(),0);slots(3);budget(1,1);
console.log("PASS TC2 bonus direct source closed, hidden/unauthorized/stale/paused/unsupported/unprepared/parity failures have no receipt or spend");

const req=randomUUID();const [a,b]=await Promise.all([hw(actor,1,req),hw(actor,1,req)]);
const result=ok(a);assert.deepEqual(ok(b),result);assert.equal(result.actionType,"bonus_action");assert.equal(result.oneSpellSlotPerTurn,true);
assert.equal(result.slotRemaining,2);assert.equal(result.healingDice,"2d4");assert.ok(hp()>1);slots(2);budget(1,0);assert.equal(logs(),1);assert.equal(state().acted,true);
const healed=hp();const conflicting=randomUUID();fail(await cw(1,conflicting),/spell slot has already been expended/i);noReceipt(conflicting);
fail(await hw(actor,1),/Bonus Action already spent/);
fail(await hw(actor,1,req,2),/P13_REQUEST_CONFLICT/);
assert.equal(hp(),healed);assert.equal(logs(),1);slots(2);budget(1,0);
db(`INSERT INTO private.tc2_misses_research(participant_id,misses) VALUES('${A}',1)`);
db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
const timed=ok(await finish(gm,A,1,"timeout"));assert.equal(timed.missed,false);assert.equal(timed.misses,0);
ok(await finish(ally,B,2));assert.equal(state().epoch,3);assert.equal(state().acted,false);budget(1,1);
assert.deepEqual(ok(await hw(actor,1,req)),result);assert.equal(state().acted,false);assert.equal(hp(),healed);slots(2);
db(`UPDATE public.encounter_participants SET is_hidden=true WHERE id='${B}'`);fail(await hw(actor,1,req),/P13_REQUEST_REJECTED/);
db(`UPDATE public.encounter_participants SET is_hidden=false WHERE id='${B}'`);
console.log("PASS TC2 bonus original Healing Word concurrent replay once, only bonus spent and both slot ledgers mirrored; blocks Cure Wounds and prevents timeout strike");

ok(await cw(3));slots(1);budget(0,1);const healingAfterCure=hp();
const reverse=randomUUID();fail(await hw(actor,3,reverse),/spell slot has already been expended/i);noReceipt(reverse);
assert.equal(hp(),healingAfterCure);assert.equal(logs(),2);slots(1);budget(0,1);
ok(await finish(actor,A,3));ok(await finish(ally,B,4));budget(1,1);
const final=ok(await hw(actor,5));assert.equal(final.slotRemaining,0);slots(0);budget(1,0);
ok(await actor.who.rpc("tc2_clock_core_research_v1",{p_actor:A,p_epoch:5,p_action:"dodge",p_request:randomUUID()}));budget(0,0);assert.equal(logs(),3);
db(`UPDATE public.encounter_participants SET controller_user_id=NULL WHERE id='${A}'`);
fail(await hw(actor,1,req),/controller required/);
ok(await life("finish",5));
console.log("PASS TC2 bonus Cure-first blocks Healing Word without budget loss; following turn allows bonus plus core Action, immutable cross-epoch replay and revocation");
