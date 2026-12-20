// Independent signed proof after retained mounted Inventory/Sheet gates.
// No application activation, no private source, no production connection.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { executeForgeEquipment } from "../../../utils/c33ForgeEquipmentCommands.mjs";
const origin="http://127.0.0.1:54321";
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",PGDATABASE:"postgres",DNDNEXT_TRANCHE10D_URL:origin,DNDNEXT_TRANCHE10D_CONFIRM:"DISPOSABLE_10D_PG17_ONLY",C33_FORGE_EQUIPMENT_CONFIRM:"AFTER_CANONICAL_SHEET_ONLY"}))assert.equal(process.env[k],v,k);
assert.ok(!process.env.PGSERVICE&&!process.env.PGHOSTADDR);
const sql=input=>execFileSync("psql",["-XqAt","-v","ON_ERROR_STOP=1"],{input,encoding:"utf8",timeout:60000}).trim();
const q=value=>"'"+String(value).replaceAll("'","''")+"'";
const ok=response=>{assert.ifError(response.error);return response.data;};
const sig="public.c33_set_forge_equipment_research_v1(uuid,uuid,boolean,text,boolean,text,timestamptz)";
const rpc="c33_set_forge_equipment_research_v1";
const effects="c33_sheet_equipment_effects_research_v1";
const p7="public.c34_b14_p7_set_npc_equipment_v1(uuid,uuid,boolean,text,boolean)";
const held=path.resolve(process.argv[2]);
assert.equal(execFileSync("git",["-C",held,"rev-parse","HEAD"],{encoding:"utf8"}).trim(),"ce2e0cee3b33fa2c665db96b24189debe0d1947b");
for(const [file,hash] of [
 ["sql/20260802_01_player_character_inventory_and_sheet_actions.sql","e5117b7fda6b42d92fcbef850e65eeaeb92389f8"],
 ["sql/20260808_51_player_forge_character_scoped_equipment_projection.sql","7b84dfca57a5482fbc474db71ea4e00243ff58fb"],
 [path.join(held,"scripts/integration/c34/candidates/t46_p3_p4b_c2b14_p7_npc_backpack_page_and_equipment_pg17.sql"),"4b8723735bcf9ad57b1c5b88d52ad90c510f0b84"],
]){
 const data=readFileSync(file);
 assert.equal(createHash("sha1").update("blob "+data.length+"\0").update(data).digest("hex"),hash,file);
}
assert.match(sql("SHOW server_version"),/^17\./);
const policies=()=>sql("SELECT jsonb_agg(to_jsonb(p) ORDER BY policyname) FROM pg_policies p WHERE tablename='inventory_items'");
const fingerprint=s=>sql("SELECT md5(pg_get_functiondef("+q(s)+"::regprocedure))");
const initialPolicy=policies(),initialP7=fingerprint(p7),initialReader=fingerprint("private.character_equipment_effects_v1(uuid)");
assert.equal(JSON.parse(initialPolicy).length,4);
sql(readFileSync("scripts/integration/c33-canonical/forge-equipment-candidate.sql","utf8"));
assert.equal(sql("SELECT has_function_privilege('anon',"+q(sig)+",'EXECUTE')"),"f");
assert.equal(sql("SELECT has_function_privilege('authenticated',"+q(sig)+",'EXECUTE')"),"t");
assert.equal(policies(),initialPolicy);
assert.equal(fingerprint(p7),initialP7);
assert.equal(fingerprint("private.character_equipment_effects_v1(uuid)"),initialReader);
console.log("PASS C33-FORGE-EQUIP-SOURCE source pins, new bounded command ACL, unchanged P7 and four policies");
const api=()=>createClient(origin,process.env.DNDNEXT_TRANCHE10D_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function actor(role,label){
 const client=api(),email="c33-forge-equip-"+randomUUID()+"@example.invalid",password=randomUUID()+"-G8!";
 ok(await client.auth.signUp({email,password}));
 const {user,session}=ok(await client.auth.signInWithPassword({email,password}));
 assert.equal(ok(await client.auth.getUser(session.access_token)).user.id,user.id);
 sql("INSERT INTO public.user_profiles VALUES ("+q(user.id)+","+q(role)+");INSERT INTO public.players(user_id,name) VALUES ("+q(user.id)+","+q(label)+");");
 return {id:user.id,client};
}
const owner=await actor("player","Forge equipment owner"),delegate=await actor("player","Forge equipment delegate"),manager=await actor("gm","Forge equipment GM");
async function create(who,name){
 return ok(await who.client.rpc("create_player_character_with_private_backstory_v1",{
 p_payload:{name,creation_request_id:randomUUID(),secret:null,sheet:{classKey:"fighter",level:1,startingEquipmentSelections:{mode:"package",classOption:"A",ruleset:"vanilla"}}},
 p_spell_choices:[],p_magic_selections:[],p_private_backstory:"Fictional Forge equipment Story "+name}));
}
const first=await create(owner,"Forge Equip First"),second=await create(owner,"Forge Equip Second"),foreign=await create(delegate,"Forge Equip Foreign");
assert.equal(new Set([first,second,foreign]).size,3);
for(const id of [first,second,foreign])assert.equal(sql("SELECT ('player-character'=ANY(tags))::text FROM public.characters WHERE id="+q(id)),"true");
const queryRows=(table,predicate="true")=>JSON.parse(sql("SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]') FROM "+table+" t WHERE "+predicate));
const item=id=>queryRows("public.inventory_items","id="+q(id))[0];
const gear=id=>queryRows("public.inventory_items","owner_type='character' AND owner_id="+q(id));
const [dagger]=gear(first),[siblingGear]=gear(second),[foreignGear]=gear(foreign);
assert.ok(dagger?.id&&siblingGear?.id&&foreignGear?.id);
assert.equal(dagger.user_id,owner.id);assert.equal(siblingGear.user_id,owner.id);assert.equal(foreignGear.user_id,delegate.id);
sql("INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert,can_control) VALUES ("+q(first)+","+q(delegate.id)+",true,false,false,false);");
sql("UPDATE public.character_sheets SET sheet=sheet || '{\"ac\":12}' WHERE character_id="+q(first)+";UPDATE public.character_sheets SET sheet=sheet || '{\"ac\":15}' WHERE character_id="+q(second)+";");
const catalog=randomUUID(),armorA=randomUUID(),armorB=randomUUID();
sql("INSERT INTO public.items_catalog(item_key,item_name,item_type,payload) VALUES ("+q(catalog)+",'Research Forge Mail','Armor','{\"type\":\"ha\",\"ac\":16,\"bonusAc\":1}');"+
 "INSERT INTO public.inventory_items(id,owner_type,owner_id,user_id,item_id,item_name,item_type,quantity,is_equipped,card_payload,updated_at) VALUES "+
 [armorA,armorB].map((id,i)=>"("+[q(id),"'character'",q(first),q(owner.id),q(catalog),q("Research Forge Mail "+i),"'Armor'",1,false,q('{"name":"Research Forge Mail","item_type":"Armor","ac":18,"bonusAc":2}'),"clock_timestamp()"].join(",")+")").join(",")+";");
const mutable=[dagger.id,armorA,armorB].map(q).join(",");
const protectedTables=["characters","character_sheets","character_backstory_secrets","character_currency","character_progression","character_level_events","character_spells","character_spell_slots","players","character_stock"].map(x=>"public."+x).filter(x=>sql("SELECT to_regclass("+q(x)+") IS NOT NULL")==="t");
const stable=()=>[policies(),queryRows("public.inventory_items","id NOT IN ("+mutable+")"),...protectedTables.map(t=>queryRows(t))];
const baseline=stable();
const args=(id,row,slot)=>({p_character_id:id,p_item_id:row.id,p_is_equipped:slot!==null,p_equip_slot:slot,p_expected_equipped:row.is_equipped??false,p_expected_slot:row.equip_slot,p_expected_updated_at:row.updated_at});
const invoke=(who,id,row,slot)=>who.client.rpc(rpc,args(id,row,slot));
const deny=(reply,code)=>assert.equal(reply.error?.code,code,reply.error?.message);
const checkReceipt=(reply,row,slot)=>{
 const data=ok(reply);
 assert.equal(data.id,row.id);assert.equal(data.character_id,first);
 assert.equal(data.is_equipped,slot!==null);assert.equal(data.equip_slot,slot);
 assert.equal(item(row.id).equip_slot,slot);assert.equal(item(row.id).is_equipped,slot!==null);
 assert.notEqual(data.updated_at,row.updated_at);
 return data;
};
let result;
for(let i=0;i<25;i++){
 result=await invoke(delegate,first,dagger,"weapon_1");
 if(result.error?.code!=="PGRST202")break;
 await new Promise(resolve=>setTimeout(resolve,180));
}
deny(result,"42501");
const capability=async(who,id)=>ok(await who.client.rpc("c33_forge_equipment_capability_research_v1",{p_character_id:id}));
assert.deepEqual(await capability(owner,first),{character_id:first,can_equip:true});
assert.deepEqual(await capability(delegate,first),{character_id:first,can_equip:false});
assert.deepEqual(await capability(manager,first),{character_id:first,can_equip:false});
assert.deepEqual(await capability(owner,foreign),{character_id:foreign,can_equip:false});
const missingCharacter=randomUUID();
assert.deepEqual(await capability(owner,missingCharacter),{character_id:missingCharacter,can_equip:false});
deny(await invoke(manager,first,dagger,"weapon_1"),"42501");
deny(await invoke(owner,first,siblingGear,"weapon_1"),"42501");
deny(await invoke(owner,first,foreignGear,"weapon_1"),"42501");
deny(await invoke(delegate,first,item(armorA),"body"),"42501");
assert.ok(["42501","PGRST202"].includes((await api().rpc(rpc,args(first,dagger,"weapon_1"))).error?.code));
for(const who of [owner,delegate]){
 const raw=await who.client.from("inventory_items").update({is_equipped:true,equip_slot:"weapon_1"}).eq("id",dagger.id).select("id");
 assert.ok(raw.error||!raw.data?.length);
}
assert.deepEqual(item(dagger.id),dagger);
deny(await invoke(owner,first,dagger,"not_a_slot"),"22023");
deny(await owner.client.rpc("c34_b14_p7_set_npc_equipment_v1",{p_npc_id:first,p_item_id:dagger.id,p_is_equipped:true,p_equip_slot:"weapon_1",p_expected_equipped:false}),"42501");
console.log("PASS C33-FORGE-EQUIP-ACL real Forge owner rows, inventory-only and unassigned manager denial, foreign rows, anon, raw DML and unchanged P7 boundary");
checkReceipt(await invoke(owner,first,dagger,"weapon_1"),dagger,"weapon_1");
deny(await invoke(owner,first,dagger,null),"40001");
const equipped=item(dagger.id);
checkReceipt(await invoke(owner,first,equipped,"weapon_2"),equipped,"weapon_2");
deny(await invoke(owner,first,equipped,null),"40001");
const current=item(dagger.id);
checkReceipt(await invoke(owner,first,current,null),current,null);
console.log("PASS C33-FORGE-EQUIP-CAS actual materialized Forge item equip, slot move, stale revision rejection and unequip");
const read=async(who,id)=>ok(await who.client.rpc(effects,{p_character_id:id}));
assert.equal((await read(owner,first)).ac.total,12);
assert.equal((await read(owner,second)).ac.total,15);
const a=item(armorA),b=item(armorB);
const pair=await Promise.all([invoke(owner,first,a,"body"),invoke(owner,first,b,"body")]);
assert.deepEqual(pair.map(r=>r.error?.code||"success").sort(),["23505","success"]);
const winner=pair[0].error?b:a,loser=winner.id===a.id?b:a;
assert.equal(item(winner.id).is_equipped,true);assert.equal(item(loser.id).is_equipped,false);
assert.equal(item(loser.id).equip_slot,null);
deny(await invoke(owner,first,item(loser.id),"body"),"23505");
const derived=await read(owner,first);
assert.equal(derived.ac.total,20);assert.equal(derived.ac.armorBase,18);assert.equal(derived.ac.otherBonus,2);
assert.ok(derived.equippedItemIds.includes(winner.id));assert.equal((await read(owner,second)).ac.total,15);
deny(await delegate.client.rpc(effects,{p_character_id:first}),"42501");
console.log("PASS C33-FORGE-EQUIP-SLOT two genuine signed contenders serialize one body slot; exact original resolver and instance override on one Forge character");
let row=item(winner.id);checkReceipt(await invoke(owner,first,row,null),row,null);
assert.equal((await read(owner,first)).ac.total,12);
sql("UPDATE public.character_permissions SET can_edit=true WHERE character_id="+q(first)+" AND user_id="+q(delegate.id));
row=item(loser.id);checkReceipt(await invoke(delegate,first,row,"body"),row,"body");
assert.equal((await read(delegate,first)).ac.total,20);
sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+q(first)+" AND user_id="+q(delegate.id));
row=item(loser.id);
deny(await invoke(delegate,first,row,null),"42501");
deny(await delegate.client.rpc(effects,{p_character_id:first}),"42501");
assert.deepEqual(await capability(delegate,first),{character_id:first,can_equip:false});
assert.deepEqual(item(row.id),row);
checkReceipt(await invoke(owner,first,row,null),row,null);
assert.equal((await read(owner,first)).ac.total,12);assert.equal((await read(owner,second)).ac.total,15);
assert.deepEqual(stable(),baseline);
assert.equal(fingerprint(p7),initialP7);
assert.equal(fingerprint("private.character_equipment_effects_v1(uuid)"),initialReader);
console.log("PASS C33-FORGE-EQUIP-PRESERVATION explicit editor grant, same-token revoke, unequip AC, other characters/Story/progression/resource rows and policies unchanged");

// Cross-system coexistence: P8 dispatch and the actual manager settlement
// retain the original item-first order. Same item must serialize; no new
// transfer function or altered P6/P8/P14 authority.
const target=randomUUID();
sql("INSERT INTO public.characters(id,name,kind,is_hidden,state) VALUES ("+q(target)+",'Forge equipment consent target','npc',false,'resting');"+
 "INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert,can_control) VALUES ("+q(target)+","+q(owner.id)+",false,false,false,true);");
const raceBaseline=stable();
const grantBaseline=queryRows("public.character_permissions");
const managerSig="public.c34_b14_p8_gm_decide_item_offer_v1(uuid,boolean)";
const dispatchSig="public.c34_b14_p8_dispatch_item_intent_v1(uuid,uuid,text,text,text,text)";
const managerFingerprint=fingerprint(managerSig),dispatchFingerprint=fingerprint(dispatchSig);
async function pending(row){
 const request=randomUUID();
 const result=ok(await owner.client.rpc("c34_b14_p8_dispatch_item_intent_v1",{
 p_request_id:request,p_item_id:row.id,p_expected_owner_type:"character",p_expected_owner_id:first,
 p_target_type:"npc",p_target_id:target}));
 assert.equal(result.request_id,request);assert.equal(result.status,"pending");assert.equal(result.auto_accepted,false);
 assert.deepEqual(item(row.id),row);
 return request;
}
const accept=request=>manager.client.rpc("c34_b14_p8_gm_decide_item_offer_v1",{p_request_id:request,p_accept:true});
function checkTransferred(row,reply,request){
 const receipt=ok(reply);assert.equal(receipt.request_id,request);assert.equal(receipt.status,"accepted");
 const actual=item(row.id);
 assert.equal(actual.owner_type,"npc");assert.equal(actual.owner_id,target);
 assert.equal(actual.user_id,null);assert.equal(actual.is_equipped,false);assert.equal(actual.equip_slot,null);
 const mutableFields=new Set(["owner_type","owner_id","user_id","is_equipped","equip_slot","updated_at"]);
 const immutable=value=>Object.fromEntries(Object.entries(value).filter(([k])=>!mutableFields.has(k)));
 assert.deepEqual(immutable(actual),immutable(row));
 assert.equal(queryRows("public.inventory_items","id="+q(row.id)).length,1);
}
let original=item(dagger.id),request=await pending(original);
let attempt=await executeForgeEquipment(owner.client,first,original,"weapon_1",()=>true);
assert.equal(attempt.state,"confirmed");
checkTransferred(original,await accept(request),request);
assert.deepEqual(await executeForgeEquipment(owner.client,first,original,"weapon_1",()=>true),{state:"rejected",code:"42501",dispatched:true});
original=item(armorA);request=await pending(original);
checkTransferred(original,await accept(request),request);
assert.deepEqual(await executeForgeEquipment(owner.client,first,original,"body",()=>true),{state:"rejected",code:"42501",dispatched:true});
original=item(armorB);request=await pending(original);
let attempts=0;
const counted={rpc:(name,args)=>{attempts++;return owner.client.rpc(name,args);}};
const [equipment,settlement]=await Promise.all([executeForgeEquipment(counted,first,original,"body",()=>true),accept(request)]);
assert.ok(equipment.state==="confirmed"||(equipment.state==="rejected"&&equipment.code==="42501"),JSON.stringify(equipment));
assert.equal(attempts,1);checkTransferred(original,settlement,request);
assert.equal(gear(first).length,0);
assert.equal((await read(owner,first)).ac.total,12);
assert.equal((await read(owner,second)).ac.total,15);
assert.deepEqual(stable(),raceBaseline);
assert.deepEqual(queryRows("public.character_permissions"),grantBaseline);
assert.equal(fingerprint(p7),initialP7);
assert.equal(fingerprint(managerSig),managerFingerprint);
assert.equal(fingerprint(dispatchSig),dispatchFingerprint);
console.log("PASS C33-FORGE-EQUIP-CONSENT both deliberate orderings and concurrent signed equip/GM acceptance preserve one item identity, reset NPC equipment and preserve other character/Story/progression rows");

// Agent A P18 selective acceptance: run in the already composed primary
// Stage 4/P16/P18 fixture, not A's older reduced schema. Keep the original
// Story-aware creator and consent/equipment witnesses above unchanged.
// Synthetic rows remain in this owned disposable stack until workflow teardown,
// as with the preceding Forge-equipment cases; A's independent restore remains
// separate evidence. No new server functions or ACL changes.
assert.equal(sql("SELECT count(*) FROM pg_trigger WHERE tgrelid='public.inventory_items'::regclass AND tgname IN ('c34_b14_p16_guard_direct_inventory_dml','c34_b14_p18_guard_direct_character_item_creation') AND NOT tgisinternal AND tgenabled IN ('O','A')"),"2");
assert.equal(sql("SELECT count(*) FROM pg_trigger WHERE tgrelid='public.character_progression'::regclass AND tgname='character_progression_materialize_player_forge_starting_equipme' AND tgdeferrable AND tginitdeferred AND tgenabled IN ('O','A') AND tgfoid='private.materialize_player_forge_starting_equipment_trigger_v1()'::regprocedure"),"1");
const packageActor=await actor("player","P18 primary direct package witness");
const packageTables=["public.characters","public.players","public.character_sheets","public.character_progression","public.character_level_events","public.character_currency","public.inventory_items","public.character_permissions","public.character_backstory_secrets","public.items_catalog","public.character_stock","public.user_profiles","private.character_creator_attribution","private.player_creation_intent_reservations_v1"];
const packageSnapshot=()=>packageTables.map(table=>queryRows(table));
const packageBefore=packageSnapshot();
const directV3=(nonce,option,who=packageActor)=>who.client.rpc("create_player_character_v3",{
 p_payload:{name:"P18 primary package "+nonce,creation_request_id:nonce,secret:null,sheet:{classKey:"fighter",level:1,startingEquipmentSelections:{mode:"package",ruleset:"vanilla",classOption:option,choices:{}}}},
 p_spell_choices:[],p_magic_selections:[]
});
const invalidNonce=randomUUID(),validNonce=randomUUID();
const invalidPackage=await directV3(invalidNonce,"B");
deny(invalidPackage,"P0001");
assert.match(invalidPackage.error.message,/valid source-backed class starting equipment package/);
assert.deepEqual(packageSnapshot(),packageBefore,"Invalid package must roll back creator, intent, equipment, currency and related rows");
const packageId=ok(await directV3(validNonce,"A"));
assert.match(packageId,/^[0-9a-f-]{36}$/);
assert.equal(sql("SELECT count(*) FROM public.characters WHERE id="+q(packageId)+" AND creation_request_id="+q(validNonce)),"1");
assert.equal(sql("SELECT count(*) FROM private.character_creator_attribution WHERE character_id="+q(packageId)+" AND creator_user_id="+q(packageActor.id)),"1");
const startingRows=gear(packageId);
assert.equal(startingRows.length,1);
const startingItem=startingRows[0];
assert.deepEqual([startingItem.user_id,startingItem.item_id,startingItem.item_name,startingItem.quantity,startingItem.card_payload.startingEquipment,startingItem.card_payload.startingEquipmentScope,startingItem.card_payload.startingEquipmentOption],[packageActor.id,"training-dagger","Training Dagger",1,true,"class","A"]);
const visibleItem=ok(await packageActor.client.from("inventory_items").select("id,user_id,owner_type,owner_id").eq("id",startingItem.id).single());
assert.deepEqual(visibleItem,{id:startingItem.id,user_id:packageActor.id,owner_type:"character",owner_id:packageId});
const startingCurrency=queryRows("public.character_currency","character_id="+q(packageId));
assert.equal(startingCurrency.length,1);
assert.deepEqual([startingCurrency[0].updated_by,Number(startingCurrency[0].copper_value),startingCurrency[0].source_breakdown],[packageActor.id,0,{mode:"package",classPackageCopper:0,backgroundPackageCopper:0,higherLevelCopper:0,higherLevelRoll:null,magicItemGuide:{}}]);
const packageAfter=packageSnapshot();
const spoof=await packageActor.client.from("inventory_items").insert({id:randomUUID(),owner_type:"character",owner_id:packageId,user_id:packageActor.id,item_name:"P18 primary forbidden direct mint",item_type:"Misc",item_rarity:"Common",quantity:1,is_equipped:false});
deny(spoof,"42501");
assert.deepEqual(packageSnapshot(),packageAfter,"Direct mint denial must leave all protected rows unchanged");
assert.equal(policies(),initialPolicy);
assert.equal(fingerprint(p7),initialP7);
assert.equal(fingerprint("private.character_equipment_effects_v1(uuid)"),initialReader);
console.log("PASS C33-FORGE-EQUIP-P18-DIRECT original direct v3 package, deferred invalid rollback, signed owner read, currency and direct mint denial under both guards; stack teardown remains required");

// P20A characterization only: original account INSERT is not guarded by
// character-owned mint protection. Do not install a receipt or policy overlay.
// Independent real player, no receipt, manager grant, or character ownership.
const accountActor=await actor("player","P20A primary unearned account probe");
const accountProbeId=randomUUID();
const accountProbe={id:accountProbeId,owner_type:"player",owner_id:accountActor.id,user_id:accountActor.id,item_id:"P20A_SOURCE_AUTH",item_name:"P20A primary unearned probe "+accountProbeId,item_type:"Misc",item_rarity:"Common",quantity:1,is_equipped:false,card_payload:{source_test:"P20A"}};
const activeGuards=()=>queryRows("pg_trigger","tgrelid='public.inventory_items'::regclass AND tgname IN ('c34_b14_p16_guard_direct_inventory_dml','c34_b14_p18_guard_direct_character_item_creation') AND NOT tgisinternal AND tgenabled IN ('O','A')").map(t=>[t,fingerprint(sql("SELECT "+t.tgfoid+"::oid::regprocedure::text"))]);
const accountGuards=activeGuards();
assert.equal(accountGuards.length,2);
assert.equal(policies(),initialPolicy);
assert.equal(sql("SELECT count(*) FROM public.character_permissions WHERE user_id="+q(accountActor.id)),"0");
const accountTables=[...new Set([...packageTables,...protectedTables,"public.character_permissions"])];
const accountSnapshot=(excludeProbe=false)=>accountTables.map(table=>queryRows(table,excludeProbe&&table==="public.inventory_items"?"id<>"+q(accountProbeId):"true"));
const accountBefore=accountSnapshot(),accountCount=queryRows("public.inventory_items").length;
assert.equal(item(accountProbeId),undefined);
const accountInsert=await accountActor.client.from("inventory_items").insert(accountProbe);
assert.ifError(accountInsert.error); // Any different result is a composition drift, not a passed characterization.
const accountRow=item(accountProbeId);
assert.ok(accountRow,"Accepted signed INSERT must create the exact probe");
for(const [key,value] of Object.entries(accountProbe))assert.deepEqual(accountRow[key],value,key);
assert.equal(queryRows("public.inventory_items").length,accountCount+1);
assert.deepEqual(accountSnapshot(true),accountBefore,"Unearned probe must be the only selected-row difference");
const accountVisible=ok(await accountActor.client.from("inventory_items").select("id,owner_type,owner_id,user_id").eq("id",accountProbeId).single());
assert.deepEqual(accountVisible,{id:accountProbeId,owner_type:"player",owner_id:accountActor.id,user_id:accountActor.id});
const accountDeleted=ok(await accountActor.client.from("inventory_items").delete().eq("id",accountProbeId).select("id"));
assert.deepEqual(accountDeleted,[{id:accountProbeId}]);
assert.equal(queryRows("public.inventory_items").length,accountCount);
assert.deepEqual(accountSnapshot(),accountBefore,"Signed cleanup must restore all selected rows");
assert.deepEqual(activeGuards(),accountGuards);
assert.equal(policies(),initialPolicy);
assert.equal(fingerprint(p7),initialP7);
assert.equal(fingerprint("private.character_equipment_effects_v1(uuid)"),initialReader);
console.log("PASS C33-FORGE-EQUIP-P20A-EXPECTED-RED ordinary signed unearned account INSERT still accepted under both guards; exact probe read/delete and selected snapshots restored; entitlement RELEASE HOLD");

// Only after the unmodified four-policy witness has completely restored its rows.
const {runEarnedInscribe}=await import("./earned-inscribe-signed.mjs");
await runEarnedInscribe({writers:[owner,delegate,packageActor],held,sql,q,accountActor,packageActor,accountProbe,ok,item});
assert.deepEqual(accountSnapshot(),accountBefore);
assert.deepEqual(activeGuards(),accountGuards);
assert.equal(policies(),initialPolicy);
assert.equal(fingerprint(p7),initialP7);
assert.equal(fingerprint("private.character_equipment_effects_v1(uuid)"),initialReader);
console.log("PASS C33-FORGE-EQUIP-P20-RESTORE selected rows, policies, guards and readers restored before browser/commerce");

// Keep this after both original four-policy witnesses and the earned/Inscribe restore.
const {runRestrictedPackage}=await import("./forge-package-p20-signed.mjs");
await runRestrictedPackage({held,sql,q,ok,deny,actor,directV3,outsider:accountActor,
  accountSnapshot,policies,initialPolicy,activeGuards,accountGuards,fingerprint,queryRows,gear});
assert.deepEqual(accountSnapshot(),accountBefore);
console.log("PASS C33-FORGE-EQUIP-P20-PACKAGE-RESTORE original selected rows, roles, intents, functions, guards and four policies restored");
