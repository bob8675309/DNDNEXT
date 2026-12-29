// After the joined source-backed reaction suite. Genuine local JWTs only.
import assert from "node:assert/strict";
import {runDueSavePass,runDueSavePoller} from "./lib/tc2DueSaveWorker.mjs";
import {randomUUID,createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {spawn,spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const e=process.env;
for(const [k,v] of Object.entries({GITHUB_ACTIONS:"true",CI:"true",DNDNEXT_P13_LOCAL_CI_CONFIRM:"P13_DISPOSABLE_REAL_GOTRUE_ONLY",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres"}))assert.equal(e[k],v);
assert.match(e.DNDNEXT_P13_LOCAL_URL||"",/^http:\/\/127\.0\.0\.1:54321\/?$/);assert.ok(e.DNDNEXT_P13_LOCAL_ANON_KEY);
for(const key of ["PGSERVICE","PGSERVICEFILE","PGHOSTADDR","PGOPTIONS"])assert.ok(!e[key]);
function psql(args){const p=spawnSync("psql",["-X","-qAt","-v","ON_ERROR_STOP=1",...args],{encoding:"utf8",timeout:20000,env:{...e,PGUSER:"postgres"}});if(p.status!==0)throw Error("Disposable SQL: "+p.stderr);return p.stdout.trim()}
const db=sql=>psql(["-c",sql]);
const fragment=(file,sha,name)=>{
 const b=readFileSync("scripts/fixtures/"+file+".sql");
 assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha);
 const src=b.toString(),i=src.indexOf("CREATE FUNCTION private."+name+"("),j=src.indexOf("END $$;",i);
 assert.ok(i>=0&&j>i);return src.slice(i,j+7);
};
const healSource=readFileSync("sql/20260728_07_tactical_chill_touch.sql");
assert.equal(createHash("sha1").update("blob "+healSource.length+"\0").update(healSource).digest("hex"),"dee0539d8f5401af0ed8cdb08891a1db135db1cb");
const raw=healSource.toString(),startHeal=raw.indexOf("create or replace function public.encounter_apply_healing_internal_v1(");
const stopHeal=raw.indexOf("$function$;",startHeal);
assert.ok(startHeal>=0&&stopHeal>startHeal);
const healing=raw.slice(startHeal,stopHeal+11).replace("public.encounter_apply_healing_internal_v1","private.tc2_original_heal");
const saveSource=readFileSync("sql/20260727_09_los_cover_saves_damage.sql");
assert.equal(createHash("sha1").update("blob "+saveSource.length+"\0").update(saveSource).digest("hex"),"711c3fee3138450b184cd95096138fca31de7e0e");
const saveRaw=saveSource.toString(),saveStart=saveRaw.indexOf("create or replace function public.encounter_roll_save_v1("),saveEnd=saveRaw.indexOf("$function$;",saveStart);
assert.ok(saveStart>=0&&saveEnd>saveStart);
const save=saveRaw.slice(saveStart,saveEnd+11).replace("public.encounter_roll_save_v1","private.tc2_original_save");
const boltSource=readFileSync("scripts/fixtures/p1_3_spell_v11_guiding_bolt_source_pg16.sql");
assert.equal(createHash("sha1").update("blob "+boltSource.length+"\0").update(boltSource).digest("hex"),"987671230ed760eeb01a336c4499eb237fb41006");
const boltPart=(name,renamed)=>{
 const source=boltSource.toString(),start=source.indexOf("CREATE OR REPLACE FUNCTION "+name+"("),end=source.indexOf("$function$;",start);
 assert.ok(start>=0&&end>start);return source.slice(start,end+11).replace(name,renamed);
};
const boltEffect=boltPart("private.encounter_apply_source_turn_end_effect_v1","private.tc2_bolt_effect");
const bolt=boltPart("public.encounter_cast_spell_v11_pre_1v","private.tc2_bolt_original")
 .replaceAll("private.encounter_apply_source_turn_end_effect_v1(","private.tc2_bolt_effect(");
const mindSource=readFileSync("scripts/fixtures/p1_3_spell_v10_mind_sliver_source_pg16.sql");
assert.equal(createHash("sha1").update("blob "+mindSource.length+"\0").update(mindSource).digest("hex"),"5e1e08251f4605c79e115824214bcf3e50d31b08");
const mind=mindSource.toString().slice(mindSource.toString().indexOf("CREATE OR REPLACE FUNCTION"))
 .replace("public.encounter_cast_spell_v10(","private.tc2_mind_original(")
 .replaceAll("private.encounter_apply_source_turn_end_effect_v1(","private.tc2_bolt_effect(");
const coneSource=readFileSync("sql/20260730_06_tactical_burning_hands.sql");
assert.equal(createHash("sha1").update("blob "+coneSource.length+"\0").update(coneSource).digest("hex"),"49ff30e0941e866b4c7082f57867fca5f470467e");
const conePart=(name,renamed)=>{
 const source=coneSource.toString(),start=source.indexOf("create or replace function "+name+"("),end=source.indexOf("\n$$;",start);
 assert.ok(start>=0&&end>start);return source.slice(start,end+4).replace(name,renamed);
};
const coneGeometry=conePart("private.encounter_cone_15ft_hexes_v1","private.tc2_cone_geometry");
const cone=conePart("public.encounter_cast_directional_area_spell_v1","private.tc2_cone_original")
 .replaceAll("private.encounter_cone_15ft_hexes_v1(","private.tc2_cone_geometry(");
const foundation=readFileSync("sql/20260710_02_character_progression_foundation.sql");
assert.equal(createHash("sha1").update("blob "+foundation.length+"\0").update(foundation).digest("hex"),"b1b9781e06e9210a30c520b7f531bce7cbdbd82a");
const contract=name=>{
 const source=foundation.toString(),start=source.indexOf("create table if not exists public."+name+" (");
 const end=source.indexOf("\n);",start);
 assert.ok(start>=0&&end>start);
 return source.slice(start,end+3).replace("if not exists ","")
  .replaceAll("public.class_catalog","private.tc2_catalog")
  .replace("public.character_progression","private.tc2_progression");
};
psql(["-1","-c","SET tc2.signed_disposable='yes'","-c",healing,"-c",save,"-c",boltEffect,"-c",bolt,"-c",mind,"-c",coneGeometry,"-c",cone,"-c",fragment("tc2_reservation_candidate","4b668ed643692c0a0dae146806b35f691b79230d","tc2_remove"),
 "-c",fragment("tc2_bridge_clock_candidate","f9555b68c5c7a087ccb7446ea4a509c49a22fb97","tc2_bridge_clock_remove"),
 "-c",contract("class_catalog"),"-c",contract("character_progression"),
 "-f","scripts/fixtures/tc2_signed_removal_pg17.sql"]);
const id=n=>"00000000-0000-0000-0000-"+String(n).padStart(12,"0");
const E=id(810000),A=id(810001),B=id(810002),C=id(810003),D=id(810004);
const accounts=[];
for(let i=0;i<4;i++){
 const who=createClient(e.DNDNEXT_P13_LOCAL_URL,e.DNDNEXT_P13_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="tc2-removal-"+randomUUID()+"@example.invalid",password="Temp-"+randomUUID()+"-X9!";
 assert.ifError((await who.auth.signUp({email,password})).error);assert.ifError((await who.auth.signInWithPassword({email,password})).error);
 const u=await who.auth.getUser(),claims=await who.auth.getClaims();assert.ifError(u.error);assert.ifError(claims.error);
 assert.equal(u.data.user.id,claims.data.claims.sub);assert.equal(claims.data.claims.role,"authenticated");accounts.push({who,uid:u.data.user.id,second:i===1?{email,password}:null});
}
const [gm,actor,ally,outsider]=accounts;
assert.equal(new Set(accounts.map(a=>a.uid)).size,4);
const ok=r=>{assert.ifError(r.error);return r.data},fail=(r,p)=>{assert.ok(r.error);assert.match(r.error.message,p)};
const life=(op,epoch=null,seconds=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:seconds});
const finish=(who,p,epoch,reason="manual")=>who.who.rpc("tc2_finish_turn_research_v1",{p_actor:p,p_epoch:epoch,p_reason:reason,p_request:randomUUID()});

db(`INSERT INTO public.p13_auth_admins VALUES('${gm.uid}');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');`);
for(const [i,p] of [A,B,C,D].entries()){
 const c=id(810011+i);
 db(`INSERT INTO public.characters(id,name,kind) VALUES('${c}','Roster ${i}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${p}','${E}','${c}','Roster ${i}',20,20,false,'${i?ally.uid:actor.uid}',${20-i},${i},0,'${i?"enemy":"players"}');`);
}
const remove=(who,p,epoch)=>who.who.rpc("tc2_signed_remove_v1",{p_e:E,p_p:p,p_epoch:epoch});
const timer=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
const reserved=i=>db(`SELECT private.tc2_reserved('${id(810011+i)}',NULL)`);
const active=()=>db(`SELECT active_participant_id FROM public.encounters WHERE id='${E}'`);
ok(await life("start",null,90));
fail(await remove(gm,B,1),/paused/);
const originalMove=randomUUID();
const opened=ok(await actor.who.rpc("tc2_clock_move_research_v1",{p_actor:A,p_epoch:1,p_path:[{q:-1,r:0}],p_request:originalMove}));
assert.ok(opened.reactionRequired);ok(await life("pause",1));
fail(await remove(gm,B,1),/reaction pending/);
ok(await life("resume",1));
ok(await ally.who.rpc("tc2_clock_pass_research_v1",{p_window:opened.reactionWindowId,p_epoch:1,p_request:randomUUID()}));
ok(await actor.who.rpc("tc2_clock_core_research_v1",{p_actor:A,p_epoch:1,p_action:"dodge",p_request:randomUUID()}));
ok(await life("pause",1));const held=timer();assert.equal(held.acted,true);assert.ok(held.held_remaining_ms>0);
fail(await remove(actor,B,1),/GM required/);fail(await remove(outsider,B,1),/GM required/);
fail(await remove(gm,B,2),/stale removal/);fail(await remove(gm,id(800002),1),/participant missing/);
const race=await Promise.all([remove(gm,B,1),remove(gm,B,1)]);
assert.equal(race.filter(r=>!r.error).length,1);fail(race.find(r=>r.error),/participant missing/);
assert.deepEqual(timer(),held);assert.equal(reserved(1),"f");assert.equal(reserved(0),"t");
console.log("PASS TC2 removal signed authority, real pending reaction, stale and foreign denial, competing removals preserve active receipt and clock");
db(`UPDATE public.encounter_participants SET is_defeated=true WHERE id='${C}'`);
ok(await life("resume",1));
const walk=(who,p,path,req=randomUUID())=>who.who.rpc("tc2_clock_move_research_v1",{p_actor:p,p_epoch:1,p_path:path,p_request:req});
const before=timer();
fail(await walk(ally,B,[{q:1,r:1}]),/controller required/);
const denied=randomUUID();
fail(await actor.who.rpc("tc2_signed_weapon_receipt_v1",{p_actor:A,p_target:B,p_item:id(780006),p_epoch:1,p_request:denied}),/P13_REQUEST_REJECTED/);
assert.equal(db(`SELECT count(*) FROM private.p13_guarded_commands WHERE request_id='${denied}'`),"0");
assert.deepEqual(ok(await walk(actor,A,[{q:-1,r:0}],originalMove)),{requestId:originalMove,notice:"Unknown Events"});
assert.deepEqual(timer(),before);
// Different exit edge from the earlier Pass. A removed enemy must not threaten it.
const moved=ok(await walk(actor,A,[{q:0,r:-1},{q:0,r:0},{q:1,r:0}]));
assert.equal(moved.reactionRequired,false);assert.equal(moved.q,1);assert.equal(moved.movementSpentFt,15);
assert.equal(db(`SELECT count(*) FROM public.encounter_reaction_windows WHERE encounter_id='${E}'`),"1");
assert.equal(timer().deadline,before.deadline);
console.log("PASS TC2 roster removed actor and target denied, opaque replay, no ghost reaction or occupancy");
ok(await finish(actor,A,1));assert.equal(active(),D);
assert.equal(reserved(2),"t");
ok(await life("pause",2));ok(await remove(gm,D,2));
assert.equal(timer().epoch,3);assert.equal(timer().held_remaining_ms,90000);assert.equal(timer().acted,false);
assert.equal(db(`SELECT tc2_next_id FROM public.encounters WHERE id='${E}'`),A);
fail(await life("resume",2),/stale lifecycle/);
ok(await remove(gm,A,3));assert.equal(timer().epoch,4);assert.equal(timer().held_remaining_ms,null);
fail(await life("resume",4),/GM resolution required/);
assert.equal(db(`SELECT count(*) FROM private.tc2_removal_audit WHERE encounter_id='${E}' AND gm='${gm.uid}'`),"3");
assert.equal(reserved(2),"t");ok(await life("finish",4));assert.equal(reserved(2),"f");
console.log("PASS TC2 removal skipped removed and defeated actors, current and deferred removal, audited no-eligible resolution and release");

for(const [i,seconds] of [90,null,90].entries()){
 const E=id(820000+i*10),A=id(820001+i*10),B=id(820002+i*10);
 const life=(op,epoch=null,duration=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:duration});
 const timer=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${id(810011)}','Outgoing',20,20,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${id(810012)}','Successor',20,20,false,'${ally.uid}',10,1,0,'enemy');`);
 ok(await life("start",null,seconds));ok(await life("pause",1));
 db(`UPDATE public.encounter_participants SET movement_spent_ft=15,movement_bonus_ft=10,action_available=false,
 bonus_action_available=false,reaction_available=false,disengaged=true,dodging=true,speed_ft=1 WHERE id='${B}'`);
 if(i===2)db(`INSERT INTO private.tc2_misses_research VALUES('${B}',2,true)`);
 ok(await gm.who.rpc("tc2_signed_remove_v1",{p_e:E,p_p:A,p_epoch:1}));
 const fresh=()=>db(`SELECT action_available AND bonus_action_available AND reaction_available AND NOT dodging AND NOT disengaged
 AND movement_spent_ft=0 AND movement_bonus_ft=0 AND speed_ft>1 AND turn_started_at IS NOT NULL FROM public.encounter_participants WHERE id='${B}'`);
 assert.equal(fresh(),"f");fail(await life("resume",1),/stale lifecycle/);assert.equal(fresh(),"f");
 ok(await life("resume",2));assert.equal(fresh(),"t");assert.equal(timer().acted,false);
 assert.equal(Boolean(timer().deadline),i===0);assert.equal(timer().held_remaining_ms,null);
 if(i===2)fail(await finish(ally,B,2),/GM decision pending/);
 else {
  ok(await ally.who.rpc("tc2_clock_core_research_v1",{p_actor:B,p_epoch:2,p_action:"dodge",p_request:randomUUID()}));
  ok(await life("pause",2));ok(await life("resume",2));assert.equal(fresh(),"f");assert.equal(timer().acted,true);
 }
 ok(await life("finish",2));
}
console.log("PASS TC2 successor fresh budgets on resume, same-turn Dodge retained, disabled and takeover clocks stopped");

for(const [base,plan] of [[830000,null],[862000,"extra"],[863000,"multi"]]){
const mover=actor,reactor=ally;
const [E,A,B,C,D,I,F,G]=Array.from({length:8},(_,i)=>id(base+1+i));
// Final scratch case fixes one d20 to exercise the lethal branch deterministically.
db(`DO $roll$
DECLARE src text:=pg_get_functiondef('private.encounter_resolve_attack_roll_v1(uuid,uuid,boolean)'::regprocedure);
 k text:='v_roll1:=floor(random()*20)::integer+1;';
BEGIN
 IF position(k IN src)=0 THEN RAISE EXCEPTION 'roll anchor drift'; END IF;
 EXECUTE replace(src,k,'IF p_attacker_id=''${B}''::uuid THEN v_roll1:=20; ELSE '||k||' END IF;');
END $roll$;`);
db(` INSERT INTO public.characters(id,name,kind) VALUES('${C}','Timer mover','npc'),('${D}','Timer reactor','npc');
 INSERT INTO public.character_sheets(character_id,sheet) VALUES('${D}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${C}','Timer mover',1,100,10,false,'${mover.uid}',20,0,0,'players'),
 ('${B}','${E}','${D}','Timer reactor',100,100,10,false,'${reactor.uid}',10,1,0,'enemy');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${I}','test-blade','Fixture Blade','Melee Weapon','npc','${D}',true,'{}','weapon_1'),
 ('${F}','test-blade','Fixture Blade','Melee Weapon','npc','${C}',true,'{}','weapon_1');`);
const ok=r=>{assert.ifError(r.error);return r.data},fail=(r,p)=>{assert.ok(r.error);assert.match(r.error.message,p)};
const life=(op,epoch=null,seconds=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:seconds});
const finish=(who,p,epoch,reason="manual")=>who.who.rpc("tc2_finish_turn_research_v1",{p_actor:p,p_epoch:epoch,p_reason:reason,p_request:randomUUID()});
const move=epoch=>mover.who.rpc("tc2_clock_move_research_v1",{p_actor:A,p_epoch:epoch,p_path:[{q:-1,r:0}],p_request:randomUUID()});
const attack=(who,w,epoch=1,req=randomUUID(),item=I)=>who.who.rpc("tc2_signed_reaction_receipt_v1",{p_window:w,p_item:item,p_epoch:epoch,p_request:req});
const state=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
const hp=()=>db(`SELECT current_hp FROM public.encounter_participants WHERE id='${A}'`);
const count=()=>db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='opportunity_attack'`);

ok(await life("start",null,90));
const first=randomUUID(),pending=randomUUID();
const strike=(epoch,request,item=plan==="multi"?G:F)=>mover.who.rpc("tc2_signed_weapon_receipt_v1",
 {p_actor:A,p_target:B,p_item:item,p_request:request,p_epoch:epoch});
const checkClosed=async()=>{
 const before=db(`SELECT current_hp,action_available FROM public.encounter_participants WHERE id='${B}'`);
 for(const epoch of [1,2]){
  const denied=await strike(epoch,pending);
  fail(denied,/TC2 clock held, expired, or stale|P13_REQUEST_REJECTED|Defeated participants cannot attack/);
 }
 assert.equal(db(`SELECT current_hp,action_available FROM public.encounter_participants WHERE id='${B}'`),before);
 assert.equal(db(`SELECT count(*) FROM private.tc2_strike WHERE actor='${A}' AND epoch=1 AND request='${first}'`),"1");
 assert.equal(db(`SELECT count(*) FROM private.tc2_strike WHERE actor='${A}'`),"1");
 assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='weapon_attack'`),"1");
 for(const table of ["private.p13_guarded_commands","public.encounter_command_requests"])
  assert.equal(db(`SELECT count(*) FROM ${table} WHERE request_id='${pending}'`),"0");
};
if(plan){
 db(`INSERT INTO public.character_sheets(character_id,sheet) VALUES('${C}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${G}','test-blade','Fixture Blade','Melee Weapon','npc','${C}',true,'{}','weapon_2');
 INSERT INTO private.tc2_attack_plan VALUES('${A}',2,${plan==="multi"?`ARRAY['${F}','${G}']::uuid[]`:"NULL"});`);
 assert.equal(ok(await strike(1,first,F)).requestId,first);
 assert.equal(state().acted,true);
}
const opened=ok(await move(1)),req=randomUUID();
const result=ok(await attack(reactor,opened.reactionWindowId,1,req));
assert.equal(result.attack.hit,true);assert.equal(hp(),"0");assert.equal(count(),"1");
assert.equal(state().epoch,2);assert.equal(state().deadline,null);assert.equal(state().held_remaining_ms,90000);
assert.equal(db(`SELECT status='paused' AND active_participant_id IS NULL AND tc2_next_id='${B}' FROM public.encounters WHERE id='${E}'`),"t");
assert.equal(db(`SELECT private.tc2_reserved('${C}',NULL)`),"t");
assert.equal(db(`SELECT count(*) FROM private.tc2_misses_research WHERE participant_id='${A}'`),"0");
assert.deepEqual(ok(await attack(reactor,opened.reactionWindowId,1,req)),result);assert.equal(count(),"1");
fail(await finish(gm,A,1,"timeout"),/stale or inactive/);
fail(await reactor.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:"resume",p_epoch:2,p_seconds:null}),/GM required/);
const tick=epoch=>db(`SELECT private.tc2_defeat_tick('${E}',${epoch})`);
assert.equal(tick(2),"f");
if(plan)await checkClosed();
fail(await reactor.who.rpc("tc2_hold_defeat_v1",{p_e:E,p_epoch:2}),/GM required/);
assert.equal(db(`SELECT has_function_privilege('authenticated','private.tc2_defeat_tick(uuid,bigint)','EXECUTE')`),"f");
await new Promise(resolve=>setTimeout(resolve,3100));
// Probe alternate outcomes inside rolled-back transactions before normal advancement.
for(const change of [
 `UPDATE public.encounter_participants SET current_hp=1,is_defeated=false WHERE id='${A}'`,
 `UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${B}'`,
 `INSERT INTO private.tc2_misses_research VALUES('${B}',2,true)`,
 `UPDATE private.tc2_defeat_delay SET held=true WHERE encounter_id='${E}'`
]){
 assert.equal(db(`BEGIN; ${change}; SELECT private.tc2_defeat_tick('${E}',2); ROLLBACK;`),"f");
 assert.equal(state().deadline,null);
}
console.log("PASS TC2 recovery worker suppresses advance after revival, successor defeat, takeover or GM hold");
assert.equal(tick(1),"f");assert.equal(tick(2),"t");assert.equal(tick(2),"f");
assert.ok(state().deadline);assert.equal(db(`SELECT active_participant_id FROM public.encounters WHERE id='${E}'`),B);
assert.equal(db(`SELECT reaction_available AND action_available AND bonus_action_available FROM public.encounter_participants WHERE id='${B}'`),"t");
assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='fixture_defeat_hold'`),"1");
if(plan){
 await checkClosed();
 assert.equal(state().acted,false);
 assert.equal(count(),"1");
 console.log("PASS TC2 lethal",plan,"remaining strike rejected during delay and after handoff for old and successor epochs");
}
ok(await life("finish",2));
console.log("PASS TC2 defeat committed once, three-second worker advance, reserved mover, no strike, successor initialized");
}

{
 const E=id(840000),A=id(840001),B=id(840002),C=id(840003),D=id(840004);
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');`);
 for(const [i,p] of [A,B,C,D].entries()){
  db(`INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
  VALUES('${p}','${E}','${id(810011+i)}','Save ${i}',20,20,false,'${i?ally.uid:actor.uid}',${20-i},${i},0,'players');`);
 }
 const life=(op,epoch=null,seconds=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:seconds});
 const policy=(who,revision)=>who.who.rpc("tc2_recovery_policy_v1",{p_actor:B,p_revision:revision,p_choice:"death-saves",p_reason:"Promoted during encounter"});
 const end=(epoch,req)=>actor.who.rpc("tc2_finish_turn_research_v1",{p_actor:A,p_epoch:epoch,p_reason:"manual",p_request:req});
 const row=p=>JSON.parse(db(`SELECT to_jsonb(r) FROM private.tc2_recovery r WHERE participant='${p}'`));
 ok(await life("start",null,90));
 db(`INSERT INTO private.tc2_recovery(participant,baseline) VALUES('${B}','defeated'),('${C}','death-saves'),('${D}','death-saves');
 UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE encounter_id='${E}' AND id<>'${A}';
 INSERT INTO private.tc2_misses_research(participant_id,misses) VALUES('${B}',1);`);
 fail(await policy(ally,0),/GM required/);
 const edits=await Promise.all([policy(gm,0),policy(gm,0)]);
 assert.equal(edits.filter(x=>!x.error).length,1);fail(edits.find(x=>x.error),/policy unavailable/);
 assert.equal(db(`SELECT count(*) FROM private.tc2_policy_history WHERE participant='${B}' AND gm='${gm.uid}'`),"1");
 const req=randomUUID();const pair=await Promise.all([end(1,req),end(1,req)]);
 assert.deepEqual(ok(pair[0]),ok(pair[1]));
 assert.equal(row(B).successes,1);assert.equal(row(C).failures,2);assert.equal(row(D).failures,1);
 fail(await end(1,randomUUID()),/stale or inactive/);
 ok(await end(2,randomUUID()));assert.equal(row(C).outcome,"dead");assert.equal(row(B).successes,2);
 ok(await end(3,randomUUID()));assert.equal(row(B).outcome,"stable");assert.equal(row(B).successes,0);
 assert.equal(row(D).failures,0);
 assert.equal(db(`SELECT count(*) FROM private.tc2_recovery_events WHERE participant IN ('${B}','${C}','${D}')`),"8");
 assert.equal(db(`SELECT misses FROM private.tc2_misses_research WHERE participant_id='${B}'`),"1");
 assert.equal(db(`SELECT active_participant_id FROM public.encounters WHERE id='${E}'`),D);
 assert.equal(db(`SELECT current_hp=1 AND NOT is_defeated AND action_available FROM public.encounter_participants WHERE id='${D}'`),"t");
 assert.equal(db(`SELECT deadline IS NOT NULL AND NOT acted FROM private.tc2_turn_research WHERE encounter_id='${E}'`),"t");
 fail(await policy(gm,1),/policy unavailable/);
 ok(await life("finish",4));
 console.log("PASS TC2 saves signed GM revision race, duplicate End Turn, eight rolls, stable/dead/natural 20 recovery, no strike");
}

{
 const E=id(850000),A=id(850001),B=id(850002),C=id(850003),HW=id(850004);
 db(`INSERT INTO public.characters(id,name,kind) VALUES('${C}','Recovery healer','npc');
 INSERT INTO public.character_progression VALUES('${C}','${id(800006)}',3);
 INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat)
 VALUES('${HW}','${C}','${id(800009)}','class','cleric',true,false,'wis');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${C}','Healer',20,20,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${id(810012)}','Patient',20,20,false,'${ally.uid}',10,1,0,'players');`);
 const life=(op,epoch=null,seconds=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:seconds});
 ok(await life("start",null,90));
 db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${B}';
 INSERT INTO private.tc2_recovery(participant,baseline,outcome) VALUES('${B}','death-saves','stable');`);
 const state=()=>JSON.parse(db(`SELECT to_jsonb(r) FROM private.tc2_recovery r WHERE participant='${B}'`));
 const cast=(req,epoch)=>actor.who.rpc("tc2_signed_bonus_receipt_v1",{p_actor:A,p_target:B,p_assignment:HW,p_level:1,p_epoch:epoch,p_request:req});
 const slots=()=>db(`SELECT slots_remaining FROM public.character_spell_slots WHERE character_id='${C}' AND slot_level=1`);
 db(`SELECT public.encounter_apply_healing_internal_v1('${B}',0)`);
 assert.equal(db(`SELECT is_defeated FROM public.encounter_participants WHERE id='${B}'`),"t");
 db(`UPDATE public.encounter_participants SET damage_immunities=ARRAY['fire'] WHERE id='${B}';
 SELECT private.tc2_zero_damage('${B}',10,'fire',true)`);
 assert.equal(state().outcome,"stable");
 for(const [amount,crit] of [[20,false],[1,true]]){
  const outcome=db(`BEGIN; SELECT private.tc2_zero_damage('${B}',${amount},'force',${crit});
  SELECT coalesce(outcome,failures::text) FROM private.tc2_recovery WHERE participant='${B}'; ROLLBACK;`);
  assert.equal(outcome.split("\n").at(-1),crit?"2":"dead");
 }
 db(`SELECT private.tc2_zero_damage('${B}',1,'force',false)`);
 assert.equal(state().outcome,null);assert.equal(state().failures,1);
 db(`INSERT INTO public.encounter_timed_effects(encounter_id,participant_id,source_participant_id,effect_key,remaining_target_turn_starts,expiry_trigger)
 VALUES('${E}','${B}','${A}','chill_touch_no_healing',1,'source_turn_end')`);
 const blocked=ok(await cast(randomUUID(),1));assert.equal(blocked.healing.healingPrevented,true);
 assert.ok(!('preventionSourceId' in blocked.healing));assert.equal(state().failures,1);assert.equal(slots(),"2");
 db(`DELETE FROM public.encounter_timed_effects WHERE participant_id='${B}';
 UPDATE private.tc2_recovery SET outcome='stable',failures=0 WHERE participant='${B}'`);
 ok(await finish(actor,A,1));
 db(`UPDATE private.tc2_recovery SET outcome='dead' WHERE participant='${B}'`);
 fail(await cast(randomUUID(),2),/resurrection required/);assert.equal(slots(),"2");
 db(`UPDATE private.tc2_recovery SET outcome=NULL,failures=2,successes=1 WHERE participant='${B}'`);
 const req=randomUUID(),healed=ok(await cast(req,2));
 assert.ok(healed.healing.healing>0);assert.equal(state().failures,0);assert.equal(state().successes,0);
 assert.deepEqual(ok(await cast(req,2)),healed);assert.equal(slots(),"1");
 ok(await finish(actor,A,2));assert.equal(db(`SELECT active_participant_id FROM public.encounters WHERE id='${E}'`),B);
 ok(await life("finish",3));
 console.log("PASS TC2 vitality original Healing Word and Chill Touch helper, blocked and zero healing, death rollback, counter reset, replay and initiative");
 console.log("PASS TC2 vitality private zero-HP damage probes for immunity, destabilization, critical and massive damage");
}

// Test boundaries independently from the signed encounter scenarios.
const probe=id(869999);
const cases=[
 [{},1],[{fighter:4,wizard:16},1],[{fighter:5},2],[{fighter:10},2],
 [{fighter:11},3],[{fighter:19},3],[{fighter:20},4],
 [{fighter:4,barbarian:4},1],[{fighter:5,paladin:5},2],
 [{fighter:11,ranger:5},3],[{fighter:20,monk:1},1],[{wizard:20},1]
];
for(const key of ["barbarian","monk","paladin","ranger"])
 cases.push([{[key]:4},1],[{[key]:5},2],[{[key]:20},2]);
const seed=(c,levels)=>Object.entries(levels).map(([k,v])=>
 `INSERT INTO private.tc2_class_snapshot VALUES('${c}','${k}',${v});`).join("\n");
const actual=db(cases.map(([levels])=>
 `BEGIN; ${seed(probe,levels)} SELECT private.tc2_attack_count('${probe}'); ROLLBACK;`).join("\n"));
assert.deepEqual(actual.split("\n").map(Number),cases.map(([,n])=>n));
assert.equal(db("SELECT has_table_privilege('authenticated','private.tc2_class_snapshot','INSERT') OR has_function_privilege('authenticated','private.tc2_attack_count(uuid)','EXECUTE')"),"f");
console.log("PASS TC2 progression",cases.length,"boundaries, class-local levels, nonstacking and private access");

for(const [base,levels,limit] of [[860000,{fighter:5,paladin:5},2],[861000,null,2],
 [864000,{fighter:11,ranger:5},3],[865000,{fighter:20},4]]){
 const multi=levels===null;
 const [E,A,B,C,I,J,X,Y,Z]=Array.from({length:9},(_,i)=>id(base+i));
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');`);
 for(const [i,p] of [A,B,C].entries()){
  const c=[X,Y,Z][i];
  db(`INSERT INTO public.characters(id,name,kind) VALUES('${c}','Sequence ${i}','npc');
  INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,is_hidden,controller_user_id,initiative,q,r,team)
  VALUES('${p}','${E}','${c}','Sequence ${i}',100,100,100,false,'${i?ally.uid:actor.uid}',${20-i},${i===1?1:i===2?-1:0},${i===2?1:0},'${i?"enemy":"players"}');`);
 }
 db(`INSERT INTO public.character_sheets(character_id,sheet) VALUES('${X}','{"meta":{"classKey":"fighter","level":20},"proficiencyBonus":2}');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${I}','test-blade','Fixture Blade','Melee Weapon','npc','${X}',true,'{}','weapon_1'),
 ('${J}','test-blade','Fixture Blade','Melee Weapon','npc','${X}',true,'{}','weapon_2');
 ${seed(X,levels??{})}
 INSERT INTO private.tc2_attack_plan SELECT id,${multi?'2':'private.tc2_attack_count(character_id)'},${multi?`ARRAY['${I}','${J}']::uuid[]`:"NULL::uuid[]"} FROM public.encounter_participants WHERE id='${A}';`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const strike=(item=I,target=B,req=randomUUID(),epoch=1,who=actor)=>who.who.rpc("tc2_signed_weapon_receipt_v1",
  {p_actor:A,p_target:target,p_item:item,p_epoch:epoch,p_request:req});
 const dodge=epoch=>actor.who.rpc("tc2_clock_core_research_v1",{p_actor:A,p_epoch:epoch,p_action:"dodge",p_request:randomUUID()});
 const verify=n=>{
  assert.equal(db(`SELECT count(*) FROM private.tc2_strike WHERE actor='${A}'`),String(n));
  assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='weapon_attack'`),String(n));
 };
 ok(await life("start"));
 fail(await strike(I,B,randomUUID(),1,outsider),/controller required/);
 if(multi)fail(await strike(J),/Wrong Multiattack step/);
 verify(0);
 const req=randomUUID();
 const [first,repeated]=await Promise.all([strike(I,B,req),strike(I,B,req)]);
 assert.deepEqual(ok(first),ok(repeated));verify(1);
 assert.equal(db(`SELECT action_available FROM public.encounter_participants WHERE id='${A}'`),"f");
 assert.ok((await dodge(1)).error);
 if(multi)fail(await strike(I),/Wrong Multiattack step/);
 const item=multi?J:I;
 for(let n=2;n<limit;n++)ok(await strike(I,C));
 const race=await Promise.all([strike(item,B),strike(item,C)]);
 assert.equal(race.filter(x=>!x.error).length,1,JSON.stringify(race.map(x=>x.error)));
 fail(race.find(x=>x.error),/Action already spent/);
 fail(await strike(item),/Action already spent/);verify(limit);
 ok(await finish(actor,A,1));ok(await finish(ally,B,2));ok(await finish(ally,C,3));
 assert.deepEqual(ok(await strike(I,B,req)),first.data);
 ok(await dodge(4));
 fail(await strike(I,B,randomUUID(),4),/Action already spent/);verify(limit);

 ok(await finish(actor,A,4));ok(await finish(ally,B,5));ok(await finish(ally,C,6));
 const epoch=7,weapon=id(base+9);
 db(`INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${weapon}','test-blade','Fixture Blade','Melee Weapon','npc','${Y}',true,'{}','weapon_1');`);
 ok(await strike(I,B,randomUUID(),epoch));verify(limit+1);
 const walk=()=>actor.who.rpc("tc2_clock_move_research_v1",{p_actor:A,p_epoch:epoch,p_path:[{q:-1,r:0}],p_request:randomUUID()});
 const opened=ok(await walk());assert.ok(opened.reactionRequired);
 const retry=randomUUID();
 assert.equal(db(`SELECT held_remaining_ms IS NOT NULL AND epoch=7 FROM private.tc2_turn_research WHERE encounter_id='${E}'`),"t");
 fail(await strike(item,C,retry,epoch),/^TC2 clock held, expired, or stale$/);verify(limit+1);
 const response=ok(await ally.who.rpc("tc2_signed_reaction_receipt_v1",
  {p_window:opened.reactionWindowId,p_item:weapon,p_epoch:epoch,p_request:randomUUID()}));
 assert.equal(response.reactionSpent,true);
 const position=()=>db(`SELECT q FROM public.encounter_participants WHERE id='${A}'`);
 if(position()==="0")assert.equal(ok(await walk()).reactionRequired,false);
 assert.equal(position(),"-1");
 assert.equal(db(`SELECT acted FROM private.tc2_turn_research WHERE encounter_id='${E}'`),"t");
 // Inject a late failure after the source has written its budget and log.
 const snapshot=()=>db(`SELECT jsonb_agg(to_jsonb(p) ORDER BY id) FROM public.encounter_participants p WHERE encounter_id='${E}';
 SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}';
 SELECT version FROM public.encounters WHERE id='${E}'`);
 const before=snapshot();
 db(`CREATE FUNCTION private.tc2_abort_log() RETURNS trigger LANGUAGE plpgsql AS $fault$
 BEGIN RAISE EXCEPTION 'TC2 injected log failure'; END $fault$;
 CREATE TRIGGER tc2_abort_log AFTER INSERT ON public.encounter_combat_log FOR EACH ROW
 WHEN (NEW.event_type='weapon_attack' AND NEW.encounter_id='${E}') EXECUTE FUNCTION private.tc2_abort_log();`);
 try{
  fail(await strike(item,C,retry,epoch),/TC2 injected log failure/);
  assert.equal(snapshot(),before);verify(limit+1);
  for(const table of ["private.p13_guarded_commands","public.encounter_command_requests"])
   assert.equal(db(`SELECT count(*) FROM ${table} WHERE request_id='${retry}'`),"0");
 }finally{
  db("DROP TRIGGER tc2_abort_log ON public.encounter_combat_log; DROP FUNCTION private.tc2_abort_log()");
 }
 const last=ok(await strike(item,C,retry,epoch));
 assert.equal(last.targetId,C);assert.deepEqual(ok(await strike(item,C,retry,epoch)),last);
 for(let n=2;n<limit;n++)ok(await strike(I,B,randomUUID(),epoch));
 fail(await strike(item,C,randomUUID(),epoch),/Action already spent/);verify(2*limit);
 ok(await life("finish",epoch));
 console.log("PASS TC2 progression signed",JSON.stringify(levels),limit);
 console.log("PASS TC2 sequence",multi?"Multiattack":"Extra Attack","fresh round, reaction hold, movement, late rollback and same-key retry");
 console.log("PASS TC2 sequence",multi?"ordered Multiattack":"Extra Attack","duplicate, final strike race, replay and Dodge exclusion");
}

{
 const [X,Y,I,K,L]=[870001,870002,870003,870004,870005].map(id);
 db(`INSERT INTO public.characters(id,name,kind) VALUES('${X}','Enrollment actor','npc'),('${Y}','Enrollment target','npc');
 INSERT INTO public.character_sheets(character_id,sheet) VALUES('${X}','{"meta":{"classKey":"fighter","level":20},"proficiencyBonus":2}');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${I}','test-blade','Fixture Blade','Melee Weapon','npc','${X}',true,'{}','weapon_1');
 INSERT INTO private.tc2_catalog(id,class_key,class_name,source,ruleset) VALUES
 ('${K}','fighter','Fighter','XPHB','2024'),('${L}','fighter','Fighter','PHB','2014');`);
 assert.equal(db("SELECT has_function_privilege('authenticated','private.tc2_enroll(uuid)','EXECUTE') OR has_table_privilege('authenticated','private.tc2_progression','UPDATE')"),"f");
 for(const [index,limit] of [1,1,1,2,3,3,4].entries()){
  const base=870100+index*10,E=id(base),A=id(base+1),B=id(base+2);
  if(index===1)db(`INSERT INTO private.tc2_progression(character_id,class_id,class_level) VALUES('${X}','${L}',20)`);
  if(index===2)db(`UPDATE private.tc2_progression SET class_id='${K}',class_level=4 WHERE character_id='${X}'`);
  db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
  INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
  INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,is_hidden,controller_user_id,initiative,q,r,team)
  VALUES('${A}','${E}','${X}','Enrollment actor',100,100,100,false,'${actor.uid}',20,0,0,'players'),
  ('${B}','${E}','${Y}','Enrollment target',100,100,100,false,'${ally.uid}',10,1,0,'enemy');`);
  const enroll=()=>Number(db(`SELECT private.tc2_enroll('${A}')`));
  db(`INSERT INTO private.tc2_auto_scope VALUES('${E}')`);
  if(index<5)assert.equal(enroll(),limit);
  if(index===2)db(`UPDATE private.tc2_progression SET class_level=5 WHERE character_id='${X}'`);
  if(index<5)assert.equal(enroll(),limit);
  const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
  const snapshots=()=>db(`SELECT string_agg(strikes::text,',' ORDER BY actor) FROM private.tc2_enrolled WHERE actor IN ('${A}','${B}')`);
  if(index<5)ok(await life("start"));
  else {
   assert.equal(snapshots(),"");
   fail(await actor.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:"start",p_epoch:null,p_seconds:90}),/GM required/);
   assert.equal(snapshots(),"");
   const tag="tc2_writer_"+index;
   const writer=spawn("psql",["-X","-qAt","-v","ON_ERROR_STOP=1"],{env:{...e,PGUSER:"postgres",PGAPPNAME:tag},timeout:15000});
   const closed=new Promise(resolve=>writer.once("close",resolve));
   const until=async condition=>{
    for(let n=0;n<80;n++){
     if(db(`SELECT EXISTS(SELECT FROM pg_stat_activity w WHERE w.application_name='${tag}' AND ${condition})`)==="t")return;
     await new Promise(resolve=>setTimeout(resolve,30));
    }
    assert.fail("Writer barrier failed "+condition);
   };
   let start;
   try{
    writer.stdin.write(`BEGIN; UPDATE private.tc2_progression SET class_level=20 WHERE character_id='${X}' AND class_level=11;\n`);
    await until("w.state='idle in transaction'");
    start=Promise.resolve(life("start"));
    await until("EXISTS(SELECT FROM pg_stat_activity s WHERE w.pid=ANY(pg_blocking_pids(s.pid)) AND s.query LIKE '%tc2_signed_bridge_lifecycle_v1%')");
    assert.equal(snapshots(),"");
    assert.equal(db(`SELECT status FROM public.encounters WHERE id='${E}'`),"draft");
    writer.stdin.end(index===5?"ROLLBACK;\n":"COMMIT;\n");
   }finally{
    if(!writer.stdin.writableEnded)writer.stdin.end("ROLLBACK;\n");
    assert.equal(await closed,0);
   }
   ok(await start);
   assert.equal(db(`SELECT class_level FROM private.tc2_progression WHERE character_id='${X}'`),index===5?"11":"20");
   fail(await life("start"),/already initialized/);
  }
  assert.equal(snapshots(),limit+",1");
  assert.throws(enroll,/query returned no rows/);
  const strike=(epoch,req=randomUUID())=>actor.who.rpc("tc2_signed_weapon_receipt_v1",
   {p_actor:A,p_target:B,p_item:I,p_epoch:epoch,p_request:req});
  const extra=(source,epoch,req=randomUUID(),who=actor)=>who.who.rpc("tc2_signed_extra_attack_v1",
   {p_actor:A,p_target:B,p_item:I,p_epoch:epoch,p_request:req,p_source:source});
  const charges=()=>Number(db(`SELECT surges FROM private.tc2_grant_pool WHERE actor='${A}'`));
  if(index===6){
   db(`INSERT INTO private.tc2_grant_pool VALUES('${A}',2,3)`);
   fail(await extra("unknown",1),/unsupported additional action/);
   assert.equal(charges(),2);
  }
  const leading=index===4?"surge":index===5?"haste":null;
  if(leading)db(`INSERT INTO private.tc2_grant_pool VALUES('${A}',1,1)`);
  const available=()=>db(`SELECT action_available FROM public.encounter_participants WHERE id='${A}'`);
  const snapshot=()=>db(`SELECT jsonb_agg(to_jsonb(p) ORDER BY id) FROM public.encounter_participants p WHERE encounter_id='${E}';
   SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}';
   SELECT version FROM public.encounters WHERE id='${E}';
   SELECT to_jsonb(g) FROM private.tc2_grant_pool g WHERE actor='${A}';
   SELECT count(*) FROM private.tc2_grant_use WHERE actor='${A}';
   SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}'`);
  let extraCount=0;
  for(const epoch of (index===6?[1,3,5]:[1,3])){
   if(leading&&epoch===1){
    const key=randomUUID(),before=snapshot();
    assert.equal(available(),"t");
    db(`CREATE FUNCTION private.tc2_fail_grant() RETURNS trigger LANGUAGE plpgsql AS $fault$
     BEGIN RAISE EXCEPTION 'TC2 grant log failure'; END $fault$;
     CREATE TRIGGER tc2_fail_grant AFTER INSERT ON public.encounter_combat_log FOR EACH ROW
     WHEN (NEW.event_type='weapon_attack' AND NEW.encounter_id='${E}') EXECUTE FUNCTION private.tc2_fail_grant();`);
    try{
     fail(await extra(leading,epoch,key),/TC2 grant log failure/);
     assert.equal(snapshot(),before);
     for(const table of ["private.p13_guarded_commands","public.encounter_command_requests"])
      assert.equal(db(`SELECT count(*) FROM ${table} WHERE request_id='${key}'`),"0");
    }finally{
     db("DROP TRIGGER tc2_fail_grant ON public.encounter_combat_log; DROP FUNCTION private.tc2_fail_grant()");
    }
    const result=ok(await extra(leading,epoch,key));
    assert.deepEqual(ok(await extra(leading,epoch,key)),result);
    assert.equal(available(),"t");assert.equal(charges(),leading==="surge"?0:1);
    assert.equal(db(`SELECT acted FROM private.tc2_turn_research WHERE encounter_id='${E}'`),"t");
    extraCount++;
   }
   const req=randomUUID(),first=ok(await strike(epoch,req));
   if(leading&&epoch===1){
    assert.equal(available(),"f");
    const other=leading==="surge"?"haste":"surge";
    ok(await extra(other,epoch));extraCount++;
    for(let n=1;n<limit;n++){ok(await extra("surge",epoch));extraCount++;}
    for(const source of ["surge","haste"])fail(await extra(source,epoch),/additional attack spent/);
    assert.equal(available(),"f");assert.equal(charges(),0);
   }
   if(leading&&epoch===3){
    fail(await extra("surge",epoch),/surge depleted/);
    fail(await extra("haste",epoch),/haste inactive/);
   }
   if(index===3&&epoch===1)db(`UPDATE private.tc2_progression SET class_level=11 WHERE character_id='${X}'`);
   assert.deepEqual(ok(await strike(epoch,req)),first);
   for(let n=1;n<limit;n++)ok(await strike(epoch));
   fail(await strike(epoch),/Action already spent/);
   if(index===0)fail(await extra("surge",epoch),/grant missing/);
   if(index===6&&epoch<5){
    fail(await extra("surge",epoch,randomUUID(),outsider),/controller required/);
    fail(await extra("magic",epoch),/unsupported additional action/);
    const key=randomUUID();
    const pair=await Promise.all([extra("surge",epoch,key),extra("surge",epoch,key)]);
    assert.deepEqual(ok(pair[0]),ok(pair[1]));
    assert.equal(charges(),epoch===1?1:0);
    fail(await extra("haste",epoch,key),/P13_REQUEST_CONFLICT/);
    fail(await strike(epoch,key),/P13_REQUEST_CONFLICT/);
    const race=await Promise.all([extra("haste",epoch),extra("haste",epoch)]);
    assert.equal(race.filter(x=>!x.error).length,1);
    fail(race.find(x=>x.error),/additional attack spent/);
    for(let n=1;n<limit;n++)ok(await extra("surge",epoch));
    fail(await extra("surge",epoch),/additional attack spent/);
    assert.equal(charges(),epoch===1?1:0);
    fail(await strike(epoch),/Action already spent/);
    extraCount+=limit+1;
   }
   if(epoch===5){
    fail(await extra("surge",epoch),/surge depleted/);
    fail(await extra("haste",epoch),/haste inactive/);
    assert.equal(db(`SELECT count(*) FROM private.tc2_grant_use WHERE actor='${A}'`),"10");
   }
   if(epoch===1||(index===6&&epoch===3)){ok(await finish(actor,A,epoch));ok(await finish(ally,B,epoch+1));}
  }
  assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='weapon_attack'`),String(limit*(index===6?3:2)+extraCount));
  ok(await life("finish",index===6?5:3));
  if(leading)console.log("PASS TC2 grants",leading,"first, late rollback, same-key retry, interleaved ordinary strikes and independent limits");
  if(index===6)console.log("PASS TC2 grants signed 4+4+1 twice, then 4, replay isolation, Haste race, expiry and Surge depletion");
 }
 console.log("PASS TC2 automatic enrollment observed writer blocking, rollback 3, commit 4, GM gate, duplicate start and preserved draft");
 console.log("PASS TC2 enrollment pinned progression DDL, missing and legacy fallback, draft freeze, active denial, fresh encounter 1/2/3, replay and round reset");
}

// Private termination events simulate already resolved effect lifecycle commands.
for(const [i,reason] of ["expired","dispelled","concentration-lost","dismissed","gm-removed"].entries()){
 const [E,A,B,X,Y,I,cast]=Array.from({length:7},(_,n)=>id(871000+i*10+n));
 db(`INSERT INTO public.characters(id,name,kind) VALUES('${X}','Haste target','npc'),('${Y}','Other actor','npc');
 INSERT INTO public.character_sheets(character_id,sheet) VALUES('${X}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${I}','test-blade','Fixture Blade','Melee Weapon','npc','${X}',true,'{}','weapon_1');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${X}','Haste target',100,100,100,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${Y}','Other actor',100,100,100,false,'${ally.uid}',10,1,0,'enemy');
 INSERT INTO private.tc2_enrolled VALUES('${A}',2);
 INSERT INTO private.tc2_attack_plan VALUES('${A}',2,NULL);
 INSERT INTO private.tc2_grant_pool VALUES('${A}',1,99);
 INSERT INTO private.tc2_haste_instance(actor,cast_id,expires_after_epoch) VALUES('${A}','${cast}',${i===0?1:"NULL"});`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const extra=(source,epoch,req=randomUUID())=>actor.who.rpc("tc2_signed_extra_attack_v1",{p_actor:A,p_target:B,p_item:I,p_epoch:epoch,p_request:req,p_source:source});
 const strike=(epoch,req=randomUUID())=>actor.who.rpc("tc2_signed_weapon_receipt_v1",{p_actor:A,p_target:B,p_item:I,p_epoch:epoch,p_request:req});
 const end=(key=cast)=>db(`SELECT private.tc2_end_haste('${A}','${key}','${reason}')`);
 const effect=()=>JSON.parse(db(`SELECT to_jsonb(h) FROM private.tc2_haste_instance h WHERE actor='${A}'`));
 const reject=async epoch=>{
  const req=randomUUID();
  fail(await strike(epoch,req),/haste lethargy/);
  fail(await extra("surge",epoch,req),/haste lethargy/);
  fail(await actor.who.rpc("tc2_clock_core_research_v1",{p_actor:A,p_epoch:epoch,p_action:"dash",p_request:req}),/haste lethargy/);
  fail(await actor.who.rpc("tc2_clock_move_research_v1",{p_actor:A,p_epoch:epoch,p_path:[{q:-1,r:0}],p_request:req}),/haste lethargy/);
  assert.equal(db(`SELECT count(*) FROM private.p13_guarded_commands WHERE request_id='${req}'`),"0");
 };
 assert.equal(db("SELECT has_function_privilege('authenticated','private.tc2_end_haste(uuid,uuid,text)','EXECUTE')"),"f");
 ok(await life("start"));
 const key=randomUUID(),receipt=ok(await extra("haste",1,key));
 assert.equal(end(randomUUID()),"f");assert.equal(effect().ended_epoch,null);
 if(i!==0&&i%2===0){assert.equal(end(),"t");await reject(1);}
 if(i===0){
  ok(await life("pause",1));assert.equal(effect().ended_epoch,null);
  ok(await life("resume",1));assert.equal(effect().ended_epoch,null);
 }
 ok(await finish(actor,A,1));
 const moveB=(epoch,q)=>ally.who.rpc("tc2_clock_move_research_v1",{p_actor:B,p_epoch:epoch,p_path:[{q,r:0}],p_request:randomUUID()});
 const react=(epoch,window,req=randomUUID())=>actor.who.rpc("tc2_signed_reaction_receipt_v1",{p_window:window,p_item:I,p_epoch:epoch,p_request:req});
 if(i===1){
  // A pending window is valid when created, then the reactor loses Haste.
  const opened=ok(await moveB(2,2));assert.ok(opened.reactionRequired);
  assert.equal(end(),"t");
  const req=randomUUID();
  fail(await react(2,opened.reactionWindowId,req),/haste lethargy/);
  assert.equal(db(`SELECT count(*) FROM private.p13_guarded_commands WHERE request_id='${req}'`),"0");
  assert.equal(db(`SELECT status FROM public.encounter_reaction_windows WHERE id='${opened.reactionWindowId}'`),"pending");
  ok(await actor.who.rpc("tc2_clock_pass_research_v1",{p_window:opened.reactionWindowId,p_epoch:2,p_request:randomUUID()}));
  if(db(`SELECT q FROM public.encounter_participants WHERE id='${B}'`)==="1")assert.equal(ok(await moveB(2,2)).reactionRequired,false);
 }else{
  if(i%2===1)assert.equal(end(),"t");
  assert.equal(ok(await moveB(2,2)).reactionRequired,false);
  assert.equal(db(`SELECT count(*) FROM public.encounter_reaction_windows WHERE encounter_id='${E}'`),"0");
 }
 assert.equal(ok(await moveB(2,1)).reactionRequired,false);
 assert.equal(db(`SELECT reaction_available FROM public.encounter_participants WHERE id='${A}'`),"t");
 if(i===0)assert.equal(effect().ended_epoch,1);
 const ended=effect();assert.equal(ended.ended_reason,reason);
 assert.equal(end(),"f");assert.deepEqual(effect(),ended);
 assert.deepEqual(ok(await extra("haste",1,key)),receipt);
 ok(await finish(ally,B,2));await reject(3);
 // An involuntary missed turn due to lethargy must not penalize its player.
 db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
 const transition=ok(await finish(gm,A,3,"timeout"));
 assert.equal(transition.missed,false);assert.equal(effect().recovered_epoch,3);
 const reopened=ok(await moveB(4,2));assert.ok(reopened.reactionRequired);
 const reactKey=randomUUID(),reaction=ok(await react(4,reopened.reactionWindowId,reactKey));
 assert.equal(reaction.reactionSpent,true);assert.deepEqual(ok(await react(4,reopened.reactionWindowId,reactKey)),reaction);
 if(db(`SELECT q FROM public.encounter_participants WHERE id='${B}'`)==="1")assert.equal(ok(await moveB(4,2)).reactionRequired,false);
 assert.equal(ok(await moveB(4,1)).reactionRequired,false);
 ok(await finish(ally,B,4));ok(await strike(5));ok(await strike(5));ok(await extra("surge",5));
 fail(await extra("haste",5),/haste inactive/);
 assert.equal(end(),"f");assert.equal(effect().recovered_epoch,3);
 ok(await life("finish",5));
 console.log("PASS TC2 haste duration",reason,"suppressed and recovered reactions, pending pass,");
 console.log("PASS TC2 haste termination",reason,"identity, replay, lethargy, exempt timeout and recovery");
}

{
 const [E,A,B,X,Y,I,J,cast]=Array.from({length:8},(_,n)=>id(872000+n));
 db(`INSERT INTO public.characters(id,name,kind) VALUES('${X}','Haste mover','npc'),('${Y}','Weapon reactor','npc');
 INSERT INTO public.character_sheets(character_id,sheet) VALUES('${X}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}'),('${Y}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${I}','test-blade','Fixture Blade','Melee Weapon','npc','${X}',true,'{}','weapon_1'),
 ('${J}','test-blade','Fixture Blade','Melee Weapon','npc','${Y}',true,'{}','weapon_1');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${X}','Haste mover',100,100,100,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${Y}','Weapon reactor',100,100,100,false,'${ally.uid}',10,1,0,'enemy');
 INSERT INTO private.tc2_enrolled VALUES('${A}',1),('${B}',1);
 INSERT INTO private.tc2_grant_pool VALUES('${A}',0,2),('${B}',1,NULL);
 INSERT INTO private.tc2_haste_instance(actor,cast_id,expires_after_epoch) VALUES('${A}','${cast}',2);`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const base=Number(db(`SELECT greatest(0,public.encounter_canonical_speed_ft_v1('${X}')-private.encounter_timed_speed_penalty_ft_v1('${A}'))`));
 const dash=(epoch)=>actor.who.rpc("tc2_clock_core_research_v1",{p_actor:A,p_epoch:epoch,p_action:"dash",p_request:randomUUID()});
 const move=(who,a,epoch,q)=>who.who.rpc("tc2_clock_move_research_v1",{p_actor:a,p_epoch:epoch,p_path:[{q,r:0}],p_request:randomUUID()});
 const attack=(epoch)=>ally.who.rpc("tc2_signed_weapon_receipt_v1",{p_actor:B,p_target:A,p_item:J,p_epoch:epoch,p_request:randomUUID()});
 const extra=(epoch)=>ally.who.rpc("tc2_signed_extra_attack_v1",{p_source:"surge",p_actor:B,p_target:A,p_item:J,p_epoch:epoch,p_request:randomUUID()});
 ok(await life("start"));assert.ok(base>0);
 assert.equal(ok(await dash(1)).movementBonusFt,2*base);
 const opened=ok(await move(actor,A,1,-1));assert.ok(opened.reactionRequired);
 assert.equal(opened.speedFt,2*base);
 const reaction=ok(await ally.who.rpc("tc2_signed_reaction_receipt_v1",{p_window:opened.reactionWindowId,p_item:J,p_epoch:1,p_request:randomUUID()}));
 assert.equal(reaction.attack.targetAc,102);
 if(db(`SELECT q FROM public.encounter_participants WHERE id='${A}'`)==="0"){
  const m=ok(await move(actor,A,1,-1));assert.equal(m.reactionRequired,false);
  assert.equal(m.speedFt,2*base);assert.equal(m.remainingFt,4*base-5);
 }
 ok(await finish(actor,A,1));assert.equal(ok(await move(ally,B,2,0)).reactionRequired,false);
 db(`UPDATE public.encounter_participants SET armor_class=101 WHERE id='${A}'`);
 for(const result of [ok(await attack(2)),ok(await extra(2))]){
  assert.equal(result.baseTargetAc,101);assert.equal(result.targetAc,103+result.coverAcBonus);
 }
 ok(await finish(ally,B,2));
 assert.equal(db(`SELECT private.tc2_effective_speed('${A}','${X}')`),"0");
 fail(await dash(3),/haste lethargy/);
 ok(await finish(actor,A,3));
 const after=ok(await attack(4));assert.equal(after.targetAc,101+after.coverAcBonus);
 ok(await finish(ally,B,4));
 assert.equal(ok(await dash(5)).movementBonusFt,base);
 db(`UPDATE public.encounter_participants SET reaction_available=false WHERE id='${B}'`);
 const moved=ok(await move(actor,A,5,-2));assert.equal(moved.speedFt,base);
 assert.equal(moved.remainingFt,2*base-5);
 assert.equal(db(`SELECT armor_class FROM public.encounter_participants WHERE id='${A}'`),"101");
 ok(await life("finish",5));
 console.log("PASS TC2 haste modifiers signed Dash and Move double then base, opportunity and ordinary/granted AC, base edits retained");
}

{
 const [E,A,B,X,Y,cast]=Array.from({length:6},(_,n)=>id(873000+n));
 db(`INSERT INTO public.characters(id,name,kind) VALUES('${X}','Haste save target','npc'),('${Y}','Concentrating caster','npc');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${X}','Haste save target',100,100,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${Y}','Concentrating caster',100,100,false,'${ally.uid}',10,1,0,'players');
 INSERT INTO private.tc2_enrolled VALUES('${A}',1);
 INSERT INTO private.tc2_grant_pool VALUES('${A}',0,99);
 INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${A}','${cast}','${B}');`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const resolve=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 const issue=({a=A,ability="dex",dc=12,damage=null,castId=null,adv=false,disadv=false,epoch=1,die1=4,die2=17}={})=>{
  const event=randomUUID();
  db(`INSERT INTO private.tc2_save_event(id,actor,epoch,ability,dc,damage,cast_id,bonus,adv,disadv,die1,die2)
  VALUES('${event}','${a}',${epoch},'${ability}',${dc??"NULL"},${damage??"NULL"},${castId?"'"+castId+"'":"NULL"},0,${adv},${disadv},${die1},${die2})`);
  return event;
 };
 const count=()=>Number(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='saving_throw'`));
 const active=()=>db(`SELECT private.tc2_haste_active('${A}')`);
 ok(await life("start"));
 const event=issue();
 fail(await resolve(outsider,event),/controller required/);
 fail(await resolve(actor,randomUUID()),/save event unavailable/);
 const race=await Promise.all([resolve(actor,event),resolve(actor,event)]);
 const first=ok(race[0]);assert.deepEqual(first,ok(race[1]));
 assert.equal(first.dice.mode,"advantage");assert.equal(first.roll,17);assert.equal(first.success,true);assert.equal(count(),1);
 for(const [opts,mode,kept] of [[{adv:true},"advantage",17],[{disadv:true},"normal",4],[{ability:"wis"},"normal",4],[{ability:"wis",disadv:true,die1:17,die2:4},"disadvantage",4]]){
  const result=ok(await resolve(actor,issue(opts)));
  assert.equal(result.dice.mode,mode);assert.equal(result.roll,kept);
  if(mode==="normal")assert.equal(result.dice.second,null);
 }
 const concentration=(damage,castId=cast,die1=17)=>issue({a:B,ability:"con",dc:null,damage,castId,die1});
 const zero=concentration(0);assert.equal(ok(await resolve(ally,zero)).noCheck,true);assert.equal(count(),5);
 const pass=ok(await resolve(ally,concentration(21)));assert.equal(pass.dc,10);assert.equal(pass.success,true);assert.equal(active(),"t");
 fail(await resolve(ally,concentration(80,randomUUID())),/stale concentration/);
 const loss=concentration(80),results=await Promise.all([resolve(ally,loss),resolve(ally,loss)]);
 const failed=ok(results[0]);assert.deepEqual(ok(results[1]),failed);assert.equal(failed.dc,30);assert.equal(failed.success,false);assert.equal(active(),"f");
 assert.equal(db(`SELECT ended_reason FROM private.tc2_haste_instance WHERE actor='${A}'`),"concentration-lost");
 assert.equal(db(`SELECT acted FROM private.tc2_turn_research WHERE encounter_id='${E}'`),"f");
 fail(await resolve(ally,concentration(10)),/stale concentration/);
 const after=ok(await resolve(actor,issue()));assert.equal(after.dice.mode,"normal");assert.equal(after.roll,4);
 assert.equal(count(),8);assert.deepEqual(ok(await resolve(actor,event)),first);
 db(`UPDATE public.encounter_participants SET controller_user_id='${outsider.uid}' WHERE id='${A}'`);
 fail(await resolve(actor,event),/controller required/);
 ok(await life("finish",1));
 console.log("PASS TC2 signed saves Haste Dex advantage, cancellation, non-Dex independence, concentration no-damage/passed/failed and receipt access");
}

// The signed weapon damage (not a supplied damage amount) creates the save.
for(const [i,kind,_illustrativeDamage,die] of [[0,"immune",0,4],[1,"resistant",1,17],[2,"temporary",2,4],[3,"vulnerable",4,17]]){
 const [E,A,B,C,X,Y,Z,I,cast]=Array.from({length:9},(_,n)=>id(874000+i*10+n));
 db(`DO $fixed$
 DECLARE src text:=pg_get_functiondef('private.encounter_resolve_attack_roll_v1(uuid,uuid,boolean)'::regprocedure);
 k text:='v_roll1:=floor(random()*20)::integer+1;';
 BEGIN IF position(k IN src)=0 THEN RAISE EXCEPTION 'weapon roll drift'; END IF;
 EXECUTE replace(src,k,'IF p_attacker_id=''${A}''::uuid THEN v_roll1:=20; ELSE '||k||' END IF;'); END $fixed$;
 INSERT INTO public.characters(id,name,kind) VALUES('${X}','Damage actor','npc'),('${Y}','Concentrating target','npc'),('${Z}','Haste recipient','npc');
 INSERT INTO public.character_sheets(character_id,sheet) VALUES('${X}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${I}','test-blade','Fixture Blade','Melee Weapon','npc','${X}',true,'{}','weapon_1');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${X}','Damage actor',100,100,10,0,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${Y}','Concentrating target',100,100,10,${kind==="temporary"?100:0},false,'${ally.uid}',10,1,0,'enemy'),
 ('${C}','${E}','${Z}','Haste recipient',100,100,10,0,false,'${ally.uid}',5,0,1,'enemy');
 INSERT INTO private.tc2_enrolled VALUES('${C}',1);
 INSERT INTO private.tc2_grant_pool VALUES('${C}',0,99);
 INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${C}','${cast}','${B}');
 INSERT INTO private.tc2_damage_check_config VALUES('${B}',0,${die},17);`);
 if(kind!=="temporary")db(`UPDATE public.encounter_participants SET ${{immune:"damage_immunities",resistant:"damage_resistances",vulnerable:"damage_vulnerabilities"}[kind]}=ARRAY['slashing'] WHERE id='${B}'`);
 const lifecycle=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const req=randomUUID(),attack=()=>actor.who.rpc("tc2_signed_weapon_receipt_v1",{p_actor:A,p_target:B,p_item:I,p_epoch:1,p_request:req});
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const links=()=>db(`SELECT count(*) FROM private.tc2_damage_check_link WHERE request='${req}'`);
 ok(await lifecycle("start"));
 if(i===2){
  const prior=clock();
  db(`CREATE FUNCTION private.tc2_fail_damage_event() RETURNS trigger LANGUAGE plpgsql AS $fault$
  BEGIN RAISE EXCEPTION 'TC2 check event rollback'; END $fault$;
  CREATE TRIGGER tc2_fail_damage_event AFTER INSERT ON private.tc2_damage_check_link FOR EACH ROW EXECUTE FUNCTION private.tc2_fail_damage_event();`);
  try{fail(await attack(),/check event rollback/);assert.equal(links(),"0");
   assert.equal(db(`SELECT temp_hp FROM public.encounter_participants WHERE id='${B}'`),"100");assert.deepEqual(clock(),prior);
  }finally{db("DROP TRIGGER tc2_fail_damage_event ON private.tc2_damage_check_link; DROP FUNCTION private.tc2_fail_damage_event()")}
 }
 const pair=await Promise.all([attack(),attack()]),result=ok(pair[0]);assert.deepEqual(ok(pair[1]),result);
 assert.ok(result.critical&&result.rawDamage>0);
 const damage=kind==="immune"?0:kind==="resistant"?Math.floor(result.rawDamage/2):kind==="vulnerable"?2*result.rawDamage:result.rawDamage;
 assert.equal(result.damage,damage);
 assert.equal(links(),damage?"1":"0");
 if(damage){
  assert.equal(clock().deadline,null);assert.ok(clock().held_remaining_ms>0);
  assert.equal(db(`SELECT private.tc2_pending_save('${E}')`),"t");
  fail(await finish(actor,A,1),/^TC2 clock held$/);
  const event=db(`SELECT event FROM private.tc2_damage_check_link WHERE request='${req}'`);
  assert.equal(db(`SELECT damage FROM private.tc2_save_event WHERE id='${event}'`),String(damage));
  fail(await actor.who.rpc("tc2_signed_save_event_v1",{p_event:event}),/controller required/);
  const responses=await Promise.all([ally.who.rpc("tc2_signed_save_event_v1",{p_event:event}),ally.who.rpc("tc2_signed_save_event_v1",{p_event:event})]);
  const saved=ok(responses[0]);assert.deepEqual(ok(responses[1]),saved);assert.equal(saved.dc,Math.min(30,Math.max(10,Math.floor(damage/2))));assert.equal(saved.success,die>=saved.dc);
  assert.ok(clock().deadline);assert.equal(clock().held_remaining_ms,null);
  assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),die>=saved.dc?"t":"f");
 }else{assert.ok(clock().deadline);assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),"t")}
 assert.equal(result.targetHp,kind==="temporary"?100:100-damage);
 if(kind==="temporary")assert.equal(result.targetTempHp,100-damage);
 assert.deepEqual(ok(await attack()),result);assert.equal(links(),damage?"1":"0");
 ok(await finish(actor,A,1));ok(await lifecycle("finish",2));
 console.log("PASS TC2 damage concentration",kind,"mitigated receipt, clock hold, replay and atomic damage/check linkage");
}

// Opportunity damage binds to the mover’s cast before any defeat handoff.
for(const [i,kind,_illustrativeDamage,die] of [[0,"immune",0,4],[1,"resistant",1,17],[2,"temporary",2,4],[3,"lethal",0,4]]){
 const [E,A,B,C,X,Y,Z,I,cast]=Array.from({length:9},(_,n)=>id(875000+i*10+n));
 db(`DO $fixed$
 DECLARE src text:=pg_get_functiondef('private.encounter_resolve_attack_roll_v1(uuid,uuid,boolean)'::regprocedure);
 k text:='v_roll1:=floor(random()*20)::integer+1;';
 BEGIN IF position(k IN src)=0 THEN RAISE EXCEPTION 'weapon roll drift'; END IF;
 EXECUTE replace(src,k,'IF p_attacker_id=''${A}''::uuid THEN v_roll1:=20; ELSE '||k||' END IF;'); END $fixed$;
 INSERT INTO public.characters(id,name,kind) VALUES('${X}','Damage actor','npc'),('${Y}','Concentrating target','npc'),('${Z}','Haste recipient','npc');
 INSERT INTO public.character_sheets(character_id,sheet) VALUES('${X}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${I}','test-blade','Fixture Blade','Melee Weapon','npc','${X}',true,'{}','weapon_1');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${X}','Damage actor',100,100,10,0,false,'${actor.uid}',10,0,0,'players'),
 ('${B}','${E}','${Y}','Concentrating target',${kind==="lethal"?1:100},100,10,${kind==="temporary"?100:0},false,'${ally.uid}',20,1,0,'enemy'),
 ('${C}','${E}','${Z}','Haste recipient',100,100,10,0,false,'${ally.uid}',5,0,1,'enemy');
 INSERT INTO private.tc2_enrolled VALUES('${C}',1);
 INSERT INTO private.tc2_grant_pool VALUES('${C}',0,99);
 INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${C}','${cast}','${B}');
 INSERT INTO private.tc2_damage_check_config VALUES('${B}',0,${die},17);`);
 if(kind!=="temporary"&&kind!=="lethal")db(`UPDATE public.encounter_participants SET ${{immune:"damage_immunities",resistant:"damage_resistances",vulnerable:"damage_vulnerabilities"}[kind]}=ARRAY['slashing'] WHERE id='${B}'`);
 const lifecycle=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const req=randomUUID();let window;
 const attack=()=>actor.who.rpc("tc2_signed_reaction_receipt_v1",{p_window:window,p_item:I,p_epoch:1,p_request:req});
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const links=()=>db(`SELECT count(*) FROM private.tc2_damage_check_link WHERE request='${req}'`);
 ok(await lifecycle("start"));
 const opened=ok(await ally.who.rpc("tc2_clock_move_research_v1",{p_actor:B,p_epoch:1,p_path:[{q:2,r:0}],p_request:randomUUID()}));
 assert.equal(opened.reactionRequired,true);window=opened.reactionWindowId;
 const held=clock().held_remaining_ms;assert.ok(held>0);
 if(i===2){
  const prior=clock();
  db(`CREATE FUNCTION private.tc2_fail_damage_event() RETURNS trigger LANGUAGE plpgsql AS $fault$
  BEGIN RAISE EXCEPTION 'TC2 check event rollback'; END $fault$;
  CREATE TRIGGER tc2_fail_damage_event AFTER INSERT ON private.tc2_damage_check_link FOR EACH ROW EXECUTE FUNCTION private.tc2_fail_damage_event();`);
  try{fail(await attack(),/check event rollback/);assert.equal(links(),"0");
   assert.equal(db(`SELECT temp_hp FROM public.encounter_participants WHERE id='${B}'`),"100");assert.deepEqual(clock(),prior);
  }finally{db("DROP TRIGGER tc2_fail_damage_event ON private.tc2_damage_check_link; DROP FUNCTION private.tc2_fail_damage_event()")}
 }
 const pair=await Promise.all([attack(),attack()]),receipt=ok(pair[0]);assert.deepEqual(ok(pair[1]),receipt);
 const result=receipt.attack, d=result.damage;
 assert.equal(receipt.reactionSpent,true);
 assert.ok(result.critical&&result.rawDamage>0);
 const damage=kind==="immune"?0:kind==="resistant"?Math.floor(result.rawDamage/2):kind==="vulnerable"?2*result.rawDamage:result.rawDamage;
 assert.equal(d.damage,damage);
 assert.equal(clock().acted,false);
 if(kind==="lethal"){
  assert.equal(d.defeated,true);assert.equal(d.targetHp,0);assert.equal(links(),"0");
  assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),"f");
  assert.equal(db(`SELECT ended_epoch FROM private.tc2_haste_instance WHERE actor='${C}'`),"1");
  assert.equal(clock().epoch,2);assert.equal(clock().deadline,null);
  assert.deepEqual(ok(await attack()),receipt);
  assert.equal(db(`SELECT private.tc2_defeat_tick('${E}',2)`),"f");
  await new Promise(resolve=>setTimeout(resolve,3100));
  assert.equal(db(`SELECT private.tc2_defeat_tick('${E}',2)`),"t");
  assert.equal(db(`SELECT active_participant_id FROM public.encounters WHERE id='${E}'`),A);
  assert.equal(db(`SELECT private.tc2_defeat_tick('${E}',2)`),"f");
  ok(await lifecycle("finish",2));
  console.log("PASS TC2 reaction concentration lethal termination before epoch advance, three-second delay and no save");
  continue;
 }
 assert.equal(links(),damage?"1":"0");
 if(damage){
  assert.equal(clock().deadline,null);assert.equal(clock().held_remaining_ms,held);
  assert.equal(db(`SELECT private.tc2_pending_save('${E}')`),"t");
  fail(await finish(ally,B,1),/^TC2 clock held$/);
  const event=db(`SELECT event FROM private.tc2_damage_check_link WHERE request='${req}'`);
  assert.equal(db(`SELECT damage FROM private.tc2_save_event WHERE id='${event}'`),String(damage));
  fail(await actor.who.rpc("tc2_signed_save_event_v1",{p_event:event}),/controller required/);
  const responses=await Promise.all([ally.who.rpc("tc2_signed_save_event_v1",{p_event:event}),ally.who.rpc("tc2_signed_save_event_v1",{p_event:event})]);
  const saved=ok(responses[0]);assert.deepEqual(ok(responses[1]),saved);assert.equal(saved.dc,Math.min(30,Math.max(10,Math.floor(damage/2))));assert.equal(saved.success,die>=saved.dc);
  assert.ok(clock().deadline);assert.equal(clock().held_remaining_ms,null);
  assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),die>=saved.dc?"t":"f");
 }else{assert.ok(clock().deadline);assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),"t")}
 assert.equal(d.targetHp,kind==="temporary"?100:100-damage);
 if(kind==="temporary")assert.equal(d.targetTempHp,100-damage);
 assert.deepEqual(ok(await attack()),receipt);assert.equal(links(),damage?"1":"0");
 ok(await finish(ally,B,1));ok(await lifecycle("finish",2));
 console.log("PASS TC2 reaction concentration",kind,"mitigated receipt, clock hold, replay and atomic damage/check linkage");
}

{
 const DEF=id(876999);
 db(`INSERT INTO public.spells_catalog(id,spell_key,name,source,level,classes)
 VALUES('${DEF}','guiding-bolt|xphb','Guiding Bolt','XPHB',1,ARRAY['cleric']);`);
 for(const [i,kind,die] of [[0,"miss",4],[1,"immune",4],[2,"resistance",4]]){
  const [E,A,B,C,X,Y,Z,assignment]=Array.from({length:8},(_,n)=>id(876000+i*10+n));
  const castId=randomUUID(),req=randomUUID();
  db(`DO $fixed$
  DECLARE src text:=pg_get_functiondef('private.encounter_resolve_attack_roll_v1(uuid,uuid,boolean)'::regprocedure);
  k text:='v_roll1:=floor(random()*20)::integer+1;';
  BEGIN IF position(k IN src)=0 THEN RAISE EXCEPTION 'bolt roll drift'; END IF;
  EXECUTE replace(src,k,'IF p_attacker_id=''${A}''::uuid THEN v_roll1:=${i===0?1:20}; ELSE '||k||' END IF;'); END $fixed$;
  INSERT INTO public.characters(id,name,kind) VALUES('${X}','Bolt caster','npc'),('${Y}','Concentration target','npc'),('${Z}','Other Haste recipient','npc');
  INSERT INTO public.character_progression VALUES('${X}','${id(800006)}',3);
  INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat)
  VALUES('${assignment}','${X}','${DEF}','class','cleric',true,false,'wis');
  INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
  INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
  INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
  VALUES('${A}','${E}','${X}','Bolt caster',100,100,10,0,false,'${actor.uid}',20,0,0,'players'),
  ('${B}','${E}','${Y}','Concentration target',100,100,10,100,false,'${ally.uid}',10,3,0,'enemy'),
  ('${C}','${E}','${Z}','Other Haste recipient',100,100,10,0,false,'${ally.uid}',5,4,0,'enemy');
  INSERT INTO private.tc2_enrolled VALUES('${C}',1);
  INSERT INTO private.tc2_grant_pool VALUES('${C}',0,99);
  INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${C}','${castId}','${B}');
  INSERT INTO private.tc2_damage_check_config VALUES('${B}',0,${die},17);`);
  if(i>0)db(`UPDATE public.encounter_participants SET ${i===1?"damage_immunities":"damage_resistances"}=ARRAY['radiant'] WHERE id='${B}'`);
  const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
  const bolt=(who=actor,key=req,target=B)=>who.who.rpc("tc2_signed_bolt_v1",{p_actor:A,p_target:target,p_assignment:assignment,p_level:1,p_epoch:1,p_request:key});
  const snapshot=()=>db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}';
   SELECT jsonb_agg(to_jsonb(p) ORDER BY id) FROM public.encounter_participants p WHERE encounter_id='${E}';
   SELECT count(*) FROM public.encounter_timed_effects WHERE participant_id='${B}';
   SELECT slots_remaining FROM public.character_spell_slots WHERE character_id='${X}' AND slot_level=1;
   SELECT slots_remaining FROM public.encounter_spell_slots WHERE participant_id='${A}' AND slot_level=1;
   SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='spell_cast'`);
  const link=()=>db(`SELECT count(*) FROM private.tc2_damage_check_link WHERE request='${req}'`);
  ok(await life("start"));
  fail(await bolt(outsider),/controller required/);
  if(i===2){
   const prior=snapshot();
   db(`CREATE FUNCTION private.tc2_abort_bolt_event() RETURNS trigger LANGUAGE plpgsql AS $fault$
   BEGIN RAISE EXCEPTION 'TC2 bolt event rollback'; END $fault$;
   CREATE TRIGGER tc2_abort_bolt_event AFTER INSERT ON private.tc2_damage_check_link FOR EACH ROW EXECUTE FUNCTION private.tc2_abort_bolt_event();`);
   try{fail(await bolt(),/bolt event rollback/);assert.equal(snapshot(),prior);assert.equal(link(),"0")}
   finally{db("DROP TRIGGER tc2_abort_bolt_event ON private.tc2_damage_check_link; DROP FUNCTION private.tc2_abort_bolt_event()")}
  }
  const pair=await Promise.all([bolt(),bolt()]),result=ok(pair[0]);assert.deepEqual(ok(pair[1]),result);
  assert.equal(result.hit,i!==0);assert.equal(result.nextAttackAdvantageApplied,i!==0);
  assert.equal(result.damage.damage,i===2?Math.floor(result.rawDamage/2):0);
  assert.equal(db(`SELECT slots_remaining FROM public.character_spell_slots WHERE character_id='${X}' AND slot_level=1`),"2");
  assert.equal(db(`SELECT slots_remaining FROM public.encounter_spell_slots WHERE participant_id='${A}' AND slot_level=1`),"2");
  assert.equal(db(`SELECT count(*) FROM public.encounter_timed_effects WHERE participant_id='${B}' AND effect_key='guiding_bolt_next_attack_advantage'`),i===0?"0":"1");
  assert.equal(link(),i===2?"1":"0");
  fail(await bolt(actor,req,C),/P13_REQUEST_CONFLICT/);
  if(i===2){
   assert.equal(db(`SELECT private.tc2_pending_save('${E}') AND deadline IS NULL FROM private.tc2_turn_research WHERE encounter_id='${E}'`),"t");
   const event=db(`SELECT event FROM private.tc2_damage_check_link WHERE request='${req}'`);
   const saved=ok(await ally.who.rpc("tc2_signed_save_event_v1",{p_event:event}));
   assert.equal(saved.success,false);assert.equal(saved.dc,Math.min(30,Math.max(10,Math.floor(result.damage.damage/2))));
   assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),"f");assert.equal(result.damage.targetHp,100);
  }else assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),"t");
  assert.deepEqual(ok(await bolt()),result);assert.equal(link(),i===2?"1":"0");
  ok(await finish(actor,A,1));ok(await life("finish",2));
  console.log("PASS TC2 bolt concentration",kind,"signed hit/miss, slot parity, timed effect, damage binding and replay");
 }
}

{
 const DEF=id(877998),CL=id(877999);
 db(`INSERT INTO public.spells_catalog(id,spell_key,name,source,level,classes)
 VALUES('${DEF}','mind-sliver|xphb','Mind Sliver','XPHB',0,ARRAY['wizard']);
 INSERT INTO public.class_catalog VALUES('${CL}','wizard','Wizard','synthetic','synthetic','full','int');
 INSERT INTO public.class_level_progression VALUES('${CL}',3,'[3,2]'::jsonb);`);
 for(const [i,kind] of [[0,"save-success"],[1,"immune"],[2,"damage"]]){
  const [E,A,B,C,X,Y,Z,assignment]=Array.from({length:8},(_,n)=>id(877000+i*10+n));
  const castId=randomUUID(),req=randomUUID();
  db(`INSERT INTO public.characters(id,name,kind) VALUES('${X}','Mind caster','npc'),('${Y}','Concentrating target','npc'),('${Z}','Other Haste recipient','npc');
  INSERT INTO public.character_progression VALUES('${X}','${CL}',3);
  INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat)
  VALUES('${assignment}','${X}','${DEF}','class','wizard',true,true,'int');
  INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
  INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
  INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
  VALUES('${A}','${E}','${X}','Mind caster',100,100,10,0,false,'${actor.uid}',20,0,0,'players'),
  ('${B}','${E}','${Y}','Concentrating target',100,100,10,100,false,'${ally.uid}',10,3,0,'enemy'),
  ('${C}','${E}','${Z}','Other Haste recipient',100,100,10,0,false,'${ally.uid}',5,4,0,'enemy');
  INSERT INTO private.tc2_enrolled VALUES('${C}',1);
  INSERT INTO private.tc2_grant_pool VALUES('${C}',0,99);
  INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${C}','${castId}','${B}');
  INSERT INTO private.tc2_damage_check_config VALUES('${B}',0,12,17);
  INSERT INTO private.tc2_mind_config VALUES('${B}',${i===0?20:1},0,3);`);
  if(i===1)db(`UPDATE public.encounter_participants SET damage_immunities=ARRAY['psychic'] WHERE id='${B}'`);
  const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
  const mind=(who=actor,key=req,target=B)=>who.who.rpc("tc2_signed_mind_v1",{p_actor:A,p_target:target,p_assignment:assignment,p_epoch:1,p_request:key});
  const slots=()=>db(`SELECT slots_remaining FROM public.character_spell_slots WHERE character_id='${X}' ORDER BY slot_level;
   SELECT slots_remaining FROM public.encounter_spell_slots WHERE participant_id='${A}' ORDER BY slot_level`);
  const rider=()=>db(`SELECT count(*) FROM public.encounter_timed_effects WHERE participant_id='${B}' AND effect_key='mind_sliver_save_penalty'`);
  const link=()=>db(`SELECT count(*) FROM private.tc2_damage_check_link WHERE request='${req}'`);
  const save=key=>ally.who.rpc("tc2_signed_save_event_v1",{p_event:key});
  const issue=()=>{
   const key=randomUUID();
   db(`INSERT INTO private.tc2_save_event(id,actor,epoch,ability,dc,bonus,die1,die2)
    VALUES('${key}','${B}',1,'wis',10,0,12,17)`);
   return key;
  };
  ok(await life("start"));const prior=slots();assert.ok(prior.length>0);
  fail(await mind(outsider),/controller required/);
  const pair=await Promise.all([mind(),mind()]),result=ok(pair[0]);assert.deepEqual(ok(pair[1]),result);
  assert.equal(result.saveSuccess,i===0);assert.equal(result.nextSavePenaltyApplied,i!==0);assert.equal(slots(),prior);
  assert.equal(result.damage.damage,i===2?result.rawDamage:0);
  assert.equal(rider(),i===0?"0":"1");assert.equal(link(),i===2?"1":"0");
  fail(await mind(actor,req,C),/P13_REQUEST_CONFLICT/);
  const event=i===2?db(`SELECT event FROM private.tc2_damage_check_link WHERE request='${req}'`):issue();
  if(i===2){
   assert.equal(db(`SELECT private.tc2_pending_save('${E}') AND deadline IS NULL FROM private.tc2_turn_research WHERE encounter_id='${E}'`),"t");
   db(`CREATE FUNCTION private.tc2_abort_penalty_save() RETURNS trigger LANGUAGE plpgsql AS $fault$
   BEGIN RAISE EXCEPTION 'TC2 penalty save rollback'; END $fault$;
   CREATE TRIGGER tc2_abort_penalty_save AFTER INSERT ON public.encounter_combat_log FOR EACH ROW
   WHEN (NEW.event_type='saving_throw' AND NEW.encounter_id='${E}') EXECUTE FUNCTION private.tc2_abort_penalty_save();`);
   try{fail(await save(event),/penalty save rollback/);assert.equal(rider(),"1");
    assert.equal(db(`SELECT private.tc2_pending_save('${E}')`),"t");
   }finally{db("DROP TRIGGER tc2_abort_penalty_save ON public.encounter_combat_log; DROP FUNCTION private.tc2_abort_penalty_save()")}
  }
  const races=await Promise.all([save(event),save(event)]),saved=ok(races[0]);assert.deepEqual(ok(races[1]),saved);
  assert.equal(saved.mindSliverPenalty,i===0?0:3);assert.equal(saved.total,i===0?12:9);assert.equal(saved.success,i===0);
  assert.equal(rider(),"0");assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),i===2?"f":"t");
  const next=ok(await save(issue()));assert.equal(next.mindSliverPenalty,0);assert.equal(next.success,true);
  assert.deepEqual(ok(await mind()),result);assert.equal(rider(),"0");assert.equal(slots(),prior);
  ok(await finish(actor,A,1));ok(await life("finish",2));
  console.log("PASS TC2 mind concentration",kind,"no slot spend, save rider once, rollback and replay");
 }
}


// Original server-derived cone. Two different concentrating casters, one
// successful half-damage Dex save; independent later Constitution saves.
{
 const [E,A,B,C,D,F,X,Y,Z,W,V,assignment,DEF]=Array.from({length:13},(_,n)=>id(878000+n));
 const CL=id(877999),req=randomUUID(),castB=randomUUID(),castC=randomUUID();
 db(`INSERT INTO public.spells_catalog(id,spell_key,name,source,level,classes)
 VALUES('${DEF}','burning-hands|xphb','Burning Hands','XPHB',1,ARRAY['wizard']);
 INSERT INTO public.characters(id,name,kind) VALUES('${X}','Cone caster','npc'),('${Y}','First concentration','npc'),('${Z}','Second concentration','npc'),('${W}','Immune target','npc'),('${V}','Outside cone','npc');
 INSERT INTO public.character_progression VALUES('${X}','${CL}',3);
 INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat,save_dc_override)
 VALUES('${assignment}','${X}','${DEF}','class','wizard',true,false,'int',10);
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${X}','Cone caster',100,100,10,0,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${Y}','First concentration',100,100,10,0,false,'${ally.uid}',15,1,0,'enemy'),
 ('${C}','${E}','${Z}','Second concentration',100,100,10,100,false,'${actor.uid}',10,2,-1,'enemy'),
 ('${D}','${E}','${W}','Immune target',100,100,10,0,false,'${ally.uid}',8,3,0,'enemy'),
 ('${F}','${E}','${V}','Outside cone',100,100,10,0,false,'${ally.uid}',5,-1,0,'enemy');
 UPDATE public.encounter_participants SET damage_resistances=ARRAY['fire'] WHERE id='${C}';
 UPDATE public.encounter_participants SET damage_immunities=ARRAY['fire'] WHERE id='${D}';
 INSERT INTO private.tc2_enrolled VALUES('${B}',1),('${C}',1);
 INSERT INTO private.tc2_grant_pool VALUES('${B}',0,99),('${C}',0,99);
 INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${B}','${castB}','${B}'),('${C}','${castC}','${C}');
 INSERT INTO private.tc2_damage_check_config VALUES('${B}',0,11,11),('${C}',0,11,11);
 INSERT INTO private.tc2_cone_save_config VALUES('${B}',1,0),('${C}',20,0),('${D}',1,0);
 INSERT INTO private.tc2_mind_config VALUES('${C}',20,0,3);`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const cone=(who=actor,key=req,direction=0)=>who.who.rpc("tc2_signed_cone_v1",{p_actor:A,p_assignment:assignment,p_direction:direction,p_level:2,p_epoch:1,p_request:key});
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const links=()=>JSON.parse(db(`SELECT coalesce(jsonb_agg(to_jsonb(l)||jsonb_build_object('actor',s.actor,'damage',s.damage,'result',s.result) ORDER BY s.actor),'[]')
 FROM private.tc2_damage_check_link l JOIN private.tc2_save_event s ON s.id=l.event WHERE l.request='${req}'`));
 const snapshot=()=>db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}';
 SELECT jsonb_agg(to_jsonb(p) ORDER BY id) FROM public.encounter_participants p WHERE encounter_id='${E}';
 SELECT slots_remaining FROM public.character_spell_slots WHERE character_id='${X}' ORDER BY slot_level;
 SELECT slots_remaining FROM public.encounter_spell_slots WHERE participant_id='${A}' ORDER BY slot_level;
 SELECT count(*) FROM public.encounter_timed_effects WHERE participant_id='${C}';
 SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='spell_cast'`);
 ok(await life("start"));
 db(`SELECT private.tc2_bolt_effect('${C}','${A}','mind_sliver_save_penalty',1,'{}')`);
 fail(await cone(outsider),/controller required/);
 db(`UPDATE public.encounter_participants SET is_hidden=true WHERE id='${D}'`);
 fail(await cone(),/area unavailable/);
 db(`UPDATE public.encounter_participants SET is_hidden=false WHERE id='${D}'`);
 const before=snapshot();
 db(`CREATE FUNCTION private.tc2_abort_second_cone_event() RETURNS trigger LANGUAGE plpgsql AS $fault$
 BEGIN IF (SELECT count(*) FROM private.tc2_damage_check_link WHERE request=NEW.request)>1 THEN RAISE EXCEPTION 'TC2 second area event rollback'; END IF; RETURN NEW; END $fault$;
 CREATE TRIGGER tc2_abort_second_cone_event AFTER INSERT ON private.tc2_damage_check_link FOR EACH ROW EXECUTE FUNCTION private.tc2_abort_second_cone_event();`);
 try{fail(await cone(),/second area event rollback/);assert.equal(snapshot(),before);assert.deepEqual(links(),[])}
 finally{db("DROP TRIGGER tc2_abort_second_cone_event ON private.tc2_damage_check_link; DROP FUNCTION private.tc2_abort_second_cone_event()")}
 const pair=await Promise.all([cone(),cone()]),result=ok(pair[0]);assert.deepEqual(ok(pair[1]),result);
 assert.equal(result.sharedDamageRoll,24);assert.equal(result.visibleTargetCount,3);
 assert.deepEqual(result.targets.map(t=>[t.targetId,t.saveSuccess,t.rawDamage,t.damage.damage]),[[B,false,24,24],[C,true,12,6],[D,false,24,0]]);
 assert.equal(result.targets[1].savePenalty,3);
 assert.equal(result.targets[1].damage.targetHp,100);assert.equal(result.targets[1].damage.targetTempHp,94);
 assert.equal(db(`SELECT current_hp FROM public.encounter_participants WHERE id='${F}'`),"100");
 assert.equal(db(`SELECT slots_remaining FROM public.character_spell_slots WHERE character_id='${X}' AND slot_level=2`),"1");
 assert.equal(db(`SELECT slots_remaining FROM public.encounter_spell_slots WHERE participant_id='${A}' AND slot_level=2`),"1");
 const checks=links();assert.deepEqual(checks.map(l=>[l.actor,l.damage,l.result]),[[B,24,null],[C,6,null]]);
 const originalHold=clock().held_remaining_ms;assert.ok(originalHold>0);assert.equal(clock().deadline,null);
 fail(await finish(actor,A,1),/^TC2 clock held$/);
 fail(await cone(actor,req,1),/P13_REQUEST_CONFLICT/);
 db(`UPDATE public.encounter_participants SET is_hidden=true WHERE id='${B}'`);
 fail(await cone(),/area unavailable/);
 db(`UPDATE public.encounter_participants SET is_hidden=false WHERE id='${B}'`);
 ok(await life("pause",1));ok(await life("resume",1));assert.equal(clock().held_remaining_ms,originalHold);assert.equal(clock().deadline,null);
 const first=()=>ally.who.rpc("tc2_signed_save_event_v1",{p_event:checks[0].event});
 const second=()=>actor.who.rpc("tc2_signed_save_event_v1",{p_event:checks[1].event});
 fail(await actor.who.rpc("tc2_signed_save_event_v1",{p_event:checks[0].event}),/controller required/);
 const saves=await Promise.all([first(),first()]),one=ok(saves[0]);assert.deepEqual(ok(saves[1]),one);
 assert.equal(one.dc,12);assert.equal(one.success,false);assert.equal(clock().held_remaining_ms,originalHold);assert.equal(clock().deadline,null);
 assert.equal(db(`SELECT private.tc2_haste_active('${B}')`),"f");assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),"t");
 fail(await finish(actor,A,1),/^TC2 clock held$/);
 const two=ok(await second());assert.equal(two.dc,10);assert.equal(two.success,true);assert.equal(two.mindSliverPenalty,0);
 assert.ok(clock().deadline);assert.equal(clock().held_remaining_ms,null);
 assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),"t");
 assert.deepEqual(ok(await cone()),result);assert.equal(links().length,2);
 ok(await finish(actor,A,1));ok(await life("finish",2));
 console.log("PASS TC2 cone concentration independent saves, shared roll, half then resistance, immunity, off-cone exclusion, rider, atomic second-event rollback, hold through both, replay");
}


// Mandatory response clock: real signed cast, two independently timed saves,
// player/worker races, audited result, pause and disabled ordinary clock.
{
 const DEF=id(878012),CL=id(877999);
 assert.equal(db(`SELECT NOT has_function_privilege('authenticated','private.tc2_due_save_tick(uuid)','EXECUTE')
 AND NOT has_function_privilege('anon','private.tc2_due_save_tick(uuid)','EXECUTE')
 AND NOT has_function_privilege('service_role','private.tc2_due_save_tick(uuid)','EXECUTE')
 AND NOT has_function_privilege('authenticated','private.tc2_worker_original_save(uuid,text,integer,uuid,uuid)','EXECUTE')
 AND NOT has_function_privilege('authenticated','private.tc2_resolve_response(uuid,uuid,boolean)','EXECUTE')
 AND NOT has_table_privilege('authenticated','private.tc2_save_deadline','UPDATE')`),"t");
 const worker=event=>new Promise((resolve,reject)=>{
  const child=spawn("psql",["-X","-qAt","-v","ON_ERROR_STOP=1","-c",`SELECT private.tc2_due_save_tick('${event}')`],
   {env:{...e,PGUSER:"postgres"},timeout:15000});
  let out="",err="";child.stdout.on("data",x=>out+=x);child.stderr.on("data",x=>err+=x);
  child.once("error",reject);child.once("close",code=>code===0?resolve(JSON.parse(out)):reject(Error(err)));
 });
 for(const [i,duration] of [[0,90],[1,null]]){
  const [E,A,B,C,X,Y,Z,assignment]=Array.from({length:8},(_,n)=>id(879000+i*10+n));
  const req=randomUUID(),castB=randomUUID(),castC=randomUUID();
  db(`INSERT INTO public.characters(id,name,kind) VALUES('${X}','Timed cone caster','npc'),('${Y}','Manual save','npc'),('${Z}','Automatic save','npc');
  INSERT INTO public.character_progression VALUES('${X}','${CL}',3);
  INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat,save_dc_override)
  VALUES('${assignment}','${X}','${DEF}','class','wizard',true,false,'int',10);
  INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
  INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
  INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
  VALUES('${A}','${E}','${X}','Timed cone caster',100,100,10,0,false,'${actor.uid}',20,0,0,'players'),
  ('${B}','${E}','${Y}','Manual save',100,100,10,0,false,'${ally.uid}',15,1,0,'enemy'),
  ('${C}','${E}','${Z}','Automatic save',100,100,10,0,false,'${ally.uid}',10,2,0,'enemy');
  INSERT INTO private.tc2_enrolled VALUES('${B}',1),('${C}',1);
  INSERT INTO private.tc2_grant_pool VALUES('${B}',0,99),('${C}',0,99);
  INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${B}','${castB}','${B}'),('${C}','${castC}','${C}');
  INSERT INTO private.tc2_damage_check_config VALUES('${B}',0,20,20),('${C}',0,9,9);
  INSERT INTO private.tc2_cone_save_config VALUES('${B}',1,0),('${C}',20,0);
  INSERT INTO private.tc2_mind_config VALUES('${C}',20,0,3);`);
  const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?duration:null});
  const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
  const deadlines=()=>JSON.parse(db(`SELECT jsonb_agg(to_jsonb(d)||jsonb_build_object('actor',s.actor,'result',s.result) ORDER BY s.actor)
   FROM private.tc2_save_deadline d JOIN private.tc2_save_event s ON s.id=d.event JOIN private.tc2_damage_check_link l ON l.event=s.id WHERE l.request='${req}'`));
  const count=event=>db(`SELECT count(*) FROM public.encounter_command_requests WHERE request_id='${event}' AND command_type='save'`);
  const logCount=()=>db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='saving_throw'`);
  const misses=()=>db(`SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY participant_id),'[]') FROM private.tc2_misses_research m
   WHERE participant_id IN ('${A}','${B}','${C}')`);
  ok(await life("start"));
  const strikesBefore=misses();
  ok(await actor.who.rpc("tc2_signed_cone_v1",{p_actor:A,p_assignment:assignment,p_direction:0,p_level:2,p_epoch:1,p_request:req}));
  const staged=deadlines();assert.equal(staged.length,2);assert.ok(staged.every(d=>d.armed_at===null&&d.due_at===null));
  for(const d of staged){
   const armed=JSON.parse(db(`SELECT private.tc2_arm_save('${d.event}','${E}',1,'${d.issued_at}')`));assert.equal(armed.status,"armed");
  }
  const checks=deadlines();assert.equal(checks.length,2);
  for(const d of checks){assert.equal(Date.parse(d.due_at)-Date.parse(d.armed_at),10000);assert.equal(d.held_remaining_ms,null)}
  const first=checks[0].event,second=checks[1].event;
  const originalHold=clock().held_remaining_ms;
  assert.equal(clock().deadline,null);assert.equal(duration===null?originalHold===null:originalHold>0,true);
  const manual=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
  const countdown=(who,event)=>who.who.rpc("tc2_signed_save_deadline_v1",{p_event:event});
  const remaining=ok(await countdown(ally,second));
  assert.equal(remaining.eventId,second);assert.equal(remaining.dueAt,checks[1].due_at);assert.ok(Date.parse(remaining.serverNow)<Date.parse(remaining.dueAt));
  fail(await countdown(outsider,second),/controller required/);
  await assert.rejects(worker(second),/response not due/);
  assert.equal(logCount(),"0");
  fail(await life("finish",1),/mandatory save pending/);
  ok(await life("pause",1));
  const frozen=deadlines();assert.ok(frozen.every(d=>d.due_at===null&&d.held_remaining_ms>0&&d.held_remaining_ms<=10000));
  await assert.rejects(worker(second),/response held or inconsistent/);
  fail(await manual(ally,first),/response held or inconsistent/);
  fail(await gm.who.rpc("tc2_signed_remove_v1",{p_e:E,p_p:C,p_epoch:1}),/mandatory save pending/);
  await new Promise(r=>setTimeout(r,120));
  assert.deepEqual(deadlines(),frozen);
  ok(await life("resume",1));
  assert.ok(deadlines().every(d=>d.due_at&&d.held_remaining_ms===null));
  assert.equal(clock().held_remaining_ms,originalHold);
  // Concurrent manual winner and early worker (may see the committed replay).
  const [player,early]=await Promise.all([manual(ally,first),worker(first).then(v=>({v}),error=>({error}))]);
  const one=ok(player);assert.equal(one.success,true);
  if(early.error)assert.match(early.error.message,/response not due/);else assert.deepEqual(early.v,one);
  assert.deepEqual(await worker(first),one);
  const mid=deadlines();assert.equal(mid[0].resolution_mode,"manual");assert.equal(mid[0].resolved_by,ally.uid);
  assert.equal(mid[1].result,null);assert.equal(clock().deadline,null);assert.equal(clock().held_remaining_ms,originalHold);
  assert.equal(count(first),"1");assert.equal(logCount(),"1");
  // Scratch controller reassignment only; not a gameplay transfer endpoint.
  db(`UPDATE public.encounter_participants SET controller_user_id='${outsider.uid}' WHERE id='${C}';
   SELECT private.tc2_bolt_effect('${C}','${A}','mind_sliver_save_penalty',1,'{}')`);
  fail(await manual(ally,second),/controller required/);
  fail(await countdown(ally,second),/controller required/);
  assert.equal(ok(await countdown(outsider,second)).eventId,second);
  const rider=()=>db(`SELECT count(*) FROM public.encounter_timed_effects WHERE participant_id='${C}' AND effect_key='mind_sliver_save_penalty'`);
  assert.equal(rider(),"1");
  if(i===0){
   // Wait for the real server deadline, not client wall-clock skew.
   const ms=Number(db(`SELECT greatest(0,ceil(extract(epoch FROM (due_at-clock_timestamp()))*1000)) FROM private.tc2_save_deadline WHERE event='${second}'`));
   if(ms>0)await new Promise(r=>setTimeout(r,ms+50));
  }else db(`UPDATE private.tc2_save_deadline SET due_at=clock_timestamp()-interval '1 millisecond' WHERE event='${second}'`);
  fail(await manual(outsider,second),/response deadline elapsed/);
  db(`CREATE FUNCTION private.tc2_timeout_audit_fault() RETURNS trigger LANGUAGE plpgsql AS $fault$
  BEGIN RAISE EXCEPTION 'TC2 timeout audit rollback'; END $fault$;
  CREATE TRIGGER tc2_timeout_audit_fault AFTER UPDATE ON private.tc2_save_deadline FOR EACH ROW
  WHEN (OLD.resolved_at IS NULL AND NEW.resolved_at IS NOT NULL) EXECUTE FUNCTION private.tc2_timeout_audit_fault();`);
  const prior=deadlines(),held=clock();
  try{
   await assert.rejects(worker(second),/timeout audit rollback/);
   assert.deepEqual(deadlines(),prior);assert.deepEqual(clock(),held);
   assert.equal(count(second),"0");assert.equal(logCount(),"1");assert.equal(rider(),"1");
   assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),"t");
  } finally {db("DROP TRIGGER tc2_timeout_audit_fault ON private.tc2_save_deadline; DROP FUNCTION private.tc2_timeout_audit_fault()")}
  const races=await Promise.all([worker(second),worker(second),manual(outsider,second)]);
  const two=races[0];assert.deepEqual(races[1],two);
  if(races[2].error)fail(races[2],/response deadline elapsed/);else assert.deepEqual(ok(races[2]),two);
  assert.equal(two.dc,10);assert.equal(two.mindSliverPenalty,3);assert.equal(two.success,false);
  assert.equal(count(second),"1");assert.equal(logCount(),"2");assert.equal(rider(),"0");
  assert.equal(db(`SELECT private.tc2_haste_active('${C}')`),"f");
  const audit=deadlines()[1];assert.equal(audit.resolution_mode,"timeout");assert.equal(audit.resolved_by,null);
  assert.equal(audit.due_at,null);assert.equal(audit.held_remaining_ms,null);assert.ok(audit.resolved_at);
  const projected=ok(await countdown(outsider,second));assert.equal(projected.resolutionMode,"timeout");assert.equal(projected.dueAt,null);assert.equal(projected.resolvedAt,audit.resolved_at);
  assert.equal(clock().held_remaining_ms,null);assert.equal(Boolean(clock().deadline),duration!==null);
  assert.equal(db(`SELECT private.tc2_pending_save('${E}')`),"f");assert.equal(misses(),strikesBefore);
  fail(await manual(ally,second),/controller required/);assert.deepEqual(ok(await manual(outsider,second)),two);
  assert.deepEqual(await worker(second),two);
  ok(await finish(actor,A,1));ok(await life("finish",2));
  assert.deepEqual(await worker(second),two);
  console.log("PASS TC2 mandatory response",duration===null?"untimed":"timed","10s deadline, DM pause, manual/worker races, current authority, audit rollback, no strikes and clock resume");
 }
}


// Bounded scheduler witness: original cone casts in independent encounters,
// signed pending discovery, stale/busy/poison events, per-event transactions.
{
 const DEF=id(878012),CL=id(877999),fixtures=[];
 assert.equal(db(`SELECT NOT has_function_privilege('authenticated','private.tc2_due_save_candidates(integer)','EXECUTE')
 AND NOT has_function_privilege('anon','private.tc2_dispatch_due_save(uuid,uuid,bigint,timestamptz)','EXECUTE')
 AND NOT has_function_privilege('authenticated','private.tc2_dispatch_due_save(uuid,uuid,bigint,timestamptz)','EXECUTE')
 AND NOT has_function_privilege('service_role','private.tc2_dispatch_due_save(uuid,uuid,bigint,timestamptz)','EXECUTE')
 AND NOT has_table_privilege('authenticated','private.tc2_save_retry','SELECT')`),"t");
 assert.throws(()=>db("SELECT * FROM private.tc2_due_save_candidates(0)"),/invalid worker batch limit/);
 assert.throws(()=>db("SELECT * FROM private.tc2_due_save_candidates(33)"),/invalid worker batch limit/);
 const discover=limit=>JSON.parse(db(`SELECT coalesce(jsonb_agg(to_jsonb(c)),'[]') FROM private.tc2_due_save_candidates(${limit}) c`));
 const dispatch=c=>new Promise((resolve,reject)=>{
  const child=spawn("psql",["-X","-qAt","-v","ON_ERROR_STOP=1","-c",
  `SELECT private.tc2_dispatch_due_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.due_at}')`],
  {env:{...e,PGUSER:"postgres"},timeout:15000});
  let out="",err="";child.stdout.on("data",x=>out+=x);child.stderr.on("data",x=>err+=x);
  child.once("error",reject);child.once("close",code=>{if(code!==0)return reject(Error(err));try{resolve(JSON.parse(out))}catch(error){reject(error)}});
 });
 const run=(limit=16)=>runDueSavePass({discover,dispatch,limit,concurrency:4});
 // Malformed/duplicate discovery rejects before dispatch; transport failure
 // is isolated without assuming the database transaction did not commit.
 const mock={event_id:id(899901),encounter_id:id(899902),turn_epoch:1,due_at:"2026-12-28T00:00:00+00:00"};
 let invoked=0;
 await assert.rejects(runDueSavePass({discover:()=>[mock,mock],dispatch:()=>{invoked++}}),/duplicate due-event candidate/);
 await assert.rejects(runDueSavePass({discover:()=>[{...mock,due_at:"invalid"}],dispatch:()=>{invoked++}}),/invalid due-event candidate/);
 assert.equal(invoked,0);
 const abort=new AbortController();abort.abort();
 assert.deepEqual(await runDueSavePass({discover:()=>{invoked++},dispatch:()=>{invoked++},signal:abort.signal}),[]);assert.equal(invoked,0);
 const transport=await runDueSavePass({discover:()=>[mock],dispatch:()=>{throw Error("test transport failure")}});
 assert.deepEqual(transport,[{eventId:mock.event_id,status:"transport-error"}]);

 for(let i=0;i<4;i++){
  const [E,A,B,C,X,Y,Z,assignment]=Array.from({length:8},(_,n)=>id(880000+i*10+n));
  const req=randomUUID(),castB=randomUUID(),castC=randomUUID();
  db(`INSERT INTO public.characters(id,name,kind) VALUES('${X}','Queue caster','npc'),('${Y}','Queue B','npc'),('${Z}','Queue C','npc');
  INSERT INTO public.character_progression VALUES('${X}','${CL}',3);
  INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat,save_dc_override)
  VALUES('${assignment}','${X}','${DEF}','class','wizard',true,false,'int',10);
  INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
  INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
  INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
  VALUES('${A}','${E}','${X}','Queue caster',100,100,10,0,false,'${actor.uid}',20,0,0,'players'),
  ('${B}','${E}','${Y}','Queue B',100,100,10,0,false,'${ally.uid}',15,1,0,'enemy'),
  ('${C}','${E}','${Z}','Queue C',100,100,10,0,false,'${outsider.uid}',10,2,0,'enemy');
  INSERT INTO private.tc2_enrolled VALUES('${B}',1),('${C}',1);
  INSERT INTO private.tc2_grant_pool VALUES('${B}',0,99),('${C}',0,99);
  INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${B}','${castB}','${B}'),('${C}','${castC}','${C}');
  INSERT INTO private.tc2_damage_check_config VALUES('${B}',0,9,9),('${C}',0,20,20);
  INSERT INTO private.tc2_cone_save_config VALUES('${B}',1,0),('${C}',20,0);`);
  const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?(i===1?null:90):null});
  ok(await life("start"));
  ok(await actor.who.rpc("tc2_signed_cone_v1",{p_actor:A,p_assignment:assignment,p_direction:0,p_level:2,p_epoch:1,p_request:req}));
  const list=(who,p)=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:p});
  assert.equal(ok(await list(ally,B)).pending[0].dueAt,null);
  const staged=JSON.parse(db(`SELECT jsonb_agg(to_jsonb(c)) FROM private.tc2_unarmed_save_candidates(32) c WHERE encounter_id='${E}'`));
  assert.equal(staged.length,2);
  for(const c of staged)assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
  const b=ok(await list(ally,B)),c=ok(await list(outsider,C));
  assert.equal(b.pending.length,1);assert.equal(c.pending.length,1);
  assert.equal(b.pending[0].kind,"concentration");assert.equal(b.pending[0].ability,"con");
  assert.ok(b.pending[0].dueAt&&b.serverNow);assert.notEqual(b.pending[0].eventId,c.pending[0].eventId);
  assert.deepEqual(ok(await list(actor,A)).pending,[]);
  fail(await list(ally,C),/controller required/);
  assert.deepEqual(ok(await list(gm,C)).pending,c.pending);
  if(i===0){
   db(`UPDATE public.encounter_participants SET controller_user_id='${actor.uid}' WHERE id='${C}'`);
   fail(await list(outsider,C),/controller required/);assert.deepEqual(ok(await list(actor,C)).pending,c.pending);
  }
  fixtures.push({E,A,B,C,life,list,events:[b.pending[0].eventId,c.pending[0].eventId]});
 }
 const [one,two,three,four]=fixtures;
 // Synthetic timestamp shifts isolate queue order without another real
 // ten-second wait (the preceding signed test proved the actual deadline).
 const force=(fx,seconds)=>db(`UPDATE private.tc2_save_deadline SET due_at=clock_timestamp()+make_interval(secs=>${seconds})
 WHERE event IN ('${fx.events.join("','")}')`);
 force(one,-3);force(two,-2);force(three,-1);force(four,30);
 const oldThree=discover(32).find(c=>c.encounter_id===three.E);assert.ok(oldThree);
 ok(await three.life("pause",1));
 assert.ok(ok(await three.list(ally,three.B)).pending[0].dueAt===null);
 const bounded=discover(2);assert.equal(bounded.length,2);assert.deepEqual(bounded.map(c=>c.encounter_id),[one.E,two.E]);
 const active=discover(32);assert.equal(active.length,4);
 assert.ok(active.every(c=>c.encounter_id===one.E||c.encounter_id===two.E));
 const first=active.find(c=>c.event_id===one.events[0]),other=active.find(c=>c.event_id===two.events[0]);
 assert.ok(first&&other);
 assert.equal((await dispatch({...first,encounter_id:two.E})).status,"stale");
 assert.equal((await dispatch({...first,turn_epoch:2})).status,"stale");
 assert.equal((await dispatch({...first,due_at:"2026-12-28T00:00:00+00:00"})).status,"stale");
 assert.equal((await dispatch(oldThree)).status,"stale");
 const requests=event=>db(`SELECT count(*) FROM public.encounter_command_requests WHERE request_id='${event}' AND command_type='save'`);
 const pending=fx=>db(`SELECT private.tc2_pending_save('${fx.E}')`);
 const logs=fx=>db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${fx.E}' AND event_type='saving_throw'`);
 assert.equal(requests(first.event_id),"0");assert.equal(logs(one),"0");

 // Hold E1 from a separate transaction. A background worker must skip it
 // immediately while an unrelated encounter can resolve a due event.
 const tag="tc2_due_busy_encounter";
 const blocker=spawn("psql",["-X","-qAt","-v","ON_ERROR_STOP=1"],
  {env:{...e,PGUSER:"postgres",PGAPPNAME:tag},timeout:15000});
 const closed=new Promise(resolve=>blocker.once("close",resolve));
 try{
  blocker.stdin.write(`BEGIN; SELECT id FROM public.encounters WHERE id='${one.E}' FOR UPDATE;\n`);
  for(let n=0;;n++){
   if(db(`SELECT EXISTS(SELECT FROM pg_stat_activity WHERE application_name='${tag}' AND state='idle in transaction')`)==="t")break;
   assert.ok(n<80,"worker busy-lock barrier failed");await new Promise(r=>setTimeout(r,30));
  }
  const busy=await dispatch(first);assert.equal(busy.status,"busy");
  const independent=await dispatch(other);assert.equal(independent.status,"resolved");
  assert.equal(requests(first.event_id),"0");assert.equal(requests(other.event_id),"1");
 }finally{if(!blocker.stdin.writableEnded)blocker.stdin.end("ROLLBACK;\n");assert.equal(await closed,0)}

 // Poison one event late in its transaction. Other events (including the
 // other event in the same encounter) still resolve. Backoff metadata is
 // private; no raw SQL error is returned through worker result.
 db(`CREATE FUNCTION private.tc2_queue_fault() RETURNS trigger LANGUAGE plpgsql AS $fault$
 BEGIN RAISE EXCEPTION 'TC2 private queue fault'; END $fault$;
 CREATE TRIGGER tc2_queue_fault AFTER UPDATE ON private.tc2_save_deadline FOR EACH ROW
 WHEN (NEW.event='${first.event_id}' AND OLD.resolved_at IS NULL AND NEW.resolved_at IS NOT NULL) EXECUTE FUNCTION private.tc2_queue_fault();`);
 try{
  const pass=await run();assert.ok(pass.some(r=>r.eventId===first.event_id&&r.status==="retry"&&r.attempt===1));
  assert.ok(!pass.some(r=>r.status==="transport-error"));
  assert.equal(requests(first.event_id),"0");assert.equal(logs(one),"1");assert.equal(logs(two),"2");
  assert.equal(pending(one),"t");assert.equal(pending(two),"f");
  assert.equal(db(`SELECT private.tc2_haste_active('${one.B}')`),"t");
  const retry=JSON.parse(db(`SELECT to_jsonb(r) FROM private.tc2_save_retry r WHERE event='${first.event_id}'`));
  assert.equal(retry.failures,1);assert.equal(retry.last_sqlstate,"P0001");
  assert.equal(Date.parse(retry.retry_after)-Date.parse(retry.last_failure_at),1000);
  // Move private retry time forward deterministically; old candidate cannot
  // bypass backoff even if discovered before failure.
  db(`UPDATE private.tc2_save_retry SET retry_after=clock_timestamp()+interval '30 seconds' WHERE event='${first.event_id}'`);
  assert.ok(discover(32).every(c=>c.event_id!==first.event_id));
  assert.equal((await dispatch(first)).status,"stale");
  db(`UPDATE private.tc2_save_retry SET retry_after=clock_timestamp()-interval '1 second' WHERE event='${first.event_id}'`);
  const repeat=await dispatch(first);assert.equal(repeat.status,"retry");assert.equal(repeat.attempt,2);
  const repeatAudit=JSON.parse(db(`SELECT to_jsonb(r) FROM private.tc2_save_retry r WHERE event='${first.event_id}'`));
  assert.equal(repeatAudit.failures,2);assert.equal(Date.parse(repeatAudit.retry_after)-Date.parse(repeatAudit.last_failure_at),2000);
  assert.equal(requests(first.event_id),"0");
 }finally{db("DROP TRIGGER tc2_queue_fault ON private.tc2_save_deadline; DROP FUNCTION private.tc2_queue_fault()")}
 db(`UPDATE private.tc2_save_retry SET retry_after=clock_timestamp()-interval '1 second' WHERE event='${first.event_id}'`);
 ok(await three.life("resume",1));
 assert.equal((await dispatch(oldThree)).status,"stale"); // due_at changed on resume
 force(four,-1);
 // Two independently polling processes contend. Each dispatch is its own
 // psql process/transaction; busy or stale results are harmless.
 const racing=await Promise.all([run(),run()]);
 assert.ok(racing.flat().every(r=>["resolved","stale","busy"].includes(r.status)));
 const passes=await runDueSavePoller({discover,dispatch,limit:4,concurrency:2,maxPasses:3,intervalMs:100});
 assert.ok(passes.flat().every(r=>["resolved","stale","busy"].includes(r.status)));
 assert.deepEqual(discover(32),[]);
 for(const fx of fixtures){
  assert.equal(pending(fx),"f");assert.equal(logs(fx),"2");
  for(const ev of fx.events)assert.equal(requests(ev),"1");
  assert.deepEqual(ok(await fx.list(gm,fx.B)).pending,[]);
  assert.deepEqual(ok(await fx.list(gm,fx.C)).pending,[]);
  ok(await finish(actor,fx.A,1));ok(await fx.life("finish",2));
 }
 assert.equal(db(`SELECT count(*) FROM private.tc2_save_retry WHERE event='${first.event_id}' AND failures=2`),"1");
 assert.equal((await dispatch(first)).status,"stale");
 console.log("PASS TC2 due-save scheduler bounded fair discovery, per-event dispatch, busy isolation, stale snapshot, signed list, retry rollback and competing workers");
}


// Post-commit arming witness using the original signed cone. The cast
// transaction is delayed after deadline-row insertion, then two independent
// workers contend; no browser acknowledgement is needed.
{
 const DEF=id(878012),CL=id(877999);
 const [E,A,B,C,X,Y,Z,assignment]=Array.from({length:8},(_,n)=>id(881000+n));
 const req=randomUUID(),castB=randomUUID(),castC=randomUUID();
 db(`INSERT INTO public.characters(id,name,kind) VALUES('${X}','Delayed cast','npc'),('${Y}','Immediate save','npc'),('${Z}','Delayed save','npc');
 INSERT INTO public.character_progression VALUES('${X}','${CL}',3);
 INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat,save_dc_override)
 VALUES('${assignment}','${X}','${DEF}','class','wizard',true,false,'int',10);
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${X}','Delayed cast',100,100,10,0,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${Y}','Immediate save',100,100,10,0,false,'${ally.uid}',15,1,0,'enemy'),
 ('${C}','${E}','${Z}','Delayed save',100,100,10,0,false,'${outsider.uid}',10,2,0,'enemy');
 INSERT INTO private.tc2_enrolled VALUES('${B}',1),('${C}',1);
 INSERT INTO private.tc2_grant_pool VALUES('${B}',0,99),('${C}',0,99);
 INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${B}','${castB}','${B}'),('${C}','${castC}','${C}');
 INSERT INTO private.tc2_damage_check_config VALUES('${B}',0,20,20),('${C}',0,9,9);
 INSERT INTO private.tc2_cone_save_config VALUES('${B}',1,0),('${C}',20,0);
 CREATE FUNCTION private.tc2_delay_arming_cast() RETURNS trigger LANGUAGE plpgsql AS $fault$
 BEGIN PERFORM pg_sleep(1.5); RETURN NEW; END $fault$;
 CREATE TRIGGER zz_tc2_delay_arming_cast AFTER INSERT ON private.tc2_damage_check_link FOR EACH ROW
 WHEN (NEW.encounter_id='${E}') EXECUTE FUNCTION private.tc2_delay_arming_cast();`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const unarmed=limit=>JSON.parse(db(`SELECT coalesce(jsonb_agg(to_jsonb(c)),'[]') FROM private.tc2_unarmed_save_candidates(${limit}) c`));
 const due=limit=>JSON.parse(db(`SELECT coalesce(jsonb_agg(to_jsonb(c)),'[]') FROM private.tc2_due_save_candidates(${limit}) c`));
 const arm=c=>new Promise((resolve,reject)=>{
  const child=spawn("psql",["-X","-qAt","-v","ON_ERROR_STOP=1","-c",
   `SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`],
   {env:{...e,PGUSER:"postgres"},timeout:15000});
  let out="",err="";child.stdout.on("data",x=>out+=x);child.stderr.on("data",x=>err+=x);
  child.once("error",reject);child.once("close",code=>{if(code!==0)return reject(Error(err));try{resolve(JSON.parse(out))}catch(error){reject(error)}});
 });
 const list=(who,p)=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:p});
 const save=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 const row=event=>JSON.parse(db(`SELECT to_jsonb(d) FROM private.tc2_save_deadline d WHERE event='${event}'`));
 assert.equal(db(`SELECT NOT has_function_privilege('authenticated','private.tc2_arm_save(uuid,uuid,bigint,timestamptz)','EXECUTE')
 AND NOT has_function_privilege('service_role','private.tc2_arm_save(uuid,uuid,bigint,timestamptz)','EXECUTE')
 AND NOT has_function_privilege('authenticated','private.tc2_unarmed_save_candidates(integer)','EXECUTE')`),"t");
 ok(await life("start"));
 const cast=Promise.resolve(actor.who.rpc("tc2_signed_cone_v1",{p_actor:A,p_assignment:assignment,p_direction:0,p_level:2,p_epoch:1,p_request:req}));
 try{
  for(let n=0;;n++){
   if(db("SELECT EXISTS(SELECT FROM pg_stat_activity WHERE wait_event='PgSleep' AND query LIKE '%tc2_signed_cone_v1%')")==="t")break;
   assert.ok(n<70,"signed cast sleep barrier missing");await new Promise(r=>setTimeout(r,30));
  }
  assert.ok(unarmed(32).every(c=>c.encounter_id!==E));
  assert.ok(due(32).every(c=>c.encounter_id!==E));
  assert.equal(db(`SELECT count(*) FROM private.tc2_damage_check_link WHERE request='${req}'`),"0");
  ok(await cast);
 }finally{db("DROP TRIGGER zz_tc2_delay_arming_cast ON private.tc2_damage_check_link; DROP FUNCTION private.tc2_delay_arming_cast()")}
 const b=ok(await list(ally,B)).pending[0],c=ok(await list(outsider,C)).pending[0];
 assert.equal(b.dueAt,null);assert.equal(b.armedAt,null);assert.equal(c.armedAt,null);
 assert.equal(db(`SELECT private.tc2_pending_save('${E}') AND deadline IS NULL FROM private.tc2_turn_research WHERE encounter_id='${E}'`),"t");
 const staged=unarmed(32);assert.equal(staged.length,2);
 const candB=staged.find(x=>x.event_id===b.eventId),candC=staged.find(x=>x.event_id===c.eventId);
 assert.ok(candB&&candC);
 assert.throws(()=>db(`SELECT private.tc2_due_save_tick('${c.eventId}')`),/response not armed/);

 // Same top-level XID is rejected even by the owner; rolled-back synthetic
 // event cannot appear in later discovery. This only exercises the guard.
 const probe=randomUUID(),probeReq=randomUUID();
 const same=db(`BEGIN;
 INSERT INTO private.tc2_save_event(id,actor,epoch,ability,damage,cast_id,bonus,die1,die2)
 VALUES('${probe}','${C}',1,'con',12,'${castC}',0,9,9);
 INSERT INTO private.tc2_damage_check_link VALUES('${probeReq}','${probe}','${E}','${castC}');
 SELECT count(*) FROM private.tc2_unarmed_save_candidates(32) WHERE event_id='${probe}';
 SELECT private.tc2_arm_save('${probe}','${E}',1,(SELECT issued_at FROM private.tc2_save_deadline WHERE event='${probe}'))->>'status';
 ROLLBACK;`);
 assert.equal(same,"0\nstale");assert.ok(unarmed(32).every(c=>c.event_id!==probe));

 // An authorized immediate manual resolution never needs a worker. Old
 // discovery snapshot must not arm it after the committed receipt.
 const one=ok(await save(ally,b.eventId));assert.equal(one.success,true);
 assert.equal(row(b.eventId).armed_at,null);assert.equal(row(b.eventId).resolution_mode,"manual");
 assert.equal((await arm(candB)).status,"stale");assert.equal(row(b.eventId).due_at,null);
 ok(await life("pause",1));
 assert.deepEqual(unarmed(32),[]);assert.equal((await arm(candC)).status,"stale");
 assert.equal(row(c.eventId).armed_at,null);
 fail(await save(outsider,c.eventId),/stale save event/);
 ok(await life("resume",1));
 assert.equal((await arm({...candC,turn_epoch:2})).status,"stale");
 // Fail after arming write; no partial timer survives. Then two worker
 // passes race using the same committed candidate.
 db(`CREATE FUNCTION private.tc2_arm_fault() RETURNS trigger LANGUAGE plpgsql AS $fault$
 BEGIN RAISE EXCEPTION 'TC2 arm rollback'; END $fault$;
 CREATE TRIGGER tc2_arm_fault AFTER UPDATE ON private.tc2_save_deadline FOR EACH ROW
 WHEN (OLD.armed_at IS NULL AND NEW.armed_at IS NOT NULL) EXECUTE FUNCTION private.tc2_arm_fault();`);
 try{
  await assert.rejects(arm(candC),/arm rollback/);assert.equal(row(c.eventId).armed_at,null);
  assert.equal(unarmed(32).length,1);
 }finally{db("DROP TRIGGER tc2_arm_fault ON private.tc2_save_deadline; DROP FUNCTION private.tc2_arm_fault()")}
 const poll=()=>runDueSavePoller({discover:due,dispatch:()=>assert.fail("premature due dispatch"),discoverUnarmed:unarmed,arm,limit:4,concurrency:2,maxPasses:1});
 const races=(await Promise.all([poll(),poll()])).flat(2);
 assert.equal(races.filter(r=>r.status==="armed").length,1);
 assert.ok(races.every(r=>["armed","busy","stale"].includes(r.status)));
 const armed=row(c.eventId);
 assert.ok(Date.parse(armed.armed_at)-Date.parse(armed.issued_at)>=1300);
 assert.equal(Date.parse(armed.due_at)-Date.parse(armed.armed_at),10000);
 assert.equal((await arm(candC)).status,"stale");assert.deepEqual(row(c.eventId),armed);
 assert.deepEqual(unarmed(32),[]);assert.deepEqual(due(32),[]);
 const projected=ok(await list(outsider,C)).pending[0];
 assert.equal(projected.armedAt,armed.armed_at);assert.equal(projected.dueAt,armed.due_at);
 assert.throws(()=>db(`SELECT private.tc2_due_save_tick('${c.eventId}')`),/response not due/);
 // Force expiry only in this scratch test. Prior timed test waits the actual
 // ten seconds; this witness proves full interval follows the delayed commit.
 db(`UPDATE private.tc2_save_deadline SET due_at=clock_timestamp()-interval '1 millisecond' WHERE event='${c.eventId}'`);
 const two=JSON.parse(db(`SELECT private.tc2_due_save_tick('${c.eventId}')`));assert.equal(two.success,false);
 assert.equal(db(`SELECT count(*) FROM public.encounter_command_requests WHERE request_id IN ('${b.eventId}','${c.eventId}') AND command_type='save'`),"2");
 assert.equal(db(`SELECT private.tc2_pending_save('${E}')`),"f");
 ok(await finish(actor,A,1));ok(await life("finish",2));
 console.log("PASS TC2 post-commit arming delayed signed cast, same-XID rejection, unarmed manual, paused arm refusal, rollback and competing workers, full ten seconds");
}


// Typed mandatory ability response envelope, coexisting with a real
// concentration event. Trusted private source plans are NOT spell casts.
for(const [index,duration] of [[0,90],[1,null]]){
 const DEF=id(878012),CL=id(877999),E=id(882000+index*100),A=id(882001+index*100),X=id(882011+index*100);
 const targets=Array.from({length:6},(_,n)=>id(882002+index*100+n));
 const chars=Array.from({length:6},(_,n)=>id(882012+index*100+n));
 const [B,C,D,F,G,H]=targets,assignment=id(882020+index*100);
 const castId=randomUUID(),castRequest=randomUUID(),source=randomUUID();
 const expected=[
  ["con",10,0,false,false,4,19,"normal",4,false],
  ["str",15,2,true,false,8,19,"advantage",21,true],
  ["dex",10,1,false,true,17,4,"disadvantage",5,false],
  ["int",10,0,false,false,10,15,"normal",7,false],
  ["wis",10,0,true,true,15,20,"normal",15,true],
  ["cha",10,4,false,false,6,20,"normal",10,true]
 ];
 const controllers=[ally,ally,outsider,outsider,actor,ally];
 db(`INSERT INTO public.characters(id,name,kind) VALUES('${X}','Ability source caster','npc');
 INSERT INTO public.character_progression VALUES('${X}','${CL}',3);
 INSERT INTO public.character_spells(id,character_id,spell_id,source_type,source_label,prepared,always_available,casting_stat,save_dc_override)
 VALUES('${assignment}','${X}','${DEF}','class','wizard',true,false,'int',10);
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${X}','Ability source caster',100,100,10,0,false,'${actor.uid}',20,0,0,'players');
 ${targets.map((p,i)=>`INSERT INTO public.characters(id,name,kind) VALUES('${chars[i]}','Ability target ${i}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,temp_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${p}','${E}','${chars[i]}','Ability target ${i}',100,100,10,0,false,'${controllers[i].uid}',${18-i},${i===0?1:-1},${i===0?0:i-3},'enemy');`).join("\n")}
 INSERT INTO private.tc2_enrolled VALUES('${B}',1);
 INSERT INTO private.tc2_grant_pool VALUES('${B}',0,99);
 INSERT INTO private.tc2_haste_instance(actor,cast_id,concentration_caster) VALUES('${B}','${castId}','${B}');
 INSERT INTO private.tc2_damage_check_config VALUES('${B}',0,20,20);
 INSERT INTO private.tc2_cone_save_config VALUES('${B}',1,0);
 INSERT INTO private.tc2_mind_config VALUES('${F}',20,0,3);`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?duration:null});
 const list=(who,p)=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:p});
 const save=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 const issue=key=>JSON.parse(db(`SELECT private.tc2_issue_ability_responses('${key}')`));
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const envelope=key=>JSON.parse(db(`SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY actor),'[]') FROM private.tc2_mandatory_response m WHERE source_request='${key}'`));
 const logCount=()=>db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='saving_throw'`);
 const state=()=>db(`SELECT jsonb_agg(jsonb_build_array(id,current_hp,temp_hp,action_available,bonus_action_available) ORDER BY id) FROM public.encounter_participants WHERE encounter_id='${E}';
 SELECT jsonb_agg(to_jsonb(s) ORDER BY slot_level) FROM public.encounter_spell_slots s WHERE participant_id='${A}'`);
 const activeHaste=()=>db(`SELECT private.tc2_haste_active('${B}')`);
 assert.equal(db(`SELECT NOT has_function_privilege('authenticated','private.tc2_issue_ability_responses(uuid)','EXECUTE')
 AND NOT has_function_privilege('service_role','private.tc2_issue_ability_responses(uuid)','EXECUTE')
 AND NOT has_table_privilege('authenticated','private.tc2_ability_source_target','INSERT')
 AND NOT has_table_privilege('authenticated','private.tc2_mandatory_response','SELECT')`),"t");
 ok(await life("start"));
 const cone=ok(await actor.who.rpc("tc2_signed_cone_v1",{p_actor:A,p_assignment:assignment,p_direction:0,p_level:2,p_epoch:1,p_request:castRequest}));
 assert.deepEqual(cone.targets.map(t=>t.targetId),[B]);
 const con=ok(await list(ally,B)).pending[0];assert.equal(con.kind,"concentration");
 const before=state(),held=clock();
 const missBefore=db(`SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY participant_id),'[]') FROM private.tc2_misses_research m
 WHERE participant_id IN ('${[A,...targets].join("','")}')`);
 db(`SELECT private.tc2_bolt_effect('${F}','${A}','mind_sliver_save_penalty',1,'{}');
 INSERT INTO private.tc2_ability_source(source_request,encounter_id,epoch) VALUES('${source}','${E}',1);
 ${targets.map((p,i)=>{const [ability,dc,bonus,adv,disadv,d1,d2]=expected[i];return `INSERT INTO private.tc2_ability_source_target VALUES('${source}','${p}','${ability}',${dc},${bonus},${adv},${disadv},${d1},${d2});`}).join("\n")}`);
 // A malformed private plan must fail closed before any deadline is staged.
 for(const [key,epoch,target,error] of [[randomUUID(),2,B,/stale ability source/],[randomUUID(),1,id(881002),/ability target unavailable/],[castRequest,1,B,/ability source conflict/]]){
  db(`INSERT INTO private.tc2_ability_source(source_request,encounter_id,epoch) VALUES('${key}','${E}',${epoch});
  INSERT INTO private.tc2_ability_source_target VALUES('${key}','${target}','wis',10,0,false,false,20,20)`);
  assert.throws(()=>issue(key),error);
  assert.equal(db(`SELECT issued_result IS NULL FROM private.tc2_ability_source WHERE source_request='${key}'`),"t");
 }
 db(`CREATE FUNCTION private.tc2_ability_issue_fault() RETURNS trigger LANGUAGE plpgsql AS $fault$
 BEGIN RAISE EXCEPTION 'TC2 ability issue rollback'; END $fault$;
 CREATE TRIGGER tc2_ability_issue_fault AFTER INSERT ON private.tc2_mandatory_response FOR EACH ROW
 WHEN (NEW.kind='ability' AND NEW.actor='${C}') EXECUTE FUNCTION private.tc2_ability_issue_fault();`);
 try{assert.throws(()=>issue(source),/ability issue rollback/);assert.deepEqual(envelope(source),[]);assert.deepEqual(clock(),held);assert.equal(state(),before)}
 finally{db("DROP TRIGGER tc2_ability_issue_fault ON private.tc2_mandatory_response; DROP FUNCTION private.tc2_ability_issue_fault()")}
 const issued=issue(source);assert.equal(issued.length,6);assert.deepEqual(issue(source),issued);
 assert.deepEqual(envelope(source).map(m=>[m.actor,m.kind,m.cast_id]),targets.map(p=>[p,"ability",null]));
 assert.equal(db(`SELECT count(*) FROM private.tc2_save_deadline d JOIN private.tc2_mandatory_response m ON m.event=d.event WHERE m.source_request='${source}' AND d.armed_at IS NULL`),"6");
 assert.equal(state(),before);assert.deepEqual(clock(),held);
 // Altered source plan cannot be adopted by an idempotent retry.
 db(`UPDATE private.tc2_ability_source_target SET dc=11 WHERE source_request='${source}' AND actor='${B}'`);
 assert.throws(()=>issue(source),/replay conflict/);
 db(`UPDATE private.tc2_ability_source_target SET dc=10 WHERE source_request='${source}' AND actor='${B}'`);
 assert.deepEqual(issue(source),issued);
 const bList=ok(await list(ally,B)).pending;
 assert.deepEqual(bList.map(r=>r.kind).sort(),["ability","concentration"]);
 assert.deepEqual(ok(await list(ally,C)).pending.map(r=>r.kind),["ability"]);
 fail(await list(ally,D),/controller required/);
 fail(await save(ally,issued[2].eventId),/controller required/);
 fail(await finish(actor,A,1),/clock held|mandatory save pending/);
 // Non-concentration Constitution failure cannot end the concentrating cast.
 const first=ok(await save(ally,issued[0].eventId));
 assert.equal(first.ability,"con");assert.equal(first.success,false);assert.equal(first.dc,10);
 assert.equal(activeHaste(),"t");assert.equal(clock().deadline,null);
 assert.equal(ok(await list(ally,B)).pending[0].kind,"concentration");
 // Separate concentration resolution succeeds, and generic saves keep the
 // turn held even after the last concentration check has been cleared.
 const concentrating=ok(await save(ally,con.eventId));assert.equal(concentrating.success,true);
 assert.equal(activeHaste(),"t");assert.equal(db(`SELECT private.tc2_pending_save('${E}')`),"t");
 assert.equal(clock().deadline,null);
 fail(await finish(actor,A,1),/clock held|mandatory save pending/);
 fail(await life("finish",1),/mandatory save pending/);
 ok(await life("pause",1));
 fail(await save(ally,issued[1].eventId),/stale save event/);
 fail(await gm.who.rpc("tc2_signed_remove_v1",{p_e:E,p_p:C,p_epoch:1}),/mandatory save pending/);
 ok(await life("resume",1));
 // Arm current generic responses with the same trusted worker API.
 const candidates=JSON.parse(db(`SELECT jsonb_agg(to_jsonb(c)) FROM private.tc2_unarmed_save_candidates(32) c WHERE encounter_id='${E}'`));
 assert.equal(candidates.length,5);
 for(const c of candidates)assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
 for(let i=1;i<6;i++){
  const event=issued[i].eventId;let result;
  if(i===3){
   // Force a due event only in scratch; the earlier suite proves real 10s.
   db(`UPDATE private.tc2_save_deadline SET due_at=clock_timestamp()-interval '1 millisecond' WHERE event='${event}'`);
   const d=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_due_save_candidates(32) c WHERE event_id='${event}'`));
   assert.equal(JSON.parse(db(`SELECT private.tc2_dispatch_due_save('${d.event_id}','${d.encounter_id}',${d.turn_epoch},'${d.due_at}')`)).status,"resolved");
   result=ok(await save(controllers[i],event));
   assert.equal(result.mindSliverPenalty,3);
   assert.equal(db(`SELECT resolution_mode FROM private.tc2_save_deadline WHERE event='${event}'`),"timeout");
  }else{
   const pair=await Promise.all([save(controllers[i],event),save(controllers[i],event)]);
   result=ok(pair[0]);assert.deepEqual(ok(pair[1]),result);
  }
  assert.equal(result.ability,expected[i][0]);assert.equal(result.dc,expected[i][1]);
  assert.equal(result.dice.mode,expected[i][7]);assert.equal(result.total,expected[i][8]);assert.equal(result.success,expected[i][9]);
  if(i<5)assert.equal(clock().deadline,null);
 }
 assert.equal(logCount(),"7");assert.equal(activeHaste(),"t");assert.equal(state(),before);
 assert.equal(db(`SELECT private.tc2_pending_save('${E}')`),"f");assert.equal(Boolean(clock().deadline),duration!==null);
 assert.equal(db(`SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY participant_id),'[]') FROM private.tc2_misses_research m WHERE participant_id IN ('${[A,...targets].join("','")}')`),missBefore);
 assert.deepEqual(issue(source),issued);
 for(let i=0;i<6;i++)assert.deepEqual(ok(await list(controllers[i],targets[i])).pending,[]);
 ok(await finish(actor,A,1));ok(await life("finish",2));
 console.log("PASS TC2 generic mandatory ability",duration===null?"untimed":"timed","six abilities, typed concentration isolation, atomic source issue/replay, worker and signed resolution, hold and no strikes");
}


// Bounded asynchronous death saves: current downed actor owns the response,
// not the outgoing turn. No ordinary CON modifiers or missed-turn strikes.
for(const [i,face,successes,failures,outcome,duration,automatic] of [
 [0,20,1,2,"recovered",90,false],
 [1,1,0,1,"dead",null,true],
 [2,10,2,0,"stable",90,true],
 [3,8,0,0,"dying",90,false]
]){
 const E=id(883000+i*100),A=id(883001+i*100),B=id(883002+i*100),C=id(883003+i*100);
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${id(810011)}','Outgoing',20,20,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${id(810012)}','Dying',20,20,false,'${ally.uid}',15,1,0,'players'),
 ('${C}','${E}','${id(810013)}','Successor',20,20,false,'${outsider.uid}',10,2,0,'players');`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?duration:null});
 const list=(who)=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:B});
 const save=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 const end=(who,a,epoch,req)=>who.who.rpc("tc2_finish_turn_research_v1",{p_actor:a,p_epoch:epoch,p_reason:"manual",p_request:req});
 const active=()=>db(`SELECT active_participant_id FROM public.encounters WHERE id='${E}'`);
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const recover=()=>JSON.parse(db(`SELECT to_jsonb(r) FROM private.tc2_recovery r WHERE participant='${B}'`));
 ok(await life("start"));
 db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${B}';
 INSERT INTO private.tc2_recovery(participant,baseline,successes,failures) VALUES('${B}','death-saves',${successes},${failures});
 INSERT INTO private.tc2_death_scope VALUES('${E}','${B}',${face});
 INSERT INTO private.tc2_misses_research(participant_id,misses) VALUES('${B}',1);`);
 // A second downed participant is deliberately outside this bounded scope.
 if(i===0){
  db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${C}'`);
  fail(await end(actor,A,1,randomUUID()),/asynchronous death scope unsupported/);
  assert.equal(active(),A);assert.equal(clock().epoch,1);
  db(`UPDATE public.encounter_participants SET current_hp=20,is_defeated=false WHERE id='${C}'`);
 }
 const req=randomUUID(),first=ok(await end(actor,A,1,req));
 assert.deepEqual(ok(await end(actor,A,1,req)),first);
 assert.equal(active(),B);assert.equal(clock().epoch,2);assert.equal(clock().deadline,null);
 assert.equal(clock().held_remaining_ms,duration===null?null:duration*1000);
 assert.equal(db(`SELECT NOT action_available AND NOT bonus_action_available AND NOT reaction_available FROM public.encounter_participants WHERE id='${B}'`),"t");
 const ev=ok(await list(ally)).pending[0];assert.equal(ev.kind,"death");assert.equal(ev.ability,null);
 assert.equal(ev.armedAt,null);assert.equal(ev.dueAt,null);
 fail(await list(outsider),/controller required/);fail(await save(outsider,ev.eventId),/controller required/);
 fail(await end(ally,B,2,randomUUID()),/clock held|mandatory save pending/);
 fail(await life("finish",2),/mandatory save pending/);
 fail(await gm.who.rpc("tc2_recovery_policy_v1",{p_actor:B,p_revision:0,p_choice:"defeated",p_reason:"Pending save review"}),/death response pending/);
 assert.equal(db(`SELECT NOT has_function_privilege('authenticated','private.tc2_death_source_end(uuid,uuid)','EXECUTE') AND NOT has_function_privilege('service_role','private.tc2_death_source_end(uuid,uuid)','EXECUTE')`),"t");
 const before=recover();
 ok(await life("pause",2));fail(await save(ally,ev.eventId),/stale save event/);ok(await life("resume",2));
 assert.deepEqual(recover(),before);
 let result;
 if(automatic){
  const c=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_unarmed_save_candidates(32) c WHERE event_id='${ev.eventId}'`));
  assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
  assert.throws(()=>db(`SELECT private.tc2_due_save_tick('${ev.eventId}')`),/response not due/);
  db(`UPDATE private.tc2_save_deadline SET due_at=clock_timestamp()-interval '1 millisecond' WHERE event='${ev.eventId}'`);
  const d=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_due_save_candidates(32) c WHERE event_id='${ev.eventId}'`));
  // Inject failure into successor receipt: no save/advance may leak.
  if(i===1){
   const advance=db(`SELECT advance_request FROM private.tc2_death_continuation WHERE event='${ev.eventId}'`);
   db(`CREATE FUNCTION private.tc2_death_fault() RETURNS trigger LANGUAGE plpgsql AS $f$ BEGIN RAISE EXCEPTION 'death continuation rollback'; END $f$;
   CREATE TRIGGER tc2_death_fault BEFORE UPDATE ON public.encounter_command_requests FOR EACH ROW
   WHEN (NEW.request_id='${advance}') EXECUTE FUNCTION private.tc2_death_fault();`);
   try{
    assert.equal(JSON.parse(db(`SELECT private.tc2_dispatch_due_save('${d.event_id}','${d.encounter_id}',${d.turn_epoch},'${d.due_at}')`)).status,"retry");
    assert.deepEqual(recover(),before);assert.equal(active(),B);assert.equal(clock().epoch,2);
   }finally{db("DROP TRIGGER tc2_death_fault ON public.encounter_command_requests; DROP FUNCTION private.tc2_death_fault()")}
   db(`UPDATE private.tc2_save_retry SET retry_after=clock_timestamp()-interval '1 millisecond' WHERE event='${ev.eventId}'`);
  }
  assert.equal(JSON.parse(db(`SELECT private.tc2_dispatch_due_save('${d.event_id}','${d.encounter_id}',${d.turn_epoch},'${d.due_at}')`)).status,"resolved");
  result=ok(await save(ally,ev.eventId));
 }else{
  const pair=await Promise.all([save(ally,ev.eventId),save(ally,ev.eventId)]);
  result=ok(pair[0]);assert.deepEqual(ok(pair[1]),result);
 }
 assert.equal(result.face,face);assert.equal(result.kind,"death");assert.equal(result.outcome,outcome);
 assert.equal(active(),outcome==="recovered"?B:C);
 assert.equal(clock().epoch,outcome==="recovered"?2:3);assert.equal(Boolean(clock().deadline),duration!==null);
 assert.equal(clock().acted,false);
 assert.equal(db(`SELECT count(*) FROM private.tc2_recovery_events WHERE participant='${B}'`),"1");
 assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='death_save'`),"1");
 assert.equal(db(`SELECT misses FROM private.tc2_misses_research WHERE participant_id='${B}'`),"1");
 assert.equal(db(`SELECT count(*) FROM public.encounter_command_requests q JOIN private.tc2_death_continuation c ON c.advance_request=q.request_id WHERE c.event='${ev.eventId}'`),outcome==="recovered"?"0":"1");
 assert.equal(db(`SELECT continued FROM private.tc2_death_continuation WHERE event='${ev.eventId}'`),"t");
 assert.deepEqual(ok(await save(ally,ev.eventId)),result);
 assert.equal(db(`SELECT private.tc2_pending_save('${E}')`),"f");
 if(outcome==="recovered"){
  assert.equal(db(`SELECT current_hp=1 AND NOT is_defeated AND action_available AND bonus_action_available AND reaction_available FROM public.encounter_participants WHERE id='${B}'`),"t");
  assert.equal(recover().failures,0);assert.equal(recover().successes,0);
 }else if(outcome==="dying")assert.equal(recover().failures,1);
 else assert.equal(recover().outcome,outcome);
 ok(await life("finish",clock().epoch));
 console.log("PASS TC2 asynchronous death",outcome,duration===null?"untimed":"timed",automatic?"worker":"manual","typed envelope, source initiative, no missed strike, replay");
}


// Multi-actor chained death saves. Source roster order, distinct epochs and
// post-commit arming for each response, even when the previous save was a
// worker timeout. Stable actors stay out of later initiative selection.
for(const [i,duration] of [[0,90],[1,null]]){
 const E=id(884000+i*100),A=id(884001+i*100),B=id(884002+i*100),C=id(884003+i*100),D=id(884004+i*100);
 const participants=[A,B,C,D],controllers=[actor,ally,outsider,ally];
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 ${participants.map((p,n)=>`INSERT INTO public.characters(id,name,kind) VALUES('${id(884011+i*100+n)}','Chain character ${n}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,initiative_tiebreaker,q,r,team)
 VALUES('${p}','${E}','${id(884011+i*100+n)}','Chain ${n}',20,20,false,'${controllers[n].uid}',${[20,15,15,10][n]},${[1,4,2,1][n]},${n},0,'players');`).join("\n")}`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?duration:null});
 const save=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 const list=(who,p)=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:p});
 const end=(who,p,epoch,req=randomUUID())=>who.who.rpc("tc2_finish_turn_research_v1",{p_actor:p,p_epoch:epoch,p_reason:"manual",p_request:req});
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const position=()=>JSON.parse(db(`SELECT jsonb_build_array(active_participant_id,round,turn_index) FROM public.encounters WHERE id='${E}'`));
 const pending=()=>JSON.parse(db(`SELECT coalesce(jsonb_agg(jsonb_build_array(c.actor,c.epoch,c.event) ORDER BY c.epoch),'[]') FROM private.tc2_death_continuation c WHERE c.encounter_id='${E}' AND NOT c.continued`));
 const streak=()=>db(`SELECT jsonb_agg(jsonb_build_array(participant_id,misses,takeover_pending) ORDER BY participant_id) FROM private.tc2_misses_research WHERE participant_id IN ('${[B,C,D].join("','")}')`);
 const history=()=>JSON.parse(db(`SELECT coalesce(jsonb_agg(jsonb_build_array(participant,epoch,face,outcome) ORDER BY epoch),'[]') FROM private.tc2_recovery_events WHERE participant IN ('${[B,C,D].join("','")}')`));
 const receiptCount=()=>db(`SELECT count(*) FROM private.tc2_death_continuation c JOIN public.encounter_command_requests q ON q.request_id=c.advance_request WHERE c.encounter_id='${E}' AND q.command_type='end_turn'`);
 const assertDeath=async(p,who,epoch,round,index)=>{
  assert.deepEqual(position(),[p,round,index]);assert.equal(clock().epoch,epoch);
  assert.equal(clock().deadline,null);assert.equal(clock().held_remaining_ms,duration===null?null:duration*1000);
  const [ev]=ok(await list(who,p)).pending;assert.equal(ev.kind,"death");assert.equal(ev.armedAt,null);assert.equal(ev.dueAt,null);
  assert.deepEqual(pending(),[[p,epoch,ev.eventId]]);return ev.eventId;
 };
 const due=event=>{
  const c=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_unarmed_save_candidates(32) c WHERE event_id='${event}'`));
  assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
  assert.throws(()=>db(`SELECT private.tc2_due_save_tick('${event}')`),/response not due/);
  db(`UPDATE private.tc2_save_deadline SET due_at=clock_timestamp()-interval '1 millisecond' WHERE event='${event}'`);
  const d=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_due_save_candidates(32) c WHERE event_id='${event}'`));
  assert.equal(JSON.parse(db(`SELECT private.tc2_dispatch_due_save('${d.event_id}','${d.encounter_id}',${d.turn_epoch},'${d.due_at}')`)).status,"resolved");
 };
 ok(await life("start"));assert.deepEqual(position(),[A,1,0]);
 db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id IN ('${[B,C,D].join("','")}');
 INSERT INTO private.tc2_recovery(participant,baseline,successes) VALUES('${B}','death-saves',0),('${C}','death-saves',2),('${D}','death-saves',0);
 INSERT INTO private.tc2_death_scope VALUES('${E}','${B}',8),('${E}','${C}',10),('${E}','${D}',20);
 INSERT INTO private.tc2_misses_research(participant_id,misses) VALUES('${B}',1),('${C}',1),('${D}',1);`);
 const misses=streak();
 const req=randomUUID(),outgoing=ok(await end(actor,A,1,req));
 const b=await assertDeath(B,ally,2,1,1);
 // Owner-approved all-down hold: manual in the timed case, unarmed
 // scheduler in the untimed case. Nobody can bypass DM review.
 db(`INSERT INTO private.tc2_recovery(participant,baseline) VALUES('${A}','death-saves');
 INSERT INTO private.tc2_death_scope VALUES('${E}','${A}',10);
 UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${A}'`);
 if(i===0){
  const held=ok(await save(ally,b));assert.equal(held.status,"held");assert.equal(held.reason,"all-down");
 }else{
  const c=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_unarmed_save_candidates(32) c WHERE event_id='${b}'`));
  const held=await runDueSavePass({phase:"arm",discover:()=>[c],dispatch:x=>JSON.parse(db(`SELECT private.tc2_arm_save('${x.event_id}','${x.encounter_id}',${x.turn_epoch},'${x.issued_at}')`)),limit:1});
  assert.deepEqual(held,[{eventId:b,status:"held"}]);
 }
 assert.equal(db(`SELECT status FROM public.encounters WHERE id='${E}'`),"paused");
 assert.deepEqual(position(),[B,1,1]);assert.equal(clock().epoch,2);
 assert.deepEqual(history(),[]);assert.deepEqual(pending(),[[B,2,b]]);assert.equal(receiptCount(),"0");
 assert.equal(db(`SELECT armed_at IS NULL AND resolved_at IS NULL FROM private.tc2_save_deadline WHERE event='${b}'`),"t");
 fail(await life("resume",2),/all-down DM adjudication required/);
 fail(await life("finish",2),/mandatory save pending/);
 fail(await save(ally,b),/stale save event/);
 assert.equal(db(`SELECT count(*) FROM private.tc2_all_down_review WHERE encounter_id='${E}' AND cleared_at IS NULL`),"1");
 // Synthetic restoration stands in for a future audited GM recovery tool.
 db(`UPDATE public.encounter_participants SET current_hp=20,is_defeated=false WHERE id='${A}';
  DELETE FROM private.tc2_death_scope WHERE actor='${A}';DELETE FROM private.tc2_recovery WHERE participant='${A}'`);
 ok(await life("resume",2));
 assert.equal(db(`SELECT count(*) FROM private.tc2_all_down_review WHERE encounter_id='${E}' AND cleared_by='${gm.uid}'`),"1");
 due(b);const bResult=ok(await save(ally,b));assert.equal(bResult.outcome,"dying");
 const c=await assertDeath(C,outsider,3,1,2);
 assert.deepEqual(ok(await end(actor,A,1,req)),outgoing);
 assert.deepEqual(ok(await save(ally,b)),bResult);assert.deepEqual(pending(),[[C,3,c]]);
 fail(await save(ally,c),/controller required/);
 // A failure staging the next actor rolls back the predecessor's recovery
 // counter, combat log, End Turn receipt, epoch, and next event together.
 if(i===0){
  db(`CREATE FUNCTION private.tc2_death_chain_fault() RETURNS trigger LANGUAGE plpgsql AS $f$
  BEGIN RAISE EXCEPTION 'TC2 next death event rollback'; END $f$;
  CREATE TRIGGER tc2_death_chain_fault BEFORE INSERT ON private.tc2_mandatory_response FOR EACH ROW
  WHEN (NEW.actor='${D}' AND NEW.kind='death') EXECUTE FUNCTION private.tc2_death_chain_fault();`);
  const before=history(),pos=position(),t=clock();
  try{
   fail(await save(outsider,c),/next death event rollback/);
   assert.deepEqual(history(),before);assert.deepEqual(position(),pos);assert.deepEqual(clock(),t);
   assert.deepEqual(pending(),[[C,3,c]]);assert.equal(receiptCount(),"1");
  }finally{db("DROP TRIGGER tc2_death_chain_fault ON private.tc2_mandatory_response; DROP FUNCTION private.tc2_death_chain_fault()")}
 }
 const cResult=ok(await save(outsider,c));assert.equal(cResult.outcome,"stable");
 // Stable C remains the source cursor for this one advance only.
 const d=await assertDeath(D,ally,4,1,3);
 const pair=await Promise.all([save(ally,d),save(ally,d)]);
 const dResult=ok(pair[0]);assert.deepEqual(ok(pair[1]),dResult);assert.equal(dResult.outcome,"recovered");
 assert.deepEqual(position(),[D,1,3]);assert.equal(clock().epoch,4);assert.equal(Boolean(clock().deadline),duration!==null);assert.deepEqual(pending(),[]);
 assert.equal(streak(),misses);assert.equal(receiptCount(),"2");
 ok(await end(ally,D,4));assert.deepEqual(position(),[A,2,0]);assert.equal(clock().epoch,5);
 ok(await end(actor,A,5));const secondB=await assertDeath(B,ally,6,2,1);assert.notEqual(b,secondB);
 // Due worker hold: freeze zero remaining time without resolving, preserve
 // event and cursor, then re-discover only after GM review and restoration.
 if(i===0){
  const c=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_unarmed_save_candidates(32) c WHERE event_id='${secondB}'`));
  assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
  db(`UPDATE private.tc2_save_deadline SET due_at=clock_timestamp()-interval '1 millisecond' WHERE event='${secondB}';
  UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id IN ('${A}','${D}')`);
  const candidate=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_due_save_candidates(32) c WHERE event_id='${secondB}'`));
  const dispatch=x=>JSON.parse(db(`SELECT private.tc2_dispatch_due_save('${x.event_id}','${x.encounter_id}',${x.turn_epoch},'${x.due_at}')`));
  const held=await runDueSavePass({discover:()=>[candidate],dispatch,limit:1});
  assert.deepEqual(held,[{eventId:secondB,status:"held"}]);
  assert.deepEqual(pending(),[[B,6,secondB]]);assert.deepEqual(position(),[B,2,1]);assert.equal(clock().epoch,6);
  assert.equal(history().length,3);assert.equal(receiptCount(),"2");
  assert.equal(db(`SELECT held_remaining_ms=0 AND due_at IS NULL AND resolved_at IS NULL FROM private.tc2_save_deadline WHERE event='${secondB}'`),"t");
  assert.equal(dispatch(candidate).status,"stale");
  fail(await life("resume",6),/all-down DM adjudication required/);
  db(`UPDATE public.encounter_participants SET current_hp=20,is_defeated=false WHERE id IN ('${A}','${D}')`);
  ok(await life("resume",6));
  const resumed=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_due_save_candidates(32) c WHERE event_id='${secondB}'`));
  assert.equal(dispatch(resumed).status,"resolved");
 }
 const result=ok(await save(ally,secondB));assert.equal(result.outcome,"dying");assert.equal(result.failures,2);
 // Stable C skipped. D receives the next ordinary turn, not another save.
 assert.deepEqual(position(),[D,2,2]);assert.equal(clock().epoch,7);assert.deepEqual(pending(),[]);
 assert.deepEqual(history(),[[B,2,8,"dying"],[C,3,10,"stable"],[D,4,20,"recovered"],[B,6,8,"dying"]]);
 assert.equal(receiptCount(),"3");
 assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='death_save'`),"4");
 assert.equal(db(`SELECT misses FROM private.tc2_misses_research WHERE participant_id='${B}'`),"1");
 assert.equal(db(`SELECT misses FROM private.tc2_misses_research WHERE participant_id='${C}'`),"1");
 ok(await life("finish",7));
 console.log("PASS TC2 chained asynchronous death",duration===null?"untimed":"timed","tied initiative, independent arming, rollback, natural 20, wrap, stable exclusion, no strikes");
 console.log("PASS TC2 all-down review",duration===null?"unarmed worker":"manual and due worker","preserved pending response, no roll or advance, GM-only resume after restoration");
}


// Actual lethal opportunity attack, followed by an eligible dying actor,
// not the next conscious reactor. One case uses the three-second worker,
// another audited GM extended hold + explicit resume.
for(const [i,duration] of [[0,90],[1,null]]){
 const E=id(885000+i*100),A=id(885001+i*100),B=id(885002+i*100),C=id(885003+i*100);
 const X=id(885011+i*100),Y=id(885012+i*100),Z=id(885013+i*100),I=id(885014+i*100);
 db(`DO $roll$
 DECLARE src text:=pg_get_functiondef('private.encounter_resolve_attack_roll_v1(uuid,uuid,boolean)'::regprocedure);
 k text:='v_roll1:=floor(random()*20)::integer+1;';
 BEGIN
 IF position(k IN src)=0 THEN RAISE EXCEPTION 'roll anchor drift'; END IF;
 EXECUTE replace(src,k,'IF p_attacker_id=''${C}''::uuid THEN v_roll1:=20; ELSE '||k||' END IF;');
 END $roll$;
 INSERT INTO public.characters(id,name,kind) VALUES('${X}','Handoff mover','npc'),('${Y}','Handoff dying','npc'),('${Z}','Handoff reactor','npc');
 INSERT INTO public.character_sheets(character_id,sheet) VALUES('${Z}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${X}','Handoff mover',1,20,10,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${Y}','Handoff dying',20,20,10,false,'${outsider.uid}',15,2,0,'players'),
 ('${C}','${E}','${Z}','Handoff reactor',100,100,10,false,'${ally.uid}',10,1,0,'enemy');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${I}','test-blade','Fixture Blade','Melee Weapon','npc','${Z}',true,'{}','weapon_1');`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?duration:null});
 const tick=n=>db(`SELECT private.tc2_defeat_tick('${E}',${n})`);
 const pos=()=>JSON.parse(db(`SELECT jsonb_build_array(status,active_participant_id,tc2_next_id,round,turn_index) FROM public.encounters WHERE id='${E}'`));
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const list=(who,p)=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:p});
 const save=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 ok(await life("start"));
 db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${B}';
 INSERT INTO private.tc2_recovery(participant,baseline) VALUES('${A}','death-saves'),('${B}','death-saves');
 INSERT INTO private.tc2_death_scope VALUES('${E}','${A}',20),('${E}','${B}',8);
 INSERT INTO private.tc2_misses_research(participant_id,misses) VALUES('${B}',1);`);
 const opened=ok(await actor.who.rpc("tc2_clock_move_research_v1",{p_actor:A,p_epoch:1,p_path:[{q:-1,r:0}],p_request:randomUUID()}));
 assert.ok(opened.reactionRequired);
 const req=randomUUID(),attack=()=>ally.who.rpc("tc2_signed_reaction_receipt_v1",{p_window:opened.reactionWindowId,p_item:I,p_epoch:1,p_request:req});
 const hit=ok(await attack());assert.equal(hit.attack.hit,true);
 assert.deepEqual(pos(),["paused",null,B,1,0]);assert.equal(clock().epoch,2);assert.equal(clock().deadline,null);
 assert.equal(db(`SELECT count(*) FROM private.tc2_recovery_events WHERE participant IN ('${A}','${B}')`),"0");
 assert.equal(db(`SELECT count(*) FROM private.tc2_deferred_death_entry WHERE encounter_id='${E}' AND cursor_actor='${A}' AND successor='${B}' AND source_request='${req}'`),"1");
 assert.equal(db(`SELECT private.tc2_reserved('${X}',NULL)`),"t");
 assert.deepEqual(ok(await attack()),hit);
 assert.equal(tick(2),"f");
 fail(await outsider.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:"resume",p_epoch:2,p_seconds:null}),/GM required/);
 if(i===0){
  await new Promise(resolve=>setTimeout(resolve,3100));
  // Recovery of the mover invalidates the exact stored cursor; a stable
  // successor is no longer selectable. Neither may consume the entry.
  for(const edit of [
   `UPDATE public.encounter_participants SET current_hp=1,is_defeated=false WHERE id='${A}'`,
   `UPDATE private.tc2_recovery SET outcome='stable' WHERE participant='${B}'`]){
   assert.equal(db(`BEGIN; ${edit}; SELECT private.tc2_defeat_tick('${E}',2); ROLLBACK;`),"f");
  }
  // If staging the death response fails, activation and delay deletion
  // must roll back rather than silently handing a dying actor actions.
  db(`CREATE FUNCTION private.tc2_deferred_fault() RETURNS trigger LANGUAGE plpgsql AS $f$ BEGIN RAISE EXCEPTION 'deferred death stage rollback'; END $f$;
   CREATE TRIGGER tc2_deferred_fault BEFORE INSERT ON private.tc2_mandatory_response FOR EACH ROW
   WHEN (NEW.actor='${B}' AND NEW.kind='death') EXECUTE FUNCTION private.tc2_deferred_fault();`);
  try{assert.throws(()=>tick(2),/deferred death stage rollback/);assert.deepEqual(pos(),["paused",null,B,1,0]);
   assert.equal(db(`SELECT count(*) FROM private.tc2_defeat_delay WHERE encounter_id='${E}'`),"1");}
  finally{db("DROP TRIGGER tc2_deferred_fault ON private.tc2_mandatory_response; DROP FUNCTION private.tc2_deferred_fault()")}
  assert.equal(tick(2),"t");
 }else{
  ok(await gm.who.rpc("tc2_hold_defeat_v1",{p_e:E,p_epoch:2}));assert.equal(tick(2),"f");
  ok(await life("resume",2));
 }
 assert.deepEqual(pos(),["active",B,null,1,1]);assert.equal(clock().epoch,2);assert.equal(clock().deadline,null);
 assert.equal(clock().held_remaining_ms,duration===null?null:duration*1000);
 assert.equal(tick(2),"f");assert.equal(db(`SELECT count(*) FROM private.tc2_deferred_death_entry WHERE encounter_id='${E}'`),"0");
 assert.equal(db(`SELECT NOT action_available AND NOT bonus_action_available AND NOT reaction_available FROM public.encounter_participants WHERE id='${B}'`),"t");
 const ev=ok(await list(outsider,B)).pending[0];assert.equal(ev.kind,"death");assert.equal(ev.armedAt,null);
 assert.deepEqual(ok(await list(actor,A)).pending,[]);
 assert.equal(ok(await save(outsider,ev.eventId)).outcome,"dying");
 assert.deepEqual(pos(),["active",C,null,1,2]);assert.equal(clock().epoch,3);
 assert.equal(db(`SELECT count(*) FROM private.tc2_recovery_events WHERE participant='${A}'`),"0");
 ok(await finish(ally,C,3));assert.deepEqual(pos(),["active",A,null,2,0]);
 const moverSave=ok(await list(actor,A)).pending[0];assert.equal(moverSave.kind,"death");
 assert.equal(ok(await save(actor,moverSave.eventId)).outcome,"recovered");
 assert.equal(clock().epoch,4);assert.equal(db(`SELECT current_hp=1 AND NOT is_defeated AND action_available FROM public.encounter_participants WHERE id='${A}'`),"t");
 assert.equal(db(`SELECT misses FROM private.tc2_misses_research WHERE participant_id='${B}'`),"1");
 ok(await life("finish",4));assert.equal(db(`SELECT private.tc2_reserved('${X}',NULL)`),"f");
 console.log("PASS TC2 shared defeat-to-death handoff",i===0?"three-second worker":"GM extended hold/resume","exact cursor, no outgoing reroll, rollback, full response, round wrap, reservation");
}

// Active and deferred removal use the same initiative key and leave the
// unremoved dying actor's response unissued until authorized GM resume.
for(const [i,duration] of [[0,90],[1,null],[2,90],[3,90]]){
 const E=id(886000+i*100),A=id(886001+i*100),B=id(886002+i*100),C=id(886003+i*100),D=id(886004+i*100);
 const ps=i===0?[A,B,C,D]:i===2?[A,B,C]:[A,B],us=[actor,ally,outsider,ally];
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 ${ps.map((p,n)=>`INSERT INTO public.characters(id,name,kind) VALUES('${id(886011+i*100+n)}','Removal character ${n}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,initiative_tiebreaker,q,r,team)
 VALUES('${p}','${E}','${id(886011+i*100+n)}','Removal ${n}',20,20,false,'${us[n].uid}',${[20,15,15,10][n]},${[1,4,2,1][n]},${n},0,'players');`).join("\n")}`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?duration:null});
 const remove=(who,p,epoch)=>who.who.rpc("tc2_signed_remove_v1",{p_e:E,p_p:p,p_epoch:epoch});
 const pos=()=>JSON.parse(db(`SELECT jsonb_build_array(status,active_participant_id,tc2_next_id,round,turn_index,tc2_resolution) FROM public.encounters WHERE id='${E}'`));
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const pending=()=>db(`SELECT count(*) FROM private.tc2_mandatory_response WHERE encounter_id='${E}'`);
 ok(await life("start"));
 db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${B}';
 INSERT INTO private.tc2_recovery(participant,baseline) VALUES('${B}','death-saves');
 INSERT INTO private.tc2_death_scope VALUES('${E}','${B}',8);`);
 if(i===0)db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${C}';
 INSERT INTO private.tc2_recovery(participant,baseline,successes) VALUES('${C}','death-saves',2);
 INSERT INTO private.tc2_death_scope VALUES('${E}','${C}',10);`);
 if(i===2)db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${C}';
 INSERT INTO private.tc2_recovery(participant,baseline,failures,outcome) VALUES('${C}','death-saves',0,'dead');
 INSERT INTO private.tc2_death_scope VALUES('${E}','${C}',10);`);
 if(i===3){
  // Trusted scratch-only defeat hold, not an asserted lethal OA scenario.
  db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${A}';
  UPDATE private.tc2_recovery SET successes=0,outcome='stable' WHERE participant='${B}';
  INSERT INTO private.tc2_recovery(participant,baseline) VALUES('${A}','death-saves');
  INSERT INTO private.tc2_death_scope VALUES('${E}','${A}',8);
  SELECT private.tc2_defeat_hold('${E}','${A}','${randomUUID()}');`);
 }else{
  ok(await life("pause",1));fail(await remove(actor,A,1),/GM required/);
  ok(await remove(gm,A,1));
 }
 assert.equal(clock().epoch,2);assert.equal(pending(),"0");
 assert.equal(db(`SELECT private.tc2_reserved('${id(886011+i*100)}',NULL)`),i===3?"t":"f");
 if(i!==0){
  assert.deepEqual(pos(),["paused",null,null,1,0,true]);assert.equal(clock().held_remaining_ms,null);
  fail(await life("resume",2),/all-down DM adjudication required|GM resolution required/);
  assert.equal(db(`SELECT private.tc2_reserved('${id(886012+i*100)}',NULL)`),"t");
  const review=who=>who.who.rpc("tc2_dm_all_down_state_v1",{p_e:E});
  fail(await review(actor),/GM required/);
  const rv=ok(await review(gm)).review;
  assert.equal(rv.origin,i===3?"defeat":"remove");assert.equal(rv.cursorActorId,A);assert.equal(rv.epoch,2);assert.deepEqual(rv.pending,[]);
  const adjudicate=(who,op,target,amount,req=randomUUID(),epoch=2)=>who.who.rpc("tc2_dm_adjudicate_all_down_v1",{p_e:E,p_review:rv.id,p_epoch:epoch,p_request:req,p_op:op,p_target:target,p_amount:amount,p_reason:"Synthetic cursorless review"});
  fail(await life("finish",2),/explicit adjudication/);
  fail(await remove(gm,B,2),/explicit adjudication/);
  if(i===1){
   const ended=ok(await adjudicate(gm,"finish",null,null));assert.equal(ended.status,"resolved");assert.equal(ended.cancelledResponses,0);
   assert.equal(db(`SELECT private.tc2_reserved('${id(886012+i*100)}',NULL)`),"f");
   console.log("PASS TC2 shared all-down removal held for GM resolution with dying reservation");continue;
  }
  const target=i===2?C:A, op=i===2?"resurrect":"heal", req=randomUUID();
  fail(await adjudicate(actor,op,target,5),/GM required/);
  fail(await adjudicate(gm,op,target,5,randomUUID(),1),/review unavailable/);
  const result=ok(await adjudicate(gm,op,target,5,req));assert.equal(result.hp,5);assert.equal(result.cancelledResponses,0);
  assert.deepEqual(ok(await adjudicate(gm,op,target,5,req)),result);
  assert.deepEqual(pos(),["paused",null,null,1,0,true]);assert.equal(pending(),"0");
  if(i===2){
   // Fail at staging, after transition preparation, and prove complete rollback.
   db(`CREATE FUNCTION private.tc2_cursorless_stage_fault() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF NEW.encounter_id='${E}' THEN RAISE EXCEPTION 'cursorless stage fault'; END IF; RETURN NEW; END $$;
    CREATE TRIGGER tc2_cursorless_stage_fault BEFORE INSERT ON private.tc2_mandatory_response FOR EACH ROW EXECUTE FUNCTION private.tc2_cursorless_stage_fault();`);
   try{fail(await life("resume",2),/cursorless stage fault/);
    assert.deepEqual(pos(),["paused",null,null,1,0,true]);assert.equal(pending(),"0");
    assert.equal(ok(await review(gm)).review.id,rv.id);
    assert.equal(db(`SELECT count(*) FROM private.tc2_deferred_death_entry WHERE encounter_id='${E}'`),"0");
   }finally{db("DROP TRIGGER tc2_cursorless_stage_fault ON private.tc2_mandatory_response; DROP FUNCTION private.tc2_cursorless_stage_fault()")}
   ok(await life("resume",2));assert.deepEqual(pos(),["active",B,null,1,0,false]);assert.equal(pending(),"1");
   const ev=ok(await ally.who.rpc("tc2_signed_pending_saves_v1",{p_actor:B})).pending[0];
   assert.equal(ev.kind,"death");assert.equal(ok(await ally.who.rpc("tc2_signed_save_event_v1",{p_event:ev.eventId})).outcome,"dying");
   assert.deepEqual(pos(),["active",C,null,1,1,false]);assert.equal(clock().epoch,3);
  }else{
   ok(await life("resume",2));assert.deepEqual(pos(),["active",A,null,2,0,false]);assert.equal(pending(),"0");
   assert.equal(db(`SELECT action_available AND bonus_action_available AND reaction_available FROM public.encounter_participants WHERE id='${A}'`),"t");
  }
  assert.equal(ok(await review(gm)).review,null);
  ok(await life("finish",clock().epoch));
  console.log("PASS TC2 cursorless all-down",i===2?"resurrection then dying successor, rollback":"synthetic defeat recovery, self wrap, fresh turn");continue;
 }
 assert.deepEqual(pos(),["paused",null,B,1,0,false]);
 assert.equal(db(`SELECT tc2_next_index FROM public.encounters WHERE id='${E}'`),"0");
 fail(await life("resume",1),/stale lifecycle/);
 fail(await remove(gm,D,2),/deferred successor review required/);
 ok(await remove(gm,B,2));assert.equal(clock().epoch,3);assert.equal(pending(),"0");
 assert.deepEqual(pos(),["paused",null,C,1,0,false]);
 assert.equal(db(`SELECT tc2_next_index FROM public.encounters WHERE id='${E}'`),"0");
 ok(await life("resume",3));assert.deepEqual(pos(),["active",C,null,1,0,false]);
 assert.equal(clock().held_remaining_ms,90000);assert.equal(clock().deadline,null);assert.equal(pending(),"1");
 const ev=ok(await outsider.who.rpc("tc2_signed_pending_saves_v1",{p_actor:C})).pending[0];
 assert.equal(ev.kind,"death");assert.equal(ev.armedAt,null);
 assert.equal(ok(await outsider.who.rpc("tc2_signed_save_event_v1",{p_event:ev.eventId})).outcome,"stable");
 assert.deepEqual(pos(),["active",D,null,1,1,false]);assert.equal(clock().epoch,4);
 assert.equal(db(`SELECT count(*) FROM private.tc2_recovery_events WHERE participant='${B}'`),"0");
 ok(await finish(ally,D,4));assert.deepEqual(pos(),["active",D,null,2,0,false]);
 assert.equal(clock().epoch,5);assert.equal(db(`SELECT count(*) FROM private.tc2_removal_audit WHERE encounter_id='${E}' AND gm='${gm.uid}'`),"2");
 ok(await life("finish",5));
 console.log("PASS TC2 shared active/deferred removal death handoff, tied initiative, no ghost response, stable exclusion, round wrap");
}


// Genuine signed all-down adjudication: source-backed recovery, explicit
// resurrection of a recorded dead actor, or reasoned terminal cancellation.
// Each case opens an actual typed death response before synthetic all-down.
for(const [i,mode,duration] of [[0,"heal-current",90],[1,"heal-other",null],[2,"resurrect",90],[3,"finish",90]]){
 const E=id(887000+i*100),A=id(887001+i*100),B=id(887002+i*100),C=id(887003+i*100);
 const ps=[A,B,C],us=[actor,ally,outsider],chars=ps.map((_,n)=>id(887011+i*100+n));
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 ${ps.map((p,n)=>`INSERT INTO public.characters(id,name,kind) VALUES('${chars[n]}','Review character ${n}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${p}','${E}','${chars[n]}','Review ${n}',20,20,false,'${us[n].uid}',${20-n*5},${n},0,'players');`).join("\n")}`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?duration:null});
 const list=(who,p)=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:p});
 const save=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 const review=who=>who.who.rpc("tc2_dm_all_down_state_v1",{p_e:E});
 const state=()=>JSON.parse(db(`SELECT jsonb_build_array(status,active_participant_id,round,turn_index) FROM public.encounters WHERE id='${E}'`));
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const deadline=event=>JSON.parse(db(`SELECT to_jsonb(d) FROM private.tc2_save_deadline d WHERE event='${event}'`));
 const rec=p=>JSON.parse(db(`SELECT to_jsonb(r) FROM private.tc2_recovery r WHERE participant='${p}'`));
 const cancelled=()=>db(`SELECT count(*) FROM private.tc2_dm_response_cancellation c JOIN private.tc2_dm_review_command cmd ON cmd.request_id=c.command_request WHERE cmd.encounter_id='${E}'`);
 const audited=()=>db(`SELECT count(*) FROM private.tc2_dm_review_command WHERE encounter_id='${E}'`);
 const rolled=()=>db(`SELECT count(*) FROM private.tc2_recovery_events WHERE participant IN ('${ps.join("','")}')`);
 const priv=()=>db(`SELECT NOT has_table_privilege('authenticated','private.tc2_dm_review_command','SELECT')
 AND NOT has_table_privilege('authenticated','private.tc2_dm_response_cancellation','INSERT')
 AND NOT has_function_privilege('authenticated','private.tc2_cancel_review_response(uuid,uuid,text)','EXECUTE')
 AND NOT has_function_privilege('service_role','public.tc2_dm_adjudicate_all_down_v1(uuid,uuid,bigint,uuid,text,uuid,integer,text)','EXECUTE')`);
 ok(await life("start"));assert.equal(priv(),"t");
 db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id IN ('${B}','${C}');
 INSERT INTO private.tc2_recovery(participant,baseline,successes,failures,outcome)
 VALUES('${A}','death-saves',0,0,NULL),('${B}','death-saves',1,1,NULL),('${C}','death-saves',0,0,${mode==="resurrect"?"'dead'":"'stable'"});
 INSERT INTO private.tc2_death_scope VALUES('${E}','${A}',10),('${E}','${B}',8),('${E}','${C}',10);
 INSERT INTO private.tc2_misses_research(participant_id,misses) VALUES('${B}',1);`);
 ok(await finish(actor,A,1));const b=ok(await list(ally,B)).pending[0].eventId;
 let other=null,dueCandidate=null;
 if(mode==="finish"){
  // A second typed mandatory response can coexist with the pending death
  // fixture; terminal adjudication must account for both, not only death.
  const source=randomUUID();
  db(`INSERT INTO private.tc2_ability_source(source_request,encounter_id,epoch) VALUES('${source}','${E}',2);
   INSERT INTO private.tc2_ability_source_target VALUES('${source}','${A}','wis',10,0,false,false,12,12);`);
  other=JSON.parse(db(`SELECT private.tc2_issue_ability_responses('${source}')`))[0].eventId;
  const c=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_unarmed_save_candidates(32) c WHERE event_id='${b}'`));
  assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
  db(`UPDATE private.tc2_save_deadline SET due_at=clock_timestamp()-interval '1 millisecond' WHERE event='${b}'`);
  dueCandidate=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_due_save_candidates(32) c WHERE event_id='${b}'`));
 }
 db(`UPDATE public.encounter_participants SET current_hp=0,is_defeated=true WHERE id='${A}'`);
 if(dueCandidate){
  const dispatch=c=>JSON.parse(db(`SELECT private.tc2_dispatch_due_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.due_at}')`));
  assert.equal(dispatch(dueCandidate).status,"held");
 }else assert.equal(ok(await save(ally,b)).status,"held");
 assert.deepEqual(state(),["paused",B,1,1]);assert.equal(clock().epoch,2);assert.equal(rolled(),"0");
 fail(await review(ally),/GM required/);
 const rv=ok(await review(gm)).review;assert.equal(rv.epoch,2);assert.equal(rv.pending.length,other?2:1);
 assert.deepEqual(rv.targets.map(x=>x.participantId),ps);
 assert.ok(!JSON.stringify(rv).includes("die1"));
 const call=(who,op,target,amount,req=randomUUID(),why="DM review test",epoch=2,reviewId=rv.id)=>
  who.who.rpc("tc2_dm_adjudicate_all_down_v1",{p_e:E,p_review:reviewId,p_epoch:epoch,p_request:req,p_op:op,p_target:target,p_amount:amount,p_reason:why});
 const old=deadline(b),oldClock=clock(),oldRec=rec(B);
 fail(await call(ally,"heal",B,5),/GM required/);
 fail(await call(gm,"heal",B,0),/invalid GM adjudication/);
 fail(await call(gm,"heal",B,5,randomUUID(),"  "),/invalid GM adjudication/);
 fail(await call(gm,"heal",B,5,randomUUID(),"stale review",1),/review unavailable/);
 fail(await call(gm,"heal",B,5,randomUUID(),"wrong review",2,randomUUID()),/review unavailable/);
 fail(await call(gm,"heal",id(999999),5),/recovery target or amount unavailable/);
 fail(await call(gm,"heal",B,21),/recovery target or amount unavailable/);
 assert.equal(audited(),"0");assert.equal(cancelled(),"0");assert.deepEqual(deadline(b),old);
 if(mode==="finish"){
  // Fault after cancellation but before original finish commits: preserve
  // both pending responses, review, cursor, reservations, and audit.
  const req=randomUUID(),oldOther=deadline(other);
  db(`CREATE FUNCTION private.tc2_review_finish_fault() RETURNS trigger LANGUAGE plpgsql AS $f$
   BEGIN RAISE EXCEPTION 'TC2 adjudication finish rollback'; END $f$;
   CREATE TRIGGER tc2_review_finish_fault BEFORE UPDATE ON public.encounters FOR EACH ROW
   WHEN (NEW.id='${E}' AND NEW.status='resolved') EXECUTE FUNCTION private.tc2_review_finish_fault();`);
  try{
   fail(await call(gm,"finish",null,null,req),/adjudication finish rollback/);
   assert.deepEqual(deadline(b),old);assert.deepEqual(deadline(other),oldOther);assert.deepEqual(clock(),oldClock);
   assert.deepEqual(state(),["paused",B,1,1]);assert.equal(audited(),"0");assert.equal(cancelled(),"0");
   assert.equal(ok(await review(gm)).review.pending.length,2);
   assert.equal(db(`SELECT private.tc2_reserved('${chars[0]}',NULL)`),"t");
  }finally{db("DROP TRIGGER tc2_review_finish_fault ON public.encounters; DROP FUNCTION private.tc2_review_finish_fault()")}
  const result=ok(await call(gm,"finish",null,null,req));assert.equal(result.status,"resolved");assert.equal(result.cancelledResponses,2);
  assert.equal(db(`SELECT status FROM public.encounters WHERE id='${E}'`),"resolved");assert.equal(clock().epoch,3);
  assert.deepEqual(ok(await call(gm,"finish",null,null,req)),result);assert.equal(audited(),"1");assert.equal(cancelled(),"2");
  fail(await call(gm,"finish",null,null,req,"different reason"),/replay conflict/);
  for(const [who,event] of [[ally,b],[actor,other]]){
   const v=ok(await save(who,event));assert.equal(v.status,"cancelled");assert.equal(v.reason,"encounter-ended");assert.ok(!("face" in v));
   assert.equal(deadline(event).resolution_mode,"cancelled");assert.equal(deadline(event).resolved_by,gm.uid);
  }
  assert.equal(JSON.parse(db(`SELECT private.tc2_dispatch_due_save('${dueCandidate.event_id}','${dueCandidate.encounter_id}',${dueCandidate.turn_epoch},'${dueCandidate.due_at}')`)).status,"stale");
  assert.equal(ok(await review(gm)).review,null);assert.equal(rolled(),"0");assert.deepEqual(rec(B),oldRec);
  assert.equal(db(`SELECT private.tc2_reserved('${chars[0]}',NULL)`),"f");
  console.log("PASS TC2 GM all-down explicit finish, two typed cancellations, audit rollback, replay, stale worker, reservation release");continue;
 }
 const target=mode==="heal-current"?B:mode==="heal-other"?A:C,op=mode==="resurrect"?"resurrect":"heal",req=randomUUID();
 if(mode==="resurrect"){
  fail(await call(gm,"heal",C,5),/resurrection required/);
  fail(await call(gm,"resurrect",B,5),/resurrection requires dead target/);
  // Source prevention is still honored even for explicitly authorized
  // resurrection. A failed attempt leaves no receipt or resurrection.
  db(`INSERT INTO public.encounter_timed_effects(encounter_id,participant_id,source_participant_id,effect_key,remaining_target_turn_starts,expiry_trigger)
   VALUES('${E}','${C}','${A}','chill_touch_no_healing',1,'source_turn_end')`);
  fail(await call(gm,op,target,5,req),/GM recovery not confirmed/);
  assert.equal(rec(C).outcome,"dead");assert.equal(audited(),"0");
  db(`DELETE FROM public.encounter_timed_effects WHERE participant_id='${C}'`);
 }
 const pair=await Promise.all([call(gm,op,target,5,req),call(gm,op,target,5,req)]);
 const result=ok(pair[0]);assert.deepEqual(ok(pair[1]),result);
 assert.equal(result.hp,5);assert.equal(result.status,"paused");assert.equal(audited(),"1");
 assert.equal(db(`SELECT current_hp=5 AND NOT is_defeated FROM public.encounter_participants WHERE id='${target}'`),"t");
 assert.equal(rec(target).outcome,null);assert.equal(rec(target).successes,0);assert.equal(rec(target).failures,0);
 assert.deepEqual(state(),["paused",B,1,1]);assert.deepEqual(clock(),oldClock);assert.equal(rolled(),"0");
 fail(await call(gm,op,target,6,req),/replay conflict/);
 if(mode==="heal-current"){
  assert.equal(cancelled(),"1");assert.equal(result.cancelledResponses,1);
  const v=ok(await save(ally,b));assert.equal(v.status,"cancelled");assert.equal(v.reason,"gm-recovery");assert.ok(!("face" in v));
  assert.equal(deadline(b).resolution_mode,"cancelled");
  assert.equal(db(`SELECT action_available AND bonus_action_available AND reaction_available FROM public.encounter_participants WHERE id='${B}'`),"t");
  fail(await life("finish",2),/explicit adjudication/); // cannot bypass review after recovery
  assert.equal(ok(await review(gm)).review.pending.length,0);
 }else{
  assert.equal(cancelled(),"0");assert.equal(result.cancelledResponses,0);assert.deepEqual(deadline(b),old);
  assert.deepEqual(rec(B),oldRec);assert.equal(ok(await review(gm)).review.pending.length,1);
 }
 ok(await life("resume",2));assert.equal(ok(await review(gm)).review,null);assert.equal(clock().epoch,2);
 assert.deepEqual(ok(await call(gm,op,target,5,req)),result);
 if(mode==="heal-current"){
  assert.deepEqual(state(),["active",B,1,1]);assert.ok(clock().deadline);
  assert.equal(rolled(),"0");
 }else{
  assert.equal(clock().deadline,null);assert.equal(ok(await save(ally,b)).outcome,"dying");
  assert.equal(rolled(),"1");assert.equal(clock().epoch,3);
  assert.equal(state()[1],target);
 }
 assert.equal(db(`SELECT misses FROM private.tc2_misses_research WHERE participant_id='${B}'`),"1");
 ok(await life("finish",clock().epoch));
 console.log("PASS TC2 GM all-down",mode,"source healing, reasoned authorization, idempotency, preserved or cancelled save, explicit resume");
}


// Trusted synthetic confirmed presence evidence, genuine signed GM approval.
// This tests the combat contract, not production socket/presence discovery.
for(const [i,duration] of [[0,90],[1,null]]){
 const E=id(888000+i*100),A=id(888001+i*100),B=id(888002+i*100);
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 ${[A,B].map((p,n)=>`INSERT INTO public.characters(id,name,kind) VALUES('${id(888011+i*100+n)}','Disconnect character ${n}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${p}','${E}','${id(888011+i*100+n)}','Disconnect ${n}',20,20,false,'${[actor,ally][n].uid}',${20-n},${n},0,'players');`).join("\n")}`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?duration:null});
 const review=who=>who.who.rpc("tc2_dm_disconnect_state_v1",{p_e:E});
 const signal=(n,rev,offline,c=actor.uid)=>db(`SELECT private.tc2_observe_disconnect('${E}','${A}',${n},'${c}',${rev},${offline})`);
 const skip=async(who,n,req)=>who.who.rpc("tc2_finish_turn_research_v1",{p_actor:A,p_epoch:n,p_reason:"disconnect",p_request:req??ok(await review(gm)).review?.approvalRequestId??randomUUID()});
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const row=n=>JSON.parse(db(`SELECT to_jsonb(d) FROM private.tc2_disconnect_review d WHERE encounter_id='${E}' AND epoch=${n}`));
 const elapsed=n=>db(`UPDATE private.tc2_disconnect_review SET due_at=clock_timestamp()-interval '1 millisecond' WHERE encounter_id='${E}' AND epoch=${n}`);
 const misses=()=>db(`SELECT coalesce((SELECT misses FROM private.tc2_misses_research WHERE participant_id='${A}'),0)`);
 assert.equal(db("SELECT NOT has_function_privilege('authenticated','private.tc2_observe_disconnect(uuid,uuid,bigint,uuid,bigint,boolean)','EXECUTE') AND NOT has_function_privilege('service_role','private.tc2_observe_disconnect(uuid,uuid,bigint,uuid,bigint,boolean)','EXECUTE')"),"t");
 ok(await life("start"));
 fail(await skip(gm,1),/disconnect GM approval unavailable/);
 assert.throws(()=>signal(1,1,true,ally.uid),/evidence stale/);
 assert.equal(signal(1,1,true),"t");const first=row(1),held=clock();
 assert.equal(clock().deadline,null);assert.equal(duration===null?held.held_remaining_ms===null:held.held_remaining_ms>0,true);
 const obsolete=ok(await review(gm)).review.approvalRequestId;assert.ok(obsolete);
 assert.equal(signal(1,1,true),"f");assert.equal(signal(1,2,true),"t");assert.equal(row(1).due_at,first.due_at);
 assert.equal(ok(await review(gm)).review.approvalRequestId,obsolete);
 assert.throws(()=>signal(1,1,false),/evidence stale/);
 assert.throws(()=>signal(1,2,false),/evidence conflict/);
 fail(await review(actor),/GM required/);
 assert.equal(ok(await review(gm)).review.graceElapsed,false);
 fail(await skip(actor,1),/controller or GM required/);
 fail(await skip(gm,1),/grace not elapsed/);
 fail(await finish(actor,A,1),/disconnect GM decision pending/);
 fail(await finish(gm,A,1,"timeout"),/disconnect GM decision pending/);
 // Reconnect cancels even after grace, until GM approval wins the lock.
 elapsed(1);assert.equal(signal(1,3,false),"t");
 assert.equal(ok(await review(gm)).review,null);assert.equal(clock().epoch,1);
 assert.equal(clock().held_remaining_ms,null);assert.equal(misses(),"0");
 assert.equal(duration===null?clock().deadline===null:!!clock().deadline,true);
 fail(await skip(gm,1),/disconnect GM approval unavailable/);
 assert.equal(signal(1,4,true),"t");assert.notEqual(row(1).due_at,first.due_at);
 assert.equal(ok(await review(gm)).review.graceElapsed,false);
 // A required save rolls independently even while the ordinary turn is held.
 const source=randomUUID();
 db(`INSERT INTO private.tc2_ability_source(source_request,encounter_id,epoch) VALUES('${source}','${E}',1);
 INSERT INTO private.tc2_ability_source_target VALUES('${source}','${A}','wis',10,0,false,false,20,20);
 SELECT private.tc2_issue_ability_responses('${source}');`);
 const ev=ok(await actor.who.rpc("tc2_signed_pending_saves_v1",{p_actor:A})).pending[0];
 const c=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_unarmed_save_candidates(32) c WHERE event_id='${ev.eventId}'`));
 assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
 elapsed(1);fail(await skip(gm,1),/mandatory save pending/);
 db(`UPDATE private.tc2_save_deadline SET due_at=clock_timestamp()-interval '1 millisecond' WHERE event='${ev.eventId}'`);
 const due=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_due_save_candidates(32) c WHERE event_id='${ev.eventId}'`));
 assert.equal(JSON.parse(db(`SELECT private.tc2_dispatch_due_save('${due.event_id}','${due.encounter_id}',${due.turn_epoch},'${due.due_at}')`)).status,"resolved");
 assert.equal(misses(),"0");assert.equal(clock().deadline,null);assert.equal(ok(await review(gm)).review.graceElapsed,true);
 const req=ok(await review(gm)).review.approvalRequestId;assert.notEqual(req,obsolete);
 fail(await skip(gm,1,obsolete),/stale disconnect approval/);
 fail(await skip(gm,1,randomUUID()),/stale disconnect approval/);
 assert.equal(clock().epoch,1);assert.equal(misses(),"0");assert.equal(row(1).state,"open");
 const out=ok(await skip(gm,1,req));assert.equal(out.missed,true);assert.equal(out.misses,1);
 assert.deepEqual(ok(await skip(gm,1,req)),out);assert.equal(row(1).approved_by,gm.uid);
 assert.equal(clock().epoch,2);assert.equal(clock().held_remaining_ms,null);assert.equal(misses(),"1");
 assert.throws(()=>signal(1,5,false),/evidence stale/);
 ok(await finish(ally,B,2));assert.equal(clock().epoch,3);
 assert.equal(signal(3,1,true),"t");elapsed(3);
 fail(await skip(gm,3,obsolete),/stale disconnect approval/);
 const second=ok(await skip(gm,3));assert.equal(second.misses,2);assert.equal(second.missed,true);
 assert.equal(db(`SELECT takeover_pending FROM private.tc2_misses_research WHERE participant_id='${A}'`),"t");
 assert.equal(clock().epoch,4);ok(await finish(ally,B,4));assert.equal(clock().epoch,5);assert.equal(clock().deadline,null);
 fail(await finish(actor,A,5),/GM decision pending/);
 ok(await life("finish",5));
 console.log("PASS TC2 stale GM approval rejected after reconnect and renewed grace",duration===null?"untimed":"timed");
 console.log("PASS TC2 confirmed disconnect",duration===null?"untimed":"timed","trusted evidence, reconnect, independent save worker, GM approval, replay and two misses");
}


// Temporary assignment/reconnect contract. AI is a reserved intent with
// GM fallback, not a live agent. All browser-facing calls use real JWTs.
for(const [i,mode] of [[0,"delegate"],[1,"gm"],[2,"ai"]]){
 const E=id(889000+i*100),A=id(889001+i*100),B=id(889002+i*100),X=id(889011+i*100),Y=id(889012+i*100);
 const replacement=mode==="delegate"?outsider:gm;
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO private.tc2_eligible_research VALUES('${E}','${actor.uid}'),('${E}','${outsider.uid}');
 ${[A,B].map((p,n)=>`INSERT INTO public.characters(id,name,kind) VALUES('${[X,Y][n]}','Temporary controller character ${n}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${p}','${E}','${[X,Y][n]}','Temporary ${n}',20,20,false,'${[actor,ally][n].uid}',${20-n},${n},0,'players');`).join("\n")}`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const current=()=>db(`SELECT controller_user_id FROM public.encounter_participants WHERE id='${A}'`);
 const character=()=>db(`SELECT to_jsonb(c) FROM public.characters c WHERE id='${X}'`);
 const assign=(who,n,req,op=mode,delegate=op==="delegate"?outsider.uid:null,reason="Two consecutive misses")=>who.who.rpc("tc2_assign_temporary_control_v1",{p_e:E,p_actor:A,p_epoch:n,p_request:req,p_mode:op,p_delegate:delegate,p_reason:reason});
 const reclaim=(epoch,assignment,req,c=actor.uid)=>db(`SELECT private.tc2_reclaim_temporary_control('${E}','${A}',${epoch},'${assignment}','${c}','${req}')`);
 const count=()=>db(`SELECT count(*) FROM private.tc2_control_assignment WHERE encounter_id='${E}'`);
 const list=who=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:A});
 const save=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 const issue=n=>{
  const source=randomUUID();
  db(`INSERT INTO private.tc2_ability_source(source_request,encounter_id,epoch) VALUES('${source}','${E}',${n});
  INSERT INTO private.tc2_ability_source_target VALUES('${source}','${A}','wis',10,0,false,false,20,20);
  SELECT private.tc2_issue_ability_responses('${source}');`);
  const event=db(`SELECT event FROM private.tc2_mandatory_response WHERE source_request='${source}'`);
  const c=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_unarmed_save_candidates(32) c WHERE event_id='${event}'`));
  assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
  return event;
 };
 const deadline=event=>db(`SELECT to_jsonb(d) FROM private.tc2_save_deadline d WHERE event='${event}'`);
 assert.equal(db("SELECT NOT has_function_privilege('authenticated','private.tc2_reclaim_temporary_control(uuid,uuid,bigint,uuid,uuid,uuid)','EXECUTE') AND NOT has_function_privilege('service_role','private.tc2_reclaim_temporary_control(uuid,uuid,bigint,uuid,uuid,uuid)','EXECUTE')"),"t");
 ok(await life("start"));
 const req=randomUUID(),rr=randomUUID();
 fail(await assign(gm,1,req),/invalid or stale/);
 fail(await assign(actor,1,req),/GM required/);
 for(const n of [1,3]){
  db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 millisecond' WHERE encounter_id='${E}'`);
  const out=ok(await finish(gm,A,n,"timeout"));assert.equal(out.misses,(n+1)/2);
  if(n===1)ok(await finish(ally,B,2));
 }
 assert.equal(clock().epoch,4);assert.equal(current(),actor.uid);
 const event=issue(4),before=deadline(event),oldClock=clock(),oldCharacter=character();
 fail(await gm.who.rpc("tc2_intervene_research_v1",{p_actor:A,p_controller:outsider.uid}),/signed temporary assignment required/);
 fail(await assign(gm,3,req),/invalid or stale/);
 fail(await assign(gm,4,req,"delegate",ally.uid),/invalid or stale/);
 if(i===0){
  db(`CREATE FUNCTION private.tc2_assignment_fault() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
   IF NEW.id='${A}' THEN RAISE EXCEPTION 'temporary assignment fault'; END IF; RETURN NEW; END $$;
   CREATE TRIGGER tc2_assignment_fault BEFORE UPDATE OF controller_user_id ON public.encounter_participants FOR EACH ROW EXECUTE FUNCTION private.tc2_assignment_fault();`);
  try{fail(await assign(gm,4,req),/temporary assignment fault/);assert.equal(count(),"0");assert.equal(current(),actor.uid);assert.equal(deadline(event),before)}
  finally{db("DROP TRIGGER tc2_assignment_fault ON public.encounter_participants; DROP FUNCTION private.tc2_assignment_fault()")}
 }
 const pair=await Promise.all([assign(gm,4,req),assign(gm,4,req)]),out=ok(pair[0]);assert.deepEqual(ok(pair[1]),out);
 assert.equal(out.originalControllerId,actor.uid);assert.equal(out.controllerId,replacement.uid);assert.equal(out.mode,mode);
 assert.equal(out.aiExecution,mode==="ai"?"gm-fallback":null);assert.equal(current(),replacement.uid);assert.equal(count(),"1");
 assert.equal(character(),oldCharacter);assert.deepEqual(clock(),oldClock);assert.equal(deadline(event),before);
 fail(await assign(gm,4,req,mode,mode==="delegate"?outsider.uid:null,"Changed reason"),/replay conflict/);
 fail(await list(actor),/controller required/);fail(await save(actor,event),/controller required/);
 assert.equal(ok(await list(replacement)).pending[0].eventId,event);
 assert.equal(ok(await save(replacement,event)).success,true);fail(await save(actor,event),/controller required/);
 ok(await finish(ally,B,4));assert.equal(clock().epoch,5);
 const ev2=issue(5),before2=deadline(ev2),held=clock();
 assert.throws(()=>reclaim(4,req,rr),/proof stale/);
 assert.throws(()=>reclaim(5,req,rr,ally.uid),/assignment unavailable/);
 db(`DELETE FROM private.tc2_eligible_research WHERE encounter_id='${E}' AND user_id='${actor.uid}'`);
 assert.throws(()=>reclaim(5,req,rr),/authority unavailable/);
 db(`INSERT INTO private.tc2_eligible_research VALUES('${E}','${actor.uid}')`);
 assert.equal(reclaim(5,req,rr),"t");assert.equal(reclaim(5,req,rr),"t");
 assert.equal(current(),actor.uid);assert.equal(deadline(ev2),before2);assert.deepEqual(clock(),held);
 assert.throws(()=>reclaim(5,req,randomUUID()),/replay conflict/);
 fail(await assign(gm,4,req),/replay conflict/);
 if(mode==="delegate"){
  fail(await list(replacement),/controller required/);fail(await save(replacement,ev2),/controller required/);
  fail(await finish(replacement,A,5),/controller or GM required/);
 }
 assert.equal(ok(await list(actor)).pending[0].eventId,ev2);assert.equal(ok(await save(actor,ev2)).success,true);
 assert.equal(clock().epoch,5);assert.equal(db(`SELECT misses=0 AND NOT takeover_pending FROM private.tc2_misses_research WHERE participant_id='${A}'`),"t");
 assert.equal(db(`SELECT returned_epoch=5 AND return_request='${rr}' FROM private.tc2_control_assignment WHERE id='${req}'`),"t");
 ok(await finish(actor,A,5));ok(await life("finish",6));
 console.log("PASS TC2 temporary control",mode,"two actual timeouts, exact assignment replay, pending save ownership, trusted cross-epoch reclaim, no permanent character change");
}

for(const [i,paused] of [[0,false],[1,true]]){
 const mode="delegate";
 const E=id(890000+i*100),A=id(890001+i*100),B=id(890002+i*100),X=id(890011+i*100),Y=id(890012+i*100);
 const replacement=mode==="delegate"?outsider:gm;
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO private.tc2_eligible_research VALUES('${E}','${actor.uid}'),('${E}','${outsider.uid}');
 ${[A,B].map((p,n)=>`INSERT INTO public.characters(id,name,kind) VALUES('${[X,Y][n]}','Temporary controller character ${n}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${p}','${E}','${[X,Y][n]}','Temporary ${n}',20,20,false,'${[actor,ally][n].uid}',${20-n},${n},0,'players');`).join("\n")}`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const current=()=>db(`SELECT controller_user_id FROM public.encounter_participants WHERE id='${A}'`);
 const character=()=>db(`SELECT to_jsonb(c) FROM public.characters c WHERE id='${X}'`);
 const assign=(who,n,req,op=mode,delegate=op==="delegate"?outsider.uid:null,reason="Two consecutive misses")=>who.who.rpc("tc2_assign_temporary_control_v1",{p_e:E,p_actor:A,p_epoch:n,p_request:req,p_mode:op,p_delegate:delegate,p_reason:reason});
 const reclaim=(epoch,assignment,req,c=actor.uid)=>db(`SELECT private.tc2_reclaim_temporary_control('${E}','${A}',${epoch},'${assignment}','${c}','${req}')`);
 const count=()=>db(`SELECT count(*) FROM private.tc2_control_assignment WHERE encounter_id='${E}'`);
 const list=who=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:A});
 const save=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 const issue=n=>{
  const source=randomUUID();
  db(`INSERT INTO private.tc2_ability_source(source_request,encounter_id,epoch) VALUES('${source}','${E}',${n});
  INSERT INTO private.tc2_ability_source_target VALUES('${source}','${A}','wis',10,0,false,false,20,20);
  SELECT private.tc2_issue_ability_responses('${source}');`);
  const event=db(`SELECT event FROM private.tc2_mandatory_response WHERE source_request='${source}'`);
  const c=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_unarmed_save_candidates(32) c WHERE event_id='${event}'`));
  assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
  return event;
 };
 const deadline=event=>db(`SELECT to_jsonb(d) FROM private.tc2_save_deadline d WHERE event='${event}'`);
 assert.equal(db("SELECT NOT has_function_privilege('authenticated','private.tc2_reclaim_temporary_control(uuid,uuid,bigint,uuid,uuid,uuid)','EXECUTE') AND NOT has_function_privilege('service_role','private.tc2_reclaim_temporary_control(uuid,uuid,bigint,uuid,uuid,uuid)','EXECUTE')"),"t");
 ok(await life("start"));
 const req=randomUUID(),rr=randomUUID();
 fail(await assign(gm,1,req),/invalid or stale/);
 fail(await assign(actor,1,req),/GM required/);
 for(const n of [1,3]){
  db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 millisecond' WHERE encounter_id='${E}'`);
  const out=ok(await finish(gm,A,n,"timeout"));assert.equal(out.misses,(n+1)/2);
  if(n===1)ok(await finish(ally,B,2));
 }
 assert.equal(clock().epoch,4);assert.equal(current(),actor.uid);

 const perms=()=>db(`SELECT coalesce(jsonb_agg(to_jsonb(cp) ORDER BY user_id),'[]') FROM public.character_permissions cp WHERE character_id='${X}'`);
 db(`INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_control,can_inventory)
 VALUES('${X}','${actor.uid}',true,false,false),('${X}','${ally.uid}',false,false,true)`);
 const initial=perms();assert.equal(JSON.parse(initial).length,2);
 ok(await finish(ally,B,4));
 assert.equal(clock().epoch,5);assert.equal(clock().deadline,null);
 if(paused)ok(await life("pause",5));
 const bypass=()=>gm.who.rpc("p13_reassign_active_controller_research_v1",{p_actor:A,p_new_controller:ally.uid});
 fail(await bypass(),/signed temporary assignment required/);
 const competing=await Promise.all([assign(gm,5,req),assign(gm,5,rr)]);
 assert.equal(competing.filter(v=>!v.error).length,1);
 const winner=ok(competing.find(v=>!v.error)).assignmentId;
 assert.equal(current(),outsider.uid);assert.equal(count(),"1");assert.equal(perms(),initial);
 fail(await bypass(),/signed temporary assignment required/);
 if(paused){
  assert.equal(clock().deadline,null);assert.equal(clock().held_remaining_ms,90000);
  ok(await life("resume",5));
 }
 assert.ok(clock().deadline);
 fail(await finish(actor,A,5),/controller or GM required/);
 ok(await finish(outsider,A,5));
 if(paused){
  ok(await life("pause",6));
  ok(await gm.who.rpc("tc2_signed_remove_v1",{p_e:E,p_p:A,p_epoch:6}));
 }else ok(await life("finish",6));
 assert.equal(current(),actor.uid);assert.equal(perms(),initial);
 assert.equal(db(`SELECT closed_for FROM private.tc2_control_assignment WHERE id='${winner}' AND returned_at IS NULL AND closed_at IS NOT NULL`),paused?"removed":"resolved");
 assert.throws(()=>reclaim(6,winner,randomUUID()),/authority unavailable/);
 if(paused)ok(await life("finish",clock().epoch));
 console.log("PASS TC2 competing control",paused?"paused removal":"active resolution","legacy writer denied, one winner, permission parity, terminal closure");
}

for(const [i,paused] of [[0,false]]){
 const mode="delegate";
 const E=id(891000+i*100),A=id(891001+i*100),B=id(891002+i*100),X=id(891011+i*100),Y=id(891012+i*100);
 const replacement=mode==="delegate"?outsider:gm;
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO private.tc2_eligible_research VALUES('${E}','${actor.uid}'),('${E}','${outsider.uid}');
 ${[A,B].map((p,n)=>`INSERT INTO public.characters(id,name,kind) VALUES('${[X,Y][n]}','Temporary controller character ${n}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${p}','${E}','${[X,Y][n]}','Temporary ${n}',20,20,false,'${[actor,ally][n].uid}',${20-n},${n},0,'players');`).join("\n")}`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?90:null});
 const clock=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
 const current=()=>db(`SELECT controller_user_id FROM public.encounter_participants WHERE id='${A}'`);
 const character=()=>db(`SELECT to_jsonb(c) FROM public.characters c WHERE id='${X}'`);
 const assign=(who,n,req,op=mode,delegate=op==="delegate"?outsider.uid:null,reason="Two consecutive misses")=>who.who.rpc("tc2_assign_temporary_control_v1",{p_e:E,p_actor:A,p_epoch:n,p_request:req,p_mode:op,p_delegate:delegate,p_reason:reason});
 const reclaim=(epoch,assignment,req,c=actor.uid)=>db(`SELECT private.tc2_reclaim_temporary_control('${E}','${A}',${epoch},'${assignment}','${c}','${req}')`);
 const count=()=>db(`SELECT count(*) FROM private.tc2_control_assignment WHERE encounter_id='${E}'`);
 const list=who=>who.who.rpc("tc2_signed_pending_saves_v1",{p_actor:A});
 const save=(who,event)=>who.who.rpc("tc2_signed_save_event_v1",{p_event:event});
 const issue=n=>{
  const source=randomUUID();
  db(`INSERT INTO private.tc2_ability_source(source_request,encounter_id,epoch) VALUES('${source}','${E}',${n});
  INSERT INTO private.tc2_ability_source_target VALUES('${source}','${A}','wis',10,0,false,false,20,20);
  SELECT private.tc2_issue_ability_responses('${source}');`);
  const event=db(`SELECT event FROM private.tc2_mandatory_response WHERE source_request='${source}'`);
  const c=JSON.parse(db(`SELECT to_jsonb(c) FROM private.tc2_unarmed_save_candidates(32) c WHERE event_id='${event}'`));
  assert.equal(JSON.parse(db(`SELECT private.tc2_arm_save('${c.event_id}','${c.encounter_id}',${c.turn_epoch},'${c.issued_at}')`)).status,"armed");
  return event;
 };
 const deadline=event=>db(`SELECT to_jsonb(d) FROM private.tc2_save_deadline d WHERE event='${event}'`);
 assert.equal(db("SELECT NOT has_function_privilege('authenticated','private.tc2_reclaim_temporary_control(uuid,uuid,bigint,uuid,uuid,uuid)','EXECUTE') AND NOT has_function_privilege('service_role','private.tc2_reclaim_temporary_control(uuid,uuid,bigint,uuid,uuid,uuid)','EXECUTE')"),"t");
 ok(await life("start"));
 const req=randomUUID(),rr=randomUUID();
 fail(await assign(gm,1,req),/invalid or stale/);
 fail(await assign(actor,1,req),/GM required/);
 for(const n of [1,3]){
  db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 millisecond' WHERE encounter_id='${E}'`);
  const out=ok(await finish(gm,A,n,"timeout"));assert.equal(out.misses,(n+1)/2);
  if(n===1)ok(await finish(ally,B,2));
 }
 assert.equal(clock().epoch,4);assert.equal(current(),actor.uid);

 const perms=()=>db(`SELECT coalesce(jsonb_agg(to_jsonb(cp) ORDER BY user_id),'[]') FROM public.character_permissions cp WHERE character_id='${X}'`);
 db(`INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_control,can_inventory)
 VALUES('${X}','${actor.uid}',true,false,false),('${X}','${ally.uid}',false,false,true)`);
 const initial=perms();assert.equal(JSON.parse(initial).length,2);
 ok(await finish(ally,B,4));
 assert.equal(clock().epoch,5);assert.equal(clock().deadline,null);
 if(paused)ok(await life("pause",5));
 const bypass=()=>gm.who.rpc("p13_reassign_active_controller_research_v1",{p_actor:A,p_new_controller:ally.uid});
 fail(await bypass(),/signed temporary assignment required/);
 const competing=await Promise.all([assign(gm,5,req),assign(gm,5,rr)]);
 assert.equal(competing.filter(v=>!v.error).length,1);
 const winner=ok(competing.find(v=>!v.error)).assignmentId;
 assert.equal(current(),outsider.uid);assert.equal(count(),"1");assert.equal(perms(),initial);
 fail(await bypass(),/signed temporary assignment required/);
 if(paused){
  assert.equal(clock().deadline,null);assert.equal(clock().held_remaining_ms,90000);
  ok(await life("resume",5));
 }
 assert.ok(clock().deadline);
 fail(await finish(actor,A,5),/controller or GM required/);


 const snap=(who,gen,seq,ids)=>db(`SELECT private.tc2_observe_sessions('${E}','${A}',5,'${who.uid}',${gen},${seq},ARRAY[${ids.map(v=>"'"+v+"'").join(",")}]::uuid[])`);
 const review=async()=>ok(await gm.who.rpc("tc2_dm_disconnect_state_v1",{p_e:E})).review;
 const one=randomUUID(),two=randomUUID();
 assert.equal(snap(outsider,1,1,[one,two]),"t");
 assert.equal(snap(outsider,1,1,[two,one,one]),"f");
 assert.equal(snap(outsider,1,2,[two]),"t");assert.equal(await review(),null);
 assert.throws(()=>snap(outsider,1,2,[]),/conflicting snapshot/);
 snap(outsider,1,3,[]);const due=(await review()).dueAt;
 snap(outsider,1,4,[]);assert.equal((await review()).dueAt,due);
 assert.throws(()=>snap(outsider,1,1,[one]),/conflicting snapshot/);
 assert.equal(clock().deadline,null);
 assert.equal(reclaim(5,winner,randomUUID()),"t");
 assert.equal(await review(),null);assert.ok(clock().deadline);
 assert.equal(db(`SELECT observation->>'state' FROM private.tc2_prior_presence WHERE actor='${A}' AND control_revision=1`),"open");
 assert.throws(()=>snap(outsider,1,5,[]),/stale presence generation/);
 assert.throws(()=>snap(actor,0,7,[]),/stale presence generation/);
 snap(actor,2,1,[]);assert.ok(await review());snap(actor,2,2,[one]);assert.equal(await review(),null);
 const restart=prev=>db(`SELECT private.tc2_restart_presence('${E}',${prev?"'"+prev+"'":"NULL"})`);
 const sync=(token,n,complete,online,stamp='clock_timestamp()')=>db(`SELECT private.tc2_sync_presence('${E}','${A}',5,'${actor.uid}',2,'${token}',${n},${complete},${online?"ARRAY['"+one+"']::uuid[]":"ARRAY[]::uuid[]"},${stamp})`);
 const w1=restart(null);assert.throws(()=>sync(w1,3,false,false),/incomplete presence/);
 assert.equal(await review(),null);assert.ok(clock().deadline);
 sync(w1,3,true,false);const ticket=(await review()).approvalRequestId;
 db(`UPDATE private.tc2_disconnect_review SET due_at=clock_timestamp()-interval '1 millisecond' WHERE encounter_id='${E}' AND epoch=5`);
 const w2=restart(w1);
 assert.throws(()=>restart(w1),/stale presence worker/);
 assert.throws(()=>sync(w1,99,true,false),/stale presence worker/);
 assert.throws(()=>sync(w2,3,true,false),/fresh snapshot required/);
 const approve=()=>gm.who.rpc("tc2_finish_turn_research_v1",{p_actor:A,p_epoch:5,p_reason:"disconnect",p_request:ticket});
 fail(await approve(),/presence resync required/);assert.equal(clock().epoch,5);
 sync(w2,4,true,true);assert.equal(await review(),null);assert.ok(clock().deadline);
 fail(await approve(),/disconnect GM approval unavailable/);
 const status=async()=>ok(await gm.who.rpc("tc2_dm_disconnect_state_v1",{p_e:E})).status;
 assert.equal(await status(),"connected");
 sync(w2,5,true,false);assert.equal(await status(),"reconnecting");
 const old=(await review()).approvalRequestId;
 const trySkip=()=>gm.who.rpc("tc2_finish_turn_research_v1",{p_actor:A,p_epoch:5,p_reason:"disconnect",p_request:old});
 db(`UPDATE private.tc2_disconnect_review SET due_at=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}' AND epoch=5`);
 assert.equal(await status(),"disconnected");
 db(`UPDATE private.tc2_presence_worker SET valid_until=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
 assert.equal(sync(w2,5,true,false),"f");assert.equal(await status(),"monitoring-unavailable");assert.equal(await review(),null);
 fail(await trySkip(),/presence resync required/);
 sync(w2,6,true,false);assert.equal(await status(),"reconnecting");assert.notEqual((await review()).approvalRequestId,old);
 fail(await trySkip(),/stale disconnect approval/);
 assert.equal(sync(w2,7,false,false),"f");assert.equal(await status(),"monitoring-unavailable");
 assert.throws(()=>sync(w2,7,true,true),/fresh snapshot required/);
 sync(w2,8,true,true);assert.equal(await status(),"connected");assert.equal(clock().epoch,5);assert.ok(clock().deadline);
 assert.throws(()=>sync(w2,7,false,false),/stale partial report/);assert.equal(await status(),"connected");
 const expiry=()=>db(`SELECT valid_until FROM private.tc2_presence_worker WHERE encounter_id='${E}'`);
 const original=expiry();
 assert.throws(()=>sync(w2,9,true,false,"clock_timestamp()-interval '16 seconds'"),/outside freshness window/);
 assert.throws(()=>sync(w2,9,true,false,"clock_timestamp()+interval '1 minute'"),/outside freshness window/);
 assert.throws(()=>sync(w2,9,true,false,"(SELECT last_observed_at FROM private.tc2_presence_snapshot WHERE actor='"+A+"' AND epoch=5 AND control_revision=2)"),/time regression/);
 assert.equal(expiry(),original);assert.equal(await status(),"connected");
 sync(w2,9,false,false);sync(w2,11,false,false);
 assert.throws(()=>sync(w2,10,true,false),/fresh snapshot required/);
 assert.equal(await status(),"monitoring-unavailable");assert.equal(await review(),null);
 sync(w2,12,true,true);assert.equal(await status(),"connected");
 assert.equal(db(`SELECT w.valid_until=s.last_observed_at+interval '15 seconds' FROM private.tc2_presence_worker w JOIN private.tc2_presence_snapshot s ON s.actor=w.synced_actor AND s.epoch=w.synced_epoch AND s.control_revision=w.synced_revision WHERE w.encounter_id='${E}'`),"t");
 console.log("PASS TC2 collection-time freshness, repeated partial reports and ordered recovery");
 console.log("PASS TC2 monitoring expiry, duplicate heartbeat, incomplete coverage, new grace and DM status");
 console.log("PASS TC2 presence restart, incomplete snapshot, obsolete worker and delayed approval denied");
 assert.equal(perms(),initial);ok(await finish(actor,A,5));ok(await life("finish",6));
 console.log("PASS TC2 multi-session presence, stale snapshots, same-turn reclaim, archived delegate hold and restored controller");
}

{
 const i=0,duration=90;
 const E=id(892000+i*100),A=id(892001+i*100),B=id(892002+i*100);
 db(`INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 ${[A,B].map((p,n)=>`INSERT INTO public.characters(id,name,kind) VALUES('${id(892011+i*100+n)}','Disconnect character ${n}','npc');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${p}','${E}','${id(892011+i*100+n)}','Disconnect ${n}',20,20,false,'${[actor,ally][n].uid}',${20-n},${n},0,'players');`).join("\n")}`);
 const life=(op,epoch=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:op==="start"?duration:null});
 const review=who=>who.who.rpc("tc2_dm_disconnect_state_v1",{p_e:E});

 ok(await life("start"));
 const other=createClient(e.DNDNEXT_P13_LOCAL_URL,e.DNDNEXT_P13_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 assert.ifError((await other.auth.signInWithPassword(actor.second)).error);
 delete actor.second;
 const beat=(who,gen=0)=>who.rpc("tc2_heartbeat_v1",{p_e:E,p_actor:A,p_generation:gen});
 const collect=w=>db(`SELECT private.tc2_collect_beats('${E}','${w}')`);
 const state=async()=>ok(await review(gm));
 const w=db(`SELECT private.tc2_restart_presence('${E}',NULL)`);
 assert.equal(collect(w),"f");assert.equal((await state()).status,"monitoring-unavailable");
 fail(await beat(ally.who),/heartbeat controller required/);fail(await beat(actor.who,1),/heartbeat controller required/);
 ok(await beat(actor.who));ok(await beat(actor.who));ok(await beat(other));
 assert.equal(db(`SELECT count(*) FROM private.tc2_session_beat WHERE actor='${A}'`),"2");
 assert.equal(collect(w),"t");assert.equal((await state()).status,"connected");
 const expire=()=>db(`UPDATE private.tc2_session_beat SET seen=clock_timestamp()-interval '20 seconds' WHERE actor='${A}'`);
 expire();ok(await beat(other));collect(w);assert.equal((await state()).status,"connected");
 expire();collect(w);const held=await state();assert.equal(held.status,"reconnecting");
 db(`UPDATE private.tc2_disconnect_review SET due_at=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
 ok(await beat(actor.who));
 fail(await gm.who.rpc("tc2_finish_turn_research_v1",{p_actor:A,p_epoch:1,p_reason:"disconnect",p_request:held.review.approvalRequestId}),/session returned/);
 collect(w);assert.equal((await state()).status,"connected");
 const next=db(`SELECT private.tc2_restart_presence('${E}','${w}')`);
 assert.throws(()=>collect(w),/stale presence worker/);collect(next);assert.equal((await state()).status,"connected");
 ok(await finish(actor,A,1));ok(await life("finish",2));
 fail(await beat(actor.who),/heartbeat controller required/);
 console.log("PASS TC2 authenticated heartbeat, two GoTrue sessions, unknown start, partial loss, reconnect veto and worker rotation");
}
