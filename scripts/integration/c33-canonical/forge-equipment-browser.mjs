import assert from "node:assert/strict";
import { verifyForgeEquipmentAsync } from "./forge-equipment-async.mjs";
import { classifyForgeBrowserRequest } from "./forge-browser-request-policy.mjs";
import { installPdfCapture, verifyEquipmentPdf, verifyPdfEviction } from "./forge-equipment-pdf.mjs";
import {execFileSync} from "node:child_process";
import {randomUUID} from "node:crypto";
import {createRequire} from "node:module";
import path from "node:path";
import {createClient} from "@supabase/supabase-js";
const origin="http://127.0.0.1:54321",next="http://127.0.0.1:3178",rpc="c33_set_forge_equipment_research_v1";
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",PGDATABASE:"postgres",DNDNEXT_TRANCHE10D_URL:origin,DNDNEXT_TRANCHE10D_CONFIRM:"DISPOSABLE_10D_PG17_ONLY",NEXT_PUBLIC_C33_FORGE_EQUIPMENT:"disposable"}))assert.equal(process.env[k],v,k);
assert.ok(!process.env.PGSERVICE&&!process.env.PGHOSTADDR);
const sql=input=>execFileSync("psql",["-XqAt","-v","ON_ERROR_STOP=1"],{input,encoding:"utf8",timeout:60000}).trim();
const q=v=>"'"+String(v).replaceAll("'","''")+"'";
const ok=r=>{assert.ifError(r.error);return r.data;};
async function actor(label){
 const api=createClient(origin,process.env.DNDNEXT_TRANCHE10D_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="c33-mounted-forge-equip-"+randomUUID()+"@example.invalid",password=randomUUID()+"-E7!";
 ok(await api.auth.signUp({email,password}));const {user}=ok(await api.auth.signInWithPassword({email,password}));
 sql("INSERT INTO public.user_profiles VALUES ("+q(user.id)+",'player');INSERT INTO public.players(user_id,name) VALUES ("+q(user.id)+","+q(label)+");");
 return {api,email,password,id:user.id};
}
const owner=await actor("Mounted Forge equipment owner"),delegate=await actor("Mounted Forge equipment delegate");
async function create(name){
 return ok(await owner.api.rpc("create_player_character_with_private_backstory_v1",{p_payload:{name,creation_request_id:randomUUID(),secret:null,sheet:{classKey:"fighter",level:1,startingEquipmentSelections:{mode:"package",classOption:"A",ruleset:"vanilla"}}},p_spell_choices:[],p_magic_selections:[],p_private_backstory:"Fictional mounted equipment Story"}));
}
const firstName="Mounted Forge Equip First",secondName="Mounted Forge Equip Second";
const first=await create(firstName),second=await create(secondName);
const armor=randomUUID(),catalog=randomUUID();
sql("UPDATE public.character_sheets SET sheet=sheet || '{\"ac\":12}' WHERE character_id="+q(first)+";UPDATE public.character_sheets SET sheet=sheet || '{\"ac\":15}' WHERE character_id="+q(second)+";"+
 "INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert,can_control) VALUES ("+q(first)+","+q(delegate.id)+",true,false,false,false);"+
 "INSERT INTO public.items_catalog(item_key,item_name,item_type,payload) VALUES ("+q(catalog)+",'Mounted Forge Mail','Armor','{\"type\":\"ha\",\"ac\":16,\"bonusAc\":1}');"+
 "INSERT INTO public.inventory_items(id,owner_type,owner_id,user_id,item_id,item_name,item_type,quantity,is_equipped,card_payload,updated_at) VALUES ("+[q(armor),"'character'",q(first),q(owner.id),q(catalog),"'Mounted Forge Mail'","'Armor'",1,false,q('{"name":"Mounted Forge Mail","item_type":"Armor","ac":18,"bonusAc":2}'),"clock_timestamp()"].join(",")+");");
const rows=(table,where="true")=>JSON.parse(sql("SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]') FROM "+table+" t WHERE "+where));
const row=()=>rows("public.inventory_items","id="+q(armor))[0];
const gear=id=>rows("public.inventory_items","owner_type='character' AND owner_id="+q(id));
const dagger=gear(first).find(r=>r.id!==armor);assert.ok(dagger?.id);
const tables=["character_sheets","character_backstory_secrets","character_progression","character_level_events","character_currency","character_spells","character_spell_slots","characters","players"].map(x=>"public."+x).filter(t=>sql("SELECT to_regclass("+q(t)+") IS NOT NULL")==="t");
const protectedState=()=>[sql("SELECT jsonb_agg(to_jsonb(p) ORDER BY policyname) FROM pg_policies p WHERE tablename='inventory_items'"),rows("public.inventory_items","id NOT IN ("+q(armor)+","+q(dagger.id)+")"),...tables.map(t=>rows(t))];
const baseline=protectedState();
const effects=(who,id)=>who.api.rpc("c33_sheet_equipment_effects_research_v1",{p_character_id:id});
const {chromium}=createRequire(path.join(process.env.FORGE_BROWSER_TOOL_ROOT,"forge-equipment-anchor.cjs"))("playwright-core");
const browser=await chromium.launch({executablePath:process.env.FORGE_BROWSER_CHROME,args:["--no-sandbox","--disable-dev-shm-usage"]});
const requests=[],raw=[],errors=[],offsite=[],inlineBlocked=[];
let held=null,drop=false,interception=null;
function intercept(matches,handle,{once=true}={}){
 assert.equal(interception,null,"Previous response interception is still active");
 const current={matches,handle,once};interception=current;
 return ()=>{if(interception===current)interception=null;};
}
function hold(){
 const got=Promise.withResolvers(),release=Promise.withResolvers(),done=Promise.withResolvers();
 held={got,release,done};return {ready:got.promise,release:release.resolve,done:done.promise};
}
async function bounded(p){let timer;try{return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Missing held equipment reply")),12000);})]);}finally{clearTimeout(timer);}}
async function newPage(){
 const context=await browser.newContext({serviceWorkers:"block"}),page=await context.newPage();
 page.on("pageerror",error=>errors.push(error.message));
 await context.route("**/*",async route=>{
  const url=new URL(route.request().url()),method=route.request().method();
  if(url.origin===origin&&url.pathname.endsWith("/"+rpc)&&method==="POST"){
   requests.push(route.request().postDataJSON());
  }
  if(interception?.matches(url,route.request())){
   const {handle,once}=interception;
   if(once)interception=null;
   return handle(route);
  }
  if(url.origin===origin&&url.pathname.endsWith("/"+rpc)&&method==="POST"){
   if(held){const h=held;held=null;try{const response=await route.fetch({maxRetries:0,maxRedirects:0});assert.ok(response.ok());h.got.resolve(await response.json());await h.release.promise;await route.fulfill({response});h.done.resolve();}catch(error){h.got.reject(error);h.done.reject(error);}return;}
   if(drop){drop=false;const response=await route.fetch({maxRetries:0,maxRedirects:0});assert.ok(response.ok());return route.abort();}
  }
  if(url.origin===origin&&url.pathname==="/rest/v1/inventory_items"&&!["GET","HEAD"].includes(method))raw.push(method);
  if(url.origin===origin&&url.pathname==="/rest/v1/rpc/record_site_visit_v1")return route.abort();
  const decision=classifyForgeBrowserRequest(url.href,route.request().resourceType(),[origin,next]);
  if(decision.action==="continue")return route.continue();
  if(decision.action==="abort-inline")inlineBlocked.push(decision);
  if(decision.action==="abort-unexpected")offsite.push(decision);
  return route.abort();
 });
 return page;
}
async function signIn(page,who){
 await page.goto(next+"/__c33_inventory_signin");
 await page.getByLabel("Fixture email").fill(who.email);await page.getByLabel("Fixture password").fill(who.password);
 await page.getByRole("button",{name:"Start fixture session"}).click();
 await page.waitForFunction(id=>document.querySelector("main output")?.textContent===id,who.id);
}
const url=id=>"/inventory?ownerType=character&ownerId="+id;
async function show(page,id){await page.goto(next+url(id),{waitUntil:"domcontentloaded"});await page.getByRole("heading",{name:"Inventory List",exact:true}).waitFor();}
const card=(page,name)=>page.locator(".row.g-3 > div").filter({has:page.getByText(name,{exact:true})});
const button=(page,name,action)=>card(page,name).getByRole("button",{name:action,exact:true});
const status=page=>page.getByRole("region",{name:"Forge equipment status"});
const waitDone=async page=>{await status(page).getByText("Equipment change completed.",{exact:true}).waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('[aria-label="Forge equipment status"] button')].some(button=>!button.disabled));};
const refresh=async page=>{
 await status(page).getByRole("button",{name:"Refresh equipment"}).click();
 await status(page).getByText("Equipment refreshed.",{exact:true}).waitFor();
};
const sheetDialog=page=>page.getByRole("dialog",{name:"Character profile",exact:true});
const closeSheet=page=>sheetDialog(page).getByRole("button",{name:"Close",exact:true}).click();
async function openSheet(page,name){
 await page.getByRole("button",{name:"Open Profile",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"Character profile",exact:true});
 await dialog.getByRole("heading",{name,exact:true}).waitFor();await dialog.getByRole("button",{name:"Sheet & Rolls",exact:true}).click();
}
async function sheetAc(page,name,value,{pdf=false,keepOpen=false}={}){
 await openSheet(page,name);
 await page.waitForFunction(expected=>[...document.querySelectorAll('[role="dialog"] .csheet-mini')].some(box=>box.querySelector(".csheet-mini-lbl")?.textContent?.trim()==="AC"&&box.querySelector(".csheet-mini-val")?.textContent?.trim()===String(expected)),value);
 if(pdf) await verifyEquipmentPdf(page,name,value);
 if(!keepOpen) await closeSheet(page);
}
const player=await newPage(),other=await newPage();
try{
 await signIn(player,owner);await show(player,first);
 await installPdfCapture(player);
 await sheetAc(player,firstName,12,{pdf:true});
 await button(player,dagger.item_name,"Equip").click();await waitDone(player);
 await button(player,dagger.item_name,"Equipped").waitFor();
 await card(player,dagger.item_name).locator(".equipment-slot-picker").selectOption("weapon_2");await waitDone(player);
 assert.equal(rows("public.inventory_items","id="+q(dagger.id))[0].equip_slot,"weapon_2");
 await button(player,dagger.item_name,"Equipped").click();await waitDone(player);await button(player,dagger.item_name,"Equip").waitFor();
 await button(player,"Mounted Forge Mail","Equip").click();await waitDone(player);await button(player,"Mounted Forge Mail","Equipped").waitFor();
 assert.equal(row().equip_slot,"body");assert.equal(ok(await effects(owner,first)).ac.total,20);assert.equal(ok(await effects(owner,second)).ac.total,15);
 await sheetAc(player,firstName,20,{pdf:true});
 await button(player,"Mounted Forge Mail","Equipped").click();await waitDone(player);await button(player,"Mounted Forge Mail","Equip").waitFor();
 assert.equal(ok(await effects(owner,first)).ac.total,12);await sheetAc(player,firstName,12,{pdf:true});
 assert.equal(requests.length,5);
 console.log("PASS C33-FORGE-EQUIP-BROWSER-MOUNT actual Forge starting gear equip/move/unequip and explicit armor AC 12-20-12, sibling 15");

 const readArmor=who=>who.api.from("inventory_items").select("id,owner_type,owner_id,user_id")
  .eq("owner_type","character").eq("owner_id",first).eq("id",armor);
 assert.deepEqual(ok(await readArmor(owner)),[{id:armor,owner_type:"character",owner_id:first,user_id:owner.id}]);
 assert.deepEqual(ok(await readArmor(delegate)),[]);
 assert.deepEqual(ok(await delegate.api.rpc("c33_forge_equipment_capability_research_v1",{p_character_id:first})),
  {character_id:first,can_equip:false});
 console.log("PASS C33-FORGE-EQUIP-BROWSER-ATTRIBUTION signed owner row visible, inventory delegate excluded by Stage 4");
 await signIn(other,delegate);await show(other,first);
 await other.getByText("No items yet.",{exact:true}).waitFor();
 assert.equal(await card(other,"Mounted Forge Mail").count(),0);
 assert.equal(await button(other,"Mounted Forge Mail","Equip").count(),0);
 assert.equal((await effects(delegate,first)).error?.code,"42501");
 await openSheet(other,firstName);
 await other.getByText("No character sheet is available to this account.",{exact:true}).waitFor();
 assert.equal(await other.getByRole("button",{name:"Print Sheet",exact:true}).count(),0);
 await closeSheet(other);

 // The signed writer accepts an explicit editor even though Stage 4 still
 // does not show a row attributed to a different account.
 const capability=who=>who.api.rpc("c33_forge_equipment_capability_research_v1",{p_character_id:first});
 const editGrant=(who,value)=>sql("UPDATE public.character_permissions SET can_edit="+value+
  " WHERE character_id="+q(first)+" AND user_id="+q(who.id));
 const command=(who,slot,snapshot=row())=>who.api.rpc(rpc,{
  p_character_id:first,p_item_id:snapshot.id,p_is_equipped:slot!==null,p_equip_slot:slot,
  p_expected_equipped:snapshot.is_equipped,p_expected_slot:snapshot.equip_slot,
  p_expected_updated_at:snapshot.updated_at,
 });
 assert.equal((await command(delegate,"body")).error?.code,"42501");
 editGrant(delegate,true);
 assert.equal(ok(await capability(delegate)).can_equip,true);
 assert.deepEqual(ok(await readArmor(delegate)),[]);
 assert.equal(ok(await command(delegate,"body")).id,armor);
 assert.equal(ok(await effects(delegate,first)).ac.total,20);
 assert.equal(ok(await command(delegate,null)).is_equipped,false);
 editGrant(delegate,false);
 assert.equal((await command(delegate,"body")).error?.code,"42501");

 // Use the row-attributed actor for the mounted stale-button revocation.
 // Keep its inventory grant so the row remains visible after edit revocation.
 sql("UPDATE public.character_permissions SET can_inventory=true WHERE character_id="+q(first)+" AND user_id="+q(owner.id));
 await button(player,"Mounted Forge Mail","Equip").waitFor();
 editGrant(owner,false);
 const before=row();await button(player,"Mounted Forge Mail","Equip").click();
 await status(player).getByText(/Equipment change rejected \(42501\)/).waitFor();
 assert.deepEqual(row(),before);assert.equal(requests.length,6);
 assert.equal((await effects(owner,first)).error?.code,"42501");
 assert.deepEqual(ok(await readArmor(owner)),[{id:armor,owner_type:"character",owner_id:first,user_id:owner.id}]);
 await button(player,"Mounted Forge Mail","Equip").waitFor({state:"detached"});
 editGrant(owner,true);
 await refresh(player);
 console.log("PASS C33-FORGE-EQUIP-BROWSER-REVOKE signed editor differs from Stage 4 reader; delegate has no controls/Sheet/print and stale owner control is denied on the same token");

 await sheetAc(player,firstName,12,{keepOpen:true});
 await verifyPdfEviction(player,async()=>{
  assert.equal(ok(await command(owner,"body")).id,armor);
 },bounded);
 await sheetDialog(player).getByText(/Character equipment changed or is unavailable/).waitFor();
 await closeSheet(player);
 await refresh(player);
 await sheetAc(player,firstName,20,{keepOpen:true});
 await verifyPdfEviction(player,async()=>{
  editGrant(owner,false);
 },bounded);
 await sheetDialog(player).getByText(/Character equipment changed or is unavailable/).waitFor();
 await closeSheet(player);
 editGrant(owner,true);
 await refresh(player);
 await sheetAc(player,firstName,20,{keepOpen:true});
 await verifyPdfEviction(player,async()=>{
  await player.evaluate(id=>window.dispatchEvent(new CustomEvent("dndnext:open-npc-profile",{detail:{characterId:id}})),second);
  await sheetDialog(player).getByRole("heading",{name:secondName,exact:true}).waitFor();
 },bounded);
 await closeSheet(player);
 assert.equal(ok(await command(owner,null)).is_equipped,false);
 await refresh(player);
 console.log("PASS C33-FORGE-EQUIP-BROWSER-PDF official AC 12-20-12 and no PDF bytes on equipment mutation, edit revocation or selected character change");

 const late=hold();
 try{
  await button(player,"Mounted Forge Mail","Equip").click();
  const receipt=await bounded(late.ready);assert.equal(receipt.id,armor);assert.equal(row().is_equipped,true);
  await player.evaluate(destination=>window.next.router.push(destination,undefined,{shallow:true}),url(second));
  await player.waitForURL(next+url(second));await card(player,gear(second)[0].item_name).waitFor();
  await sheetAc(player,secondName,15);
 }finally{late.release();}
 await bounded(late.done);
 assert.equal(await status(player).getByText("Equipment change completed.",{exact:true}).count(),0);
 await player.evaluate(destination=>window.next.router.push(destination,undefined,{shallow:true}),url(first));
 await player.waitForURL(next+url(first));await status(player).getByText(/Equipment changes blocked/).waitFor();
 await status(player).getByRole("button",{name:"Refresh equipment"}).click();
 await status(player).getByText("Equipment refreshed.",{exact:true}).waitFor();
 await button(player,"Mounted Forge Mail","Equipped").click();await waitDone(player);await button(player,"Mounted Forge Mail","Equip").waitFor();
 assert.equal(row().is_equipped,false);
 console.log("PASS C33-FORGE-EQUIP-BROWSER-LATE actual committed old-character response isolated; explicit fresh read reconciles matching hold");

 await verifyForgeEquipmentAsync({
  player,owner,delegate,first,second,next,origin,rpc,armor,dagger,
  row,command,sql,ok,requests,status,button,refresh,signIn,bounded,hold,intercept,
 });

 drop=true;const count=requests.length;await button(player,"Mounted Forge Mail","Equip").click();
 await status(player).getByText(/Equipment outcome is unknown/).waitFor();
 assert.equal(row().is_equipped,true);assert.equal(requests.length,count+1);
 await status(player).getByRole("button",{name:"Refresh equipment"}).click();
 await status(player).getByText(/Equipment outcome is unknown or pending/).waitFor();
 assert.equal(await button(player,"Mounted Forge Mail","Equipped").isDisabled(),true);
 assert.equal(requests.length,count+1);
 // Record only safe scheme/type counts, never inline PDF/data bytes or URL paths.
 const inlineCounts={};
 for(const entry of inlineBlocked){const key=entry.protocol+" "+entry.resourceType;inlineCounts[key]=(inlineCounts[key]||0)+1;}
 console.log("C33 Forge browser blocked inline resources: "+JSON.stringify(inlineCounts));
 assert.deepEqual(protectedState(),baseline);assert.deepEqual(raw,[]);assert.deepEqual(errors,[]);assert.deepEqual(offsite,[],"Unexpected browser request scheme/origin/type (all blocked)");
 console.log("PASS C33-FORGE-EQUIP-BROWSER-UNCERTAIN real lost commit blocks retry after signed refresh; no raw DML, protected rows unchanged");
}finally{await browser.close();}
