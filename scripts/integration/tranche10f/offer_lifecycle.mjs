import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { db, lit, requireDisposable } from "../tranche10d/composition.mjs";

// Ordinary game actions only, on the existing disposable composition.
// A declined or withdrawn gift must not remove the player's equipment.
requireDisposable();
assert.equal(process.env.DNDNEXT_TRANCHE10F_ASSIGNMENT_CONFIRM, "DISPOSABLE_AFTER_STAGE4_10E");
assert.ok(process.env.DNDNEXT_TRANCHE10D_ANON_KEY);
assert.match(db("SHOW server_version;"), /^17\./);

const success = result => {
  assert.ifError(result.error);
  return result.data;
};
async function actor(role) {
  const api = createClient(process.env.DNDNEXT_TRANCHE10D_URL, process.env.DNDNEXT_TRANCHE10D_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const email = "tr10f-offer-" + randomUUID() + "@example.invalid";
  const password = "Tr10f-" + randomUUID() + "-Q7!";
  success(await api.auth.signUp({ email, password }));
  const { user } = success(await api.auth.signInWithPassword({ email, password }));
  assert.equal(success(await api.auth.getUser()).user.id, user.id);
  db("INSERT INTO public.user_profiles VALUES (" + lit(user.id) + "," + lit(role) + ");"
    + "INSERT INTO public.players(user_id,name) VALUES(" + lit(user.id) + "," + lit("10F fictional " + role) + ");");
  return api;
}
const player = await actor("player");
const gm = await actor("gm");
const target = "00000000-0000-0000-0000-000000009873";
assert.equal(db("SELECT kind FROM public.characters WHERE id=" + lit(target)), "npc");

const cases = [];
for (const status of ["declined", "cancelled"]) {
  const character = success(await player.rpc("create_player_character_with_private_backstory_v1", {
    p_payload: { name: "10F fictional " + status + " gift", creation_request_id: randomUUID(), secret: null,
      sheet: { classKey: "fighter", level: 1,
        startingEquipmentSelections: { mode: "package", classOption: "A", ruleset: "vanilla" } } },
    p_spell_choices: [], p_magic_selections: [], p_private_backstory: "Fictional gift lifecycle",
  }));
  const item = db("SELECT id FROM public.inventory_items WHERE owner_id=" + lit(character));
  assert.match(item, /^[0-9a-f-]{36}$/);
  cases.push({ status, character, item });
}
const inventory = () => db("SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY i.id)::text,'[]') FROM public.inventory_items i;");
const baseline = inventory();
for (const { status, character, item } of cases) {
  const request = randomUUID();
  const pending = success(await player.rpc("c34_b14_p6_offer_item_v1", {
    p_request_id: request, p_item_id: item, p_source_owner_type: "character",
    p_source_owner_id: character, p_target_npc_id: target,
  }));
  assert.equal(pending.request_id, request);
  assert.equal(pending.status, "pending");
  assert.equal(inventory(), baseline, "Pending gift must not change inventory");
  const result = status === "declined"
    ? success(await gm.rpc("c34_b14_p6_decide_item_offer_v1", { p_request_id: request, p_accept: false }))
    : success(await player.rpc("c34_b14_p6_cancel_item_offer_v1", { p_request_id: request }));
  assert.equal(result.status, status);
  assert.equal(inventory(), baseline, "Uncompleted gift must preserve all existing inventory");
  console.log("PASS TR10F-OFFER-" + status.toUpperCase());
}
console.log("PASS TR10F-OFFER-PRESERVATION: both ordinary gift outcomes retained all existing inventory");
