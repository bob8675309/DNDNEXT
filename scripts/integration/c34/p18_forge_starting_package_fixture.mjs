// Called inside the P18 signed disposable stack, after the rollback-only schema probe.
import assert from "node:assert/strict";
import {createHash, randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import path from "node:path";
import {createClient} from "@supabase/supabase-js";

function pinned(root, name, blob) {
 const bytes=readFileSync(path.join(root,"scripts/fixtures",name));
 const digest=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 assert.equal(digest,blob,name);
 return bytes.toString();
}

function section(source,start,end) {
 const first=source.indexOf(start),last=source.indexOf(end,first);
 assert.ok(first>=0 && last>first,"Pinned fixture section "+start);
 return source.slice(first,last);
}

export async function runStartingPackageCase({env,sql,q,lit,root,insertRow,denied,canManage}) {
 const original=pinned(root,"forge_materializer_original_functions_pg17.sql","d6f5ac4f0cfd571edaa926b4168847eb85e18640");
 const extension=pinned(root,"forge_materializer_local_auth_extension_pg17.sql","dad4f97a1a9ba8a2ed99b8ba8b6ac6cdd534103e");
 const helperSQL=section(extension,"CREATE FUNCTION private.player_forge_higher","CREATE FUNCTION public.xp_threshold");
 const xpSQL=section(extension,"CREATE FUNCTION public.xp_threshold","-- The next three");
 const triggers=section(extension,"CREATE CONSTRAINT TRIGGER","DO $assert$");
 const signatures=[
  "private.player_forge_higher_level_wealth_v1(int,int)",
  "private.player_forge_equipment_option_parts_v1(jsonb,text)",
  "private.player_forge_equipment_choice_allowed_v1(text,text)",
  "private.player_forge_cash_equipment_option_v1(jsonb)",
  "private.format_copper_currency_v1(bigint)",
  "private.materialize_player_forge_starting_equipment_v1(uuid)",
  "private.materialize_player_forge_starting_equipment_trigger_v1()",
  "private.sync_character_progression_from_sheet_v1()"
 ];
 const absent=()=>sql("SELECT bool_and(to_regprocedure(s) IS NULL) FROM unnest(ARRAY["+
  signatures.map(lit).join(",")+"]) s");
 assert.equal(absent(),"t");
 const fighter="class_key='fighter' AND source='XPHB'";
 assert.equal(sql("SELECT count(*) FROM public.class_catalog WHERE "+fighter),"1");
 const payload=sql("SELECT raw_payload::text FROM public.class_catalog WHERE "+fighter);
 assert.equal(sql("SELECT count(*) FROM public.items_catalog WHERE lower(item_key)='training-dagger'"),"0");
 const hashRows=table=>sql("SELECT md5(coalesce(string_agg(to_jsonb(r)::text,',' ORDER BY to_jsonb(r)::text),'')) FROM "+table+" r");
 const preserved=["public.inventory_items","public.character_stock","public.items_catalog","public.class_catalog",
  "public.player_wallets","public.characters","public.players","public.character_sheets","public.character_progression",
  "public.character_level_events","public.character_spells","private.character_creator_attribution","public.character_permissions","public.user_profiles","pg_policies","pg_constraint"];
 const snapshot=()=>preserved.map(hashRows);
 const baseline=snapshot();
 const xpHash=()=>sql("SELECT md5(pg_get_functiondef('public.xp_threshold_for_level_v1(integer)'::regprocedure))");
 const xpBefore=xpHash();
 const who=createClient(env.DNDNEXT_C34_LOCAL_URL,env.DNDNEXT_C34_LOCAL_ANON_KEY,
  {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="p18-package-"+randomUUID()+"@example.invalid",password="P18-"+randomUUID()+"!";
 const nonce=randomUUID(),invalid=randomUUID();
 const catalogId=randomUUID();
 let installed=false,actor;
 const create=(request,option)=>who.rpc("create_player_character_v3",{
  p_payload:{creation_request_id:request,name:"P18 Fighter "+request,secret:null,
   sheet:{classKey:"fighter",level:1,startingEquipmentSelections:{
    mode:"package",ruleset:"vanilla",classOption:option,choices:{}}}},
  p_spell_choices:[],p_magic_selections:[]
 });
 try {
  const signup=await who.auth.signUp({email,password});
  assert.ifError(signup.error);
  actor=signup.data.user.id;
  assert.ifError((await who.auth.signInWithPassword({email,password})).error);
  const claims=await who.auth.getClaims();
  assert.ifError(claims.error);
  assert.equal(claims.data.claims.sub,actor);
  assert.equal(claims.data.claims.role,"authenticated");
  sql("INSERT INTO public.user_profiles(id,role) VALUES("+q(actor)+",'player')");
  assert.equal(await canManage({who}),false);
  // TEMP XP reference shares only this setup connection. The buyer's original
  // public XP writer dependency stays installed for every RPC and later test.
  const xpReference=xpSQL.replace("public.xp_threshold_for_level_v1","pg_temp.p18_expected_xp");
  const xpMatches=sql(`BEGIN;
   ${section(extension,"CREATE TABLE public.character_option_catalog","CREATE TABLE public.items_catalog")}
   ${section(extension,"CREATE TABLE public.character_currency","-- These SIX")}
   REVOKE ALL ON public.character_option_catalog, public.character_currency FROM PUBLIC,anon,authenticated;
   ALTER TABLE public.inventory_items ADD COLUMN quantity integer;
   ALTER TABLE public.items_catalog ADD COLUMN description text, ADD COLUMN weight_lb numeric;
   ${helperSQL}
   ${xpReference}
   ${original}
   ${signatures.map(sig=>"REVOKE ALL ON FUNCTION "+sig+" FROM PUBLIC,anon,authenticated;").join("\n")}
   ${triggers}
   UPDATE public.class_catalog SET raw_payload=jsonb_set(raw_payload,'{startingEquipment}',
    '{"defaultData":[{"key":"A"}]}'::jsonb) WHERE ${fighter};
   INSERT INTO public.items_catalog(id,item_key,item_name,item_type,item_rarity,description,weight_lb,price_gp,payload)
   VALUES(${q(catalogId)},'training-dagger','Training Dagger','weapon','mundane',
    'Disposable source-like starting dagger',1,2,'{"source":"XPHB","value":200}');
   SELECT bool_and(public.xp_threshold_for_level_v1(n) IS NOT DISTINCT FROM pg_temp.p18_expected_xp(n))
    FROM (SELECT generate_series(-1,22) UNION ALL SELECT NULL::int) levels(n);
   COMMIT;`);
  installed=true;
  assert.equal(xpMatches,"t");
  const enabled=(relation,name,extra="")=>sql("SELECT count(*) FROM pg_trigger WHERE tgrelid="+
   lit("public."+relation)+"::regclass AND tgname="+lit(name)+" AND tgenabled IN ('O','A') AND NOT tgisinternal "+extra);
  assert.equal(enabled("character_progression","character_progression_materialize_player_forge_starting_equipme",
   "AND tgdeferrable AND tginitdeferred AND tgfoid='private.materialize_player_forge_starting_equipment_trigger_v1()'::regprocedure"),"1");
  assert.equal(enabled("character_sheets","sync_character_progression_from_sheet_v1"),"1");
  for(const guard of ["c34_b14_p16_guard_direct_inventory_dml","c34_b14_p18_guard_direct_character_item_creation"])
   assert.equal(enabled("inventory_items",guard),"1");
  const ready=snapshot();
  const currencyBefore=hashRows("public.character_currency");
  const rejected=await create(invalid,"B");
  assert.equal(rejected.error?.code,"P0001");
  assert.match(rejected.error.message,/valid source-backed class starting equipment package/);
  assert.deepEqual(snapshot(),ready,"Deferred invalid package rolled back all creator writes");
  assert.equal(hashRows("public.character_currency"),currencyBefore);
  const result=await create(nonce,"A");
  assert.ifError(result.error);
  const character=q(result.data),user=q(actor);
  assert.equal(sql("SELECT count(*) FROM public.characters WHERE id="+character+" AND creation_request_id="+q(nonce)),"1");
  assert.equal(sql("SELECT count(*) FROM public.character_permissions WHERE character_id="+character+
   " AND user_id="+user+" AND can_edit AND can_inventory"),"1");
  const gear=()=>sql("SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY id),'[]') FROM public.inventory_items i WHERE owner_type='character' AND owner_id="+character);
  const currency=()=>sql("SELECT to_jsonb(c) FROM public.character_currency c WHERE character_id="+character);
  const items=gear(),money=currency();
  const rows=JSON.parse(items),wallet=JSON.parse(money);
  assert.equal(rows.length,1);
  const [item]=rows;
  const visible=await who.from("inventory_items").select("id,user_id,owner_type,owner_id")
   .eq("id",item.id).single();
  assert.ifError(visible.error);
  assert.deepEqual(visible.data,{id:item.id,user_id:actor,owner_type:"character",owner_id:result.data});
  assert.equal(sql("SELECT count(*) FROM private.character_creator_attribution WHERE character_id="+character+
   " AND creator_user_id="+user),"1");
  assert.deepEqual([item.user_id,item.item_id,item.item_name,item.quantity,item.card_payload.startingEquipment,
   item.card_payload.startingEquipmentScope,item.card_payload.startingEquipmentOption],
   [actor,"training-dagger","Training Dagger",1,true,"class","A"]);
  assert.deepEqual([wallet.updated_by,wallet.copper_value,wallet.source_breakdown],
   [actor,0,{mode:"package",classPackageCopper:0,backgroundPackageCopper:0,higherLevelCopper:0,
    higherLevelRoll:null,magicItemGuide:{}}]);
  denied(await insertRow({who},result.data,actor,"signed creator unauthorized mint"),"Signed package owner direct insert");
  assert.equal(gear(),items);
  assert.equal(currency(),money);
  console.log("::notice title=P18 signed Forge creator::PASS P18-FORGE-CREATOR-PACKAGE: real v3 nonce, owned Training Dagger x1, zero copper, deferred failure rolled back, direct mint denied");
 } finally {
  if(installed) {
   const owned="(SELECT id FROM public.characters WHERE creation_request_id IN ("+q(nonce)+","+q(invalid)+"))";
   sql(`BEGIN;
    DROP TRIGGER character_progression_materialize_player_forge_starting_equipme ON public.character_progression;
    DROP TRIGGER sync_character_progression_from_sheet_v1 ON public.character_sheets;
    DELETE FROM public.inventory_items WHERE owner_type='character' AND owner_id IN (SELECT id::text FROM public.characters WHERE id IN ${owned});
    ${["character_currency","character_spells","character_level_events","character_progression","character_permissions","character_sheets"]
     .map(table=>"DELETE FROM public."+table+" WHERE character_id IN "+owned+";").join("\n")}
    DELETE FROM public.characters WHERE id IN ${owned};
    DELETE FROM public.players WHERE user_id=${q(actor)};
    DELETE FROM public.items_catalog WHERE id=${q(catalogId)};
    UPDATE public.class_catalog SET raw_payload=${lit(payload)}::jsonb WHERE ${fighter};
    ${signatures.slice().reverse().map(sig=>"DROP FUNCTION "+sig+";").join("\n")}
    DROP TABLE public.character_currency,public.character_option_catalog;
    ALTER TABLE public.items_catalog DROP COLUMN description,DROP COLUMN weight_lb;
    ALTER TABLE public.inventory_items DROP COLUMN quantity;
    COMMIT;`);
  }
  if(actor) sql("BEGIN; DELETE FROM public.user_profiles WHERE id="+q(actor)+
   "; DELETE FROM auth.users WHERE id="+q(actor)+" AND email="+lit(email)+"; COMMIT");
  assert.equal(sql("SELECT count(*) FROM auth.users WHERE email="+lit(email)),"0");
  assert.equal(absent(),"t");
  assert.equal(xpHash(),xpBefore);
  assert.deepEqual(snapshot(),baseline,"Restore original commerce data, creator data, policies and constraints");
 }
 console.log("::notice title=P18 Forge creator restoration::PASS P18-FORGE-CREATOR-RESTORE: disposable actor, schema, commerce data, policies and constraints restored");
}
