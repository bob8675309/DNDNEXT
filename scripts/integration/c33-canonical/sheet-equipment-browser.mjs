import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const effectsRpc = "c33_sheet_equipment_effects_research_v1";

export async function verifySheetEquipment({
  owner, recipient, gm, character, intent, sql, lit, success, rows, item, policy,
  playerPage, recipientPage, show, itemCard, holdReply,
}) {
  const nextName = "Canonical Inventory Forge companion";
  const sibling = success(await owner.api.rpc("create_player_character_with_private_backstory_v1", {
    ...intent, p_payload: { ...intent.p_payload, name: nextName, creation_request_id: randomUUID() },
    p_private_backstory: "Fictional separate character Story",
  }));
  const npc = randomUUID(), armor = randomUUID(), catalogKey = randomUUID();
  const npcName = "Canonical Sheet equipment NPC";
  sql(`
    UPDATE public.character_sheets SET sheet=sheet || '{"ac":13}' WHERE character_id=${lit(character)};
    UPDATE public.character_sheets SET sheet=sheet || '{"ac":15}' WHERE character_id=${lit(sibling)};
    INSERT INTO public.characters(id,name,kind,is_hidden,state)
      VALUES(${lit(npc)},${lit(npcName)},'npc',false,'resting');
    INSERT INTO public.character_sheets(character_id,sheet) VALUES(${lit(npc)},'{"classKey":"fighter","ac":12}');
    INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert,can_control)
      VALUES(${lit(npc)},${lit(recipient.id)},true,false,false,false),
        (${lit(npc)},${lit(owner.id)},true,true,false,false);
    INSERT INTO public.items_catalog(item_key,item_name,item_type,payload)
      VALUES(${lit(catalogKey)},'Canonical Sheet Mail','Armor','{"type":"ha","ac":16,"bonusAc":1}');
    INSERT INTO public.inventory_items(id,owner_type,owner_id,user_id,item_id,item_name,item_type,quantity,is_equipped,card_payload)
      VALUES(${lit(armor)},'npc',${lit(npc)},${lit(owner.id)},${lit(catalogKey)},'Canonical Sheet Mail','Armor',1,false,
      '{"name":"Canonical Sheet Mail","item_type":"Armor","ac":18,"bonusAc":2}');
  `);
  const grantEquipment = enabled => gm.api.rpc("c34_b14_p6_set_npc_capability_v1", {
    p_npc_id: npc, p_user_id: owner.id, p_capability: "manage_equipment", p_enabled: enabled,
  }).then(success);
  await grantEquipment(true);

  const protectedTables = [
    "character_sheets", "character_backstory_secrets", "character_progression", "character_level_events",
    "character_spells", "character_spell_slots", "players",
  ].map(name => "public." + name).filter(table => sql("SELECT to_regclass(" + lit(table) + ") IS NOT NULL") === "t");
  const protectedState = () => [policy(), rows("public.inventory_items", "id<>" + lit(armor)),
    ...protectedTables.map(table => rows(table))];
  const baseline = protectedState();
  const effects = (actor, id) => actor.api.rpc(effectsRpc, { p_character_id: id });
  const dialog = page => page.getByRole("dialog", { name: "Character profile", exact: true });
  const sheet = page => dialog(page).getByRole("button", { name: "Sheet & Rolls", exact: true });
  const print = page => dialog(page).getByRole("button", { name: "Print Sheet", exact: true });
  const close = page => dialog(page).getByRole("button", { name: "Close", exact: true }).click();
  async function confirmAc(page, expected) {
    await page.waitForFunction(value => [...document.querySelectorAll('[role="dialog"] .csheet-mini')]
      .some(box => box.querySelector(".csheet-mini-lbl")?.textContent?.trim() === "AC" &&
        box.querySelector(".csheet-mini-val")?.textContent?.trim() === value), String(expected));
  }
  async function openSheet(page, button, name) {
    await page.getByRole("button", { name: button, exact: true }).click();
    await dialog(page).getByRole("heading", { name, exact: true }).waitFor();
    await sheet(page).click();
  }
  const firstName = intent.p_payload.name;
  await show(playerPage, "player", owner.id);
  await openSheet(playerPage, "Open Profile for " + firstName, firstName);
  await confirmAc(playerPage, 13);
  await close(playerPage);
  await openSheet(playerPage, "Open Profile for " + nextName, nextName);
  await confirmAc(playerPage, 15);
  await close(playerPage);
  assert.equal(success(await effects(owner, character)).ac.total, 13);
  assert.equal(success(await effects(owner, sibling)).ac.total, 15);
  console.log("PASS C33-SHEET-LINKS same account's two Forge characters have separate authorized Sheet identities and AC");

  await show(playerPage, "npc", npc);
  await openSheet(playerPage, "Open Profile", npcName);
  await confirmAc(playerPage, 12);
  await close(playerPage);
  assert.equal(success(await owner.api.rpc("c34_b14_p6_npc_capability_context_v1", {
    p_npc_id: npc,
  })).can_manage_equipment, true);
  assert.equal(success(await owner.api.from("inventory_items").select("id").eq("id", armor).single()).id, armor);
  const armorCard = itemCard(playerPage, "Canonical Sheet Mail");
  await armorCard.getByRole("button", { name: "Equip", exact: true }).click();
  await armorCard.getByRole("button", { name: "Equipped", exact: true }).waitFor();
  assert.equal(item(armor).equip_slot, "body");
  const independent = success(await effects(gm, npc));
  assert.equal(independent.ac.total, 20);
  assert.equal(independent.ac.armorBase, 18);
  assert.equal(independent.ac.otherBonus, 2);
  assert.ok(independent.equippedItemIds.includes(armor));
  await openSheet(playerPage, "Open Profile", npcName);
  await confirmAc(playerPage, 20);
  await close(playerPage);
  assert.equal(success(await effects(owner, character)).ac.total, 13);
  assert.equal(success(await effects(owner, sibling)).ac.total, 15);
  console.log("PASS C33-SHEET-P7 actual Inventory equipment projects original resolver AC and item overrides only onto the selected NPC");

  await show(recipientPage, "npc", npc);
  await openSheet(recipientPage, "Open Profile", npcName);
  await dialog(recipientPage).getByText("No character sheet is available to this account.", { exact: true }).waitFor();
  assert.equal(await print(recipientPage).count(), 0);
  assert.equal((await effects(recipient, npc)).error?.code, "42501");
  console.log("PASS C33-SHEET-DELEGATE inventory-only actor is denied Sheet, print and the numeric reader");

  const obsolete = holdReply(effectsRpc);
  try {
    await playerPage.getByRole("button", { name: "Open Profile", exact: true }).click();
    const response = await obsolete.ready;
    assert.equal(response.ac.total, 20);
    await playerPage.evaluate(id => window.dispatchEvent(new CustomEvent("dndnext:open-npc-profile", {
      detail: { characterId: id },
    })), sibling);
    await dialog(playerPage).getByRole("heading", { name: nextName, exact: true }).waitFor();
    await sheet(playerPage).click();
    await confirmAc(playerPage, 15);
  } finally {
    obsolete.release();
  }
  await obsolete.delivered;
  await confirmAc(playerPage, 15);
  assert.equal(await dialog(playerPage).getByRole("heading", { name: npcName, exact: true }).count(), 0);
  await close(playerPage);
  console.log("PASS C33-SHEET-STALE real delayed reader response cannot publish into the new selected character");

  const stale = armorCard.getByRole("button", { name: "Equipped", exact: true });
  await stale.waitFor();
  const before = item(armor);
  await grantEquipment(false);
  sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id=" + lit(npc) +
    " AND user_id=" + lit(owner.id));
  await stale.click();
  await playerPage.getByText("Equipment-management permission required", { exact: true }).waitFor();
  assert.deepEqual(item(armor), before);
  await openSheet(playerPage, "Open Profile", npcName);
  await dialog(playerPage).getByText("No character sheet is available to this account.", { exact: true }).waitFor();
  assert.equal(await print(playerPage).count(), 0);
  assert.equal((await effects(owner, npc)).error?.code, "42501");
  const legacy = randomUUID();
  sql(`INSERT INTO public.inventory_items(id,owner_type,owner_id,user_id,item_id,item_name,item_type,quantity,is_equipped,equip_slot,card_payload)
    VALUES(${lit(legacy)},'player',${lit(owner.id)},${lit(owner.id)},${lit(catalogKey)},'Legacy shared gear','Armor',1,true,'body','{"ac":30}');`);
  try {
    assert.equal((await effects(owner, character)).error?.code, "55000");
    assert.equal((await effects(owner, sibling)).error?.code, "55000");
  } finally {
    sql("DELETE FROM public.inventory_items WHERE id=" + lit(legacy));
  }
  console.log("PASS C33-SHEET-LEGACY equipped account gear is held out of both linked canonical Sheets");
  assert.deepEqual(protectedState(), baseline);
  console.log("PASS C33-SHEET-REVOCATION revoked P7 write and Sheet edit stay independent; protected data unchanged");
}
