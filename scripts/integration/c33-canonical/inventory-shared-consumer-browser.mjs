// Exercise the real Inventory opener and unchanged global modal using the
// signed fixture/server from the already accepted shared commerce sequence.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { PDFDocument } from "pdf-lib";
import { randomUUID } from "node:crypto";
import {verifyInventoryClassReadComposition} from "./inventory-class-read-composition.mjs";
import {verifyInventoryClassDisplayBrowser} from "./inventory-class-display-browser.mjs";

export async function verifyInventorySharedConsumer({browser,next,origin,buyer,gm,seller,sellerName,other,otherName,otherItem,otherItemName,closed,closedName,qty,wallet,protectedRows,functionPrints,sql,q}) {
 assert.equal(process.env.NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE,"disposable");
 assert.equal(origin,"http://127.0.0.1:54321");
 assert.equal(next,"http://127.0.0.1:3179");
 const before=protectedRows(),functions=functionPrints(),initialQty=qty(otherItem),initialWallet=wallet(buyer);
 assert.ok(initialQty>0&&initialWallet>=3);

 // Composition preflight only: inspect the final post-commerce fixture, not
 // the historical reduced seed or a hosted database. Keep all authority and
 // existing browser acceptance assertions unchanged.
 for(const [key,value] of Object.entries({
  CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",
  PGUSER:"postgres",PGDATABASE:"postgres",
  DNDNEXT_TRANCHE10D_CONFIRM:"DISPOSABLE_10D_PG17_ONLY",
  DNDNEXT_TRANCHE10D_URL:origin,
  NEXT_PUBLIC_C33_PROGRESSION_READER:"0"
 })) assert.equal(process.env[key],value,"Class census fixture guard: "+key);
 assert.ok(!process.env.PGSERVICE&&!process.env.PGHOSTADDR&&process.env.VERCEL!=="1");
 // Required columns from the pinned original July progression foundation.
 const requiredProgressionColumns={
  class_catalog:"id class_key class_name source ruleset edition source_file hit_die primary_abilities saving_throws spellcasting_ability caster_progression prepared_spells_formula summary cantrip_progression spells_known_progression spells_known_progression_fixed spells_known_progression_fixed_by_level slot_progression unlock_levels class_features_by_level raw_payload created_at updated_at",
  class_level_progression:"class_id class_level proficiency_bonus xp_threshold cantrips_known spells_known spell_slots features choices raw_payload created_at updated_at",
  character_progression:"character_id class_id subclass_name subclass_source class_level experience_points pending_level_up level_choices created_by created_at updated_at",
  character_level_events:"id character_id event_type from_level to_level xp_before xp_after details created_by created_at"
 };
 const census=JSON.parse(sql(`BEGIN READ ONLY;
 SELECT jsonb_build_object(
  'tables',coalesce((SELECT jsonb_object_agg(c.relname,jsonb_build_object(
   'rls',c.relrowsecurity,'forceRls',c.relforcerowsecurity,
   'columns',coalesce((SELECT jsonb_object_agg(a.attname,jsonb_build_object(
    'type',format_type(a.atttypid,a.atttypmod),'notNull',a.attnotnull))
    FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),'{}'::jsonb),
   'constraints',coalesce((SELECT jsonb_agg(pg_get_constraintdef(k.oid) ORDER BY k.conname)
    FROM pg_constraint k WHERE k.conrelid=c.oid),'[]'::jsonb)))
   FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE n.nspname='public' AND c.relname IN
    ('class_catalog','class_level_progression','character_progression','character_level_events')
    AND c.relkind IN ('r','p')),'{}'::jsonb),
  'functions',(SELECT jsonb_object_agg(s.signature,CASE WHEN p.oid IS NULL
   THEN jsonb_build_object('present',false)
   ELSE jsonb_build_object('present',true,'definitionMd5',md5(pg_get_functiondef(p.oid)),
    'securityDefiner',p.prosecdef,'volatility',p.provolatile,
    'arguments',pg_get_function_identity_arguments(p.oid),
    'anonExecute',has_function_privilege('anon',p.oid,'EXECUTE'),
    'authenticatedExecute',has_function_privilege('authenticated',p.oid,'EXECUTE')) END)
   FROM (VALUES ('private.current_user_is_admin()'),
    ('private.can_manage_character_progression_v1(uuid)'),
    ('public.can_manage_character_progression_v1(uuid)'),
    ('public.get_character_progression_v1(uuid)'),
    ('public.xp_threshold_for_level_v1(integer)')) s(signature)
   LEFT JOIN pg_proc p ON p.oid=to_regprocedure(s.signature)));
 COMMIT;`));
 const missingColumns=Object.fromEntries(Object.entries(requiredProgressionColumns).map(
  ([table,columns])=>[table,columns.split(" ").filter(column=>!Object.hasOwn(census.tables[table]?.columns||{},column))]));
 assert.equal(census.functions["public.can_manage_character_progression_v1(uuid)"].present,true);
 assert.equal(sql("BEGIN READ ONLY; SELECT NOT EXISTS(SELECT 1 FROM public.character_permissions WHERE character_id="+q(seller)+" AND user_id="+q(gm.id)+" AND can_edit); COMMIT;"),"t");
 const gmManager=await gm.client.rpc("can_manage_character_progression_v1",{p_character_id:seller});
 assert.ifError(gmManager.error);assert.equal(gmManager.data,true);
 assert.equal(protectedRows(),before);assert.deepEqual(functionPrints(),functions);
 // Metadata and boolean controls only. No user data, tokens or raw function bodies.
 console.log("SOURCE C33INVENTORY-SHARED-CLASS-CENSUS "+JSON.stringify({tables:census.tables,functions:census.functions,missingColumns,gmManagerWithoutEdit:true}));
 console.log("PASS C33INVENTORY-SHARED-CLASS-PREFLIGHT: read-only final fixture census and signed GM manager control; existing Class activation remains held");
 const context=await browser.newContext({serviceWorkers:"block",viewport:{width:1440,height:980},reducedMotion:"reduce"});
 const page=await context.newPage(),raw=[],mutations=[],errors=[];
 // Single route owner: do not remove a competing page route during delivery.
 let editorDelay=null;
 const bounded=async(promise,label,ms=30000)=>{
  let timer;
  try{return await Promise.race([promise,new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error(label)),ms);
  })]);}finally{clearTimeout(timer);}
 };
 await page.addInitScript(()=>{
  const create=URL.createObjectURL.bind(URL);
  window.__c33InventoryPdfBlobs=[];
  URL.createObjectURL=blob=>{
   if(blob.type==="application/pdf")window.__c33InventoryPdfBlobs.push(blob);
   return create(blob);
  };
 });
 page.on("pageerror",e=>errors.push(e.message));
 await context.route("**/*",async route=>{
  const request=route.request(),url=new URL(request.url()),method=request.method();
  if(url.origin===origin){
   if(url.pathname==="/rest/v1/rpc/record_site_visit_v1")return route.abort();
   if(!["GET","HEAD","OPTIONS"].includes(method)&&/^\/rest\/v1\/(character_stock|inventory_items|player_wallets|characters|character_sheets|character_backstory_secrets)$/.test(url.pathname))raw.push([method,url.pathname]);
   if(method==="POST"&&/\/rpc\/(buy_from_merchant|c34_t46_manage_.*|set_character_inventory_equipment_v1|transfer_inventory_item_v1|update_character_sheet_action_state_v1)$/.test(url.pathname))mutations.push(url.pathname);
   if(editorDelay && method==="POST" &&
      url.pathname==="/rest/v1/rpc/get_character_editor_narrative_v1" &&
      request.postDataJSON()?.p_character_id===editorDelay.characterId){
    const delay=editorDelay;
    editorDelay=null; // Claim exactly one signed request before awaiting.
    try{
     const response=await route.fetch({maxRedirects:0,maxRetries:0});
     delay.received.resolve({status:response.status()});
     await delay.release.promise;
     await route.fulfill({response});
     delay.finished.resolve({ok:true});
    }catch(error){
     // Report failure through the awaited test, not an unhandled callback.
     delay.received.resolve({error});
     delay.finished.resolve({error});
    }
    return;
   }
   return route.continue();
  }
  if(url.origin===next||url.origin==="ws://127.0.0.1:3179")return route.continue();
  return route.abort();
 });
 const url=id=>next+"/inventory?ownerType=merchant&ownerId="+id;
 const dialog=page.getByRole("dialog",{name:"Character profile",exact:true});
 const preview=dialog.getByTestId("c33-inventory-shared-preview");
 const opener=page.getByRole("button",{name:"Open Profile",exact:true});
 const heading=(name,where=dialog)=>where.getByRole("heading",{name,exact:true}).waitFor({timeout:50000});
 const activate=async (name,checkCanonical=async()=>{})=>{
  await opener.click();
  await heading(name);
  assert.equal(await preview.count(),0);
  await checkCanonical();
  await dialog.getByRole("button",{name:"Open shared Profile preview",exact:true}).click();
  await heading(name,preview);
  assert.equal(await dialog.getByRole("button",{name:"Close",exact:true}).count(),1);
  for(const name of ["Inventory","Class","Feats & Boons","Spellbook","Craft","Account"])assert.equal(await preview.getByRole("button",{name,exact:true}).count(),0,"Held view "+name);
 };
 // Compare the same selected merchant and signed actor across the actual
 // canonical and preview mounts. The fixture already contains this GM-only
 // value; no new fixture, privilege or narrative mutation is required.
 const privateText="SHARED_PRIVATE_DOSSIER";
 async function verifyNarrative(isGM){
  await page.goto(url(seller),{waitUntil:"domcontentloaded"});
  const canonical=dialog.getByLabel("Canonical character profile",{exact:true});
  const assertDisclosure=async (surface)=>{
   if(isGM)await surface.getByText(privateText,{exact:true}).waitFor({state:"visible",timeout:30000});
   else assert.ok(!(await surface.textContent()).includes(privateText),"GM-only dossier leaked to player");
  };
  await activate(sellerName,async()=>{
   if(isGM)await canonical.getByRole("heading",{name:"GM dossier",exact:true}).waitFor();
   await assertDisclosure(canonical);
  });
  await preview.getByText(isGM?"NPC Dossier & Player Reveals":"Known Lore",{exact:true}).waitFor();
  await assertDisclosure(preview);
  await dialog.getByRole("button",{name:"Return to canonical Profile",exact:true}).click();
  await preview.waitFor({state:"detached"});
  await heading(sellerName,canonical);
  await assertDisclosure(canonical);
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"detached"});
 }
 // Exercise the actual non-GM editor projection on the same merchant.
 // These setup writes are trusted disposable fixture operations only.
 async function verifyEditorNarrative(){
  const selected=q(seller),viewer=q(buyer.id),editorText="SHARED_EDITOR_NARRATIVE";
  const absent=()=>sql("SELECT (SELECT background IS NULL FROM public.characters WHERE id="+selected+") AND NOT EXISTS(SELECT 1 FROM public.character_sheets WHERE character_id="+selected+") AND NOT EXISTS(SELECT 1 FROM public.character_permissions WHERE character_id="+selected+" AND user_id="+viewer+")");
  assert.equal(absent(),"t","Refuse to overwrite existing narrative/Sheet/grant fixture");
  const read=()=>buyer.client.rpc("get_character_editor_narrative_v1",{p_character_id:seller});
  const initial=await read();assert.ifError(initial.error);assert.equal(initial.data,null);
  const jwt=(await buyer.client.auth.getSession()).data.session?.access_token;
  assert.ok(jwt);
  let installed=false;
  try{
   sql("BEGIN; UPDATE public.characters SET background="+q(editorText)+" WHERE id="+selected+
    "; INSERT INTO public.character_sheets(character_id,sheet) VALUES("+selected+",'{}'::jsonb)"+
    "; INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert) VALUES("+selected+","+viewer+",true,false,false); COMMIT;");
   installed=true;
   const signed=await read();assert.ifError(signed.error);assert.equal(signed.data?.id,seller);
   assert.equal(signed.data?.background,editorText);
   assert.ok(!JSON.stringify(signed.data).includes(privateText));
   await page.goto(url(seller),{waitUntil:"domcontentloaded"});
   const canonical=dialog.getByLabel("Canonical character profile",{exact:true});
   const narrative=surface=>surface.getByRole("region",{name:"Editor narrative",exact:true});
   await activate(sellerName,async()=>{
    await narrative(canonical).getByText(editorText,{exact:true}).waitFor({timeout:30000});
    assert.ok(!(await canonical.textContent()).includes(privateText));
   });
   await narrative(preview).getByText(editorText,{exact:true}).waitFor({timeout:30000});
   assert.ok(!(await preview.textContent()).includes(privateText));
   // Actual PDF content, not merely a successful renderer or a DOM snapshot.
   const blobCount=()=>page.evaluate(()=>window.__c33InventoryPdfBlobs.length);
   const print=preview.getByRole("button",{name:"Print Sheet",exact:true});
   const openSheet=async()=>{
    await preview.getByRole("button",{name:"Sheet & Rolls",exact:true}).click();
    await print.waitFor({timeout:45000});
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="c33-inventory-shared-preview"] button')].some(b=>b.textContent.trim()==="Print Sheet"&&!b.disabled),null,{timeout:45000});
   };
   const reopen=async()=>{
    await page.goto(url(seller),{waitUntil:"domcontentloaded"});
    await activate(sellerName);
    await narrative(preview).getByText(editorText,{exact:true}).waitFor({timeout:30000});
   };
   const clickPrint=async()=>{
    const pending=page.waitForEvent("popup",{timeout:25000});
    await print.evaluate(button=>button.click());
    return pending;
   };
   const assertRefused=async (popup,count,message)=>{
    await preview.getByText(message,{exact:true}).waitFor({timeout:45000});
    if(!popup.isClosed())await popup.waitForEvent("close",{timeout:45000});
    assert.equal(await blobCount(),count,"Refused print must emit no new PDF");
   };
   await openSheet();
   const n=await blobCount(),popup=await clickPrint();
   try{
    await page.waitForFunction(count=>window.__c33InventoryPdfBlobs.length===count+1,n,{timeout:75000});
    const bytes=Buffer.from(await page.evaluate(async index=>Array.from(new Uint8Array(await window.__c33InventoryPdfBlobs[index].arrayBuffer())),n));
    assert.equal((await PDFDocument.load(bytes)).getPageCount(),3);
    const extracted=execFileSync("pdftotext",["-layout","-","-"],{input:bytes,encoding:"utf8",timeout:30000});
    assert.ok(extracted.includes(editorText),"Actual PDF must contain the authorized editor narrative");
    assert.ok(!extracted.includes(privateText),"Actual editor PDF must exclude the GM dossier");
   }finally{await popup.close().catch(()=>{});}
   await reopen();await openSheet();
   // Only the editor narrative changes; public Profile and Sheet do not.
   const changedText="SHARED_EDITOR_CHANGED";
   const change=value=>sql("UPDATE public.characters SET background="+q(value)+" WHERE id="+selected);
   const changedMessage="Character Sheet print data changed. Refresh before printing.";
   const staleCount=await blobCount();
   change(changedText);
   try{await assertRefused(await clickPrint(),staleCount,changedMessage);}
   finally{change(editorText);}
   await reopen();await openSheet();
   // Hold genuine local template bytes after preauthorization and change
   // only the private narrative before the original second authorization.
   let captured,release,heldOnce=false;
   const signal=new Promise(resolve=>captured=resolve),held=new Promise(resolve=>release=resolve);
   const pattern="**/forms/5E_CharacterSheet_Fillable.pdf";
   const duringCount=await blobCount();
   let duringPopup;
   await page.route(pattern,async route=>{
    if(heldOnce){await route.continue();return;}
    heldOnce=true;
    const response=await route.fetch();
    assert.equal(response.status(),200,"Local original PDF template");
    captured();await held;
    await route.fulfill({response}).catch(()=>{});
   });
   try{
    duringPopup=await clickPrint();
    await Promise.race([signal,new Promise((_,reject)=>setTimeout(()=>reject(Error("Real PDF template not reached")),35000))]);
    change(changedText);release();
    await assertRefused(duringPopup,duringCount,changedMessage);
   }finally{
    release();await page.unroute(pattern);change(editorText);
    if(duringPopup&&!duringPopup.isClosed())await duringPopup.close().catch(()=>{});
   }
   console.log("PASS C33INVENTORY-SHARED-EDITOR-PRINT: real three-page PDF includes editor narrative, excludes GM secret; stale and changed-during-render narrative denied with no PDF bytes released");
   await reopen();
   // Revoke the edit grant with the same signed actor; no re-login or mock.
   sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+selected+" AND user_id="+viewer);
   const denied=await read();assert.ifError(denied.error);assert.equal(denied.data,null);
   assert.equal((await buyer.client.auth.getSession()).data.session?.access_token,jwt);
   await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
   await narrative(preview).waitFor({state:"detached",timeout:30000});
   await heading(sellerName,preview);
   assert.ok(!(await preview.textContent()).includes(editorText));
   assert.ok(!(await preview.textContent()).includes(privateText));
   await dialog.getByRole("button",{name:"Return to canonical Profile",exact:true}).click();
   await preview.waitFor({state:"detached"});
   await heading(sellerName,canonical);
   assert.equal(await narrative(canonical).count(),0);
   assert.ok(!(await canonical.textContent()).includes(editorText));
   await page.keyboard.press("Escape");await dialog.waitFor({state:"detached"});
  }finally{
   if(installed)sql("BEGIN; DELETE FROM public.character_permissions WHERE character_id="+selected+" AND user_id="+viewer+
    "; DELETE FROM public.character_sheets WHERE character_id="+selected+
    "; UPDATE public.characters SET background=NULL WHERE id="+selected+"; COMMIT;");
   assert.equal(absent(),"t","Editor fixture restoration");
  }
  assert.equal(protectedRows(),before);
  assert.deepEqual(functionPrints(),functions);
  console.log("PASS C33INVENTORY-SHARED-EDITOR: signed editor-only narrative visible on both actual modal surfaces, same-JWT edit revoke clears it, GM dossier excluded, fixture restored");
 }
 // Per-viewer progression and published clue are separate signed projections.
 // Reuse the existing disposable T46 reader and original Stage3 clue policy.
 // Receipt setup below is fixture-only, not a new adjudication/writer surface.
 async function verifyDiscoveredIntel(){
  const selected=q(seller),viewer=q(buyer.id),manager=q(gm.id);
  const discovery="private.c34_t46_progression_discoveries";
  const classId=q("00000000-0000-0000-0000-000000000001");
  const clue="SHARED_CURATED_PUBLIC_CLUE";
  const absent=()=>sql("SELECT NOT EXISTS(SELECT 1 FROM public.character_progression WHERE character_id="+selected+") AND NOT EXISTS(SELECT 1 FROM "+discovery+" WHERE character_id="+selected+") AND NOT EXISTS(SELECT 1 FROM public.character_public_secret_revelations WHERE character_id="+selected+")");
  assert.equal(absent(),"t","Refuse to overwrite existing discovery fixture");
  assert.equal(sql("SELECT class_name||':'||source FROM public.class_catalog WHERE id="+classId),"Fighter:XPHB");
  const classBefore=sql("SELECT to_jsonb(c)::text FROM public.class_catalog c WHERE id="+classId);
  const read=async(actor,id=seller)=>{
   const response=await actor.client.rpc("c34_t46_get_progression_discoveries_v1",{p_character_id:id});
   assert.ifError(response.error);return response.data;
  };
  assert.equal(await read(buyer),null);
  assert.equal(await read(gm),null);
  const jwt=(await buyer.client.auth.getSession()).data.session?.access_token;
  assert.ok(jwt);
  let installed=false;
  const grant=(field)=>sql("INSERT INTO "+discovery+"(character_id,viewer_user_id,field_key,revealed,discovery_source,adjudicated_by) VALUES("+selected+","+viewer+","+q(field)+",true,'gm_direct',"+manager+")");
  try{
   sql("BEGIN; INSERT INTO public.character_progression(character_id,class_id,class_level,experience_points,pending_level_up,created_by,updated_at) VALUES("+selected+","+classId+",2,450,false,"+manager+",now()); INSERT INTO "+discovery+"(character_id,viewer_user_id,field_key,revealed,discovery_source,adjudicated_by) VALUES("+selected+","+viewer+",'class',true,'gm_direct',"+manager+"); COMMIT;");
   installed=true;
   const publication=await gm.client.from("character_public_secret_revelations").insert({character_id:seller,public_text:clue,is_revealed:true});
   assert.ifError(publication.error);
   const visible=await buyer.client.rpc("get_npc_profile_visible_v1",{p_character_id:seller});
   assert.ifError(visible.error);assert.equal(visible.data?.lore?.secret,clue);
   assert.ok(!JSON.stringify(visible.data).includes(privateText));
   assert.deepEqual(await read(buyer),{characterId:seller,class:{name:"Fighter",source:"XPHB"}});
   assert.equal(await read(gm),null,"Other viewer has no discovery receipt");
   assert.equal(await read(buyer,other),null,"Other character has no discovery receipt");
   await page.goto(url(seller),{waitUntil:"domcontentloaded"});
   const canonical=dialog.getByLabel("Canonical character profile",{exact:true});
   const intel=surface=>surface.getByRole("region",{name:"Discovered character intel",exact:true});
   const checkClass=async surface=>{
    const card=intel(surface);
    await card.getByText("Fighter",{exact:true}).waitFor({timeout:30000});
    await card.getByTestId("t46-curated-public-clue").getByText(clue,{exact:false}).waitFor();
    assert.equal(await card.getByText("Level",{exact:true}).count(),0);
    assert.equal(await card.getByText("Experience points",{exact:true}).count(),0);
    assert.ok(!(await card.textContent()).includes(privateText));
   };
   await activate(sellerName,()=>checkClass(canonical));
   await checkClass(preview);
   grant("level");grant("xp");
   assert.deepEqual(await read(buyer),{characterId:seller,class:{name:"Fighter",source:"XPHB"},level:2,xp:450});
   const card=intel(preview);
   await card.getByRole("button",{name:"Refresh discoveries",exact:true}).click();
   await card.getByText("450",{exact:true}).waitFor({timeout:30000});
   assert.equal(await card.getByText("2",{exact:true}).count(),1);
   // Same signed actor, no re-login. Revocation does not revoke public lore.
   sql("UPDATE "+discovery+" SET revealed=false WHERE character_id="+selected+" AND viewer_user_id="+viewer);
   assert.equal(await read(buyer),null);
   assert.equal((await buyer.client.auth.getSession()).data.session?.access_token,jwt);
   await card.getByRole("button",{name:"Refresh discoveries",exact:true}).click();
   await card.getByTestId("t46-undiscovered").waitFor({timeout:30000});
   assert.equal(await card.getByText("Fighter",{exact:true}).count(),0);
   assert.equal(await card.getByText("Level",{exact:true}).count(),0);
   assert.equal(await card.getByText("Experience points",{exact:true}).count(),0);
   await card.getByTestId("t46-curated-public-clue").waitFor();
   const revoke=await gm.client.from("character_public_secret_revelations").update({is_revealed:false}).eq("character_id",seller);
   assert.ifError(revoke.error);
   await card.getByRole("button",{name:"Refresh discoveries",exact:true}).click();
   await card.getByTestId("t46-undiscovered").waitFor({timeout:30000});
   assert.equal(await card.getByTestId("t46-curated-public-clue").count(),0);
   await dialog.getByRole("button",{name:"Return to canonical Profile",exact:true}).click();
   await preview.waitFor({state:"detached"});
   await intel(canonical).getByTestId("t46-undiscovered").waitFor({timeout:30000});
   assert.equal(await intel(canonical).getByTestId("t46-curated-public-clue").count(),0);
   assert.ok(!(await canonical.textContent()).includes(privateText));
   await page.keyboard.press("Escape");await dialog.waitFor({state:"detached"});
   await page.goto(url(other),{waitUntil:"domcontentloaded"});
   await activate(otherName);
   await intel(preview).getByTestId("t46-undiscovered").waitFor({timeout:30000});
   assert.equal(await intel(preview).getByTestId("t46-curated-public-clue").count(),0);
   await page.keyboard.press("Escape");await dialog.waitFor({state:"detached"});
  }finally{
   if(installed)sql("BEGIN; DELETE FROM "+discovery+" WHERE character_id="+selected+"; DELETE FROM public.character_public_secret_revelations WHERE character_id="+selected+"; DELETE FROM public.character_progression WHERE character_id="+selected+"; COMMIT;");
   assert.equal(absent(),"t","Discovery fixture restoration");
   assert.equal(sql("SELECT to_jsonb(c)::text FROM public.class_catalog c WHERE id="+classId),classBefore);
  }
  assert.equal(protectedRows(),before);assert.deepEqual(functionPrints(),functions);
  console.log("PASS C33INVENTORY-SHARED-DISCOVERY: actual canonical and preview per-viewer class, level and XP projection; same-JWT revoke, separately published clue and revoke, other viewer/selection denial and fixture restoration");
 }
 // Combined equipment mode: exact canonical reader, no legacy numeric
 // fallback, and actual PDF AC. All fixture writes are local setup/restore.
 async function verifyEquipmentParity(){
  const selected=q(seller),viewer=q(buyer.id),armor=randomUUID(),catalog=randomUUID(),legacy=randomUUID();
  const armorId=q(armor),catalogId=q(catalog),legacyId=q(legacy);
  const rpc="c33_sheet_equipment_effects_research_v1";
  const read=()=>buyer.client.rpc(rpc,{p_character_id:seller});
  const noFixture=()=>sql("SELECT (SELECT background IS NULL FROM public.characters WHERE id="+selected+") AND NOT EXISTS(SELECT 1 FROM public.character_sheets WHERE character_id="+selected+") AND NOT EXISTS(SELECT 1 FROM public.character_permissions WHERE character_id="+selected+" AND user_id="+viewer+") AND NOT EXISTS(SELECT 1 FROM public.inventory_items WHERE id IN ("+armorId+","+legacyId+")) AND NOT EXISTS(SELECT 1 FROM public.items_catalog WHERE item_key="+catalogId+") AND NOT EXISTS(SELECT 1 FROM public.character_progression WHERE character_id="+selected+")");
  assert.equal(noFixture(),"t","Refuse to overwrite an existing equipment or progression fixture");
  // The retained original sheet-sync trigger creates a progression row
  // for a Fighter sheet. Deleting the sheet does not delete that row.
  const progressionState=()=>sql("BEGIN READ ONLY; SELECT jsonb_build_array((SELECT md5(coalesce(string_agg(to_jsonb(p)::text,E'\\n' ORDER BY to_jsonb(p)::text),'')) FROM public.character_progression p),(SELECT md5(coalesce(string_agg(to_jsonb(e)::text,E'\\n' ORDER BY to_jsonb(e)::text),'')) FROM public.character_level_events e)); COMMIT;");
  const progressionBefore=progressionState();
  const progressionRow=()=>sql("SELECT to_jsonb(p)::text FROM public.character_progression p WHERE character_id="+selected);
  assert.equal(sql("SELECT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.character_sheets'::regclass AND tgname='sync_character_progression_from_sheet_v1' AND tgfoid=to_regprocedure('private.sync_character_progression_from_sheet_v1()') AND tgenabled IN ('O','A') AND NOT tgisinternal AND tgtype=21)"),"t","Original sheet-sync trigger must remain active");
  assert.equal(sql("SELECT md5(pg_get_functiondef('private.sync_character_progression_from_sheet_v1()'::regprocedure))"),"bb1a3a2d1600ce33cd4fcadac5e0f3a9");
  let generatedProgression=null;
  assert.equal((await read()).error?.code,"42501");
  const payload=bonus=>q(JSON.stringify({name:"Shared Equipped Mail",item_type:"Armor",ac:18,bonusAc:bonus}));
  const inventoryRow=(id,type,owner)=>"INSERT INTO public.inventory_items(id,owner_type,owner_id,user_id,item_id,item_name,item_type,quantity,is_equipped,equip_slot,card_payload) VALUES("+id+","+q(type)+","+owner+","+viewer+","+catalogId+",'Shared Equipped Mail','Armor',1,true,'body',"+payload(2)+")";
  const canonical=dialog.getByLabel("Canonical character profile",{exact:true});
  const print=preview.getByRole("button",{name:"Print Sheet",exact:true});
  const unavailable="Character equipment effects are unavailable for this Sheet.";
  const changed="Character equipment changed or is unavailable. Refresh before printing.";
  const openSheet=surface=>surface.getByRole("button",{name:"Sheet & Rolls",exact:true}).click();
  const confirmAc=async(surface,ac)=>{
   await surface.locator(".csheet-mini").filter({has:page.locator(".csheet-mini-lbl",{hasText:/^AC$/})}).locator(".csheet-mini-val").filter({hasText:new RegExp("^"+ac+"$")}).waitFor({timeout:45000});
  };
  const reopen=async (canonicalCheck=async()=>{})=>{
   await page.goto(url(seller),{waitUntil:"domcontentloaded"});
   await activate(sellerName,canonicalCheck);
  };
  const count=()=>page.evaluate(()=>window.__c33InventoryPdfBlobs.length);
  const clickPrint=async()=>{
   const pending=page.waitForEvent("popup",{timeout:25000});
   await print.evaluate(button=>button.click());
   return pending;
  };
  let installed=false;
  try{
   sql("BEGIN; UPDATE public.characters SET background='Shared equipment editor' WHERE id="+selected+"; INSERT INTO public.character_sheets(character_id,sheet) VALUES("+selected+",'{\"classKey\":\"fighter\",\"ac\":12}'::jsonb); INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert) VALUES("+selected+","+viewer+",true,false,false); INSERT INTO public.items_catalog(item_key,item_name,item_type,payload) VALUES("+catalogId+",'Shared Equipped Mail','Armor','{\"type\":\"ha\",\"ac\":16,\"bonusAc\":1}'::jsonb); "+inventoryRow(armorId,"character",selected)+"; COMMIT;");
   installed=true;
   const generated=progressionRow();
   assert.ok(generated,"Original sheet-sync trigger did not create progression");
   const row=JSON.parse(generated);
   assert.equal(row.character_id,seller);
   assert.equal(row.class_id,"00000000-0000-0000-0000-000000000001");
   assert.equal(row.class_level,1);
   assert.equal(row.experience_points,0);
   assert.equal(row.pending_level_up,false);
   assert.equal(row.created_by,null);
   generatedProgression=generated;
   console.log("PASS C33INVENTORY-SHARED-EQUIPMENT-PROGRESSION: original sheet-sync trigger generated the expected new synthetic Fighter progression");
   const initial=await read();assert.ifError(initial.error);
   assert.equal(initial.data.ac.total,20);assert.equal(initial.data.ac.armorBase,18);assert.equal(initial.data.ac.otherBonus,2);
   assert.deepEqual(initial.data.equippedItemIds,[armor]);
   const editorText="Shared equipment editor";
   const narrative=await buyer.client.rpc("get_character_editor_narrative_v1",{p_character_id:seller});
   assert.ifError(narrative.error);assert.equal(narrative.data?.id,seller);
   assert.equal(narrative.data?.background,editorText);
   assert.ok(!JSON.stringify(narrative.data).includes(privateText));
   // Positive control for the readiness race: delay the actual signed
   // editor RPC after the canonical mount, leaving numeric effects free
   // to finish. Never replace the response or relax a server guard.
   const delay={characterId:seller,received:Promise.withResolvers(),release:Promise.withResolvers(),finished:Promise.withResolvers()};
   let armed=false;
   try{
    await reopen(async()=>{
     await canonical.getByRole("region",{name:"Editor narrative",exact:true}).getByText(editorText,{exact:true}).waitFor();
     await openSheet(canonical);await confirmAc(canonical,20);
     assert.equal(editorDelay,null,"No other held editor response");
     editorDelay=delay;armed=true;
    });
    await openSheet(preview);await confirmAc(preview,20);
    const received=await bounded(delay.received.promise,"Signed editor read not reached");
    assert.ifError(received.error);assert.equal(received.status,200);
    assert.equal(await print.isDisabled(),true,"Numeric equipment alone must not enable print");
    assert.match(await print.getAttribute("title"),/authorized print data/);
    assert.equal(await count(),0,"Pending editor authorization must allocate no PDF");
   }finally{
    delay.release.resolve();
    if(editorDelay===delay)editorDelay=null;
    else if(armed){
     // Wait for the original response to be fulfilled before continuing.
     const received=await bounded(delay.received.promise,"Held editor response was not received");
     assert.ifError(received.error);
     const finished=await bounded(delay.finished.promise,"Held editor response was not delivered");
     assert.ifError(finished.error);assert.equal(finished.ok,true);
    }
   }
   console.log("PASS C33INVENTORY-SHARED-PRINT-READINESS: genuine pending editor response keeps print disabled after AC is ready; original response delivery completed");
   await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="c33-inventory-shared-preview"] button')].some(b=>b.textContent.trim()==="Print Sheet"&&!b.disabled),null,{timeout:45000});
   const n=await count(),popup=await clickPrint();
   try{
    // Fail promptly on a real refusal; don't mask it as a 75s blob timeout.
    await page.waitForFunction(index=>window.__c33InventoryPdfBlobs.length===index+1 ||
      [...document.querySelectorAll('[data-testid="c33-inventory-shared-preview"]')].some(el=>
        /Character Sheet print authorization expired\.|Character Sheet print data changed\.|Character equipment changed or is unavailable\./.test(el.innerText)),n,{timeout:75000});
    assert.equal(await count(),n+1,"Authorized equipment print refused: "+(await preview.innerText()).split("\n").filter(line=>/print authorization expired|print data changed|equipment changed or is unavailable/.test(line)).join("; "));
    const bytes=Buffer.from(await page.evaluate(async index=>Array.from(new Uint8Array(await window.__c33InventoryPdfBlobs[index].arrayBuffer())),n));
    assert.equal((await PDFDocument.load(bytes)).getPageCount(),3);
    const text=execFileSync("pdftotext",["-r","72","-f","1","-l","1","-x","235","-y","141","-W","26","-H","25","-","-"],{input:bytes,encoding:"utf8"});
    assert.equal(text.trim(),"20","Official PDF AC equals both mounted Sheets");
    const full=execFileSync("pdftotext",["-layout","-","-"],{input:bytes,encoding:"utf8"});
    assert.ok(full.includes(editorText),"Combined equipment PDF preserves authorized editor text");
    assert.ok(!full.includes(privateText),"Combined equipment PDF excludes private GM dossier");
   }finally{await popup.close().catch(()=>{});}
   await reopen();await openSheet(preview);await confirmAc(preview,20);
   await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="c33-inventory-shared-preview"] button')].some(b=>b.textContent.trim()==="Print Sheet"&&!b.disabled),null,{timeout:45000});
   const stale=await count();
   sql("UPDATE public.inventory_items SET card_payload="+payload(3)+" WHERE id="+armorId);
   const fresh=await read();assert.ifError(fresh.error);assert.equal(fresh.data.ac.total,21);assert.deepEqual(fresh.data.equippedItemIds,[armor]);
   const refused=await clickPrint();
   await preview.getByText(changed,{exact:true}).waitFor({timeout:45000});
   if(!refused.isClosed())await refused.waitForEvent("close",{timeout:45000});
   assert.equal(await count(),stale);
   await reopen(async()=>{await openSheet(canonical);await confirmAc(canonical,21);});
   await openSheet(preview);await confirmAc(preview,21);
   sql(inventoryRow(legacyId,"player",viewer));
   assert.equal((await read()).error?.code,"55000");
   await reopen(async()=>{await openSheet(canonical);await canonical.getByText(unavailable,{exact:true}).waitFor();assert.equal(await canonical.getByRole("button",{name:"Print Sheet",exact:true}).count(),0);});
   await openSheet(preview);await preview.getByText(unavailable,{exact:true}).waitFor();
   assert.equal(await print.count(),0);
   await page.keyboard.press("Escape");await dialog.waitFor({state:"detached"});
  }finally{
   if(installed)sql("BEGIN; DELETE FROM public.inventory_items WHERE id IN ("+armorId+","+legacyId+"); DELETE FROM public.items_catalog WHERE item_key="+catalogId+"; DELETE FROM public.character_permissions WHERE character_id="+selected+" AND user_id="+viewer+"; DELETE FROM public.character_sheets WHERE character_id="+selected+"; "+
    // Delete only the verified, newly generated row if it is unchanged.
    (generatedProgression===null?"":"DELETE FROM public.character_progression p WHERE character_id="+selected+" AND to_jsonb(p)="+q(generatedProgression)+"::jsonb; ")+
    "UPDATE public.characters SET background=NULL WHERE id="+selected+"; COMMIT;");
   assert.equal(noFixture(),"t","Equipment fixture restoration including trigger-generated progression");
   assert.equal(progressionState(),progressionBefore,"Equipment fixture must restore all progression and level-event rows");
  }
  assert.equal((await read()).error?.code,"42501");
  assert.equal(protectedRows(),before);assert.deepEqual(functionPrints(),functions);
  console.log("PASS C33INVENTORY-SHARED-EQUIPMENT: genuine signed instance-over-catalog AC matches both mounted Sheets and actual PDF, same-item effect change denies stale print, ambiguous account gear fails closed, fixture restored");
 }
 async function signIn(tab,actor){
  await tab.goto(next+"/__c33_shared_commerce_probe",{waitUntil:"domcontentloaded"});
  await tab.waitForFunction(()=>!!window.__sharedCommerce);
  assert.equal(await tab.evaluate(async({email,password})=>window.__sharedCommerce.login(email,password),{email:actor.email,password:actor.password}),actor.id);
 }
 try{
  await signIn(page,buyer);
  // Real signed server positive and negative controls for the identical
  // selected row; do not accept absence of a nonexistent private value.
  const visible=await buyer.client.rpc("get_npc_profile_visible_v1",{p_character_id:seller});
  assert.ifError(visible.error);
  assert.equal(visible.data?.id,seller);
  assert.ok(!JSON.stringify(visible.data).includes(privateText));
  const denied=await buyer.client.rpc("get_npc_dossier_admin_v1",{p_character_id:seller});
  assert.equal(denied.error?.code,"42501","Signed player must be denied GM dossier RPC");
  const dossier=await gm.client.rpc("get_npc_dossier_admin_v1",{p_character_id:seller});
  assert.ifError(dossier.error);
  assert.equal(dossier.data?.id,seller);
  assert.equal(dossier.data?.secret,privateText);
  await verifyNarrative(false);
  await verifyEditorNarrative();
  await verifyDiscoveredIntel();
  await verifyEquipmentParity();
  await page.goto(url(other),{waitUntil:"domcontentloaded"});
  await activate(otherName);
  console.log("PASS C33INVENTORY-SHARED-MOUNT: actual Inventory opener selects canonical by default, explicitly enters scoped shared host, held views absent");
  await preview.getByRole("button",{name:"Let me browse your wares.",exact:true}).click();
  await preview.getByRole("option",{name:new RegExp(otherItemName,"i"),selected:true}).waitFor({timeout:50000});
  await preview.getByRole("button",{name:"Buy for 3 gp",exact:true}).dblclick();
  await preview.getByText(/Purchase completed/).waitFor();
  assert.equal(qty(otherItem),initialQty-1);
  assert.equal(wallet(buyer),initialWallet-3);
  const delivery=await buyer.client.from("inventory_items").select("owner_type,owner_id,user_id,card_payload").eq("user_id",buyer.id).filter("card_payload->>stock_id","eq",otherItem);
  assert.ifError(delivery.error);
  assert.deepEqual(delivery.data.map(r=>[r.owner_type,r.owner_id,r.user_id,r.card_payload.purchase_price_gp]),[["player",buyer.id,buyer.id,3]]);
  await preview.getByRole("button",{name:"Return to Profile",exact:true}).click();
  await heading(otherName,preview);
  await dialog.getByRole("button",{name:"Return to canonical Profile",exact:true}).click();
  await heading(otherName);await preview.waitFor({state:"detached"});
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"detached"});
  await page.waitForFunction(()=>document.activeElement?.textContent?.trim()==="Open Profile");
  console.log("PASS C33INVENTORY-SHARED-BUY: actual Inventory modal purchase, wallet/stock/delivery readback, return to canonical and exact opener focus restored");
  await activate(otherName);
  const authTab=await context.newPage();
  try{
   await signIn(authTab,gm);
   await dialog.waitFor({state:"detached",timeout:30000});
   await authTab.close();
   await verifyNarrative(true);
   console.log("PASS C33INVENTORY-SHARED-NARRATIVE: signed player dossier denial and GM positive; actual canonical and preview mounts preserve selected private disclosure boundaries");
   await page.goto(url(closed),{waitUntil:"domcontentloaded"});
   await activate(closedName);
   assert.equal(await preview.getByRole("button",{name:"Shop",exact:true}).count(),0);
   assert.equal(await preview.getByRole("button",{name:"Let me browse your wares.",exact:true}).count(),0);
   assert.equal(await preview.getByRole("heading",{name:otherName,exact:true}).count(),0);
   assert.ok(!(await preview.textContent()).includes(privateText),"Previous merchant dossier must not leak into closed merchant");
   const reveal=preview.getByRole("button",{name:/^(Visible|Reveal)$/});
   for(let i=0;i<await reveal.count();i++)assert.equal(await reveal.nth(i).isDisabled(),true);
   console.log("PASS C33INVENTORY-SHARED-ACTOR: cross-tab account replacement closes old modal; closed merchant has no storefront, legacy reveal held");
   const logout=await context.newPage();
   try{
    await logout.goto(next+"/__c33_shared_commerce_probe");
    await logout.waitForFunction(()=>!!window.__sharedCommerce);
    assert.equal(await logout.evaluate(()=>window.__sharedCommerce.logout()),true);
    await dialog.waitFor({state:"detached",timeout:30000});
   }finally{await logout.close();}
  }finally{if(!authTab.isClosed())await authTab.close();}
  assert.deepEqual(mutations,["/rest/v1/rpc/buy_from_merchant"]);
  assert.deepEqual(raw,[]);assert.deepEqual(errors,[]);
  assert.equal(protectedRows(),before);assert.deepEqual(functionPrints(),functions);
  console.log("PASS C33INVENTORY-SHARED-PRESERVATION: exactly one purchase, no legacy writes, protected data/functions unchanged, signed logout evicts modal");
  await verifyInventoryClassReadComposition({origin,buyer,gm,seller,other,sql,q,protectedRows,functionPrints,missingColumns,
   verifyMount: controls=>verifyInventoryClassDisplayBrowser({browser,next,origin,buyer,gm,seller,sellerName,other,otherName,...controls})});
 }catch(error){
  console.error("Inventory shared preview: "+(await dialog.innerText().catch(()=>"")).slice(-2000)+"; page errors "+JSON.stringify(errors));throw error;
 }finally{await context.close();}
}
