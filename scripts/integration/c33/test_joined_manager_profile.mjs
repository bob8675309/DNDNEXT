// C33JOIN-01–04: compose the already accepted full /npcs manager and #398 Profile.
// Only the scratch modal import/mount changes; all original source restored in finally.
// No production activation, map/town modification, new writer or complete cutover claim.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,existsSync,unlinkSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {execFileSync,spawn} from "node:child_process";
import {pathToFileURL} from "node:url";
import {createClient} from "@supabase/supabase-js";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_ONLY",DNDNEXT_NPC_PROFILE_LOCAL_URL:"http://127.0.0.1:54321"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");assert.ok(env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY);assert.equal(process.cwd(),env.GITHUB_WORKSPACE);
const pin=(p,sha)=>{const b=readFileSync(p);assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha,p);return b};
const archive={
  "components/C33CharacterSheetPrintCandidate.js": "7390ccbab7b5ed320525b57a55aa22e5892c81c3",
  "components/C33MerchantReturnCandidate.js": "259455d50c064179e4d81d65223f10d1655ba5db",
  "components/C33NpcPanelCandidate.js": "f0d0fcd02318876ea113372f93c63c9b5ae32789",
  "components/CreatorBackstoryPanel.js": "17a3dc048bbf3ff697b0a986f8fc15851c7c731f",
  "components/character/C33CharacterInteractionCandidate.js": "578fb81a030ee61ad58f16417ba07887b18a0f99",
  "components/character/C33CraftRecipientBoundary.js": "8d4f239222537f9311f9b7b43c85fec4624e6826",
  "utils/c33CraftRecipientScope.mjs": "d4a4fd4549ccbdc36d51d56e522d62c3223cc21f",
  "utils/c33InteractionScope.mjs": "f7a4560fd685af76ae2f38d7d99875e5d7268950",
  "utils/c33ScopedPrint.mjs": "b757c0ca46f246d380ff741a19005a43768b5d85"
};
const managerPath="pages/npcs.js",storyPath="components/CreatorBackstoryPanel.js",route="pages/__c33_canonical_story.jsx";
const manager=pin(managerPath,"f8f5d595ee0ac05eb3e4916488233cb636acca13");
pin(storyPath,"ae8a35a9f249472df3b913c5f40011f66fb2892f");
pin("scripts/integration/c33/legacy-profile-sources/components/CreatorBackstoryPanel.js","c579ee29816336f1a405c92152f4180cd1dec0e1");
pin("components/CharacterSheetPanel.js","b757003cfed1c7646e3d6c1bc32211a38545fa3d");
pin("components/character/CharacterInteractionPanel.js","28a2dde5696376ee39c01a498b76a146f30aaffa");
pin("scripts/integration/c33-canonical/manager-browser.mjs","34a50ccf0125b79b612e9710672f464d737785a2");
const stored=Object.entries(archive).map(([p,sha])=>[p,pin("scripts/integration/c33/shared-profile-sources/"+p,sha)]);
const psql=["-X","-h","127.0.0.1","-p","54322","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1","-qAt","-c"];
const sql=q=>execFileSync("psql",[...psql,q],{encoding:"utf8",timeout:30000}).trim();
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const id=x=>{assert.match(x,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);return lit(x)+"::uuid"};
assert.equal(sql("SELECT to_regclass('private.npc_profile_test_admins') IS NOT NULL AND to_regclass('private.c33_attempt_receipt_research') IS NOT NULL AND to_regprocedure('public.c33_get_selected_presentation_research_v1(uuid)') IS NOT NULL AND to_regprocedure('public.c34_npc_narrative_save_research_v1(uuid,jsonb)') IS NOT NULL"),"t");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure))"),"97b5e6b059e6467e24c4283fe420c83e");
const fn=(p,sha,name)=>{const s=pin(p,sha).toString("utf8"),anchor="create or replace function "+name+"(";const a=s.toLowerCase().indexOf(anchor),b=s.indexOf("$$;",a);assert.ok(a>=0&&b>a,name);return s.slice(a,b+3)};
const privateManage=fn("sql/20260710_02_character_progression_foundation.sql","b1b9781e06e9210a30c520b7f531bce7cbdbd82a","private.can_manage_character_progression_v1");
const publicManage=fn("sql/20260710_04_character_xp_level_up_review.sql","81bce9bec9c59b3b673aeaada913cd054e4b74c7","public.can_manage_character_progression_v1");
assert.equal(sql("SELECT to_regprocedure('public.can_manage_character_progression_v1(uuid)') IS NULL AND to_regprocedure('private.can_manage_character_progression_v1(uuid)') IS NULL"),"t");
sql("BEGIN; "+privateManage+" "+publicManage+" REVOKE ALL ON FUNCTION public.can_manage_character_progression_v1(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.can_manage_character_progression_v1(uuid) TO authenticated; COMMIT; NOTIFY pgrst,'reload schema'");
const client=()=>createClient(env.DNDNEXT_NPC_PROFILE_LOCAL_URL,env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(role){
 const who=client(),email="c33-join-"+randomUUID()+"@example.invalid",password="Disposable-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);assert.equal(verified.data.user.id,signed.data.user.id);
 const uid=verified.data.user.id;sql("INSERT INTO public.user_profiles(id,role) VALUES("+id(uid)+","+lit(role)+")");
 return {who,email,password,id:uid};
}
const [editor,gm]=await Promise.all([account("player"),account("gm")]);
async function character(name){
 const z=await editor.who.rpc("test_authoritative_character_create_v1",{p_payload:{name,creation_request_id:randomUUID()}});
 assert.ifError(z.error);assert.match(z.data,/^[0-9a-f-]{36}$/);
 sql("UPDATE public.characters SET kind='npc',is_hidden=false,role='Fixture scout',motivation='Original persisted motive',secret='Private joined GM secret' WHERE id="+id(z.data));
 return z.data;
}
const first=await character("Joined fixture first"),second=await character("Joined fixture second");
const fingerprint=()=>sql("SELECT md5(jsonb_build_array((SELECT jsonb_agg(to_jsonb(c) ORDER BY id) FROM public.characters c WHERE id IN ("+id(first)+","+id(second)+")),(SELECT jsonb_agg(to_jsonb(s) ORDER BY character_id) FROM public.character_sheets s WHERE character_id IN ("+id(first)+","+id(second)+")),(SELECT jsonb_agg(to_jsonb(i) ORDER BY id) FROM public.inventory_items i),(SELECT jsonb_agg(to_jsonb(w) ORDER BY user_id) FROM public.player_wallets w),(SELECT jsonb_agg(to_jsonb(s) ORDER BY id) FROM public.character_stock s))::text)");
const baseline=fingerprint();
const original=manager.toString("utf8"),importAnchor='import NpcPanel from "../components/character/CharacterInteractionPanel";';
const modalAnchor='<C33NpcProfileHost actorId={actorId} characterId={selected.id} revision={profileRevision}\n              onClose={closeCandidateProfile} />';
assert.equal(original.split(importAnchor).length,2);assert.equal(original.split(modalAnchor).length,2);
const patched=original.replace(importAnchor,importAnchor+'\nimport JoinedProfile from "../components/character/C33CharacterInteractionCandidate";').replace(modalAnchor,'<JoinedProfile npc={{ id: selected.id }} isAdmin={false} locations={locations} initialView={profilePanelInitialView}\n              onClose={closeCandidateProfile} />');
assert.equal(patched.replace('import JoinedProfile from "../components/character/C33CharacterInteractionCandidate";\n','').replace('<JoinedProfile npc={{ id: selected.id }} isAdmin={false} locations={locations} initialView={profilePanelInitialView}\n              onClose={closeCandidateProfile} />',modalAnchor),original);
assert.ok(!existsSync(route));
// After #398 merged, candidate destinations may already contain the exact archived bytes.
// Never shadow an unrelated implementation: only the separately pinned reconciled Story
// is allowed to differ from the exact #398 snapshot in this scratch composition.
// The legacy Story is archived separately; restore every pre-existing file.
for(const [p,b] of stored)if(p!==storyPath&&existsSync(p))assert.deepEqual(readFileSync(p),b,`Unexpected existing candidate source: ${p}`);
const restore=new Map();let next,browser;
try{
 for(const [p,b] of [...stored,[managerPath,Buffer.from(patched)],[route,readFileSync("scripts/integration/c33-canonical/StoryFixturePage.jsx")]]){
  restore.set(p,existsSync(p)?readFileSync(p):null);writeFileSync(p,b);
 }
 console.log("PASS C33JOIN-01: exact #398 shared source joined only to accepted manager modal; default wrapper and original manager save path unchanged");
 const app="http://127.0.0.1:3173";
 next=spawn(process.execPath,["node_modules/next/dist/bin/next","dev","--hostname","127.0.0.1","--port","3173"],{env:{...env,NEXT_PUBLIC_SUPABASE_URL:env.DNDNEXT_NPC_PROFILE_LOCAL_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY:env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"disposable"},stdio:"inherit"});
 let ready=false;
 for(let i=0;i<45;i++){assert.equal(next.exitCode,null,"Next exited");try{const z=await fetch(app+"/__c33_canonical_story?id="+first,{signal:AbortSignal.timeout(5000)});if(z.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,1000))}
 assert.ok(ready,"Next did not start");
 const {chromium}=await import(pathToFileURL(env.C33_PLAYWRIGHT_MODULE));
 browser=await chromium.launch({executablePath:env.C33_BROWSER_CHROME,args:["--no-sandbox","--disable-dev-shm-usage"]});
 const ctx=await browser.newContext({serviceWorkers:"block"}),page=await ctx.newPage(),errors=[],origins=[];
 page.on("pageerror",e=>errors.push(e.message));
 await ctx.route("**/*",route=>{const u=new URL(route.request().url());if(u.origin===app||u.origin===env.DNDNEXT_NPC_PROFILE_LOCAL_URL)return route.continue();if(!(u.origin==="https://cdn.jsdelivr.net"&&u.pathname.startsWith("/npm/bootstrap@5.3.2/dist/")))origins.push(u.origin);return route.abort()});
 async function open(person){
  await page.goto(app+"/__c33_canonical_story?id="+first);
  const fixture=page.getByTestId("story-fixture");await page.waitForFunction(()=>document.querySelector('[data-testid="story-fixture"]')?.dataset.actor!=="pending");
  if(await fixture.getAttribute("data-actor")!=="anonymous")await page.getByRole("button",{name:"End fixture session"}).click();
  await page.getByLabel("Fixture email").fill(person.email);await page.getByLabel("Fixture password").fill(person.password);await page.getByRole("button",{name:"Start fixture session"}).click();
  await page.locator('[data-testid="story-fixture"][data-actor="'+person.id+'"]').waitFor();
  await page.goto(app+"/npcs?focus=npc:"+first,{waitUntil:"domcontentloaded"});
  await page.getByRole("region",{name:"Canonical character profile"}).getByRole("heading",{name:"Joined fixture first",exact:true}).waitFor();
 }
 // The globally persistent (suspended) Forge uses the same shell class.
 // Bind the test to the actual manager-owned modal, not the shared CSS name.
 const managerRoot=page.locator(".npcs-page-root");
 const modal=managerRoot.locator(":scope > .npc-page-profile-panel-backdrop > .npc-page-profile-panel-shell");
 const sheet=managerRoot.locator(".csheet");
 const profile=()=>sheet.getByRole("button",{name:"Profile",exact:true}).first();
 const field=()=>managerRoot.locator(".npc-panel-scroll .small").filter({hasText:/^Motivation \/ Want$/}).locator("xpath=..").locator("input,textarea").filter({visible:true});
 await open(editor);
 await sheet.getByRole("button",{name:"Edit",exact:true}).first().click();
 await field().fill("Unsaved joined manager draft");
 await profile().click();await modal.getByRole("heading",{name:"Joined fixture first",exact:true}).waitFor();
 assert.ok(!(await modal.innerText()).includes("Private joined GM secret"));
 assert.equal(await modal.getByRole("button",{name:"Close",exact:true}).count(),1);
 await modal.getByRole("button",{name:"Close",exact:true}).click();await modal.waitFor({state:"detached"});
 assert.equal(await field().inputValue(),"Unsaved joined manager draft");assert.equal(fingerprint(),baseline);
 console.log("PASS C33JOIN-02: actual manager editor opens/closes shared Profile without GM escalation or losing same-selection unsaved draft; no writes");
 await profile().click();await modal.getByRole("heading",{name:"Joined fixture first",exact:true}).waitFor();
 // Exercise a selection change while the modal is still mounted; force is
 // intentional for the underlying select behind the modal backdrop.
 await managerRoot.getByLabel("Selected NPC").selectOption(second,{force:true});
 await modal.waitFor({state:"detached"});
 await page.getByRole("region",{name:"Canonical character profile"}).getByRole("heading",{name:"Joined fixture second",exact:true}).waitFor();
 assert.equal(await field().count(),0);assert.ok(!(await page.locator(".npcs-page-root").innerText()).includes("Unsaved joined manager draft"));assert.equal(fingerprint(),baseline);
 console.log("PASS C33JOIN-03: selection change closes actual shared modal and clears previous manager draft without persisting it");
 await open(gm);await profile().click();await modal.getByRole("heading",{name:"Joined fixture first",exact:true}).waitFor();
 await modal.getByText("Private joined GM secret",{exact:true}).waitFor();
 await modal.getByRole("button",{name:"Close",exact:true}).click();await modal.waitFor({state:"detached"});
 assert.equal(fingerprint(),baseline);assert.deepEqual(errors,[]);assert.deepEqual(origins,[]);
 console.log("PASS C33JOIN-04: genuine GM sees selected private dossier; closing modal preserves persisted manager, inventory, wallet and stock state");
}finally{
 try{if(browser)await browser.close()}finally{
  if(next&&next.exitCode===null){next.kill("SIGTERM");await Promise.race([new Promise(r=>next.once("exit",r)),new Promise(r=>setTimeout(r,3000))]);if(next.exitCode===null)next.kill("SIGKILL")}
  for(const [p,b] of restore){if(b===null){if(existsSync(p))unlinkSync(p)}else writeFileSync(p,b)}
  for(const [p,b] of restore){if(b===null)assert.ok(!existsSync(p),p);else assert.deepEqual(readFileSync(p),b,p)}
  console.log("PASS C33JOIN-CLEANUP: original manager, Story and temporary sources restored");
 }
}
