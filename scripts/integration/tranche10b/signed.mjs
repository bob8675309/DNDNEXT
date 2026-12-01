import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { db, lit } from "../tranche10a/fixture_setup.mjs";
export { injectProfile } from "./sources.mjs";

const tokens = {
 story: "TR10_CREATOR_PRIVATE_STORY",
 editedStory: "TR10B Creator Edited Story",
 gmSecret: "TR10B GM Secret Witness",
 clue: "TR10B Published Clue",
 narrative: "TR10B Editor Narrative",
 editedNarrative: "TR10B Updated Narrative",
 traits: "TR10B Updated Canonical Traits",
};
const rpc = async (api, name, args) => {
 const reply = await api.rpc(name, args);
 assert.ifError(reply.error);
 return reply.data;
};
const rows = async query => {
 const reply = await query;
 assert.ifError(reply.error);
 return reply.data;
};

export async function runProfileAcceptance({
 page, origin, signed, select, rosterOther, users, character, name, other, args, event, events, anonymous, workdir,
}) {
 const target = { p_character_id: character };
 const url = origin + "/npcs?focus=npc:" + character;
 const unrelated = () => db(`SELECT jsonb_build_object(
   'character', to_jsonb(c), 'sheet', to_jsonb(s),
   'grants', (SELECT jsonb_agg(to_jsonb(p) ORDER BY p.user_id)
     FROM public.character_permissions p WHERE p.character_id=c.id))
   FROM public.characters c JOIN public.character_sheets s ON s.character_id=c.id WHERE c.id=${lit(other)};`);
 const initialOther = unrelated();
 const provenance = () => db(`SELECT creator_user_id FROM private.character_creator_attribution WHERE character_id=${lit(character)};`);
 const grants = () => db(`SELECT jsonb_agg(to_jsonb(p) ORDER BY p.user_id)
   FROM public.character_permissions p WHERE character_id=${lit(character)};`);
 const storyInDb = () => db(`SELECT secret_text FROM public.character_backstory_secrets WHERE character_id=${lit(character)};`);
 const gmSecretInDb = () => db(`SELECT secret FROM public.characters WHERE id=${lit(character)};`);
 const verifyOther = () => assert.equal(unrelated(), initialOther, "Unrelated character, Sheet and grants");
 const setEdit = (who, enabled) => db(`UPDATE public.character_permissions SET can_edit=${enabled ? "true" : "false"}
   WHERE user_id=${lit(users[who].id)} AND character_id=${lit(character)};`);

 // Restore the 10A probe's demoted scratch DM and use the existing target
 // fixture account as a dedicated convert-only delegate for the new phase.
 db(`UPDATE public.user_profiles SET role='dm' WHERE id=${lit(users.dm.id)};
     UPDATE public.character_permissions SET can_edit=false,can_inventory=false,can_convert=true
     WHERE user_id=${lit(users.target.id)} AND character_id=${lit(character)};`);
 const originalGrants = grants();
 assert.equal(provenance(), users.creator.id);
 await rpc(users.admin.api, "set_character_secret_v1", { ...target, p_secret: tokens.gmSecret });
 await rpc(users.admin.api, "c34_npc_narrative_save_research_v1", { ...target, p_patch: { background: tokens.narrative } });
 await rows(users.admin.api.from("character_public_secret_revelations").upsert({
  character_id: character, public_text: tokens.clue, is_revealed: true,
 }));

 const authority = {
  admin: [true, true, true, true], gm: [true, true, true, true], dm: [true, true, true, true],
  creator: [true, true, true, false], editor: [true, true, false, false],
  inventory: [true, false, false, false], target: [true, false, false, false],
  outsider: [false, false, false, false], unknown: [false, false, false, false], upper: [false, false, false, false],
 };
 for (const [who, [canProfile, canSheet, canStory, canDossier]] of Object.entries(authority)) {
  const api = users[who].api;
  const profile = await rpc(api, "get_npc_profile_visible_v1", target);
  assert.equal(profile?.id ?? null, canProfile ? character : null, who + " safe Profile");
  if (canProfile) {
   assert.equal(profile.lore.secret, tokens.clue);
   for (const needle of [tokens.gmSecret, tokens.story, tokens.narrative, "TR10_CANONICAL_SHEET"]) {
    assert.ok(!JSON.stringify(profile).includes(needle), who + " Profile included private data");
   }
  }
  const sheet = await rows(api.from("character_sheets").select("sheet").eq("character_id", character).maybeSingle());
  assert.equal(sheet?.sheet?.marker ?? null, canSheet ? "TR10_CANONICAL_SHEET" : null, who + " canonical Sheet");
  const editor = await api.rpc("get_character_editor_narrative_v1", target);
  if (canSheet) {
   assert.ifError(editor.error);
   assert.equal(editor.data.background, tokens.narrative);
   assert.equal(Object.hasOwn(editor.data, "secret"), false);
  } else {
   assert.ifError(editor.error);
   assert.equal(editor.data, null);
  }
  assert.equal(await rpc(api, "can_edit_creator_backstory_v1", target), canStory);
  const story = await rows(api.from("character_backstory_secrets").select("secret_text").eq("character_id", character).maybeSingle());
  assert.equal(story?.secret_text ?? null, canStory ? tokens.story : null);
  const dossier = await api.rpc("get_npc_dossier_admin_v1", target);
  if (canDossier) {
   assert.ifError(dossier.error);
   assert.equal(dossier.data.id, character);
   assert.equal(dossier.data.secret, tokens.gmSecret);
   assert.ok(!JSON.stringify(dossier.data).includes(tokens.story), "GM dossier included private creator Story");
  } else {
   assert.equal(dossier.error?.code, "42501");
  }
  if (!canStory) {
   const write = await api.from("character_backstory_secrets").upsert({
    character_id: character, secret_text: "Denied substitution",
   }, { onConflict: "character_id" });
   assert.equal(write.error?.code, "42501", who + " private Story write");
  }
 }
 for (const name of ["get_npc_profile_visible_v1", "get_npc_dossier_admin_v1",
  "get_character_editor_narrative_v1", "can_edit_creator_backstory_v1"]) {
  assert.ok((await anonymous.rpc(name, target)).error, "Anonymous RPC " + name);
 }
 assert.equal(storyInDb(), tokens.story);
 assert.equal(grants(), originalGrants);
 console.log("PASS TR10B-AUTHORITY: signed source Stages 1–3 separate the Profile allowlist, Sheet and editor narrative, GM dossier, creator Story and published clue for the full role matrix.");

 await page.addInitScript(() => {
  const create = URL.createObjectURL.bind(URL);
  URL.createObjectURL = blob => {
   if (blob.type === "application/pdf") {
    blob.arrayBuffer().then(buffer => { window.__tr10bPdf = Array.from(new Uint8Array(buffer)); });
   }
   return create(blob);
  };
 });
 const profile = page.getByTestId("tr10b-profile");
 const open = page.getByRole("button", { name: "Open selected Profile", exact: true });
 const story = profile.getByLabel("Personal history or private motivations");
 const print = profile.getByRole("button", { name: "Print Sheet", exact: true });
 const close = profile.getByRole("button", { name: "Close", exact: true });
 const visit = async who => {
  await signed(who);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await select(character);
  await open.click();
  await profile.getByRole("heading", { name, exact: true }).waitFor();
 };
 const exactText = (within, value) => within.getByText(value, { exact: true });
 const expectValue = (field, value) => field.evaluate((el, expected) => {
  if (el.value !== expected) throw new Error("Unexpected field value");
 }, value);
 const sheetTab = profile.getByRole("button", { name: "Sheet & Rolls", exact: true });

 for (const who of ["admin", "gm", "dm", "creator", "editor", "inventory", "target"]) {
  const [, hasSheet, hasStory, hasDossier] = authority[who];
  await visit(who);
  await exactText(profile, hasDossier ? tokens.gmSecret : tokens.clue).waitFor();
  if (hasStory) {
   await story.waitFor();
   await expectValue(story, tokens.story);
  } else {
   assert.equal(await story.count(), 0);
  }
  if (!hasDossier) assert.equal(await exactText(profile, tokens.gmSecret).count(), 0);
  await sheetTab.click();
  if (hasSheet) {
   await print.waitFor();
  } else {
   await exactText(profile, "No character sheet has been created for this character yet.").waitFor();
   assert.equal(await print.count(), 0);
  }
  if (["gm", "editor"].includes(who)) {
   const popup = page.waitForEvent("popup");
   await print.click();
   const preview = await popup;
   await page.waitForFunction(() => Array.isArray(window.__tr10bPdf) && window.__tr10bPdf.length > 1000);
   const contents = Uint8Array.from(await page.evaluate(() => window.__tr10bPdf));
   assert.equal((await PDFDocument.load(contents)).getPageCount(), 3);
   const file = join(workdir, "tr10b-" + who + ".pdf");
   writeFileSync(file, contents, { flag: "wx" });
   const text = execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8", timeout: 15000 });
   assert.ok(text.includes(name));
   assert.equal(text.includes(tokens.gmSecret), hasDossier, who + " role-specific original PDF");
   assert.equal(text.includes(tokens.story), false);
   await preview.close();
  }
 }
 for (const who of ["outsider", "unknown", "upper"]) {
  await signed(who);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await exactText(page, "Requested character is unavailable.").waitFor();
  assert.equal(await open.count(), 0);
 }
 const expectAnonymousManager = async () => {
  await page.waitForFunction(() => Boolean(window.__sb));
  const session = await page.evaluate(async () => {
   const { data, error } = await window.__sb.auth.getSession();
   return { signedIn: data.session !== null, error: error?.message ?? null };
  });
  assert.deepEqual(session, { signedIn: false, error: null });
  // The original manager returns this branch once loading finishes with an
  // empty roster. Its populated/loading root is absent in the settled view.
  await exactText(page.locator(".npcs-page"), "No NPCs or merchants found.").waitFor();
  assert.equal(page.url(), url, "The anonymous request must stay on the focused NPC URL");
  assert.equal(await page.locator(".npcs-page-root").count(), 0);
  await page.getByText("Loading NPC data…", { exact: true }).waitFor({ state: "detached" });
  assert.equal(await page.getByTestId("t25-selected-character").count(), 0);
  assert.equal(await open.count(), 0);
  assert.equal(await profile.count(), 0);
  assert.equal(await story.count(), 0);
  assert.equal(await print.count(), 0);
  assert.equal(await exactText(page, tokens.gmSecret).count(), 0);
  const visibleText = await page.locator("body").innerText();
  const fieldValues = await page.locator("input,textarea").evaluateAll(fields => fields.map(field => field.value));
  for (const value of [tokens.gmSecret, tokens.story, tokens.narrative, tokens.clue, "TR10_CANONICAL_SHEET"]) {
   assert.ok(!visibleText.includes(value) && fieldValues.every(field => !field.includes(value)),
    "Anonymous manager retained content from the focused private character");
  }
 };

 await visit("gm");
 await exactText(profile, tokens.gmSecret).waitFor();
 await story.waitFor();
 await expectValue(story, tokens.story);
 const documentStart = await page.evaluate(() => performance.timeOrigin);
 assert.ifError(await page.evaluate(async () => (await window.__sb.auth.signOut()).error?.message ?? null));
 await expectAnonymousManager();
 assert.equal(await page.evaluate(() => performance.timeOrigin), documentStart,
  "The mounted manager must evict private state without a page reload");

 const anonymousLoad = await page.goto(url, { waitUntil: "domcontentloaded" });
 assert.equal(anonymousLoad?.status(), 200, "Anonymous focused manager document response");
 assert.equal(await page.evaluate(() => JSON.parse(document.getElementById("__NEXT_DATA__").textContent).page),
  "/__tranche10a_npcs", "The focused request must render the source-derived research manager");
 await expectAnonymousManager();
 console.log("::notice title=Tranche 10B anonymous manager::Focused NPC route returned HTTP 200 and the original empty roster. GM Secret and creator Story were evicted before reload and stayed absent afterward.");
 console.log("PASS TR10B-PROFILE-PRINT: complete original Profile and role-gated Sheet mounted in the full manager; genuine GM and coeditor three-page PDFs preserve their distinct data contracts.");

 await visit("creator");
 await story.fill(tokens.editedStory);
 const storySave = page.waitForResponse(response => response.url().includes("/rest/v1/character_backstory_secrets?")
   && response.request().method() === "POST");
 await profile.getByRole("button", { name: "Save private backstory", exact: true }).click();
 assert.ok((await storySave).ok(), "Original Story component write failed");
 await profile.getByRole("status").filter({ hasText: /^Saved$/ }).waitFor();
 assert.equal(storyInDb(), tokens.editedStory);
 await close.click();
 await open.click();
 await story.waitFor();
 await expectValue(story, tokens.editedStory);
 assert.equal(await rpc(users.creator.api, "create_player_character_with_private_backstory_v1", args), character);
 assert.equal(storyInDb(), tokens.editedStory);
 assert.equal(events(), event);
 assert.equal(provenance(), users.creator.id);
 assert.equal(gmSecretInDb(), tokens.gmSecret);
 assert.equal(grants(), originalGrants);
 verifyOther();
 console.log("PASS TR10B-STORY-REPLAY: mounted creator edits and re-reads actual Story; the original signed immutable retry cannot replace it or duplicate the event.");

 await visit("gm");
 await close.click();
 const managerSheet = page.locator(".csheet").first();
 await managerSheet.getByRole("button", { name: "Edit", exact: true }).click();
 const field = label => page.locator(".npc-panel-scroll .small")
  .filter({ hasText: new RegExp("^" + label + "$") }).locator("xpath=..").locator("textarea");
 const background = page.locator(".npc-panel-scroll textarea").filter({ visible: true });
 const backgroundIndex = await background.evaluateAll((nodes, value) => nodes.findIndex(node => node.value === value), tokens.narrative);
 assert.notEqual(backgroundIndex, -1, "Original manager background field");
 const traits = field("Traits");
 await background.nth(backgroundIndex).fill(tokens.editedNarrative);
 await traits.fill(tokens.traits);
 const saveNarrative = page.waitForResponse(response => response.url().endsWith("/rpc/c34_npc_narrative_save_research_v1"));
 const saveSheet = page.waitForResponse(response => response.url().includes("/rest/v1/character_sheets?")
   && response.request().method() === "POST");
 await managerSheet.getByRole("button", { name: "Done", exact: true }).click();
 assert.ok((await saveNarrative).ok(), "Existing T36 narrative write failed");
 assert.ok((await saveSheet).ok(), "Existing canonical Sheet write failed");
 await managerSheet.getByRole("button", { name: "Edit", exact: true }).waitFor();
 const reread = await rpc(users.gm.api, "get_npc_dossier_admin_v1", target);
 assert.equal(reread.background, tokens.editedNarrative);
 assert.equal(reread.character_sheet.personality.traits, tokens.traits);
 assert.equal(reread.character_sheet.meta.creationRequestId, args.p_payload.creation_request_id);
 assert.equal(reread.secret, tokens.gmSecret);
 const editor = await rpc(users.editor.api, "get_character_editor_narrative_v1", target);
 assert.equal(editor.background, tokens.editedNarrative);
 assert.equal(Object.hasOwn(editor, "secret"), false);
 assert.equal(storyInDb(), tokens.editedStory);
 assert.equal(provenance(), users.creator.id);
 assert.equal(grants(), originalGrants);
 verifyOther();
 console.log("PASS TR10B-SHEET-EDIT: existing signed manager Edit/Done persists canonical Sheet and authorized narrative; Story, creator, secret, nonce, scoped grants and unrelated character remain intact.");

 await visit("creator");
 await story.waitFor();
 await expectValue(story, tokens.editedStory);
 // The genuine old view loses its boundary on an explicit scoped refresh.
 // Keep the active JWT and inventory grant while removing only edit.
 setEdit("creator", false);
 const revoked = await rpc(users.creator.api, "can_edit_creator_backstory_v1", target);
 assert.equal(revoked, false);
 await page.evaluate(() => window.dispatchEvent(new Event("focus")));
 await profile.waitFor({ state: "detached" });
 await select(character);
 await open.click();
 await exactText(profile, tokens.clue).waitFor();
 assert.equal(await story.count(), 0);
 await sheetTab.click();
 await exactText(profile, "No character sheet has been created for this character yet.").waitFor();
 assert.equal(await print.count(), 0);
 await close.click();
 setEdit("creator", true);
 assert.equal(await rpc(users.creator.api, "can_edit_creator_backstory_v1", target), true);

 await visit("gm");
 await story.waitFor();
 await expectValue(story, tokens.editedStory);
 await signed("editor");
 await profile.waitFor({ state: "detached" });
 await select(character);
 assert.equal(await exactText(page, tokens.gmSecret).count(), 0);
 await open.click();
 await exactText(profile, tokens.clue).waitFor();
 assert.equal(await story.count(), 0);
 await close.click();
 await rosterOther();
 await select(other);
 await open.click();
 await profile.getByRole("heading", { name: "10A Other NPC", exact: true }).waitFor();
 assert.equal(await story.count(), 0);
 assert.equal(await exactText(profile, tokens.clue).count(), 0);
 await page.evaluate(() => window.__sb.auth.signOut());
 await profile.waitFor({ state: "detached" });
 assert.equal(await open.count(), 0);

 await visit("dm");
 await story.waitFor();
 await exactText(profile, tokens.gmSecret).waitFor();
 db(`UPDATE public.user_profiles SET role='player' WHERE id=${lit(users.dm.id)};`);
 const demotedDossier = await users.dm.api.rpc("get_npc_dossier_admin_v1", target);
 assert.equal(demotedDossier.error?.code, "42501");
 await page.evaluate(() => window.dispatchEvent(new Event("focus")));
 await profile.waitFor({ state: "detached" });
 await exactText(page, "Requested character is unavailable.").waitFor();
 assert.equal(await open.count(), 0);
 assert.equal(await exactText(page, tokens.gmSecret).count(), 0);

 assert.equal(storyInDb(), tokens.editedStory);
 assert.equal(gmSecretInDb(), tokens.gmSecret);
 assert.equal(grants(), originalGrants);
 assert.equal(events(), event);
 verifyOther();
 console.log("PASS TR10B-LIFECYCLE: character/actor-scoped Profile remount and existing manager refresh protect private Story, dossier and print on selection change, account switch, logout and same-JWT creator edit and DM capability revocation.");
}
