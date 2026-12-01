import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { db, install, lit, prepare, requireDisposable, withSources } from "./composition.mjs";

const [heldRoot] = process.argv.slice(2);
const milestone = (name, detail) => console.log(`PASS TR10D-${name}: ${detail}`);
const narrative = "TR10D synthetic creator-private Story";
const marker = "TR10D_CANONICAL_SHEET";
const merchant = "00000000-0000-0000-0000-000000009870";
const npc = "00000000-0000-0000-0000-000000009873";
const stock = "00000000-0000-0000-0000-000000009871";
const originalItem = "00000000-0000-0000-0000-000000009872";
const select = (table, where = "true") => `SELECT * FROM ${table} WHERE ${where}`;
const digest = queries => db(`SELECT md5(jsonb_build_array(${queries.map(query =>
  `(SELECT coalesce(jsonb_agg(to_jsonb(probe) ORDER BY to_jsonb(probe)::text),'[]'::jsonb) FROM (${query}) AS probe)`
).join(",")})::text);`);

const stable = [
  select("public.items_catalog"), select("public.spells_catalog"), select("public.character_stock"),
  select("public.characters", `id IN (${lit(merchant)},${lit(npc)})`), select("public.inventory_items", `id=${lit(originalItem)}`),
];
const lifecycle = [
  "characters", "character_sheets", "character_progression", "character_permissions",
  "character_spells", "character_currency", "character_level_events", "inventory_items", "players",
].map(name => select(`public.${name}`));
const atomicState = () => digest([
  ...stable, ...lifecycle,
  `SELECT conname,convalidated,pg_get_constraintdef(oid) AS definition FROM pg_constraint
    WHERE conrelid='public.inventory_items'::regclass`,
  `SELECT tablename,policyname,roles,cmd,qual,with_check FROM pg_policies
    WHERE schemaname='public' AND tablename IN ('inventory_items','characters','character_sheets')`,
  `SELECT relname,relacl FROM pg_class WHERE oid IN ('public.characters'::regclass,'public.inventory_items'::regclass)`,
  `SELECT attname,attacl FROM pg_attribute WHERE attrelid='public.characters'::regclass AND attnum>0`,
  `SELECT to_regclass('private.character_creator_attribution') IS NULL AS no_creator,
    to_regclass('public.character_backstory_secrets') IS NULL AS no_story,
    to_regprocedure('public.get_npc_profile_visible_v1(uuid)') IS NULL AS no_profile,
    to_regprocedure('public.get_npc_dossier_admin_v1(uuid)') IS NULL AS no_dossier`,
]);
const signedState = () => digest([
  ...stable, ...lifecycle, select("private.player_creation_intent_reservations_v1"),
  select("private.character_creator_attribution"), select("public.character_backstory_secrets"),
  select("public.character_public_secret_revelations"),
]);

function success(result) {
  assert.ifError(result.error);
  return result.data;
}

function rejected(result, code, message) {
  assert.ok(result.error, `Expected SQLSTATE ${code}`);
  assert.equal(result.error.code, code, result.error.message);
  if (message) assert.match(result.error.message, message);
}

async function rpc(api, name, args) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const result = await api.rpc(name, args);
    if (result.error?.code !== "PGRST202" || attempt === 29) return result;
    // Schema reload is asynchronous. No retry for a SQL or authorization error.
    await sleep(300);
  }
}

async function makeActor(api, label, role) {
  const email = `tr10d-${label}-${randomUUID()}@example.invalid`;
  const password = `Tr10d-${randomUUID()}-Q7!`;
  success(await api.auth.signUp({ email, password }));
  const { user } = success(await api.auth.signInWithPassword({ email, password }));
  assert.equal(success(await api.auth.getUser()).user.id, user.id);
  db(`INSERT INTO public.user_profiles VALUES (${lit(user.id)},${lit(role)});`);
  return { api, id: user.id };
}

function gearInput(nonce, option = "A") {
  return {
    p_payload: {
      name: "10D original Forge equipment",
      creation_request_id: nonce,
      secret: null,
      sheet: { classKey: "fighter", level: 1, marker,
        startingEquipmentSelections: { mode: "package", classOption: option, ruleset: "vanilla" } },
    },
    p_spell_choices: [],
    p_magic_selections: [],
  };
}

const storyRpc = "create_player_character_with_private_backstory_v1";
const inventory = actor => actor.api.from("inventory_items");
const rowsFor = async (actor, itemId) => success(await inventory(actor).select("id").eq("id", itemId));
const itemValues = (actor, ownerType, ownerId) => ({
  user_id: actor.id, owner_type: ownerType, owner_id: ownerId, item_name: "10D disposable DML probe",
  card_payload: {},
});

async function run(input) {
  prepare(input);
  db(`INSERT INTO public.characters(id,name,kind,secret) VALUES (
    ${lit(npc)},'10D existing ordinary NPC','npc','10D synthetic unrelated GM narrative');`);
  const makeApi = () => createClient(process.env.DNDNEXT_TRANCHE10D_URL, process.env.DNDNEXT_TRANCHE10D_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const actors = {};
  for (const [label, role] of Object.entries({
    creator: "player", delegate: "player", outsider: "player", admin: "admin",
    gm: "gm", dm: "dm", unknown: "unknown", upper: "GM",
  })) actors[label] = await makeActor(makeApi(), label, role);
  const { creator, delegate, outsider, admin, gm, dm, unknown, upper } = actors;
  const protectedBefore = digest(stable);
  assert.equal(db(`SELECT qty || ':' || price_gp FROM public.character_stock WHERE id=${lit(stock)};`), "2:1");

  const nonce = randomUUID();
  const gear = gearInput(nonce);
  const prior = atomicState();
  rejected(await rpc(creator.api, "create_player_character_v3", gear), "23514", /inventory_items_owner_type_chk/);
  assert.equal(atomicState(), prior);
  milestone("LEGACY", "Real signed original v3 deferred equipment failed with 23514 / inventory_items_owner_type_chk and rolled back");

  install(input, atomicState, milestone);
  assert.equal(digest(stable), protectedBefore);
  const rollbackBefore = signedState();
  const invalid = { ...gearInput(randomUUID(), "B"), p_private_backstory: narrative };
  rejected(await rpc(creator.api, storyRpc, invalid), "P0001", /valid source-backed class starting equipment package/);
  assert.equal(signedState(), rollbackBefore);
  milestone("SIGNED-ROLLBACK", "Invalid class package failed in the original deferred writer and rolled back Story, item, currency, account, event and nonce");

  const args = { ...gear, p_private_backstory: narrative };
  const character = success(await rpc(creator.api, storyRpc, args));
  assert.match(character, /^[0-9a-f-]{36}$/);
  const characterId = lit(character);
  const creatorId = lit(creator.id);
  const where = `character_id=${characterId}`;
  assert.equal(db(`SELECT concat_ws(':',creation_request_id,kind,is_hidden::text) FROM public.characters WHERE id=${characterId};`),
    `${nonce}:npc:true`);
  assert.equal(db(`SELECT creator_user_id FROM private.character_creator_attribution WHERE ${where};`), creator.id);
  assert.equal(db(`SELECT secret_text FROM public.character_backstory_secrets WHERE ${where};`), narrative);
  assert.equal(db(`SELECT concat_ws(':',owner_user_id,character_id,octet_length(intent_sha256))
    FROM private.player_creation_intent_reservations_v1 WHERE request_id=${lit(nonce)};`),
    `${creator.id}:${character}:32`);
  assert.equal(db(`SELECT concat_ws(':',class_level,experience_points,created_by)
    FROM public.character_progression WHERE ${where};`), `1:0:${creator.id}`);
  assert.equal(db(`SELECT concat_ws(':',copper_value,source_breakdown->>'mode',updated_by)
    FROM public.character_currency WHERE ${where};`), `0:package:${creator.id}`);
  assert.match(db(`SELECT id FROM public.character_level_events WHERE ${where}
    AND event_type='player_character_created' AND created_by=${creatorId};`), /^[0-9a-f-]{36}$/);
  assert.deepEqual(JSON.parse(db(`SELECT jsonb_build_array(sheet->>'marker',sheet#>>'{startingEquipmentSummary,0,itemKey}',
    sheet->>'startingCurrencyCopper') FROM public.character_sheets WHERE ${where};`)),
    [marker, "training-dagger", "0"]);
  assert.equal(db(`SELECT count(*) FROM public.characters WHERE creation_request_id=${lit(nonce)};`), "1");
  const item = JSON.parse(db(`SELECT to_jsonb(i) FROM public.inventory_items i WHERE owner_id=${characterId};`));
  assert.deepEqual([item.user_id, item.owner_type, item.owner_id, item.item_id, item.quantity, item.is_equipped,
    item.card_payload.startingEquipment, item.card_payload.startingEquipmentScope, item.card_payload.startingEquipmentOption],
    [creator.id, "character", character, "training-dagger", 1, false, true, "class", "A"]);
  const story = actor => actor.api.from("character_backstory_secrets").select("secret_text").eq("character_id", character);
  assert.deepEqual(success(await story(creator)), [{ secret_text: narrative }]);
  assert.deepEqual(success(await story(outsider)), []);
  assert.doesNotMatch(db(`SELECT sheet FROM public.character_sheets WHERE ${where};`), /TR10D synthetic creator-private Story/);
  milestone("FORGE", "Same failed nonce now creates one source-materialized item, zero-copper package, canonical Sheet, creator Story and creation event");

  const created = signedState();
  assert.equal(success(await rpc(creator.api, storyRpc, args)), character);
  rejected(await rpc(creator.api, storyRpc, { ...args, p_private_backstory: "altered" }), "22023");
  assert.equal(signedState(), created, "Replay changed persisted character, inventory, currency, Story or event rows");
  milestone("REPLAY", "Identical signed replay returned the same ID without writes; changed Story returned 22023");

  const flags = async (actor, edit, inv, convert) => {
    db(`INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert)
      VALUES(${characterId},${lit(actor.id)},${edit},${inv},${convert})
      ON CONFLICT(character_id,user_id) DO UPDATE SET
        can_edit=EXCLUDED.can_edit,can_inventory=EXCLUDED.can_inventory,can_convert=EXCLUDED.can_convert;`);
    const access = success(await actor.api.from("character_permissions")
      .select("can_edit,can_inventory,can_convert").eq("character_id", character).eq("user_id", actor.id).single());
    assert.deepEqual(access, { can_edit: edit, can_inventory: inv, can_convert: convert });
  };
  for (const [edit, inv, convert] of [[false, true, false], [true, false, false], [false, false, true]]) {
    await flags(creator, edit, inv, convert);
    assert.deepEqual(await rowsFor(creator, item.id), edit || inv ? [{ id: item.id }] : []);
    await flags(delegate, edit, inv, convert);
    assert.deepEqual(await rowsFor(delegate, item.id), [], "A foreign grant alone must not pass the item account-owner prerequisite");
    const sheet = success(await delegate.api.from("character_sheets").select("sheet").eq("character_id", character).maybeSingle());
    assert.equal(sheet?.sheet?.marker, edit ? marker : undefined);
    assert.deepEqual(success(await story(delegate)), []);
  }
  assert.deepEqual(await rowsFor(outsider, item.id), []);
  const revoked = signedState();
  rejected(await rpc(creator.api, storyRpc, args), "42501");
  assert.equal(signedState(), revoked);
  milestone("SCOPED-READ", "Own account needs inventory or edit; convert alone and foreign delegates cannot read raw gear; revoked replay returned 42501");

  await flags(creator, true, false, false);
  assert.deepEqual(await rowsFor(creator, item.id), [{ id: item.id }]);
  const beforeDml = signedState();
  rejected(await inventory(creator).insert(itemValues(creator, "character", character)), "42501");
  assert.deepEqual(success(await inventory(creator).update({ owner_type: "player", owner_id: creator.id })
    .eq("id", item.id).select("id")), []);
  assert.deepEqual(success(await inventory(creator).delete().eq("id", item.id).select("id")), []);
  rejected(await makeApi().from("inventory_items").select("id").eq("id", item.id), "42501");
  assert.equal(signedState(), beforeDml);
  for (const [kind, owner] of [["player", creator.id], ["npc", npc], ["merchant", merchant]]) {
    const entry = success(await inventory(creator).insert(itemValues(creator, kind, owner)).select("id,owner_type").single());
    assert.equal(entry.owner_type, kind);
    assert.equal(success(await inventory(creator).update({ item_name: "10D legacy owner edit" })
      .eq("id", entry.id).select("id").single()).id, entry.id);
    assert.equal(success(await inventory(creator).delete().eq("id", entry.id).select("id").single()).id, entry.id);
  }
  assert.equal(signedState(), beforeDml);
  milestone("DIRECT-DML", "Character mint returned 42501; laundering and delete touched zero rows; anonymous denied and three signed legacy categories retained");

  for (const actor of [admin, gm, dm]) {
    assert.deepEqual(await rowsFor(actor, item.id), [{ id: item.id }]);
    const probe = success(await inventory(actor).insert(itemValues(actor, "character", character)).select("id").single());
    assert.equal(success(await inventory(actor).update({ item_name: "10D manager edit" })
      .eq("id", probe.id).select("id").single()).id, probe.id);
    assert.equal(success(await inventory(actor).delete().eq("id", probe.id).select("id").single()).id, probe.id);
  }
  for (const actor of [unknown, upper, outsider]) {
    assert.deepEqual(await rowsFor(actor, item.id), []);
    rejected(await inventory(actor).insert(itemValues(actor, "character", character)), "42501");
  }
  db(`UPDATE public.user_profiles SET role='player' WHERE id=${lit(dm.id)};`);
  assert.deepEqual(await rowsFor(dm, item.id), []);
  rejected(await inventory(dm).insert(itemValues(dm, "character", character)), "42501");
  milestone("MANAGERS", "Exact admin/gm/dm passed read and bounded CRUD while uppercase, unknown, outsider and demoted same-session DM failed");

  assert.equal(digest(stable), protectedBefore, "Original merchant, narrative, stock, item or catalog changed");
  assert.equal(signedState(), beforeDml, "Signed inventory probes changed unrelated rows or source-owned Forge state");
  for (const [signature, hash] of Object.entries({
    "private.can_access_character_v1(uuid,text)": "97b5e6b059e6467e24c4283fe420c83e",
    "private.materialize_player_forge_starting_equipment_v1(uuid)": "653e1b9d7cc47dcff2cef33a674b97f4",
    "private.apply_structured_crafting_traits_v1()": "108bfc2599d75e7298f65ce326f16173",
    "private.apply_smithing_affinity_polish_v4()": "5d51cf335ff880939ae0df4c4152bdbd",
  })) assert.equal(db(`SELECT md5(pg_get_functiondef(${lit(signature)}::regprocedure));`), hash);
  milestone("PRESERVATION", "Protected row digests and all four installed engine fingerprints survived; synthetic stock, GM narrative and canonical Forge rows retained");
}

process.on("uncaughtExceptionMonitor", error => {
  const frame = error.stack?.match(/tranche10d\/[\w.-]+\.mjs:\d+:\d+/)?.[0] ?? "setup";
  console.log(`::error title=Stage 4 acceptance failed::${frame} ${String(error.message).split("\n")[0].slice(0,160)}`);
});
requireDisposable();
assert.ok(process.env.DNDNEXT_TRANCHE10D_ANON_KEY);
await withSources(heldRoot, run);
