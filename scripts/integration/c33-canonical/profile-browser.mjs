import { verifyInventoryOverlay } from "./inventory-overlay-browser.mjs";
import { verifyManagerAndShop } from "./manager-browser.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { PDFDocument } from "pdf-lib";

const storyText = "Creator updated the synthetic Story";
const gmSecret = "C33 synthetic GM dossier secret";
const editorNarrative = "C33 synthetic editor narrative";
const firstName = "Synthetic canonical Story";
const secondName = "Synthetic alternate Profile";
const publishedClue = "C33 independently published clue";

export async function verifyCanonicalProfile({
  page, appOrigin, created, creator, editor, gm, account, sql, idLiteral, signIn, interceptLocalResponse,
}) {
  execFileSync("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-f",
    "scripts/integration/c33-canonical/profile-role-fixture.sql"]);
  execFileSync("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-f",
    "scripts/integration/c33-canonical/manager-writer-fixture.sql"]);
  const [admin, dm, inventory, converter, outsider] = await Promise.all(
    Array.from({ length: 5 }, () => account()),
  );
  const second = await creator.who.rpc("test_authoritative_character_create_v1", {
    p_payload: { name: secondName, creation_request_id: randomUUID() },
  });
  assert.ifError(second.error);
  const cid = idLiteral(created.data);
  const classId = idLiteral(randomUUID());
  sql(`INSERT INTO public.user_profiles(id,role) VALUES
       (${idLiteral(admin.id)},'admin'),(${idLiteral(gm.id)},'gm'),(${idLiteral(dm.id)},'dm');
       INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_convert)
       VALUES (${cid},${idLiteral(inventory.id)},true,false),(${cid},${idLiteral(converter.id)},false,true);
       UPDATE public.character_permissions SET can_inventory=true WHERE character_id=${cid}
         AND user_id=${idLiteral(editor.id)};
       UPDATE public.characters SET tags=ARRAY['player-character'], background='${editorNarrative}',
         secret='${gmSecret}' WHERE id=${cid};
       UPDATE public.characters SET is_hidden=false WHERE id=${idLiteral(second.data)};
       INSERT INTO public.class_catalog(id,class_name,source) VALUES (${classId},'Synthetic Scout','XPHB');
       INSERT INTO public.character_progression VALUES (${idLiteral(second.data)},${classId},2,450);`);
  const published = await gm.who.from("character_public_secret_revelations")
    .insert({ character_id: second.data, public_text: publishedClue, is_revealed: true });
  assert.ifError(published.error);
  const granted = await gm.who.rpc("c34_t46_set_progression_discovery_v1", {
    p_character_id: second.data, p_viewer_user_id: inventory.id, p_field_key: "class", p_revealed: true,
  });
  assert.ifError(granted.error);
  const actorRoles = [
    [admin, true, true, true],
    [gm, true, true, true],
    [dm, true, true, true],
    [creator, true, true, false],
    [editor, true, false, false],
    [inventory, false, false, false],
    [converter, false, false, false],
  ];
  const authPage = appOrigin + "/__c33_canonical_story?id=" + created.data;
  const managerPage = appOrigin + "/npcs?focus=npc:" + created.data;
  const surface = page.getByRole("region", { name: "Canonical character profile" });
  const story = surface.getByLabel("Personal history or private motivations");
  const narrative = surface.getByRole("region", { name: "Editor narrative" });
  const dossier = surface.getByRole("region", { name: "GM dossier" });
  const sheetButton = surface.getByRole("button", { name: "Sheet & Rolls", exact: true });
  const print = surface.getByRole("button", { name: "Print Sheet", exact: true });
  async function open(person, url = managerPage) {
    await page.goto(authPage);
    const end = page.getByRole("button", { name: "End fixture session" });
    const fixture = page.getByTestId("story-fixture");
    await page.waitForFunction(() => document.querySelector('[data-testid="story-fixture"]')?.dataset.actor !== "pending");
    if ((await fixture.getAttribute("data-actor")) !== "anonymous") {
      await end.click();
    }
    await signIn(person);
    await page.goto(url, { waitUntil: "domcontentloaded" });
  }

  await page.addInitScript(() => {
    const createUrl = URL.createObjectURL.bind(URL);
    URL.createObjectURL = blob => {
      if (blob.type === "application/pdf") {
        void blob.arrayBuffer().then(buffer => { window.__c33ProfilePdf = [...new Uint8Array(buffer)]; });
      }
      return createUrl(blob);
    };
  });

  for (const [person, canSheet, canStory, canDossier] of actorRoles) {
    await open(person);
    await surface.getByRole("heading", { name: firstName, exact: true }).waitFor();
    if (canStory) {
      await story.waitFor();
      assert.equal(await story.inputValue(), storyText);
    } else {
      assert.equal(await story.count(), 0);
    }
    assert.equal(await dossier.count(), Number(canDossier));
    if (canDossier) await dossier.getByText(gmSecret, { exact: true }).waitFor();
    assert.equal(await narrative.count(), Number(canSheet));
    if (canSheet) await narrative.getByText(editorNarrative, { exact: true }).waitFor();
    await sheetButton.click();
    if (canSheet) await print.waitFor();
    else {
      await surface.getByText("No character sheet is available to this account.", { exact: true }).waitFor();
      assert.equal(await print.count(), 0);
    }
  }
  await open(outsider);
  await page.getByText("Requested character is unavailable.", { exact: true }).waitFor();
  assert.equal(await surface.count(), 0);
  console.log("::notice title=C3.3 mounted reader::PASS C33-READ-01: actual manager reader separates Profile, Sheet, editor narrative, Story and GM dossier by signed role.");

  await open(creator);
  await surface.getByRole("heading", { name: firstName, exact: true }).waitFor();
  await story.waitFor();
  await page.getByLabel("Selected NPC").selectOption(second.data);
  await surface.getByRole("heading", { name: secondName, exact: true }).waitFor();
  await story.waitFor();
  assert.equal(await story.inputValue(), "");
  const authTab = await page.context().newPage();
  try {
    await authTab.goto(authPage);
    await authTab.getByRole("button", { name: "End fixture session" }).click();
    await page.getByText("Sign in to view character profiles.", { exact: true }).waitFor();
    assert.equal(page.url(), managerPage);
  } finally {
    await authTab.close();
  }
  assert.equal(await surface.count(), 0);
  console.log("::notice title=C3.3 mounted reader::PASS C33-READ-02: selected character changes and same-document logout evict protected content.");

  await open(creator, managerPage + "&characterProfile=1");
  const unified = page.getByRole("region", { name: "Canonical character profile" })
    .filter({ has: page.getByRole("button", { name: "Close", exact: true }) });
  await unified.getByRole("heading", { name: firstName, exact: true }).waitFor();
  await unified.getByLabel("Personal history or private motivations").waitFor();
  assert.equal(await unified.getByLabel("Personal history or private motivations").inputValue(), storyText);
  const storyFields = page.getByRole("region", { name: "Private character backstory" }).locator("textarea");
  await storyFields.nth(1).waitFor({ state: "attached" });
  const storyIds = await storyFields.evaluateAll(fields => fields.map(field => field.id));
  assert.equal(storyIds.length, 2, "Unified and manager readers both mount this character");
  assert.equal(new Set(storyIds).size, storyIds.length, "Story labels must bind to their own reader instance");
  console.log("::notice title=C3.3 mounted reader::PASS C33-READ-03: actual unified Profile uses the same canonical projection and scoped Story.");

  await open(gm);
  await surface.getByRole("heading", { name: firstName, exact: true }).waitFor();
  await sheetButton.click();
  const opened = page.waitForEvent("popup");
  await print.click();
  const popup = await opened;
  await page.waitForFunction(() => window.__c33ProfilePdf?.length > 1000);
  const bytes = Uint8Array.from(await page.evaluate(() => window.__c33ProfilePdf));
  assert.equal((await PDFDocument.load(bytes)).getPageCount(), 3);
  await popup.close();

  await open(editor);
  await surface.getByRole("heading", { name: firstName, exact: true }).waitFor();
  await sheetButton.click();
  await print.waitFor();
  sql(`UPDATE public.character_permissions SET can_edit=false WHERE character_id=${cid}
        AND user_id=${idLiteral(editor.id)}`);
  await print.evaluate(button => button.click());
  await surface.getByText("Character Sheet print authorization expired.", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => window.__c33ProfilePdf), undefined);
  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await surface.getByText("No character sheet is available to this account.", { exact: true }).waitFor();
  assert.equal(await print.count(), 0);
  sql(`UPDATE public.character_permissions SET can_inventory=false WHERE character_id=${cid}
        AND user_id=${idLiteral(editor.id)}`);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.getByText("Requested character is unavailable.", { exact: true }).waitFor();
  assert.equal(await surface.count(), 0);
  console.log("::notice title=C3.3 mounted reader::PASS C33-READ-04: GM PDF passed, edit revocation blocks stale print while inventory retains Profile, and final grant revocation evicts Profile.");

  const discoveryPage = appOrigin + "/npcs?focus=npc:" + second.data;
  const intel = surface.getByRole("region", { name: "Discovered character intel" });
  await open(inventory, discoveryPage);
  await intel.getByText(publishedClue, { exact: false }).waitFor();
  await intel.getByText("Synthetic Scout", { exact: true }).waitFor();
  assert.equal(await intel.getByText("Experience points", { exact: true }).count(), 0);
  assert.equal(await intel.getByText("Level", { exact: true }).count(), 0);
  await open(outsider, discoveryPage);
  await intel.getByText(publishedClue, { exact: false }).waitFor();
  await intel.getByText("No progression details discovered.", { exact: true }).waitFor();
  assert.equal(await intel.getByText("Synthetic Scout", { exact: true }).count(), 0);
  console.log("::notice title=C3.3 mounted reader::PASS C33-READ-05: published clue is distinct from per-viewer class discovery and no level or XP is overexposed.");
  const merchant = await verifyManagerAndShop({ page, open, surface, appOrigin, sql, idLiteral, interceptLocalResponse,
    cid, created, second, creator, gm, inventory, firstName });
  await verifyInventoryOverlay({ page, open, appOrigin, created, second, merchant, creator, editor, inventory,
    converter, outsider, admin, gm, dm, account, sql, idLiteral, interceptLocalResponse });
}
