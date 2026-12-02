import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { verifyPlan } from "../../audits/verify_forge_tranche10e_plan.mjs";
import { db, lit, requireDisposable } from "../tranche10d/composition.mjs";

const [held] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(new URL(
  "../../../docs/research/I2J_FORGE_TRANCHE10E_SOURCE_2026-12-02.json", import.meta.url), "utf8"));
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const milestone = (name, details) => console.log("::notice title=Tranche 10E " + name + "::" + details);
const makeClient = () => createClient(process.env.DNDNEXT_TRANCHE10D_URL, process.env.DNDNEXT_TRANCHE10D_ANON_KEY,
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });

function source(id) {
  const entry = manifest.sources[id];
  const bytes = readFileSync(join(entry.commit === manifest.heldC34 ? held : ".", entry.path));
  assert.equal(createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex"), entry.blob, id);
  return bytes.toString("utf8");
}

function succeeds(result) {
  assert.ifError(result.error);
  return result.data;
}

function denied(result, code) {
  assert.ok(result.error, "Signed call unexpectedly succeeded");
  if (code) assert.equal(result.error.code, code, result.error.message);
}

async function rpc(actor, name, args) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const result = await actor.api.rpc(name, args);
    if (result.error?.code !== "PGRST202" || attempt === 29) return result;
    await sleep(300);
  }
}

async function actor(name, role) {
  const api = makeClient();
  const email = "tr10e-" + randomUUID() + "@example.invalid";
  const password = "Tr10e-" + randomUUID() + "-Q7!";
  succeeds(await api.auth.signUp({ email, password }));
  const { user } = succeeds(await api.auth.signInWithPassword({ email, password }));
  assert.equal(succeeds(await api.auth.getUser()).user.id, user.id);
  db("INSERT INTO public.user_profiles VALUES (" + lit(user.id) + "," + lit(role) + ");"
    + "INSERT INTO public.players(user_id,name) VALUES(" + lit(user.id) + "," + lit(name) + ");");
  return { api, id: user.id };
}

const row = id => JSON.parse(db("SELECT to_jsonb(i) FROM public.inventory_items i WHERE id=" + lit(id)));
const inventoryDigest = () => db(
  "SELECT md5(coalesce(jsonb_agg(to_jsonb(i) ORDER BY id)::text,'[]')) FROM public.inventory_items i;");
const hashes = signatures => signatures.map(sig =>
  db("SELECT md5(pg_get_functiondef(" + lit(sig) + "::regprocedure));"));
const acl = (signature, role = "authenticated") =>
  db("SELECT has_function_privilege(" + lit(role) + "," + lit(signature) + ",'EXECUTE');");
const reload = () => db("NOTIFY pgrst,'reload schema';");

function originalState() {
  return [
    "public.items_catalog", "public.spells_catalog", "public.character_stock",
  ].map(table => db("SELECT md5(coalesce(jsonb_agg(value ORDER BY value::text)::text,'[]')) FROM"
    + " (SELECT to_jsonb(t) value FROM " + table + " t) s;")).concat(db(
    "SELECT md5(coalesce(jsonb_agg(to_jsonb(p) ORDER BY policyname)::text,'[]'))"
    + " FROM pg_policies p WHERE schemaname='public' AND tablename='inventory_items';"));
}

async function unchanged(operation, code) {
  const before = inventoryDigest();
  denied(await operation(), code);
  assert.equal(inventoryDigest(), before);
}

function moved(id, type, owner, account = null) {
  const item = row(id);
  assert.deepEqual([item.owner_type, item.owner_id, item.user_id, item.is_equipped, item.equip_slot],
    [type, owner, account, false, null]);
}

function winner(results, loserCode) {
  const accepted = results.filter(result => !result.error);
  const rejected = results.filter(result => result.error);
  assert.equal(accepted.length, 1);
  assert.equal(rejected.length, 1);
  denied(rejected[0], loserCode);
  return accepted[0].data;
}

async function forge(owner, name) {
  const character = succeeds(await rpc(owner, "create_player_character_with_private_backstory_v1", {
    p_payload: { name, creation_request_id: randomUUID(), secret: null,
      sheet: { classKey: "fighter", level: 1,
        startingEquipmentSelections: { mode: "package", classOption: "A", ruleset: "vanilla" } } },
    p_spell_choices: [], p_magic_selections: [], p_private_backstory: "10E synthetic creator Story",
  }));
  const item = db("SELECT id FROM public.inventory_items WHERE owner_id=" + lit(character));
  assert.match(item, /^[0-9a-f-]{36}$/);
  assert.equal(row(item).item_id, "training-dagger");
  assert.equal(row(item).card_payload.startingEquipment, true);
  assert.equal(db("SELECT kind='npc' AND 'player-character'=ANY(tags) FROM public.characters WHERE id="
    + lit(character)), "t");
  moved(item, "character", character, owner.id);
  return { character, item };
}

function seed(owner, label, equipped = true) {
  const id = randomUUID();
  db("INSERT INTO public.inventory_items(id,user_id,owner_type,owner_id,item_name,item_type,quantity,is_equipped,equip_slot)"
    + " VALUES(" + [
      lit(id), lit(owner.id), "'player'", lit(owner.id), lit(label), "'weapon'", "1",
      String(equipped), equipped ? "'weapon_1'" : "NULL",
    ].join(",") + ");");
  return id;
}

function flags(who, character, { control = false, inventory = false, edit = false, convert = false }) {
  db("INSERT INTO public.character_permissions(character_id,user_id,can_control,can_inventory,can_edit,can_convert)"
    + " VALUES(" + [lit(character), lit(who.id), control, inventory, edit, convert].join(",")
    + ") ON CONFLICT(character_id,user_id) DO UPDATE SET can_control=EXCLUDED.can_control,"
    + "can_inventory=EXCLUDED.can_inventory,can_edit=EXCLUDED.can_edit,can_convert=EXCLUDED.can_convert;");
}

const p2 = (who, item, type, target, owner, from = "player") =>
  rpc(who, "c34_b14_p2_transfer_inventory_item_v1", {
    p_item_id: item, p_target_type: type, p_target_id: target,
    p_expected_owner_type: from, p_expected_owner_id: owner.id,
  });
const bulk = (who, ids, target, owner) => rpc(who, "c34_b14_p2_transfer_inventory_items_bulk_v1", {
  p_item_ids: ids, p_target_type: "npc", p_target_id: target,
  p_expected_owner_type: "player", p_expected_owner_id: owner.id,
});
const p4Name = "c34_b14_p4_send_character_gear_to_controlled_npc_v1";
const p4 = (who, gear, target) => rpc(who, p4Name, {
  p_item_id: gear.item, p_expected_source_character_id: gear.character, p_target_npc_id: target,
});
const legacy = (who, item, type, target) => rpc(who, "transfer_inventory_item_v1", {
  p_item_id: item, p_target_type: type, p_target_id: target,
});
const directUpdate = (who, id, patch) =>
  who.api.from("inventory_items").update(patch).eq("id", id).select("id");

async function run() {
  requireDisposable();
  assert.equal(process.env.DNDNEXT_TRANCHE10E_CONFIRM, "AFTER_VERIFIED_DISPOSABLE_STAGE4_ONLY");
  assert.ok(process.env.DNDNEXT_TRANCHE10D_ANON_KEY);
  assert.equal(git("-C", held, "rev-parse", "HEAD"), manifest.heldC34);
  verifyPlan(manifest, (commit, path) => git("rev-parse", "--verify", commit + ":" + path));
  for (const id of ["base_stage4Composition", "base_stage4Runner", "base_stage4Gate", "base_stage4Manifest"]) source(id);
  assert.match(db("SHOW server_version;"), /^17\./);
  assert.equal(db("SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass;"), "4");
  assert.equal(db("SELECT count(*) FROM pg_constraint WHERE conrelid='public.inventory_items'::regclass"
    + " AND conname='inventory_items_owner_type_check' AND convalidated;"), "1");
  assert.equal(db("SELECT to_regprocedure('public." + p4Name + "(uuid,uuid,uuid)') IS NULL;"), "t");
  const preserved = originalState();
  const priorGear = db("SELECT id FROM public.inventory_items WHERE owner_type='character'"
    + " AND card_payload->>'startingEquipment'='true';");
  assert.match(priorGear, /^[0-9a-f-]{36}$/);
  const priorRow = row(priorGear);
  const priorStory = db("SELECT secret_text FROM public.character_backstory_secrets WHERE character_id="
    + lit(priorRow.owner_id));
  assert.notEqual(priorStory, "");
  const functions = [
    "private.can_access_character_v1(uuid,text)",
    "private.materialize_player_forge_starting_equipment_v1(uuid)",
    "private.apply_structured_crafting_traits_v1()",
    "private.apply_smithing_affinity_polish_v4()",
    "public.is_admin(uuid)",
  ];
  const beforeFunctions = hashes(functions);

  const owner = await actor("10E account owner", "player");
  const recipient = await actor("10E account recipient", "player");
  const gm = await actor("10E signed GM", "gm");
  const foreign = await actor("10E independent actor", "player");
  const anon = { api: makeClient() };
  const gear = await forge(owner, "10E actual Forge source");
  const sibling = await forge(owner, "10E actual same-account Forge target");
  const pending = await forge(owner, "10E actual consent Forge source");
  const sidekick = randomUUID();
  db("INSERT INTO public.characters(id,name,kind,is_hidden,state) VALUES("
    + lit(sidekick) + ",'10E genuine sidekick','npc',false,'resting');");
  milestone("Forge", "Three real Forge-created gear rows were bound to the signed source account and tagged characters.");

  db(source("legacySlots"));
  db(source("legacySend"));
  db(source("p2"));
  db(source("p3"));
  reload();
  const legacySig = "public.transfer_inventory_item_v1(uuid,text,text)";
  const p2Sig = "public.c34_b14_p2_transfer_inventory_item_v1(uuid,text,text,text,text)";
  const p3Sig = "public.c34_b14_p3_inventory_context_v1(text,text)";
  const transferHashes = hashes([legacySig, p2Sig, p3Sig]);
  const legacyItem = seed(owner, "Original June account transfer");
  succeeds(await legacy(owner, legacyItem, "player", recipient.id));
  moved(legacyItem, "player", recipient.id, recipient.id);
  const accountItem = seed(owner, "Other player transfer");
  await unchanged(() => p2(foreign, accountItem, "player", recipient.id, owner), "42501");
  await unchanged(() => p2(owner, accountItem, "npc", sibling.character, owner), "22023");
  await unchanged(() => p2(gm, accountItem, "npc", sibling.character, owner), "22023");
  succeeds(await p2(owner, accountItem, "player", recipient.id, owner));
  moved(accountItem, "player", recipient.id, recipient.id);
  await unchanged(() => p2(owner, accountItem, "npc", sidekick, owner), "40001");
  for (const caller of [owner, gm]) {
    const context = succeeds(await rpc(caller, "c34_b14_p3_inventory_context_v1", {
      p_owner_type: "player", p_owner_id: owner.id,
    }));
    assert.equal(context.can_manage, true);
    assert.ok(context.targets.some(target => target.kind === "player" && target.id === recipient.id));
    assert.ok(context.targets.some(target => target.kind === "npc" && target.id === sidekick));
    assert.ok(!context.targets.some(target => target.id === sibling.character));
  }
  denied(await rpc(owner, "c34_b14_p3_inventory_context_v1", {
    p_owner_type: "character", p_owner_id: gear.character,
  }), "42501");
  const batch = [seed(owner, "Bulk one"), seed(owner, "Bulk two")];
  const other = seed(recipient, "Different bulk owner");
  await unchanged(() => bulk(owner, [batch[0], other], sidekick, owner), "40001");
  await unchanged(() => bulk(owner, [batch[0], batch[0]], sidekick, owner), "22023");
  await unchanged(() => bulk(owner, [batch[0], randomUUID()], sidekick, owner), "22023");
  assert.equal(succeeds(await bulk(owner, batch, sidekick, owner)).length, 2);
  batch.forEach(id => moved(id, "npc", sidekick));
  const clash = seed(owner, "P2 owner CAS");
  winner(await Promise.all([p2(owner, clash, "player", recipient.id, owner),
    p2(gm, clash, "player", recipient.id, owner)]), "40001");
  moved(clash, "player", recipient.id, recipient.id);
  assert.equal(acl(p2Sig, "anon"), "f");
  milestone("P2 P3", "Original June and P2 other-player sends, tagged destination denial, owner CAS, single winner and full mixed/duplicate/missing bulk rollback passed.");

  db(source("p4"));
  reload();
  const p4Sig = "public." + p4Name + "(uuid,uuid,uuid)";
  const p4Hash = hashes([p4Sig]);
  assert.equal(acl(p4Sig), "t");
  assert.equal(acl(p4Sig, "anon"), "f");
  flags(foreign, gear.character, { inventory: true, edit: true });
  flags(foreign, sidekick, { control: true });
  flags(owner, sidekick, { inventory: true, convert: true });
  await unchanged(() => p4(owner, gear, sidekick), "42501");
  flags(owner, sidekick, { control: true });
  await unchanged(() => p4(foreign, gear, sidekick), "42501");
  for (const caller of [owner, gm]) await unchanged(() => p4(caller, gear, sibling.character), "42501");
  flags(owner, gear.character, { convert: true });
  await unchanged(() => p4(owner, gear, sidekick), "42501");
  flags(owner, gear.character, { inventory: true });
  assert.deepEqual(succeeds(await directUpdate(owner, gear.item, { is_equipped: true, equip_slot: "weapon_1" })), []);
  assert.deepEqual(succeeds(await directUpdate(gm, gear.item, { is_equipped: true, equip_slot: "weapon_1" })), [{ id: gear.item }]);
  const payload = row(gear.item).card_payload;
  winner(await Promise.all([p4(owner, gear, sidekick), p4(owner, gear, sidekick)]), "40001");
  moved(gear.item, "npc", sidekick);
  assert.deepEqual(row(gear.item).card_payload, payload);
  assert.deepEqual(succeeds(await owner.api.from("inventory_items").select("id").eq("id", gear.item)), []);
  flags(owner, sidekick, { edit: true });
  succeeds(await p4(owner, sibling, sidekick));
  moved(sibling.item, "npc", sidekick);
  milestone("P4", "Actual Forge donation proved source-account and actor separation, control or edit on a genuine NPC, convert/inventory limits, manager target denial, one winner and slot reset.");

  db(source("p6"));
  const p6Functions = ["public.c34_b14_p6_npc_capability_context_v1(uuid)",
    "public.c34_b14_p6_set_npc_capability_v1(uuid,uuid,text,boolean)",
    "public.c34_b14_p6_offer_item_v1(uuid,uuid,text,text,uuid)",
    "public.c34_b14_p6_decide_item_offer_v1(uuid,boolean)"];
  const p6Hashes = hashes(p6Functions);
  assert.equal(acl(p4Sig), "f");
  reload();
  for (const caller of [owner, gm]) await unchanged(() => p4(caller, pending, sidekick), "42501");
  // Close only the two historical June entrypoints in scratch. P16's other
  // writers and consent adapters stay outside this bounded fixture.
  const p16Source = source("p16");
  const oldTargets = p16Source.match(/^DO \$p16_optional_june_target\$[\s\S]+?^END \$p16_optional_june_target\$;/m)?.[0];
  const oldSend = p16Source.match(/^REVOKE ALL ON FUNCTION public\.transfer_inventory_item_v1\(uuid,text,text\)\n FROM PUBLIC,anon,authenticated;/m)?.[0];
  assert.ok(oldTargets && oldSend);
  db(oldTargets + "\n" + oldSend);
  assert.equal(acl(legacySig), "f");
  assert.equal(acl("public.list_item_send_targets_v1()"), "f");
  reload();
  for (const caller of [owner, gm]) await unchanged(() => legacy(caller, pending.item, "npc", sibling.character), "42501");
  const request = randomUUID();
  flags(owner, sidekick, { control: true });
  const beforeOffer = inventoryDigest();
  const offer = succeeds(await rpc(owner, "c34_b14_p6_offer_item_v1", {
    p_request_id: request, p_item_id: pending.item, p_source_owner_type: "character",
    p_source_owner_id: pending.character, p_target_npc_id: sidekick,
  }));
  assert.deepEqual(offer, { request_id: request, status: "pending", auto_accepted: false });
  assert.equal(inventoryDigest(), beforeOffer);
  const decide = who => rpc(who, "c34_b14_p6_decide_item_offer_v1", { p_request_id: request, p_accept: true });
  await unchanged(() => decide(owner), "42501");
  assert.equal(succeeds(await decide(gm)).status, "accepted");
  moved(pending.item, "npc", sidekick);
  milestone("P6", "Exact P6 revoked P4 for signed owner and GM. A real offer stayed pending until signed GM consent. Scoped June ACL cutover denied old signed fallback without changing the original body.");

  db(source("p7"));
  reload();
  const equip = (who, item, slot, expected, equipped = true) => rpc(who, "c34_b14_p7_set_npc_equipment_v1", {
    p_npc_id: sidekick, p_item_id: item, p_is_equipped: equipped, p_equip_slot: slot, p_expected_equipped: expected,
  });
  const page = who => rpc(who, "c34_b14_p7_npc_backpack_page_v1", { p_npc_id: sidekick, p_page_size: 2 });
  const grant = (who, capability, enabled) => rpc(gm, "c34_b14_p6_set_npc_capability_v1", {
    p_npc_id: sidekick, p_user_id: who.id, p_capability: capability, p_enabled: enabled,
  });
  for (const roleFlags of [{ control: true }, { inventory: true }, { edit: true }, { convert: true }]) {
    flags(owner, sidekick, roleFlags);
    await unchanged(() => equip(owner, gear.item, "weapon_1", false), "42501");
  }
  denied(await page(owner), "42501");
  succeeds(await grant(owner, "view_backpack", true));
  const view = succeeds(await page(owner));
  assert.equal(view.items.length, 2);
  assert.equal(view.has_more, true);
  assert.deepEqual(Object.keys(view.items[0]).sort(), ["equip_slot", "id", "is_equipped", "name", "rarity", "type"]);
  await unchanged(() => equip(owner, gear.item, "weapon_1", false), "42501");
  succeeds(await grant(foreign, "manage_equipment", true));
  const equipResult = succeeds(await equip(foreign, gear.item, "weapon_1", false));
  assert.deepEqual(equipResult, { id: gear.item, npc_id: sidekick, is_equipped: true, equip_slot: "weapon_1" });
  assert.deepEqual(row(gear.item).card_payload, payload);
  await unchanged(() => equip(foreign, gear.item, "weapon_1", false), "40001");
  await unchanged(() => equip(foreign, sibling.item, "weapon_1", false), "23505");
  await unchanged(() => equip(foreign, sibling.item, "invalid_slot", false), "22023");
  const beforeRaw = inventoryDigest();
  assert.deepEqual(succeeds(await directUpdate(foreign, sibling.item, { is_equipped: true, equip_slot: "weapon_2" })), []);
  assert.equal(inventoryDigest(), beforeRaw);
  winner(await Promise.all([equip(foreign, pending.item, "weapon_2", false),
    equip(gm, pending.item, "weapon_2", false)]), "40001");
  winner(await Promise.all([equip(foreign, batch[0], "weapon_3", false),
    equip(gm, batch[1], "weapon_3", false)]), "23505");
  assert.equal(batch.filter(id => row(id).equip_slot === "weapon_3").length, 1);
  succeeds(await equip(foreign, gear.item, null, true, false));
  moved(gear.item, "npc", sidekick);
  succeeds(await grant(foreign, "manage_equipment", false));
  await unchanged(() => equip(foreign, gear.item, "weapon_1", false), "42501");
  denied(await page(foreign), "42501");
  denied(await page(anon));
  assert.equal(succeeds(await page(owner)).items.length, 2);
  assert.equal(acl(p4Sig), "f");
  milestone("P7", "Independent signed equipment granting and same-JWT revoke, redacted backpack, expected-state and occupied-slot rejections, same-item and same-slot single winners, and raw fallback denial passed.");

  const { created_at: createdAt, ...retainedRow } = row(priorGear);
  assert.ok(createdAt);
  assert.deepEqual(retainedRow, priorRow);
  assert.equal(db("SELECT secret_text FROM public.character_backstory_secrets WHERE character_id="
    + lit(priorRow.owner_id)), priorStory);
  assert.deepEqual(originalState(), preserved);
  assert.deepEqual(hashes(functions), beforeFunctions);
  assert.deepEqual(hashes([legacySig, p2Sig, p3Sig]), transferHashes);
  assert.deepEqual(hashes([p4Sig]), p4Hash);
  assert.deepEqual(hashes(p6Functions), p6Hashes);
  milestone("preservation", "Stage 4 policy, catalog and stock digests, prior Forge gear and Story, and installed source function fingerprints were preserved.");
}

process.on("uncaughtExceptionMonitor", error => {
  const frame = error.stack?.match(/tranche10e\/[\w.-]+\.mjs:\d+:\d+/)?.[0] ?? "setup";
  console.log("::error title=Tranche 10E acceptance failed::" + frame + " " + error.message.split("\n")[0].slice(0, 200));
});
await run();
