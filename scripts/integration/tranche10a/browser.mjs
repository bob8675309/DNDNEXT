import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { derivePages, managerPage, noticePage } from "./sources.mjs";

async function port() {
 const server=createServer();
 server.listen(0,"127.0.0.1");
 await once(server,"listening");
 const result=server.address().port;
 await new Promise(resolve=>server.close(resolve));
 return result;
}

export async function runBrowser({root,users,password,character,name,other,getFlags,changeFlags,demote,preparePages,afterAcceptance,globalPhase}){
 const env=process.env;
 const {chromium}=createRequire(join(env.PR318_BROWSER_TOOL_ROOT,"browser.cjs"))("playwright-core");
 const localUrl=env.DNDNEXT_ADMIN_NOTICE_LOCAL_URL;
 let server,browser,serverLog="";
 async function start(){
  const nextPort=await port();
  serverLog="";
  server=spawn(process.execPath,[resolve("node_modules/next/dist/bin/next"),"dev","--webpack","-H","127.0.0.1","-p",String(nextPort)],{
   cwd:root,detached:true,stdio:["ignore","pipe","pipe"],
   env:{...env,NODE_ENV:"development",NEXT_TELEMETRY_DISABLED:"1",NEXT_PUBLIC_C34_T36_NPCS_RESEARCH:"0",
    NEXT_PUBLIC_SUPABASE_URL:localUrl,NEXT_PUBLIC_SUPABASE_ANON_KEY:env.DNDNEXT_ADMIN_NOTICE_LOCAL_ANON_KEY},
  });
  for(const stream of [server.stdout,server.stderr]) stream.on("data",buf=>{serverLog=(serverLog+buf).slice(-6000);});
  return "http://127.0.0.1:"+nextPort;
 }
 async function stop(){
  if(!server?.pid || server.exitCode!==null || server.signalCode!==null) return;
  const exited=once(server,"exit");
  process.kill(-server.pid,"SIGTERM");
  await exited;
 }

 async function ready(url,marker){
  for(let i=0;i<60;i++){
   if(server.exitCode!==null) break;
   const result=await fetch(url,{signal:AbortSignal.timeout(2800)}).catch(()=>null);
   if(result?.ok && (await result.text()).includes(marker)) return;
   await sleep(800);
  }
  throw new Error("Next route did not compile: "+serverLog);
 }
 const managerMarker='data-c34-t36="source-derived-stage2"';
 function writeConfig(inventoryRoute) {
  const inventoryRewrite = inventoryRoute ? [
   {source:"/inventory", destination:inventoryRoute},
  ] : [];
  if (inventoryRewrite.length) {
   assert.equal(inventoryRoute, "/__tranche10c_inventory");
   assert.equal(env.DNDNEXT_TRANCHE10C_CONFIRM, "DISPOSABLE_10C_GLOBAL_PROFILE_ONLY");
  }
  writeFileSync(join(root,"next.config.mjs"),`
    if (process.env.NODE_ENV !== "development" || process.env.VERCEL === "1" ||
        process.env.DNDNEXT_TRANCHE10A_CONFIRM !== "DISPOSABLE_10A_PG17_ONLY" ||
        process.env.DNDNEXT_TRANCHE10A_ROUTE !== "1" ||
        (${Boolean(inventoryRewrite.length)} && process.env.DNDNEXT_TRANCHE10C_CONFIRM !== "DISPOSABLE_10C_GLOBAL_PROFILE_ONLY") ||
        process.env.DNDNEXT_ADMIN_NOTICE_LOCAL_URL !== "http://127.0.0.1:54321") {
      throw new Error("Local research route activation refused");
    }
    export default {
    ...(${Boolean(inventoryRewrite.length)} ? {distDir: ".next-tranche10c"} : {}),
    async rewrites(){return {beforeFiles:[
      {source:"/npcs",destination:"/__tranche10a_npcs"},
      {source:"/admin/activity",destination:"/admin/__tranche10a_activity"},
      ...${JSON.stringify(inventoryRewrite)},
    ],afterFiles:[],fallback:[]};}};
  `);
 }
 async function openSession(origin) {
  browser=await chromium.launch({executablePath:env.PR318_BROWSER_CHROME,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
  const ctx=await browser.newContext({viewport:{width:1440,height:960}});
  const errors=[];
  const offsite=[];
  const nativePdfResources = new Set();
  await ctx.route("**/*", route=>{
   const requestUrl=new URL(route.request().url());
   if([origin,localUrl].includes(requestUrl.origin)) return route.continue();
   // Chromium's own PDF preview loads bundled CSS and scripts. Continue
   // blocking these as before, separately from actual outbound requests.
   const browserHost = requestUrl.protocol + "//" + requestUrl.host;
   if (profileAcceptance && ["chrome://resources", "chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai"].includes(browserHost)) {
    nativePdfResources.add(browserHost);
    return route.abort();
   }
   // The pinned original _app links Bootstrap CDN assets. Deny these
   // nonessential resources as well as any unexpected remote requests.
   if(requestUrl.origin!=="https://cdn.jsdelivr.net" || !requestUrl.pathname.startsWith("/npm/bootstrap@")) {
    offsite.push(requestUrl.origin === "null" ? browserHost : requestUrl.origin);
   }
   return route.abort();
  });
  const page=await ctx.newPage();
  page.setDefaultTimeout(24000);
  page.on("pageerror",error=>errors.push(error.message));
  page.on("dialog",d=>d.accept());
  await page.goto(origin+"/admin/activity",{waitUntil:"domcontentloaded"});
  const signed=async who=>{
   await page.waitForFunction(()=>!!window.__sb);
   const {email,id}=users[who];
   const actual=await page.evaluate(async([e,p])=>{
    const result=await window.__sb.auth.signInWithPassword({email:e,password:p});
    return result.data?.user?.id;
   },[email,password]);
   assert.equal(actual,id);
  };
  const select=async id=>{
   await page.waitForFunction(input=>document.querySelector('[data-testid="t25-selected-character"]')?.dataset.characterId===input,id);
  };
  const rosterOther=()=>page.locator(".npc-roster-list").getByText("10A Other NPC",{exact:true}).click();
  const rosterTarget=()=>page.locator(".npc-roster-list").getByText(name,{exact:true}).click();

  function verifyIsolation(label) {
   assert.equal(offsite.length, 0, "Unexpected browser origin: " + [...new Set(offsite)].join(", "));
   assert.deepEqual(errors,[]);
   console.log("::notice title=" + label + " browser isolation::No unexpected browser origins or uncaught errors. Blocked native PDF viewer hosts: " + ([...nativePdfResources].join(", ") || "none observed"));
  }
  return {page,origin,signed,select,rosterOther,rosterTarget,offsite,errors,verifyIsolation};
 }
 let profileAcceptance=false;
 try{
  assert.ok(!existsSync(join(root,managerPage)) && !existsSync(join(root,noticePage)));
  const off=await start();
  await ready(off+"/npcs",'npcs-page-root');
  assert.equal((await fetch(off+"/__tranche10a_npcs")).status,404);
  if (env.DNDNEXT_TRANCHE10C_CONFIRM) assert.equal((await fetch(off+"/__tranche10c_inventory")).status,404);
  await stop();
  let pages=await derivePages(root);
  if(preparePages) pages=await preparePages(root,pages);
  writeFileSync(join(root,"components/character/AdminCharacterPermissionsPanel.js"),pages.editor,{flag:"wx"});
  writeFileSync(join(root,managerPage),pages.manager,{flag:"wx"});
  writeFileSync(join(root,noticePage),pages.notices,{flag:"wx"});
  writeConfig();
  const origin=await start();
  await ready(origin+"/npcs",managerMarker);
  await ready(origin+"/admin/activity","Character creation notices");
  const session=await openSession(origin);
  const {page,signed,select,rosterOther,rosterTarget,offsite,errors}=session;
  const destination=`/npcs?focus=npc:${character}`;
  const selected=page.getByTestId("t25-selected-character");
  const editorPanel=page.locator("details").filter({has:page.getByText("GM access management",{exact:true})});
  const openPanel=async ()=>{
   const summary=editorPanel.locator("summary");
   await summary.waitFor();
   if((await editorPanel.getAttribute("open"))===null) await summary.click();
   await editorPanel.getByLabel("Grant permissions to account").waitFor();
  };
  for(const who of ["admin","gm","dm"]){
   await signed(who);
   await page.goto(origin+"/admin/activity",{waitUntil:"domcontentloaded"});
   await page.getByRole("row").filter({hasText:name}).getByRole("link",{name:"Open in NPC manager"}).click();
   await page.waitForURL(url=>url.pathname==="/npcs" && url.searchParams.get("focus")==="npc:"+character);
   await select(character);
   await openPanel();
   assert.doesNotMatch(await page.locator("body").innerText(),/TR10_OTHER_PRIVATE|TR10_CREATOR_PRIVATE_STORY/);
  }
  console.log("PASS TR10-DESTINATION: default-off source verified; actual signed Admin, GM and DM notice navigation selects exact hidden Forge character and mounts the complete original editor.");

  await signed("gm"); await select(character); await openPanel();
  const grantSelect=editorPanel.getByLabel("Grant permissions to account");
  const accountLabel="Account "+users.target.id.slice(0,8);
  const targetExistingFlag=page.getByRole("checkbox",{name:new RegExp("^Edit sheet for "+accountLabel)});
  const grantRow=()=>editorPanel.getByRole("row").filter({has:targetExistingFlag});
  await grantSelect.selectOption(users.target.id);
  await editorPanel.getByRole("checkbox",{name:"Grant Manage inventory",exact:true}).check();
  await editorPanel.getByRole("button",{name:"Add",exact:true}).click();
  await grantRow().waitFor();
  assert.equal(getFlags(),"010");
  const check=(label)=>grantRow().getByRole("checkbox",{name:new RegExp("^"+label+" for ")});
  await check("Convert kind").check();
  await grantRow().getByRole("button",{name:"Save",exact:true}).click();
  await editorPanel.getByRole("status").filter({hasText:"Saved legacy permissions"}).waitFor();
  assert.equal(getFlags(),"011");
  // Mutate the canonical row from a separate authorized session while the
  // current editor still holds the previous flags.
  await check("Edit sheet").check();
  await changeFlags([false,true,false]);
  await grantRow().getByRole("button",{name:"Save",exact:true}).click();
  await editorPanel.getByText("Permissions changed in another session. Refresh before saving.",{exact:true}).waitFor();
  assert.equal(getFlags(),"010");
  await check("Manage inventory").uncheck();
  await grantRow().getByRole("button",{name:"Save",exact:true}).click();
  await editorPanel.getByRole("status").filter({hasText:"Saved legacy permissions"}).waitFor();
  assert.equal(getFlags(),"000");
  assert.equal(getFlags(other),"");
  console.log("PASS TR10-EDITOR: original editor creates, edits and preserves all-false scoped grants; all three old flags protect the stale update.");

  async function hold(method, action, during) {
   const captured=Promise.withResolvers(), delivered=Promise.withResolvers(), release=Promise.withResolvers();
   const matches=url=>{
    if(url.origin!==localUrl || url.pathname!=="/rest/v1/character_permissions" ||
       url.searchParams.get("character_id")!=="eq."+character) return false;
    return method==="GET" ? url.searchParams.get("order")?.startsWith("created_at")===true :
     ["can_edit","can_inventory","can_convert"].every(flag=>url.searchParams.has(flag));
   };
   const handler=async route=>{
    try{
     assert.equal(route.request().method(),method);
     const response=await route.fetch();
     assert.ok(response.ok(),"Delayed response must come from signed PostgREST");
     captured.resolve();
     await release.promise;
     await route.fulfill({response});
     delivered.resolve();
    }catch(err){captured.reject(err);delivered.reject(err);}
   };
   await page.route(matches,handler,{times:1});
   try {
    await action();
    await Promise.race([captured.promise,sleep(15000).then(()=>assert.fail("Timed out holding "+method))]);
    await during();
   } finally { release.resolve(); }
   await delivered.promise;
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  }
  await rosterOther(); await select(other);
  await hold("GET",rosterTarget,async()=>{
   await select(character); await rosterOther(); await select(other); await openPanel();
  });
  assert.equal(await grantRow().count(),0);
  console.log("PASS TR10-LATE-LOAD: actual stale original permission response cannot repopulate a different selected character.");
  await rosterTarget(); await select(character); await openPanel();
  await check("Convert kind").check();
  await hold("PATCH",()=>grantRow().getByRole("button",{name:"Save",exact:true}).click(),async()=>{
   await rosterOther(); await select(other); await openPanel();
  });
  assert.equal(getFlags(),"001");
  assert.equal(getFlags(other),"");
  assert.equal(await editorPanel.getByText("Saved legacy permissions",{exact:false}).count(),0);
  await rosterTarget(); await select(character); await openPanel();
  await check("Edit sheet").check();
  await hold("PATCH",()=>grantRow().getByRole("button",{name:"Save",exact:true}).click(),async()=>{
   await page.evaluate(()=>window.__sb.auth.signOut());
   await signed("outsider");
   await editorPanel.waitFor({state:"detached"});
   await page.waitForFunction(input => document.querySelector('[data-testid="t25-selected-character"]')?.dataset.characterId !== input,character);
  });
  assert.equal(getFlags(),"101");
  assert.equal(getFlags(other),"");
  assert.equal(await editorPanel.count(),0);
  assert.notEqual(await selected.count() ? await selected.getAttribute("data-character-id") : null,character);
  console.log("PASS TR10-LATE-SAVE: pending original save stays bound to its prior selected target and signed actor; selection and logout/switch clear its result.");

  for(const who of ["editor","inventory"]){
   await signed(who);
   await page.goto(origin+destination,{waitUntil:"domcontentloaded"});
   await select(character);
   assert.equal(await editorPanel.count(),0);
   // Full manager chooses its controls from the same canonical scoped flags.
   const portrait=page.locator(".npc-page-description-thumb");
   await portrait.waitFor();
   if(who==="editor") await page.waitForFunction(()=>document.querySelector(".npc-page-description-thumb")?.disabled===false);
   else assert.equal(await portrait.isDisabled(),true);
   assert.doesNotMatch(await page.locator("body").innerText(),/TR10_OTHER_PRIVATE|TR10_CREATOR_PRIVATE_STORY/);
  }
  for(const who of ["upper","unknown","outsider"]){
   await signed(who);
   await page.goto(origin+destination,{waitUntil:"domcontentloaded"});
   await page.getByText("Requested character is unavailable.",{exact:true}).waitFor();
   assert.equal(await selected.count(),0);
   assert.equal(await editorPanel.count(),0);
  }
  await signed("dm");
  await page.goto(origin+destination,{waitUntil:"domcontentloaded"});
  await select(character); await openPanel();
  demote();
  await page.getByTestId("t25-refresh-permissions").click();
  await editorPanel.waitFor({state:"detached"});
  await page.goto(origin+"/npcs?focus=npc:00000000-0000-4000-a000-00000000abfe",{waitUntil:"domcontentloaded"});
  await page.getByText("Requested character is unavailable.",{exact:true}).waitFor();
  assert.equal(await selected.count(),0);
  assert.deepEqual(offsite,[]);
  assert.deepEqual(errors,[]);
  console.log("PASS TR10-DENIAL: scoped edit and inventory are independent, exact role negatives and same-JWT demotion fail closed, missing focus never selects another NPC.");
  if(afterAcceptance) {
   profileAcceptance = true;
   await afterAcceptance(session);
   session.verifyIsolation("Tranche 10B");
  }
  if(globalPhase) {
   await browser.close();
   browser=undefined;
   await stop();
   const globalPages=await globalPhase.preparePages(root, pages);
   writeConfig(globalPages.inventoryRoute);
   const globalOrigin=await start();
   await ready(globalOrigin+"/inventory",'data-tranche10c-inventory="original"');
   await ready(globalOrigin+"/npcs",managerMarker);
   await ready(globalOrigin+"/admin/activity","Character creation notices");
   const globalSession=await openSession(globalOrigin);
   await globalPhase.run(globalSession);
   globalSession.verifyIsolation("Tranche 10C");
  }
 }finally{
  try{if(browser) await browser.close();}
  finally{await stop();}
 }
}
