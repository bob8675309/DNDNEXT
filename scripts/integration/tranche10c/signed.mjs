import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { db, lit } from "../tranche10a/fixture_setup.mjs";
import { prepareFixture } from "./fixture.mjs";
export { injectGlobalProfile } from "./sources.mjs";

const managerSecret = "TR10B GM Secret Witness";
const privateStory = "TR10B Creator Edited Story";
const deniedSheet = "No character sheet has been created for this character yet.";

export async function runGlobalAcceptance(context) {
 const { page, origin, signed, select, users, character, name, other, workdir } = context;
 const { merchant, merchantName, clue, item } = await prepareFixture(context);
 const inventoryUrl = (id, kind = "npc") => origin + "/inventory?ownerType=" + kind + "&ownerId=" + id;
 const route = page.locator('[data-tranche10c-inventory="original"]');
 const open = route.getByRole("button", {name:"Open Profile", exact:true});
 const dialog = page.locator(".app-npc-profile-shell");
 const tabs = dialog.getByRole("tablist", {name:"Character interaction views"});
 const sheet = tabs.getByRole("button", {name:"Sheet & Rolls", exact:true});
 const print = dialog.getByRole("button", {name:"Print Sheet", exact:true});
 const story = dialog.getByLabel("Personal history or private motivations");
 const close = dialog.getByRole("button", {name:"Close", exact:true});
 const visible = (where, text) => where.getByText(text, {exact:true});
 const setRole = (who, role) => db(`UPDATE public.user_profiles SET role=${lit(role)} WHERE id=${lit(users[who].id)};`);
 const setEdit = (who, value) => db(`UPDATE public.character_permissions SET can_edit=${Boolean(value)}
    WHERE character_id=${lit(character)} AND user_id=${lit(users[who].id)};`);
 const signedPermission = async who => {
  const result = await users[who].api.rpc("can_manage_character_progression_v1", {p_character_id:character});
  assert.ifError(result.error);
  return result.data;
 };
 const goto = async (who, id = character, kind = "npc") => {
  await signed(who);
  await page.goto(inventoryUrl(id, kind), {waitUntil:"domcontentloaded"});
  await route.waitFor();
 };
 const expectProfile = async title => {
  await dialog.getByRole("heading", {name:title, exact:true}).waitFor();
  assert.match(await tabs.getByRole("button", {name:"Profile", exact:true}).getAttribute("class"), /btn-primary/);
 };
 const openCharacter = async title => {
  await open.click();
  await expectProfile(title);
 };
 const emit = id => page.evaluate(characterId => {
  window.dispatchEvent(new CustomEvent("dndnext:open-npc-profile", {detail:{characterId}}));
 }, id);

 await goto("gm");
 // Wait for the original manager role and owner inventory to finish loading.
 // A pre-role ownerMeta result may be replaced when isAdmin changes.
 const manageLink = route.getByRole("link", {name:"Manage in NPC page", exact:true});
 await manageLink.waitFor({state:"visible"});
 assert.equal(await manageLink.getAttribute("href"), "/npcs?focus=" + encodeURIComponent("npc:" + character));
 await visible(route, item).first().waitFor({state:"visible"});
 const profileOpener = await open.elementHandle();
 await profileOpener.click();
 await expectProfile(name);
 await visible(dialog, managerSecret).waitFor();
 await story.waitFor();
 assert.equal(await story.inputValue(), privateStory);
 assert.equal(await page.evaluate(() => document.activeElement?.classList.contains("app-npc-profile-shell")), true);
 await page.keyboard.press("Shift+Tab");
 assert.equal(await dialog.evaluate(node => node.contains(document.activeElement)), true);
 await page.keyboard.press("Escape");
 await dialog.waitFor({state:"detached"});
 // The original overlay restores focus in a passive effect cleanup, which
 // can run after React removes the dialog from the DOM.
 try {
  await page.waitForFunction(button => button === document.activeElement, profileOpener);
 } catch (error) {
  console.error("TR10C focus diagnostic:", await profileOpener.evaluate(button => ({
   originalConnected:button.isConnected,
   originalFocused:button === document.activeElement,
   currentTag:document.activeElement?.tagName || null,
  })));
  throw error;
 }
 assert.equal(await open.evaluate(node => node === document.activeElement), true);
 await profileOpener.dispose();
 await openCharacter(name);
 await close.click();
 await dialog.waitFor({state:"detached"});
 console.log("PASS TR10C-GLOBAL: original global dialog opened from the original inventory action, starts on canonical Profile, traps/restores focus and supports Escape and Close.");

 for (const [who, canSheet, hasStory, manager] of [
  ["admin",true,true,true], ["dm",true,true,true], ["creator",true,true,false],
  ["editor",true,false,false], ["inventory",false,false,false], ["target",false,false,false],
 ]) {
  await goto(who);
  await openCharacter(name);
  await visible(dialog, manager ? managerSecret : "TR10B Published Clue").waitFor();
  if (hasStory) {
   await story.waitFor();
   assert.equal(await story.inputValue(), privateStory);
  } else assert.equal(await story.count(), 0);
  if (!manager) assert.equal(await visible(dialog, managerSecret).count(), 0);
  await sheet.click();
  if (canSheet) await print.waitFor();
  else {
   await visible(dialog, deniedSheet).waitFor();
   assert.equal(await print.count(), 0);
  }
  if (who === "inventory") await visible(route, item).first().waitFor();
  if (who === "target") await visible(route, "You do not have permission to view this inventory.").waitFor();
 }
 for (const who of ["outsider", "unknown", "upper"]) {
  await goto(who);
  await visible(route, "You do not have permission to view this inventory.").waitFor();
  assert.equal(await open.count(), 0);
  await emit(character);
  await dialog.getByRole("alert").filter({hasText:"unavailable to your account"}).waitFor();
  assert.equal(await story.count(), 0);
  assert.equal(await print.count(), 0);
 }
 await goto("admin");
 await open.waitFor();
 await emit(randomUUID());
 await dialog.getByRole("alert").filter({hasText:"unavailable to your account"}).waitFor();
 assert.equal(await story.count(), 0);
 console.log("PASS TR10C-INVENTORY: real inventory owner page and global Profile implement separate inventory, conversion, Sheet, Story and dossier authority; inaccessible and missing targets fail closed.");

 await page.addInitScript(() => {
  const original = URL.createObjectURL.bind(URL);
  window.__tr10cPdfCount = 0;
  URL.createObjectURL = blob => {
   if (blob.type === "application/pdf") {
    window.__tr10cPdfCount++;
    blob.arrayBuffer().then(bytes => { window.__tr10cBytes = Array.from(new Uint8Array(bytes)); });
   }
   return original(blob);
  };
 });
 for (const [who, hasSecret] of [["gm",true],["editor",false]]) {
  await goto(who);
  await openCharacter(name);
  await visible(dialog, hasSecret ? managerSecret : "TR10B Published Clue").waitFor();
  await sheet.click();
  await print.waitFor();
  const next = page.waitForEvent("popup");
  await print.click();
  const popup = await next;
  await page.waitForFunction(() => window.__tr10cBytes?.length > 1000);
  const bytes = Uint8Array.from(await page.evaluate(() => window.__tr10cBytes));
  assert.equal((await PDFDocument.load(bytes)).getPageCount(), 3);
  const pdfPath = join(workdir, "tr10c-" + who + ".pdf");
  writeFileSync(pdfPath, bytes, {flag:"wx"});
  const content = execFileSync("pdftotext", ["-layout", pdfPath, "-"], {encoding:"utf8", timeout:15000});
  assert.ok(content.includes(name));
  assert.equal(content.includes(managerSecret), hasSecret);
  assert.equal(content.includes(privateStory), false);
  await popup.close();

  // Reopen the same signed Sheet, revoke authority while Print is still
  // visible, then click the real button before any intentional focus refresh.
  await goto(who);
  await openCharacter(name);
  await sheet.click();
  await print.waitFor();
  const token = await page.evaluate(async () => (await window.__sb.auth.getSession()).data.session.access_token);
  if (who === "gm") {
   db(`INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert)
     VALUES(${lit(character)},${lit(users.gm.id)},true,false,false);`);
   setRole("gm", "player");
   assert.equal(await signedPermission(who), true, "Demoted GM retains separate editor access");
  } else {
   setEdit("editor", false);
   assert.equal(await signedPermission(who), false);
  }
  assert.ok(await print.isVisible());
  const attempted = page.waitForResponse(response => response.url().endsWith("/rpc/can_manage_character_progression_v1")
   && response.request().postDataJSON()?.p_character_id === character);
  const opened = page.waitForEvent("popup");
  await print.click();
  const denied = await attempted;
  assert.ok(denied.ok());
  assert.equal(await denied.json(), who === "gm");
  const deniedPopup = await opened;
  if (!deniedPopup.isClosed()) await deniedPopup.waitForEvent("close", {timeout:10000});
  assert.equal(await page.evaluate(() => window.__tr10cPdfCount), 0);
  assert.equal(await page.evaluate(async prior => (await window.__sb.auth.getSession()).data.session.access_token === prior, token), true);
  if (who === "gm") {
   setRole("gm", "gm");
   db(`DELETE FROM public.character_permissions WHERE character_id=${lit(character)} AND user_id=${lit(users.gm.id)};`);
  } else setEdit("editor", true);
 }
 console.log("PASS TR10C-PRINT: real GM/coeditor PDFs passed; editor revoke and GM→editor demotion with the same JWT and still-visible Print button produce no new PDF bytes.");

 const beforeCommerce = db(`SELECT concat((SELECT count(*) FROM public.character_stock),':',
   (SELECT md5(string_agg(to_jsonb(i)::text,',' ORDER BY id)) FROM public.inventory_items i));`);
 await goto("editor", merchant, "merchant");
 await visible(route, "You do not have permission to view this inventory.").waitFor();
 await openCharacter(merchantName);
 const browse = dialog.getByRole("button", {name:"Let me browse your wares.", exact:true});
 const back = dialog.getByRole("button", {name:"Return to Profile", exact:true});
 await browse.waitFor();
 assert.equal(await back.count(), 0);
 assert.equal(await visible(dialog, managerSecret).count(), 0);
 await browse.click();
 await back.waitFor();
 await back.click();
 await browse.waitFor();
 assert.equal(await back.count(), 0);
 assert.equal(db(`SELECT concat((SELECT count(*) FROM public.character_stock),':',
   (SELECT md5(string_agg(to_jsonb(i)::text,',' ORDER BY id)) FROM public.inventory_items i));`), beforeCommerce);
 console.log("PASS TR10C-MERCHANT: original inventory entry opens Profile before the explicit Talk-to-Shop action and P4A return; inventory and stock remained unchanged.");

 await goto("inventory", other);
 await openCharacter("10A Other NPC");
 const intel = dialog.getByTestId("t46-intel");
 await visible(intel, "Fighter").waitFor();
 await intel.getByTestId("t46-curated-public-clue").filter({hasText:clue}).waitFor();
 assert.equal(await visible(intel, "Level").count(), 0);
 assert.equal(await visible(intel, "Experience points").count(), 0);
 await signed("outsider");
 await dialog.waitFor({state:"detached"});
 await openCharacter("10A Other NPC");
 await intel.getByTestId("t46-curated-public-clue").filter({hasText:clue}).waitFor();
 await intel.getByTestId("t46-undiscovered").waitFor();
 assert.equal(await visible(intel, "Fighter").count(), 0);
 await emit(merchant);
 await expectProfile(merchantName);
 assert.equal(await intel.getByText(clue, {exact:false}).count(), 0);
 await page.evaluate(() => window.__sb.auth.signOut());
 await dialog.waitFor({state:"detached"});

 await signed("gm");
 await page.goto(inventoryUrl(character), {waitUntil:"domcontentloaded"});
 await openCharacter(name);
 await visible(dialog, managerSecret).waitFor();
 setRole("gm", "player");
 await page.evaluate(() => window.dispatchEvent(new Event("focus")));
 await dialog.waitFor({state:"detached"});
 setRole("gm", "gm");
 await page.reload({waitUntil:"domcontentloaded"});
 await openCharacter(name);
 await visible(dialog, managerSecret).waitFor();
 const duplicate = dialog.locator("button").filter({hasText:/^Open NPC page$/});
 await duplicate.waitFor({state:"attached"});
 assert.equal(await duplicate.isVisible(), false, "The existing centered shell hides redundant management navigation");
 const destination = await route.getByRole("link", {name:"Manage in NPC page", exact:true}).getAttribute("href");
 assert.equal(destination, "/npcs?focus=" + encodeURIComponent("npc:" + character));
 const navigation = page.waitForURL(url => url.pathname === "/npcs" && url.searchParams.get("focus") === "npc:" + character);
 // Use the actual client router with the original inventory link target.
 // The modal intentionally keeps focus inside, so do not click behind it.
 await page.evaluate(href => window.next.router.push(href), destination);
 await navigation;
 await dialog.waitFor({state:"detached"});
 await select(character);
 await page.locator("[data-tranche10c-global-mounted]").waitFor({state:"attached"});
 await emit(merchant);
 await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
 assert.equal(await dialog.count(), 0, "Global Profile took over management");
 console.log("PASS TR10C-LIFECYCLE: actor-bound curated discovery, selected character change, account switch, logout, focus revocation, and actual navigation away keep the NPC manager independent.");
}
