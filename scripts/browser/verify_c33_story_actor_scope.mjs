#!/usr/bin/env node
// Genuine signed local GoTrue + original staged SQL + unkeyed mounted editor.
// Original RED is mandatory; no fabricated user/session/response or hosted access.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { createClient } from "@supabase/supabase-js";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_I1C_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY"})) assert.equal(env[k],v);
assert.equal(env.DNDNEXT_I1C_LOCAL_URL,"http://127.0.0.1:54321");
assert.ok(env.DNDNEXT_I1C_LOCAL_ANON_KEY);
for(const k of ["C33_BROWSER_TOOL_ROOT","C33_BROWSER_CHROME","C33_STORY_ORIGINAL_FILE"]) assert.ok(path.isAbsolute(env[k]||""),k);
const required=createRequire(path.join(env.C33_BROWSER_TOOL_ROOT,"anchor.cjs"));
const {chromium}=required("playwright-core");
const origin=env.DNDNEXT_I1C_LOCAL_URL, key=env.DNDNEXT_I1C_LOCAL_ANON_KEY;
const sql=q=>{
 const r=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-c",q],{env,encoding:"utf8",timeout:20000});
 assert.equal(r.status,0,r.stderr);return r.stdout.trim();
};
const password="C33-Story-"+randomUUID()+"!";
const roles={};
for(const role of ["CREATOR","COEDITOR","INV_ONLY","CONVERT_ONLY","GM","OUTSIDER"]){
 const who=createClient(origin,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const email="c33-story-"+randomUUID()+"@example.invalid";
 assert.ifError((await who.auth.signUp({email,password})).error);
 assert.ifError((await who.auth.signInWithPassword({email,password})).error);
 const u=await who.auth.getUser(); assert.ifError(u.error);
 const claims=await who.auth.getClaims();assert.ifError(claims.error);assert.equal(claims.data.claims.sub,u.data.user.id);
 roles[role]={who,email,id:u.data.user.id};
}
sql("INSERT INTO private.test_admins(id) VALUES ('"+roles.GM.id+"')");
const initial="C33_STORY_SYNTHETIC_ORIGINAL";
const payload={name:"C33 mounted Story fixture",creation_request_id:randomUUID(),secret:null,sheet:{classKey:"fighter",level:1,marker:"C33_STORY"}};
const created=await roles.CREATOR.who.rpc("create_player_character_with_private_backstory_v1",{p_payload:payload,p_spell_choices:[],p_magic_selections:[],p_private_backstory:initial});
assert.ifError(created.error);const id=created.data;assert.match(id,/^[a-f0-9-]{36}$/i);
for(const [role,edit,inv,convert] of [["COEDITOR",true,true,false],["INV_ONLY",false,true,false],["CONVERT_ONLY",false,false,true]]) {
 sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert) VALUES ('"+id+"','"+roles[role].id+"',"+edit+","+inv+","+convert+")");
}
const stored=()=>sql("SELECT secret_text FROM public.character_backstory_secrets WHERE character_id='"+id+"'");
assert.equal(stored(),initial);
assert.equal(sql("SELECT secret IS NULL FROM public.characters WHERE id='"+id+"'"),"t");
for(const role of ["COEDITOR","INV_ONLY","CONVERT_ONLY","OUTSIDER"]){
 const r=await roles[role].who.from("character_backstory_secrets").select("secret_text").eq("character_id",id);assert.ifError(r.error);assert.deepEqual(r.data,[]);
}
console.log("PASS C33STORY-01: original I1C signed creation and real role isolation");
const dir=mkdtempSync(path.join(tmpdir(),"c33-story-browser-"));
let server,browser;
try{
 for(const [mode,component] of [["original",env.C33_STORY_ORIGINAL_FILE],["candidate",path.resolve("components/CreatorBackstoryPanel.js")]]){
  execFileSync(path.join(env.C33_BROWSER_TOOL_ROOT,"node_modules",".bin","esbuild"),[
   path.resolve("scripts/browser/c33_story_actor_scope_dom.jsx"),"--bundle","--platform=browser","--format=iife","--jsx=automatic","--loader:.js=jsx","--target=chrome120","--log-level=error",
   "--alias:c33-story-under-test="+component,
   "--define:process.env.NEXT_PUBLIC_SUPABASE_URL="+JSON.stringify(origin),
   "--define:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY="+JSON.stringify(key),
   "--outfile="+path.join(dir,mode+".js")
  ],{timeout:90000,stdio:"pipe"});
 }
 server=createServer((req,res)=>{
  const url=new URL(req.url,"http://localhost");
  if(url.pathname==="/original"||url.pathname==="/candidate"){
   res.writeHead(200,{"Content-Type":"text/html","Cache-Control":"no-store"});
   res.end('<!doctype html><html><body><div id="root"></div><script>window.__C33_CHARACTER_ID__='+JSON.stringify(id)+'</script><script src="'+url.pathname+'.js"></script></body></html>');
  }else if(["/original.js","/candidate.js"].includes(url.pathname)){
   res.writeHead(200,{"Content-Type":"application/javascript","Cache-Control":"no-store"});res.end(readFileSync(path.join(dir,url.pathname.slice(1))));
  }else{res.writeHead(404);res.end();}
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({executablePath:env.C33_BROWSER_CHROME,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 async function open(mode){
  const context=await browser.newContext(),page=await context.newPage(),errors=[],offsite=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",async route=>{const o=new URL(route.request().url()).origin;if(o===base||o===origin)await route.continue();else{offsite.push(o);await route.abort();}});
  await page.goto(base+"/"+mode);await page.waitForFunction(()=>window.__C33_READY__);
  const panel=page.locator('section[aria-label="Private character backstory"]');
  const login=async role=>assert.equal(await page.evaluate(({email,password})=>window.__C33_LOGIN__(email,password),{email:roles[role].email,password}),roles[role].id);
  const logout=()=>page.evaluate(()=>window.__C33_LOGOUT__());
  const mount=()=>page.evaluate(()=>window.__C33_MOUNT__());
  const select=value=>page.evaluate(v=>window.__C33_SELECT__(v),value);
  const visible=async value=>{await panel.waitFor({state:"visible",timeout:15000});await page.waitForFunction(v=>document.querySelector('section[aria-label="Private character backstory"] textarea')?.value===v,value,{timeout:15000});};
  const hidden=async()=>{await panel.waitFor({state:"hidden",timeout:15000});await page.waitForTimeout(250);assert.equal(await panel.count(),0);};
  return {context,page,panel,login,logout,mount,select,visible,hidden,errors,offsite};
 }
 const red=await open("original");
 await red.login("CREATOR");await red.mount();await red.visible(initial);
 await red.logout();await red.login("COEDITOR");await red.page.waitForTimeout(350);
 assert.equal(await red.panel.locator("textarea").inputValue(),initial,"Original RED must reproduce stale private text on same mounted actor switch");
 assert.deepEqual(red.errors,[]);assert.deepEqual(red.offsite,[]);await red.context.close();
 console.log("PASS C33STORY-02: expected ORIGINAL RED, unkeyed actor switch retains previously authorized private text");
 const green=await open("candidate");
 await green.mount();await green.hidden();
 await green.login("CREATOR");await green.visible(initial);
 const edited="C33_STORY_SYNTHETIC_CREATOR_EDIT";
 await green.panel.locator("textarea").fill(edited);await green.panel.getByRole("button",{name:"Save private backstory"}).click();await green.panel.getByText("Saved",{exact:true}).waitFor();
 assert.equal(stored(),edited);assert.equal(sql("SELECT secret IS NULL FROM public.characters WHERE id='"+id+"'"),"t");
 console.log("PASS C33STORY-03: original creator UI save through actual RLS, GM Secret unchanged");
 for(const role of ["COEDITOR","INV_ONLY","CONVERT_ONLY","OUTSIDER"]){await green.logout();await green.login(role);await green.hidden();}
 console.log("PASS C33STORY-04: same mounted actor switch clears creator text, all four denied roles stay hidden");
 await green.logout();await green.login("GM");await green.visible(edited);
 const gmEdit="C33_STORY_SYNTHETIC_GM_EDIT";
 await green.panel.locator("textarea").fill(gmEdit);await green.panel.getByRole("button",{name:"Save private backstory"}).click();await green.panel.getByText("Saved",{exact:true}).waitFor();assert.equal(stored(),gmEdit);
 await green.select("00000000-0000-0000-0000-000000000001");
 // GM may be authorized by the server for an absent character; old text must
 // never survive the selection, even if the server permits an empty editor.
 await green.page.waitForFunction(v=>document.querySelector('section[aria-label="Private character backstory"] textarea')?.value!==v,gmEdit);
 await green.select(id);await green.visible(gmEdit);
 await green.logout();await green.hidden();
 console.log("PASS C33STORY-05: GM edits independently, selection and logout clear previous Story");
 let release, captured, resumeDone;
 const got=new Promise(r=>captured=r),hold=new Promise(r=>release=r),done=new Promise(r=>resumeDone=r);
 const pattern="**/rest/v1/character_backstory_secrets?*";
 const delay=async route=>{
  if(route.request().method()!=="GET"){await route.continue();return;}
  const response=await route.fetch();captured();await hold;
  try{await route.fulfill({response});}finally{resumeDone();}
 };
 await green.page.route(pattern,delay);
 try{
  await green.login("CREATOR");await Promise.race([got,new Promise((_,reject)=>setTimeout(()=>reject(Error("Real Story response was not intercepted")),15000))]);
  await green.logout();await green.login("COEDITOR");await green.hidden();
 }finally{release();}
 await done;await green.page.unroute(pattern,delay);await green.hidden();
 console.log("PASS C33STORY-06: delayed real authorized response after actor switch cannot restore private text");
 await green.logout();await green.login("CREATOR");await green.visible(gmEdit);
 await green.panel.locator("textarea").fill("C33_REVOKED_MUST_NOT_WRITE");
 sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id='"+id+"' AND user_id='"+roles.CREATOR.id+"'");
 await green.panel.getByRole("button",{name:"Save private backstory"}).click();await green.hidden();assert.equal(stored(),gmEdit);
 await green.logout();await green.login("CREATOR");await green.hidden();
 assert.deepEqual(green.errors,[]);assert.deepEqual(green.offsite,[]);await green.context.close();
 console.log("PASS C33STORY-07: revoked creator save rechecks permission, clears editor and preserves stored Story");
 console.log("C33 STORY ACTOR SCOPE RESULT: original RED and mounted successor GREEN; component-only, not shared Profile release acceptance");
}finally{
 if(browser)await browser.close();
 if(server)await new Promise(r=>server.close(r));
 rmSync(dir,{recursive:true,force:true});
}
