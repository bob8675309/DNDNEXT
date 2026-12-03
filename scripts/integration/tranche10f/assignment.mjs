import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createClient } from "@supabase/supabase-js";
import { db, lit, requireDisposable } from "../tranche10d/composition.mjs";

// Positive application contract only, after the existing Stage 4 and 10E gates.
// Uses the exact original assignment handler and normal signed inventory reader.
requireDisposable();
assert.equal(process.env.DNDNEXT_TRANCHE10F_ASSIGNMENT_CONFIRM, "DISPOSABLE_AFTER_STAGE4_10E");
assert.ok(process.env.DNDNEXT_TRANCHE10D_ANON_KEY);
assert.match(db("SHOW server_version;"), /^17\./);
const bytes = readFileSync(new URL("../../../components/AssignItemButton.js", import.meta.url));
assert.equal(createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex"),
  "dc09dc77c66896ed842d240c584225cde26581db");
const source = bytes.toString("utf8");
const start = source.indexOf("  function extractCardPayload(it) {");
const end = source.indexOf("\n  return (\n    <>", start);
assert.ok(start >= 0 && end > start);
const handlers = source.slice(start, end);
const targets = [
  ["npc", "00000000-0000-0000-0000-000000009873"],
  ["merchant", "00000000-0000-0000-0000-000000009870"],
];
for (const [kind, id] of targets) {
  assert.equal(db("SELECT kind FROM public.characters WHERE id=" + lit(id)), kind);
}
assert.equal(db("SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass;"), "4");
const success = result => { assert.ifError(result.error); return result.data; };
const rows = where => JSON.parse(db("SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb) FROM public.inventory_items i WHERE " + where));
const before = rows("true");
const createdIds = [];
const managers = [];
for (const role of ["admin", "gm", "dm"]) {
  const api = createClient(process.env.DNDNEXT_TRANCHE10D_URL, process.env.DNDNEXT_TRANCHE10D_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const email = "tr10f-assignment-" + randomUUID() + "@example.invalid";
  const password = "Tr10f-" + randomUUID() + "-Q7!";
  success(await api.auth.signUp({ email, password }));
  const { user } = success(await api.auth.signInWithPassword({ email, password }));
  assert.equal(success(await api.auth.getUser()).user.id, user.id);
  // Ordinary synthetic manager identities, using the existing Stage 4 fixture setup.
  db("INSERT INTO public.user_profiles VALUES (" + lit(user.id) + "," + lit(role) + ");");
  managers.push({ role, api });
  for (const [ownerType, ownerId] of targets) {
    const item = {
      id: randomUUID(), name: "10F training shield", type: "armor", rarity: "common",
      item_description: "Fictional assignment witness", weight: "6", cost: "10",
      bonusAc: 2, card_payload: { bonusSavingThrow: 1 },
    };
    const loading = [], errors = [];
    let completed = 0;
    const assign = runInNewContext(handlers + "\nhandleAssign", {
      item, ownerType, ownerId, supabase: api,
      setLoading: value => loading.push(value), setError: value => errors.push(value),
      onAssigned: () => { completed++; },
    });
    await assign();
    assert.deepEqual(errors, [null], role + " " + ownerType + " original assignment result");
    assert.deepEqual(loading, [true, false]);
    assert.equal(completed, 1);
    // Inspect only the fictional item just submitted, using the local fixture connection.
    const saved = rows("item_id=" + lit(item.id));
    assert.equal(saved.length, 1);
    const record = saved[0];
    assert.deepEqual([record.owner_type, record.owner_id, record.item_name, record.item_type,
      record.item_rarity, record.item_description, record.item_weight, record.item_cost, record.is_equipped],
      [ownerType, ownerId, item.name, item.type, item.rarity, item.item_description, item.weight, item.cost, false]);
    assert.equal(record.card_payload.bonusAc, 2);
    assert.equal(record.card_payload.bonusSavingThrow, 1);
    createdIds.push(record.id);
    // Separate read matching pages/inventory.js for NPC and merchant inventory.
    const inventory = success(await api.from("inventory_items").select("*")
      .order("created_at", { ascending: false }).eq("owner_type", ownerType).eq("owner_id", ownerId));
    const displayed = inventory.filter(row => row.id === record.id);
    assert.equal(displayed.length, 1, role + " " + ownerType + " inventory reader");
    assert.deepEqual(displayed[0], record);
    console.log("PASS TR10F-ASSIGNMENT-" + role.toUpperCase() + "-" + ownerType.toUpperCase());
  }
}
assert.equal(new Set(createdIds).size, 6);
const after = rows("true");
assert.equal(after.length, before.length + 6);
assert.deepEqual(after.filter(row => !createdIds.includes(row.id)), before);
console.log("PASS TR10F-ASSIGNMENT-PRESERVATION: six original assignment operations and separate inventory reads; existing inventory unchanged");

// Separately verify the ordinary manager-to-player reward contract. The
// receiving account reads its own inventory through the existing page query.
const recipient = createClient(process.env.DNDNEXT_TRANCHE10D_URL, process.env.DNDNEXT_TRANCHE10D_ANON_KEY,
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
const recipientEmail = "tr10f-reward-" + randomUUID() + "@example.invalid";
const recipientPassword = "Tr10f-" + randomUUID() + "-Q7!";
success(await recipient.auth.signUp({ email: recipientEmail, password: recipientPassword }));
const { user: receivingPlayer } = success(await recipient.auth.signInWithPassword({
  email: recipientEmail, password: recipientPassword,
}));
assert.equal(success(await recipient.auth.getUser()).user.id, receivingPlayer.id);
db("INSERT INTO public.user_profiles VALUES (" + lit(receivingPlayer.id) + ",'player');"
  + "INSERT INTO public.players(user_id,name) VALUES (" + lit(receivingPlayer.id) + ",'10F fictional reward recipient');");
const rewardBaseline = rows("true");
const rewardIds = [];
for (const { role, api } of managers) {
  const item = {
    id: randomUUID(), name: "10F fictional adventuring reward " + role,
    type: "armor", rarity: "common", item_description: "Fictional earned campaign reward",
    weight: "6", cost: "10", bonusAc: 2, card_payload: { bonusSavingThrow: 1 },
  };
  const loading = [], errors = [];
  let completed = 0;
  const assign = runInNewContext(handlers + "\nhandleAssign", {
    item, ownerType: "player", ownerId: receivingPlayer.id, supabase: api,
    setLoading: value => loading.push(value), setError: value => errors.push(value),
    onAssigned: () => { completed++; },
  });
  await assign();
  assert.deepEqual(errors, [null], role + " player reward completion");
  assert.deepEqual(loading, [true, false]);
  assert.equal(completed, 1);
  const saved = rows("item_id=" + lit(item.id));
  assert.equal(saved.length, 1);
  const record = saved[0];
  assert.deepEqual([record.owner_type, record.owner_id, record.user_id, record.item_name,
    record.item_type, record.item_rarity, record.item_description, record.item_weight,
    record.item_cost, record.is_equipped],
    ["player", receivingPlayer.id, receivingPlayer.id, item.name, item.type, item.rarity,
      item.item_description, item.weight, item.cost, false]);
  assert.equal(record.card_payload.bonusAc, 2);
  assert.equal(record.card_payload.bonusSavingThrow, 1);
  rewardIds.push(record.id);
  const received = success(await recipient.from("inventory_items").select("*")
    .order("created_at", { ascending: false }).eq("user_id", receivingPlayer.id)
    .or("owner_type.is.null,owner_type.eq.player"));
  assert.deepEqual(received.filter(row => row.id === record.id), [record]);
  assert.deepEqual(received.map(row => row.id).sort(), [...rewardIds].sort());
  console.log("PASS TR10F-PLAYER-REWARD-" + role.toUpperCase());
}
assert.equal(new Set(rewardIds).size, 3);
const rewardAfter = rows("true");
assert.equal(rewardAfter.length, rewardBaseline.length + 3);
assert.deepEqual(rewardAfter.filter(row => !rewardIds.includes(row.id)), rewardBaseline);
console.log("PASS TR10F-PLAYER-REWARD-PRESERVATION: three manager rewards received by player; prior inventory unchanged");
