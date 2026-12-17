// Real Inventory opener; only called within the installed disposable display
// fixture, after the original browser and signed server assertions.
import assert from "node:assert/strict";
export async function verifyInventoryClassDisplayBrowser({
 browser,next,origin,buyer,gm,seller,sellerName,other,otherName,setEdit,setInventory,setDiscovery,setRole,marker
}) {
 assert.equal(origin,"http://127.0.0.1:54321");
 assert.equal(next,"http://127.0.0.1:3179");
 assert.equal(process.env.DNDNEXT_C33_SCOPE_CONFIRM,"C33_SHARED_SCOPE_LOCAL_ONLY");
 const context=await browser.newContext({serviceWorkers:"block",viewport:{width:1440,height:980},reducedMotion:"reduce"});
 const page=await context.newPage(), forbidden=[],errors=[],reads=[];
 let delay=null;
 const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
 const bounded=async(p,label)=>{
  let timer;
  try{return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label)),30000);})]);}
  finally{clearTimeout(timer);}
 };
 page.on("pageerror",e=>errors.push(e.message));
 await context.route("**/*",async route=>{
  const request=route.request(),url=new URL(request.url()),method=request.method();
  if(url.origin===origin){
   if(url.pathname==="/rest/v1/rpc/record_site_visit_v1")return route.abort();
   if(url.pathname==="/rest/v1/rpc/get_character_progression_v1" ||
      (method==="POST" && /\/rpc\/.*(?:xp|experience|level_up|progression|class).*/i.test(url.pathname) &&
       !/\/rpc\/(?:c33_can_read_progression_research_v1|c33_get_class_display_research_v1|can_manage_character_progression_v1|c34_t46_get_progression_discoveries_v1)$/.test(url.pathname)) ||
      (!["GET","HEAD","OPTIONS"].includes(method)&&/\/rest\/v1\/(character_progression|character_level_events|character_sheets|character_permissions)$/.test(url.pathname)))forbidden.push(url.pathname);
   const selected=method==="POST"&&url.pathname==="/rest/v1/rpc/c33_get_class_display_research_v1";
   if(selected){
    reads.push(request.postDataJSON()?.p_character_id);
    if(delay && request.postDataJSON()?.p_character_id===seller){
     const d=delay;delay=null;
     try{
      const response=await route.fetch({maxRedirects:0,maxRetries:0});
      d.received.resolve({status:response.status(),token:await request.headerValue("authorization")});
      await d.release.promise;
      await route.fulfill({response});
      d.finished.resolve({ok:true});
     }catch(error){d.received.resolve({error});d.finished.resolve({error});}
     return;
    }
   }
   return route.continue();
  }
  if(url.origin===next||url.origin==="ws://127.0.0.1:3179")return route.continue();
  return route.abort();
 });
 const dialog=page.getByRole("dialog",{name:"Character profile",exact:true});
 const preview=dialog.getByTestId("c33-inventory-shared-preview");
 const classTab=preview.getByRole("button",{name:"Class",exact:true});
 const classPanel=preview.getByLabel("Class progression",{exact:true});
 const url=id=>next+"/inventory?ownerType=merchant&ownerId="+id;
 const login=async(tab,actor)=>{
  await tab.goto(next+"/__c33_shared_commerce_probe",{waitUntil:"domcontentloaded"});
  await tab.waitForFunction(()=>!!window.__sharedCommerce);
  assert.equal(await tab.evaluate(async({email,password})=>window.__sharedCommerce.login(email,password),{email:actor.email,password:actor.password}),actor.id);
 };
 const open=async(id,name,allowed)=>{
  await page.goto(url(id),{waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:"Open Profile",exact:true}).click();
  await dialog.getByRole("heading",{name,exact:true}).waitFor({timeout:50000});
  assert.equal(await preview.count(),0);
  const cap=page.waitForResponse(r=>r.url()===origin+"/rest/v1/rpc/c33_can_read_progression_research_v1"&&r.request().method()==="POST"&&r.request().postDataJSON()?.p_character_id===id,{timeout:50000});
  await dialog.getByRole("button",{name:"Open shared Profile preview",exact:true}).click();
  await preview.getByRole("heading",{name,exact:true}).waitFor({timeout:50000});
  assert.equal(await dialog.getByRole("button",{name:"Close",exact:true}).count(),1);
  const response=await cap;
  assert.equal(response.ok(),true);
  assert.equal(await response.json(),allowed);
  if(allowed)await classTab.waitFor({timeout:50000});
  else{
   assert.equal(await classTab.count(),0);assert.equal(await classPanel.count(),0);
  }
 };
 const verifyPanel=async()=>{
  await classPanel.waitFor({timeout:50000});
  assert.match(await classPanel.innerText(),/Fighter/);
  assert.match(await classPanel.innerText(),/Level 2/);
  assert.match(await classPanel.innerText(),/450 XP/);
  assert.match(await classPanel.innerText(),/900 XP/);
  assert.equal(await classPanel.getByRole("progressbar").getAttribute("aria-valuenow"),"25");
  assert.equal(await classPanel.getByRole("button").count(),0);
  assert.equal(await dialog.getByRole("button",{name:"Close",exact:true}).count(),1);
  assert.ok(!(await preview.innerText()).includes(marker));
 };
 let pending=null;
 try {
  await login(page,buyer);
  // Separate inventory-only and discovery-only negatives, then editor positive.
  setDiscovery(false);setInventory(true);setEdit(false);
  let n=reads.length;await open(seller,sellerName,false);assert.equal(reads.length,n);
  setDiscovery(true);setInventory(false);
  n=reads.length;await open(seller,sellerName,false);assert.equal(reads.length,n);
  setInventory(true);setEdit(true);
  await open(seller,sellerName,true);
  await classTab.click();await verifyPanel();
  await dialog.getByRole("button",{name:"Return to canonical Profile",exact:true}).click();
  await preview.waitFor({state:"detached"});
  await page.keyboard.press("Escape");await dialog.waitFor({state:"detached"});
  await page.waitForFunction(()=>document.activeElement?.textContent?.trim()==="Open Profile");
  // No selected permission or progression for the separate merchant.
  n=reads.length;await open(other,otherName,false);assert.equal(reads.length,n);
  await open(seller,sellerName,true);
  // Retain an actual successful response, change only the fixture edit
  // permission, then deliver the unchanged response. No fabricated data.
  pending={received:deferred(),release:deferred(),finished:deferred()};delay=pending;
  await classTab.click();
  const delivered=await bounded(pending.received.promise,"Class response not received");
  assert.ifError(delivered.error);assert.equal(delivered.status,200);
  setEdit(false);
  const revoked=page.waitForResponse(r=>r.url()===origin+"/rest/v1/rpc/c33_can_read_progression_research_v1"&&r.request().method()==="POST"&&r.request().postDataJSON()?.p_character_id===seller,{timeout:50000});
  pending.release.resolve();
  const finished=await bounded(pending.finished.promise,"Class response not delivered");
  assert.ifError(finished.error);pending=null;
  const revokeResponse=await revoked;
  assert.equal(await revokeResponse.json(),false);
  assert.ok(delivered.token && delivered.token===await revokeResponse.request().headerValue("authorization"),"Same signed browser token must be retained through revocation");
  await preview.getByLabel("Class progression unavailable",{exact:true}).waitFor({timeout:50000});
  assert.equal(await classPanel.count(),0);
  n=reads.length;await open(seller,sellerName,false);assert.equal(reads.length,n);
  // Existing broad GM permission does not advertise the narrow Class view.
  await login(page,gm);
  n=reads.length;await open(seller,sellerName,false);assert.equal(reads.length,n);
  setRole("admin");
  await open(seller,sellerName,true);await classTab.click();await verifyPanel();
  const authTab=await context.newPage();
  try {
   await login(authTab,buyer);
   await dialog.waitFor({state:"detached",timeout:30000});
   assert.equal(await classPanel.count(),0);
  }finally{await authTab.close();}
  assert.deepEqual(forbidden,[],"Class browser must not request full reader or progression writers");
  assert.deepEqual(errors,[]);
  assert.ok(reads.length>=5&&reads.every(id=>id===seller),"Display requests must select the authorized character");
  console.log("PASS C33INVENTORY-CLASS-MOUNT: signed actual Inventory editor/admin read-only Class, inventory/discovery/unrelated/GM negatives, genuine delayed response denied after revoke, selected identity, account eviction and outer focus; no full reader or progression writes");
 }finally{
  if(pending){pending.release.resolve();await bounded(pending.finished.promise,"Pending Class cleanup").catch(()=>{});}
  await context.close();
  setRole("gm");setEdit(false);setInventory(true);setDiscovery(true);
 }
}
