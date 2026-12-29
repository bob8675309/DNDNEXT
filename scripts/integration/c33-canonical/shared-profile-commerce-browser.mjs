// Actual selected shared Profile + existing transaction-authoritative Shop.
// Run only after the pinned canonical Stage4 / B2 / T29 / B8 / B10 suite.
// All source compositions and seed data are disposable, no live route or SQL.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {execFileSync,spawn} from "node:child_process";
import {createHash,randomUUID} from "node:crypto";
import {createRequire} from "node:module";
import {createClient} from "@supabase/supabase-js";
const origin="http://127.0.0.1:54321",next="http://127.0.0.1:3179";
const env=process.env;
for(const [k,v] of Object.entries({
 CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",PGDATABASE:"postgres",
 DNDNEXT_TRANCHE10D_URL:origin,DNDNEXT_TRANCHE10D_CONFIRM:"DISPOSABLE_10D_PG17_ONLY",
 DNDNEXT_C34_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY",DNDNEXT_C33_SCOPE_CONFIRM:"C33_SHARED_SCOPE_LOCAL_ONLY",
 C33_SHARED_COMMERCE_CONFIRM:"AFTER_SIGNED_B10_AND_MOUNTED_STOCK_ONLY",
 NEXT_PUBLIC_SUPABASE_URL:origin,NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"disposable",
 NEXT_PUBLIC_C33_INVENTORY_WRITER:"disposable",NEXT_PUBLIC_C33_COMMERCE:"disposable",NEXT_PUBLIC_C33_STOCK_WRITER:"disposable",
 NEXT_PUBLIC_C33_SHEET_EQUIPMENT:"0",NEXT_PUBLIC_C33_FORGE_EQUIPMENT:"0",NEXT_PUBLIC_C33_PROGRESSION_READER:"0"
}))assert.equal(env[k],v,"Refuse non-disposable shared commerce "+k);
assert.ok(!env.PGSERVICE&&!env.PGHOSTADDR&&env.VERCEL!=="1");
assert.ok(env.DNDNEXT_TRANCHE10D_ANON_KEY&&env.FORGE_BROWSER_TOOL_ROOT&&env.FORGE_BROWSER_CHROME);
assert.equal(env.NEXT_PUBLIC_SUPABASE_ANON_KEY,env.DNDNEXT_TRANCHE10D_ANON_KEY);
const pins={
 "scripts/integration/c33/prepare_combined_shared_scope.mjs":"8997d1721d509528eca5a491d90bca1563b29aaa",
 "scripts/integration/c34/candidates/c33_selected_presentation_pg17.sql":"b98a49024863dc09b00cf9002104ea5fb7b07324",
 "sql/20260710_02_character_progression_foundation.sql":"b1b9781e06e9210a30c520b7f531bce7cbdbd82a",
 "sql/20260710_04_character_xp_level_up_review.sql":"81bce9bec9c59b3b673aeaada913cd054e4b74c7",
 "components/MerchantPanel.js":"448f8e06172b889201239ae84c84983098b449f4",
 "utils/useC33MerchantCommerce.js":"e234c13de0c40928e70f0048a899731449dc4e36",
 "utils/c33ProfileCandidate.js":"3aa0f5ff63b06c26741ffcc219ecbd6611970d2a",
 "utils/c33InteractionScope.mjs":"f7a4560fd685af76ae2f38d7d99875e5d7268950"
};
const hash=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const source=Object.fromEntries(Object.entries(pins).map(([p,s])=>{const b=fs.readFileSync(p);assert.equal(hash(b),s,p);return[p,b.toString("utf8")]}));
const sql=input=>execFileSync("psql",["-XqAt","-v","ON_ERROR_STOP=1"],{input,encoding:"utf8",timeout:60000}).trim();
const q=value=>"'"+String(value).replaceAll("'","''")+"'";
const ok=result=>{assert.ifError(result.error);return result.data;};
const api=()=>createClient(origin,env.DNDNEXT_TRANCHE10D_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const functions=[
 "public.buy_from_merchant(uuid,uuid,integer)","public.wallet_get(uuid)",
 "public.c34_t46_manage_stock_qty_v1(uuid,text,integer,integer,timestamptz)",
 "public.c34_t46_manage_merchant_stock_v1(uuid,text,uuid,jsonb,text,numeric,integer,jsonb)",
 "public.get_npc_profile_visible_v1(uuid)","public.get_npc_dossier_admin_v1(uuid)",
 "private.current_user_is_admin()","private.can_access_character_v1(uuid,text)",
 "public.c34_b14_p14_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)"
];
assert.match(sql("SHOW server_version"),/^17\./);
assert.equal(sql("SELECT current_database()='postgres' AND to_regclass('private.test_admins') IS NOT NULL AND to_regclass('private.character_creator_attribution') IS NOT NULL AND (SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass)=4"),"t");
assert.equal(sql("SELECT "+functions.map(f=>"to_regprocedure("+q(f)+") IS NOT NULL").join(" AND ")),"t");
assert.equal(sql("SELECT pg_get_functiondef('public.buy_from_merchant(uuid,uuid,integer)'::regprocedure) LIKE '%Merchant unavailable%' AND pg_get_functiondef('public.wallet_get(uuid)'::regprocedure) LIKE '%current_user_can_manage_player_gold_v1%'"),"t");
for(const privilege of ["INSERT","UPDATE","DELETE"])assert.equal(sql("SELECT has_table_privilege('authenticated','public.character_stock',"+q(privilege)+")"),"f");
const functionPrints=()=>functions.map(f=>sql("SELECT md5(pg_get_functiondef("+q(f)+"::regprocedure))"));
const functionBefore=functionPrints();
function fn(src,name){
 const anchor="create or replace function "+name+"(";
 const i=src.toLowerCase().indexOf(anchor);assert.ok(i>=0&&src.toLowerCase().split(anchor).length===2,name);
 const rest=src.slice(i),end=rest.indexOf("\n$$;");assert.ok(end>0,name);return rest.slice(0,end+4);
}
function exactOrInstall(sig,definition){
 if(sql("SELECT to_regprocedure("+q(sig)+") IS NULL")==="t"){sql(definition);return;}
 const body=definition.split("as $$")[1].split("\n$$;")[0];
 assert.equal(sql("SELECT btrim(prosrc) FROM pg_proc WHERE oid="+q(sig)+"::regprocedure").trim(),body.trim(),"Existing helper drift "+sig);
 assert.equal(sql("SELECT prosecdef AND provolatile='s' FROM pg_proc WHERE oid="+q(sig)+"::regprocedure"),"t");
}
assert.equal(sql("SELECT to_regprocedure('public.c33_get_selected_presentation_research_v1(uuid)') IS NULL"),"t");
exactOrInstall("private.can_manage_character_progression_v1(uuid)",fn(source["sql/20260710_02_character_progression_foundation.sql"],"private.can_manage_character_progression_v1"));
exactOrInstall("public.can_manage_character_progression_v1(uuid)",fn(source["sql/20260710_04_character_xp_level_up_review.sql"],"public.can_manage_character_progression_v1"));
sql("REVOKE ALL ON FUNCTION public.can_manage_character_progression_v1(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.can_manage_character_progression_v1(uuid) TO authenticated;");
// The original reduced shared-scope fixture has these exact display columns.
// Reuse existing columns where present; never change their values or types.
sql("ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS storefront_bg_url text, ADD COLUMN IF NOT EXISTS storefront_bg_video_url text, ADD COLUMN IF NOT EXISTS storefront_bg_image_url text; ALTER TABLE public.locations ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false;");
sql(source["scripts/integration/c34/candidates/c33_selected_presentation_pg17.sql"]);
sql("NOTIFY pgrst,'reload schema'");
assert.deepEqual(functionPrints(),functionBefore,"Existing commerce/privacy authority changed");
console.log("PASS C33SHARED-COMMERCE-FIXTURE: exact selected metadata and progression permission helpers joined after original signed Stage4/B2/T29/B8/B10; commerce and privacy fingerprints unchanged");

const scratch=[
 "components/C33CombinedSheetScratch.jsx","components/C33CombinedNpcScratch.jsx",
 "components/character/C33CombinedInteractionScratch.jsx","scripts/integration/c34/.c33-combined-shared-scope.mjs",
 "pages/__c33_shared_commerce_probe.jsx"
];
for(const p of scratch)assert.ok(!fs.existsSync(p),"Refuse existing scratch file "+p);
function replace(c,a,b){assert.equal(c.split(a).length,2,"Shared commerce source drift "+a);return c.replace(a,b);}
let server,browser,log="";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 execFileSync(process.execPath,["scripts/integration/c33/prepare_combined_shared_scope.mjs","--write"],{stdio:"inherit"});
 let npc=fs.readFileSync(scratch[1],"utf8");
 npc=replace(npc,'import CharacterSheetPanel from "./C33CombinedSheetScratch";','import CharacterSheetPanel from "./C33CombinedSheetScratch";\nimport { c33CommerceCandidate, c33StockWriterCandidate } from "../utils/c33ProfileCandidate";');
 npc=replace(npc,'const isMerchantView = String(fullNpc?.kind || "").toLowerCase() === "merchant";','const isMerchantView = String(fullNpc?.kind || "").toLowerCase() === "merchant" && fullNpc?.storefront_enabled === true;');
 npc=replace(npc,'presentation="profile" readOnly onBackToProfile=','presentation="profile" readOnly commerceActor={c33CommerceCandidate ? scope.actorId : null} commerceStockWriter={c33StockWriterCandidate} onBackToProfile=');
 fs.writeFileSync(scratch[1],npc);
 let wrapper=fs.readFileSync(scratch[2],"utf8");
 wrapper=replace(wrapper,'const hasShopCapability = isMerchantCharacter(panelCharacter);','const hasShopCapability = isMerchantCharacter(panelCharacter) && panelCharacter.storefront_enabled === true;');
 wrapper=replace(wrapper,'setScope({...result,client,isCurrent:current,recheck:','setScope({...result,actorId:actor.id,client,isCurrent:current,recheck:');
 fs.writeFileSync(scratch[2],wrapper);
 console.log("PASS C33SHARED-COMMERCE-SOURCE: current shared scope supplies verified actor ID, authoritative enabled storefront and existing canonical commerce hook; legacy tools disabled");
 fs.writeFileSync(scratch[4],[
 'import {useEffect,useState} from "react";',
 'import dynamic from "next/dynamic";',
 'import {supabase} from "../utils/supabaseClient";',
 'import {c33StockWriterCandidate} from "../utils/c33ProfileCandidate";',
 'const Panel=dynamic(()=>import("../components/character/C33CombinedInteractionScratch"),{ssr:false});',
 'export async function getServerSideProps(){return c33StockWriterCandidate?{props:{}}:{notFound:true};}',
 'export default function Probe(){',
 ' const [id,setId]=useState(null);',
 ' useEffect(()=>{window.__sharedCommerce={choose:setId,login:async(email,password)=>{const r=await supabase.auth.signInWithPassword({email,password});if(r.error)throw Error(r.error.message);return r.data.user.id;},logout:async()=>{const r=await supabase.auth.signOut();if(r.error)throw Error(r.error.message);return true;}};return()=>{delete window.__sharedCommerce;};},[]);',
 ' return <main data-testid="shared-commerce-probe"><h1>Shared commerce fixture</h1><div className={id?"npc-page-profile-panel-backdrop":undefined}><section className={id?"npc-page-profile-panel-shell":undefined} data-testid="shared-commerce-selected">{id&&<Panel npc={{id,kind:"merchant",storefront_enabled:true,name:"UNTRUSTED PROFILE"}} isAdmin={true} locations={[{id:901,name:"Shared Market"}]} onClose={()=>setId(null)}/>}</section></div></main>;',
 '}'
 ].join("\n"),{flag:"wx"});
 async function actor(label,role){
  const client=api(),email="c33-shared-"+randomUUID()+"@example.invalid",password=randomUUID()+"-C33!";
  ok(await client.auth.signUp({email,password}));
  const {user}=ok(await client.auth.signInWithPassword({email,password}));
  sql("INSERT INTO public.user_profiles VALUES ("+q(user.id)+","+q(role)+");INSERT INTO public.players(user_id,name) VALUES ("+q(user.id)+","+q(label)+");INSERT INTO public.player_wallets(user_id,gp) VALUES ("+q(user.id)+",30);");
  return {client,id:user.id,email,password};
 }
 const buyer=await actor("Shared Buyer","player"),gm=await actor("Shared GM","gm");
 const seller=randomUUID(),other=randomUUID(),closed=randomUUID(),item=randomUUID(),otherItem=randomUUID();
 const sellerName="Shared Market Merchant",otherName="Shared Second Merchant",closedName="Shared Closed Merchant",itemName="Shared Test Sword",otherItemName="Shared Second Sword";
 sql("INSERT INTO public.characters(id,name,kind,state,is_hidden,storefront_enabled,tags,storefront_bg_image_url,secret) VALUES ("+q(seller)+","+q(sellerName)+",'merchant','moving',false,true,ARRAY['profession:smithing'],'/parchment2.jpg','SHARED_PRIVATE_DOSSIER'),("+q(other)+","+q(otherName)+",'merchant','resting',false,true,'{}',null,null),("+q(closed)+","+q(closedName)+",'merchant','resting',false,false,'{}',null,null);"+
 "INSERT INTO public.character_stock(id,character_id,display_name,qty,price_gp,card_payload) VALUES ("+q(item)+","+q(seller)+","+q(itemName)+",3,5,'{}'),("+q(otherItem)+","+q(other)+","+q(otherItemName)+",2,3,'{}');");
 const protectedRows=()=>sql("SELECT jsonb_build_array((SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM pg_policies t WHERE tablename='inventory_items'),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.characters t),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_sheets t),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_backstory_secrets t),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.locations t),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.inventory_items t WHERE owner_type='character'))");
 const before=protectedRows();
 const qty=id=>Number(sql("SELECT qty FROM public.character_stock WHERE id="+q(id)));
 const wallet=who=>Number(sql("SELECT gp FROM public.player_wallets WHERE user_id="+q(who.id)));
 // Wait for real local schema reload, not a mocked capability response.
 let meta;
 for(let i=0;i<20;i++){meta=await buyer.client.rpc("c33_get_selected_presentation_research_v1",{p_character_id:seller});if(meta.error?.code!=="PGRST202")break;await sleep(250);}
 assert.equal(ok(meta).storefront_enabled,true);
 assert.equal(ok(await buyer.client.rpc("can_manage_character_progression_v1",{p_character_id:seller})),false);
 assert.equal(ok(await gm.client.rpc("can_manage_character_progression_v1",{p_character_id:seller})),true);
 server=spawn(process.execPath,["node_modules/next/dist/bin/next","dev","--webpack","-H","127.0.0.1","-p","3179"],{env,cwd:process.cwd(),detached:true,stdio:["ignore","pipe","pipe"]});
 for(const stream of [server.stdout,server.stderr])stream.on("data",x=>{log=(log+x.toString()).slice(-25000)});
 let ready=false;
 for(let n=0;n<95;n++){if(server.exitCode!==null)throw Error(log);try{const r=await fetch(next+"/__c33_shared_commerce_probe",{signal:AbortSignal.timeout(3000)});if(r.ok&&(await r.text()).includes("shared-commerce-probe")){ready=true;break;}}catch{}await sleep(1000);}
 assert.ok(ready,log);
 const {chromium}=createRequire(path.join(env.FORGE_BROWSER_TOOL_ROOT,"shared-anchor.cjs"))("playwright-core");
 browser=await chromium.launch({executablePath:env.FORGE_BROWSER_CHROME,args:["--no-sandbox","--disable-dev-shm-usage"]});
 // The actual storefront CSS has a continuous scale animation on the selected row.
 // Use its existing prefers-reduced-motion support, not forced or synthetic clicks.
 const context=await browser.newContext({serviceWorkers:"block",viewport:{width:1440,height:980},reducedMotion:"reduce"}),page=await context.newPage();
 const errors=[],offsite=[],raw=[],posts=[],reads=[];
 let hold=null,dropNext=false;
 function deferred(){return Promise.withResolvers();}
 function nextHold(predicate){assert.equal(hold,null);const h={predicate,captured:deferred(),release:deferred(),delivered:deferred()};hold=h;return h;}
 async function bounded(p,label){let timer;try{return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label)),25000);})]);}finally{clearTimeout(timer);}}
 page.on("pageerror",e=>errors.push(e.message));
 page.on("dialog",d=>d.accept());
 await context.route("**/*",async route=>{
  const req=route.request(),url=new URL(req.url()),method=req.method();
  if(url.origin===origin&&url.pathname==="/rest/v1/rpc/record_site_visit_v1")return route.abort();
  if(url.origin===origin){
   if(url.pathname==="/rest/v1/character_stock"||url.pathname.endsWith("/wallet_get"))reads.push(url.href);
   if(method==="POST"&&(url.pathname.endsWith("/buy_from_merchant")||url.pathname.includes("/rpc/c34_t46_manage_")))posts.push(url.pathname);
   if(!["GET","HEAD"].includes(method)&&/^\/rest\/v1\/(character_stock|inventory_items|player_wallets|characters|character_sheets|character_backstory_secrets)$/.test(url.pathname))raw.push([method,url.pathname]);
   if(dropNext&&method==="POST"&&url.pathname.endsWith("/c34_t46_manage_stock_qty_v1")){
    dropNext=false;const response=await route.fetch({maxRetries:0,maxRedirects:0});assert.ok(response.ok(),"Expected actual committed stock mutation");return route.abort();
   }
   if(hold&&hold.predicate(url,method)){
    const h=hold;hold=null;
    try{const response=await route.fetch({maxRetries:0,maxRedirects:0});assert.ok(response.ok());h.captured.resolve(await response.json());await h.release.promise;await route.fulfill({response});h.delivered.resolve(true);}
    catch(e){h.captured.reject(e);h.delivered.reject(e);}
    return;
   }
   return route.continue();
  }
  if(url.origin===next||url.origin==="ws://127.0.0.1:3179")return route.continue();
  if(!(url.origin==="https://cdn.jsdelivr.net"&&url.pathname.startsWith("/npm/bootstrap@5.3.2/dist/")))offsite.push(url.origin);
  return route.abort();
 });
 await page.goto(next+"/__c33_shared_commerce_probe",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>!!window.__sharedCommerce);
 const op=(name,...args)=>page.evaluate(async({name,args})=>window.__sharedCommerce[name](...args),{name,args});
 const selected=page.getByTestId("shared-commerce-selected");
 const heading=name=>selected.getByRole("heading",{name,exact:true}).waitFor({timeout:50000});
 const browse=()=>selected.getByRole("button",{name:"Let me browse your wares.",exact:true}).click();
 const returnProfile=()=>selected.getByRole("button",{name:"Return to Profile",exact:true}).click();
 const choose=async(id,name)=>{await op("choose",id);await heading(name);};
 const open=async(id,name)=>{await choose(id,name);await browse();};
 const login=async who=>assert.equal(await op("login",who.email,who.password),who.id);
 const tools=selected.getByRole("region",{name:"Canonical stock management"});
 const increment=tools.getByRole("button",{name:"Increase quantity",exact:true});
 const readyStock=async()=>{await increment.waitFor({timeout:50000});await page.waitForFunction(()=>[...document.querySelectorAll('[aria-label="Canonical stock management"] button')].some(b=>b.textContent==="Increase quantity"&&!b.disabled));};
 const complete=()=>selected.getByText("Stock change completed.",{exact:true}).waitFor();
 const option=name=>selected.getByRole("option",{name:new RegExp(name,"i")});
 try{
  await login(buyer);
  await open(seller,sellerName);
  // The first stock row is automatically selected by the actual renderer.
  await selected.getByRole("option",{name:new RegExp(itemName,"i"),selected:true}).waitFor({timeout:50000});
  assert.equal(await option(itemName).evaluate(el=>getComputedStyle(el).animationName),"none");
  assert.equal(await page.evaluate(()=>matchMedia("(prefers-reduced-motion: reduce)").matches),true);
  console.log("PASS C33SHARED-COMMERCE-PRESENTATION: existing embedded Profile shell and reduced-motion CSS, actual auto-selected stock row");
  await selected.getByText("30 gp",{exact:true}).waitFor();
  assert.equal(await tools.count(),0);
  assert.equal(await selected.getByRole("button",{name:"Merchant tools",exact:true}).count(),0);
  await selected.getByRole("button",{name:"Buy for 5 gp",exact:true}).dblclick();
  await selected.getByText(/Purchase completed/).waitFor();
  assert.equal(posts.length,1);assert.equal(qty(item),2);assert.equal(wallet(buyer),25);
  const delivery=ok(await buyer.client.from("inventory_items").select("id,owner_type,owner_id,user_id,card_payload").eq("user_id",buyer.id).filter("card_payload->>stock_id","eq",item));
  assert.deepEqual(delivery.map(r=>[r.owner_type,r.owner_id,r.user_id,r.card_payload.purchase_price_gp]),[["player",buyer.id,buyer.id,5]]);
  await returnProfile();await heading(sellerName);
  assert.equal(await selected.getByRole("button",{name:"Craft",exact:true}).count(),1);
  assert.ok(!(await selected.innerText()).includes("SHARED_PRIVATE_DOSSIER"));
  console.log("PASS C33SHARED-COMMERCE-BUY: actual selected shared Profile to Shop, one signed purchase from double click, independent delivery, wallet and stock readback, Return and Craft preserved");
  const old=nextHold((u,m)=>m==="GET"&&u.pathname==="/rest/v1/character_stock"&&u.searchParams.get("character_id")==="eq."+seller);
  try{
   await browse();await bounded(old.captured.promise,"old signed shelf response");
   await open(other,otherName);await option(otherItemName).waitFor();
   assert.equal(await option(itemName).count(),0);
  }finally{old.release.resolve();}
  await bounded(old.delivered.promise,"late shelf delivery");await sleep(600);
  assert.equal(await option(itemName).count(),0);assert.equal(posts.length,1);
  const readsBefore=reads.length;
  await choose(closed,closedName);
  assert.equal(await selected.getByRole("button",{name:"Let me browse your wares.",exact:true}).count(),0);
  assert.equal(await selected.getByRole("button",{name:"Shop",exact:true}).count(),0);
  assert.equal(reads.length,readsBefore,"Disabled storefront invoked commerce reads");
  console.log("PASS C33SHARED-COMMERCE-SELECTION: delayed real shelf cannot replace current seller, closed storefront has no Shop despite hostile caller flags");
  await login(gm);await open(seller,sellerName);await readyStock();
  assert.equal(await selected.getByRole("button",{name:"Merchant tools",exact:true}).count(),0);
  await increment.click();await complete();await readyStock();assert.equal(qty(item),3);assert.equal(posts.length,2);
  sql("UPDATE public.user_profiles SET role='player' WHERE id="+q(gm.id));
  await increment.click();await selected.getByText(/Stock change rejected \(42501\)/).waitFor();await tools.waitFor({state:"detached"});
  assert.equal(qty(item),3);assert.equal(posts.length,3);
  await page.evaluate(()=>window.dispatchEvent(new Event("focus")));await heading(sellerName);await browse();await option(itemName).waitFor();
  assert.equal(await tools.count(),0);
  console.log("PASS C33SHARED-COMMERCE-MANAGER: signed manager stock control, same-JWT demotion rejects stale mutation, role refresh removes controls and no legacy tools");
  sql("UPDATE public.user_profiles SET role='gm' WHERE id="+q(gm.id));
  await open(other,otherName);await readyStock();
  const held=nextHold((u,m)=>m==="POST"&&u.pathname.endsWith("/c34_t46_manage_stock_qty_v1"));
  try{
   await increment.click();await bounded(held.captured.promise,"old committed manager response");assert.equal(qty(otherItem),3);
   await login(buyer);await heading(otherName);await browse();await option(otherItemName).waitFor();assert.equal(await tools.count(),0);
  }finally{held.release.resolve();}
  await bounded(held.delivered.promise,"old manager response delivery");await sleep(600);
  assert.equal(await tools.count(),0);assert.equal(await selected.getByText("Stock change completed.",{exact:true}).count(),0);assert.equal(posts.length,4);
  await op("logout");await selected.locator(".npc-panel-inner").waitFor({state:"detached"});
  console.log("PASS C33SHARED-COMMERCE-ACTOR: genuine committed old manager reply cannot restore old account controls or success; logout evicts shared surface");
  await login(gm);await open(seller,sellerName);await readyStock();
  dropNext=true;await increment.click();await selected.getByText(/Stock outcome is unknown/).waitFor();
  assert.equal(qty(item),4);assert.equal(posts.length,5);
  await selected.getByRole("button",{name:"Refresh shop",exact:true}).click();
  await tools.getByText(itemName+": 4",{exact:true}).waitFor();
  assert.equal(await increment.isDisabled(),true);
  await returnProfile();await heading(sellerName);await browse();
  await tools.getByText(/Stock changes blocked/).waitFor();assert.equal(await increment.isDisabled(),true);
  assert.equal(qty(item),4);assert.equal(posts.length,5);
  assert.equal(wallet(buyer),25);assert.equal(wallet(gm),30);
  assert.deepEqual(raw,[]);assert.deepEqual(errors,[]);assert.deepEqual(offsite,[]);
  assert.equal(protectedRows(),before);assert.deepEqual(functionPrints(),functionBefore);
  console.log("PASS C33SHARED-COMMERCE-UNKNOWN: real lost committed stock reply blocks retry across Return/Profile/Shop remount and refresh; no duplicate POST");
  console.log("PASS C33SHARED-COMMERCE-PRESERVATION: exact five mutation requests, no raw browser DML, protected rows and original server function fingerprints unchanged");
 }catch(error){
  console.error("Shared commerce browser: "+(await selected.innerText().catch(()=>"")).slice(-1800)+"; page errors "+JSON.stringify(errors)+"; Next log "+log.slice(-1500));throw error;
 }
}finally{
 if(browser)await browser.close().catch(()=>{});
 if(server){try{process.kill(-server.pid,"SIGTERM")}catch{}await sleep(500);try{process.kill(-server.pid,"SIGKILL")}catch{}}
 for(const p of scratch)fs.rmSync(p,{force:true});
 for(const [p,sha] of Object.entries(pins))assert.equal(hash(fs.readFileSync(p)),sha,p);
 assert.ok(scratch.every(p=>!fs.existsSync(p)));
 console.log("PASS C33SHARED-COMMERCE-CLEANUP: generated sources and route removed, original pinned source intact");
}
