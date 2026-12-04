#!/usr/bin/env node
// C34: genuine signed GoTrue/PostgREST + PostgreSQL 17 in a DISPOSABLE CI DB.
// Runs AFTER unchanged #351 I1C original suite (full Story/nonce), then joins
// the original materializer and inventory CHECK/RLS research candidate.
// This is a bounded source-original trigger subset, NOT the full 31-trigger graph.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { readNonMapNpcProfileCandidate } from "../../../utils/c34/readNonMapNpcProfileCandidate.mjs";

const env = process.env;
for (const [key,value] of Object.entries({
  CI:"true", GITHUB_ACTIONS:"true",
  DNDNEXT_C34_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY",
  PGHOST:"127.0.0.1", PGPORT:"54322", PGDATABASE:"postgres",
  PGUSER:"postgres",
})) assert.equal(env[key],value,"Unsafe environment for signed C34 test: "+key);
assert.match(env.DNDNEXT_C34_LOCAL_URL||"",/^http:\/\/127\.0\.0\.1:54321\/?$/);
assert.ok(env.DNDNEXT_C34_LOCAL_ANON_KEY);
const makeClient=()=>createClient(env.DNDNEXT_C34_LOCAL_URL,env.DNDNEXT_C34_LOCAL_ANON_KEY,
  {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
function psql(args) {
  const r=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1",...args],{
    env,encoding:"utf8",timeout:35000
  });
  assert.equal(r.status,0,"C34 disposable SQL failed: "+(r.stderr||"").slice(-1900));
  return r.stdout.trim();
}
const sql=(q)=>psql(["-qAt","-c",q]);
const sqlFile=(p)=>psql(["-q","-f",p]);
const one=(table,where)=>Number(sql("SELECT count(*) FROM "+table+" WHERE "+where));
const quote=(id)=>{assert.match(id,/^[a-f0-9-]{36}$/i);return "'"+id+"'";};
async function signed(label) {
  const client=makeClient(),email="c34-"+label+"-"+randomUUID()+"@example.invalid";
  const password="C34-"+randomUUID()+"!";
  assert.ifError((await client.auth.signUp({email,password})).error);
  assert.ifError((await client.auth.signInWithPassword({email,password})).error);
  const user=await client.auth.getUser(),jwt=await client.auth.getClaims();
  assert.ifError(user.error);
  assert.ifError(jwt.error);
  assert.equal(jwt.data.claims.sub,user.data.user.id);
  assert.equal(jwt.data.claims.role,"authenticated");
  return {id:user.data.user.id,client};
}
async function read(actor,whereId) {
  const r=await actor.client.from("inventory_items").select("id,owner_type,owner_id,user_id")
    .eq("id",whereId);
  assert.ifError(r.error);
  return r.data;
}
function rejected(r,label,code) {
  assert.ok(r.error,label+" should have been blocked");
  if(code) assert.equal(r.error.code,code,label+" SQLSTATE mismatch");
  return r.error;
}
const fighter=(id,name)=>({
  creation_request_id:id,name,secret:null,
  sheet:{classKey:"fighter",level:1,marker:"C34_SOURCE_EQUIPMENT_AFTER_INVENTORY_RLS",
    startingEquipmentSelections:{mode:"package",ruleset:"vanilla",classOption:"A",choices:{}}}
});
const rpc=async(actor,name,args)=>actor.client.rpc(name,args);
const nonceCountBefore=Number(sql(
 "SELECT count(*) FROM private.player_creation_intent_reservations_v1"
));
assert.ok(nonceCountBefore>=1,"Original I1C signed Story/nonces must already have run");
assert.equal(sql("SELECT to_regclass('private.character_creator_attribution') IS NOT NULL"),"t");
assert.equal(sql("SELECT to_regclass('public.inventory_items') IS NULL"),"t");

sqlFile("scripts/integration/c34/c34_inventory_materializer_setup_pg17.sql");
const holder=await signed("inventory-holder");
const stale=await signed("stale-owner");
const outsider=await signed("outsider");
const admin=await signed("admin");
sql("INSERT INTO private.test_admins(id) VALUES("+quote(admin.id)+")");
const characterId=randomUUID(),staleItem=randomUUID(),holderItem=randomUUID(),stockId=randomUUID();
sql("INSERT INTO public.characters(id,name,kind,is_hidden,secret) VALUES("+
 quote(characterId)+",'C34 synthetic original inventory NPC','npc',false,'C34_GM_SECRET_STAYS_PRIVATE')");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert) VALUES("+
 quote(characterId)+","+quote(holder.id)+",true,false,false)");
sql("INSERT INTO public.character_stock(id,character_id,qty,display_name,card_payload,price_gp,item_id) VALUES("+
 quote(stockId)+","+quote(characterId)+",2,'C34 preserved original stock','{}'::jsonb,1,'training-dagger')");
const insertHistorical=(itemId,userId,label)=>sql(
 "INSERT INTO public.inventory_items(id,user_id,owner_type,owner_id,item_name,card_payload,quantity) VALUES("+
 quote(itemId)+","+quote(userId)+",'character',"+quote(characterId)+
 ",'"+label+"','{}'::jsonb,1)"
);
insertHistorical(staleItem,stale.id,"C34 legacy stale owner");
insertHistorical(holderItem,holder.id,"C34 valid inventory holder");
assert.equal(one("public.inventory_items","owner_type='character'"),2);

sqlFile("scripts/integration/c34/c34_inventory_original_policy_baseline_pg17.sql");
const legacy=await read(stale,staleItem);
assert.equal(legacy.length,1,"RED: historical owner policy improperly reveals character item to revoked/unrelated user");
assert.equal((await read(holder,holderItem)).length,1);
assert.equal((await read(outsider,staleItem)).length,0);
const insertOld=await stale.client.from("inventory_items").insert({
  user_id:stale.id,owner_type:"character",owner_id:characterId,
  item_name:"C34 blocked by legacy NOT VALID check",quantity:1,card_payload:{}
});
rejected(insertOld,"historical owner_type_chk rejects a NEW character item","23514");
assert.equal(one("public.inventory_items","owner_type='character'"),2);
console.log("PASS C34-RED01: real signed stale owner READ leaks prior character item; old NOT VALID CHECK blocks new character items");

const digestBefore=sql("SELECT md5(coalesce(string_agg(md5(to_jsonb(x)::text),'' ORDER BY md5(to_jsonb(x)::text)),'')) FROM public.character_stock x");
const originalForgeWrapper=sql("SELECT md5(pg_get_functiondef('public.create_player_character_v3(jsonb,jsonb,jsonb)'::regprocedure))");
sqlFile("sql/candidates/20261105_inventory_character_owner_constraint_and_dml_review_v1.sql");
assert.equal(one("pg_constraint","conrelid='public.inventory_items'::regclass AND conname='inventory_items_owner_type_chk'"),0);
assert.equal(one("pg_constraint","conrelid='public.inventory_items'::regclass AND conname='inventory_items_owner_type_check' AND convalidated"),1);
assert.equal(one("pg_policy","polrelid='public.inventory_items'::regclass"),4);
assert.equal((await read(stale,staleItem)).length,0,
  "GREEN: stale row owner lacking character rights must not read item");
assert.equal((await read(holder,holderItem)).length,1,
  "GREEN: inventory-only assigned actor retains read access to own character item");
assert.equal((await read(outsider,holderItem)).length,0);
assert.equal((await read(admin,staleItem)).length,1,
  "GREEN: GM Admin still reads pre-existing inventory");
console.log("PASS C34-GREEN01: original inventory RLS denies stale owner and outsider; permits assigned inventory-only holder and Admin");

const forgedUpdate=await stale.client.from("inventory_items")
  .update({owner_type:"player",owner_id:stale.id})
  .eq("id",staleItem).select("id");
assert.ifError(forgedUpdate.error);
assert.equal(forgedUpdate.data.length,0,"stale owner cannot launder character item to player item");
const forbiddenUpdate=await holder.client.from("inventory_items")
  .update({item_name:"C34 forged character edit"}).eq("id",holderItem).select("id");
assert.ifError(forbiddenUpdate.error);
assert.equal(forbiddenUpdate.data.length,0,"inventory-only user cannot direct-edit character item");
const forbiddenDelete=await holder.client.from("inventory_items")
  .delete().eq("id",holderItem).select("id");
assert.ifError(forbiddenDelete.error);
assert.equal(forbiddenDelete.data.length,0,"inventory-only user cannot delete character item");
const forgedInsert=await holder.client.from("inventory_items").insert({
  user_id:holder.id,owner_type:"character",owner_id:characterId,
  item_name:"C34 direct forge item",quantity:1,card_payload:{}
});
rejected(forgedInsert,"non-Admin direct character item insert denied","42501");
assert.equal(one("public.inventory_items","id="+quote(holderItem)),1);
assert.equal(one("public.inventory_items","id="+quote(staleItem)),1);
console.log("PASS C34-GREEN02: no direct non-Admin character INSERT/UPDATE/DELETE or owner-type laundering");

const allowedPlayerItem=await holder.client.from("inventory_items").insert({
 user_id:holder.id,owner_type:"player",owner_id:holder.id,
 item_name:"C34 original personal item",quantity:1,card_payload:{}
}).select("id").single();
assert.ifError(allowedPlayerItem.error);
assert.ok(allowedPlayerItem.data.id,"original player-owned inventory writes must survive");
const allowedAdminItem=await admin.client.from("inventory_items").insert({
 user_id:stale.id,owner_type:"character",owner_id:characterId,
 item_name:"C34 Admin character item",quantity:1,card_payload:{}
}).select("id").single();
assert.ifError(allowedAdminItem.error);
assert.ok(allowedAdminItem.data.id,"original Admin character inventory writes must survive");
console.log("PASS C34-GREEN03: normal personal inventory and Admin character item insertion retained");

const safeProfile=await stale.client.rpc("get_npc_profile_visible_v1",{
  p_character_id:characterId
});
assert.ifError(safeProfile.error);
assert.equal(safeProfile.data?.name,"C34 synthetic original inventory NPC");
assert.ok(!JSON.stringify(safeProfile.data).includes("C34_GM_SECRET_STAYS_PRIVATE"),
  "visible player-safe Profile must never read original GM-only secret");
const deniedDossier=await stale.client.rpc("get_npc_dossier_admin_v1",{
  p_character_id:characterId
});
rejected(deniedDossier,"non-GM dossier access","42501");
const gmDossier=await admin.client.rpc("get_npc_dossier_admin_v1",{
  p_character_id:characterId
});
assert.ifError(gmDossier.error);
assert.equal(gmDossier.data.secret,"C34_GM_SECRET_STAYS_PRIVATE",
  "original GM-only dossier remains available to Admin");
const publishedClue="C34 only GM-published clue is visible";
const revealed=await admin.client.from("character_public_secret_revelations").insert({
  character_id:characterId,public_text:publishedClue,is_revealed:true
}).select("character_id").single();
assert.ifError(revealed.error);
assert.equal(revealed.data.character_id,characterId);
const publicProfile=await stale.client.rpc("get_npc_profile_visible_v1",{
  p_character_id:characterId
});
assert.ifError(publicProfile.error);
assert.equal(publicProfile.data?.lore?.secret,publishedClue);
assert.ok(!JSON.stringify(publicProfile.data).includes("C34_GM_SECRET_STAYS_PRIVATE"));
const forgedClue=await stale.client.from("character_public_secret_revelations")
  .update({public_text:"C34 forged outsider clue"})
  .eq("character_id",characterId).select("character_id");
assert.ok(forgedClue.error || forgedClue.data?.length===0,
 "non-GM authenticated user cannot publish or overwrite GM clues");
assert.equal(sql("SELECT public_text FROM public.character_public_secret_revelations WHERE character_id="+quote(characterId)),
 publishedClue);
const anonymous=makeClient();
const anonProfile=await anonymous.rpc("get_npc_profile_visible_v1",{
  p_character_id:characterId
});
assert.ok(anonProfile.error,"anonymous role cannot call protected NPC Profile");
const anonItems=await anonymous.from("inventory_items").select("id").eq("id",holderItem);
assert.ok(anonItems.error,"anonymous role has no inventory table SELECT");
console.log("PASS C34-GREEN05: safe NPC Profile, Admin-only dossier, GM-published clue, outsider/anon denial retain separation");
const selectedSourceTriggers=Number(sql(
  "SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal AND tgname IN ("+
  "'characters_capture_creator_at_insert_v1','characters_guard_player_gm_secret_at_insert_v1',"+
  "'character_progression_materialize_player_forge_starting_equipme',"+
  "'sync_character_progression_from_sheet_v1',"+
  "'inventory_items_apply_structured_crafting_traits_v1',"+
  "'zz_inventory_items_apply_smithing_affinity_polish_v4')"
));
assert.equal(selectedSourceTriggers,6,
 "C34 must prove four original production triggers plus two HELD NPC privacy triggers");
console.log("PASS C34-GREEN06: 4/31 original deployed Forge triggers + 2 proposed NPC privacy triggers co-reside; no 31/31 claim");


// Demonstrate the narrow preserved #319 nonempty historical account snapshot,
// while #324 Forge writes the real canonical per-character character_sheets.
const preservedAccount='{"c34_legacy_sheet_frozen":true,"source":"ORIGINAL_NONEMPTY"}';
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+
 quote(holder.id)+",'C34 test player','"+preservedAccount+"'::jsonb)");
const freshNonce=randomUUID(),payload=fighter(freshNonce,"C34 equipped fighter "+freshNonce.slice(0,8));
const created=await rpc(holder,"create_player_character_v3",{
 p_payload:payload,p_spell_choices:[],p_magic_selections:[]
});
assert.ifError(created.error);
assert.match(created.data,/^[0-9a-f-]{36}$/i);
assert.equal(one("public.characters","creation_request_id="+quote(freshNonce)),1);
assert.equal(one("public.character_sheets","character_id="+quote(created.data)),1);
const unrelatedSheet=await stale.client.from("character_sheets").select("sheet")
  .eq("character_id",created.data);
assert.ifError(unrelatedSheet.error);
assert.equal(unrelatedSheet.data.length,0,
 "unrelated signed user cannot read an original Forge canonical full sheet");
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),
  "ORIGINAL_NONEMPTY","historical nonempty account sheet source must remain frozen");
assert.equal(sql("SELECT sheet->>'c34_legacy_sheet_frozen' FROM public.players WHERE user_id="+quote(holder.id)),
  "true","historical nonempty account sheet marker must remain frozen");
const createdItemCount=one("public.inventory_items",
  "owner_type='character' AND owner_id="+quote(created.data));
assert.ok(createdItemCount>=1,
 "original privileged deferred materializer must create starting item after old CHECK removal");
assert.equal(sql("SELECT md5(pg_get_functiondef('public.create_player_character_v3(jsonb,jsonb,jsonb)'::regprocedure))"),
  originalForgeWrapper,"inventory candidate cannot rewrite immutable Forge v3");
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(freshNonce)),1);
assert.equal(sql("SELECT md5(coalesce(string_agg(md5(to_jsonb(x)::text),'' ORDER BY md5(to_jsonb(x)::text)),'')) FROM public.character_stock x"),
  digestBefore,"merchant stock preserved across inventory fix and Forge");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),
  "C34_GM_SECRET_STAYS_PRIVATE","GM Secret unchanged");
assert.ok(Number(sql("SELECT count(*) FROM private.player_creation_intent_reservations_v1"))>=nonceCountBefore+1);
console.log("PASS C34-GREEN04: signed original v3 + real nonce + deferred equipment materializer + nonempty legacy snapshot + GM secret/stock preservation");
console.log("C34 SIGNED JOIN PASS: genuine PG17/GoTrue source-original subset, NOT full 31-trigger or production acceptance");

 
// T2 begins only after the already-green full signed I1C + C34 inventory suite.
// Adds five original live triggers while preserving *all* earlier acceptance.
sqlFile("scripts/integration/c34/c34_five_original_sheet_character_triggers_pg17.sql");
const originalTriggerNames=[
  "character_progression_materialize_player_forge_starting_equipme",
  "sync_character_progression_from_sheet_v1",
  "inventory_items_apply_structured_crafting_traits_v1",
  "zz_inventory_items_apply_smithing_affinity_polish_v4",
  "character_sheets_validate_player_forge_starting_equipment_v1",
  "character_sheets_authority_fields_guard_v1",
  "character_sheets_sync_player_tags_v1",
  "characters_guard_player_tags_v1",
  "sync_character_portrait_library_id_v1"
];
const privacyTriggerNames=[
  "characters_capture_creator_at_insert_v1",
  "characters_guard_player_gm_secret_at_insert_v1"
];
for (const triggerName of [...originalTriggerNames,...privacyTriggerNames]) {
  assert.match(triggerName,/^[a-z_]+[a-z0-9_]*$/i);
  assert.equal(one("pg_trigger","tgname='"+triggerName+"' AND NOT tgisinternal AND tgenabled='O'"),1,
    "T2 requires one enabled source-original or explicitly held privacy trigger: "+triggerName);
}
assert.equal(originalTriggerNames.length,9);
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' "+
 "AND c.relname IN ('character_progression','character_sheets','characters','inventory_items')")),11);
const deferredDdl=sql("SELECT pg_get_triggerdef(t.oid,true) FROM pg_trigger t "+
 "WHERE t.tgrelid='public.character_sheets'::regclass "+
 "AND t.tgname='character_sheets_validate_player_forge_starting_equipment_v1'");
assert.match(deferredDdl,/DEFERRABLE INITIALLY DEFERRED/);
console.log("PASS C34-T2-01: nine exact original deployed trigger names + two proposed NPC privacy triggers, with preserved deferral");

const portraitId=randomUUID(),portraitPath="c34/source-verified/library-"+randomUUID()+".png";
sql("INSERT INTO public.npc_portrait_library(id,is_active,storage_path,public_url,name,sort_order) VALUES("+
 quote(portraitId)+",true,'"+portraitPath+"','https://example.invalid/c34-portrait.png','C34 tested library',1)");

const signedNonce=randomUUID();
const validSheet={
  classKey:"fighter",level:1,background:"Soldier",
  meta:{backgroundSource:"XPHB"},
  startingEquipmentSelections:{
    mode:"package",ruleset:"vanilla",classOption:"A",
    backgroundId:"00000000-0000-0000-0000-000000009150",backgroundOption:"A",choices:{}
  }
};
const signedPayload={
  creation_request_id:signedNonce,
  name:"C34 T2 original sheet and portrait "+signedNonce.slice(0,8),
  portrait_source:"library",
  portrait_storage_path:portraitPath,
  portrait_url:"https://example.invalid/c34-portrait.png",
  sheet:validSheet
};
const successful=await rpc(holder,"create_player_character_v3",{
  p_payload:signedPayload,p_spell_choices:[],p_magic_selections:[]
});
assert.ifError(successful.error);
assert.match(successful.data,/^[0-9a-f-]{36}$/i);
const secondId=successful.data;
assert.equal(one("public.characters","creation_request_id="+quote(signedNonce)),1);
assert.equal(one("public.character_sheets","character_id="+quote(secondId)),1);
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(secondId)),1);
assert.equal(sql("SELECT portrait_library_id::text FROM public.characters WHERE id="+quote(secondId)),
  portraitId,"Original BEFORE-INSERT portrait sync must resolve the active source library");
const derivedTags=sql("SELECT array_to_string(tags,',') FROM public.characters WHERE id="+quote(secondId));
assert.ok(derivedTags.split(",").includes("player-character"),"Player tag remains");
assert.ok(derivedTags.split(",").includes("class:fighter"),"Original sheet-to-tags sync derives class");
assert.ok(derivedTags.split(",").includes("background:soldier"),"Original sheet-to-tags sync derives background");
console.log("PASS C34-T2-02: signed Forge+original deferred Background validator+original sheet tag sync+active portrait linkage+character gear");

const replay=await rpc(holder,"create_player_character_v3",{
  p_payload:signedPayload,p_spell_choices:[],p_magic_selections:[]
});
assert.ifError(replay.error);
assert.equal(replay.data,secondId);
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(secondId)),1);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(signedNonce)),1);
console.log("PASS C34-T2-03: same-nonce signed retry is inert across original five added triggers");

const directTags=await holder.client.from("characters")
 .update({tags:["player-character","forged:campaign-admin"]})
 .eq("id",secondId).select("id");
rejected(directTags,"direct signed player tags mutation under original BEFORE guard","42501");
assert.ok(!sql("SELECT array_to_string(tags,',') FROM public.characters WHERE id="+quote(secondId))
  .includes("forged:campaign-admin"),"no post-rejection tag overwrite");

const editorSheet=await holder.client.from("character_sheets").select("sheet")
  .eq("character_id",secondId).single();
assert.ifError(editorSheet.error);
const protectedSheet={...editorSheet.data.sheet,sourceChoices:{
  outsiderInjected:{ownerType:"feat",placement:"spells"}
}};
const forbidden=await holder.client.from("character_sheets")
  .update({sheet:protectedSheet}).eq("character_id",secondId).select("character_id");
rejected(forbidden,"authenticated direct authoritative source choices","42501");
assert.equal(sql("SELECT sheet ? 'sourceChoices' FROM public.character_sheets WHERE character_id="+quote(secondId)),
  String(Object.hasOwn(editorSheet.data.sheet,"sourceChoices") ? "t":"f"),
  "original sheet authoritative field must not be changed");
console.log("PASS C34-T2-04: original player tag/authoritative sheet BEFORE guards reject direct JWT mutation");

const notesSheet={...editorSheet.data.sheet,description:"C34 original harmless authorized note"};
const allowed=await holder.client.from("character_sheets")
 .update({sheet:notesSheet}).eq("character_id",secondId).select("character_id");
assert.ifError(allowed.error);
assert.equal(allowed.data?.length,1,"current sheet editor may still update harmless narrative");
assert.equal(sql("SELECT sheet->>'description' FROM public.character_sheets WHERE character_id="+quote(secondId)),
  "C34 original harmless authorized note");
console.log("PASS C34-T2-05: original source authority guard preserves legitimate signed narrative edits");

// An original deferred sheet-equipment validator must reject mismatched
// canonical background and rollback the entire Forge + nonce + equipment.
const invalidNonce=randomUUID();
const badPayload={
  ...signedPayload,creation_request_id:invalidNonce,
  name:"C34 T2 mismatched background "+invalidNonce.slice(0,8),
  sheet:{...validSheet,background:"Unmatched Commoner"}
};
const mismatch=await rpc(holder,"create_player_character_v3",{
  p_payload:badPayload,p_spell_choices:[],p_magic_selections:[]
});
assert.ok(mismatch.error,"original deferred background mismatch must reject");
assert.match(mismatch.error.message,/Starting equipment Background does not match/);
assert.equal(one("public.characters","creation_request_id="+quote(invalidNonce)),0);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(invalidNonce)),0);
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),
  "ORIGINAL_NONEMPTY","legacy account snapshot stays preserved after deferred rollback");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),
  "C34_GM_SECRET_STAYS_PRIVATE","legacy GM secret unchanged after T2 rejection");
console.log("PASS C34-T2-06: original deferred canonical Background mismatch aborts Forge, nonce and gear atomically");
console.log("C34 T2 SIGNED SOURCE SUBSET PASS: 9/31 original triggers + 2 held privacy; NOT 31/31 production graph");

// T3: exact original #345 creation-adjacent sprite, Mog and progression
// handlers. All T1/T2 signed behavior above stays unchanged.
sqlFile("scripts/integration/c34/c34_three_original_sprite_mog_levelup_triggers_pg17.sql");
for(const name of [
  "guard_character_visual_asset_sprite_v1",
  "protect_mog_delete_v1",
  "cancel_invalid_level_up_session_v1"
]) {
  assert.equal(one("pg_trigger","tgname='"+name+"' AND NOT tgisinternal AND tgenabled='O'"),1,
    "C34 T3 must install one source-original trigger "+name);
}
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
  "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
  "('character_progression','character_sheets','characters','inventory_items')")),14);
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t",
  "Never import original world-map route departure helper into C34 research");
console.log("PASS C34-T3-01: 12/31 original + 2 held privacy, sprite/Mog/levelup sources co-reside without movement triggers");

const validSpriteNonce=randomUUID();
const activeSpriteId="00000000-0000-0000-0000-000000007421";
const badSpriteId="00000000-0000-0000-0000-000000007422";
const spritePortraitId="00000000-0000-0000-0000-000000007420";
const spritePayload={
  creation_request_id:validSpriteNonce,
  name:"C34 T3 signed original sprite "+validSpriteNonce.slice(0,8),
  portrait_library_id:spritePortraitId,visual_asset_id:activeSpriteId,
  sheet:validSheet
};
const spriteCreated=await rpc(holder,"create_player_character_v3",{
  p_payload:spritePayload,p_spell_choices:[],p_magic_selections:[]
});
assert.ifError(spriteCreated.error);
assert.match(spriteCreated.data,/^[0-9a-f-]{36}$/i);
assert.equal(sql("SELECT sprite_path FROM public.characters WHERE id="+quote(spriteCreated.data)),
 "c33/valid-8dir.png","original BEFORE guard must derive canonical sprite");
assert.equal(sql("SELECT sprite_key FROM public.characters WHERE id="+quote(spriteCreated.data)),
 activeSpriteId);
assert.equal(Number(sql("SELECT sprite_scale FROM public.characters WHERE id="+quote(spriteCreated.data))),
 0.42,"source-original overworld scale chosen");
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(spriteCreated.data)),1);
const spriteReplay=await rpc(holder,"create_player_character_v3",{
  p_payload:spritePayload,p_spell_choices:[],p_magic_selections:[]
});
assert.ifError(spriteReplay.error);
assert.equal(spriteReplay.data,spriteCreated.data);
console.log("PASS C34-T3-02: signed original 8-direction sprite guard sets source path, key and scale; nonce/equipment replay stays inert");

const badSpriteNonce=randomUUID();
const badSpritePayload={
  ...spritePayload,
  name:"C34 T3 invalid sprite "+badSpriteNonce.slice(0,8),
  creation_request_id:badSpriteNonce,
  visual_asset_id:badSpriteId
};
const invalidSprite=await rpc(holder,"create_player_character_v3",{
  p_payload:badSpritePayload,p_spell_choices:[],p_magic_selections:[]
});
assert.ok(invalidSprite.error,"original sprite runtime contract must reject invalid asset");
assert.match(invalidSprite.error.message,/does not satisfy the DNDNext 8-direction runtime contract/);
assert.equal(one("public.characters","creation_request_id="+quote(badSpriteNonce)),0);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(badSpriteNonce)),0);
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(spriteCreated.data)),1);
console.log("PASS C34-T3-03: invalid original sprite contract aborts signed Forge/nonce/gear atomically");

// Original level-up cancellation trigger branches exercised through disposable
// PostgreSQL SQL after authentic signed Forge creation; this is NOT a browser
// progression-RPC acceptance claim.
const levelSessionId=randomUUID();
sql("INSERT INTO public.character_level_up_sessions(id,character_id,status) VALUES("+
 quote(levelSessionId)+","+quote(secondId)+",'open')");
sql("UPDATE public.character_progression SET pending_level_up=true WHERE character_id="+quote(secondId));
assert.equal(sql("SELECT status FROM public.character_level_up_sessions WHERE id="+quote(levelSessionId)),"open");
sql("UPDATE public.character_progression SET pending_level_up=false WHERE character_id="+quote(secondId));
assert.equal(sql("SELECT status FROM public.character_level_up_sessions WHERE id="+quote(levelSessionId)),"cancelled");
console.log("PASS C34-T3-04: original level-up guard preserves open session when pending; cancels on reset (disposable SQL branch)");

// Mog's original deletion protection is not a Forge RPC permission policy.
// Exercise source handler directly on synthetic database rows. No real NPCs or
// world-map state touched.
const syntheticMog=randomUUID();
const normalNpc=randomUUID();
sql("INSERT INTO public.characters(id,name,kind) VALUES("+
 quote(syntheticMog)+",'Mog','npc'),("+quote(normalNpc)+",'C34 temporary NPC','npc')");
const protectedMog=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-c",
 "DELETE FROM public.characters WHERE id="+quote(syntheticMog)],{
 env,encoding:"utf8",timeout:30000
});
assert.notEqual(protectedMog.status,0,"original Mog deletion must be refused");
assert.match(protectedMog.stderr,/Mog is protected and cannot be deleted/);
assert.equal(one("public.characters","id="+quote(syntheticMog)),1);
sql("DELETE FROM public.characters WHERE id="+quote(normalNpc));
assert.equal(one("public.characters","id="+quote(normalNpc)),0,
 "ordinary synthetic NPC deletion still works with original Mog protection");
console.log("PASS C34-T3-05: protected Mog cannot be deleted; unrelated synthetic NPC deletion unchanged (disposable SQL branch)");
const fixedProtectedId="c0a40081-9bab-402d-8437-62267e596c4f";
const fixedProtectedPredicate="id="+quote(fixedProtectedId);
assert.equal(one("public.characters",fixedProtectedPredicate),0,
 "Protected UUID must be absent before the synthetic trigger case");
sql("INSERT INTO public.characters(id,name,kind) VALUES("+
 quote(fixedProtectedId)+",'C34 synthetic fixed-ID NPC','npc')");
const fixedProtectedDelete=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1","-v","VERBOSITY=verbose","-qAt","-c",
 "DELETE FROM public.characters WHERE "+fixedProtectedPredicate],{
 env,encoding:"utf8",timeout:30000
});
assert.notEqual(fixedProtectedDelete.status,0,"fixed-ID direct delete must be refused");
assert.match(fixedProtectedDelete.stderr,/42501: Mog is protected and cannot be deleted/);
assert.equal(one("public.characters",fixedProtectedPredicate+" AND name='C34 synthetic fixed-ID NPC'"),1);
console.log("PASS C34-T3-05-FIXED-ID: direct delete denied and neutral-name NPC retained");
console.log("C34 T3 PASS: original 12/31 + 2 proposed privacy, original Story/inventory/Forge RED-GREEN retained; 19 originals not yet covered");




 
// T4: ONE remaining progression original: source-exact Fighter subclass
// BEFORE INSERT trigger, tested through genuine signed Forge v3 with real
// immutable nonce. This is a three-entry source-qualified reduced catalog,
// not a complete 2024 Fighter or Battle Master feature release.
sqlFile("scripts/integration/c34/c34_original_fighter_subclass_choice_pg17.sql");
assert.equal(one("pg_trigger",
  "tgname='character_progression_apply_forge_subclass_v1' AND NOT tgisinternal AND tgenabled='O'"),1);
assert.equal(Number(sql(
  "SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
  "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND "+
  "c.relname IN ('character_progression','character_sheets','characters','inventory_items')")),15);
assert.equal(sql("SELECT md5(pg_get_functiondef('private.apply_character_forge_subclass_choice_v1()'::regprocedure))"),
  "273be29420a7274d997642e302604cb7","original live subclass handler fingerprint");
console.log("PASS C34-T4-01: original Fighter subclass source, BEFORE INSERT trigger and 13/31+2 privacy coexist");

const makeSubclass=(id,subclassName,source,level=3)=>({
  creation_request_id:id,
  name:"C34 T4 fighter "+id.slice(0,8),
  sheet:{
    ...validSheet,
    level,
    ...(subclassName===null?{}:{subclassName}),
    ...(source===null?{}:{subclassSource:source}),
    startingEquipmentSelections:{...validSheet.startingEquipmentSelections}
  }
});
const createSubclass=async(p)=>rpc(holder,"create_player_character_v3",{
  p_payload:p,p_spell_choices:[],p_magic_selections:[]
});
async function rejectSubclass(payload,message) {
 const beforeStock=sql("SELECT count(*) FROM public.character_stock");
 const result=await createSubclass(payload);
 assert.ok(result.error,"T4 original subclass negative should be rejected");
 assert.match(result.error.message,message,"Reject must originate from the original subclass handler");
 assert.equal(one("public.characters","creation_request_id="+quote(payload.creation_request_id)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(payload.creation_request_id)),0);
 assert.equal(sql("SELECT count(*) FROM public.character_stock"),beforeStock);
 return result.error;
}
const firstLevelOne=randomUUID();
const baseAccepted=await createSubclass(makeSubclass(firstLevelOne,null,null,1));
assert.ifError(baseAccepted.error);
assert.equal(sql("SELECT coalesce(subclass_name,'<NULL>') FROM public.character_progression WHERE character_id="+quote(baseAccepted.data)),
 "<NULL>","Fighter level 1 must not be assigned or required a subclass");
console.log("PASS C34-T4-02: genuine signed level-1 Fighter retains no premature subclass");

await rejectSubclass(makeSubclass(randomUUID(),null,null,3),
 /Choose a subclass for fighter level 3 before creating this character/i);
await rejectSubclass(makeSubclass(randomUUID(),"Champion","XPHB",2),
 /Champion becomes available at class level 3, but this character starts at level 2/i);
console.log("PASS C34-T4-03: original source rejects missing level-3 and premature level-2 subclass with nonce/character rollback");

const championNonce=randomUUID();
const championPayload=makeSubclass(championNonce,"Champion","XPHB");
const champion=await createSubclass(championPayload);
assert.ifError(champion.error);
assert.match(champion.data,/^[a-f0-9-]{36}$/i);
assert.equal(sql("SELECT subclass_name FROM public.character_progression WHERE character_id="+quote(champion.data)),"Champion");
assert.equal(sql("SELECT subclass_source FROM public.character_progression WHERE character_id="+quote(champion.data)),"XPHB");
assert.equal(sql("SELECT level_choices#>>'{startingSubclass,entryLevel}' FROM public.character_progression WHERE character_id="+quote(champion.data)),"3");
assert.equal(sql("SELECT level_choices#>>'{startingSubclass,creator}' FROM public.character_progression WHERE character_id="+quote(champion.data)),
 "shared_character_forge_player_v2");
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(champion.data)),1);
assert.equal(one("public.character_sheets","character_id="+quote(champion.data)),1);
console.log("PASS C34-T4-04: signed source-qualified XPHB Champion persists class level, original subclass and starting equipment");

const originalState={
 cp:sql("SELECT md5(to_jsonb(x)::text) FROM public.character_progression x WHERE character_id="+quote(champion.data)),
 sheet:sql("SELECT md5(to_jsonb(x)::text) FROM public.character_sheets x WHERE character_id="+quote(champion.data)),
 equipment:sql("SELECT md5(coalesce(string_agg(md5(to_jsonb(x)::text),'|' ORDER BY x.id::text),'')) FROM public.inventory_items x WHERE owner_type='character' AND owner_id="+quote(champion.data))
};
const championRetry=await createSubclass(championPayload);
assert.ifError(championRetry.error);
assert.equal(championRetry.data,champion.data);
const tamperedSource=JSON.parse(JSON.stringify(championPayload));
tamperedSource.sheet.subclassSource="PHB";
const changedNonce=await createSubclass(tamperedSource);
rejected(changedNonce,"same nonce changed to legacy PHB subclass","22023");
assert.deepEqual({
 cp:sql("SELECT md5(to_jsonb(x)::text) FROM public.character_progression x WHERE character_id="+quote(champion.data)),
 sheet:sql("SELECT md5(to_jsonb(x)::text) FROM public.character_sheets x WHERE character_id="+quote(champion.data)),
 equipment:sql("SELECT md5(coalesce(string_agg(md5(to_jsonb(x)::text),'|' ORDER BY x.id::text),'')) FROM public.inventory_items x WHERE owner_type='character' AND owner_id="+quote(champion.data))
},originalState,"unchanged nonce must not re-run original trigger or alter CP/CS/gear");
console.log("PASS C34-T4-05: signed immutable-nonce replay inert; changed subclass source rejected without CP/CS/gear drift");

await rejectSubclass(makeSubclass(randomUUID(),"Purple Dragon","XPHB"),
 /The selected subclass Purple Dragon is not available for the fighter class/i);
await rejectSubclass(makeSubclass(randomUUID(),"Champion","TCE"),
 /The selected subclass Champion is not available for the fighter class/i);
console.log("PASS C34-T4-06: original source rejects unknown/incorrect-source subclasses atomically");

const legacyChampion=await createSubclass(makeSubclass(randomUUID(),"Champion","PHB"));
assert.ifError(legacyChampion.error);
assert.equal(sql("SELECT subclass_source FROM public.character_progression WHERE character_id="+quote(legacyChampion.data)),"PHB");
const battleMaster=await createSubclass(makeSubclass(randomUUID(),"Battle Master","XPHB"));
assert.ifError(battleMaster.error);
assert.equal(sql("SELECT subclass_name FROM public.character_progression WHERE character_id="+quote(battleMaster.data)),
 "Battle Master");
assert.equal(sql("SELECT subclass_source FROM public.character_progression WHERE character_id="+quote(battleMaster.data)),
 "XPHB");
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(battleMaster.data)),1);
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),
 "ORIGINAL_NONEMPTY","legacy account sheet must remain untouched by subclass source");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),
 "C34_GM_SECRET_STAYS_PRIVATE");
console.log("PASS C34-T4-07: explicit source-qualified PHB Champion and XPHB Battle Master recognized by original handler; maneuvers NOT included");
console.log("C34 T4 PASS: 13/31 original triggers plus 2 held privacy; 16 progression and 2 world-map originals unstaged, runtime/browser parity NOT claimed");


// T5 — source-exact original deferred Forge progression-authority validator,
// after all signed T1-T4 tests. Uses a small original-source-qualified feat
// catalog and view; not full feat acquisition/materialization or production ACL.
sqlFile("scripts/integration/c34/c34_original_deferred_progression_authority_pg17.sql");
assert.equal(one("pg_trigger",
  "tgname='character_progression_validate_player_forge_authority_v1' AND NOT tgisinternal AND tgenabled='O'"),1);
assert.equal(Number(sql(
 "SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' "+
 "AND c.relname IN ('character_progression','character_sheets','characters','inventory_items')")),16);
const authorityTrigger=sql("SELECT pg_get_triggerdef(t.oid,true) FROM pg_trigger t "+
 "WHERE t.tgrelid='public.character_progression'::regclass "+
 "AND t.tgname='character_progression_validate_player_forge_authority_v1'");
assert.match(authorityTrigger,/AFTER INSERT OR UPDATE OF class_id, class_level/);
assert.match(authorityTrigger,/DEFERRABLE INITIALLY DEFERRED/);
assert.equal(sql("SELECT md5(pg_get_functiondef('private.validate_player_forge_authority_payload_v1()'::regprocedure))"),
 "48006f8db76e9b32c96fcd2b6a4b3080");
console.log("PASS C34-T5-01: 14 original/31 + 2 held NPC privacy, exact live deferred authority event and source fingerprints");

const sourceAuthority=(nonce)=>{
 const base=makeSubclass(nonce,null,null,1);
 return {
  ...base,name:"C34 T5 source authority "+nonce.slice(0,8),
  sheet:{
   ...base.sheet,meta:{backgroundSource:"XPHB",speciesKey:"Elf"},
   featGrantInstances:[{
    instanceId:"c34-t5-origin-lucky",optionId:"00000000-0000-0000-0000-000000009154",
    name:"Lucky",source:"XPHB",optionType:"feat",acquisitionLevel:1,
    choices:{},fixedEffects:[]
   }],
   feats:["Lucky"],
   classFeatureChoices:{
    fightingStyle:{
     kind:"fighting-style",count:1,level:1,label:"Fighting Style",
     selections:[{name:"Defense",key:"defense",source:"XPHB"}]
    }
   },
   classFeatureChoiceSummary:[{
    groupId:"fightingStyle",key:"defense",name:"Defense",source:"XPHB"
   }]
  }
 };
};
async function rejectAuthority(payload,origin) {
 const beforeInventory=Number(sql("SELECT count(*) FROM public.inventory_items"));
 const result=await createSubclass(payload);
 assert.ok(result.error,"Original deferred authority must reject: "+origin);
 assert.match(result.error.message,origin);
 assert.equal(one("public.characters","creation_request_id="+quote(payload.creation_request_id)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(payload.creation_request_id)),0);
 assert.equal(Number(sql("SELECT count(*) FROM public.inventory_items")),beforeInventory,
  "original deferred authority rejection cannot leave starting equipment behind");
 return result;
}
const authorityNonce=randomUUID(),goodAuthority=sourceAuthority(authorityNonce);
const authoritative=await createSubclass(goodAuthority);
assert.ifError(authoritative.error);
assert.match(authoritative.data,/^[a-f0-9-]{36}$/i);
assert.equal(sql("SELECT sheet->'feats'->>0 FROM public.character_sheets "+
 "WHERE character_id="+quote(authoritative.data)),"Lucky");
assert.equal(sql("SELECT sheet#>>'{classFeatureChoices,fightingStyle,selections,0,name}' "+
 "FROM public.character_sheets WHERE character_id="+quote(authoritative.data)),"Defense");
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(authoritative.data)),1);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(authorityNonce)),1);
console.log("PASS C34-T5-02: signed original v3 accepts canonical XPHB Lucky feat instance and Defense style under deferred authority");

const beforeReplay={
 cp:sql("SELECT md5(to_jsonb(x)::text) FROM public.character_progression x WHERE character_id="+quote(authoritative.data)),
 sheet:sql("SELECT md5(to_jsonb(x)::text) FROM public.character_sheets x WHERE character_id="+quote(authoritative.data)),
 items:sql("SELECT md5(coalesce(string_agg(to_jsonb(x)::text,'|' ORDER BY x.id::text),'')) FROM public.inventory_items x WHERE owner_type='character' AND owner_id="+quote(authoritative.data))
};
const retryAuthority=await createSubclass(goodAuthority);
assert.ifError(retryAuthority.error);
assert.equal(retryAuthority.data,authoritative.data);
const changedAuthority=JSON.parse(JSON.stringify(goodAuthority));
changedAuthority.sheet.feats=["Unapproved Feat"];
const changedResult=await createSubclass(changedAuthority);
rejected(changedResult,"tampered feat summary same immutable nonce","22023");
assert.deepEqual({
 cp:sql("SELECT md5(to_jsonb(x)::text) FROM public.character_progression x WHERE character_id="+quote(authoritative.data)),
 sheet:sql("SELECT md5(to_jsonb(x)::text) FROM public.character_sheets x WHERE character_id="+quote(authoritative.data)),
 items:sql("SELECT md5(coalesce(string_agg(to_jsonb(x)::text,'|' ORDER BY x.id::text),'')) FROM public.inventory_items x WHERE owner_type='character' AND owner_id="+quote(authoritative.data))
},beforeReplay,"canonical progression, sheet and gear cannot mutate on retry");
console.log("PASS C34-T5-03: original v3 nonce replay remains inert; changed feat source intent denied without CP/CS/gear drift");

const mismatchedFeat=sourceAuthority(randomUUID());
mismatchedFeat.sheet.featGrantInstances=[];
await rejectAuthority(mismatchedFeat,/feats must exactly match their validated source-owned feat grants/i);
const missingGrantId=sourceAuthority(randomUUID());
delete missingGrantId.sheet.featGrantInstances[0].instanceId;
await rejectAuthority(missingGrantId,/requires an instanceId/i);
console.log("PASS C34-T5-04: original deferred feat summary and source-original canonical instanceId checks roll back character/nonce/equipment");

const invalidStylePayload=sourceAuthority(randomUUID());
invalidStylePayload.sheet.classFeatureChoices.fightingStyle.selections[0].name="Impossible Style";
invalidStylePayload.sheet.classFeatureChoiceSummary[0].name="Impossible Style";
await rejectAuthority(invalidStylePayload,/not valid for this class, subclass, source, or level/i);
const incorrectSourceFeat=sourceAuthority(randomUUID());
incorrectSourceFeat.sheet.featGrantInstances[0].source="PHB";
await rejectAuthority(incorrectSourceFeat,/does not match its canonical option source/i);
console.log("PASS C34-T5-05: preferred XPHB feat style rejects nonexistent option; grant source mismatch rejects without nonce/gear");

const fakeSpellSummary=sourceAuthority(randomUUID());
fakeSpellSummary.sheet.featGrantInstances=[];
fakeSpellSummary.sheet.feats=[];
fakeSpellSummary.sheet.classFeatureChoices={};
fakeSpellSummary.sheet.classFeatureChoiceSummary=[];
fakeSpellSummary.sheet.spells=["Fire Bolt"];
await rejectAuthority(fakeSpellSummary,/sheet spell summary must exactly match its validated starting spell assignments/i);
console.log("PASS C34-T5-06: original deferred spell-summary authority rejects spoofed Fighter class spell without source grant");

const concurrentAuthority=sourceAuthority(randomUUID());
const pair=await Promise.all([createSubclass(concurrentAuthority),createSubclass(concurrentAuthority)]);
for(const response of pair)assert.ifError(response.error);
assert.equal(pair[0].data,pair[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(concurrentAuthority.creation_request_id)),1);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(concurrentAuthority.creation_request_id)),1);
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(pair[0].data)),1);
console.log("PASS C34-T5-07: two real signed concurrent source-feat requests serialize to one nonce, character and equipment");

assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),
 "ORIGINAL_NONEMPTY","legacy nonempty account sheet remains immutable after deferred authority tests");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),
 "C34_GM_SECRET_STAYS_PRIVATE","original GM secret must remain unchanged by T5");
assert.equal(sql("SELECT count(*) FROM public.character_stock"),"1",
 "merchant stock unchanged after all T5 authority/rollback/retry checks");
console.log("PASS C34-T5-08: original historical sheet, GM Secret and merchant stock preserved; no world-map movement triggers installed");
console.log("C34 T5 SOURCE-FAITHFUL SIGNED SUBSET PASS: 14/31 originals + 2 proposed NPC privacy; remaining 15 progression and 2 world-map originals held");


// T6: unchanged #324 original immediate feat instance/grant persistence after
// the T5 original deferred canonical authority validator. Original specialized
// grant hooks co-reside, but only the Lucky source family is exercised here.
sqlFile("scripts/integration/c34/c34_original_feat_grant_materializer_pg17.sql");
assert.equal(one("pg_trigger","tgname='character_progression_materialize_player_forge_feat_instances_v' "+
 "AND NOT tgisinternal AND tgenabled='O'"),1);
assert.equal(Number(sql(
 "SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND "+
 "c.relname IN ('character_progression','character_sheets','characters','inventory_items')")),17);
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT tgisinternal AND tgenabled='O' "+
 "AND c.relname IN ('character_option_grant_instances','character_option_grants')")),5);
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_feat_instances_v1()'::regprocedure))"),
 "c27c4181a51cfd018bbb8244e9931550");
console.log("PASS C34-T6-01: original 15/31 plus two HELD NPC privacy; all five exact source-original grant-table triggers co-resident");

const grantNonce=randomUUID(),grantPayload=sourceAuthority(grantNonce);
grantPayload.sheet.featGrantInstances[0].acquisitionOwnerType="background";
grantPayload.sheet.featGrantInstances[0].acquisitionOwnerKey="soldier-xphb";
grantPayload.sheet.featGrantInstances[0].acquisitionLabel="Soldier background";
const grantResult=await createSubclass(grantPayload);
assert.ifError(grantResult.error);
const grantCharacterId=grantResult.data;
assert.equal(one("public.character_option_grant_instances","character_id="+quote(grantCharacterId)),1);
assert.equal(one("public.character_option_grants","character_id="+quote(grantCharacterId)),1);
const grantRow=JSON.parse(sql("SELECT jsonb_build_object("+
 "'option_id',option_id,'option_name',option_name,'option_type',option_type,"+
 "'option_source',option_source,'instance_key',instance_key,"+
 "'owner_type',acquisition_owner_type,'owner_key',acquisition_owner_key,"+
 "'owner_label',acquisition_label,'acquisition_level',acquisition_level,"+
 "'repeatable',repeatable,'choices',choices,'effects',effects,"+
 "'fixed_spell_tokens',fixed_spell_tokens,'granted_by',granted_by) "+
 "FROM public.character_option_grant_instances WHERE character_id="+quote(grantCharacterId)));
assert.equal(grantRow.option_id,"00000000-0000-0000-0000-000000009154");
assert.equal(grantRow.option_name,"Lucky");
assert.equal(grantRow.option_source,"XPHB");
assert.equal(grantRow.option_type,"feat");
assert.equal(grantRow.instance_key,"c34-t5-origin-lucky");
assert.equal(grantRow.owner_type,"background");
assert.equal(grantRow.owner_key,"soldier-xphb");
assert.equal(grantRow.owner_label,"Soldier background");
assert.equal(grantRow.acquisition_level,1);
assert.equal(grantRow.repeatable,false);
assert.deepEqual(grantRow.choices,{});
assert.deepEqual(grantRow.effects,[]);
assert.deepEqual(grantRow.fixed_spell_tokens,[]);
assert.equal(sql("SELECT option_id::text FROM public.character_option_grants WHERE character_id="+quote(grantCharacterId)),
 "00000000-0000-0000-0000-000000009154");
assert.equal(sql("SELECT created_by::text FROM public.character_progression WHERE character_id="+quote(grantCharacterId)),
 holder.id,"original source-record owner should be signed creator on completed progression");
if(grantRow.granted_by===null){
 console.log("SOURCE GAP C34-T6-02: original AFTER INSERT materializer inserted grant_instance.granted_by=NULL while canonical progression.created_by is signed creator; must assess original #324 grant-provenance repair before release");
}else assert.equal(grantRow.granted_by,holder.id,
 "source recorded creator provenance must never be another actor");
const aggregateActor=sql("SELECT coalesce(granted_by::text,'') FROM public.character_option_grants "+
 "WHERE character_id="+quote(grantCharacterId));
assert.ok(aggregateActor===""||aggregateActor===holder.id,
 "aggregate grant provenance must be NULL or the verified creator, never another actor");
if(aggregateActor==="") console.log("SOURCE GAP C34-T6-02: original immediate aggregate grant has NULL granted_by despite signed creator");
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(grantCharacterId)),1);
console.log("PASS C34-T6-02: signed source-qualified Lucky persists one canonical instance AND aggregate feat grant, preserving actor-provenance gap as explicit HOLD");

const hashRows=(table,where)=>sql(
 "SELECT md5(coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.id)::text FROM "+
 table+" x WHERE "+where+"),'[]'))");
const grantWhere="character_id="+quote(grantCharacterId);
const grantBefore={
 instance:hashRows("public.character_option_grant_instances",grantWhere),
 aggregate:hashRows("public.character_option_grants",grantWhere),
 equipment:hashRows("public.inventory_items","owner_type='character' AND owner_id="+quote(grantCharacterId))
};
const idemGrant=await createSubclass(grantPayload);
assert.ifError(idemGrant.error);
assert.equal(idemGrant.data,grantCharacterId);
assert.deepEqual({
 instance:hashRows("public.character_option_grant_instances",grantWhere),
 aggregate:hashRows("public.character_option_grants",grantWhere),
 equipment:hashRows("public.inventory_items","owner_type='character' AND owner_id="+quote(grantCharacterId))
},grantBefore,"original source-owned grant, aggregate and gear immutable on identical nonce retry");
const changedOwner=JSON.parse(JSON.stringify(grantPayload));
changedOwner.sheet.featGrantInstances[0].acquisitionOwnerKey="forged-other-background";
rejected(await createSubclass(changedOwner),"same nonce changed feat ownership", "22023");
assert.equal(sql("SELECT acquisition_owner_key FROM public.character_option_grant_instances "+
 "WHERE character_id="+quote(grantCharacterId)),"soldier-xphb");
console.log("PASS C34-T6-03: grant instance, aggregate grant and gear immutable under identical/changed nonce replay");

const grantCounts=()=>({
 chars:Number(sql("SELECT count(*) FROM public.characters")),
 nonce:Number(sql("SELECT count(*) FROM private.player_creation_intent_reservations_v1")),
 instances:Number(sql("SELECT count(*) FROM public.character_option_grant_instances")),
 aggregate:Number(sql("SELECT count(*) FROM public.character_option_grants")),
 equipment:Number(sql("SELECT count(*) FROM public.inventory_items"))
});
async function rejectedGrant(payload,rx,code){
 const before=grantCounts(),result=await createSubclass(payload);
 assert.ok(result.error,"C34 T6 expected source denial");
 if(rx)assert.match(result.error.message,rx);
 if(code)assert.equal(result.error.code,code);
 assert.deepEqual(grantCounts(),before,"rejected signed original grant must rollback char/nonce/GI/grant/inventory");
 assert.equal(one("public.characters","creation_request_id="+quote(payload.creation_request_id)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(payload.creation_request_id)),0);
 return result.error;
}
const duplicateGrant=sourceAuthority(randomUUID());
duplicateGrant.sheet.featGrantInstances.push({...duplicateGrant.sheet.featGrantInstances[0]});
await rejectedGrant(duplicateGrant,/Duplicate feat or boon grant instance/i);
const nonRepeatable=sourceAuthority(randomUUID());
nonRepeatable.sheet.featGrantInstances.push({
 ...nonRepeatable.sheet.featGrantInstances[0],instanceId:"c34-t6-different-instance-key"
});
await rejectedGrant(nonRepeatable,/not repeatable/i);
console.log("PASS C34-T6-04: original grant duplicate instance and nonrepeatable Lucky violations roll back ALL resources");

const malformedTokens=sourceAuthority(randomUUID());
malformedTokens.sheet.featGrantInstances[0].fixedSpellTokens={forged:true};
await rejectedGrant(malformedTokens,/check constraint|character_option_grant_instances_fixed_spell_tokens_check/i,"23514");
console.log("PASS C34-T6-05: original grant-instance fixed_spell_tokens array CHECK rejects object and atomically rolls back");

const unauthorizedGrant=await holder.client.from("character_option_grant_instances")
 .insert({
  character_id:grantCharacterId,
  option_id:"00000000-0000-0000-0000-000000009154",
  option_name:"Lucky",instance_key:"c34-t6-manual-forgery"
 }).select("id");
assert.ok(unauthorizedGrant.error,"signed-in creator cannot manually mint source-owned feat instance");
const unauthorizedAggregate=await holder.client.from("character_option_grants")
 .insert({character_id:grantCharacterId,option_id:"00000000-0000-0000-0000-000000009154"})
 .select("id");
assert.ok(unauthorizedAggregate.error,"signed-in creator cannot manually mint aggregate feat grant");
const unauthorizedAnon=await makeClient().from("character_option_grant_instances")
 .select("id").eq("character_id",grantCharacterId);
assert.ok(unauthorizedAnon.error,"anonymous token cannot directly read private canonical grant table");
assert.equal(one("public.character_option_grant_instances","character_id="+quote(grantCharacterId)),1);
console.log("PASS C34-T6-06: source-original two grant tables deny authenticated direct writes and anonymous reads without weakening creation RPC");

const racingGrant=sourceAuthority(randomUUID());
const twins=await Promise.all([createSubclass(racingGrant),createSubclass(racingGrant)]);
for(const x of twins)assert.ifError(x.error);
assert.equal(twins[0].data,twins[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(racingGrant.creation_request_id)),1);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(twins[0].data)),1);
assert.equal(one("public.character_option_grants","character_id="+quote(twins[0].data)),1);
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(twins[0].data)),1);
console.log("PASS C34-T6-07: concurrent real signed identical nonce mints exactly one source instance, aggregate feat, character and equipment");

const otherGrantPayload=sourceAuthority(randomUUID());
const independentGrant=await createSubclass(otherGrantPayload);
assert.ifError(independentGrant.error);
assert.notEqual(independentGrant.data,grantCharacterId);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(independentGrant.data)),1);
assert.equal(one("public.character_option_grants","character_id="+quote(independentGrant.data)),1);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(grantCharacterId)),1);
const noFeatPayload=makeSubclass(randomUUID(),null,null,1);
const noFeat=await createSubclass(noFeatPayload);
assert.ifError(noFeat.error);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(noFeat.data)),0);
assert.equal(one("public.character_option_grants","character_id="+quote(noFeat.data)),0);
console.log("PASS C34-T6-08: original grant materializer isolates characters and creates no ghost grants without source feat intent");

assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),
 "ORIGINAL_NONEMPTY","T6 cannot rewrite frozen historical account sheet");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),
 "C34_GM_SECRET_STAYS_PRIVATE","T6 must not reveal or overwrite GM Secret");
console.log("C34 T6 SIGNED SOURCE-ORIGINAL FEAT GRANTS PASS: 15/31 original Forge triggers + 2 HELD privacy + 5 downstream grant triggers; actor attribution potential SOURCE GAP explicitly held; 14 progression and 2 movement originals not installed");


// T7: source-original held #324 verified progression creator seed candidate.
// RED baseline is from the original T6 completed signed Forge and must be
// observed on BOTH canonical grant tables BEFORE the candidate is installed.
assert.equal(sql("SELECT granted_by IS NULL FROM public.character_option_grant_instances "+
 "WHERE character_id="+quote(grantCharacterId)),"t","T7 requires original grant instance NULL creator RED");
assert.equal(sql("SELECT granted_by IS NULL FROM public.character_option_grants "+
 "WHERE character_id="+quote(grantCharacterId)),"t","T7 requires original aggregate grant NULL creator RED");
assert.equal(sql("SELECT created_by::text FROM public.character_progression "+
 "WHERE character_id="+quote(grantCharacterId)),holder.id);
const redInstanceFingerprint=hashRows("public.character_option_grant_instances",grantWhere);
const redAggregateFingerprint=hashRows("public.character_option_grants",grantWhere);
const oldAttributionCount=one("private.character_creator_attribution",
 "character_id="+quote(grantCharacterId));
assert.equal(oldAttributionCount,1,"original creator attribution already exists for T6 historical test");
console.log("PASS C34-T7-RED01: both source-original prior grant tables really hold NULL granted_by, even though finished original progression identifies signed creator");

sqlFile("scripts/integration/c34/c34_original_verified_creator_seed_pg17.sql");
assert.equal(one("pg_trigger",
 "tgname='character_progression_seed_verified_forge_creator_v1' "+
 "AND NOT tgisinternal AND tgenabled='O'"),1);
assert.equal(Number(sql(
 "SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND "+
 "c.relname IN ('character_progression','character_sheets','characters','inventory_items')")),18);
assert.equal(sql("SELECT has_function_privilege('authenticated',"+
 "'private.seed_verified_forge_progression_creator_v1()','EXECUTE')"),"f",
 "verified creator seed must not be a callable client RPC");
assert.equal(sql("SELECT has_function_privilege('anon',"+
 "'private.seed_verified_forge_progression_creator_v1()','EXECUTE')"),"f");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_feat_instances_v1()'::regprocedure))"),
 "c27c4181a51cfd018bbb8244e9931550","original immediate grant materializer stays untouched");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.sync_character_progression_from_sheet_v1()'::regprocedure))"),
 "bb1a3a2d1600ce33cd4fcadac5e0f3a9","original sheet sync stays untouched");
console.log("PASS C34-T7-GREEN01: exact held #324 local-only BEFORE INSERT creator seed installed after RED; original handlers and private ACL unchanged");

const freshAttributionPayload=JSON.parse(JSON.stringify(grantPayload));
freshAttributionPayload.creation_request_id=randomUUID();
freshAttributionPayload.name="C34 T7 attributed v3 "+freshAttributionPayload.creation_request_id.slice(0,8);
const actorGrant=await createSubclass(freshAttributionPayload);
assert.ifError(actorGrant.error);
const actorGrantId=actorGrant.data;
assert.equal(sql("SELECT created_by::text FROM public.character_progression WHERE character_id="+quote(actorGrantId)),holder.id);
assert.equal(sql("SELECT creator_user_id::text FROM private.character_creator_attribution WHERE character_id="+quote(actorGrantId)),holder.id);
for(const table of ["public.character_option_grant_instances","public.character_option_grants"]){
 assert.equal(sql("SELECT granted_by::text FROM "+table+" WHERE character_id="+quote(actorGrantId)),holder.id,
   "new original "+table+" grant must be attributed to signed actor before immediate AFTER INSERT");
 assert.equal(one(table,"character_id="+quote(actorGrantId)),1);
}
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(actorGrantId)),1);
console.log("PASS C34-T7-GREEN02: signed original v3 character receives one source-owned instance+aggregate feat with verified creator in BOTH grants");

assert.equal(hashRows("public.character_option_grant_instances",grantWhere),redInstanceFingerprint,
 "T7 MUST NOT backfill legacy instance grant or rewrite historical row hashes");
assert.equal(hashRows("public.character_option_grants",grantWhere),redAggregateFingerprint,
 "T7 MUST NOT backfill legacy aggregate grant or rewrite historical row hashes");
assert.equal(sql("SELECT granted_by IS NULL FROM public.character_option_grant_instances "+
 "WHERE character_id="+quote(grantCharacterId)),"t");
assert.equal(sql("SELECT granted_by IS NULL FROM public.character_option_grants "+
 "WHERE character_id="+quote(grantCharacterId)),"t");
console.log("PASS C34-T7-GREEN03: historical NULL grants and their complete row hashes unchanged after prospective-only seed");

const attributedWhere="character_id="+quote(actorGrantId);
const attributedBefore={
 instance:hashRows("public.character_option_grant_instances",attributedWhere),
 aggregate:hashRows("public.character_option_grants",attributedWhere),
 gear:hashRows("public.inventory_items","owner_type='character' AND owner_id="+quote(actorGrantId))
};
const sameActorGrant=await createSubclass(freshAttributionPayload);
assert.ifError(sameActorGrant.error);
assert.equal(sameActorGrant.data,actorGrantId);
const spoofedSameNonce=JSON.parse(JSON.stringify(freshAttributionPayload));
spoofedSameNonce.sheet.featGrantInstances[0].acquisitionOwnerKey="nonce-tamper";
rejected(await createSubclass(spoofedSameNonce),"attributed grant nonce ownership tamper","22023");
assert.deepEqual({
 instance:hashRows("public.character_option_grant_instances",attributedWhere),
 aggregate:hashRows("public.character_option_grants",attributedWhere),
 gear:hashRows("public.inventory_items","owner_type='character' AND owner_id="+quote(actorGrantId))
},attributedBefore);
console.log("PASS C34-T7-GREEN04: signed source-attributed grant and gear hashes identical on retry; changed owner nonce blocked");

const v2actor=await signed("v2-no-nonce");
const v2NoNonce=sourceAuthority(randomUUID());
v2NoNonce.name="C34 T7 v2 fresh no nonce "+randomUUID().slice(0,8);
delete v2NoNonce.creation_request_id;
const v2created=await rpc(v2actor,"create_player_character_v2",{
 p_payload:v2NoNonce,p_spell_choices:[]
});
assert.ifError(v2created.error);
assert.equal(sql("SELECT creation_request_id IS NULL FROM public.characters WHERE id="+quote(v2created.data)),"t");
assert.equal(sql("SELECT creator_user_id::text FROM private.character_creator_attribution WHERE character_id="+quote(v2created.data)),v2actor.id);
assert.equal(sql("SELECT created_by::text FROM public.character_progression WHERE character_id="+quote(v2created.data)),v2actor.id);
for(const table of ["public.character_option_grant_instances","public.character_option_grants"])
 assert.equal(sql("SELECT granted_by::text FROM "+table+" WHERE character_id="+quote(v2created.data)),v2actor.id);
console.log("PASS C34-T7-GREEN05: separate signed original direct-v2 no-nonce creation binds same-transaction creator to BOTH source grants");

const outsiderNonce=randomUUID();
const outsiderPayload=sourceAuthority(outsiderNonce);
outsiderPayload.name="C34 T7 other real actor "+outsiderNonce.slice(0,8);
outsiderPayload.created_by=holder.id;
outsiderPayload.sheet.meta.creator="forged_client_identity";
const otherActor=await rpc(outsider,"create_player_character_v3",{
 p_payload:outsiderPayload,p_spell_choices:[],p_magic_selections:[]
});
assert.ifError(otherActor.error);
assert.notEqual(otherActor.data,actorGrantId);
assert.equal(sql("SELECT created_by::text FROM public.character_progression WHERE character_id="+quote(otherActor.data)),outsider.id);
assert.equal(sql("SELECT creator_user_id::text FROM private.character_creator_attribution WHERE character_id="+quote(otherActor.data)),outsider.id);
for(const table of ["public.character_option_grant_instances","public.character_option_grants"])
 assert.equal(sql("SELECT granted_by::text FROM "+table+" WHERE character_id="+quote(otherActor.data)),outsider.id);
console.log("PASS C34-T7-GREEN06: independent signed identity overrides spoofed client metadata; no cross-actor grant attribution");

const attributedRace=JSON.parse(JSON.stringify(freshAttributionPayload));
attributedRace.creation_request_id=randomUUID();
attributedRace.name="C34 T7 same nonce race "+attributedRace.creation_request_id.slice(0,8);
const race=await Promise.all([createSubclass(attributedRace),createSubclass(attributedRace)]);
for(const resp of race)assert.ifError(resp.error);
assert.equal(race[0].data,race[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(attributedRace.creation_request_id)),1);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(attributedRace.creation_request_id)),1);
for(const table of ["public.character_option_grant_instances","public.character_option_grants"]){
 assert.equal(one(table,"character_id="+quote(race[0].data)),1);
 assert.equal(sql("SELECT granted_by::text FROM "+table+" WHERE character_id="+quote(race[0].data)),holder.id);
}
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(race[0].data)),1);
console.log("PASS C34-T7-GREEN07: simultaneous JWT same nonce results in one correctly-attributed character, both grants and gear");

const malformedAfterSeed=sourceAuthority(randomUUID());
malformedAfterSeed.name="C34 T7 malformed after verified actor "+randomUUID().slice(0,8);
malformedAfterSeed.sheet.featGrantInstances[0].fixedSpellTokens={invalid:true};
const beforeFailed=grantCounts();
const beforeAttribution=Number(sql("SELECT count(*) FROM private.character_creator_attribution"));
const failedAfterSeed=await createSubclass(malformedAfterSeed);
rejected(failedAfterSeed,"malformed source grant after original creator seed","23514");
assert.deepEqual(grantCounts(),beforeFailed,"creator seed failure must rollback all original Forge data");
assert.equal(Number(sql("SELECT count(*) FROM private.character_creator_attribution")),beforeAttribution,
 "same-transaction creator record must rollback with rejected source grant");
assert.equal(one("public.characters","creation_request_id="+quote(malformedAfterSeed.creation_request_id)),0);
console.log("PASS C34-T7-GREEN08: invalid source after verified creator seed rolls back attribution/character/nonce/grants/equipment");

const gmNonce=randomUUID();
const gmOriginal=await rpc(admin,"create_character_v1",{
 p_payload:{
  name:"C34 T7 original GM NPC "+gmNonce.slice(0,8),kind:"npc",
  creation_request_id:gmNonce,
  sheet:{classKey:"fighter",level:1,notes:"admin npc, not player Forge",meta:{creator:"gm-admin"}}
 }
});
assert.ifError(gmOriginal.error);
assert.equal(one("public.characters","id="+quote(gmOriginal.data)),1);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(gmOriginal.data)),0);
assert.equal(one("public.character_option_grants","character_id="+quote(gmOriginal.data)),0);
assert.equal(sql("SELECT creator_user_id::text FROM private.character_creator_attribution WHERE character_id="+quote(gmOriginal.data)),admin.id);
const gmProgression=sql("SELECT count(*) FROM public.character_progression WHERE character_id="+quote(gmOriginal.data));
if(gmProgression==="1")assert.equal(
 sql("SELECT coalesce(created_by::text,'<null>') FROM public.character_progression WHERE character_id="+quote(gmOriginal.data)),
 "<null>","Admin NPC direct sheet must not gain forged player Forge creator seed");
console.log("PASS C34-T7-GREEN09: original GM Admin NPC creation remains separate; no player feat-grant or false player-Forge provenance");

const forgedDirect=await holder.client.from("character_option_grant_instances")
 .insert({character_id:actorGrantId,option_name:"Lucky",instance_key:"t7-user-forged"})
 .select("id");
assert.ok(forgedDirect.error,"creator seed cannot open canonical grant INSERT to direct caller");
const forgedAggregate=await outsider.client.from("character_option_grants")
 .insert({character_id:actorGrantId,option_id:"00000000-0000-0000-0000-000000009154"})
 .select("id");
assert.ok(forgedAggregate.error,"other actor cannot grant option to someone else's character");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),
 "C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),
 "ORIGINAL_NONEMPTY","older nonempty holder account sheet not altered by T7");
console.log("PASS C34-T7-GREEN10: direct authenticated grants still denied, GM secrets and historical nonempty account sheet preserved");
console.log("C34 T7 SIGNED RED->GREEN PASS: original #324 verified creator BEFORE INSERT, original 15/31+2 held privacy+1 held attribution +5 downstream grant hooks; historical NULL grants untouched; NOT merge/production acceptance");

// T8: Source-exact ORIGINAL deferred starting magic summary validator.
// Existing T5 validates sheet.spells (display names); T8 separately validates
// sheet.startingMagicSelections (canonical spell ID/source/prepared). Keep the
// T5 display summary correct to isolate T8 RED without bypassing T5.
// All T1–T7 have run BEFORE this point.
// Composite-key-safe deterministic row digest: sheets/progression/spells do
// not all have a column named id, unlike the older grant/inventory helper.
const t8RowHash=(table,where)=>sql("SELECT md5(coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY to_jsonb(x)::text)::text FROM "+table+" x WHERE "+where+"),'[]'))");
const t8Fire="00000000-0000-0000-0000-000000000901";
const t8Ray="00000000-0000-0000-0000-000000000902";
const t8Magic=[{spell_id:t8Fire,source_type:"class",access_type:"class-list",prepared:true}];
const t8Summary=(spell=t8Fire,prepared=true)=>[{spell_id:spell,source_type:"class",source_key:"wizard",prepared}];
const t8Payload=(nonce,summary)=>({
 creation_request_id:nonce,name:"T8 signed Wizard "+nonce.slice(0,8),
 sheet:{...validSheet,classKey:"wizard",spells:["Fire Bolt"],startingMagicSelections:summary,
  startingEquipmentSelections:{...validSheet.startingEquipmentSelections}}
});
const t8Rpc=(payload)=>rpc(holder,"create_player_character_v3",{
 p_payload:payload,p_spell_choices:[],p_magic_selections:t8Magic
});
const t8RedNonce=randomUUID(),t8RedPayload=t8Payload(t8RedNonce,[]);
const t8Red=await t8Rpc(t8RedPayload);
assert.ifError(t8Red.error);
assert.equal(one("public.character_spells","character_id="+quote(t8Red.data)+
 " AND coalesce((raw_payload->>'startingMagic')::boolean,false)"),1);
assert.equal(sql("SELECT jsonb_array_length(sheet->'startingMagicSelections')::text FROM public.character_sheets WHERE character_id="+quote(t8Red.data)),"0");
const t8RedHashes={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t8Red.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t8Red.data))
};
console.log("PASS T8 RED: genuine signed original v3 accepts a blank spell summary but materializes one cantrip without original deferred validator");
sqlFile("scripts/integration/c34/c34_original_starting_magic_exactness_pg17.sql");
assert.equal(one("pg_trigger","tgname='character_progression_validate_player_forge_starting_magic_exac' AND NOT tgisinternal AND tgenabled='O'"),1);
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),19);
assert.equal(sql("SELECT md5(pg_get_functiondef('private.validate_player_forge_starting_magic_exactness_v1()'::regprocedure))"),
 "ba645ad0f2c17addad0b40e0602c2ac8");
// Preserve actual original function grants. On production PUBLIC defaults grant
// EXECUTE to anon/auth, but private schema is not a public API exposure.
assert.equal(sql("SELECT has_function_privilege('anon',"+
 "'private.validate_player_forge_starting_magic_exactness_v1()','EXECUTE')"),"t");
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t8Red.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t8Red.data))
},t8RedHashes,"original T8 must never retroactively rewrite pre-existing mismatched records");
console.log("PASS T8-01: original deferred MD5/timing and 16/31 staged, no old records backfilled");
const t8GoodPayload=t8Payload(randomUUID(),t8Summary());
const t8Good=await t8Rpc(t8GoodPayload);
assert.ifError(t8Good.error);
assert.equal(one("public.character_spells","character_id="+quote(t8Good.data)+
 " AND spell_id="+quote(t8Fire)+" AND source_key='wizard' "+
 " AND prepared AND coalesce((raw_payload->>'startingMagic')::boolean,false)"),1);
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(t8Good.data)),0,
 "reduced original fixture has no Wizard starting gear package; must not invent equipment");
const t8GoodHashes={
 progression:t8RowHash("public.character_progression","character_id="+quote(t8Good.data)),
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t8Good.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t8Good.data)),
 gear:t8RowHash("public.inventory_items","owner_type='character' AND owner_id="+quote(t8Good.data))
};
console.log("PASS T8-02: real JWT Wizard v3 creates source-qualified Fire Bolt; reduced catalog correctly has no Wizard gear package");
const t8Replay=await t8Rpc(t8GoodPayload);
assert.ifError(t8Replay.error);
assert.equal(t8Replay.data,t8Good.data);
assert.deepEqual({
 progression:t8RowHash("public.character_progression","character_id="+quote(t8Good.data)),
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t8Good.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t8Good.data)),
 gear:t8RowHash("public.inventory_items","owner_type='character' AND owner_id="+quote(t8Good.data))
},t8GoodHashes);
console.log("PASS T8-03: signed same-nonce replay is byte-identical across character authority and gear");
async function t8Negative(summary,message){
 const nonce=randomUUID(),before=grantCounts();
 const result=await t8Rpc(t8Payload(nonce,summary));
 rejected(result,"original deferred T8 signed invalid summary");
 assert.match(result.error.message,message);
 assert.equal(one("public.characters","creation_request_id="+quote(nonce)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(nonce)),0);
 assert.deepEqual(grantCounts(),before);
}
await t8Negative([],/Starting magic summary does not match authoritative starting spell rows/);
console.log("PASS T8-04: signed missing-summary COUNT mismatch rolls back character, nonce, grants and gear");
await t8Negative(t8Summary(t8Ray),/Starting magic summary contains a spell\/source\/prepared state that was not materialized/);
await t8Negative(t8Summary(t8Fire,false),/Starting magic summary contains a spell\/source\/prepared state that was not materialized/);
console.log("PASS T8-05: same-count wrong spell and wrong prepared flag rejected by unchanged original handler");
await t8Negative({malformed:true},/startingMagicSelections must be a JSON array/);
console.log("PASS T8-06: wrong JSON sheet shape rejected at deferred commit");
const t8RacePayload=t8Payload(randomUUID(),t8Summary());
const t8Race=await Promise.all([t8Rpc(t8RacePayload),t8Rpc(t8RacePayload)]);
for(const r of t8Race)assert.ifError(r.error);
assert.equal(t8Race[0].data,t8Race[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(t8RacePayload.creation_request_id)),1);
assert.equal(one("public.character_spells","character_id="+quote(t8Race[0].data)),1);
console.log("PASS T8-07: concurrent signed same-nonce Wizard creates one actor and one canonical cantrip");
const t8Fighter=await createSubclass(sourceAuthority(randomUUID()));
assert.ifError(t8Fighter.error);
assert.equal(one("public.character_spells","character_id="+quote(t8Fighter.data)),0);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(t8Fighter.data)),1);
assert.equal(sql("SELECT granted_by::text FROM public.character_option_grant_instances WHERE character_id="+quote(t8Fighter.data)),holder.id);
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),"ORIGINAL_NONEMPTY");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
console.log("PASS T8-08: feat/no-magic Fighter, legacy sheet, GM secret, and world-map trigger exclusion unchanged");
console.log("C34 T8 signed RED->GREEN: 16/31 originals +2 privacy +1 held seed +5 grant hooks; 13 progression/2 world triggers still untested, HOLD main/production");

// T9: the ORIGINAL deferred nested-choice dependency guard from held #324.
// Existing T5 validates Defense/source/class; T9 separately enforces the
// activeWhen parent option. No synthetic Warlock parent is invented.
const t9Payload=(nonce,optionNames=null)=>{
 const payload=sourceAuthority(nonce);
 payload.name="C34 T9 nested source "+nonce.slice(0,8);
 if(optionNames!==null)
  payload.sheet.classFeatureChoices.fightingStyle.activeWhen={optionNames};
 return payload;
};
const t9RedPayload=t9Payload(randomUUID(),["Agonizing Blast"]);
const t9Red=await createSubclass(t9RedPayload);
assert.ifError(t9Red.error);
assert.equal(one("public.characters","creation_request_id="+quote(t9RedPayload.creation_request_id)),1);
assert.equal(sql("SELECT sheet#>>'{classFeatureChoices,fightingStyle,activeWhen,optionNames,0}' FROM public.character_sheets WHERE character_id="+quote(t9Red.data)),"Agonizing Blast");
const t9Old={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t9Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t9Red.data)),
 gear:t8RowHash("public.inventory_items","owner_type='character' AND owner_id="+quote(t9Red.data))
};
console.log("PASS C34-T9-RED01: genuine signed v3 T5-approved Defense choice with activeWhen missing Warlock parent creates BEFORE T9");
sqlFile("scripts/integration/c34/c34_original_nested_choice_dependency_pg17.sql");
assert.equal(one("pg_trigger","tgname='character_progression_validate_player_forge_nested_choices_v1' AND NOT tgisinternal AND tgenabled='O'"),1);
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),20);
assert.equal(sql("SELECT md5(pg_get_functiondef('private.validate_player_forge_nested_choice_payload_v1()'::regprocedure))"),
 "df2861cc76b0b74bb7cd57fbe61c9a05");
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t9Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t9Red.data)),
 gear:t8RowHash("public.inventory_items","owner_type='character' AND owner_id="+quote(t9Red.data))
},t9Old,"T9 must not retroactively mutate RED legacy rows");
console.log("PASS C34-T9-GREEN01: source MD5/deferred exact event, 17/31 original and historical no-backfill");
const t9ValidPayload=t9Payload(randomUUID());
const t9Valid=await createSubclass(t9ValidPayload);
assert.ifError(t9Valid.error);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(t9Valid.data)),1);
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(t9Valid.data)),1);
assert.equal(sql("SELECT created_by::text FROM public.character_progression WHERE character_id="+quote(t9Valid.data)),holder.id);
const t9ValidRows={
 progression:t8RowHash("public.character_progression","character_id="+quote(t9Valid.data)),
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t9Valid.data)),
 grant:t8RowHash("public.character_option_grant_instances","character_id="+quote(t9Valid.data)),
 equipment:t8RowHash("public.inventory_items","owner_type='character' AND owner_id="+quote(t9Valid.data))
};
assert.equal((await createSubclass(t9ValidPayload)).data,t9Valid.data);
assert.deepEqual({
 progression:t8RowHash("public.character_progression","character_id="+quote(t9Valid.data)),
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t9Valid.data)),
 grant:t8RowHash("public.character_option_grant_instances","character_id="+quote(t9Valid.data)),
 equipment:t8RowHash("public.inventory_items","owner_type='character' AND owner_id="+quote(t9Valid.data))
},t9ValidRows,"original signed nonce replay cannot re-run nested authority/feat/gear");
console.log("PASS C34-T9-GREEN02: source-qualified Defense/Lucky Fighter valid and original signed nonce replay inert");
async function t9Reject(names,origin){
 const nonce=randomUUID(),p=t9Payload(nonce,names),before={
  grants:grantCounts(),items:Number(sql("SELECT count(*) FROM public.inventory_items")),
  reservations:Number(sql("SELECT count(*) FROM private.player_creation_intent_reservations_v1"))
 };
 const result=await createSubclass(p);
 rejected(result,"T9 original deferred missing-parent dependency");
 assert.match(result.error.message,origin,"negative must be from original nested handler");
 assert.equal(one("public.characters","creation_request_id="+quote(nonce)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(nonce)),0);
 assert.deepEqual(grantCounts(),before.grants);
 assert.equal(Number(sql("SELECT count(*) FROM public.inventory_items")),before.items);
 assert.equal(Number(sql("SELECT count(*) FROM private.player_creation_intent_reservations_v1")),before.reservations);
}
await t9Reject(["Agonizing Blast"],/Dependent class choice group fightingStyle is active without its required parent option/);
await t9Reject([],/Dependent class choice group fightingStyle is active without its required parent option/);
console.log("PASS C34-T9-GREEN03: missing required parent or empty parent array rejects signed v3 atomically (character/nonce/feat/gear)");
const t9RacePayload=t9Payload(randomUUID());
const t9Race=await Promise.all([createSubclass(t9RacePayload),createSubclass(t9RacePayload)]);
for(const res of t9Race)assert.ifError(res.error);
assert.equal(t9Race[0].data,t9Race[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(t9RacePayload.creation_request_id)),1);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(t9RacePayload.creation_request_id)),1);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(t9Race[0].data)),1);
console.log("PASS C34-T9-GREEN04: genuine signed same-nonce race creates one Fighter, one canonical grant and nonce");
const t9Unauthorized=await holder.client.from("character_sheets").update({
 sheet:{...t9ValidPayload.sheet,classFeatureChoices:{
  ...t9ValidPayload.sheet.classFeatureChoices,
  fightingStyle:{...t9ValidPayload.sheet.classFeatureChoices.fightingStyle,
   activeWhen:{optionNames:["Agonizing Blast"]}}
 }}
}).eq("character_id",t9Valid.data).select("character_id");
rejected(t9Unauthorized,"original sheet authority fields reject client-side direct nested edit","42501");
assert.equal(sql("SELECT sheet#>'{classFeatureChoices,fightingStyle,activeWhen}' IS NULL "+
 "FROM public.character_sheets WHERE character_id="+quote(t9Valid.data)),"t");
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),"ORIGINAL_NONEMPTY");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
console.log("PASS C34-T9-GREEN05: direct source edit denied, historical account sheet and GM secret preserved; no map triggers");
console.log("C34 T9 SIGNED RED->GREEN PASS: original 17/31 +2 privacy +1 held seed +5 downstream grant hooks. Required-child branch (Agonizing Blast) not fully simulated because Warlock/catalog and child grants are not loaded. 12 progression+2 protected map originals remain; HOLD main/production.");

// T10: original deployed deferred starting-spells count/source validator.
// T8 only validated startingMagicSelections against the actual 1 cantrip;
// T10 additionally enforces true Wizard starting cantrip/spellbook/prepared
// counts from the source-qualified 2024 XPHB level1 progression specimen.
const t10OldPayload=t8Payload(randomUUID(),t8Summary());
const t10Red=await t8Rpc(t10OldPayload);
assert.ifError(t10Red.error);
assert.equal(one("public.character_spells","character_id="+quote(t10Red.data)),1);
const t10RedBefore={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t10Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t10Red.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t10Red.data))
};
console.log("PASS C34-T10-RED01: signed original v3/T5/T8/T9 accepts ONE Wizard cantrip before original starting-count validator");
sqlFile("scripts/integration/c34/c34_original_starting_spells_joint_pg17.sql");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.validate_player_forge_starting_spells_v1()'::regprocedure))"),
 "6870e810de909209c44aecd02f5c72e2");
assert.equal(one("pg_trigger","tgname='character_progression_validate_player_forge_spells_v1' AND NOT tgisinternal AND tgenabled='O'"),1);
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),21);
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t10Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t10Red.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t10Red.data))
},t10RedBefore,"T10 never changes historical incomplete canonical character spell records");
console.log("PASS C34-T10-GREEN01: source-original deferred DDL+PG17 MD5, 18/31 originals; prior mismatch rows not backfilled");
// These 9 exact spell IDs/names/classes were captured from read-only live
// XPHB Wizard catalog in held #324 fixture; do not invent class entitlements.
const t10Spells=[
 ["fe27551a-bebb-4140-8dc0-2ab904f99955","Fire Bolt",0,true],
 ["4b84d266-3847-45f9-b154-77fd26695b55","Mage Hand",0,true],
 ["38ccd26c-f6dc-4bcc-a86d-dc83fb61f177","Ray of Frost",0,true],
 ["d05171bc-855f-4e03-a074-c3f8f6fc09bf","Detect Magic",1,true],
 ["6c7a0380-a32a-4df5-871c-abf42400b045","Feather Fall",1,true],
 ["c9803497-bd5c-4800-aa79-01dbb80922fe","Mage Armor",1,true],
 ["b975c0a7-8b4d-439b-85ff-3e0094656e2f","Magic Missile",1,true],
 ["4d757f8f-88fd-4b6a-9bf2-b6d20788f928","Shield",1,false],
 ["0fec723c-1a3a-42d9-bdfb-1d338c745676","Sleep",1,false]
];
const t10WizardInput=(nonce,choices=t10Spells)=>({
 payload:{
  creation_request_id:nonce,name:"C34 T10 true XPHB Wizard "+nonce.slice(0,8),
  sheet:{...validSheet,classKey:"wizard",level:1,
   spells:choices.map(x=>x[1]),startingMagicSelections:choices.map(x=>({
    spell_id:x[0],source_type:"class",source_key:"wizard",prepared:x[3]
   })),startingEquipmentSelections:{...validSheet.startingEquipmentSelections}}
 },
 magic:choices.map(x=>({spell_id:x[0],source_type:"class",access_type:"class-list",prepared:x[3]}))
});
const t10Rpc=(req)=>rpc(holder,"create_player_character_v3",{
 p_payload:req.payload,p_spell_choices:[],p_magic_selections:req.magic
});
const t10ValidInput=t10WizardInput(randomUUID());
const t10Valid=await t10Rpc(t10ValidInput);
assert.ifError(t10Valid.error);
assert.equal(one("public.character_spells","character_id="+quote(t10Valid.data)+" AND coalesce((raw_payload->>'startingMagic')::boolean,false)"),9);
assert.equal(sql("SELECT count(*) FILTER (WHERE s.level=0)::text || ':' || count(*) FILTER (WHERE s.level>0)::text || ':' || "+
 "count(*) FILTER (WHERE s.level>0 AND cs.prepared)::text FROM public.character_spells cs JOIN public.spells_catalog s ON s.id=cs.spell_id WHERE cs.character_id="+quote(t10Valid.data)),"3:6:4");
assert.equal(one("public.character_spells","character_id="+quote(t10Valid.data)+
 " AND source_type='class' AND source_key='wizard' AND known AND "+
 "coalesce(raw_payload->>'accessType','')='class-list'"),9);
assert.equal(one("public.inventory_items","owner_type='character' AND owner_id="+quote(t10Valid.data)),0,
 "reduced Wizard fixture does not include a source-owned class starting-gear package");
assert.equal(sql("SELECT created_by::text FROM public.character_progression WHERE character_id="+quote(t10Valid.data)),holder.id);
const t10Hash={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t10Valid.data)),
 prog:t8RowHash("public.character_progression","character_id="+quote(t10Valid.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t10Valid.data))
};
console.log("PASS C34-T10-GREEN02: signed original XPHB Wizard level1 exact 3 cantrips, 6 spellbook, 4 prepared canonical rows");
const t10Retry=await t10Rpc(t10ValidInput);
assert.ifError(t10Retry.error);
assert.equal(t10Retry.data,t10Valid.data);
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t10Valid.data)),
 prog:t8RowHash("public.character_progression","character_id="+quote(t10Valid.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t10Valid.data))
},t10Hash,"T10 real signed nonce replay cannot rewrite Wizard canonical spells or sheet");
console.log("PASS C34-T10-GREEN03: signed identical immutable nonce replay preserves original 9 spell and progression hashes");
async function t10Negative(choices,rejectPattern){
 const nonce=randomUUID(),req=t10WizardInput(nonce,choices),before={
  grants:grantCounts(),
  items:Number(sql("SELECT count(*) FROM public.inventory_items")),
  chars:Number(sql("SELECT count(*) FROM public.characters")),
  spells:Number(sql("SELECT count(*) FROM public.character_spells"))
 };
 const result=await t10Rpc(req);
 rejected(result,"C34 T10 original deferred Wizard starting-spell count must reject");
 assert.match(result.error.message,rejectPattern);
 assert.equal(one("public.characters","creation_request_id="+quote(nonce)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(nonce)),0);
 assert.equal(Number(sql("SELECT count(*) FROM public.characters")),before.chars);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_spells")),before.spells);
 assert.equal(Number(sql("SELECT count(*) FROM public.inventory_items")),before.items);
 assert.deepEqual(grantCounts(),before.grants);
}
await t10Negative(t10Spells.slice(0,1),/Choose exactly 3 starting cantrip\(s\); received 1/);
await t10Negative(t10Spells.filter(x=>x[1]!=="Mage Hand"),/Choose exactly 3 starting cantrip\(s\); received 2/);
console.log("PASS C34-T10-GREEN04: signed under-selected cantrips fail exact 2024 count and atomically rollback");
await t10Negative(t10Spells.filter(x=>x[1]!=="Sleep"),/Choose exactly 6 starting leveled spell\(s\); received 5/);
const t10ThreePrepared=t10Spells.map(x=>x[1]==="Magic Missile"?[x[0],x[1],x[2],false]:x);
await t10Negative(t10ThreePrepared,/Mark exactly 4 starting leveled spell\(s\) as prepared; received 3/);
console.log("PASS C34-T10-GREEN05: 6 leveled spellbook and 4 prepared exactness reject under-selection atomically");
const t10RaceInput=t10WizardInput(randomUUID());
const t10Race=await Promise.all([t10Rpc(t10RaceInput),t10Rpc(t10RaceInput)]);
for(const rs of t10Race)assert.ifError(rs.error);
assert.equal(t10Race[0].data,t10Race[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(t10RaceInput.payload.creation_request_id)),1);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(t10RaceInput.payload.creation_request_id)),1);
assert.equal(one("public.character_spells","character_id="+quote(t10Race[0].data)),9);
console.log("PASS C34-T10-GREEN06: two real signed simultaneous same-nonce Wizards create one actor and exact 9 canonical spells");
const t10Fighter=await createSubclass(sourceAuthority(randomUUID()));
assert.ifError(t10Fighter.error);
assert.equal(one("public.character_spells","character_id="+quote(t10Fighter.data)),0);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(t10Fighter.data)),1);
assert.equal(sql("SELECT granted_by::text FROM public.character_option_grant_instances WHERE character_id="+quote(t10Fighter.data)),holder.id);
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),"ORIGINAL_NONEMPTY");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
console.log("PASS C34-T10-GREEN07: no-magic Fighter, creator/feat provenance, historical account sheet, GM secrecy, world-map guard retained");
console.log("C34 T10 SIGNED RED->GREEN PASS: 18/31 original DDL +2 held privacy +1 creator seed +5 downstream grants; 11 non-map progression/2 protected world movement originals missing. Reduced XPHB view/9 source-qualified spells not full production catalogue. HOLD main/production.");

// T11: SOURCE-ORIGINAL AAG Astral Elf/Astral Fire spell routing.
// All T1–T10 genuine signed Auth and negative tests completed beforehand.
// Use live-read-only AAG species option/trait and 2024 XPHB Sacred Flame IDs,
// not an invented species/feat granting function.
sqlFile("scripts/integration/c34/c34_source_magic_astral_elf_specimen_pg17.sql");
const t11SpeciesId="8975a0f7-11b5-473b-99ab-f0daca25fb7d";
const t11SacredFlame="b466a340-f327-43e8-a4fe-c641f5fba2db";
const t11Astral=(nonce,overrides={})=>{
 const base=sourceAuthority(nonce);
 const group={
  placement:"spells",ownerType:"species",ownerKey:t11SpeciesId,label:"Astral Fire",
  fields:{astralFireSpell:{kind:"spell",selections:[{value:t11SacredFlame}]}}
 };
 const result={
  ...base,name:"T11 signed AAG source "+nonce.slice(0,8),
  sheet:{...base.sheet,species:"Astral Elf",
   meta:{...base.sheet.meta,speciesKey:"Astral Elf",speciesSource:"AAG"},
   abilities:{int:{score:12},wis:{score:14},cha:{score:18}},
   sourceChoices:{astralFire:{...group,...overrides}}
  }
 };
 return result;
};
const t11RedPayload=t11Astral(randomUUID());
const t11Red=await createSubclass(t11RedPayload);
assert.ifError(t11Red.error);
assert.equal(one("public.character_spells","character_id="+quote(t11Red.data)),0,
 "before original T11, signed AAG Astral Fire cantrip is absent despite valid sourceChoices");
assert.equal(sql("SELECT sheet#>>'{sourceChoices,astralFire,ownerKey}' FROM public.character_sheets WHERE character_id="+quote(t11Red.data)),t11SpeciesId);
const t11RedHashes={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t11Red.data)),
 prog:t8RowHash("public.character_progression","character_id="+quote(t11Red.data)),
 spell:t8RowHash("public.character_spells","character_id="+quote(t11Red.data))
};
console.log("PASS C34-T11-RED01: genuine signed AAG Astral Fire character created without canonical species spell before source-original materializer");
sqlFile("scripts/integration/c34/c34_original_source_magic_materializer_pg17.sql");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_source_magic_v1()'::regprocedure))"),
 "4c35eaab8dff7d3d15b64ed71881d4a6");
assert.equal(one("pg_trigger","tgname='character_progression_materialize_player_forge_source_magic_v1' AND NOT tgisinternal AND tgenabled='O'"),1);
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),22);
assert.equal(sql("SELECT has_function_privilege('anon','private.materialize_player_forge_source_magic_v1()','EXECUTE')"),"f");
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t11Red.data)),
 prog:t8RowHash("public.character_progression","character_id="+quote(t11Red.data)),
 spell:t8RowHash("public.character_spells","character_id="+quote(t11Red.data))
},t11RedHashes,"T11 installation is prospective only; no historical source-magic spell backfill");
console.log("PASS C34-T11-GREEN01: unchanged original function and five helper fingerprints, deferred event, 19/31 original and no historical backfill");
const t11GoodPayload=t11Astral(randomUUID());
const t11Good=await createSubclass(t11GoodPayload);
assert.ifError(t11Good.error);
assert.equal(one("public.character_spells","character_id="+quote(t11Good.data)+
 " AND spell_id="+quote(t11SacredFlame)+" AND source_type='species' "+
 "AND source_key='astralFire' AND source_label='Astral Fire' "+
 "AND known AND prepared AND always_available AND casting_stat='cha'"),1);
assert.equal(sql("SELECT raw_payload->>'sourceOwner' FROM public.character_spells "+
 "WHERE character_id="+quote(t11Good.data)+" AND spell_id="+quote(t11SacredFlame)),"species");
assert.equal(sql("SELECT raw_payload->>'sourceOptionId' FROM public.character_spells "+
 "WHERE character_id="+quote(t11Good.data)+" AND spell_id="+quote(t11SacredFlame)),t11SpeciesId);
assert.equal(sql("SELECT raw_payload->>'grantedAtLevel' FROM public.character_spells "+
 "WHERE character_id="+quote(t11Good.data)+" AND spell_id="+quote(t11SacredFlame)),"1");
assert.equal(sql("SELECT raw_payload->>'automaticCastingAbility' FROM public.character_spells "+
 "WHERE character_id="+quote(t11Good.data)+" AND spell_id="+quote(t11SacredFlame)),"true");
assert.equal(one("public.character_option_grant_instances","character_id="+quote(t11Good.data)),1);
const t11Hashes={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t11Good.data)),
 prog:t8RowHash("public.character_progression","character_id="+quote(t11Good.data)),
 spell:t8RowHash("public.character_spells","character_id="+quote(t11Good.data)),
 feat:t8RowHash("public.character_option_grant_instances","character_id="+quote(t11Good.data)),
 gear:t8RowHash("public.inventory_items","owner_type='character' AND owner_id="+quote(t11Good.data))
};
console.log("PASS C34-T11-GREEN02: genuine signed AAG Astral Elf grants XPHB Sacred Flame from species, CHA auto ability, canonical owner and provenance");
const t11Replay=await createSubclass(t11GoodPayload);
assert.ifError(t11Replay.error);
assert.equal(t11Replay.data,t11Good.data);
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t11Good.data)),
 prog:t8RowHash("public.character_progression","character_id="+quote(t11Good.data)),
 spell:t8RowHash("public.character_spells","character_id="+quote(t11Good.data)),
 feat:t8RowHash("public.character_option_grant_instances","character_id="+quote(t11Good.data)),
 gear:t8RowHash("public.inventory_items","owner_type='character' AND owner_id="+quote(t11Good.data))
},t11Hashes);
console.log("PASS C34-T11-GREEN03: same signed nonce source-magic replay is inert across canonical spell, feat, sheet, gear");
async function t11Reject(transform,message){
 const nonce=randomUUID(),p=t11Astral(nonce),prev={
  grants:grantCounts(),chars:Number(sql("SELECT count(*) FROM public.characters")),
  spells:Number(sql("SELECT count(*) FROM public.character_spells")),
  items:Number(sql("SELECT count(*) FROM public.inventory_items"))
 };
 transform(p);
 const res=await createSubclass(p);
 rejected(res,"T11 source-original species magic ownership/choice validation");
 assert.match(res.error.message,message);
 assert.equal(one("public.characters","creation_request_id="+quote(nonce)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(nonce)),0);
 assert.equal(Number(sql("SELECT count(*) FROM public.characters")),prev.chars);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_spells")),prev.spells);
 assert.equal(Number(sql("SELECT count(*) FROM public.inventory_items")),prev.items);
 assert.deepEqual(grantCounts(),prev.grants);
}
await t11Reject(p=>{p.sheet.sourceChoices.astralFire.ownerKey="00000000-0000-0000-0000-000000000999";},
 /Species source magic does not reference a canonical species/);
await t11Reject(p=>{p.sheet.meta.speciesSource="MPMM";},
 /Species source magic does not match the selected species/);
console.log("PASS C34-T11-GREEN04: forged species owner or wrong AAG/MPMM source fail deferred and rollback all grants");
await t11Reject(p=>{p.sheet.sourceChoices.astralFire.label="Imaginary Astral Feature";},
 /Species source magic feature Imaginary Astral Feature was not found/);
await t11Reject(p=>{p.sheet.sourceChoices.astralFire.fields.astralFireSpell.selections=[{value:t8Fire}];},
 /Fire Bolt is not granted by species feature Astral Fire/);
console.log("PASS C34-T11-GREEN05: forged feature identity and nontrait Wizard cantrip fail closed without character/nonce/feat/spell/gear residue");
await t11Reject(p=>{p.sheet.sourceChoices.astralFire.fields.astralFireSpell.selections=[];},
 /Species feature Astral Fire requires exactly 1 spell choice\(s\)/);
await t11Reject(p=>{p.sheet.sourceChoices=[];},
 /Forge sourceChoices must be an object/);
console.log("PASS C34-T11-GREEN06: original exact species cantrip choice count and structured JSON shapes reject malformed signed source input");
const t11ConcurrentPayload=t11Astral(randomUUID());
const t11Race=await Promise.all([createSubclass(t11ConcurrentPayload),createSubclass(t11ConcurrentPayload)]);
for(const rr of t11Race)assert.ifError(rr.error);
assert.equal(t11Race[0].data,t11Race[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(t11ConcurrentPayload.creation_request_id)),1);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(t11ConcurrentPayload.creation_request_id)),1);
assert.equal(one("public.character_spells","character_id="+quote(t11Race[0].data)+" AND source_type='species'"),1);
console.log("PASS C34-T11-GREEN07: real parallel JWT same-nonce Astral Elf grants exactly one species cantrip");
const t11Fighter=await createSubclass(sourceAuthority(randomUUID()));
assert.ifError(t11Fighter.error);
assert.equal(one("public.character_spells","character_id="+quote(t11Fighter.data)),0);
assert.equal(one("public.character_option_grant_instances","character_id="+quote(t11Fighter.data)),1);
assert.equal(sql("SELECT granted_by::text FROM public.character_option_grant_instances WHERE character_id="+quote(t11Fighter.data)),holder.id);
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),"ORIGINAL_NONEMPTY");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
console.log("PASS C34-T11-GREEN08: no-source Fighter, feat/creator provenance, private GM, historical sheets, and world-map boundary retained");
console.log("C34 T11 SIGNED RED->GREEN PASS: 19/31 original DDL +2 held privacy +1 creator seed +5 grant-side hooks; 10 non-map progression/2 protected world originals missing. Only AAG Astral Fire species path tested (not full species/feat catalog or 2024 browser), HOLD main/production.");


// T12 — original source-fixed High Elf / Khoravar replaceable cantrip
// AFTER INSERT, DEFERRABLE INITIALLY DEFERRED. Test only initial grant:
// production Long Rest, active encounter and public replacement RPC remain
// independently held until their complete original security graph is installed.
sqlFile("scripts/integration/c34/c34_species_replaceable_cantrip_source_specimen_pg17.sql");
const t12Prestidigitation="5f62b543-f6ac-405f-baa8-1f196190ff35";
const t12Friends="c667b8ab-a44e-4c23-a8ea-b03f8953fc18";
const t12High=(nonce,stat="int",lineage="High Elf")=>{
 const p=sourceAuthority(nonce);
 return {...p,name:"T12 signed XPHB Elf "+nonce.slice(0,8),
  sheet:{...p.sheet,species:"Elf",meta:{...p.sheet.meta,speciesKey:"Elf",speciesSource:"XPHB"},
   sourceChoices:{elvenLineage:{
    placement:"species",ownerType:"species",source:"XPHB",label:"Elven Lineage",
    fields:{lineage:{kind:"enum",selections:[{label:lineage,value:"high-elf"}]},
     "spellcasting-ability":{kind:"ability",selections:stat?[{value:stat}]:[]}}
   }}
  }
 };
};
const t12Khoravar=(nonce,stat="wis")=>{
 const p=sourceAuthority(nonce);
 return {...p,name:"T12 signed EFA Khoravar "+nonce.slice(0,8),
  sheet:{...p.sheet,species:"Khoravar",meta:{...p.sheet.meta,speciesKey:"Khoravar",speciesSource:"EFA"},
   sourceChoices:{feyGift:{
    placement:"species",ownerType:"species",source:"EFA",label:"Fey Gift",
    fields:{"feature-ability":{kind:"ability",selections:stat?[{value:stat}]:[]}}
   }}
  }
 };
};
const t12RedPayload=t12High(randomUUID());
const t12Red=await createSubclass(t12RedPayload);
assert.ifError(t12Red.error);
assert.equal(one("public.character_spells","character_id="+quote(t12Red.data)),0);
assert.equal(sql("SELECT sheet#>>'{sourceChoices,elvenLineage,fields,spellcasting-ability,selections,0,value}' FROM public.character_sheets WHERE character_id="+quote(t12Red.data)),"int");
const t12RedHashes={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t12Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t12Red.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t12Red.data))
};
console.log("PASS C34-T12-RED01: genuine signed XPHB High Elf accepts permanent INT with zero fixed Prestidigitation before original trigger");
sqlFile("scripts/integration/c34/c34_original_species_replaceable_cantrip_pg17.sql");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_species_replaceable_cantrip_v1()'::regprocedure))"),
 "a09198d8e12df12371647fccd8479489");
assert.equal(one("pg_trigger","tgname='character_progression_materialize_species_cantrip_v1' AND NOT tgisinternal AND tgenabled='O'"),1);
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),23);
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t12Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t12Red.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t12Red.data))
},t12RedHashes);
assert.equal(one("public.character_runtime_feature_choices","character_id="+quote(t12Red.data)),0);
console.log("PASS C34-T12-GREEN01: original MD5/timing/20 of 31 co-residence; RED historical rows untouched, no backfill");
const t12HighPayload=t12High(randomUUID());
const t12Good=await createSubclass(t12HighPayload);
assert.ifError(t12Good.error);
assert.equal(one("public.character_spells","character_id="+quote(t12Good.data)+
 " AND spell_id="+quote(t12Prestidigitation)+
 " AND source_type='species' AND source_key='high-elf-lineage-cantrip' AND casting_stat='int' "+
 "AND known AND prepared AND always_available"),1);
assert.equal(one("public.character_spells","character_id="+quote(t12Good.data)+" AND source_type='species'"),1,
 "T11 source materializer must not duplicate original T12 High Elf cantrip");
assert.equal(sql("SELECT state->>'spellId' FROM public.character_runtime_feature_choices WHERE character_id="+quote(t12Good.data)),
 t12Prestidigitation);
assert.equal(sql("SELECT state->>'castingStat' FROM public.character_runtime_feature_choices WHERE character_id="+quote(t12Good.data)),"int");
assert.equal(sql("SELECT cadence FROM public.character_runtime_feature_choices WHERE character_id="+quote(t12Good.data)),"long_rest");
assert.equal(sql("SELECT sheet#>>'{runtimeFeatures,speciesReplaceableCantrip,cantripName}' FROM public.character_sheets WHERE character_id="+quote(t12Good.data)),"Prestidigitation");
assert.equal(sql("SELECT sheet#>>'{sourceChoices,elvenLineage,fields,spellcasting-ability,selections,0,value}' FROM public.character_sheets WHERE character_id="+quote(t12Good.data)),"int");
console.log("PASS C34-T12-GREEN02: true signed XPHB High Elf gets exactly one Prestidigitation, permanent INT, original runtime choice and sheet projection");
const t12Hashes={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t12Good.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t12Good.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t12Good.data)),
 runtime:t8RowHash("public.character_runtime_feature_choices","character_id="+quote(t12Good.data)),
 feat:t8RowHash("public.character_option_grant_instances","character_id="+quote(t12Good.data))
};
const t12Replay=await createSubclass(t12HighPayload);
assert.ifError(t12Replay.error);
assert.equal(t12Replay.data,t12Good.data);
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t12Good.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t12Good.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t12Good.data)),
 runtime:t8RowHash("public.character_runtime_feature_choices","character_id="+quote(t12Good.data)),
 feat:t8RowHash("public.character_option_grant_instances","character_id="+quote(t12Good.data))
},t12Hashes);
console.log("PASS C34-T12-GREEN03: signed immutable nonce replay leaves species spell/runtime and original sheet/feat/character hashes unchanged");
const t12K=await createSubclass(t12Khoravar(randomUUID()));
assert.ifError(t12K.error);
assert.equal(one("public.character_spells","character_id="+quote(t12K.data)+
 " AND spell_id="+quote(t12Friends)+" AND source_type='species' "+
 "AND source_key='khoravar-fey-gift-cantrip' AND casting_stat='wis'"),1);
assert.equal(one("public.character_spells","character_id="+quote(t12K.data)+" AND source_type='species'"),1);
assert.equal(sql("SELECT state->>'source' FROM public.character_runtime_feature_choices WHERE character_id="+quote(t12K.data)),"EFA");
assert.equal(sql("SELECT sheet#>>'{runtimeFeatures,speciesReplaceableCantrip,cantripName}' FROM public.character_sheets WHERE character_id="+quote(t12K.data)),"Friends");
console.log("PASS C34-T12-GREEN04: real signed EFA Khoravar creates one Friends initial grant with permanent WIS");
async function t12Reject(payload,pattern){
 const nonce=payload.creation_request_id;
 const before={
  character:Number(sql("SELECT count(*) FROM public.characters")),
  spells:Number(sql("SELECT count(*) FROM public.character_spells")),
  runtime:Number(sql("SELECT count(*) FROM public.character_runtime_feature_choices")),
  inventory:Number(sql("SELECT count(*) FROM public.inventory_items")),
  grants:grantCounts()
 };
 const res=await createSubclass(payload);
 rejected(res,"original T12 missing casting ability");
 assert.match(res.error.message,pattern);
 assert.equal(one("public.characters","creation_request_id="+quote(nonce)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(nonce)),0);
 assert.equal(Number(sql("SELECT count(*) FROM public.characters")),before.character);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_spells")),before.spells);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_runtime_feature_choices")),before.runtime);
 assert.equal(Number(sql("SELECT count(*) FROM public.inventory_items")),before.inventory);
 assert.deepEqual(grantCounts(),before.grants);
}
await t12Reject(t12High(randomUUID(),null),/requires a permanent Intelligence, Wisdom, or Charisma spellcasting-ability choice/);
await t12Reject(t12Khoravar(randomUUID(),null),/requires a permanent Intelligence, Wisdom, or Charisma spellcasting-ability choice/);
console.log("PASS C34-T12-GREEN05: missing permanent High Elf and Khoravar spellcasting stat atomically rolls back actor/nonce/runtime/feat/gear");
const t12Wood=await createSubclass(t12High(randomUUID(),"int","Wood Elf"));
assert.ifError(t12Wood.error);
assert.equal(one("public.character_spells","character_id="+quote(t12Wood.data)),0);
assert.equal(one("public.character_runtime_feature_choices","character_id="+quote(t12Wood.data)),0);
console.log("PASS C34-T12-GREEN06: different Elf lineage acquires no phantom High Elf fixed cantrip or runtime record");
const t12AAG=await createSubclass(t11Astral(randomUUID()));
assert.ifError(t12AAG.error);
assert.equal(one("public.character_spells","character_id="+quote(t12AAG.data)+" AND source_key='astralFire'"),1);
assert.equal(one("public.character_spells","character_id="+quote(t12AAG.data)),1);
assert.equal(one("public.character_runtime_feature_choices","character_id="+quote(t12AAG.data)),0);
console.log("PASS C34-T12-GREEN07: co-resident T11 Astral Fire grants exactly one source-owned Sacred Flame with no unrelated T12 runtime choice");
const t12RacePayload=t12High(randomUUID());
const t12Race=await Promise.all([createSubclass(t12RacePayload),createSubclass(t12RacePayload)]);
for(const res of t12Race)assert.ifError(res.error);
assert.equal(t12Race[0].data,t12Race[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(t12RacePayload.creation_request_id)),1);
assert.equal(one("public.character_spells","character_id="+quote(t12Race[0].data)+" AND source_key='high-elf-lineage-cantrip'"),1);
assert.equal(one("public.character_runtime_feature_choices","character_id="+quote(t12Race[0].data)+" AND feature_key='high-elf-lineage-cantrip'"),1);
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),"ORIGINAL_NONEMPTY");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
assert.equal(sql("SELECT to_regprocedure('public.configure_character_species_replaceable_cantrip_v1(uuid,uuid)') IS NULL"),"t",
 "T12 does NOT claim independently untested rest/encounter/role-authorized replacement RPC");
console.log("PASS C34-T12-GREEN08: real parallel signed nonce only one actor/spell/runtime; GM secret, legacy sheet, protected world map and RPC boundary preserved");
console.log("C34 T12 SIGNED RED->GREEN PASS: 20/31 source-original triggers (progression 10/19, sheets 4/4, characters 4/6, inventory 2/2); 9 non-map progression +2 protected world original missing; High Elf/Khoravar initial cantrip only, Long Rest RPC/browser untested. DRAFT HOLD.");


// T13: source-original MPMM Eladrin initial seasonal Fey Step runtime state.
// Held PR #357's ORIGINAL functions/event; reused T12's canonical runtime
// table, never its obsolete disposable reduced table or post-rest public RPC.
const t13Season=(nonce,keys=["winter"],species="Eladrin",source="MPMM")=>{
 const p=sourceAuthority(nonce);
 return {...p,name:"T13 signed "+species+" season "+nonce.slice(0,8),
  sheet:{...p.sheet,species,meta:{...p.sheet.meta,speciesKey:species,speciesSource:source},
   sourceChoices:keys===null?{}:{"species-runtime-eladrin-season":{
    placement:"species",ownerType:"species-runtime",ownerKey:"eladrin-season",
    label:"Seasonal Fey Step",source:"MPMM",level:1,
    metadata:{family:"eladrin-season",cadence:"long-rest",runtimeInitial:true},
    fields:{season:{kind:"season",count:1,required:true,
      selections:keys.map(key=>({key,value:key,name:key,source:"MPMM"}))}}
   }}
  }
 };
};
const t13SeasonFor=id=>sql("SELECT state->'season'->>'key' FROM public.character_runtime_feature_choices "+
  "WHERE character_id="+quote(id)+" AND feature_key='eladrin-season'");
const t13RuntimeCount=id=>one("public.character_runtime_feature_choices",
  "character_id="+quote(id)+" AND feature_key='eladrin-season'");
const t13Projection=id=>sql("SELECT sheet#>>'{runtimeFeatures,eladrinSeason,season,key}' "+
  "FROM public.character_sheets WHERE character_id="+quote(id));
const t13RedPayload=t13Season(randomUUID(),["winter"]);
const t13Red=await createSubclass(t13RedPayload);
assert.ifError(t13Red.error);
assert.equal(t13RuntimeCount(t13Red.data),0);
assert.equal(t13Projection(t13Red.data),"");
const t13RedHashes={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t13Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t13Red.data)),
 runtime:t8RowHash("public.character_runtime_feature_choices","character_id="+quote(t13Red.data))
};
console.log("PASS C34-T13-RED01: genuine signed MPMM Eladrin winter accepted prepatch without original runtime season");
sqlFile("scripts/integration/c34/c34_original_eladrin_season_pg17.sql");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_eladrin_season_v1()'::regprocedure))"),
 "b866a8dff88bbfe6fb2c4f6d4c102fee");
assert.equal(one("pg_trigger","tgname='character_progression_materialize_eladrin_season_v1' "+
 "AND NOT tgisinternal AND tgenabled='O' AND tgdeferrable AND tginitdeferred"),1);
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),24);
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t13Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t13Red.data)),
 runtime:t8RowHash("public.character_runtime_feature_choices","character_id="+quote(t13Red.data))
},t13RedHashes);
console.log("PASS C34-T13-GREEN01: 21/31 source-original deferred DDL, unchanged RED historical row and source MD5");
for(const season of ["autumn","winter","spring","summer"]){
 const input=t13Season(randomUUID(),[season]);
 const made=await createSubclass(input);
 assert.ifError(made.error);
 assert.equal(t13RuntimeCount(made.data),1);
 assert.equal(t13SeasonFor(made.data),season);
 assert.equal(t13Projection(made.data),season);
 assert.equal(sql("SELECT source||':'||cadence||':'||(state->>'configured')||':'||(state->>'initial') "+
  "FROM public.character_runtime_feature_choices WHERE character_id="+quote(made.data)+
  " AND feature_key='eladrin-season'"),"MPMM:long_rest:true:true");
 assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),
  "ORIGINAL_NONEMPTY","Option A protected historical account snapshot must not be overwritten");
 if(season==="winter"){
  const before={
   sheet:t8RowHash("public.character_sheets","character_id="+quote(made.data)),
   runtime:t8RowHash("public.character_runtime_feature_choices","character_id="+quote(made.data)),
   progression:t8RowHash("public.character_progression","character_id="+quote(made.data)),
   spells:t8RowHash("public.character_spells","character_id="+quote(made.data)),
   feat:t8RowHash("public.character_option_grant_instances","character_id="+quote(made.data))
  };
  const replay=await createSubclass(input);
  assert.ifError(replay.error);
  assert.equal(replay.data,made.data);
  assert.deepEqual({
   sheet:t8RowHash("public.character_sheets","character_id="+quote(made.data)),
   runtime:t8RowHash("public.character_runtime_feature_choices","character_id="+quote(made.data)),
   progression:t8RowHash("public.character_progression","character_id="+quote(made.data)),
   spells:t8RowHash("public.character_spells","character_id="+quote(made.data)),
   feat:t8RowHash("public.character_option_grant_instances","character_id="+quote(made.data))
  },before,"same nonce must never replace first-season state, feats or related data");
 }
}
console.log("PASS C34-T13-GREEN02: all four original Eladrin seasons materialize source-owned runtime+canonical sheet without legacy account overwrite, nonce replay immutable");
async function t13Reject(keys,pattern){
 const payload=t13Season(randomUUID(),keys);
 const before={
  totals:grantCounts(),
  spells:Number(sql("SELECT count(*) FROM public.character_spells")),
  runtime:Number(sql("SELECT count(*) FROM public.character_runtime_feature_choices"))
 };
 const res=await createSubclass(payload);
 rejected(res,"T13 invalid Eladrin starting-season source");
 assert.match(res.error.message,pattern);
 assert.equal(one("public.characters","creation_request_id="+quote(payload.creation_request_id)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(payload.creation_request_id)),0);
 assert.deepEqual(grantCounts(),before.totals);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_spells")),before.spells);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_runtime_feature_choices")),before.runtime);
}
await t13Reject(null,/Eladrin Player Forge references an invalid season/);
await t13Reject([],/Eladrin requires exactly one current season during Player Forge creation/);
await t13Reject(["winter","autumn"],/Eladrin requires exactly one current season during Player Forge creation/);
await t13Reject(["monsoon"],/Eladrin Player Forge references an invalid season/);
console.log("PASS C34-T13-GREEN03: missing, empty, double and fabricated season selections reject atomically (character/nonce/feat/gear/spells/runtime)");
const t13Other=await createSubclass(t13Season(randomUUID(),["winter"],"Elf","XPHB"));
assert.ifError(t13Other.error);
assert.equal(t13RuntimeCount(t13Other.data),0);
assert.equal(t13Projection(t13Other.data),"");
console.log("PASS C34-T13-GREEN04: source-gated non-Eladrin Elf does not acquire MPMM season");
const t13RacePayload=t13Season(randomUUID(),["spring"]);
const t13Race=await Promise.all([createSubclass(t13RacePayload),createSubclass(t13RacePayload)]);
for(const res of t13Race)assert.ifError(res.error);
assert.equal(t13Race[0].data,t13Race[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(t13RacePayload.creation_request_id)),1);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(t13RacePayload.creation_request_id)),1);
assert.equal(t13RuntimeCount(t13Race[0].data),1);
assert.equal(t13Projection(t13Race[0].data),"spring");
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),"ORIGINAL_NONEMPTY");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
assert.equal(sql("SELECT to_regprocedure('public.configure_character_eladrin_season_v1(uuid,text)') IS NULL"),"t");
console.log("PASS C34-T13-GREEN05: simultaneous real signed nonce creates one season state; protected map, GM secret and rest-RPC release boundary intact");
console.log("C34 T13 signed RED->GREEN PASS: 21/31 original trigger definitions; 8 non-map progression +2 world-map originals still held. Eladrin initial season only, NOT long-rest replacement, full browser, source catalogs, Option A 34 writers or production acceptance. DRAFT HOLD.");


// T14: Preserve and exercise the ORIGINAL I1-J Khoravar materializer plus
// original unsafe cross-account mirror for genuine signed RED. Then install
// an EXPLICITLY NON-ORIGINAL Option A helper candidate. The unmodified
// materializer/trigger/source resolver and exact original blob remain archived.
sqlFile("scripts/integration/c34/c34_khoravar_source_skill_tool_specimen_pg17.sql");
const t14Skill="skill:acrobatics",t14Tool="tool:bd914b52-04de-4cf3-a0ca-0200c9930e06";
const t14Group=(keys)=>({
 placement:"training",ownerType:"species-runtime",ownerKey:"khoravar-skill-versatility",
 label:"Skill Versatility",source:"EFA",level:1,
 metadata:{family:"khoravar-skill-versatility",cadence:"long-rest",runtimeInitial:true},
 fields:{proficiency:{kind:"proficiency",count:1,required:true,
  selections:keys.map(key=>({key,value:key,name:key,source:"EFA"}))}}
});
const t14Khoravar=(nonce,keys=[t14Skill],species="Khoravar",source="EFA")=>{
 const base=t12Khoravar(nonce,"wis");
 const sheet={...base.sheet,species,meta:{...base.sheet.meta,speciesKey:species,speciesSource:source}};
 if(species!=="Khoravar")sheet.sourceChoices={};
 else sheet.sourceChoices={...base.sheet.sourceChoices};
 if(keys!==null)sheet.sourceChoices["species-runtime-khoravar-skill-versatility"]=t14Group(keys);
 return {...base,name:"T14 signed "+species+" proficiency "+nonce.slice(0,8),sheet};
};
const t14Create=(actor,payload)=>rpc(actor,"create_player_character_v3",{
 p_payload:payload,p_spell_choices:[],p_magic_selections:[]
});
const t14OptionKeys=()=>JSON.parse(sql("SELECT private.khoravar_skill_versatility_options_v1()::text"))
  .map(x=>x.key).sort();
const t14ExpectedKeys=[
 "skill:acrobatics","skill:arcana",
 "tool:bd914b52-04de-4cf3-a0ca-0200c9930e06",
 "tool:dbbec469-010d-4915-907e-f5cd220a9f26"
].sort();
// RED source installation stage: the 7 original bodies are present,
// including the original account-level mirror helper.
sqlFile("scripts/integration/c34/c34_original_khoravar_skill_with_legacy_mirror_pg17.sql");
assert.deepEqual(t14OptionKeys(),t14ExpectedKeys);
assert.equal(sql("SELECT md5(pg_get_functiondef('private.set_species_runtime_projection_v1(uuid,text,jsonb)'::regprocedure))"),
 "7f6e7d7d99ff79db1372462b4320c21b");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_khoravar_skill_versatility_v1()'::regprocedure))"),
 "9d5fec42e2aefdd39d8a34adf1548460");
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),25);
const t14Legacy=await signed("t14-original-mirror-red");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+
 quote(t14Legacy.id)+",'T14 original account contamination witness',"+
 "'{\"source\":\"HISTORIC_ACCOUNT_FROZEN\",\"marker\":\"t14-witness\"}'::jsonb)");
const t14RedPayload=t14Khoravar(randomUUID(),[t14Skill]);
const t14Red=await t14Create(t14Legacy,t14RedPayload);
assert.ifError(t14Red.error);
assert.equal(one("public.character_runtime_feature_choices","character_id="+quote(t14Red.data)+
 " AND feature_key='khoravar-skill-versatility'"),1);
assert.equal(sql("SELECT sheet#>>'{runtimeProficiencies,khoravarSkillVersatility,proficiency,key}' "+
 "FROM public.players WHERE user_id="+quote(t14Legacy.id)),t14Skill,
 "SOURCE RED: original helper unexpectedly did not mirror character to legacy account");
assert.equal(sql("SELECT sheet->>'marker' FROM public.players WHERE user_id="+quote(t14Legacy.id)),"",
 "SOURCE RED: original helper unexpectedly preserved historical account marker");
const t14RedRuntimeHash=t8RowHash("public.character_runtime_feature_choices","character_id="+quote(t14Red.data));
let t14RedSheetHash=t8RowHash("public.character_sheets","character_id="+quote(t14Red.data));
console.log("PASS C34-T14-RED01: real signed original Khoravar source helper overwrites historical players.sheet, losing unrelated account marker; 22/31 original triggers");
// RED shows original helper's second hazard: a linked co-editor is also mirrored
// by the original SECURITY DEFINER helper, regardless of character ownership.
const t14Witness=await signed("t14-cross-user-mirror-red");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+
 quote(t14Witness.id)+",'T14 coeditor historical snapshot',"+
 "'{\"marker\":\"coeditor-account-history\"}'::jsonb)");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert) "+
 "VALUES("+quote(t14Red.data)+","+quote(t14Witness.id)+",false,true,false)");
const t14SavedState=sql("SELECT state::text FROM public.character_runtime_feature_choices WHERE "+
 "character_id="+quote(t14Red.data)+" AND feature_key='khoravar-skill-versatility'");
sql("SELECT private.set_species_runtime_projection_v1("+quote(t14Red.data)+
 ",'khoravarSkillVersatility','"+t14SavedState.replaceAll("'","''")+"'::jsonb)");
assert.equal(sql("SELECT sheet->>'marker' FROM public.players WHERE user_id="+quote(t14Witness.id)),"");
assert.equal(sql("SELECT sheet#>>'{runtimeProficiencies,khoravarSkillVersatility,proficiency,key}' "+
 "FROM public.players WHERE user_id="+quote(t14Witness.id)),t14Skill);
console.log("PASS C34-T14-RED02: unchanged source-original helper also overwrites another linked actor's historical account sheet");
 // RED02 intentionally invoked the original projection a second time; that
 // legitimate pre-candidate write advances character_sheets.updated_at. Snapshot
 // AFTER both original RED witnesses, then prove the candidate itself is inert.
 t14RedSheetHash=t8RowHash("public.character_sheets","character_id="+quote(t14Red.data));
// Scope-aware helper replacement candidate explicitly diverges from original;
// the held original SQL source/MD5 remains archived and separately audited.
sqlFile("scripts/integration/c34/c34_khoravar_option_a_character_scoped_projection_candidate_pg17.sql");
assert.notEqual(sql("SELECT md5(pg_get_functiondef('private.set_species_runtime_projection_v1(uuid,text,jsonb)'::regprocedure))"),
 "7f6e7d7d99ff79db1372462b4320c21b");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_khoravar_skill_versatility_v1()'::regprocedure))"),
 "9d5fec42e2aefdd39d8a34adf1548460");
assert.equal(t8RowHash("public.character_runtime_feature_choices","character_id="+quote(t14Red.data)),
 t14RedRuntimeHash,"compatibility installer must NOT rewrite RED runtime rows");
assert.equal(t8RowHash("public.character_sheets","character_id="+quote(t14Red.data)),
 t14RedSheetHash,"compatibility installer must NOT rewrite RED character rows");
console.log("PASS C34-T14-GREEN01: source-original Khoravar handler retained, explicit NEW scoped-only helper activated, no backfill");
// Signed skill and tool creation retain canonical character rows, but not legacy mirror.
const t14SafeOwner=await signed("t14-option-a-owner");
const t14SafeEditor=await signed("t14-option-a-coeditor");
const t14SafeHistory='{\"source\":\"T14_CANONICAL_ACCOUNT_HISTORY\",\"marker\":\"owner-frozen\"}';
const t14EditorHistory='{\"source\":\"T14_OTHER_ACCOUNT_HISTORY\",\"marker\":\"coeditor-frozen\"}';
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+
 quote(t14SafeOwner.id)+",'T14 safe canonical owner','"+t14SafeHistory+"'::jsonb)");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+
 quote(t14SafeEditor.id)+",'T14 safe linked editor','"+t14EditorHistory+"'::jsonb)");
const t14AccountHash=id=>sql("SELECT md5(sheet::text) FROM public.players WHERE user_id="+quote(id));
const t14AccountBefore=t14AccountHash(t14SafeOwner.id);
const t14EditorBefore=t14AccountHash(t14SafeEditor.id);
const t14SkillInput=t14Khoravar(randomUUID(),[t14Skill]);
const t14SkillResult=await t14Create(t14SafeOwner,t14SkillInput);
assert.ifError(t14SkillResult.error);
const t14SkillId=t14SkillResult.data;
const t14RuntimeKey=id=>sql("SELECT state#>>'{proficiency,key}' "+
 "FROM public.character_runtime_feature_choices WHERE character_id="+quote(id)+
 " AND feature_key='khoravar-skill-versatility'");
const t14SheetKey=id=>sql("SELECT sheet#>>'{runtimeProficiencies,khoravarSkillVersatility,proficiency,key}' "+
 "FROM public.character_sheets WHERE character_id="+quote(id));
assert.equal(t14RuntimeKey(t14SkillId),t14Skill);
assert.equal(t14SheetKey(t14SkillId),t14Skill);
assert.equal(t14AccountHash(t14SafeOwner.id),t14AccountBefore);
assert.equal(t14AccountHash(t14SafeEditor.id),t14EditorBefore);
assert.equal(sql("SELECT source||':'||cadence FROM public.character_runtime_feature_choices "+
 "WHERE character_id="+quote(t14SkillId)+" AND feature_key='khoravar-skill-versatility'"),"EFA:long_rest");
const t14OriginalHash={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t14SkillId)),
 runtime:t8RowHash("public.character_runtime_feature_choices","character_id="+quote(t14SkillId)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t14SkillId)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t14SkillId)),
 feat:t8RowHash("public.character_option_grant_instances","character_id="+quote(t14SkillId))
};
const t14Replay=await t14Create(t14SafeOwner,t14SkillInput);
assert.ifError(t14Replay.error);
assert.equal(t14Replay.data,t14SkillId);
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t14SkillId)),
 runtime:t8RowHash("public.character_runtime_feature_choices","character_id="+quote(t14SkillId)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t14SkillId)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t14SkillId)),
 feat:t8RowHash("public.character_option_grant_instances","character_id="+quote(t14SkillId))
},t14OriginalHash);
console.log("PASS C34-T14-GREEN02: original skill materializer + Option A projection writes only canonical character sheet, immutable nonce preserves all state");
const t14ToolInput=t14Khoravar(randomUUID(),[t14Tool]);
const t14ToolResult=await t14Create(t14SafeOwner,t14ToolInput);
assert.ifError(t14ToolResult.error);
const t14ToolId=t14ToolResult.data;
assert.equal(t14RuntimeKey(t14ToolId),t14Tool);
assert.equal(t14SheetKey(t14ToolId),t14Tool);
assert.equal(sql("SELECT state#>>'{proficiency,metadata,itemKey}' "+
 "FROM public.character_runtime_feature_choices WHERE character_id="+quote(t14ToolId)),"Alchemist's Supplies|XPHB");
assert.equal(t14RuntimeKey(t14SkillId),t14Skill,"the original first Khoravar must retain its skill");
assert.equal(t14AccountHash(t14SafeOwner.id),t14AccountBefore);
console.log("PASS C34-T14-GREEN03: real source XPHB tool and independent second character preserve original skill and legacy account snapshot");
// Permission-boundary proof: unrelated co-editor account must remain unchanged
// even when a legitimate service-role runtime projection runs on the shared actor.
sql("INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert) "+
 "VALUES("+quote(t14SkillId)+","+quote(t14SafeEditor.id)+",false,true,false)");
const t14SafeState=sql("SELECT state::text FROM public.character_runtime_feature_choices WHERE "+
 "character_id="+quote(t14SkillId)+" AND feature_key='khoravar-skill-versatility'");
sql("SELECT private.set_species_runtime_projection_v1("+quote(t14SkillId)+
 ",'khoravarSkillVersatility','"+t14SafeState.replaceAll("'","''")+"'::jsonb)");
assert.equal(t14SheetKey(t14SkillId),t14Skill);
assert.equal(t14AccountHash(t14SafeOwner.id),t14AccountBefore);
assert.equal(t14AccountHash(t14SafeEditor.id),t14EditorBefore);
console.log("PASS C34-T14-GREEN04: canonical projection with linked edit permission leaves BOTH historical account snapshots unchanged");
async function t14Reject(keys,rx){
 const p=t14Khoravar(randomUUID(),keys);
 const before={
  totals:grantCounts(),
  spells:Number(sql("SELECT count(*) FROM public.character_spells")),
  runtime:Number(sql("SELECT count(*) FROM public.character_runtime_feature_choices")),
  owner:t14AccountHash(t14SafeOwner.id),
  editor:t14AccountHash(t14SafeEditor.id)
 };
 const res=await t14Create(t14SafeOwner,p);
 rejected(res,"invalid original Khoravar source proficiency");
 assert.match(res.error.message,rx);
 assert.equal(one("public.characters","creation_request_id="+quote(p.creation_request_id)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(p.creation_request_id)),0);
 assert.deepEqual(grantCounts(),before.totals);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_spells")),before.spells);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_runtime_feature_choices")),before.runtime);
 assert.equal(t14AccountHash(t14SafeOwner.id),before.owner);
 assert.equal(t14AccountHash(t14SafeEditor.id),before.editor);
}
await t14Reject(null,/Khoravar Skill Versatility references an invalid skill or tool/);
await t14Reject([],/Khoravar Skill Versatility requires exactly one skill or tool proficiency/);
await t14Reject([t14Skill,t14Tool],/Khoravar Skill Versatility requires exactly one skill or tool proficiency/);
await t14Reject(["skill:astrology"],/Khoravar Skill Versatility references an invalid skill or tool/);
await t14Reject(["tool:00000000-0000-0000-0000-000000000999"],/Khoravar Skill Versatility references an invalid skill or tool/);
console.log("PASS C34-T14-GREEN05: five original source-invalid skill/tool negative cases atomically roll back character, nonce, spells, feat, equipment, runtime and legacy snapshots");
const t14Human=await t14Create(t14SafeOwner,t14Khoravar(randomUUID(),null,"Elf","XPHB"));
assert.ifError(t14Human.error);
assert.equal(one("public.character_runtime_feature_choices","character_id="+quote(t14Human.data)),0);
console.log("PASS C34-T14-GREEN06: non-Khoravar source never acquires a Khoravar proficiency");
const t14ConcurrentInput=t14Khoravar(randomUUID(),[t14Tool]);
const t14Race=await Promise.all([
 t14Create(t14SafeOwner,t14ConcurrentInput),t14Create(t14SafeOwner,t14ConcurrentInput)
]);
for(const item of t14Race)assert.ifError(item.error);
assert.equal(t14Race[0].data,t14Race[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(t14ConcurrentInput.creation_request_id)),1);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(t14ConcurrentInput.creation_request_id)),1);
assert.equal(one("public.character_runtime_feature_choices","character_id="+quote(t14Race[0].data)+
 " AND feature_key='khoravar-skill-versatility'"),1);
assert.equal(t14AccountHash(t14SafeOwner.id),t14AccountBefore);
assert.equal(t14AccountHash(t14SafeEditor.id),t14EditorBefore);
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
assert.equal(sql("SELECT to_regprocedure('public.configure_character_khoravar_skill_versatility_v1(uuid,text)') IS NULL"),"t");
console.log("PASS C34-T14-GREEN07: same-nonce real signed concurrency creates one Khoravar skill state; legacy, GM secret and world-map boundaries retained");
console.log("C34 T14 signed ORIGINAL SOURCE RED + Option A scoped-adapter GREEN PASS: 22/31 original trigger definitions; 7 non-map progression +2 world map original remain. ORIGINAL Khoravar handler/source retained unchanged; projection helper intentionally non-original and needs full cross-system/consumer acceptance before production. HOLD.");


// T15 — paired ORIGINAL I1-F Battle Master maneuver materializer + deferred
// UPDATE validator. Original full source #354, reduced catalog/grant table
// only in throwaway PostgreSQL17; no browser/hosted/world-map mutations.
const t15ManeuverNames=[
 "Ambush","Bait and Switch","Commander's Strike","Commanding Presence",
 "Disarming Attack","Distracting Strike","Evasive Footwork",
 "Feinting Attack","Goading Attack","Lunging Attack",
 "Maneuvering Attack","Menacing Attack"
];
const t15Battle=(nonce,choices=null,level=3)=>{
 const p=makeSubclass(nonce,"Battle Master","XPHB",level);
 // Unlike old isolated I1-F, this joined research also retains original T5:
 // every source-qualified selection requires its feature ownership, count,
 // level and an exactly matching canonical summary from the Forge serializer.
 const selections=(choices||[]).map(name=>({name,source:"XPHB"}));
 const sourceGroup=choices===null?{}:{"battle-master-choices":{
  kind:"battle-master-maneuver",sourceFeature:"Battle Master",
  label:"Battle Master",subclassName:"Battle Master",level:3,
  count:selections.length,selections
 }};
 return {...p,name:"T15 source signed Battle Master "+nonce.slice(0,8),
  sheet:{...p.sheet,classFeatureChoices:sourceGroup,
   // The original 2024 higher-level wealth validator requires a genuine
   // d10 result for this source-authentic level10 signed test specimen.
   ...(level>=10?{startingEquipmentSelections:{
    ...p.sheet.startingEquipmentSelections,wealthRoll:5
   }}:{}),
   classFeatureChoiceSummary:choices===null?[]:selections.map(x=>({
    groupId:"battle-master-choices",key:"",name:x.name,source:"XPHB"
   }))
  }
 };
};
const t15RedInput=t15Battle(randomUUID());
const t15Red=await createSubclass(t15RedInput);
assert.ifError(t15Red.error);
const t15RedHash={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t15Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t15Red.data))
};
console.log("PASS C34-T15-RED01: real signed level3 Battle Master without required maneuvers created before original materializer");
sqlFile("scripts/integration/c34/c34_original_battle_master_pair_pg17.sql");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_battle_master_maneuvers_v1()'::regprocedure))"),
 "daf3fc12e7c30165dca50ca650f9d308");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.validate_existing_battle_master_maneuvers_v1()'::regprocedure))"),
 "8bc8a467e95b07e93df833bcfc585e80");
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),27);
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t15Red.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t15Red.data))
},t15RedHash,"T15 must never backfill historical RED Battle Master characters");
console.log("PASS C34-T15-GREEN01: both source-original deferred triggers installed, 24/31, old RED rows unchanged");
const t15Count=id=>one("public.character_class_option_grant_instances",
 "character_id="+quote(id)+" AND option_type='battle-master-maneuver'");
const t15GrantHash=id=>t8RowHash("public.character_class_option_grant_instances","character_id="+quote(id));
const t15Three=t15Battle(randomUUID(),t15ManeuverNames.slice(0,3));
const t15ThreeMade=await createSubclass(t15Three);
assert.ifError(t15ThreeMade.error);
assert.equal(t15Count(t15ThreeMade.data),3);
assert.equal(sql("SELECT string_agg(acquired_level::text,',' ORDER BY instance_key) "+
 "FROM public.character_class_option_grant_instances WHERE character_id="+quote(t15ThreeMade.data)),"3,3,3");
assert.equal(sql("SELECT count(DISTINCT option_catalog_id) FROM public.character_class_option_grant_instances "+
 "WHERE character_id="+quote(t15ThreeMade.data)),"3");
const t15ThreeHash=t15GrantHash(t15ThreeMade.data);
const t15Replay=await createSubclass(t15Three);
assert.ifError(t15Replay.error);assert.equal(t15Replay.data,t15ThreeMade.data);
assert.equal(t15GrantHash(t15ThreeMade.data),t15ThreeHash);
console.log("PASS C34-T15-GREEN02: source-owned three level3 maneuvers created, distinct XPHB IDs, inert nonce replay");
const t15Ten=t15Battle(randomUUID(),t15ManeuverNames.slice(0,7),10);
const t15TenMade=await createSubclass(t15Ten);
assert.ifError(t15TenMade.error);
assert.equal(t15Count(t15TenMade.data),7);
assert.equal(sql("SELECT string_agg(acquired_level::text,',' ORDER BY instance_key) "+
 "FROM public.character_class_option_grant_instances WHERE character_id="+quote(t15TenMade.data)),"3,3,3,7,7,10,10");
console.log("PASS C34-T15-GREEN03: true source-qualified Fighter level10 earns seven canonical maneuvers with original 3/7/10 slot levels");
async function t15Reject(choices,rx){
 const payload=t15Battle(randomUUID(),choices),prior=grantCounts();
 const beforeManeuvers=Number(sql("SELECT count(*) FROM public.character_class_option_grant_instances"));
 const res=await createSubclass(payload);
 rejected(res,"invalid original Battle Master maneuver choice");
 assert.match(res.error.message,rx);
 assert.equal(one("public.characters","creation_request_id="+quote(payload.creation_request_id)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(payload.creation_request_id)),0);
 assert.deepEqual(grantCounts(),prior);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_class_option_grant_instances")),beforeManeuvers);
}
await t15Reject(t15ManeuverNames.slice(0,2),/requires exactly 3 maneuver choice/);
await t15Reject(["Ambush","Ambush","Disarming Attack"],/contains empty or duplicate selections|must be distinct/);
await t15Reject(["Ambush","Disarming Attack","Forged XPHB Maneuver"],/not valid for this class|unknown maneuver choice/);
console.log("PASS C34-T15-GREEN04: co-resident original T5 and T15 validators reject count, duplicate and unknown source maneuvers atomically");
function t15RejectedTransaction(statement,rx){
 const out=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt"],{
  env,input:"BEGIN;\n"+statement+"\nCOMMIT;\n",encoding:"utf8",timeout:35000
 });
 assert.notEqual(out.status,0,"original Battle Master validator unexpectedly accepted invalid committed mutation");
 assert.match(out.stderr,rx,"original deferred UPDATE validator did not produce expected rule");
}
sql("BEGIN; UPDATE public.character_progression SET level_choices=level_choices||'{\"t15Verified\":true}'::jsonb "+
 "WHERE character_id="+quote(t15TenMade.data)+"; COMMIT;");
assert.equal(sql("SELECT level_choices->>'t15Verified' FROM public.character_progression "+
 "WHERE character_id="+quote(t15TenMade.data)),"true");
const t15BeforeTamper=t15GrantHash(t15TenMade.data);
t15RejectedTransaction(
 "DELETE FROM public.character_class_option_grant_instances WHERE character_id="+quote(t15TenMade.data)+
 " AND instance_key='battle-master-maneuver-slot-7';\n"+
 "UPDATE public.character_progression SET level_choices=level_choices||'{\"t15Tamper\":true}'::jsonb "+
 "WHERE character_id="+quote(t15TenMade.data)+";",
 /requires 7 normalized maneuver instance/);
assert.equal(t15GrantHash(t15TenMade.data),t15BeforeTamper);
assert.equal(sql("SELECT level_choices ? 't15Tamper' FROM public.character_progression "+
 "WHERE character_id="+quote(t15TenMade.data)),"f");
t15RejectedTransaction(
 "UPDATE public.character_progression SET subclass_name='Champion' "+
 "WHERE character_id="+quote(t15TenMade.data)+";",
 /non-Battle-Master progression cannot retain/);
assert.equal(sql("SELECT subclass_name FROM public.character_progression "+
 "WHERE character_id="+quote(t15TenMade.data)),"Battle Master");
assert.equal(t15GrantHash(t15TenMade.data),t15BeforeTamper);
console.log("PASS C34-T15-GREEN05: original paired AFTER UPDATE validator rejects missing normalized grant and subclass switch with true PostgreSQL COMMIT rollback");
const t15RaceInput=t15Battle(randomUUID(),t15ManeuverNames.slice(0,3));
const t15Race=await Promise.all([createSubclass(t15RaceInput),createSubclass(t15RaceInput)]);
for(const res of t15Race)assert.ifError(res.error);
assert.equal(t15Race[0].data,t15Race[1].data);
assert.equal(t15Count(t15Race[0].data),3);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(t15RaceInput.creation_request_id)),1);
assert.equal(sql("SELECT has_table_privilege('authenticated','public.character_class_option_grant_instances','INSERT')"),"f");
assert.equal(sql("SELECT sheet->>'source' FROM public.players WHERE user_id="+quote(holder.id)),"ORIGINAL_NONEMPTY");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
console.log("PASS C34-T15-GREEN06: signed same-nonce race grants exactly 3 source XPHB maneuvers, legacy account, privacy, world-map unchanged");
console.log("C34 T15 original Battle Master paired signed RED->GREEN PASS: 24/31 original DDL, 5 non-map progression + 2 protected map remain. Original source handlers unchanged, reduced catalog/RLS, no production/browser/recovery acceptance.");


// T16 — held #353 source-original Wizard Savant + Signature Spells FINALIZER,
// plus demonstrated original cross-account legacy players.sheet mirror RED
// and explicitly non-original Option A character-scoped helper GREEN.
// All tests run in local-only PG17/GoTrue/PostgREST, not hosted Supabase.
sqlFile("scripts/integration/c34/c34_wizard_source_savant_signature_specimen_pg17.sql");
const t16Ids=[
 "00000000-0000-0000-0000-000000008811",
 "00000000-0000-0000-0000-000000008812",
 "00000000-0000-0000-0000-000000008813",
 "00000000-0000-0000-0000-000000008814",
 "00000000-0000-0000-0000-000000008815",
 "00000000-0000-0000-0000-000000008816",
 "00000000-0000-0000-0000-000000008817",
 "00000000-0000-0000-0000-000000008818",
 "00000000-0000-0000-0000-000000008819"
];
const t16SavantNames=[
 "I1E Ember Pin","I1E Arc Flame","I1E Ember Burst","I1E Arc Wave",
 "I1E Heat Line","I1E Star Shard","I1E Red Spiral","I1E Dawn Burst","I1E Solar Lance"
];
const t16SynthId=n=>"00000000-0000-0000-0000-"+String(16000+n).padStart(12,"0");
const t16SpellRows=Array.from({length:44},(_,i)=>[
 t16SynthId(i+1),"T16 Synthetic Wizard Spell "+String(i+1).padStart(2,"0"),
 i+1<=6?1:i+1<=10?2:3,false
]);
const t16Cantrips=[
 ...t10Spells.slice(0,3),
 ...[45,46].map(i=>[t16SynthId(i),"T16 Synthetic Wizard Cantrip "+i,0,true])
];
const t16Starting=(level)=>[
 ...t16Cantrips.slice(0,level===20?5:3),
 ...t16SpellRows.slice(0,level===20?44:10).map((s,i)=>[s[0],s[1],s[2],i<(level===20?22:6)])
];
const t16Wizard=(nonce,level=3,options={})=>{
 const base=t10WizardInput(nonce,t16Starting(level));
 const groups={},summary=[];
 const savantGates=level===20?[3,5,7,9,11,13,15,17]:[3];
 let cursor=0;
 if(options.savant!==false){
  for(const gate of savantGates){
   const count=gate===3?2:1,choices=t16SavantNames.slice(cursor,cursor+count)
      .map((name,i)=>({name,source:"XPHB",key:t16Ids[cursor+i],
        spell:{id:t16Ids[cursor+i]}}));
   cursor+=count;
   const id="wizard-evocation-savant-"+gate;
   groups[id]={kind:"spell",sourceFeature:"Evocation Savant",label:"Evocation Savant",
    subclassName:"Evoker",source:"XPHB",level:gate,count,placement:"spells",selections:choices};
   for(const x of choices)summary.push({groupId:id,key:x.key,name:x.name,source:"XPHB"});
  }
 }
 if(level===20&&options.signature!==false){
  const id="wizard-signature-spells";
  const choices=[2,3].map(i=>({key:t16Ids[i],name:t16SavantNames[i],source:"XPHB",
    spell:{id:t16Ids[i]}}));
  groups[id]={kind:"spell",sourceFeature:"Signature Spells",label:"Signature Spells",
   subclassName:"Evoker",source:"XPHB",level:20,count:2,placement:"spells",selections:choices};
  for(const x of choices)summary.push({groupId:id,key:x.key,name:x.name,source:"XPHB"});
 }
 if(options.duplicateSavant){
  groups["wizard-evocation-savant-3"].selections[1]={
    ...groups["wizard-evocation-savant-3"].selections[0]
  };
  summary[1]={...summary[0]};
 }
 const sheet={
  ...base.payload.sheet,level,subclassName:"Evoker",subclassSource:"XPHB",
  classFeatureChoices:groups,classFeatureChoiceSummary:summary,
  startingEquipmentSelections:{...base.payload.sheet.startingEquipmentSelections,
   ...(level>=5?{wealthRoll:5}:{})}
 };
 return {payload:{...base.payload,name:"T16 genuine signed Wizard "+level+" "+nonce.slice(0,8),sheet},
  magic:base.magic};
};
const t16Create=(actor,req)=>rpc(actor,"create_player_character_v3",{
 p_payload:req.payload,p_spell_choices:[],p_magic_selections:req.magic
});
const t16Owner=await signed("wizard-source-owner");
const t16Editor=await signed("wizard-linked-coeditor");
const t16Legacy='{"marker":"T16_OWNER_ACCOUNT_FROZEN","source":"T16_HISTORIC_ACCOUNT"}';
const t16Other='{"marker":"T16_OTHER_ACCOUNT_FROZEN","source":"T16_OTHER_HISTORY"}';
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t16Owner.id)+
 ",'T16 historic Wizard owner','"+t16Legacy+"'::jsonb)");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t16Editor.id)+
 ",'T16 historic linked editor','"+t16Other+"'::jsonb)");
const t16AccountHash=id=>sql("SELECT md5(sheet::text) FROM public.players WHERE user_id="+quote(id));
const t16RedHistory=t16AccountHash(t16Owner.id),t16OtherHistory=t16AccountHash(t16Editor.id);
const t16Before=t16Wizard(randomUUID(),3,{savant:false});
const t16RedBefore=await t16Create(t16Owner,t16Before);
assert.ifError(t16RedBefore.error);
assert.equal(one("public.character_spells","character_id="+quote(t16RedBefore.data)+" AND source_type='class-feature'"),0);
const t16HistoricalHash={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t16RedBefore.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t16RedBefore.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t16RedBefore.data))
};
console.log("PASS C34-T16-RED01: genuine signed XPHB Evoker lvl3 accepted without Savant BEFORE original Wizard finalizer");
sqlFile("scripts/integration/c34/c34_original_wizard_finalizer_with_legacy_mirror_pg17.sql");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.apply_wizard_signature_spell_ids_v1(uuid,jsonb,text,text)'::regprocedure))"),
 "c6d23dc8eccb824e9199ca027139a7da");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_wizard_final_v1()'::regprocedure))"),
 "3c71ad65cde45d74bef4ea63f25847ac");
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t16RedBefore.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t16RedBefore.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t16RedBefore.data))
},t16HistoricalHash);
console.log("PASS C34-T16-GREEN01: original source finalizer deferred trigger and seven immutable function MD5s installed, 25/31, no historical backfill");
const t16Three=t16Wizard(randomUUID(),3);
const t16ThreeResult=await t16Create(t16Owner,t16Three);
assert.ifError(t16ThreeResult.error);
const t16ThreeId=t16ThreeResult.data;
assert.equal(one("public.character_spells","character_id="+quote(t16ThreeId)+
 " AND source_type='class-feature' AND coalesce((raw_payload->>'forgeSavant')::boolean,false)"),2);
assert.equal(one("public.character_spells","character_id="+quote(t16ThreeId)+
 " AND source_type='class' AND coalesce((raw_payload->>'startingMagic')::boolean,false)"),13);
const t16ThreeSpellHash=t8RowHash("public.character_spells","character_id="+quote(t16ThreeId));
const t16ThreeRetry=await t16Create(t16Owner,t16Three);
assert.ifError(t16ThreeRetry.error);assert.equal(t16ThreeRetry.data,t16ThreeId);
assert.equal(t8RowHash("public.character_spells","character_id="+quote(t16ThreeId)),t16ThreeSpellHash);
assert.equal(t16AccountHash(t16Owner.id),t16RedHistory);
assert.equal(t16AccountHash(t16Editor.id),t16OtherHistory);
console.log("PASS C34-T16-GREEN02: original Savant lvl3 two unique Evocation spellbook grants; replay inert, historical accounts retained");
const t16RedTwenty=t16Wizard(randomUUID(),20);
const t16RedTwentyResult=await t16Create(t16Owner,t16RedTwenty);
assert.ifError(t16RedTwentyResult.error);
const t16RedTwentyId=t16RedTwentyResult.data;
assert.equal(one("public.character_spells","character_id="+quote(t16RedTwentyId)+
 " AND coalesce((raw_payload->>'signatureSpell')::boolean,false)"),2);
assert.equal(sql("SELECT sheet->>'marker' FROM public.players WHERE user_id="+quote(t16Owner.id)),"",
 "ORIGINAL RED signature writer must overwrite historic account marker");
assert.equal(sql("SELECT sheet#>>'{signatureSpells,0,name}' FROM public.players WHERE user_id="+quote(t16Owner.id)),
 "I1E Ember Burst");
console.log("PASS C34-T16-RED02: source-original signed Wizard lvl20 Signature writer overwrites owner's unrelated legacy account snapshot");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert) "+
 "VALUES("+quote(t16RedTwentyId)+","+quote(t16Editor.id)+",false,true,false)");
const t16Signature2=JSON.stringify([t16Ids[2],t16Ids[3]]).replaceAll("'","''");
sql("SELECT private.apply_wizard_signature_spell_ids_v1("+quote(t16RedTwentyId)+
 ",'"+t16Signature2+"'::jsonb,'creation','shared_character_forge_player_v2')");
assert.equal(sql("SELECT sheet->>'marker' FROM public.players WHERE user_id="+quote(t16Editor.id)),"",
 "ORIGINAL RED privileged Wizard helper must overwrite coeditor historical snapshot");
console.log("PASS C34-T16-RED03: source-original Wizard Signature also overwrites a separately signed linked co-editor account");
const t16PreserveAfterRed={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t16RedTwentyId)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t16RedTwentyId))
};
sqlFile("scripts/integration/c34/c34_wizard_option_a_character_scoped_signature_candidate_pg17.sql");
assert.notEqual(sql("SELECT md5(pg_get_functiondef('private.apply_wizard_signature_spell_ids_v1(uuid,jsonb,text,text)'::regprocedure))"),
 "c6d23dc8eccb824e9199ca027139a7da");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_wizard_final_v1()'::regprocedure))"),
 "3c71ad65cde45d74bef4ea63f25847ac");
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t16RedTwentyId)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t16RedTwentyId))
},t16PreserveAfterRed,"T16 helper replacement must not backfill old RED canonical rows");
console.log("PASS C34-T16-GREEN03: explicitly NON ORIGINAL Wizard Option A helper replaces only legacy mirror, preserves source handlers and existing character rows");
const t16GreenOwner=await signed("wizard-option-a-owner");
const t16GreenEditor=await signed("wizard-option-a-linked");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t16GreenOwner.id)+
 ",'T16 safe Wizard owner','"+t16Legacy+"'::jsonb)");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t16GreenEditor.id)+
 ",'T16 safe Wizard editor','"+t16Other+"'::jsonb)");
const t16OwnerBefore=t16AccountHash(t16GreenOwner.id),t16EditorBefore=t16AccountHash(t16GreenEditor.id);
const t16Twenty=t16Wizard(randomUUID(),20);
const t16Green=await t16Create(t16GreenOwner,t16Twenty);
assert.ifError(t16Green.error);
const t16TwentyId=t16Green.data;
assert.equal(one("public.character_spells","character_id="+quote(t16TwentyId)+
 " AND source_type='class-feature' AND coalesce((raw_payload->>'forgeSavant')::boolean,false)"),9);
assert.equal(one("public.character_spells","character_id="+quote(t16TwentyId)+
 " AND coalesce((raw_payload->>'signatureSpell')::boolean,false)"),2);
assert.equal(sql("SELECT sheet#>>'{signatureSpells,0,name}' FROM public.character_sheets "+
 "WHERE character_id="+quote(t16TwentyId)),"I1E Ember Burst");
assert.equal(sql("SELECT count(*) FROM public.character_spells WHERE character_id="+quote(t16TwentyId)+
 " AND coalesce((raw_payload->>'signatureSpell')::boolean,false) AND always_available "+
 "AND prepared AND uses_max=1 AND uses_remaining=1 AND recharge='short_rest'"),"2");
assert.equal(t16AccountHash(t16GreenOwner.id),t16OwnerBefore);
assert.equal(t16AccountHash(t16GreenEditor.id),t16EditorBefore);
const t16GreenHashes={
 spells:t8RowHash("public.character_spells","character_id="+quote(t16TwentyId)),
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t16TwentyId)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t16TwentyId))
};
const t16Replay=await t16Create(t16GreenOwner,t16Twenty);
assert.ifError(t16Replay.error);assert.equal(t16Replay.data,t16TwentyId);
assert.deepEqual({
 spells:t8RowHash("public.character_spells","character_id="+quote(t16TwentyId)),
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t16TwentyId)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t16TwentyId))
},t16GreenHashes);
console.log("PASS C34-T16-GREEN04: real signed lvl20 9 original Savant grants + two canonical Signature spells and short-rest uses; immutable replay, account history unchanged");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert) "+
 "VALUES("+quote(t16TwentyId)+","+quote(t16GreenEditor.id)+",false,true,false)");
sql("SELECT private.apply_wizard_signature_spell_ids_v1("+quote(t16TwentyId)+
 ",'"+t16Signature2+"'::jsonb,'creation','shared_character_forge_player_v2')");
assert.equal(t16AccountHash(t16GreenOwner.id),t16OwnerBefore);
assert.equal(t16AccountHash(t16GreenEditor.id),t16EditorBefore);
console.log("PASS C34-T16-GREEN05: character-scoped Signature re-projection with linked co-editor leaves BOTH historical account sheets unchanged");
async function t16Reject(spec,regex){
 const nonce=randomUUID(),req=t16Wizard(nonce,spec.level||3,spec);
 const prior={
  grants:grantCounts(),spells:Number(sql("SELECT count(*) FROM public.character_spells")),
  items:Number(sql("SELECT count(*) FROM public.inventory_items")),
  owner:t16AccountHash(t16GreenOwner.id),editor:t16AccountHash(t16GreenEditor.id)
 };
 const got=await t16Create(t16GreenOwner,req);
 rejected(got,"original Wizard Savant / Signature must reject invalid source request");
 assert.match(got.error.message,regex);
 assert.equal(one("public.characters","creation_request_id="+quote(nonce)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(nonce)),0);
 assert.deepEqual(grantCounts(),prior.grants);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_spells")),prior.spells);
 assert.equal(Number(sql("SELECT count(*) FROM public.inventory_items")),prior.items);
 assert.equal(t16AccountHash(t16GreenOwner.id),prior.owner);
 assert.equal(t16AccountHash(t16GreenEditor.id),prior.editor);
}
await t16Reject({savant:false},/Evocation Savant requires a Forge choice group/);
await t16Reject({duplicateSavant:true},/contains empty or duplicate selections|Savant spellbook selections must be distinct/);
await t16Reject({level:20,signature:false},/A level-20 Wizard created in Player Forge requires a Signature Spells choice group/);
console.log("PASS C34-T16-GREEN06: missing Savant, duplicate and missing level20 Signature reject atomically with nonce/gear/spell/feat/account isolation");
const t16RaceReq=t16Wizard(randomUUID(),3);
const t16Race=await Promise.all([t16Create(t16GreenOwner,t16RaceReq),t16Create(t16GreenOwner,t16RaceReq)]);
for(const rs of t16Race)assert.ifError(rs.error);
assert.equal(t16Race[0].data,t16Race[1].data);
assert.equal(one("public.character_spells","character_id="+quote(t16Race[0].data)+
 " AND source_type='class-feature' AND coalesce((raw_payload->>'forgeSavant')::boolean,false)"),2);
assert.equal(t16AccountHash(t16GreenOwner.id),t16OwnerBefore);
assert.equal(t16AccountHash(t16GreenEditor.id),t16EditorBefore);
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
console.log("PASS C34-T16-GREEN07: genuine signed Wizard nonce concurrency, GM secret, legacy accounts and protected map unchanged");
console.log("C34 T16 original Wizard Savant/Signature SOURCE RED + deliberately non-original Option A signature projection GREEN: 25/31 original deferred DDL, four non-map progression + two protected world map remain; reduced synthetic spell/catalog/role data, no production/browser/restore acceptance.");


// T17 — held #360 original EFA Artificer Magic Item Plans deferred acquisition.
// Original helper first runs with historical account mirror ON for real signed
// RED; explicit Option A compatible candidate differs by mirror removal ONLY.
// Source EFA class / six option IDs / two XDMG item IDs are exactly archived;
// level2 starting-spell count is an explicitly reduced disposable test parameter.
sqlFile("scripts/integration/c34/c34_artificer_source_plan_catalog_specimen_pg17.sql");
const t17Plan=[
 {key:"artificer-plan:1-shield|EFA",id:"bee85784-f6cd-416d-9c0d-cb9f6fbdadaf",name:"+1 Shield"},
 {key:"artificer-plan:1-wand-of-the-war-mage|EFA",id:"c3e113c1-8f41-4028-9ca5-2f123c321818",name:"+1 Wand of the War Mage"},
 {key:"artificer-plan:1-weapon|EFA",id:"f38fac21-028d-4314-a170-f1b171a9ed75",name:"+1 Weapon"},
 {key:"artificer-plan:1-wraps-of-unarmed-power|EFA",id:"cdd0e441-d773-4d01-90a4-c3e3e3e13b76",name:"+1 Wraps of Unarmed Power"}
];
const t17Wildcard={key:"artificer-plan:common-magic-item-that-isn-t-a-potion-a-scroll-or-cursed|EFA",
 id:"f8897bf9-5bb5-4e4f-8280-ad2a2e941112",name:"Common magic item that isn't a Potion, a Scroll, or cursed"};
const t17Armor={key:"artificer-plan:1-armor|EFA",id:"eda4194f-7d01-44e4-a78c-79f29b7a83e2",name:"+1 Armor"};
const t17Prosthetic="8adeb0df-1434-41f3-8702-1e1e3e0b5da7";
const t17Potion="d0f8d472-b20f-402b-8405-b65a4330d348";
const t17Magic=[t10Spells[0],t10Spells[1],t10Spells[3],t10Spells[4]];
const t17Group=(slot,opt,item)=>{
 const g={ownerType:"class-option",ownerKey:"artificer",placement:"class",
  source:"EFA",label:"Magic Item Plan",level:2,
  metadata:{family:"artificer-plan",slot},
  fields:{plan:{kind:"option",count:1,required:true,
   selections:[{key:opt.key,value:opt.key,name:opt.name,source:"EFA"}]}}};
 if(item!==undefined)g.fields["magic-item-child"]={
   kind:"item",count:1,required:true,metadata:{planOptionKey:opt.key},
   selections:item===null?[]:[{key:item,value:item,name:"Source-qualified item",source:"XDMG"}]
 };
 return g;
};
const t17Art=(nonce,slots=t17Plan.map(x=>[x]))=>{
 const base=t10WizardInput(nonce,t17Magic);
 const artChoices=Object.fromEntries(slots.map(([opt,item],i)=>
  ["artificer-plan-slot-"+(i+1),t17Group(i+1,opt,item)]));
 return {payload:{...base.payload,name:"T17 signed EFA Artificer "+nonce.slice(0,8),
  sheet:{...base.payload.sheet,classKey:"artificer",level:2,
   startingMagicSelections:base.payload.sheet.startingMagicSelections.map(c=>({
    ...c,source_key:"artificer"
   })),
   sourceChoices:{...base.payload.sheet.sourceChoices,...artChoices}
  }},
  magic:base.magic};
};
const t17Create=(actor,req)=>rpc(actor,"create_player_character_v3",{
 p_payload:req.payload,p_spell_choices:[],p_magic_selections:req.magic
});
const t17GrantCount=id=>one("public.character_class_option_grant_instances",
 "character_id="+quote(id)+" AND option_type='artificer-plan'");
const t17GrantsHash=id=>t8RowHash("public.character_class_option_grant_instances",
 "character_id="+quote(id)+" AND option_type='artificer-plan'");
const t17Projection=id=>sql("SELECT sheet#>>'{classFeatureChoices,artificer-magic-item-plans,count}' "+
 "FROM public.character_sheets WHERE character_id="+quote(id));
const t17SummaryKeys=id=>sql("SELECT string_agg(e.item->>'key',',' ORDER BY e.ordinality) "+
  "FROM public.character_sheets cs "+
  "CROSS JOIN LATERAL jsonb_array_elements(cs.sheet->'classFeatureChoiceSummary') "+
  "WITH ORDINALITY AS e(item,ordinality) WHERE cs.character_id="+quote(id)+
  " AND e.item->>'groupId'='artificer-magic-item-plans'");
const t17SummaryHash=id=>sql("SELECT md5((sheet->'classFeatureChoiceSummary')::text) "+
  "FROM public.character_sheets WHERE character_id="+quote(id));
const t17AccountHash=id=>sql("SELECT md5(sheet::text) FROM public.players WHERE user_id="+quote(id));
const t17RedOwner=await signed("artificer-original-red-owner");
const t17RedEditor=await signed("artificer-original-red-linked");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t17RedOwner.id)+
 ",'T17 original Artificer owner','{\"source\":\"HISTORIC_T17_OWNER\",\"marker\":\"T17_ACCOUNT_FROZEN\"}'::jsonb)");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t17RedEditor.id)+
 ",'T17 original Artificer linked coeditor','{\"source\":\"HISTORIC_T17_EDITOR\",\"marker\":\"T17_EDITOR_FROZEN\"}'::jsonb)");
const t17RedInput=t17Art(randomUUID());
const t17RedBefore=await t17Create(t17RedOwner,t17RedInput);
assert.ifError(t17RedBefore.error);
assert.equal(t17GrantCount(t17RedBefore.data),0);
assert.equal(t17Projection(t17RedBefore.data),"");
const t17RedHashes={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t17RedBefore.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t17RedBefore.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t17RedBefore.data))
};
console.log("PASS C34-T17-RED01: source-authentic signed EFA Artificer first-create has no original Magic Item Plan grants before trigger");
sqlFile("scripts/integration/c34/c34_original_artificer_plans_with_legacy_mirror_pg17.sql");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.sync_character_artificer_plan_projection_v1(uuid)'::regprocedure))"),
 "5ebf572db01143e9b523c7dba0d43ad5");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_artificer_plans_v1()'::regprocedure))"),
 "67766989a466b82f170b5e00f9154e24");
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t17RedBefore.data)),
 progression:t8RowHash("public.character_progression","character_id="+quote(t17RedBefore.data)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t17RedBefore.data))
},t17RedHashes,"T17 no historical pre-trigger backfill");
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),29);
console.log("PASS C34-T17-GREEN01: all six source-original Artificer private functions and original deferred trigger co-resident, 26/31; RED rows unchanged");
const t17Original=await t17Create(t17RedOwner,t17Art(randomUUID()));
assert.ifError(t17Original.error);
assert.equal(t17GrantCount(t17Original.data),4);
assert.equal(t17Projection(t17Original.data),"",
 "ORIGINAL SOURCE RED: Artificer plan projector must fail to create missing classFeatureChoices parent");
assert.equal(sql("SELECT sheet->'classFeatureChoices' IS NULL FROM public.character_sheets "+
 "WHERE character_id="+quote(t17Original.data)),"t");
assert.equal(sql("SELECT sheet->>'marker' FROM public.players WHERE user_id="+quote(t17RedOwner.id)),"",
 "ORIGINAL RED Artificer mirror unexpectedly preserved historical account marker");
console.log("PASS C34-T17-RED02: genuine source-original Artificer creates 4 grants but FAILS NULL-parent projection and overwrites creator's historical account");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert) "+
 "VALUES("+quote(t17Original.data)+","+quote(t17RedEditor.id)+",false,true,false)");
sql("SELECT private.sync_character_artificer_plan_projection_v1("+quote(t17Original.data)+")");
assert.equal(sql("SELECT sheet->>'marker' FROM public.players WHERE user_id="+quote(t17RedEditor.id)),"",
 "ORIGINAL RED privileged plan projector must overwrite linked editor account");
const t17RedAfter={
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t17Original.data)),
 grants:t17GrantsHash(t17Original.data)
};
console.log("PASS C34-T17-RED03: unchanged original source Artificer helper overwrites a separately signed linked editor's account snapshot");
sqlFile("scripts/integration/c34/c34_artificer_option_a_character_scoped_projection_candidate_pg17.sql");
assert.notEqual(sql("SELECT md5(pg_get_functiondef('private.sync_character_artificer_plan_projection_v1(uuid)'::regprocedure))"),
 "5ebf572db01143e9b523c7dba0d43ad5");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.materialize_player_forge_artificer_plans_v1()'::regprocedure))"),
 "67766989a466b82f170b5e00f9154e24");
assert.deepEqual({
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t17Original.data)),
 grants:t17GrantsHash(t17Original.data)
},t17RedAfter,"new Artificer Option A candidate must not rewrite RED historic rows");
console.log("PASS C34-T17-GREEN02: explicitly NON-ORIGINAL NULL-parent plus scoped Option A Artificer projector activated; original materializer retains exact source body");
const t17SafeOwner=await signed("artificer-option-a-owner");
const t17SafeEditor=await signed("artificer-option-a-coeditor");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t17SafeOwner.id)+
 ",'T17 safe owner','{\"source\":\"T17_SAFE_ACCOUNT\",\"marker\":\"T17_OWNER_FROZEN\"}'::jsonb)");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t17SafeEditor.id)+
 ",'T17 safe coeditor','{\"source\":\"T17_SAFE_EDITOR\",\"marker\":\"T17_EDITOR_FROZEN\"}'::jsonb)");
const t17OwnerHash=t17AccountHash(t17SafeOwner.id),t17EditorHash=t17AccountHash(t17SafeEditor.id);
const t17FixedReq=t17Art(randomUUID());
const t17Fixed=await t17Create(t17SafeOwner,t17FixedReq);
assert.ifError(t17Fixed.error);
const t17FixedId=t17Fixed.data;
assert.equal(t17GrantCount(t17FixedId),4);
assert.equal(t17Projection(t17FixedId),"4");
assert.equal(sql("SELECT jsonb_array_length(sheet->'classFeatureChoiceSummary') "+
  "FROM public.character_sheets WHERE character_id="+quote(t17FixedId)),"4",
  "Artificer canonical projection must keep source-authorized group/summary counts aligned");
assert.equal(t17SummaryKeys(t17FixedId),t17Plan.map(x=>x.key).join(","),
  "Artificer class summary must enumerate each source-owned plan once in slot order");

assert.equal(sql("SELECT string_agg(o.option_key,',' ORDER BY g.instance_key) FROM "+
 "public.character_class_option_grant_instances g JOIN public.class_feature_option_catalog o "+
 "ON o.id=g.option_catalog_id WHERE g.character_id="+quote(t17FixedId)+
 " AND g.option_type='artificer-plan'"),t17Plan.map(x=>x.key).join(","));
assert.equal(one("public.character_class_option_grant_instances",
 "character_id="+quote(t17FixedId)+" AND option_type='artificer-plan' AND acquired_level=2 "+
 "AND metadata->>'materializesInventory'='false'"),4);
assert.equal(t17AccountHash(t17SafeOwner.id),t17OwnerHash);
assert.equal(t17AccountHash(t17SafeEditor.id),t17EditorHash);
const t17FixedSummaryHash=t17SummaryHash(t17FixedId);
const t17FixedHash={
 grant:t17GrantsHash(t17FixedId),
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t17FixedId)),
 prog:t8RowHash("public.character_progression","character_id="+quote(t17FixedId)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t17FixedId))
};
const t17Replay=await t17Create(t17SafeOwner,t17FixedReq);
assert.ifError(t17Replay.error);assert.equal(t17Replay.data,t17FixedId);
assert.deepEqual({
 grant:t17GrantsHash(t17FixedId),
 sheet:t8RowHash("public.character_sheets","character_id="+quote(t17FixedId)),
 prog:t8RowHash("public.character_progression","character_id="+quote(t17FixedId)),
 spells:t8RowHash("public.character_spells","character_id="+quote(t17FixedId))
},t17FixedHash);
console.log("PASS C34-T17-GREEN03: signed original four fixed EFA plans, canonical projection, 4 correct slot levels, no physical plan grants, idempotent nonce and frozen account");
const t17WildInput=t17Art(randomUUID(),[[t17Plan[0]],[t17Wildcard,t17Prosthetic],[t17Plan[2]],[t17Plan[3]]]);
const t17Wild=await t17Create(t17SafeOwner,t17WildInput);
assert.ifError(t17Wild.error);
assert.equal(t17GrantCount(t17Wild.data),4);
assert.equal(t17Projection(t17Wild.data),"4");
assert.equal(t17SummaryKeys(t17Wild.data),[t17Plan[0].key,t17Wildcard.key,t17Plan[2].key,t17Plan[3].key].join(","));
assert.equal(sql("SELECT choices#>>'{child,key}' FROM public.character_class_option_grant_instances WHERE "+
 "character_id="+quote(t17Wild.data)+" AND instance_key='artificer-plan-2'"),t17Prosthetic);
assert.equal(sql("SELECT sheet#>>'{classFeatureChoices,artificer-magic-item-plans,selections,1,item,key}' "+
 "FROM public.character_sheets WHERE character_id="+quote(t17Wild.data)),t17Prosthetic);
assert.equal(t17AccountHash(t17SafeOwner.id),t17OwnerHash);
console.log("PASS C34-T17-GREEN04: real source XDMG Prosthetic Limb wildcard grants a plan, not a physical limb, without account overwrite");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert) "+
 "VALUES("+quote(t17FixedId)+","+quote(t17SafeEditor.id)+",false,true,false)");
sql("SELECT private.sync_character_artificer_plan_projection_v1("+quote(t17FixedId)+")");
assert.equal(t17AccountHash(t17SafeOwner.id),t17OwnerHash);
assert.equal(t17AccountHash(t17SafeEditor.id),t17EditorHash);
assert.equal(t17Projection(t17FixedId),"4");
assert.equal(t17SummaryHash(t17FixedId),t17FixedSummaryHash,
 "re-projection must not duplicate or reorder the Artificer choice summary");
console.log("PASS C34-T17-GREEN05: linked owner and coeditor historical accounts remain unchanged after canonical re-projection");
async function t17Reject(slots,rx){
 const input=t17Art(randomUUID(),slots),before={
  grants:grantCounts(),items:Number(sql("SELECT count(*) FROM public.inventory_items")),
  spells:Number(sql("SELECT count(*) FROM public.character_spells")),
  art:Number(sql("SELECT count(*) FROM public.character_class_option_grant_instances WHERE option_type='artificer-plan'")),
  owner:t17AccountHash(t17SafeOwner.id),editor:t17AccountHash(t17SafeEditor.id)
 };
 const res=await t17Create(t17SafeOwner,input);
 rejected(res,"invalid original Artificer plan/source selection");
 assert.match(res.error.message,rx);
 assert.equal(one("public.characters","creation_request_id="+quote(input.payload.creation_request_id)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(input.payload.creation_request_id)),0);
 assert.deepEqual(grantCounts(),before.grants);
 assert.equal(Number(sql("SELECT count(*) FROM public.inventory_items")),before.items);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_spells")),before.spells);
 assert.equal(Number(sql("SELECT count(*) FROM public.character_class_option_grant_instances WHERE option_type='artificer-plan'")),before.art);
 assert.equal(t17AccountHash(t17SafeOwner.id),before.owner);
 assert.equal(t17AccountHash(t17SafeEditor.id),before.editor);
}
await t17Reject(t17Plan.slice(0,3).map(x=>[x]),/missing Magic Item Plan slot 4/);
await t17Reject([[t17Plan[0]],[t17Plan[0]],[t17Plan[2]],[t17Plan[3]]],/already a learned Magic Item Plan/);
await t17Reject([[t17Armor],[t17Plan[1]],[t17Plan[2]],[t17Plan[3]]],/requires Artificer level 6/);
await t17Reject([[t17Plan[0]],[t17Wildcard,null],[t17Plan[2]],[t17Plan[3]]],/requires one concrete magic item/);
await t17Reject([[t17Plan[0]],[t17Wildcard,t17Potion],[t17Plan[2]],[t17Plan[3]]],/selected item is not legal/);
await t17Reject([[t17Plan[0]],[{key:"artificer-plan:invented|EFA",name:"Invented"}],[t17Plan[2]],[t17Plan[3]]],/references an unknown plan/);
console.log("PASS C34-T17-GREEN06: six original missing/duplicate/prerequisite/child/potion/forged-plan cases atomically roll back nonce, inventory, grants, spells and accounts");
const t17Fighter=await createSubclass(sourceAuthority(randomUUID()));
assert.ifError(t17Fighter.error);
assert.equal(t17GrantCount(t17Fighter.data),0);
const t17RaceInput=t17Art(randomUUID());
const t17Race=await Promise.all([t17Create(t17SafeOwner,t17RaceInput),t17Create(t17SafeOwner,t17RaceInput)]);
for(const x of t17Race)assert.ifError(x.error);
assert.equal(t17Race[0].data,t17Race[1].data);
assert.equal(one("public.characters","creation_request_id="+quote(t17RaceInput.payload.creation_request_id)),1);
assert.equal(t17GrantCount(t17Race[0].data),4);
assert.equal(one("private.player_creation_intent_reservations_v1",
 "request_id="+quote(t17RaceInput.payload.creation_request_id)),1);
assert.equal(t17AccountHash(t17SafeOwner.id),t17OwnerHash);
assert.equal(t17AccountHash(t17SafeEditor.id),t17EditorHash);
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
console.log("PASS C34-T17-GREEN07: original Artificer skips Fighter, genuine signed concurrent nonce produces one four-plan actor; privacy and protected map intact");
console.log("C34 T17 original EFA Artificer SOURCE RED + deliberately non-original Option A scoped helper GREEN: 26/31 original trigger DDL, 3 Warlock non-map and 2 protected world map remain; reduced lvl2 starting-spell fixture, source original null-parent conditional retained, NO production parity.");

// T18 — the THREE ORIGINAL XPHB Warlock deferred handlers from held #355/#356,
// now joined after all 26 T17 originals in this disposable signed PG17 fixture.
// Original IDs, handlers and event timings are NEVER rewritten or short-circuited.
sqlFile("scripts/integration/c34/c34_warlock_source_and_original_two_guards_pg17.sql");
const t18ClassId="6792abd0-1fd9-44fb-ae4c-56c307ab791a";
const t18Blast="47d3fd14-695b-4d54-a3fb-9c210ed59952";
const t18Poison="27d42a4f-4fbc-44c2-8f8c-e8d68978ef98";
const t18Spells=[[t18Blast,"Eldritch Blast",0,true],[t18Poison,"Poison Spray",0,true]];
const t18OptionKeys={
 "Pact of the Blade":"optional-feature:pact-of-the-blade|XPHB",
 "Armor of Shadows":"optional-feature:armor-of-shadows|XPHB",
 "Eldritch Mind":"optional-feature:eldritch-mind|XPHB",
 "Agonizing Blast":"optional-feature:agonizing-blast|XPHB",
 "Devil's Sight":"optional-feature:devils-sight|XPHB",
 "Thirsting Blade":"optional-feature:thirsting-blade|XPHB"
};
const t18Group=(slot,name,child=null)=>{
 const key=t18OptionKeys[name];assert.ok(key,"T18 cannot invent Warlock source option "+name);
 const level=slot===1?1:2;
 const group={placement:"class",ownerType:"class-option",ownerKey:"warlock",
  label:"Eldritch Invocation",level,
  metadata:{family:"eldritch-invocation",slot,acquisitionLevel:level},
  fields:{invocation:{kind:"option",count:1,required:true,
   selections:[{key,name,source:"XPHB"}]}}};
 if(child!==null)group.fields["child-agonizing-blast"]={
  kind:"spell",count:1,required:true,
  activeWhen:{groupId:"warlock-invocation-slot-"+slot,fieldId:"invocation",values:[key]},
  selections:[{key:child,value:child,name:"Eldritch Blast",source:"XPHB"}]
 };
 return group;
};
const t18Make=(nonce,level=1,entries=[[1,"Pact of the Blade"]])=>{
 const w=t10WizardInput(nonce,t18Spells);
 const sourceChoices=Object.fromEntries(entries.map(([slot,name,child])=>
  ["warlock-invocation-slot-"+slot,t18Group(slot,name,child??null)]));
 return {payload:{...w.payload,name:"T18 original XPHB Warlock "+nonce.slice(0,8),
  sheet:{...w.payload.sheet,classKey:"warlock",level,
   // The inherited disposable equipment adapter accepts only package A.
   // This is not the authentic XPHB Warlock starting-item catalog/wealth parity.
   startingEquipmentSelections:{...w.payload.sheet.startingEquipmentSelections,
    mode:"package",classOption:"A"},
   startingMagicSelections:w.payload.sheet.startingMagicSelections.map(x=>({
    ...x,source_key:"warlock"
   })),sourceChoices
  }},
  magic:w.magic
 };
};
const t18Create=(actor,req)=>rpc(actor,"create_player_character_v3",{
 p_payload:req.payload,p_spell_choices:[],p_magic_selections:req.magic
});
const t18Grants=id=>one("public.character_class_option_grant_instances",
 "character_id="+quote(id)+" AND option_type='eldritch-invocation'");
const t18GrantHash=id=>t8RowHash("public.character_class_option_grant_instances",
 "character_id="+quote(id)+" AND option_type='eldritch-invocation'");
const t18AccountHash=id=>sql("SELECT md5(sheet::text) FROM public.players WHERE user_id="+quote(id));
const t18Owner=await signed("warlock-source-owner");
const t18Editor=await signed("warlock-linked-editor");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t18Owner.id)+
 ",'T18 historic Warlock owner','{\"marker\":\"T18_LEGACY_OWNER_FROZEN\"}'::jsonb)");
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t18Editor.id)+
 ",'T18 historic Warlock editor','{\"marker\":\"T18_LEGACY_EDITOR_FROZEN\"}'::jsonb)");
const t18History=t18AccountHash(t18Owner.id),t18EditorHistory=t18AccountHash(t18Editor.id);
assert.equal(sql("SELECT class_id::text FROM public.class_level_progression WHERE class_id="+quote(t18ClassId)+" LIMIT 1"),t18ClassId);
const t18RedNonce=randomUUID();
const t18Red=await t18Create(t18Owner,t18Make(t18RedNonce));
rejected(t18Red,"T18 original two guards must reject new Warlock without acquisition");
assert.match(t18Red.error.message,/requires exactly 1 normalized Invocation instance|requires exactly 1 source-owned Eldritch Invocation|Warlock/i);
assert.equal(one("public.characters","creation_request_id="+quote(t18RedNonce)),0);
assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(t18RedNonce)),0);
assert.equal(t18AccountHash(t18Owner.id),t18History);
console.log("PASS C34-T18-RED01: signed source-valid Warlock rejected with 2 original guards but without original acquisition; nonce/account rollback");

sqlFile("scripts/integration/c34/c34_original_warlock_acquisition_three_triggers_pg17.sql");
for(const [name,md5] of [
 ["private.reject_unmarked_legacy_warlock_invocations_v1()","631fbb585f47e71a619ca8ac8e212407"],
 ["private.validate_existing_normalized_warlock_invocations_v2()","4f1752db655b6ba490113f604c7583ef"],
 ["private.validate_and_materialize_player_forge_class_options_v1()","6df5aee6f0519c9c77758d6e887ed8e4"]])
 assert.equal(sql("SELECT md5(pg_get_functiondef('"+name+"'::regprocedure))"),md5);
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' AND c.relname IN "+
 "('character_progression','character_sheets','characters','inventory_items')")),32);
console.log("PASS C34-T18-GREEN01: all 3 original Warlock deferred DDL enabled with pinned original source bodies, 29/31 combined originals");

const t18OneReq=t18Make(randomUUID()),t18One=await t18Create(t18Owner,t18OneReq);
assert.ifError(t18One.error);
assert.equal(t18Grants(t18One.data),1);
assert.equal(sql("SELECT acquired_level FROM public.character_class_option_grant_instances WHERE character_id="+quote(t18One.data)+" AND option_type='eldritch-invocation'"),"1");
const t18OneHash=t18GrantHash(t18One.data);
assert.equal((await t18Create(t18Owner,t18OneReq)).data,t18One.data);
assert.equal(t18GrantHash(t18One.data),t18OneHash);
assert.equal(t18AccountHash(t18Owner.id),t18History);
console.log("PASS C34-T18-GREEN02: signed Warlock1 creates one source-owned Pact invocation with canonical spell+nonce and historical account isolation");

const t18Lvl2=[[1,"Pact of the Blade"],[2,"Agonizing Blast",t18Blast],[3,"Eldritch Mind"]];
const t18TwoReq=t18Make(randomUUID(),2,t18Lvl2);
const t18Two=await t18Create(t18Owner,t18TwoReq);
assert.ifError(t18Two.error);
assert.equal(t18Grants(t18Two.data),3);
assert.equal(sql("SELECT choices#>>'{child,value}' FROM public.character_class_option_grant_instances "+
 "WHERE character_id="+quote(t18Two.data)+" AND instance_key='warlock-invocation-slot-2'"),t18Blast);
assert.equal(sql("SELECT string_agg(acquired_level::text,',' ORDER BY instance_key) FROM "+
 "public.character_class_option_grant_instances WHERE character_id="+quote(t18Two.data)+
 " AND option_type='eldritch-invocation'"),"1,2,2");
const t18TwoHash=t18GrantHash(t18Two.data);
assert.equal((await t18Create(t18Owner,t18TwoReq)).data,t18Two.data);
assert.equal(t18GrantHash(t18Two.data),t18TwoHash);
assert.equal(t18AccountHash(t18Owner.id),t18History);
console.log("PASS C34-T18-GREEN03: signed Warlock2 materializes 3 original slots with XPHB Agonizing Blast child and immutable replay");

sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert) VALUES("+
 quote(t18Two.data)+","+quote(t18Editor.id)+",true,false,false)");
assert.equal(t18AccountHash(t18Editor.id),t18EditorHistory);
const t18Alter=(id,label)=>"UPDATE public.character_progression SET level_choices=level_choices||"+
 "'{\"c34T18\":\""+label+"\"}'::jsonb WHERE character_id="+quote(id);
sql(t18Alter(t18Two.data,"original-validator-present"));
assert.equal(t18GrantHash(t18Two.data),t18TwoHash);
assert.equal(t18AccountHash(t18Owner.id),t18History);
assert.equal(t18AccountHash(t18Editor.id),t18EditorHistory);
console.log("PASS C34-T18-GREEN04: original UPDATE validator accepts valid normalized grants and both historical account snapshots stay frozen");

async function t18Reject(label,level,entries,matcher){
 const req=t18Make(randomUUID(),level,entries);
 const before={grant:Number(sql("SELECT count(*) FROM public.character_class_option_grant_instances")),
  character:Number(sql("SELECT count(*) FROM public.characters")),
  nonce:Number(sql("SELECT count(*) FROM private.player_creation_intent_reservations_v1")),
  item:Number(sql("SELECT count(*) FROM public.inventory_items")),
  spell:Number(sql("SELECT count(*) FROM public.character_spells")),
  owner:t18AccountHash(t18Owner.id),editor:t18AccountHash(t18Editor.id)};
 const res=await t18Create(t18Owner,req);
 rejected(res,"T18 original source invalid "+label);
 assert.match(res.error.message,matcher);
 assert.equal(one("public.characters","creation_request_id="+quote(req.payload.creation_request_id)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1",
  "request_id="+quote(req.payload.creation_request_id)),0);
 assert.deepEqual({grant:Number(sql("SELECT count(*) FROM public.character_class_option_grant_instances")),
  character:Number(sql("SELECT count(*) FROM public.characters")),
  nonce:Number(sql("SELECT count(*) FROM private.player_creation_intent_reservations_v1")),
  item:Number(sql("SELECT count(*) FROM public.inventory_items")),
  spell:Number(sql("SELECT count(*) FROM public.character_spells")),
  owner:t18AccountHash(t18Owner.id),editor:t18AccountHash(t18Editor.id)},before);
}
await t18Reject("missing-third-slot",2,t18Lvl2.slice(0,2),/requires exactly 3 source-owned Eldritch Invocation|Invocation/i);
await t18Reject("nonrepeatable-duplicate",2,[[1,"Pact of the Blade"],[2,"Armor of Shadows"],[3,"Armor of Shadows"]],/not repeatable/i);
await t18Reject("illegal-level",1,[[1,"Thirsting Blade"]],/not available at the acquisition level|Warlock/i);
await t18Reject("missing-Agonizing-child",2,[[1,"Pact of the Blade"],[2,"Agonizing Blast"],[3,"Eldritch Mind"]],/dependent source choice|Agonizing Blast/i);
await t18Reject("wrong-cantrip",2,[[1,"Pact of the Blade"],[2,"Agonizing Blast","00000000-0000-0000-0000-000000000901"],[3,"Eldritch Mind"]],/preferred Warlock damage cantrip|cantrip/i);
console.log("PASS C34-T18-GREEN05: source-owned missing/duplicate/level/child/illegal-spell options reject and atomically roll back all canonical tables");

const t18RaceReq=t18Make(randomUUID(),2,t18Lvl2);
const t18Race=await Promise.all([t18Create(t18Owner,t18RaceReq),t18Create(t18Owner,t18RaceReq)]);
for(const r of t18Race)assert.ifError(r.error);
assert.equal(t18Race[0].data,t18Race[1].data);
assert.equal(t18Grants(t18Race[0].data),3);
assert.equal(one("public.characters","creation_request_id="+quote(t18RaceReq.payload.creation_request_id)),1);
assert.equal(one("private.player_creation_intent_reservations_v1",
 "request_id="+quote(t18RaceReq.payload.creation_request_id)),1);
assert.equal(t18AccountHash(t18Owner.id),t18History);
assert.equal(t18AccountHash(t18Editor.id),t18EditorHistory);
assert.equal(sql("SELECT secret FROM public.characters WHERE id="+quote(characterId)),"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
console.log("PASS C34-T18-GREEN06: concurrent same nonce creates one source-owned Warlock, 3 Invocation grants, unchanged privacy and no world-map trigger");
console.log("C34 T18 Warlock 29/31 original non-map DDL in disposable signed PG17; two owner-protected world-map triggers excluded. Source-provenance catalogs RED/GREEN only, NOT production parity or release.");


// T19 — source-original #345 P1.3 stages 1→3 were installed by unchanged
// signed I1C *before* T1. This is a genuine post-T18 signed coexistence
// acceptance, NOT a second migration or a runtime/browser replacement.
// All 29 original non-map triggers remain enabled. No world map objects touched.
const t19SourceMd5=(name)=>sql("SELECT md5(pg_get_functiondef('"+name+"'::regprocedure))");
for(const routine of [
 "public.get_npc_profile_visible_v1(uuid)",
 "public.get_npc_dossier_admin_v1(uuid)",
 "public.get_character_editor_narrative_v1(uuid)",
 "public.can_edit_creator_backstory_v1(uuid)",
 "public.create_player_character_with_private_backstory_v1(jsonb,jsonb,jsonb,text)",
 "private.can_access_creator_backstory_v1(uuid)"
]) assert.match(t19SourceMd5(routine),/^[a-f0-9]{32}$/,"T19 original stage1–3 function missing "+routine);
for(const tab of ["private.character_creator_attribution","public.character_backstory_secrets",
 "public.character_public_secret_revelations"])
 assert.equal(sql("SELECT to_regclass('"+tab+"') IS NOT NULL"),"t","T19 original privacy relation missing "+tab);
assert.equal(sql("SELECT has_column_privilege('authenticated','public.characters','background','SELECT')"),"f");
assert.equal(sql("SELECT has_column_privilege('authenticated','public.characters','motivation','SELECT')"),"f");
assert.equal(sql("SELECT has_function_privilege('anon','public.get_npc_dossier_admin_v1(uuid)','EXECUTE')"),"f");
assert.equal(sql("SELECT has_function_privilege('authenticated','public.get_npc_dossier_admin_v1(uuid)','EXECUTE')"),"t");
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' "+
 "AND c.relname IN ('character_progression','character_sheets','characters','inventory_items')")),32);
console.log("PASS C34-T19-GREEN01: unmodified #345 privacy stage1/2/3 readers, creator RLS, Admin-only functions and 29/31 original DDL all coexist after T18");

const t19Creator=await signed("t19-source-creator");
const t19Coeditor=await signed("t19-source-coeditor");
const t19Inventory=await signed("t19-inventory-only");
const t19Convert=await signed("t19-convert-only");
const t19Outsider=await signed("t19-outsider");
const t19Nonce=randomUUID(),t19Payload=sourceAuthority(t19Nonce);
const t19Secret="C34_T19_AUTHORED_PRIVATE_HISTORY_NOT_GM";
const t19Acct='{"marker":"C34_T19_HISTORIC_OWNER_UNCHANGED","source":"ORIGINAL_NONEMPTY"}';
sql("INSERT INTO public.players(user_id,name,sheet) VALUES("+quote(t19Creator.id)+
 ",'T19 preserved historical owner','"+t19Acct+"'::jsonb)");
const t19AccountHash=()=>sql("SELECT md5(sheet::text) FROM public.players WHERE user_id="+quote(t19Creator.id));
const t19Frozen=t19AccountHash();
const t19Created=await rpc(t19Creator,"create_player_character_with_private_backstory_v1",{
 p_payload:t19Payload,p_spell_choices:[],p_magic_selections:[],
 p_private_backstory:t19Secret
});
assert.ifError(t19Created.error);
assert.match(t19Created.data,/^[0-9a-f-]{36}$/i);
const t19Id=t19Created.data;
assert.equal(one("public.character_sheets","character_id="+quote(t19Id)),1);
assert.equal(one("public.character_backstory_secrets","character_id="+quote(t19Id)),1);
assert.equal(sql("SELECT creator_user_id::text FROM private.character_creator_attribution WHERE character_id="+quote(t19Id)),t19Creator.id);
assert.equal(sql("SELECT secret_text FROM public.character_backstory_secrets WHERE character_id="+quote(t19Id)),t19Secret);
assert.equal(sql("SELECT coalesce(secret,'<NULL>') FROM public.characters WHERE id="+quote(t19Id)),"<NULL>");
assert.equal(t19AccountHash(),t19Frozen);
const t19Repeat=await rpc(t19Creator,"create_player_character_with_private_backstory_v1",{
 p_payload:t19Payload,p_spell_choices:[],p_magic_selections:[],
 p_private_backstory:t19Secret
});
assert.ifError(t19Repeat.error);
assert.equal(t19Repeat.data,t19Id);
assert.equal(one("public.character_backstory_secrets","character_id="+quote(t19Id)),1);
console.log("PASS C34-T19-GREEN02: original signed v3+private Story creates one immutable original creator, canonical Sheet, unchanged historical account and nonce replay after 29 original DDL");

sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert) VALUES("+
 quote(t19Id)+","+quote(t19Coeditor.id)+",true,false,false),("+
 quote(t19Id)+","+quote(t19Inventory.id)+",false,true,false),("+
 quote(t19Id)+","+quote(t19Convert.id)+",false,false,true)");
const t19Cap=async actor=>rpc(actor,"can_edit_creator_backstory_v1",{p_character_id:t19Id});
for(const [actor,allowed,label] of [
 [t19Creator,true,"creator"],[t19Coeditor,false,"coeditor"],
 [t19Inventory,false,"inventory-only"],[t19Convert,false,"convert-only"],
 [t19Outsider,false,"outsider"],[admin,true,"GM"]
]){
 const cap=await t19Cap(actor);assert.ifError(cap.error);
 assert.equal(cap.data,allowed,"T19 original creator-private access: "+label);
 const rows=await actor.client.from("character_backstory_secrets").select("secret_text").eq("character_id",t19Id);
 assert.ifError(rows.error);
 assert.equal(rows.data.length,allowed?1:0,"T19 original Story RLS: "+label);
 if(allowed)assert.equal(rows.data[0].secret_text,t19Secret);
}
const t19AnCap=await rpc({client:makeClient()},"can_edit_creator_backstory_v1",{p_character_id:t19Id});
assert.ok(t19AnCap.error,"T19 anonymous must not call creator-private capability");
const t19AnonStory=await makeClient().from("character_backstory_secrets").select("secret_text").eq("character_id",t19Id);
assert.ok(t19AnonStory.error||t19AnonStory.data?.length===0);
console.log("PASS C34-T19-GREEN03: original private Story capability and RLS separate creator+GM from coeditor, inventory-only, convert-only, outsider and anonymous");

const t19CanSheet=await t19Coeditor.client.from("character_sheets").select("sheet").eq("character_id",t19Id);
assert.ifError(t19CanSheet.error);assert.equal(t19CanSheet.data.length,1);
for(const [actor,label] of [[t19Inventory,"inventory-only"],[t19Convert,"convert-only"],[t19Outsider,"outsider"]]){
 const rows=await actor.client.from("character_sheets").select("sheet").eq("character_id",t19Id);
 assert.ifError(rows.error);
 assert.equal(rows.data.length,0,"T19 canonical Sheet leaked to "+label);
}
const t19EditorNarrative=await rpc(t19Coeditor,"get_character_editor_narrative_v1",{p_character_id:t19Id});
assert.ifError(t19EditorNarrative.error);assert.equal(t19EditorNarrative.data?.id,t19Id);
for(const [actor,label] of [[t19Inventory,"inventory-only"],[t19Convert,"convert-only"],[t19Outsider,"outsider"]]){
 const x=await rpc(actor,"get_character_editor_narrative_v1",{p_character_id:t19Id});
 assert.ifError(x.error);assert.equal(x.data,null,"T19 denied editor narrative leaked to "+label);
}
const t19Dossier=await rpc(admin,"get_npc_dossier_admin_v1",{p_character_id:characterId});
assert.ifError(t19Dossier.error);
assert.equal(t19Dossier.data?.secret,"C34_GM_SECRET_STAYS_PRIVATE");
for(const [actor,label] of [[t19Creator,"creator"],[t19Coeditor,"coeditor"],[t19Inventory,"inventory-only"],[t19Outsider,"outsider"]]){
 const x=await rpc(actor,"get_npc_dossier_admin_v1",{p_character_id:characterId});
 rejected(x,"T19 nonGM dossier denied: "+label,"42501");
 const y=await actor.client.from("characters").select("background,motivation").eq("id",characterId);
 assert.ok(y.error,"T19 role-wide private column ACL must deny "+label);
}
const t19Visible=await rpc(t19Outsider,"get_npc_profile_visible_v1",{p_character_id:characterId});
assert.ifError(t19Visible.error);
assert.equal(t19Visible.data?.id,characterId);
assert.ok(!JSON.stringify(t19Visible.data).includes("C34_GM_SECRET_STAYS_PRIVATE"));
console.log("PASS C34-T19-GREEN04: source-original canonical Sheet/editor narrative, role-wide private-column ACL, GM dossier, allowlisted outsider Profile stay separated after T18");

const t19NewText="C34_T19_EXPLICIT_CREATOR_EDIT";
const t19Save=await t19Creator.client.from("character_backstory_secrets").update({
 secret_text:t19NewText
}).eq("character_id",t19Id).select("secret_text").single();
assert.ifError(t19Save.error);assert.equal(t19Save.data.secret_text,t19NewText);
const t19Coedit=await t19Coeditor.client.from("character_backstory_secrets")
 .update({secret_text:"T19 forged coeditor private edit"}).eq("character_id",t19Id)
 .select("character_id");
assert.ok(t19Coedit.error||t19Coedit.data?.length===0);
sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+
 quote(t19Id)+" AND user_id="+quote(t19Creator.id));
const t19Revoked=await t19Cap(t19Creator);assert.ifError(t19Revoked.error);assert.equal(t19Revoked.data,false);
const t19RevokedStory=await t19Creator.client.from("character_backstory_secrets")
 .select("secret_text").eq("character_id",t19Id);
assert.ifError(t19RevokedStory.error);assert.equal(t19RevokedStory.data.length,0);
const t19RevokeWrite=await t19Creator.client.from("character_backstory_secrets")
 .update({secret_text:"T19 forbidden revoked creator write"}).eq("character_id",t19Id)
 .select("character_id");
assert.ok(t19RevokeWrite.error||t19RevokeWrite.data?.length===0);
const t19GmAfter=await admin.client.from("character_backstory_secrets").select("secret_text").eq("character_id",t19Id).single();
assert.ifError(t19GmAfter.error);assert.equal(t19GmAfter.data.secret_text,t19NewText);
assert.equal(t19AccountHash(),t19Frozen);
console.log("PASS C34-T19-GREEN05: original creator Story edit, coeditor denial, real permission revoke, GM retained access and historical owner snapshot freeze");

async function t19RejectCreation(label,payload,story,expectedMessage){
 const totalsBefore={
  characters:Number(sql("SELECT count(*) FROM public.characters")),
  sheets:Number(sql("SELECT count(*) FROM public.character_sheets")),
  story:Number(sql("SELECT count(*) FROM public.character_backstory_secrets")),
  nonce:Number(sql("SELECT count(*) FROM private.player_creation_intent_reservations_v1")),
  items:Number(sql("SELECT count(*) FROM public.inventory_items")),
  grants:Number(sql("SELECT count(*) FROM public.character_class_option_grant_instances"))
 };
 const out=await rpc(t19Creator,"create_player_character_with_private_backstory_v1",{
  p_payload:payload,p_spell_choices:[],p_magic_selections:[],p_private_backstory:story
 });
 rejected(out,"T19 source-original creation negative: "+label);
 assert.match(out.error.message,expectedMessage);
 assert.equal(one("public.characters","creation_request_id="+quote(payload.creation_request_id)),0);
 assert.equal(one("private.player_creation_intent_reservations_v1","request_id="+quote(payload.creation_request_id)),0);
 assert.deepEqual({
  characters:Number(sql("SELECT count(*) FROM public.characters")),
  sheets:Number(sql("SELECT count(*) FROM public.character_sheets")),
  story:Number(sql("SELECT count(*) FROM public.character_backstory_secrets")),
  nonce:Number(sql("SELECT count(*) FROM private.player_creation_intent_reservations_v1")),
  items:Number(sql("SELECT count(*) FROM public.inventory_items")),
  grants:Number(sql("SELECT count(*) FROM public.character_class_option_grant_instances"))
 },totalsBefore,"T19 atomic creation negative leaked canonical data: "+label);
 assert.equal(t19AccountHash(),t19Frozen);
}
const t19Forged=sourceAuthority(randomUUID());
t19Forged.secret="T19_NON_GM_MUST_NOT_WRITE_GM_SECRET";
await t19RejectCreation("GM-secret-payload",t19Forged,"T19 forged personal Story",
 /GM Secret cannot be supplied/i);
const t19Oversized=sourceAuthority(randomUUID());
await t19RejectCreation("private-Story-length",t19Oversized,"X".repeat(16001),
 /value too long|character_backstory_secrets|check constraint|length|Story/i);
console.log("PASS C34-T19-GREEN06: forged GM-only payload and invalid Story length reject atomically after all 29 non-map triggers, no grants/gear/nonce/account leak");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
console.log("C34 T19 original #345 stage1–3 privacy + original #324/#351 nonce + 29/31 original non-map DDL co-resident signed role/rollback PASS; RED and T1–T18 preserved. NO browser/production migration.");


// T21 — Current-app NON-ORIGINAL secure Profile reader, not mounted anywhere.
// Prove it uses existing original P1.3 stage1–3 signed authorization with
// 29/31 protected-map-free original DDL and full T1–T20 inherited suite.
// The historical #345 JSX/Next Chromium run remains a separate original proof.
const t21Options={withSheet:true,withDossier:true,withPrivateBackstory:true};
const t21Outsider=await readNonMapNpcProfileCandidate(
 t19Outsider.client,characterId,t21Options);
assert.equal(t21Outsider.status,"ok");
assert.equal(t21Outsider.profile?.id,characterId);
assert.equal(t21Outsider.profile?.name,"C34 synthetic original inventory NPC");
assert.equal(t21Outsider.sheet,null);
assert.equal(t21Outsider.dossier,null);
assert.equal(t21Outsider.privateBackstory,null);
assert.equal(t21Outsider.capabilities.canPrint,false);
assert.equal(t21Outsider.capabilities.canEditBackstory,false);
assert.ok(!JSON.stringify(t21Outsider).includes("C34_GM_SECRET_STAYS_PRIVATE"));
console.log("PASS C34-T21-GREEN01: new unmounted current-app reader exposes only signed original player-safe NPC profile, no GM secret, Sheet, or Story");

const t21Coeditor=await readNonMapNpcProfileCandidate(
 t19Coeditor.client,t19Id,t21Options);
assert.equal(t21Coeditor.status,"ok");
assert.equal(t21Coeditor.profile?.id,t19Id);
assert.ok(t21Coeditor.sheet && typeof t21Coeditor.sheet==="object");
assert.equal(t21Coeditor.capabilities.canPrint,true);
assert.equal(t21Coeditor.capabilities.canEdit,true);
assert.equal(t21Coeditor.capabilities.canEditBackstory,false);
assert.equal(t21Coeditor.privateBackstory,null);
assert.equal(t21Coeditor.dossier,null);
assert.ok(!JSON.stringify(t21Coeditor.profile).includes(t19Secret));
console.log("PASS C34-T21-GREEN02: genuine signed coeditor can canonical Sheet/Print but not original creator Story or GM dossier through new current-app reader");

for(const [actor,label] of [[t19Inventory,"inventory-only"],[t19Convert,"convert-only"]]){
 const r=await readNonMapNpcProfileCandidate(actor.client,t19Id,t21Options);
 assert.equal(r.status,"ok","T21 source Profile should remain available: "+label);
 assert.equal(r.sheet,null);
 assert.equal(r.dossier,null);
 assert.equal(r.privateBackstory,null);
 assert.equal(r.capabilities.canEdit,false);
 assert.equal(r.capabilities.canPrint,false);
}
const t21Revoked=await readNonMapNpcProfileCandidate(
 t19Creator.client,t19Id,t21Options);
assert.equal(t21Revoked.status,"ok");
assert.equal(t21Revoked.privateBackstory,null);
assert.equal(t21Revoked.capabilities.canEditBackstory,false);
assert.equal(t21Revoked.capabilities.canPrint,false);
console.log("PASS C34-T21-GREEN03: inventory, conversion-only and revoked original creator cannot escalate through read helper");

const t21GM=await readNonMapNpcProfileCandidate(admin.client,characterId,t21Options);
assert.equal(t21GM.status,"ok");
assert.equal(t21GM.dossier?.secret,"C34_GM_SECRET_STAYS_PRIVATE");
assert.equal(t21GM.capabilities.isGM,true);
assert.ok(!JSON.stringify(t21GM.profile).includes("C34_GM_SECRET_STAYS_PRIVATE"));
const t21GMStory=await readNonMapNpcProfileCandidate(admin.client,t19Id,
 {withPrivateBackstory:true});
assert.equal(t21GMStory.status,"ok");
assert.equal(t21GMStory.privateBackstory,t19NewText);
assert.equal(t21GMStory.capabilities.canEditBackstory,true);
const t21Anonymous=await readNonMapNpcProfileCandidate(makeClient(),
 characterId,t21Options);
assert.equal(t21Anonymous.status,"unauthenticated");
assert.equal(t21Anonymous.profile,null);
assert.equal(t21Anonymous.dossier,null);
console.log("PASS C34-T21-GREEN04: signed GM receives guarded dossier and author Story independently; public profile remains scrubbed and anonymous is closed");

assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
assert.equal(Number(sql("SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid "+
 "WHERE NOT t.tgisinternal AND t.tgenabled='O' "+
 "AND c.relname IN ('character_progression','character_sheets','characters','inventory_items')")),32);
console.log("C34 T21 unmounted current-app candidate signed role acceptance PASS with original #345 stage1–3 and 29/31 source-original non-map DDL; current UI unmodified, no production migration.");
