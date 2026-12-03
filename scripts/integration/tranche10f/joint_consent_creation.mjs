import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { createClient } from "@supabase/supabase-js";
import { db, lit, requireDisposable } from "../tranche10d/composition.mjs";

// Successor co-residency witness. The original P16–P19 historical tests
// remain untouched on the held branch; their older baseline is not restored.
requireDisposable();
for (const [key, value] of Object.entries({
  CI: "true", GITHUB_ACTIONS: "true",
  DNDNEXT_TRANCHE10F_ASSIGNMENT_CONFIRM: "DISPOSABLE_AFTER_STAGE4_10E",
  DNDNEXT_C34_LOCAL_CONFIRM: "DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY",
  C34_P16_SIGNED_CONFIRM: "P16_NO_BYPASS_DISPOSABLE_PG17_ONLY",
  C34_P18_SIGNED_CONFIRM: "P18_CHARACTER_INSERT_DISPOSABLE_PG17_ONLY",
  DNDNEXT_TRANCHE10F_JOINT_CONFIRM: "AFTER_ORIGINAL_P14_DISPOSABLE_ONLY",
})) assert.equal(process.env[key], value);
assert.ok(process.env.DNDNEXT_TRANCHE10D_ANON_KEY);
assert.match(db("SHOW server_version;"), /^17\./);
const held = resolve(process.argv[2] || "");
const pin = "ce2e0cee3b33fa2c665db96b24189debe0d1947b";
assert.equal(execFileSync("git", ["-C", held, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(), pin);
const blob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const prefix = "scripts/integration/c34/";
function pinned(name, expected) {
  const bytes = readFileSync(resolve(held, prefix + name));
  assert.equal(blob(bytes), expected, name);
  return bytes.toString("utf8");
}
const overlays = [
  pinned("candidates/t46_p3_p4b_c2b14_p16_disposable_consent_cutover_pg17.sql", "4aafcb071d21573e2f2f193bfa57eca931ca945c"),
  pinned("candidates/t46_p3_p4b_c2b14_p18_disposable_character_item_creation_gate_pg17.sql", "55b2efbf51da14ee3cb39eec03aee498b0e93386"),
];
// Verify retained historical evidence identities without replaying obsolete
// expectations or introducing P19's historical temporary fifth policy.
for (const [name, hash] of [
  ["run_t46_p3_p4b_c2b14_p16_consent_cutover_signed.mjs", "35597801eba547662e7aa98e77538ab7b56b9f55"],
  ["run_t46_p3_p4b_c2b14_p17_character_owner_spoof_red_signed.mjs", "675dacd273c40656f7f3737852a531d9e6ce2638"],
  ["run_t46_p3_p4b_c2b14_p18_character_insert_guard_signed.mjs", "c79df0571fcab30bbfd93b145cbba847ebefe3fe"],
  ["run_t46_p3_p4b_c2b14_p19_original_assign_item_source_red_signed.mjs", "b476b93918c249ddba74304627d7e73f85f8c4bf"],
]) pinned(name, hash);

const rows = (table, where = "true") => JSON.parse(db(
  "SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) FROM " + table + " t WHERE " + where));
const snapshot = () => ({
  inventory: rows("public.inventory_items"), story: rows("public.character_backstory_secrets"),
  sheets: rows("public.character_sheets"), catalog: rows("public.items_catalog"), stock: rows("public.character_stock"),
});
const policies = () => db("SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY policyname)::text,'[]') FROM pg_policies p WHERE schemaname='public' AND tablename='inventory_items';");
const baseline = snapshot();
const beforePolicies = policies();
assert.equal(JSON.parse(beforePolicies).length, 4);
const signatures = [
  "public.transfer_inventory_item_v1(uuid,text,text)",
  "public.c34_b14_p2_transfer_inventory_item_v1(uuid,text,text,text,text)",
  "public.c34_b14_p2_transfer_inventory_items_bulk_v1(uuid[],text,text,text,text)",
  "public.c34_b14_p4_send_character_gear_to_controlled_npc_v1(uuid,uuid,uuid)",
  "public.c34_b14_p6_offer_item_v1(uuid,uuid,text,text,uuid)",
  "public.c34_b14_p6_decide_item_offer_v1(uuid,boolean)",
  "public.c34_b14_p8_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)",
];
const current = [
  "public.c34_b14_p8_dispatch_item_intent_v1(uuid,uuid,text,text,text,text)",
  "public.c34_b14_p14_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)",
  "public.c34_b14_p14_my_intent_status_v1(uuid)",
  "public.c34_b14_p8_gm_decide_item_offer_v1(uuid,boolean)",
  "public.c34_b14_p6_cancel_item_offer_v1(uuid)",
];
const retained = [...signatures, ...current, "public.buy_from_merchant(uuid,uuid,integer)", "public.accept_trade(uuid)",
  "private.materialize_player_forge_starting_equipment_v1(uuid)"];
const present = sig => db("SELECT to_regprocedure(" + lit(sig) + ") IS NOT NULL;") === "t";
const definition = sig => present(sig) ? db("SELECT md5(pg_get_functiondef(" + lit(sig) + "::regprocedure));") : null;
const beforeBodies = retained.map(definition);
assert.ok(signatures.every(present));
assert.ok(current.every(present));
assert.equal(db("SELECT to_regclass('private.c34_b14_p14_batch_offer_links') IS NOT NULL;"), "t");
assert.equal(db("SELECT count(*) FROM pg_trigger WHERE tgrelid='public.inventory_items'::regclass AND tgname IN ('c34_b14_p16_guard_direct_inventory_dml','c34_b14_p18_guard_direct_character_item_creation');"), "0");
for (const source of overlays) db(source);
db("NOTIFY pgrst,'reload schema';");
assert.equal(db("SELECT count(*) FROM pg_trigger WHERE tgrelid='public.inventory_items'::regclass AND tgname IN ('c34_b14_p16_guard_direct_inventory_dml','c34_b14_p18_guard_direct_character_item_creation') AND NOT tgisinternal AND tgenabled='O';"), "2");
assert.equal(policies(), beforePolicies);
assert.deepEqual(retained.map(definition), beforeBodies);
// The original overlay's intended grants are verified as local metadata.
for (const sig of [...signatures, "public.list_item_send_targets_v1()"].filter(present)) {
  for (const role of ["anon", "authenticated"])
    assert.equal(db("SELECT has_function_privilege(" + lit(role) + "," + lit(sig) + ",'EXECUTE');"), "f", sig);
}
for (const sig of current)
  assert.equal(db("SELECT has_function_privilege('authenticated'," + lit(sig) + ",'EXECUTE');"), "t", sig);
for (const col of ["owner_type", "owner_id", "user_id"])
  assert.equal(db("SELECT has_column_privilege('authenticated','public.inventory_items'," + lit(col) + ",'UPDATE');"), "f");
for (const col of ["is_equipped", "equip_slot", "updated_at"])
  assert.equal(db("SELECT has_column_privilege('authenticated','public.inventory_items'," + lit(col) + ",'UPDATE');"), "t");
console.log("PASS TR10F-JOINT-OVERLAYS: original P16/P18 sources coexist with all four Stage 4 policies and current offer contracts");

const success = result => { assert.ifError(result.error); return result.data; };
async function actor(role) {
  const api = createClient(process.env.DNDNEXT_TRANCHE10D_URL, process.env.DNDNEXT_TRANCHE10D_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const email = "tr10f-joint-" + randomUUID() + "@example.invalid";
  const password = "Tr10f-" + randomUUID() + "-Q7!";
  success(await api.auth.signUp({ email, password }));
  const { user } = success(await api.auth.signInWithPassword({ email, password }));
  assert.equal(success(await api.auth.getUser()).user.id, user.id);
  db("INSERT INTO public.user_profiles VALUES (" + lit(user.id) + "," + lit(role) + ");"
    + "INSERT INTO public.players(user_id,name) VALUES (" + lit(user.id) + "," + lit("10F joint fictional " + role) + ");");
  return { api, id: user.id };
}
const player = await actor("player"), recipient = await actor("player"), gm = await actor("gm");
const nonce = randomUUID();
const narrative = "Fictional 10F joint creator Story";
const args = {
  p_payload: { name: "10F joint Forge character", creation_request_id: nonce, secret: null,
    sheet: { classKey: "fighter", level: 1,
      startingEquipmentSelections: { mode: "package", classOption: "A", ruleset: "vanilla" } } },
  p_spell_choices: [], p_magic_selections: [], p_private_backstory: narrative,
};
const create = () => player.api.rpc("create_player_character_with_private_backstory_v1", args);
const character = success(await create());
assert.match(character, /^[0-9a-f-]{36}$/);
const gear = rows("public.inventory_items", "owner_id=" + lit(character));
assert.equal(gear.length, 1);
assert.deepEqual([gear[0].owner_type, gear[0].owner_id, gear[0].user_id, gear[0].item_id, gear[0].quantity,
  gear[0].is_equipped, gear[0].card_payload.startingEquipment], ["character", character, player.id, "training-dagger", 1, false, true]);
assert.equal(db("SELECT secret_text FROM public.character_backstory_secrets WHERE character_id=" + lit(character)), narrative);
assert.equal(db("SELECT copper_value FROM public.character_currency WHERE character_id=" + lit(character)), "0");
assert.equal(db("SELECT count(*) FROM public.character_level_events WHERE character_id=" + lit(character) + " AND event_type='player_character_created';"), "1");
const created = snapshot();
assert.equal(success(await create()), character);
assert.equal(db("SELECT count(*) FROM public.characters WHERE creation_request_id=" + lit(nonce)), "1");
assert.deepEqual(snapshot(), created);
console.log("PASS TR10F-JOINT-FORGE: actual source-backed gear, Story, currency, event and identical replay under both overlays");

const companion = randomUUID();
db("INSERT INTO public.characters(id,name,kind,is_hidden,state) VALUES (" + lit(companion) + ",'10F joint companion','npc',false,'resting');");
db("INSERT INTO public.character_permissions(character_id,user_id,can_control,can_inventory,can_edit,can_convert) VALUES ("
  + [lit(companion), lit(player.id), true, false, false, false].join(",") + ");");
const status = async request => success(await player.api.rpc("c34_b14_p14_my_intent_status_v1", { p_request_id: request }));
const request = randomUUID();
const offer = success(await player.api.rpc("c34_b14_p8_dispatch_item_intent_v1", {
  p_request_id: request, p_item_id: gear[0].id, p_expected_owner_type: "character",
  p_expected_owner_id: character, p_target_type: "npc", p_target_id: companion,
}));
assert.equal(offer.status, "pending");
assert.equal((await status(request)).status, "pending");
assert.deepEqual(rows("public.inventory_items", "id=" + lit(gear[0].id)), gear);
assert.equal(success(await gm.api.rpc("c34_b14_p8_gm_decide_item_offer_v1", { p_request_id: request, p_accept: true })).status, "accepted");
assert.equal((await status(request)).status, "accepted");
const delivered = rows("public.inventory_items", "id=" + lit(gear[0].id))[0];
assert.deepEqual([delivered.owner_type, delivered.owner_id, delivered.is_equipped, delivered.equip_slot], ["npc", companion, false, null]);
assert.deepEqual(delivered.card_payload, gear[0].card_payload);
console.log("PASS TR10F-JOINT-GIFT: newly Forge-created item follows current pending consent and accepted lifecycle");

const component = readFileSync(new URL("../../../components/AssignItemButton.js", import.meta.url));
assert.equal(blob(component), "dc09dc77c66896ed842d240c584225cde26581db");
const text = component.toString("utf8");
const start = text.indexOf("  function extractCardPayload(it) {");
const end = text.indexOf("\n  return (\n    <>", start);
assert.ok(start >= 0 && end > start);
const handlers = text.slice(start, end);
const rewardIds = [];
for (const name of ["Joint reward A", "Joint reward B"]) {
  const item = { id: randomUUID(), name, type: "weapon", rarity: "common", weight: "1", cost: "2", card_payload: { bonusAc: 1 } };
  const errors = [], loading = [];
  let completed = 0;
  const assign = runInNewContext(handlers + "\nhandleAssign", {
    item, ownerType: "player", ownerId: player.id, supabase: gm.api,
    setLoading: value => loading.push(value), setError: value => errors.push(value),
    onAssigned: () => { completed++; },
  });
  await assign();
  assert.deepEqual(errors, [null]);
  assert.deepEqual(loading, [true, false]);
  assert.equal(completed, 1);
  const saved = rows("public.inventory_items", "item_id=" + lit(item.id));
  assert.equal(saved.length, 1);
  rewardIds.push(saved[0].id);
}
const batchRequest = randomUUID();
const batch = success(await player.api.rpc("c34_b14_p14_dispatch_batch_intent_v1", {
  p_request_id: batchRequest, p_item_ids: rewardIds, p_expected_owner_type: "player",
  p_expected_owner_id: player.id, p_target_type: "player", p_target_id: recipient.id,
}));
assert.deepEqual(batch.receipts.map(item => item.status), ["accepted", "accepted"]);
assert.equal((await status(batchRequest)).status, "accepted");
const received = success(await recipient.api.from("inventory_items").select("*").eq("user_id", recipient.id)
  .or("owner_type.is.null,owner_type.eq.player"));
assert.deepEqual(received.map(row => row.id).sort(), rewardIds.slice().sort());
console.log("PASS TR10F-JOINT-BATCH: two actual original-manager rewards reach the other player's inventory through current batch intent");

// Run the original successor assignment witnesses again with both overlays
// actually present. These files and their assertions are unchanged.
for (const script of ["assignment.mjs", "mounted_assignment.mjs"]) {
  execFileSync(process.execPath, [new URL(script, import.meta.url).pathname], { stdio: "inherit", timeout: 180000 });
}
const after = snapshot();
assert.deepEqual(after.catalog, baseline.catalog);
assert.deepEqual(after.stock, baseline.stock);
for (const [key, idKey] of [["inventory", "id"], ["story", "character_id"], ["sheets", "character_id"]]) {
  const ids = new Set(baseline[key].map(row => row[idKey]));
  assert.deepEqual(after[key].filter(row => ids.has(row[idKey])), baseline[key], key + " preservation");
}
assert.equal(policies(), beforePolicies);
assert.deepEqual(retained.map(definition), beforeBodies);
console.log("PASS TR10F-JOINT-PRESERVATION: all original Stage 4 policies, retained function bodies and earlier inventory, Story and Sheet rows preserved");
// The existing workflow's unconditional disposable-stack teardown removes
// the entire fixture, including the temporary historical overlays.
