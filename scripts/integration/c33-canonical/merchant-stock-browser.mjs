import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
const origin="http://127.0.0.1:54321",next="http://127.0.0.1:3177";
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",PGDATABASE:"postgres",DNDNEXT_TRANCHE10D_URL:origin,DNDNEXT_TRANCHE10D_CONFIRM:"DISPOSABLE_10D_PG17_ONLY",NEXT_PUBLIC_C33_STOCK_WRITER:"disposable"}))assert.equal(process.env[k],v,k);
assert.ok(!process.env.PGSERVICE&&!process.env.PGHOSTADDR);
const sql=input=>execFileSync("psql",["-XqAt","-v","ON_ERROR_STOP=1"],{input,encoding:"utf8",timeout:60000}).trim();
const q=value=>"'"+String(value).replaceAll("'","''")+"'";
const ok=result=>{assert.ifError(result.error);return result.data;};
async function actor(label,role){
 const client=createClient(origin,process.env.DNDNEXT_TRANCHE10D_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="stock-mount-"+randomUUID()+"@example.invalid",password=randomUUID()+"-B9!";
 ok(await client.auth.signUp({email,password}));
 const {user}=ok(await client.auth.signInWithPassword({email,password}));
 sql("INSERT INTO public.user_profiles VALUES ("+q(user.id)+","+q(role)+");INSERT INTO public.players(user_id,name) VALUES ("+q(user.id)+","+q(label)+");INSERT INTO public.player_wallets(user_id,gp) VALUES ("+q(user.id)+",30);");
 return {id:user.id,email,password,client};
}
const gm=await actor("Mounted stock GM","gm"),buyer=await actor("Mounted stock Buyer","player"),asyncManager=await actor("Mounted async stock GM","gm");
const seller=randomUUID(),other=randomUUID(),item=randomUUID(),untouched=randomUUID();
const extraItem=randomUUID();
const delayedSeller=randomUUID(),lostSeller=randomUUID(),delayedItem=randomUUID(),lostItem=randomUUID();
sql("INSERT INTO public.characters(id,name,kind,state,is_hidden,storefront_enabled) VALUES ("+q(seller)+",'Mounted Stock Seller','merchant','moving',false,true),("+q(other)+",'Mounted Other Seller','merchant','resting',false,true);"+
 "INSERT INTO public.character_stock(id,character_id,display_name,qty,price_gp,card_payload) VALUES ("+q(item)+","+q(seller)+",'Mounted Test Sword',3,5,'{}'),("+q(untouched)+","+q(other)+",'Untouched Item',2,5,'{}');");
sql("INSERT INTO public.characters(id,name,kind,state,is_hidden,storefront_enabled) VALUES ("+q(delayedSeller)+",'Delayed Stock Seller','merchant','moving',false,true),("+q(lostSeller)+",'Lost Reply Seller','merchant','moving',false,true);"+
 "INSERT INTO public.character_stock(id,character_id,display_name,qty,price_gp,card_payload) VALUES ("+q(delayedItem)+","+q(delayedSeller)+",'Delayed Test Sword',3,5,'{}'),("+q(lostItem)+","+q(lostSeller)+",'Lost Reply Sword',3,5,'{}'),("+q(extraItem)+","+q(delayedSeller)+",'Z Extra Shelf Row',2,5,'{}');");
const preserved=()=>sql("SELECT jsonb_build_array((SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM pg_policies t WHERE tablename='inventory_items'),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_sheets t),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_backstory_secrets t),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.locations t),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.inventory_items t WHERE owner_type='character'),(SELECT to_jsonb(t) FROM public.character_stock t WHERE id="+q(untouched)+"),(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.characters t))");
const baseline=preserved();
const qty=id=>sql("SELECT coalesce((SELECT qty::text FROM public.character_stock WHERE id="+q(id)+"),'gone')");
const {chromium}=createRequire(path.join(process.env.FORGE_BROWSER_TOOL_ROOT,"stock-anchor.cjs"))("playwright-core");
const browser=await chromium.launch({executablePath:process.env.FORGE_BROWSER_CHROME,args:["--no-sandbox","--disable-dev-shm-usage"]});
const context=await browser.newContext({serviceWorkers:"block"}),page=await context.newPage();
const posts=[],raw=[],errors=[],offsite=[];
let holdNext=null,dropNext=false,failShelfRead=false,truncateShelf=false;
let beforeMutation, precommitRead;
function gate(){
 const arrived=Promise.withResolvers(),release=Promise.withResolvers(),delivered=Promise.withResolvers();
 return {arrived,release,delivered};
}
function holdStockReply(){
 const arrived=Promise.withResolvers(),release=Promise.withResolvers(),delivered=Promise.withResolvers();
 holdNext={arrived,release,delivered};
 return {ready:arrived.promise,release:release.resolve,delivered:delivered.promise};
}
async function bounded(promise,label){
 let timer;
 try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label)),12000);})]);}
 finally{clearTimeout(timer);}
}
page.on("pageerror",e=>errors.push(e.message));
page.on("dialog",dialog=>dialog.accept());
await context.route("**/*",async route=>{
 const url=new URL(route.request().url()),method=route.request().method();
 if(url.origin===origin&&url.pathname==="/rest/v1/rpc/record_site_visit_v1")return route.abort();
 if(url.origin===origin&&url.pathname.includes("/rpc/c34_t46_manage_")&&method==="POST"){
  posts.push(url.pathname);
  if(beforeMutation){
   const held=beforeMutation;beforeMutation=null;
   try{
    held.arrived.resolve();
    await held.release.promise;
    const response=await route.fetch({maxRetries:0,maxRedirects:0});
    assert.ok(response.ok(),"Expected genuine signed stock commit after releasing request");
    await route.fulfill({response});
    held.delivered.resolve();
   }catch(error){held.delivered.reject(error);}
   return;
  }
  if(holdNext){
   const held=holdNext;holdNext=null;
   try{
    const response=await route.fetch({maxRetries:0,maxRedirects:0});
    assert.ok(response.ok(),"Expected genuine signed stock commit");
    held.arrived.resolve();
    await held.release.promise;
    await route.fulfill({response});
    held.delivered.resolve(true);
   }catch(error){held.arrived.reject(error);held.delivered.reject(error);}
   return;
  }
  if(dropNext){
   dropNext=false;
   const response=await route.fetch({maxRetries:0,maxRedirects:0});
   assert.ok(response.ok(),"Expected genuine signed stock commit before response loss");
   return route.abort();
  }
 }
 if(url.origin===origin&&url.pathname==="/rest/v1/character_stock"){
  if(!["GET","HEAD"].includes(method))raw.push(method);
  if(method==="GET"&&url.searchParams.get("character_id")==="eq."+delayedSeller){
   if(precommitRead){
    const held=precommitRead;precommitRead=null;
    try{
     const response=await route.fetch({maxRetries:0,maxRedirects:0});
     assert.ok(response.ok());
     held.arrived.resolve(await response.json());
     await held.release.promise;
     await route.fulfill({response});
     held.delivered.resolve();
    }catch(error){held.arrived.reject(error);held.delivered.reject(error);}
    return;
   }
   if(failShelfRead){failShelfRead=false;return route.abort();}
   if(truncateShelf){
    const response=await route.fetch({headers:{...route.request().headers(),range:"0-0","range-unit":"items"},maxRetries:0,maxRedirects:0});
    assert.match(response.headers()["content-range"],/^0-0\/2$/);
    return route.fulfill({response});
   }
  }
 }
 if(url.origin===origin||url.origin===next)return route.continue();
 if(!(url.origin==="https://cdn.jsdelivr.net"&&url.pathname.startsWith("/npm/bootstrap@5.3.2/dist/")))offsite.push(url.origin);
 return route.abort();
});
const dialog=page.getByRole("dialog",{name:"Character profile",exact:true});
const tools=dialog.getByRole("region",{name:"Canonical stock management"});
async function startSession(tab,who){
 await tab.goto(next+"/__c33_inventory_signin");
 await tab.getByLabel("Fixture email").fill(who.email);
 await tab.getByLabel("Fixture password").fill(who.password);
 await tab.getByRole("button",{name:"Start fixture session"}).click();
 await tab.waitForFunction(id=>document.querySelector("main output")?.textContent===id,who.id);
}
async function signIn(who){
 await startSession(page,who);
 await page.goto(next+"/inventory?ownerType=player&ownerId="+who.id,{waitUntil:"domcontentloaded"});
 await page.getByRole("heading",{name:"Inventory List"}).waitFor();
}
async function open(id){
 await page.evaluate(characterId=>window.dispatchEvent(new CustomEvent("dndnext:open-npc-profile",{detail:{characterId}})),id);
 await dialog.getByRole("button",{name:"Let me browse your wares."}).click();
}
const completed=()=>dialog.getByText("Stock change completed.",{exact:true}).waitFor();
async function ready(name){await page.waitForFunction(text=>[...document.querySelectorAll('[aria-label="Canonical stock management"] button')].some(b=>b.textContent===text&&!b.disabled),name);}
try{
 await signIn(gm);await open(seller);
 await tools.waitFor();
 assert.equal(await dialog.getByRole("button",{name:"Merchant tools",exact:true}).count(),0);
 await ready("Increase quantity");
 await tools.getByRole("button",{name:"Increase quantity"}).click();await completed();await ready("Decrease quantity");assert.equal(qty(item),"4");
 await tools.getByRole("button",{name:"Decrease quantity"}).click();await completed();await ready("Increase quantity");
 await tools.getByLabel("Absolute stock quantity").fill("3");
 await ready("Set quantity");await tools.getByRole("button",{name:"Set quantity"}).click();await completed();await ready("Increase quantity");assert.equal(qty(item),"3");
 await tools.getByLabel("Stock name").fill("Mounted Manual Potion");
 await tools.getByLabel("Stock price GP").fill("2");
 await tools.getByLabel("Stock quantity",{exact:true}).fill("2");
 await tools.getByLabel("Stock JSON payload").fill('{"item_type":"Potion","name":"Mounted Manual Potion"}');
 await tools.getByRole("button",{name:"Add manual stock"}).click();await completed();
 const created=sql("SELECT id FROM public.character_stock WHERE character_id="+q(seller)+" AND display_name='Mounted Manual Potion'");
 assert.equal(qty(created),"2");
 await dialog.getByRole("option",{name:/Mounted Manual Potion/i}).click();
 await ready("Remove stock row");await tools.getByRole("button",{name:"Remove stock row"}).click();await completed();await ready("Increase quantity");assert.equal(qty(created),"gone");
 assert.equal(posts.length,5);
 console.log("PASS C33-STOCK-BROWSER-MOUNT actual canonical Shop quantity/add/remove, signed readback and no legacy tools");
 await dialog.getByRole("option",{name:/Mounted Test Sword/i,selected:true}).waitFor();
 await tools.getByLabel("Absolute stock quantity").fill("8");
 assert.equal(ok(await buyer.client.rpc("buy_from_merchant",{p_merchant_id:seller,p_stock_uuid:item,p_qty:1})),1);
 await tools.getByRole("button",{name:"Set quantity"}).click();
 await dialog.getByText(/Stock changed. Refresh shop/).waitFor();
 assert.equal(posts.length,6);assert.equal(qty(item),"2");
 assert.equal(await tools.getByRole("button",{name:"Set quantity"}).isDisabled(),true);
 await dialog.getByRole("button",{name:"Refresh shop"}).click();
 await ready("Set quantity");await tools.getByRole("button",{name:"Set quantity"}).click();await completed();await ready("Dump complete stock");assert.equal(qty(item),"8");
 assert.equal(posts.length,7);
 await tools.getByRole("button",{name:"Dump complete stock"}).click();await completed();await ready("Add manual stock");assert.equal(qty(item),"gone");assert.equal(qty(untouched),"2");assert.equal(posts.length,8);
 console.log("PASS C33-STOCK-BROWSER-CONFLICT stale SET exactly one POST, explicit refresh/retry, complete shelf dump scoped");
 sql("UPDATE public.user_profiles SET role='player' WHERE id="+q(gm.id));
 await tools.getByRole("button",{name:"Add manual stock"}).click();
 await dialog.getByText(/Stock change rejected \(42501\)/).waitFor();
 await tools.waitFor({state:"detached"});
 assert.equal(posts.length,9);
 assert.equal(sql("SELECT count(*) FROM public.character_stock WHERE character_id="+q(seller)),"0");
 await signIn(buyer);await open(other);await dialog.getByRole("option",{name:/Untouched Item/i}).waitFor();
 assert.equal(await tools.count(),0);
 console.log("PASS C33-STOCK-BROWSER-REVOKE same-session demotion denies write, role projection removes controls, player no controls");
 assert.equal(sql("SELECT gp FROM public.player_wallets WHERE user_id="+q(buyer.id)),"25");
 const received=ok(await buyer.client.from("inventory_items").select("id,user_id").eq("user_id",buyer.id).filter("card_payload->>stock_id","eq",item));
 assert.equal(received.length,1);assert.equal(received[0].user_id,buyer.id);
 assert.equal(preserved(),baseline);assert.deepEqual(raw,[]);assert.deepEqual(errors,[]);assert.deepEqual(offsite,[]);
 console.log("PASS C33-STOCK-BROWSER-PRESERVATION exact request count, no raw DML, buyer delivery and protected rows");

 // Real committed response held across a merchant switch, not a mock receipt.
 await signIn(asyncManager);await open(delayedSeller);
 await dialog.getByRole("option",{name:/Delayed Test Sword/i,selected:true}).waitFor();
 await ready("Increase quantity");
 const beforeDelayed=posts.length;
 const held=holdStockReply();
 try{
  await tools.getByRole("button",{name:"Increase quantity"}).click();
  await bounded(held.ready,"Expected genuine signed delayed stock reply");
  assert.equal(qty(delayedItem),"4");
  assert.equal(posts.length,beforeDelayed+1);
  await open(other);
  await dialog.getByRole("option",{name:/Untouched Item/i,selected:true}).waitFor();
  await ready("Increase quantity");
 }finally{held.release();}
 assert.equal(await bounded(held.delivered,"Expected delayed stock reply delivery"),true);
 assert.equal(await dialog.getByText("Stock change completed.",{exact:true}).count(),0);
 assert.equal(qty(untouched),"2");
 await open(delayedSeller);
 await dialog.getByRole("option",{name:/Delayed Test Sword/i,selected:true}).waitFor();
 await tools.getByText(/Stock changes blocked/).waitFor();
 assert.equal(await tools.getByRole("button",{name:"Increase quantity"}).isDisabled(),true);
 assert.equal(qty(delayedItem),"4");assert.equal(posts.length,beforeDelayed+1);
 console.log("PASS C33-STOCK-BROWSER-LATE committed old merchant response isolated; returning Shop retains conservative hold");

 await dialog.getByRole("button",{name:"Refresh shop"}).click();
 await ready("Increase quantity");
 assert.equal(posts.length,beforeDelayed+1);
 assert.equal(await dialog.getByText("Stock change completed.",{exact:true}).count(),0);
 console.log("PASS C33-STOCK-BROWSER-RECONCILE explicit fresh signed shelf/wallet reads release only an old confirmed hold");

 const originalQty=Number(qty(delayedItem)),originalPosts=posts.length;
 const pending=gate(),stale=gate();
 beforeMutation=pending;
 try{
  await tools.getByRole("button",{name:"Increase quantity"}).click();
  await bounded(pending.arrived.promise,"Expected a pending manager POST before it reaches PostgreSQL");
  assert.equal(qty(delayedItem),String(originalQty));
  await dialog.getByRole("button",{name:"Return to Profile"}).click();
  await dialog.getByRole("button",{name:"Let me browse your wares."}).click();
  await tools.getByText(/Stock changes blocked/).waitFor();
  await tools.getByText("Delayed Test Sword: "+originalQty,{exact:true}).waitFor();
  precommitRead=stale;
  await dialog.getByRole("button",{name:"Refresh shop"}).click();
  const snapshot=await bounded(stale.arrived.promise,"Expected the signed precommit shelf");
  assert.equal(snapshot.find(row=>row.id===delayedItem)?.qty,originalQty);
  assert.equal(qty(delayedItem),String(originalQty));
  const receipt=page.waitForResponse(response=>response.url().endsWith("/rpc/c34_t46_manage_stock_qty_v1"));
  pending.release.resolve();
  await bounded(pending.delivered.promise,"Expected genuine confirmed mutation delivery");
  assert.equal(await (await receipt).json(),originalQty+1);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(qty(delayedItem),String(originalQty+1));
  stale.release.resolve();
  await bounded(stale.delivered.promise,"Expected earlier shelf response delivery");
  await dialog.getByText("Loading stock…",{exact:true}).waitFor({state:"detached"});
  assert.equal(await tools.getByRole("button",{name:"Increase quantity"}).isDisabled(),true,
   "A refresh begun before confirmation cleared the matching transaction hold");
  await dialog.getByRole("button",{name:"Refresh shop"}).click();
  await ready("Increase quantity");
  await tools.getByText("Delayed Test Sword: "+(originalQty+1),{exact:true}).waitFor();
  assert.equal(posts.length,originalPosts+1);
 }finally{
  pending.release.resolve();
  stale.release.resolve();
 }
 console.log("PASS C33-STOCK-BROWSER-PRECOMMIT signed precommit snapshot cannot clear a later confirmation; subsequent complete refresh can");

 const authTab=await context.newPage();
 const documentId=randomUUID();
 await page.evaluate(id=>{window.__stockFixtureDocument=id;},documentId);
 try{
  async function resumeManager(){
   await startSession(authTab,asyncManager);
   if(new URL(page.url()).pathname!=="/inventory"){
    // Use the actual Next router so the same JavaScript context survives
    // the login redirect. A document reload cannot prove hold persistence.
    await page.evaluate(url=>window.next.router.push(url),"/inventory?ownerType=player&ownerId="+asyncManager.id);
   }
   assert.equal(await page.evaluate(()=>window.__stockFixtureDocument),documentId);
   await page.getByRole("heading",{name:"Inventory List"}).waitFor();
   await open(delayedSeller);
   await tools.getByText(/Stock changes blocked/).waitFor();
  }
  async function acrossSession(changeSession,whileHeld,afterReply){
   const before=Number(qty(delayedItem)),count=posts.length;
   const held=holdStockReply(),increment=tools.getByRole("button",{name:"Increase quantity"});
   try{
    await increment.click();
    await bounded(held.ready,"Expected genuine signed stock reply before changing auth");
    assert.equal(qty(delayedItem),String(before+1));
    assert.equal(await increment.isDisabled(),true);
    await increment.evaluate(button=>{button.click();button.click();});
    assert.equal(posts.length,count+1);
    await changeSession();
    await whileHeld();
   }finally{held.release();}
   assert.equal(await bounded(held.delivered,"Expected delivery after changing auth"),true);
   await afterReply();
   assert.equal(posts.length,count+1);
   assert.equal(qty(delayedItem),String(before+1));
  }
  const blocked=()=>tools.getByText(/Stock changes blocked/).waitFor();
  async function reconcile(){
   assert.equal(await dialog.getByText("Stock change completed.",{exact:true}).count(),0);
   await dialog.getByRole("button",{name:"Refresh shop"}).click();
   await ready("Increase quantity");
  }
  await acrossSession(()=>startSession(authTab,asyncManager),blocked,reconcile);
  console.log("PASS C33-STOCK-BROWSER-REAUTH own new session sees the pending hold, never publishes old success, repeated clicks dispatch once");
  await acrossSession(()=>startSession(authTab,buyer),()=>dialog.waitFor({state:"detached"}),async()=>{
   assert.equal(await tools.count(),0);
   await resumeManager();await reconcile();
  });
  console.log("PASS C33-STOCK-BROWSER-ACTOR different account evicts old Shop and signed reconciliation stays scoped to the submitting actor");
  await acrossSession(async()=>{
   await authTab.getByRole("button",{name:"End fixture session"}).click();
   await authTab.getByText("Signed out",{exact:true}).waitFor();
  },async()=>{
   await dialog.waitFor({state:"detached"});
   await page.waitForURL("**/login");
  },async()=>{
   assert.equal(await tools.count(),0);
   await resumeManager();await reconcile();
  });
  console.log("PASS C33-STOCK-BROWSER-LOGOUT signing out removes stock controls before the signed response arrives");
 }finally{await authTab.close();}

 const beforeReadback=Number(qty(delayedItem)),beforeReadbackPosts=posts.length;
 failShelfRead=true;
 await tools.getByRole("button",{name:"Increase quantity"}).click();
 await completed();
 await dialog.getByText("Shop readback failed. Refresh shop before purchasing.",{exact:true}).waitFor();
 assert.equal(qty(delayedItem),String(beforeReadback+1));
 assert.equal(await tools.getByRole("button",{name:"Increase quantity"}).isDisabled(),true);
 await dialog.getByRole("button",{name:"Refresh shop"}).click();
 await ready("Increase quantity");
 assert.equal(posts.length,beforeReadbackPosts+1);
 console.log("PASS C33-STOCK-BROWSER-READBACK real commit and failed shelf read are distinct; explicit refresh sends no write");

 truncateShelf=true;
 await dialog.getByRole("button",{name:"Refresh shop"}).click();
 await ready("Increase quantity");
 assert.equal(await dialog.getByRole("option").count(),1);
 assert.equal(await tools.getByRole("button",{name:"Dump complete stock"}).isDisabled(),true);
 await tools.getByRole("button",{name:"Dump complete stock"}).evaluate(button=>button.click());
 assert.equal(posts.length,beforeReadbackPosts+1);
 truncateShelf=false;
 await dialog.getByRole("button",{name:"Refresh shop"}).click();
 await ready("Dump complete stock");
 assert.equal(await dialog.getByRole("option").count(),2);
 assert.equal(qty(extraItem),"2");
 console.log("PASS C33-STOCK-BROWSER-TRUNCATED genuine ranged shelf read cannot trigger complete-shelf destruction");

 const beforeConcurrent=qty(delayedItem),beforeConcurrentPosts=posts.length;
 const [purchase]=await Promise.all([
  buyer.client.rpc("buy_from_merchant",{p_merchant_id:delayedSeller,p_stock_uuid:delayedItem,p_qty:1}),
  tools.getByRole("button",{name:"Increase quantity"}).click(),
 ]);
 assert.equal(ok(purchase),1);
 await completed();await ready("Increase quantity");
 assert.equal(qty(delayedItem),beforeConcurrent);
 assert.equal(posts.length,beforeConcurrentPosts+1);
 assert.equal(sql("SELECT gp FROM public.player_wallets WHERE user_id="+q(buyer.id)),"20");
 const concurrentDelivery=ok(await buyer.client.from("inventory_items").select("id")
  .eq("user_id",buyer.id).filter("card_payload->>stock_id","eq",delayedItem));
 assert.equal(concurrentDelivery.length,1);
 console.log("PASS C33-STOCK-BROWSER-CONTENTION independent signed buyer and mounted relative addition preserve both transactions and settle exactly one delivery");

 const quantityFunction="public.c34_t46_manage_stock_qty_v1(uuid,text,integer,integer,timestamptz)";
 const missingProbe={p_stock_id:randomUUID(),p_mode:"delta",p_value:1};
 async function schemaCode(code){
  for(let attempt=0;attempt<12;attempt++){
   const result=await asyncManager.client.rpc("c34_t46_manage_stock_qty_v1",missingProbe);
   if(result.error?.code===code)return;
   await new Promise(resolve=>setTimeout(resolve,250));
  }
  assert.fail("Expected PostgREST schema state "+code);
 }
 const originalProbe=await asyncManager.client.rpc("c34_t46_manage_stock_qty_v1",missingProbe);
 assert.ok(originalProbe.error);
 sql("ALTER FUNCTION "+quantityFunction+" RENAME TO c33_temporarily_missing_qty;NOTIFY pgrst,'reload schema';");
 try{
  await schemaCode("PGRST202");
  const count=posts.length,quantity=qty(delayedItem);
  await tools.getByRole("button",{name:"Increase quantity"}).click();
  await dialog.getByText("Stock change rejected (PGRST202).",{exact:true}).waitFor();
  assert.equal(posts.length,count+1);assert.equal(qty(delayedItem),quantity);
 }finally{
  sql("ALTER FUNCTION "+quantityFunction.replace("c34_t46_manage_stock_qty_v1","c33_temporarily_missing_qty")+" RENAME TO c34_t46_manage_stock_qty_v1;NOTIFY pgrst,'reload schema';");
 }
 await schemaCode(originalProbe.error.code);
 assert.deepEqual(raw,[]);
 console.log("PASS C33-STOCK-BROWSER-MISSING missing real PostgREST manager RPC rejects without direct DML or replay");

 // Deliberately lose the transport response only after a real signed commit.
 await open(lostSeller);
 await dialog.getByRole("option",{name:/Lost Reply Sword/i,selected:true}).waitFor();
 await ready("Increase quantity");
 const beforeLost=posts.length;
 dropNext=true;
 await tools.getByRole("button",{name:"Increase quantity"}).click();
 await dialog.getByText(/Stock outcome is unknown/).waitFor();
 assert.equal(qty(lostItem),"4");assert.equal(posts.length,beforeLost+1);
 assert.equal(await tools.getByRole("button",{name:"Increase quantity"}).isDisabled(),true);
 await dialog.getByRole("button",{name:"Refresh shop"}).click();
 await tools.getByText("Lost Reply Sword: 4",{exact:true}).waitFor();
 assert.equal(await tools.getByRole("button",{name:"Increase quantity"}).isDisabled(),true);
 await dialog.getByRole("button",{name:"Return to Profile"}).click();
 await dialog.getByRole("button",{name:"Let me browse your wares."}).click();
 await tools.getByText(/Stock changes blocked/).waitFor();
 assert.equal(await tools.getByRole("button",{name:"Increase quantity"}).isDisabled(),true);
 assert.equal(posts.length,beforeLost+1);assert.equal(qty(lostItem),"4");
 assert.equal(preserved(),baseline);assert.deepEqual(raw,[]);assert.deepEqual(errors,[]);assert.deepEqual(offsite,[]);
 console.log("PASS C33-STOCK-BROWSER-UNCERTAIN genuine lost committed reply blocked after refresh and same-context Shop remount; no duplicate POST");
 }catch(error){
 const body=(await page.locator("body").innerText()).replace(/\s+/g," ").slice(-600);
 const detail=error.stack?.split("\n").map(line=>line.trim()).slice(0,6).join(" | ") || error.message;
 console.error("Stock browser at "+page.url()+": "+detail+"; browser errors: "+JSON.stringify(errors)+"; page: "+body);
 throw error;
}finally{await browser.close();}
