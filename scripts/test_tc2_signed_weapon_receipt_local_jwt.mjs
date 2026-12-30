// After the joined source-backed lifecycle suite. Genuine local JWTs only.
import {stageVariant,assignVariant} from "./fixtures/staged_magic_variant.mjs";
import {buildCharacterSheetActions} from "../utils/characterSheetActions.js";
import assert from "node:assert/strict";
import {randomUUID,createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const e=process.env;
for(const [k,v] of Object.entries({GITHUB_ACTIONS:"true",CI:"true",DNDNEXT_P13_LOCAL_CI_CONFIRM:"P13_DISPOSABLE_REAL_GOTRUE_ONLY",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres"}))assert.equal(e[k],v);
assert.match(e.DNDNEXT_P13_LOCAL_URL||"",/^http:\/\/127\.0\.0\.1:54321\/?$/);assert.ok(e.DNDNEXT_P13_LOCAL_ANON_KEY);
for(const key of ["PGSERVICE","PGSERVICEFILE","PGHOSTADDR","PGOPTIONS"])assert.ok(!e[key]);
const original=readFileSync(new URL("./fixtures/p1_3_weapon_attack_live_source_pg16.sql",import.meta.url));
assert.equal(createHash("sha1").update("blob "+original.length+"\0").update(original).digest("hex"),"184387647eb2cd0391fac90afe1d119b946aa25c");
function psql(args){const p=spawnSync("psql",["-X","-qAt","-v","ON_ERROR_STOP=1",...args],{encoding:"utf8",timeout:20000,env:{...e,PGUSER:"postgres"}});if(p.status!==0)throw Error("Disposable SQL: "+p.stderr);return p.stdout.trim()}
const db=sql=>psql(["-c",sql]);
psql(["-c","SET tc2.signed_disposable='yes'","-f","scripts/fixtures/tc2_signed_weapon_receipt_pg17.sql"]);
const id=n=>"00000000-0000-0000-0000-"+String(n).padStart(12,"0");
const E=id(780001),A=id(780002),B=id(780003),C=id(780004),D=id(780005),I=id(780006),F=id(780007),P=id(780008);
const accounts=[];
for(let i=0;i<5;i++){
 const who=createClient(e.DNDNEXT_P13_LOCAL_URL,e.DNDNEXT_P13_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="tc2-weapon-"+randomUUID()+"@example.invalid",password="Temp-"+randomUUID()+"-X9!";
 assert.ifError((await who.auth.signUp({email,password})).error);assert.ifError((await who.auth.signInWithPassword({email,password})).error);
 const u=await who.auth.getUser(),claims=await who.auth.getClaims();assert.ifError(u.error);assert.ifError(claims.error);
 assert.equal(u.data.user.id,claims.data.claims.sub);assert.equal(claims.data.claims.role,"authenticated");accounts.push({who,uid:u.data.user.id});
}
const [gm,actor,target,manager,outsider]=accounts;
assert.equal(new Set(accounts.map(a=>a.uid)).size,5);
db(`INSERT INTO public.p13_auth_admins VALUES('${gm.uid}');
 INSERT INTO public.characters(id,name,kind) VALUES('${C}','Timer weapon actor','npc'),('${D}','Timer weapon target','npc');
 INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit) VALUES('${C}','${manager.uid}',true,false);
 INSERT INTO public.character_sheets(character_id,sheet) VALUES('${C}','{"meta":{"classKey":"fighter"},"proficiencyBonus":2}');
 INSERT INTO public.encounters(id,status,round,turn_index,map_id) VALUES('${E}','draft',0,0,'${id(333)}');
 INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,current_hp,max_hp,armor_class,is_hidden,controller_user_id,initiative,q,r,team)
 VALUES('${A}','${E}','${C}','Timer weapon actor',20,20,10,false,'${actor.uid}',20,0,0,'players'),
 ('${B}','${E}','${D}','Timer weapon target',100,100,100,false,'${target.uid}',10,1,0,'enemy');
 INSERT INTO private.tc2_signed_bridge_scope VALUES('${E}');
 INSERT INTO public.inventory_items(id,item_id,item_name,item_type,owner_type,owner_id,is_equipped,card_payload,equip_slot)
 VALUES('${I}','test-blade','Fixture Blade','Melee Weapon','npc','${C}',true,'{}','weapon_1'),
 ('${F}','test-blade','Fixture Blade','Melee Weapon','npc','${D}',true,'{}','weapon_1'),
 ('${P}','test-blade','Fixture Blade','Melee Weapon','player','${manager.uid}',true,'{}','weapon_1');`);
const ok=r=>{assert.ifError(r.error);return r.data},fail=(r,p)=>{assert.ok(r.error);assert.match(r.error.message,p)};
const attack=(who,epoch=1,req=randomUUID(),item=I)=>who.who.rpc("tc2_signed_weapon_receipt_v1",{p_actor:A,p_target:B,p_item:item,p_epoch:epoch,p_request:req});
const equip=(who,on)=>who.who.rpc("set_character_inventory_equipment_v1",{p_character_id:C,p_item_id:I,p_is_equipped:on,p_equip_slot:on?"weapon_1":null});
const life=(op,epoch=null,seconds=null)=>gm.who.rpc("tc2_signed_bridge_lifecycle_v1",{p_e:E,p_op:op,p_epoch:epoch,p_seconds:seconds});
const finish=(who,p,epoch,reason="manual")=>who.who.rpc("tc2_finish_turn_research_v1",{p_actor:p,p_epoch:epoch,p_reason:reason,p_request:randomUUID()});
const state=()=>JSON.parse(db(`SELECT to_jsonb(t) FROM private.tc2_turn_research t WHERE encounter_id='${E}'`));
const noEffect=()=>{assert.equal(state().acted,false);assert.equal(db(`SELECT action_available FROM public.encounter_participants WHERE id='${A}'`),"t");assert.equal(db(`SELECT current_hp FROM public.encounter_participants WHERE id='${B}'`),"100");assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='weapon_attack'`),"0")};
assert.equal(db(`SELECT count(*) FROM public.character_permissions WHERE character_id='${C}' AND user_id='${actor.uid}'`),"0");
ok(await life("start",null,90));
fail(await actor.who.rpc("encounter_weapon_attack_v1",{p_attacker_id:A,p_target_id:B,p_inventory_item_id:I,p_request_id:randomUUID()}),/permission denied|schema cache/i);
fail(await attack(outsider),/controller required/);fail(await attack(actor,1,randomUUID(),F),/equipment not available/);fail(await attack(actor,1,randomUUID(),P),/equipment not available/);
db(`UPDATE public.encounter_participants SET is_hidden=true WHERE id='${B}'`);
fail(await attack(actor),/P13_REQUEST_REJECTED/);db(`UPDATE public.encounter_participants SET is_hidden=false WHERE id='${B}'`);
db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
fail(await attack(actor),/held, expired, or stale/);
db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()+interval '90 seconds' WHERE encounter_id='${E}'`);noEffect();
console.log("PASS TC2 weapon direct source closed, outsider/foreign/player-owned/hidden/expired requests no action receipt");

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const held=()=>db("SELECT EXISTS(SELECT 1 FROM pg_locks WHERE locktype='advisory' AND objid=131309 AND granted)")=="t";
let writerDone=false;
const writer=equip(manager,false).then(r=>{writerDone=true;return r});
for(let i=0;i<85&&!held();i++){assert.equal(writerDone,false);await sleep(35)}
assert.ok(held(),"Original unequip did not enter I-row barrier");
const raced=randomUUID();let attackDone=false;
const competing=attack(actor,1,raced).then(r=>{attackDone=true;return r});
let observed=false;
for(let i=0;i<40&&!attackDone;i++){
 if(db("SELECT EXISTS(SELECT 1 FROM pg_stat_activity a JOIN pg_locks l ON l.pid=ANY(pg_blocking_pids(a.pid)) WHERE l.locktype='advisory' AND l.objid=131309 AND l.granted)")==="t"){observed=true;break}
 await sleep(25);
}
assert.ok(observed,"Weapon receipt never observed blocked behind source unequip");
ok(await writer);fail(await competing,/equipment not available/);noEffect();
assert.equal(db(`SELECT count(*) FROM private.p13_guarded_commands WHERE request_id='${raced}'`),"0");
assert.equal(db(`SELECT count(*) FROM public.encounter_command_requests WHERE request_id='${raced}'`),"0");
ok(await equip(manager,true));
console.log("PASS TC2 weapon actual signed unequip I-row blocking and atomic rejection without receipt");

const req=randomUUID(),result=ok(await attack(actor,1,req));
assert.equal(result.inventoryItemId,I);assert.equal(typeof result.hit,"boolean");assert.equal(state().acted,true);
assert.equal(db(`SELECT action_available FROM public.encounter_participants WHERE id='${A}'`),"f");
const hp=db(`SELECT current_hp FROM public.encounter_participants WHERE id='${B}'`);
assert.deepEqual(ok(await attack(actor,1,req)),result);
assert.equal(db(`SELECT current_hp FROM public.encounter_participants WHERE id='${B}'`),hp);
assert.equal(db(`SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='${E}' AND event_type='weapon_attack'`),"1");
fail(await attack(actor,1,req,F),/P13_REQUEST_CONFLICT/);
fail(await attack(actor),/Action already spent/);
db(`UPDATE private.tc2_turn_research SET deadline=clock_timestamp()-interval '1 second' WHERE encounter_id='${E}'`);
const timed=ok(await finish(gm,A,1,"timeout"));assert.equal(timed.missed,false);assert.equal(timed.misses,0);
ok(await finish(target,B,2));assert.equal(state().epoch,3);assert.equal(state().acted,false);
assert.deepEqual(ok(await attack(actor,1,req)),result);assert.equal(state().acted,false);
fail(await attack(actor,1),/held, expired, or stale/);
db(`UPDATE public.encounter_participants SET is_hidden=true WHERE id='${B}'`);
fail(await attack(actor,1,req),/P13_REQUEST_REJECTED/);
db(`UPDATE public.encounter_participants SET is_hidden=false WHERE id='${B}'`);
ok(await equip(manager,false));fail(await attack(actor,1,req),/equipment not available/);
assert.equal(state().acted,false);
// Bridge the serialized Admin assignment payload into this disposable NPC
// fixture. Real assignment authorization is covered in the P20A suite.
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const profileSql="SELECT public.encounter_weapon_profile_internal_v1('"+A+"','"+I+"')";
const snapshot=JSON.parse(db("SELECT public.encounter_canonical_combat_snapshot_v1('"+C+"')"));
const mods={str:snapshot.strMod??Math.floor(((snapshot.str??10)-10)/2),
 dex:snapshot.dexMod??Math.floor(((snapshot.dex??10)-10)/2)};
const seed=row=>"UPDATE public.inventory_items SET item_id="+quote(row.item_id)+
 ",item_name="+quote(row.item_name)+",item_type="+quote(row.item_type)+
 ",card_payload="+quote(JSON.stringify(row.card_payload))+"::jsonb WHERE id='"+I+"';";
let blade;
for(const tab of ["melee","ranged","thrown"]){
 for(const bonus of [0,1,2,3]){
  let row;
  const staged=stageVariant(tab,tab==="ranged"?"R":"M",0,bonus);
  assert.deepEqual(await assignVariant(staged,manager.uid,{from(table){
   assert.equal(table,"inventory_items");
   return {async insert(data){row=JSON.parse(JSON.stringify(data));return {error:null}}};
  }}),{completed:1,error:null});
  const projection=JSON.parse(db("BEGIN;"+seed(row)+
   "UPDATE public.inventory_items SET is_equipped=true,equip_slot='weapon_1' WHERE id='"+I+"';"+
   profileSql+";ROLLBACK;"));
  const [sheet]=buildCharacterSheetActions({inventoryRows:[{...row,id:I,is_equipped:true}],
   abilityModifiers:mods,proficiencyBonus:0});
  assert.equal(projection.name,staged.name);
  assert.equal(projection.magicBonus,bonus);
  assert.equal(projection.isRanged,tab==="ranged");
  assert.equal(projection.isThrown,tab==="thrown");
  assert.equal(projection.damageType,"piercing");
  assert.equal(projection.damageDice,"1d6");
  assert.equal(projection.ability,tab==="ranged"?"dex":"str");
  // Compare without proficiency. Catalog proficiency is a separate rule.
  assert.equal(projection.attackBonus-projection.proficiencyBonus,sheet.attackBonus);
  assert.equal(sheet.damageFormula,"1d6"+((projection.abilityMod+bonus) ? "+"+(projection.abilityMod+bonus) : ""));
  if(tab==="melee"&&bonus===3)blade={row,projection};
 }
}
assert.equal(db(profileSql),"");
console.log("PASS 12 staged weapon profiles, bonuses 0-3, sheet attack and damage parity excluding proficiency");
db(seed(blade.row));
ok(await equip(manager,true));
const hpNow=()=>Number(db("SELECT current_hp FROM public.encounter_participants WHERE id='"+B+"'"));
async function verifyVariantAttack(epoch,logCount){
 const request=randomUUID();
 const before=hpNow();
 fail(await attack(outsider,epoch,randomUUID()),/controller required/);
 assert.equal(state().acted,false);
 const hit=ok(await attack(actor,epoch,request));
 assert.equal(hit.weapon,blade.row.item_name);
 assert.equal(hit.inventoryItemId,I);
 assert.equal(hit.attackBonus,blade.projection.attackBonus);
 assert.equal(hit.total,hit.roll+hit.attackBonus);
 assert.equal(hit.damageType,"piercing");
 assert.equal(hit.damageDice,"1d6");
 assert.equal(hit.hit,hit.roll===20||(hit.roll!==1&&hit.total>=hit.targetAc));
 if(hit.hit)assert.ok(hit.damageRoll>0 && hit.damageRoll<=(hit.critical?12:6));
 assert.equal(hit.rawDamage,hit.hit?hit.damageRoll+blade.projection.abilityMod+3:0);
 assert.equal(hpNow(),before-hit.rawDamage);
 assert.equal(state().acted,true);
 assert.deepEqual(ok(await attack(actor,epoch,request)),hit);
 assert.equal(hpNow(),before-hit.rawDamage);
 assert.equal(db("SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id='"+E+"' AND event_type='weapon_attack'"),String(logCount));
 console.log("PASS signed generated +3 melee attack, outsider denial, exact replay and single log",hit.hit?"hit":"miss");
 
 return hit;
}
await verifyVariantAttack(3,2);
// The original target has AC 100. Exercise the hit path without replacing
// the source d20 or bypassing a natural 1. Each miss consumes a full turn.
db("UPDATE public.encounter_participants SET armor_class=5 WHERE id='"+B+"'");
let epoch=3;
for(let attempt=1;attempt<=8;attempt++){
 ok(await finish(actor,A,epoch));
 ok(await finish(target,B,epoch+1));
 epoch+=2;
 const result=await verifyVariantAttack(epoch,2+attempt);
 if(result.hit){
  console.log("PASS generated weapon hit, rolled dice plus ability and enhancement once, verified HP loss and replay");
  break;
 }
 assert.ok(attempt<8,"No generated hit observed in eight separate low-AC turns");
}
ok(await life("finish",epoch));
console.log("PASS TC2 weapon accepted outcome ("+(result.hit?"hit":"miss")+") credits participation, one damage/log, stale replay, visibility and equipment recheck; no missed strike");
