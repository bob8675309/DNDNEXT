// After the joined source-backed weapon suite. Genuine local JWTs only.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const e=process.env;
for(const [k,v] of Object.entries({GITHUB_ACTIONS:"true",CI:"true",DNDNEXT_P13_LOCAL_CI_CONFIRM:"P13_DISPOSABLE_REAL_GOTRUE_ONLY",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres"}))assert.equal(e[k],v);
assert.match(e.DNDNEXT_P13_LOCAL_URL||"",/^http:\/\/127\.0\.0\.1:54321\/?$/);assert.ok(e.DNDNEXT_P13_LOCAL_ANON_KEY);
for(const key of ["PGSERVICE","PGSERVICEFILE","PGHOSTADDR","PGOPTIONS"])assert.ok(!e[key]);
function psql(args){const p=spawnSync("psql",["-X","-qAt","-v","ON_ERROR_STOP=1",...args],{encoding:"utf8",timeout:20000,env:{...e,PGUSER:"postgres"}});if(p.status!==0)throw Error("Disposable SQL: "+p.stderr);return p.stdout.trim()}
const db=sql=>psql(["-c",sql]);
psql(["-c","SET tc2.signed_disposable='yes'","-f","scripts/fixtures/tc2_signed_reaction_receipt_pg17.sql"]);
const id=n=>"00000000-0000-0000-0000-"+String(n).padStart(12,"0");
const E=id(790001),A=id(790002),B=id(790003),C=id(790004),D=id(790005),I=id(790006),F=id(790007);
const accounts=[];
for(let i=0;i<4;i++){
 const who=createClient(e.DNDNEXT_P13_LOCAL_URL,e.DNDNEXT_P13_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="tc2-reaction-"+randomUUID()+"@example.invalid",password="Temp-"+randomUUID()+"-X9!";
 assert.ifError((await who.auth.signUp({email,password})).error);assert.ifError((await who.auth.signInWithPassword({email,password})).error);
 const u=await who.auth.getUser(),claims=await who.auth.getClaims();assert.ifError(u.error);assert.ifError(claims.error);
 assert.equal(u.data.user.id,claims.data.claims.sub);assert.equal(claims.data.claims.role,"authenticated");accounts.push({who,uid:u.data.user.id});
}
const [gm,mover,reactor,outsider]=accounts;
assert.equal(new Set(accounts.map(a=>a.uid)).size,4);
db(`INSERT INTO public.p13_auth_admins VALUES('${gm.uid}');
 INSERT INTO public.characters(id,name,kind) VALUES('${C}','Timer mover','npc'),('${D}','Timer reactor','npc');
 INSERT INTO public.character_sheets(character_id,sheet) VALUES('${D}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${C}','Timer mover',100,100,100,false,'${mover.uid}',20,0,0,'players'),
 ('${B}','${E}','${D}','Timer reactor',20,20,10,false,'${reactor.uid}',10,1,0,'enemy');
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
db(`INSERT INTO private.tc2_misses_research(participant_id,misses) VALUES('${A}',1),('${B}',1)`);
const opened=ok(await move(1));assert.ok(opened.reactionRequired);const W=opened.reactionWindowId;
const held=state().held_remaining_ms;assert.ok(held>0);assert.equal(state().deadline,null);assert.equal(state().acted,false);
fail(await finish(gm,A,1,"timeout"),/reaction pending/);
const legacy=await reactor.who.rpc("p13_candidate_weapon_reaction_research_v1",{p_window_id:W,p_inventory_item_id:I,p_request_id:randomUUID()});fail(legacy,/permission denied|schema cache/i);
fail(await reactor.who.rpc("p13_candidate_locked_weapon_reaction_v1",{p_window_id:W,p_inventory_item_id:I,p_request_id:randomUUID()}),/permission denied|schema cache/i);
fail(await attack(outsider,W),/controller required/);fail(await attack(mover,W),/controller required/);
fail(await attack(reactor,W,1,randomUUID(),F),/equipment not available/);
fail(await attack(reactor,W,2),/stale or paused reaction/);
db(`UPDATE public.encounter_participants SET is_hidden=true WHERE id='${A}'`);
fail(await attack(reactor,W),/P13_REQUEST_REJECTED/);
db(`UPDATE public.encounter_participants SET is_hidden=false WHERE id='${A}'`);
ok(await life("pause",1));fail(await attack(reactor,W),/stale or paused reaction/);
assert.equal(state().held_remaining_ms,held);ok(await life("resume",1));assert.equal(state().held_remaining_ms,held);
db(`UPDATE public.encounter_participants SET reaction_available=false WHERE id='${B}'`);
const spent=randomUUID();fail(await attack(reactor,W,1,spent),/Reaction already spent/);
assert.equal(db(`SELECT count(*) FROM private.p13_guarded_commands WHERE request_id='${spent}'`),"0");
db(`UPDATE public.encounter_participants SET reaction_available=true WHERE id='${B}'`);
assert.equal(hp(),"100");assert.equal(count(),"0");
assert.equal(db(`SELECT reaction_available FROM public.encounter_participants WHERE id='${B}'`),"t");
console.log("PASS TC2 reaction real Move hold through GM pause/resume; foreign equipment, hidden target, stale and unauthorized commands rejected");
const req=randomUUID();
const [r1,r2]=await Promise.all([attack(reactor,W,1,req),attack(reactor,W,1,req)]);
const result=ok(r1);assert.deepEqual(ok(r2),result);
assert.equal(result.attack.inventoryItemId,I);assert.equal(typeof result.attack.hit,"boolean");assert.equal(result.reactionSpent,true);
assert.equal(count(),"1");assert.equal(db(`SELECT reaction_available FROM public.encounter_participants WHERE id='${B}'`),"f");
assert.equal(state().acted,false);assert.equal(state().held_remaining_ms,null);assert.ok(state().deadline);
const remaining=Number(db(`SELECT floor(extract(epoch FROM (deadline-clock_timestamp()))*1000) FROM private.tc2_turn_research WHERE encounter_id='${E}'`));
assert.ok(remaining>0&&remaining<=held&&remaining>=held-5000);
assert.equal(db(`SELECT misses FROM private.tc2_misses_research WHERE participant_id='${B}'`),"1");
const after=hp();fail(await attack(reactor,W,1),/already resolved/);
fail(await attack(reactor,W,1,req,F),/P13_REQUEST_CONFLICT/);
assert.equal(hp(),after);assert.equal(count(),"1");
db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
const timed=ok(await finish(gm,A,1,"timeout"));assert.equal(timed.missed,true);assert.equal(timed.misses,2);
assert.equal(state().epoch,2);assert.equal(state().acted,false);
assert.deepEqual(ok(await attack(reactor,W,1,req)),result);assert.equal(state().acted,false);assert.equal(hp(),after);
db(`UPDATE public.encounter_participants SET controller_user_id=NULL WHERE id='${B}'`);
fail(await attack(reactor,W,1,req),/controller required/);
assert.equal(count(),"1");ok(await life("finish",2));
console.log("PASS TC2 reaction concurrent replay exactly once; preserved clock, reactor streak unchanged, mover second missed turn, stale replay and revocation");
