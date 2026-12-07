#!/usr/bin/env node
// C34 T46-P3-P1B: actual current RED vs exact original #345 candidate GREEN
// C34 non-map NPC research shell against exact held #345 Stage1/2/3 PRIVACY SQL,
// combined with source-derived T46 research-only character progression disclosure.
// Signed local PostgreSQL17/GoTrue/PostgREST; NO live data and no production route.
// This is a bounded candidate acceptance, NOT original full 31-trigger or release.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import crypto,{randomUUID} from "node:crypto";
import {spawn,spawnSync} from "node:child_process";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {createClient} from "@supabase/supabase-js";
import {PDFDocument} from "pdf-lib";
import {buildMerchantReturnToProfile} from "./candidates/t46_p3_p4a_composed_overlays.mjs";

const env=process.env;
for(const [key,value] of Object.entries({
 CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",
 PGUSER:"postgres",PGDATABASE:"postgres",
 DNDNEXT_C34_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY",
 DNDNEXT_C33_SCOPE_CONFIRM:"C33_SHARED_SCOPE_LOCAL_ONLY"
}))assert.equal(env[key],value,"Refuse non-disposable T46-P2 execution "+key);
assert.equal(env.DNDNEXT_C34_LOCAL_URL,"http://127.0.0.1:54321");
assert.ok(env.DNDNEXT_C34_LOCAL_ANON_KEY);
assert.ok(env.C33_BROWSER_CHROME&&path.isAbsolute(env.C33_BROWSER_CHROME));
assert.ok(env.C33_BROWSER_TOOL_ROOT&&path.isAbsolute(env.C33_BROWSER_TOOL_ROOT));
assert.notEqual(env.VERCEL,"1");

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../..");
const nextBin=path.join(root,"node_modules/next/dist/bin/next");
assert.ok(fs.existsSync(nextBin),"Pinned Next.js npm ci required");
const require=createRequire(path.join(env.C33_BROWSER_TOOL_ROOT,"t46-p2-playwright-anchor.cjs"));
const {chromium}=require("playwright-core");
const gitBlob=b=>crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob "+b.length+"\0"),b])).digest("hex");
const immutable={
 "scripts/fixtures/c33_atomic_original_forge_replay_local_auth_pg17.sql":"aa701c679712475cd4f04d4e0a01fedc4616bafa",
 "scripts/fixtures/c33_forge_privacy_original_policy_join_pg17.sql":"12612c4acbe861817037e1ab5a79ddb7c40a55e9",
 "sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql":"9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3",
 "sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql":"afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac",
 "sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql":"01e48823ac3a46aa5880e98200e97c2595501ce7",
 "scripts/integration/c34/t31_disposable_game_manager_role_unification_pg17.sql":"46da7b3b33730df6f739e850c1c09b35699f040b",
 "scripts/integration/c34/candidates/t46_progression_visibility_discovery_pg17.sql":"fe2f8ee1bd694601912e28a03ccf3e9a6df4adaa",
 "sql/20260710_02_character_progression_foundation.sql":"b1b9781e06e9210a30c520b7f531bce7cbdbd82a",
 "sql/20260710_04_character_xp_level_up_review.sql":"81bce9bec9c59b3b673aeaada913cd054e4b74c7",
 "scripts/integration/c34/sources/05_original_pr345_NpcPanel.js":"606db96649dcdf6646afbd4d24f67a6fc54426eb",
 "components/NpcPanel.js":"e4cde1ae8bf8d9bb7b03fdf855cdb0ef9e6cb1db",
 "components/MerchantPanel.js":"22e4d0810603bc0322904573cb5fe0c14bad1f88",
 "utils/craftingProfessions.js":"0b69defb7683b84a5b8d15ecfeb5f215107a18a1",
 "docs/characters_TableInfo_2.txt":"0d34030cee32ce5f01d3fbefa6d9760d756f3851",
 "components/MerchantStorefrontView.js":"9460eb1ea15994b9b0ed2abefba660e9b4c9370c",
 "utils/craftProfession.js":"4194353fab1be71078ed7ca4d12bb5a7adbc81eb",
 "components/CraftingWorkspace.js":"e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba",
 "scripts/integration/c34/candidates/t46_p3_p4a_composed_overlays.mjs":"c7d56259e89be5759ecb6db31de71dfd1be2ea76",
 "scripts/integration/c34/candidates/t46_p3_p4b_town_presence_pg17.sql":"679012f8af6eb0ba79f76b9cbe6d3257747d17d5",
 "components/CharacterSheetPanel.js":"cb3511bf25a97be3a07c6e5d93ee62bb16570327",
 "utils/officialCharacterSheetPdf.js":"c3ba3651e2e3d8aafbae3b4ad195d53ee25199f0",
 "utils/printableCharacterSheet.js":"adbb1ca2a5482622711f0ec5601d42cd0d8bd7ae",
 "scripts/integration/c34/test_t46_p3_p2a_actual_print_revoke_red_signed.mjs":"13e23370e210d146680e28c47ae387ab88de9825",
 "scripts/integration/c34/test_t46_p3_p2b_print_gate_candidate_signed.mjs":"a1ac8274d8971d108f58eb9c15084b98c3f5110b",
 "components/character/CharacterInteractionPanel.js":"28a2dde5696376ee39c01a498b76a146f30aaffa",
 "components/CreatorBackstoryPanel.js":"17a3dc048bbf3ff697b0a986f8fc15851c7c731f",
 "components/MapPageClient.js":"61f8738da2ca3d8635b5a413bfdc18c094228a0a",
 "pages/town/[id].js":"a4e790e5941afb16660a112ee9189e4a84d4afb7",
 "components/town/TownCrafterInteractionPanel.js":"345629409b45cd5da5bf305a8124fbbe46ec0d15"
};
const original={};
for(const [p,sha] of Object.entries(immutable)){
 const bytes=fs.readFileSync(path.join(root,p));
 assert.equal(gitBlob(bytes),sha,"Source drift "+p);original[p]=bytes.toString();
}
assert.ok(!original["components/MerchantPanel.js"].includes(">Return to Profile</button>"));
assert.equal(fs.readFileSync(path.join(root,"components/C33MerchantReturnCandidate.js"),"utf8"),buildMerchantReturnToProfile(original["components/MerchantPanel.js"]), "Only the exact historical navigation addition is allowed");
console.log("PASS C33SHOP-01: original MerchantPanel preserved and candidate exactly equals historical P4A navigation transformation");
const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
const q=id=>{assert.match(id,/^[0-9a-f-]{36}$/i);return "'"+id+"'";};
const lit=v=>"'"+String(v).replaceAll("'","''")+"'";
function sql(query){
 const r=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-c",query],{cwd:root,env,encoding:"utf8",timeout:35000});
 assert.equal(r.status,0,"T46-P2 disposable PG17 statement failed: "+String(r.stderr).slice(-2300));
 return r.stdout.trim();
}
function fn(src,name) {
 const idx=src.toLowerCase().indexOf("create or replace function "+name.toLowerCase()+"(");
 assert.ok(idx>=0,"Missing original/research function "+name);
 const rem=src.slice(idx),term=/\n(?:\$\$|\$function\$|\$fn\$);/i.exec(rem);
 assert.ok(term,"Unterminated source function "+name);
 return rem.slice(0,term.index+term[0].length);
}
async function actor(label,role){
 const who=createClient(env.DNDNEXT_C34_LOCAL_URL,env.DNDNEXT_C34_LOCAL_ANON_KEY,
  {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="t46-p2-"+label+"-"+randomUUID()+"@example.invalid";
 const password="T46P2-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 assert.ifError((await who.auth.signInWithPassword({email,password})).error);
 const result=await who.auth.getUser();assert.ifError(result.error);
 sql("INSERT INTO public.user_profiles(id,role) VALUES("+q(result.data.user.id)+","+lit(role)+")");
 return {id:result.data.user.id,role,email,password,who};
}
const client=()=>createClient(env.DNDNEXT_C34_LOCAL_URL,env.DNDNEXT_C34_LOCAL_ANON_KEY,
 {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const invoke=(who,name,args)=>who.rpc(name,args);
const get=(who,id)=>invoke(who,"get_character_progression_v1",{p_character_id:id});
const discover=(who,id)=>invoke(who,"c34_t46_get_progression_discoveries_v1",{p_character_id:id});
const setDiscovery=(who,cid,viewer,key,revealed,source="gm_direct")=>
 invoke(who,"c34_t46_set_progression_discovery_v1",{
 p_character_id:cid,p_viewer_user_id:viewer,p_field_key:key,p_revealed:revealed,p_source:source,p_note:"GM adjudicated in disposable browser fixture"
 });
const guardDenied=(result,msg)=>{
 assert.ok(result.error,msg+" unexpectedly permitted");
 assert.equal(result.error.code,"42501",msg+" response: "+JSON.stringify(result.error));
};
assert.equal(sql("SELECT current_database()"),"postgres");
assert.match(sql("SHOW server_version"),/^17\./);
assert.equal(sql("SELECT to_regclass('private.character_creator_attribution') IS NOT NULL"),"t",
 "Expected exact #345 Stage3 installed before T46-P2");
assert.equal(sql("SELECT to_regclass('public.character_public_secret_revelations') IS NOT NULL"),"t");
assert.equal(sql("SELECT to_regprocedure('public.get_npc_dossier_admin_v1(uuid)') IS NOT NULL"),"t");
assert.equal(sql("SELECT to_regprocedure('public.get_npc_profile_visible_v1(uuid)') IS NOT NULL"),"t");
assert.equal(sql("SELECT to_regprocedure('public._force_depart_on_route_assign()') IS NULL"),"t");
assert.equal(sql("SELECT (SELECT qual LIKE '%can_access_character_v1%' FROM pg_policies "+
 "WHERE schemaname='public' AND tablename='character_sheets' "+
 "AND policyname='character_sheets_select_visible_or_assigned')"),"t");
console.log("PASS T46-P2-ORIGINAL-PR345: all exact original #345 Stage1/2/3 functions, RLS, creator backstory and curated GM-only public clue installed in same disposable PG17");

// Source-locked extracts only. No commerce/discovery activation.
sql("CREATE TABLE public.user_profiles(id uuid PRIMARY KEY REFERENCES auth.users(id),role text NOT NULL DEFAULT 'player')");
sql("ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY");
sql("REVOKE ALL ON public.user_profiles FROM PUBLIC,anon,authenticated");
sql(fn(original["scripts/integration/c34/candidates/t46_progression_visibility_discovery_pg17.sql"],"private.current_user_is_admin"));
const roleSql=original["scripts/integration/c34/t31_disposable_game_manager_role_unification_pg17.sql"];
const rs=roleSql.indexOf("CREATE OR REPLACE FUNCTION public.c34_game_manager_capabilities_research_v1()");
const re=roleSql.indexOf("\nCOMMIT;",rs);
assert.ok(rs>0&&re>rs);sql(roleSql.slice(rs,re));
sql(fn(original["sql/20260710_02_character_progression_foundation.sql"],"private.can_manage_character_progression_v1"));
sql(fn(original["sql/20260710_04_character_xp_level_up_review.sql"],"public.can_manage_character_progression_v1"));
sql("REVOKE ALL ON FUNCTION public.can_manage_character_progression_v1(uuid) FROM PUBLIC,anon");
sql("GRANT EXECUTE ON FUNCTION public.can_manage_character_progression_v1(uuid) TO authenticated");
// Fixture-only columns, sourced from historical characters/locations contracts.
sql("ALTER TABLE public.characters ADD COLUMN storefront_bg_url text, ADD COLUMN storefront_bg_video_url text, ADD COLUMN storefront_bg_image_url text; ALTER TABLE public.locations ADD COLUMN is_hidden boolean NOT NULL DEFAULT false");
sql(fs.readFileSync(path.join(root,"scripts/integration/c34/candidates/c33_selected_presentation_pg17.sql"),"utf8"));
sql("NOTIFY pgrst,'reload schema'");
const actors={};
for(const [name,role] of [["GM","gm"],["ADMIN","admin"],["DM","dm"],["EDITOR","player"],["INVENTORY","player"],["CONVERT","player"],["OUTSIDER","player"],["UNKNOWN","unknown"]])actors[name]=await actor(name,role);
const ids={npc:randomUUID(),merchant:randomUUID(),hidden:randomUUID()};
const names={npc:"C33 Scope Scholar",merchant:"C33 Scope Merchant",hidden:"C33 Scope Hidden"};
const secrets={npc:"C33_GM_SECRET_SCHOLAR",merchant:"C33_GM_SECRET_MERCHANT",hidden:"C33_GM_SECRET_HIDDEN"};
for(const [k,id] of Object.entries(ids)){
 sql("INSERT INTO public.characters(id,name,kind,description,background,secret,is_hidden,tags) VALUES("+q(id)+","+lit(names[k])+","+lit(k==="merchant"?"merchant":"npc")+","+lit("Approved description "+names[k])+",'C33 approved background',"+lit(secrets[k])+","+(k==="hidden")+",'{}'::text[])");
 sql("INSERT INTO public.character_sheets(character_id,sheet) VALUES("+q(id)+","+lit(JSON.stringify({classKey:"fighter",level:1,gmNotes:"C33_PRIVATE_SHEET",profileReveal:{background:true,secret:true}}))+"::jsonb)");
}
for(const [name,edit,inventory,convert] of [["EDITOR",true,false,false],["INVENTORY",false,true,false],["CONVERT",false,false,true]])sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert) VALUES("+q(ids.npc)+","+q(actors[name].id)+","+edit+","+inventory+","+convert+")");
assert.ifError((await actors.GM.who.from("character_public_secret_revelations").insert({character_id:ids.npc,public_text:"C33_CURATED_PUBLIC_CLUE",is_revealed:true})).error);
const fingerprint=()=>sql("SELECT string_agg(character_id::text||':'||md5(sheet::text),'|' ORDER BY character_id) FROM public.character_sheets WHERE character_id IN ("+Object.values(ids).map(q).join(",")+")");
// Compare the signed server capability to the byte-pinned canonical JS resolver.
const jsModule=source=>import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
const {availableProfessionsForCharacter}=await jsModule(original["utils/craftingProfessions.js"]);
const {resolveCraftProfession}=await jsModule(original["utils/craftProfession.js"]);
const meta=(who,id)=>invoke(who,"c33_get_selected_presentation_research_v1",{p_character_id:id});
const readMeta=async(who,id)=>{const r=await meta(who,id);assert.ifError(r.error);return r.data;};
const tagsSql=tags=>"ARRAY["+tags.map(lit).join(",")+"]::text[]";
const sourceSheet=sql("SELECT sheet::text FROM public.character_sheets WHERE character_id="+q(ids.npc));
const baseSheet=JSON.parse(sourceSheet);
const resetSheet=()=>sql("UPDATE public.character_sheets SET sheet="+lit(sourceSheet)+"::jsonb WHERE character_id="+q(ids.npc));
sql("INSERT INTO public.locations(id,is_hidden) VALUES(901,false),(902,true)");
sql("UPDATE public.characters SET role='Alchemist',last_known_location_id=902 WHERE id="+q(ids.npc));
sql("UPDATE public.characters SET storefront_enabled=true,storefront_title='C33 Approved Wares',storefront_tagline='C33 Approved Tagline',storefront_bg_image_url='/parchment2.jpg',last_known_location_id=901 WHERE id="+q(ids.merchant));
sql("UPDATE public.characters SET tags=ARRAY['profession:smithing','C33_PRIVATE_TAG'] WHERE id="+q(ids.merchant));
const outsider=actors.OUTSIDER.who;
const m=await readMeta(outsider,ids.merchant);
assert.deepEqual(m,{id:ids.merchant,storefront_enabled:true,storefront_title:"C33 Approved Wares",storefront_tagline:"C33 Approved Tagline",storefront_bg_image_url:"/parchment2.jpg",last_known_location_id:901,craft_professions:["smithing"]});
assert.ok(!JSON.stringify(m).includes("C33_PRIVATE_TAG"));
const originalPublic=await outsider.rpc("get_npc_profile_visible_v1",{p_character_id:ids.merchant});
assert.ifError(originalPublic.error);assert.equal(originalPublic.data.storefront_title,undefined);
sql("UPDATE public.characters SET storefront_enabled=false WHERE id="+q(ids.merchant));
const disabled=await readMeta(outsider,ids.merchant);
assert.deepEqual(disabled,{id:ids.merchant,storefront_enabled:false,last_known_location_id:901,craft_professions:["smithing"]});
sql("UPDATE public.characters SET storefront_enabled=true WHERE id="+q(ids.merchant));
assert.equal((await readMeta(outsider,ids.npc)).last_known_location_id,undefined);
assert.equal((await readMeta(actors.GM.who,ids.npc)).last_known_location_id,902);
console.log("PASS C33META-01: signed selected metadata, enabled merchant fields only, visible last-seen and no raw tags/Sheet");
const specimens=[
 [[],{}],
 [["profession:alchemy"],{}],
 [["smithing","enchanter","alchemy"],{}],
 [["alchemy"],{alchemy:{rank:2,offersService:false}}],
 [["alchemy"],{smithing:{rank:1,offers_service:true}}],
 [["alchemy"],{alchemy:{rank:0,offersService:true}}],
 [["alchemy"],{scribe:{rank:2,offersService:true}}],
 [[],{cooking:{rank:2,offersService:true}}],
 [[],{smithing:{proficiency_rank:"trained",workshop_service:"yes"},enchanting:{tier:"master",provider:1}}],
 [[],{alchemy:{proficient:true,offers:true}}],
 [[],{alchemy:{rank:"0.49",offersService:true},smithing:{rank:"0.5",offersService:true}}],
 [["alchemy"],{alchemy:{rank:2,offersService:false,offers:true}}],
 [[],{alchemy:{rank:"bad",offersService:true}}]
];
try{
 for(const [tags,professions] of specimens){
   const specimen={...baseSheet,professions};
   sql("UPDATE public.characters SET tags="+tagsSql(tags)+" WHERE id="+q(ids.npc));
   sql("UPDATE public.character_sheets SET sheet="+lit(JSON.stringify(specimen))+"::jsonb WHERE character_id="+q(ids.npc));
   const expected=availableProfessionsForCharacter({role:"Alchemist",tags},specimen).filter(k=>k!=="scribe").sort();
   const actual=await readMeta(outsider,ids.npc);
   assert.deepEqual([...actual.craft_professions].sort(),expected,JSON.stringify({tags,professions}));
 }
 assert.equal(resolveCraftProfession({role:"Alchemist"},{professions:{alchemy:{rank:2,offersService:false}}}),"Alchemy");
}finally{resetSheet();sql("UPDATE public.characters SET tags='{}'::text[] WHERE id="+q(ids.npc));}
console.log("PASS C33META-02: actual signed server profession results match original JS for explicit false, aliases, ranks, legacy tags, unsupported and Scribe");
assert.equal(await readMeta(outsider,ids.hidden),null);
assert.equal(await readMeta(outsider,randomUUID()),null);
assert.equal((await readMeta(actors.ADMIN.who,ids.hidden)).id,ids.hidden);
const anon=client();assert.ok((await meta(anon,ids.merchant)).error);
const guest=client();assert.ifError((await guest.auth.signInAnonymously()).error);
const guestUser=await guest.auth.getUser();assert.ifError(guestUser.error);assert.equal(guestUser.data.user.is_anonymous,true);
assert.equal(await readMeta(guest,ids.merchant),null);
await guest.auth.signOut();
const rawSheet=await outsider.from("character_sheets").select("sheet").eq("character_id",ids.merchant);
assert.ok(rawSheet.error||!rawSheet.data?.length);
console.log("PASS C33META-03: missing/hidden outsider, unsigned and genuine anonymous JWT denied; Admin hidden scope retained, raw Sheet still denied");
const before=fingerprint();
for(const name of Object.keys(actors)){
 const r=await actors[name].who.rpc("c34_game_manager_capabilities_research_v1");
 assert.ifError(r.error);assert.equal(r.data.canReadNpcDossier,["GM","ADMIN","DM"].includes(name));
}
console.log("PASS C33NPC-01: exact historical signed server role aliases, original Stage1–3 and independent grants");
const routePath=path.join(root,"pages/__c33_shared_scope_probe.jsx");
assert.ok(!fs.existsSync(routePath));
const activeNpc=path.join(root,"components/NpcPanel.js");
const pageSource=`import {useEffect,useState} from "react";
import dynamic from "next/dynamic";
import {supabase} from "../utils/supabaseClient";
const Legacy=dynamic(()=>import("../components/character/CharacterInteractionPanel"),{ssr:false});
const Candidate=dynamic(()=>import("../components/character/C33CharacterInteractionCandidate"),{ssr:false});
export default function Probe(){
 const [selection,setSelection]=useState(null),[candidate,setCandidate]=useState(false);
 useEffect(()=>{
  window.__c33scope={
   login:async(email,password)=>{const r=await supabase.auth.signInWithPassword({email,password});if(r.error)throw Error(r.error.message);return r.data.user.id;},
   logout:async()=>{const r=await supabase.auth.signOut();if(r.error)throw Error(r.error.message);return true;},
   choose:(id,kind,admin)=>{setSelection({npc:{id,kind,name:"C33_UNTRUSTED_NAME",description:"C33_UNTRUSTED_DESCRIPTION",secret:"C33_UNTRUSTED_SECRET",tags:["alchemy"],storefront_title:"C33_UNTRUSTED_STORE"},locations:[{id:901,name:"C33 Visible Inn"},{id:902,name:"C33 Hidden Inn"}],isAdmin:admin});},
   candidate:()=>setCandidate(true)
  };return()=>{delete window.__c33scope};
 },[]);
 const Panel=candidate?Candidate:Legacy;
 return <main data-testid="c33-scope-probe"><h1>C33 Shared Scope</h1><section data-testid="c33-selected">{selection&&<Panel {...selection} onClose={()=>setSelection(null)} />}</section></main>;
}`;
let server,browser,log="";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once("error",reject);s.listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>resolve(p));});});
try{
 fs.writeFileSync(routePath,pageSource,{flag:"wx"});
 fs.copyFileSync(path.join(root,"scripts/integration/c34/sources/05_original_pr345_NpcPanel.js"),activeNpc);
 const port=await freePort(),origin="http://127.0.0.1:"+port;
 server=spawn(process.execPath,[nextBin,"dev","--webpack","-H","127.0.0.1","-p",String(port)],{cwd:root,detached:true,stdio:["ignore","pipe","pipe"],env:{...env,NEXT_PUBLIC_SUPABASE_URL:env.DNDNEXT_C34_LOCAL_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY:env.DNDNEXT_C34_LOCAL_ANON_KEY,NODE_ENV:"development",NEXT_TELEMETRY_DISABLED:"1"}});
 for(const stream of [server.stdout,server.stderr])stream.on("data",x=>{log=(log+x.toString()).slice(-25000)});
 let ready=false;
 for(let n=0;n<110;n++){if(server.exitCode!==null)throw Error(log);try{const r=await fetch(origin+"/__c33_shared_scope_probe",{signal:AbortSignal.timeout(2900)});if(r.ok&&(await r.text()).includes("c33-scope-probe")){ready=true;break}}catch{}await sleep(1250);}
 assert.ok(ready,log);
 browser=await chromium.launch({headless:true,executablePath:env.C33_BROWSER_CHROME,args:["--no-sandbox","--disable-dev-shm-usage"]});
 const page=await browser.newPage({viewport:{width:1440,height:980}});
 // Observe real Blob handoff, without mocking the renderer or PDF template.
 await page.addInitScript(()=>{
  const create=URL.createObjectURL.bind(URL);
  window.__c33ActualPrintBlobs=[];
  URL.createObjectURL=function(blob){
   if(blob instanceof Blob&&blob.type==="application/pdf")window.__c33ActualPrintBlobs.push(blob);
   return create(blob);
  };
 });
 const requests=[],errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(r.url().includes("/rest/v1/"))requests.push({url:r.url(),method:r.method()})});
 await page.route("**/*",r=>{const u=r.request().url();return u.startsWith(origin)||u.startsWith(env.DNDNEXT_C34_LOCAL_URL)||u.startsWith("ws://127.0.0.1:"+port)?r.continue():r.abort()});
 await page.goto(origin+"/__c33_shared_scope_probe",{waitUntil:"domcontentloaded",timeout:95000});
 await page.waitForFunction(()=>!!window.__c33scope,null,{timeout:90000});
 const op=(name,...args)=>page.evaluate(async({name,args})=>window.__c33scope[name](...args),{name,args});
 const selected=page.getByTestId("c33-selected");
 const login=async name=>assert.equal(await op("login",actors[name].email,actors[name].password),actors[name].id);
 const choose=(k,admin=false)=>op("choose",ids[k],k==="merchant"?"merchant":"npc",admin);
 const text=()=>selected.innerText();
 const waitText=async s=>selected.getByText(s,{exact:false}).first().waitFor({timeout:55000});
 const heading=async k=>selected.getByRole("heading",{name:names[k],exact:true}).waitFor({timeout:65000});
 const absent=async(...markers)=>{const body=await text();for(const marker of markers)assert.ok(!body.includes(marker),"Unexpected stale/raw text "+marker);};
 await login("OUTSIDER");await choose("hidden",true);
 await waitText("C33_UNTRUSTED_SECRET");
 assert.ok(await selected.getByRole("button",{name:"Open NPC page"}).count());
 console.log("PASS C33NPC-02: exact historical NpcPanel plus original wrapper renders synthetic untrusted raw prop and admin controls on denied dossier");
 await op("candidate");await waitText("Character Profile unavailable.");
 await absent("C33_UNTRUSTED","C33_GM_SECRET");
 await choose("npc",true);await heading("npc");await waitText("C33_CURATED_PUBLIC_CLUE");
 await absent("C33_UNTRUSTED","C33_GM_SECRET","NPC Dossier","C33 Hidden Inn");
 assert.equal(await selected.getByRole("button",{name:"Craft",exact:true}).count(),0);
 assert.equal(await selected.getByRole("button",{name:"Open NPC page"}).count(),0);
 console.log("PASS C33NPC-03: same hostile raw props fail closed; signed outsider sees approved public clue, never GM controls");
 for(const name of ["GM","ADMIN","DM"]){
   await login(name);await waitText(secrets.npc);
   assert.equal(await selected.getByRole("button",{name:"Open NPC page"}).count(),1);
 }
 await login("OUTSIDER");await heading("npc");await waitText("C33_CURATED_PUBLIC_CLUE");await absent(secrets.npc);
 console.log("PASS C33NPC-04: same mounted actor switch and exact signed Admin/GM/DM authority; outsider scrubbed");
 await login("EDITOR");await heading("npc");
 await selected.getByRole("button",{name:"Sheet & Rolls"}).click();
 await selected.getByRole("button",{name:"Print Sheet"}).waitFor({timeout:45000});
 assert.equal(await selected.getByRole("button",{name:"Open NPC page"}).count(),0);
 sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+q(ids.npc)+" AND user_id="+q(actors.EDITOR.id));
 await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
 await heading("npc");await selected.getByRole("button",{name:"Sheet & Rolls"}).click();
 await waitText("No character sheet has been created");
 assert.equal(await selected.getByRole("button",{name:"Print Sheet"}).count(),0);
 console.log("PASS C33NPC-05: same-JWT editor revocation on focus clears Sheet without host remount or GM promotion");
 await login("GM");await heading("npc");await waitText(secrets.npc);
 sql("UPDATE public.user_profiles SET role='player' WHERE id="+q(actors.GM.id));
 await page.evaluate(()=>window.dispatchEvent(new Event("focus")));await waitText("C33_CURATED_PUBLIC_CLUE");
 await absent(secrets.npc,"NPC Dossier");assert.equal(await selected.getByRole("button",{name:"Open NPC page"}).count(),0);
 console.log("PASS C33NPC-06: same JWT GM demotion and focus clears private dossier despite true caller flag");
 await login("ADMIN");await waitText(secrets.npc);
 let signal,release;
 const captured=new Promise(r=>signal=r),held=new Promise(r=>release=r);
 let once=false;
 await page.route("**/rest/v1/rpc/get_npc_dossier_admin_v1",async r=>{
   if(!once){once=true;const res=await r.fetch();assert.equal(res.status(),200);signal();await held;await r.fulfill({response:res});}else await r.continue();
 });
 await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
 await Promise.race([captured,sleep(35000).then(()=>{throw Error("Old dossier response not captured")})]);
 await choose("merchant");await heading("merchant");await waitText(secrets.merchant);
 release();await sleep(1200);await absent(secrets.npc,"C33_UNTRUSTED");
 await page.unroute("**/rest/v1/rpc/get_npc_dossier_admin_v1");
 await login("OUTSIDER");await heading("merchant");await absent(secrets.merchant);
 await waitText("Last seen: C33 Visible Inn");
 assert.equal(await selected.getByRole("button",{name:"Craft",exact:true}).count(),1);
 assert.equal(await selected.getByRole("button",{name:"Let me browse your wares."}).count(),1);
 // Actual signed navigation only; no stock/purchase fixture or commerce acceptance.
 const returnToProfile=selected.getByRole("button",{name:"Return to Profile",exact:true});
 assert.equal(await returnToProfile.count(),0);
 await selected.getByRole("button",{name:"Let me browse your wares."}).click();
 await returnToProfile.waitFor({timeout:60000});
 // Original storefront explicitly hides its scene copy; preserve that design.
 assert.equal(await selected.locator(".merchant-scene-copy").count(),0);
 assert.ok(await selected.locator('[style*="parchment2.jpg"]').count(),"Original merchant renderer must receive the selected background alias");
 await absent(secrets.merchant,"C33_UNTRUSTED");
 console.log("PASS C33META-04: mounted signed Profile last-seen, canonical Craft tab and original Shop background and unchanged hidden scene copy, no raw props");
 await returnToProfile.click();
 await heading("merchant");
 await selected.getByRole("button",{name:"Let me browse your wares."}).waitFor({timeout:45000});
 assert.equal(await returnToProfile.count(),0);
 console.log("PASS C33SHOP-02: actual signed outsider Profile to Shop and explicit Return to Profile, no commerce action");
 await op("logout");await selected.locator(".npc-panel-inner").waitFor({state:"detached",timeout:30000});
 assert.equal(fingerprint(),before);assert.deepEqual(errors,[],log.slice(-4000));
 console.log("PASS C33NPC-07: delayed genuine prior-selection response rejected, merchant Profile-first browse preserved, logout clears and canonical sheets unchanged");
 // Exercise actual selected RPC lifetime separately from the inherited dossier hold.
 await login("OUTSIDER");await choose("merchant");await heading("merchant");
 assert.equal(await selected.getByRole("button",{name:"Craft",exact:true}).count(),1);
 const savedMerchantSheet=sql("SELECT sheet::text FROM public.character_sheets WHERE character_id="+q(ids.merchant));
 try{
   sql("UPDATE public.character_sheets SET sheet=jsonb_set(sheet,'{professions}',"+lit(JSON.stringify({smithing:{rank:2,offersService:false}}))+"::jsonb) WHERE character_id="+q(ids.merchant));
   const freshMetadata=page.waitForResponse(r=>r.url().includes("/rpc/c33_get_selected_presentation_research_v1")&&r.status()===200,{timeout:35000});
   await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
   assert.deepEqual((await (await freshMetadata).json()).craft_professions,[]);
   await heading("merchant");
   assert.equal(await selected.getByRole("button",{name:"Craft",exact:true}).count(),0);
 }finally{sql("UPDATE public.character_sheets SET sheet="+lit(savedMerchantSheet)+"::jsonb WHERE character_id="+q(ids.merchant));}
 await page.evaluate(()=>window.dispatchEvent(new Event("focus")));await heading("merchant");
 await selected.getByRole("button",{name:"Craft",exact:true}).waitFor({timeout:30000});
 let metaSignal,metaRelease,metaOnce=false;
 const metaCaptured=new Promise(r=>metaSignal=r),metaHeld=new Promise(r=>metaRelease=r);
 const metaPattern="**/rest/v1/rpc/c33_get_selected_presentation_research_v1";
 await page.route(metaPattern,async r=>{
   if(metaOnce){await r.continue();return;}
   metaOnce=true;const response=await r.fetch();assert.equal(response.status(),200);
   metaSignal();await metaHeld;await r.fulfill({response}).catch(()=>{});
 });
 try{
   await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
   await Promise.race([metaCaptured,sleep(35000).then(()=>{throw Error("Old metadata response not captured")})]);
   await choose("npc");await heading("npc");metaRelease();await sleep(1000);
   assert.equal(await selected.getByRole("button",{name:"Craft",exact:true}).count(),0);
   await absent("C33 Visible Inn","C33 Approved Wares","C33_UNTRUSTED");
 }finally{metaRelease();await page.unroute(metaPattern);}
 await op("logout");await selected.locator(".npc-panel-inner").waitFor({state:"detached",timeout:30000});
 assert.equal(fingerprint(),before);
 console.log("PASS C33META-05: explicit service revocation on focus and delayed real prior-selection metadata cannot restore Craft or storefront presentation");
 // Fresh Print extends the accepted same-mounted Profile tests. The exact
 // historical P2A revoked-print RED and P2B recheck GREEN remain preserved.
 const blobCount=()=>page.evaluate(()=>window.__c33ActualPrintBlobs.length);
 const printButton=selected.getByRole("button",{name:"Print Sheet",exact:true});
 const grantEditor=value=>sql("UPDATE public.character_permissions SET can_edit="+value+" WHERE character_id="+q(ids.npc)+" AND user_id="+q(actors.EDITOR.id));
 const gmRole=value=>sql("UPDATE public.user_profiles SET role="+lit(value)+" WHERE id="+q(actors.GM.id));
 const reopenSheet=async(name)=>{
  await login(name);await choose("npc");
  // Explicit focus revalidation is appropriate for the positive fresh baseline,
  // never dispatch it between the server revocation and the stale Print click.
  await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
  await heading("npc");await selected.getByRole("button",{name:"Sheet & Rolls"}).click();
  await printButton.waitFor({timeout:45000});
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="c33-selected"] button')].some(b=>b.textContent.trim()==="Print Sheet"&&!b.disabled),null,{timeout:45000});
  await sleep(300);
 };
 const clickPrint=async()=>{
  const pending=page.context().waitForEvent("page",{timeout:25000});
  await printButton.click();
  return pending;
 };
 const awaitClose=async popup=>{if(!popup.isClosed())await popup.waitForEvent("close",{timeout:45000});};
 const actualPdf=async(label)=>{
  const n=await blobCount();
  const popup=await clickPrint();
  await page.waitForFunction(count=>window.__c33ActualPrintBlobs.length===count+1,n,{timeout:75000});
  const bytes=await page.evaluate(async index=>Array.from(new Uint8Array(await window.__c33ActualPrintBlobs[index].arrayBuffer())),n);
  assert.ok(bytes.length>15000,label+" too small");
  assert.equal(String.fromCharCode(...bytes.slice(0,5)),"%PDF-");
  const pdf=await PDFDocument.load(Uint8Array.from(bytes),{ignoreEncryption:true});
  assert.equal(pdf.getPageCount(),3);
  assert.match(pdf.getTitle()||"",/C33 Scope Scholar.*DNDNext Character Sheet/i);
  assert.equal(await blobCount(),n+1);
  await popup.close().catch(()=>{});
  console.log("PASS "+label+": real current official three-page PDF, expected character title, popup and Blob bytes");
 };
 const refused=async(label,message)=>{
  const n=await blobCount();
  assert.equal(await printButton.count(),1,"Expected stale mounted Print control before authorization");
  const popup=await clickPrint();
  await selected.getByText(message,{exact:true}).waitFor({timeout:45000});
  await awaitClose(popup);
  assert.equal(await blobCount(),n,"Refused attempt emitted a new private PDF Blob");
  console.log("PASS "+label+": fresh server check refused existing mounted Print, no new PDF object URL");
 };
 const expired="Character Sheet print authorization expired.";
 const changed="Character Sheet print data changed. Refresh before printing.";

 gmRole("gm");grantEditor(true);
 await reopenSheet("GM");await actualPdf("C33PRINT-01");
 await reopenSheet("EDITOR");await actualPdf("C33PRINT-02");
 await reopenSheet("EDITOR");grantEditor(false);
 await refused("C33PRINT-03",expired);
 grantEditor(true);
 await reopenSheet("GM");gmRole("player");
 await refused("C33PRINT-04",expired);
 gmRole("gm");

 // Test independently changed canonical data, without refreshing the parent.
 await reopenSheet("EDITOR");
 const originalSheet=sql("SELECT sheet::text FROM public.character_sheets WHERE character_id="+q(ids.npc));
 try {
  sql("UPDATE public.character_sheets SET sheet=jsonb_set(sheet,'{level}','2'::jsonb) WHERE character_id="+q(ids.npc));
  await refused("C33PRINT-05",changed);
 }finally{sql("UPDATE public.character_sheets SET sheet="+lit(originalSheet)+"::jsonb WHERE character_id="+q(ids.npc));}
 await reopenSheet("EDITOR");
 const originalDescription=sql("SELECT description FROM public.characters WHERE id="+q(ids.npc));
 try{
  sql("UPDATE public.characters SET description='New approved description during existing stale Sheet' WHERE id="+q(ids.npc));
  await refused("C33PRINT-06",changed);
 }finally{sql("UPDATE public.characters SET description="+lit(originalDescription)+" WHERE id="+q(ids.npc));}

 // Hold a REAL local PDF template response. Capture proves the first scope
 // authorization completed, then revoke/switch before the second check.
 async function holdTemplate(){
  let captured,release;
  const signal=new Promise(r=>captured=r),held=new Promise(r=>release=r);
  let once=false;
  const pattern="**/forms/5E_CharacterSheet_Fillable.pdf";
  await page.route(pattern,async route=>{
   if(once){await route.continue();return;}
   once=true;
   const response=await route.fetch();
   assert.equal(response.status(),200,"Official template must be served locally");
   captured();
   await held;
   await route.fulfill({response}).catch(()=>{});
  });
  return {signal,release,remove:()=>page.unroute(pattern)};
 }
 async function duringPrint(label,action,{expectError=false}={}){
  const n=await blobCount(),hold=await holdTemplate();
  let popup;
  try{
   popup=await clickPrint();
   await Promise.race([hold.signal,sleep(35000).then(()=>{throw Error("Genuine PDF template response was not held")})]);
   await action();
   hold.release();
   if(expectError)await selected.getByText(expired,{exact:true}).waitFor({timeout:45000});
   await awaitClose(popup);
   await sleep(1000);
   assert.equal(await blobCount(),n,"Late generation exposed stale PDF bytes");
   console.log("PASS "+label+": real template fetch held after preauthorization; scope revoked/changed before exposure, no PDF object URL");
  }finally{hold.release();await hold.remove();if(popup&&!popup.isClosed())await popup.close().catch(()=>{});}
 }
 await reopenSheet("EDITOR");
 await duringPrint("C33PRINT-07",async()=>grantEditor(false),{expectError:true});
 grantEditor(true);
 await reopenSheet("ADMIN");
 await duringPrint("C33PRINT-08",async()=>{await choose("merchant");await heading("merchant");});
 await reopenSheet("GM");
 await duringPrint("C33PRINT-09",async()=>{await login("OUTSIDER");await heading("npc");await waitText("C33_CURATED_PUBLIC_CLUE");});
 await absent(secrets.npc,"NPC Dossier");
 assert.equal(await printButton.count(),0);
 await op("logout");await selected.locator(".npc-panel-inner").waitFor({state:"detached",timeout:30000});
 assert.equal(fingerprint(),before,"Print and test restoration changed canonical Sheets");
 assert.deepEqual(errors,[],log.slice(-4000));
 console.log("PASS C33PRINT-10: signed scope/Print integration preserved canonical Sheet fingerprints and original mounted actor tests");

}finally{
 if(browser)await browser.close().catch(()=>{});
 if(server){try{process.kill(-server.pid,"SIGTERM")}catch{}await sleep(500);try{process.kill(-server.pid,"SIGKILL")}catch{}}
 fs.writeFileSync(activeNpc,original["components/NpcPanel.js"]);fs.rmSync(routePath,{force:true});
 assert.equal(gitBlob(fs.readFileSync(activeNpc)),immutable["components/NpcPanel.js"]);
 console.log("PASS C33NPC teardown: original NPC source restored, temporary route removed");
}
