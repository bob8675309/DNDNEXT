// C33TX-230–245: signed explicit PC recipe-knowledge references in disposable PG17.
 // No real legacy migration, profession balance, grant writer, or craft transaction.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {execFileSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_ONLY",DNDNEXT_NPC_PROFILE_LOCAL_URL:"http://127.0.0.1:54321"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");assert.ok(env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY);
const sql=q=>execFileSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-c",q],{encoding:"utf8",timeout:30000}).trim();
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id=x=>{assert.match(x,uuid);return lit(x)+"::uuid"};
const mark=(n,s)=>console.log("PASS C33TX-"+n+": "+s);
for(const [p,sha] of [
 ["sql/20260619_02_recipe_purchase_unlocks_and_reroll.sql","e5d724a7915f5d52be10c07f72517b901ca1996e"],
 ["sql/20260804_01_multi_player_character_forge_v2.sql","84bae166ca2e6332cf40b57e60b039cd7a3a7181"],
 ["scripts/fixtures/p1_3_npc_visible_sheet_original_functions_pg17.sql","9c479d3f044268f73da3a5515d229096ce03f94a"],
 ["scripts/integration/c33/c33_recipe_reference_projection_pg17.sql","7816cd41a7bb93dc8f780c4fe7ddfef4606f1340"]
]){
 const b=readFileSync(p);assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha,p);
}
assert.equal(sql("SELECT current_database()"),"postgres");
assert.match(sql("SHOW server_version"),/^17\./);
assert.equal(sql("SELECT count(*) FROM private.c33_recipe_reference_catalog WHERE classification='legacy-collision-held'"),"18");
assert.equal(sql("SELECT count(*) FROM private.c33_recipe_reference_catalog WHERE classification='generated-reference'"),"231");
execFileSync("psql",["-X","-v","ON_ERROR_STOP=1","-f","scripts/integration/c33/c33_pc_recipe_knowledge_pg17.sql"],{encoding:"utf8",timeout:30000});
const client=()=>createClient(env.DNDNEXT_NPC_PROFILE_LOCAL_URL,env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email="c33-pc-knowledge-"+randomUUID()+"@example.invalid",password="Disposable-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);assert.equal(verified.data.user.id,signed.data.user.id);
 return {who,id:verified.data.user.id,token:signed.data.session.access_token};
}
const [actor,outsider,inventory,converter,gm]=await Promise.all(Array.from({length:5},()=>account()));
sql("INSERT INTO public.user_profiles(id,role) VALUES("+id(gm.id)+",'gm')");
const pcA=randomUUID(),pcB=randomUUID(),npc=randomUUID();
for(const [cid,pc] of [[pcA,true],[pcB,true],[npc,false]]){
 sql("INSERT INTO public.characters(id,name,kind,is_hidden,tags) VALUES("+id(cid)+",'Synthetic identical PC name','npc',true,"+(pc?"ARRAY['player-character']":"'{}'::text[]")+"); INSERT INTO public.character_sheets(character_id,sheet) VALUES("+id(cid)+",'{}'::jsonb)");
}
for(const [cid,user,edit,inv,conv] of [[pcA,actor.id,true,true,false],[pcB,actor.id,true,true,false],[pcA,inventory.id,false,true,false],[pcA,converter.id,false,false,true],[npc,actor.id,true,true,false]]){
 sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert) VALUES("+id(cid)+","+id(user)+","+edit+","+inv+","+conv+")");
}
const selectKey=(profession,classification)=>sql("SELECT canonical_key FROM private.c33_recipe_reference_catalog WHERE profession="+lit(profession)+" AND classification="+lit(classification)+" AND legacy_key=canonical_key ORDER BY canonical_key LIMIT 1");
const dbKey=selectKey("alchemy","db-reference");assert.match(dbKey,/^db:[0-9a-f-]{36}$/i);
// Distinct legacy player UUID (NOT auth.uid and NOT a character ID); no mapping inferred.
const legacyPlayer=randomUUID();
sql("INSERT INTO private.c33_legacy_purchase_probe(player_id,recipe_id) VALUES("+id(legacyPlayer)+","+id(dbKey.slice(3))+")");
const fingerprint=table=>sql("SELECT md5(coalesce(string_agg(row_to_json(x)::text,'|' ORDER BY row_to_json(x)::text),'')) FROM "+table+" x");
const legacyBefore=fingerprint("private.c33_legacy_purchase_probe"),npcBefore=fingerprint("public.npc_known_recipes");
const rpc="c33_get_pc_recipe_knowledge_research_v1";
const args=(cid,profession="alchemy",request=randomUUID())=>({p_character_id:cid,p_profession:profession,p_request_id:request});
const call=(who,a)=>who.rpc(rpc,a);
const ok=async(who,a)=>{const r=await call(who,a);assert.ifError(r.error);assert.ok(r.data);return r.data};
const denied=async(who,a)=>{const r=await call(who,a);assert.ok(r.error||r.data===null)};
const assertHold=r=>{assert.equal(r.state,"explicit-records-only");assert.equal(r.catalog_closed,false);assert.equal(r.can_submit,false);assert.equal(r.can_complete,false)};
sql("NOTIFY pgrst,'reload schema'");
const initial=await ok(actor.who,args(pcA)),initialB=await ok(actor.who,args(pcB));assertHold(initial);assertHold(initialB);
assert.deepEqual(initial.knowledge,[]);assert.deepEqual(initialB.knowledge,[]);
mark(230,"legacy purchase remains unallocated; two same-account characters begin with no explicit knowledge");
const addIdentity=(profession,key,kind="generated",source="fixture:generated-source")=>{
 assert.ok(key);const identity_id=randomUUID();
 sql("INSERT INTO private.c33_pc_recipe_identity_research VALUES("+id(identity_id)+","+lit(kind)+","+lit(source)+","+lit(profession)+","+lit(key)+")");
 return {identity_id,source_kind:kind,source_id:source,recipe_key:key};
};
const alchemy=addIdentity("alchemy",selectKey("alchemy","generated-reference"));
const smith=addIdentity("smithing",selectKey("smithing","generated-reference"));
const enchant=addIdentity("enchanting",selectKey("enchanting","generated-reference"));
const db=addIdentity("alchemy",dbKey,"db","public.recipes");
const collision=addIdentity("alchemy","alchemy:antitoxin");
const badSource=addIdentity("alchemy",dbKey,"generated","fixture:wrong-source");
const grant=(cid,r)=>sql("INSERT INTO private.c33_pc_recipe_knowledge_research VALUES("+id(cid)+","+id(r.identity_id)+",'synthetic-explicit-character-grant')");
for(const r of [alchemy,db,collision,badSource])grant(pcA,r);
for(const r of [smith,enchant])grant(pcB,r);
grant(npc,alchemy);
const a=args(pcA),ra=await ok(actor.who,a);assertHold(ra);assert.equal(ra.actor_id,actor.id);assert.equal(ra.character_id,pcA);assert.equal(ra.profession,"alchemy");assert.equal(ra.request_id,a.p_request_id);
assert.deepEqual(ra.knowledge.map(x=>x.identity_id).sort(),[alchemy.identity_id,db.identity_id].sort());
mark(231,"signed receipt contains only explicitly seeded character identity records");
assert.deepEqual((await ok(actor.who,args(pcB))).knowledge,[]);mark(232,"same account and identical display name cannot inherit PC A recipe records");
assert.deepEqual((await ok(actor.who,args(pcB,"smithing"))).knowledge,[smith]);assert.deepEqual((await ok(actor.who,args(pcB,"enchanting"))).knowledge,[enchant]);mark(233,"Smithing and Enchanting independently scoped; no Alchemy inheritance");
assert.deepEqual((await ok(actor.who,args(pcA,"smithing"))).knowledge,[]);mark(234,"knowledge isolated across profession and character despite same account");
assert.ok(ra.knowledge.some(x=>x.identity_id===db.identity_id&&x.recipe_key===dbKey&&x.source_kind==="db"&&x.source_id==="public.recipes"));mark(235,"explicit DB identity reference preserved without interpreting account purchase as grant");
assert.ok(!ra.knowledge.some(x=>[collision.identity_id,badSource.identity_id].includes(x.identity_id)));mark(236,"ambiguous or wrong-source fixture knowledge withheld");
await denied(outsider.who,args(pcA));await denied(outsider.who,args(pcB));mark(237,"unrelated signed actor denied both PCs");
await denied(inventory.who,args(pcA));await denied(converter.who,args(pcA));mark(238,"inventory-only and convert-only do not imply proposed recipe knowledge reader permission");
const gmRead=await ok(gm.who,args(pcA));assert.equal(gmRead.actor_id,gm.id);assert.deepEqual(gmRead.knowledge,ra.knowledge);assertHold(gmRead);mark(239,"current GM alias may read canonical PC knowledge but no write/attempt authority returned");
await denied(actor.who,args(npc));await denied(actor.who,args(pcA,"scribe"));await denied(client(),args(pcA));mark(240,"non-PC, unsupported profession and anonymous caller denied");
assert.deepEqual(Object.keys(ra).sort(),["actor_id","character_id","profession","request_id","state","catalog_closed","can_submit","can_complete","knowledge"].sort());assert.ok(ra.knowledge.every(x=>Object.keys(x).sort().join(",")==="identity_id,recipe_key,source_id,source_kind"));assert.ok(!JSON.stringify(ra).includes(legacyPlayer));mark(241,"no legacy purchase identifiers, owner account, or private row provenance serialized");
const before=fingerprint("private.c33_pc_recipe_knowledge_research");
// ACL evidence via effective SQL privileges plus actual signed direct API/RPC probes.
assert.equal(sql("SELECT has_table_privilege('authenticated','private.c33_pc_recipe_knowledge_research','INSERT') OR has_table_privilege('authenticated','private.c33_pc_recipe_knowledge_research','SELECT') OR has_table_privilege('anon','private.c33_pc_recipe_identity_research','SELECT')"),"f");
const direct=await actor.who.schema("private").from("c33_pc_recipe_knowledge_research").insert({character_id:pcB,identity_id:alchemy.identity_id,provenance:"synthetic-explicit-character-grant"});assert.ok(direct.error);
assert.equal(fingerprint("private.c33_pc_recipe_knowledge_research"),before);mark(242,"ordinary signed grant mutation denied and private tables not directly accessible");
assert.equal((await actor.who.auth.getSession()).data.session.access_token,actor.token);
sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+id(pcA)+" AND user_id="+id(actor.id));
await denied(actor.who,args(pcA));assert.deepEqual((await ok(actor.who,args(pcB,"smithing"))).knowledge,[smith]);mark(243,"same JWT edit revocation removes one PC read scope without affecting the other");
sql("UPDATE public.character_permissions SET can_edit=true WHERE character_id="+id(pcA)+" AND user_id="+id(actor.id));
assert.deepEqual((await ok(actor.who,args(pcA))).knowledge,ra.knowledge);assert.equal(fingerprint("private.c33_pc_recipe_knowledge_research"),before);mark(244,"restored reader scope returns intact knowledge; permission changes do not erase learned records");
assert.equal(fingerprint("private.c33_legacy_purchase_probe"),legacyBefore);assert.equal(fingerprint("public.npc_known_recipes"),npcBefore);
assertHold(await ok(actor.who,args(pcB,"enchanting")));mark(245,"original NPC and legacy evidence unchanged, PC read independent of proficiency and all writers held");
