import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

export async function verifyInventoryOverlay({ page, open, appOrigin, created, second, merchant, creator,
  editor, inventory, converter, outsider, admin, gm, dm, account, sql, idLiteral, interceptLocalResponse }) {
  execFileSync("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-f",
    "scripts/integration/c33-canonical/inventory-overlay-fixture.sql"]);
  const control = await account();
  const cid = idLiteral(created.data);
  const mid = idLiteral(merchant);
  const sid = idLiteral(second.data);
  const creatorId = idLiteral(creator.id);
  sql(`UPDATE public.character_permissions SET can_edit=true WHERE character_id=${cid} AND user_id=${idLiteral(editor.id)};
    INSERT INTO public.character_permissions(character_id,user_id,can_control) VALUES(${cid},${idLiteral(control.id)},true);
    INSERT INTO public.players VALUES (${creatorId},'Synthetic Adventurer');
    INSERT INTO public.player_wallets VALUES (${creatorId},12),(${idLiteral(inventory.id)},9);
    INSERT INTO public.inventory_items(id,owner_type,owner_id,user_id,item_name,card_payload) VALUES
      (gen_random_uuid(),'character',${cid}::text,${creatorId},'Canonical Scout Gear','{"name":"Canonical Scout Gear"}'),
      (gen_random_uuid(),'player',${creatorId}::text,${creatorId},'Account Gear','{"name":"Account Gear"}'),
      (gen_random_uuid(),'npc',${cid}::text,NULL,'Hidden NPC Gear','{"name":"Hidden NPC Gear"}'),
      (gen_random_uuid(),'npc',${sid}::text,NULL,'Visible NPC Gear','{"name":"Visible NPC Gear"}'),
      (gen_random_uuid(),'merchant',${mid}::text,NULL,'Merchant Ledger Gear','{"name":"Merchant Ledger Gear"}')`);
  const commerce = () => sql(`SELECT jsonb_build_array(
    (SELECT jsonb_agg(to_jsonb(i) ORDER BY id) FROM public.inventory_items i),
    (SELECT jsonb_agg(to_jsonb(w) ORDER BY user_id) FROM public.player_wallets w),
    (SELECT jsonb_agg(to_jsonb(s) ORDER BY id) FROM public.character_stock s))`);
  const baseline = commerce();
  const walletRequests = [];
  page.on("request", request => {
    if (/\/rpc\/wallet_(get|set)$/.test(new URL(request.url()).pathname)) walletRequests.push(request.method());
  });
  const url = (id, kind = "npc") => appOrigin + "/inventory?ownerType=" + kind + "&ownerId=" + id;
  const hidden = url(created.data);
  const dialog = page.getByRole("dialog", { name: "Character profile", exact: true });
  const opener = page.getByRole("button", { name: "Open Profile", exact: true });
  const close = dialog.getByRole("button", { name: "Close", exact: true });
  const story = dialog.getByLabel("Personal history or private motivations");
  const dossier = dialog.getByRole("region", { name: "GM dossier" });
  const sheet = dialog.getByRole("button", { name: "Sheet & Rolls", exact: true });
  const print = dialog.getByRole("button", { name: "Print Sheet", exact: true });
  const deniedInventory = page.getByText("You do not have permission to view this inventory.", { exact: true });
  const waitName = (name = "Synthetic canonical Story") => dialog.getByRole("heading", { name, exact: true }).waitFor();
  const dispatch = id => page.evaluate(characterId => window.dispatchEvent(
    new CustomEvent("dndnext:open-npc-profile", { detail: { characterId } })), id);
  async function show(person, target = hidden, name) {
    await open(person, target);
    await opener.click();
    await waitName(name);
  }

  await open(gm, hidden);
  await page.getByText("Hidden NPC Gear", { exact: true }).first().waitFor();
  const original = await opener.elementHandle();
  await original.click();
  await waitName();
  assert.equal(await dialog.evaluate(node => node === document.activeElement), true);
  await page.keyboard.press("Shift+Tab");
  assert.equal(await dialog.evaluate(node => node.contains(document.activeElement)), true);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  // React's passive cleanup can restore focus after the dialog detaches.
  await page.waitForFunction(button => button === document.activeElement, original);
  assert.equal(await opener.evaluate(button => button === document.activeElement), true);
  await original.dispose();
  await opener.click();
  await waitName();
  await close.click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Open Profile");
  console.log("::notice title=C3.3 Inventory::PASS C33-INV-01 real opener, Profile-first, keyboard containment, Escape and exact DOM focus restoration.");

  for (const [person, canSheet, canStory, canDossier] of [
    [admin, true, true, true], [dm, true, true, true], [creator, true, true, false],
    [editor, true, false, false], [inventory, false, false, false], [converter, false, false, false],
  ]) {
    await show(person);
    if (canStory) await story.waitFor();
    else assert.equal(await story.count(), 0);
    assert.equal(await dossier.count(), Number(canDossier));
    await sheet.click();
    if (canSheet) await print.waitFor();
    else {
      await dialog.getByText("No character sheet is available to this account.", { exact: true }).waitFor();
      assert.equal(await print.count(), 0);
    }
    if (person === inventory) await page.getByText("Hidden NPC Gear", { exact: true }).first().waitFor();
    if (person === converter) await deniedInventory.waitFor();
  }
  for (const person of [control, outsider]) {
    await open(person, hidden);
    await deniedInventory.waitFor();
    assert.equal(await opener.count(), 0);
    await dispatch(created.data);
    await dialog.getByText("Requested character is unavailable.", { exact: true }).waitFor();
  }
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await page.goto(hidden);
  await page.waitForURL("**/login");
  await dispatch(created.data);
  assert.equal(await dialog.count(), 0);
  console.log("::notice title=C3.3 Inventory::PASS C33-INV-02 manager/creator/co-editor, inventory-only, convert-only, control-only, outsider and anonymous boundaries.");

  await show(creator, url(created.data, "character"));
  await page.getByText("Canonical Scout Gear", { exact: true }).first().waitFor();
  assert.equal(await page.getByText("Account Gear", { exact: true }).count(), 0);
  assert.equal(await page.getByRole("button", { name: "Equip", exact: true }).count(), 0);
  await show(creator, url(creator.id, "player"));
  await page.getByText("Account Gear", { exact: true }).first().waitFor();
  assert.equal(await page.getByText("Canonical Scout Gear", { exact: true }).count(), 0);
  console.log("::notice title=C3.3 Inventory::PASS C33-INV-03 account and character inventory use distinct owner filters and the real Equipment and Inventory view.");

  sql(`UPDATE public.characters SET tags=ARRAY['player-character'] WHERE id=${sid}`);
  const linked = await creator.who.rpc("get_my_player_characters_v2");
  assert.ifError(linked.error);
  assert.deepEqual(new Set(linked.data.map(row => row.id)), new Set([created.data, second.data]));
  await open(creator, url(creator.id, "player"));
  const profiles = page.getByRole("group", { name: "Linked character profiles" });
  await profiles.getByRole("button", { name: "Open Profile for Synthetic canonical Story", exact: true }).click();
  await waitName();
  await story.waitFor();
  assert.equal(await story.inputValue(), "Creator updated the synthetic Story");
  await sheet.click();
  await print.waitFor();
  await close.click();
  await profiles.getByRole("button", { name: "Open Profile for Synthetic alternate Profile", exact: true }).click();
  await waitName("Synthetic alternate Profile");
  await story.waitFor();
  assert.equal(await story.inputValue(), "");
  await sheet.click();
  await print.waitFor();
  await close.click();
  await page.getByText("Account Gear", { exact: true }).first().waitFor();
  assert.equal(await page.getByText("Canonical Scout Gear", { exact: true }).count(), 0);
  console.log("::notice title=C3.3 Account::PASS C33-ACCOUNT-01 signed multiple links select distinct canonical Sheets and Stories without changing inventory scope.");

  await open(gm, url(creator.id, "player"));
  await page.getByText("Account Gear", { exact: true }).first().waitFor();
  assert.equal(await profiles.count(), 0);
  assert.equal(await opener.count(), 0);
  await show(inventory, url(inventory.id, "player"));
  assert.equal(await story.count(), 0);
  await sheet.click();
  await dialog.getByText("No character sheet is available to this account.", { exact: true }).waitFor();
  assert.equal(await print.count(), 0);
  console.log("::notice title=C3.3 Account::PASS C33-ACCOUNT-02 manager viewing another account sees no links; inventory-only link cannot read Sheet, print or Story.");

  await show(inventory);
  sql(`UPDATE public.character_permissions SET can_inventory=false WHERE character_id=${cid} AND user_id=${idLiteral(inventory.id)}`);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await deniedInventory.waitFor();
  await dialog.getByText("Requested character is unavailable.", { exact: true }).waitFor();
  assert.equal(await opener.count(), 0);
  assert.equal(await page.getByText("Hidden NPC Gear", { exact: true }).count(), 0);
  sql(`UPDATE public.character_permissions SET can_inventory=true WHERE character_id=${cid} AND user_id=${idLiteral(inventory.id)}`);

  await show(gm);
  await page.getByRole("link", { name: "Manage in NPC page", exact: true }).evaluate(link => link.click());
  await page.waitForURL("**/npcs?focus=*");
  await dialog.waitFor({ state: "detached" });
  await dispatch(created.data);
  assert.equal(await dialog.count(), 0);
  async function holdProfile(id, action, whileHeld) {
    const received = Promise.withResolvers();
    const release = Promise.withResolvers();
    const delivered = Promise.withResolvers();
    let claimed = false;
    let timer;
    const cancel = interceptLocalResponse((request, path) =>
      path === "/rest/v1/rpc/get_npc_profile_visible_v1" && request.postDataJSON()?.p_character_id === id, async route => {
        claimed = true;
        try {
          const result = await route.fetch({ timeout: 10000 });
          assert.ok(result.ok());
          received.resolve();
          await release.promise;
          await route.fulfill({ response: result });
          delivered.resolve();
        } catch (error) {
          received.resolve(error);
          delivered.resolve(error);
        }
      });
    try {
      await action();
      const captured = await Promise.race([received.promise, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Expected signed Profile response did not arrive")), 15000);
      })]);
      if (captured) throw captured;
      await whileHeld();
    } finally {
      clearTimeout(timer);
      cancel();
      release.resolve();
      if (claimed) {
        const error = await delivered.promise;
        if (error) throw error;
      }
    }
  }

  await open(gm, url(second.data));
  const ownerPicker = page.getByLabel("NPC inventory owner");
  const alternate = "Synthetic alternate Profile";
  await page.getByText("Visible NPC Gear", { exact: true }).first().waitFor();
  await holdProfile(created.data, () => ownerPicker.selectOption(created.data), async () => {
    await page.waitForURL("**/inventory?ownerType=npc&ownerId=" + created.data);
    await ownerPicker.selectOption(second.data);
    await page.getByText("Visible NPC Gear", { exact: true }).first().waitFor();
  });
  assert.equal(await page.getByText("Hidden NPC Gear", { exact: true }).count(), 0);
  await holdProfile(created.data, () => dispatch(created.data), async () => {
    await dispatch(second.data);
    await waitName(alternate);
  });
  await waitName(alternate);
  assert.equal(await dialog.getByRole("heading", { name: "Synthetic canonical Story", exact: true }).count(), 0);
  await close.click();
  await dialog.waitFor({ state: "detached" });
  console.log("::notice title=C3.3 Inventory::PASS C33-INV-04 focus revocation, same-document navigation and delayed owner or Profile results leave the current surface in authority.");

  await show(gm, url(merchant, "merchant"), "Synthetic Lantern Store");
  await page.getByText("Merchant Ledger Gear", { exact: true }).first().waitFor();
  const browse = dialog.getByRole("button", { name: "Let me browse your wares.", exact: true });
  const back = dialog.getByRole("button", { name: "Return to Profile", exact: true });
  assert.equal(await back.count(), 0);
  await browse.click();
  await dialog.getByText("Fixture Lantern", { exact: true }).first().waitFor();
  assert.equal(await dialog.getByRole("button", { name: /Buy for|Merchant tools/ }).count(), 0);
  await back.click();
  await waitName("Synthetic Lantern Store");
  await browse.waitFor();

  const authTab = await page.context().newPage();
  try {
    await authTab.goto(appOrigin + "/__c33_canonical_story?id=" + created.data);
    await authTab.getByRole("button", { name: "End fixture session" }).click();
    await dialog.waitFor({ state: "detached" });
  } finally {
    await authTab.close();
  }
  assert.equal(commerce(), baseline);
  assert.deepEqual(walletRequests, [], "Read-only inventory and Shop must never initialize a wallet row.");
  console.log("::notice title=C3.3 Inventory::PASS C33-INV-05 merchant Profile-to-Shop-to-Profile and logout preserve inventory, stock and wallet.");
}
