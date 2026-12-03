import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { db, lit, requireDisposable } from "../tranche10d/composition.mjs";

// Reuse the accepted original historical P14 suite on the successor fixture.
// No new database definitions or authorization behavior are authored here.
requireDisposable();
assert.equal(process.env.CI, "true");
assert.equal(process.env.GITHUB_ACTIONS, "true");
assert.equal(process.env.DNDNEXT_TRANCHE10F_ASSIGNMENT_CONFIRM, "DISPOSABLE_AFTER_STAGE4_10E");
assert.equal(process.env.DNDNEXT_C34_LOCAL_CONFIRM, "DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY");
assert.equal(process.env.C34_P14_SIGNED_CONFIRM, "P14_STATUS_LOCAL_SIGNED_ONLY");
assert.equal(process.env.DNDNEXT_C34_LOCAL_URL, process.env.DNDNEXT_TRANCHE10D_URL);
assert.equal(process.env.DNDNEXT_C34_LOCAL_ANON_KEY, process.env.DNDNEXT_TRANCHE10D_ANON_KEY);
assert.ok(process.env.DNDNEXT_TRANCHE10D_ANON_KEY);
assert.match(db("SHOW server_version;"), /^17\./);
const held = resolve(process.argv[2] || "");
const pin = "ce2e0cee3b33fa2c665db96b24189debe0d1947b";
assert.equal(execFileSync("git", ["-C", held, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(), pin);
const prefix = "scripts/integration/c34/";
const files = [
  ["candidates/t46_p3_p4b_c2b14_p8_intent_dispatch_pg17.sql", "5a19e580f988a4dc3500e9811683c861bb5e0e91"],
  ["candidates/t46_p3_p4b_c2b14_p8_gm_offer_settlement_pg17.sql", "37b560b08d3824cee9415456d5229b1d74c98495"],
  ["candidates/t46_p3_p4b_c2b14_p14_offer_status_and_links_pg17.sql", "2805cd107b3fc1964946e4deaffe1ed03ffcc779"],
  ["run_t46_p3_p4b_c2b14_p14_status_signed.mjs", "1f4f31ac164e88c2051acd9a8e379bd3c9e7e25b"],
];
const originals = files.map(([name, sha]) => {
  const file = resolve(held, prefix + name);
  const bytes = readFileSync(file);
  assert.equal(createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex"), sha, name);
  return { file, content: bytes.toString("utf8") };
});
assert.equal(db("SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass;"), "4");
const protectedRows = () => JSON.parse(db(
  "SELECT jsonb_build_object('catalog',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) FROM public.items_catalog t),"
  + "'stock',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) FROM public.character_stock t),"
  + "'inventory',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.id),'[]'::jsonb) FROM public.inventory_items t),"
  + "'story',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) FROM public.character_backstory_secrets t))"
));
const policies = () => db("SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY policyname)::text,'[]') FROM pg_policies p WHERE schemaname='public' AND tablename='inventory_items';");
const baseline = protectedRows();
const baselinePolicies = policies();
const success = result => { assert.ifError(result.error); return result.data; };
async function actor(role) {
  const who = createClient(process.env.DNDNEXT_TRANCHE10D_URL, process.env.DNDNEXT_TRANCHE10D_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const email = "tr10f-p14-" + randomUUID() + "@example.invalid";
  const password = "Tr10f-" + randomUUID() + "-Q7!";
  success(await who.auth.signUp({ email, password }));
  const { user } = success(await who.auth.signInWithPassword({ email, password }));
  assert.equal(success(await who.auth.getUser()).user.id, user.id);
  db("INSERT INTO public.user_profiles VALUES (" + lit(user.id) + "," + lit(role) + ");"
    + "INSERT INTO public.players(user_id,name) VALUES (" + lit(user.id) + "," + lit("10F fictional batch " + role) + ");");
  return { who, id: user.id };
}
const roles = { OWNER: await actor("player"), OUTSIDER: await actor("player"), GM: await actor("gm") };
const forgeSource = success(await roles.OWNER.who.rpc("create_player_character_with_private_backstory_v1", {
  p_payload: { name: "10F batch Forge source", creation_request_id: randomUUID(), secret: null,
    sheet: { classKey: "fighter", level: 1, startingEquipmentSelections: { mode: "package", classOption: "A", ruleset: "vanilla" } } },
  p_spell_choices: [], p_magic_selections: [], p_private_backstory: "Fictional batch source Story",
}));
assert.match(forgeSource, /^[0-9a-f-]{36}$/);
const hired = randomUUID();
db("INSERT INTO public.characters(id,name,kind,is_hidden,state) VALUES (" + lit(hired)
  + ",'10F fictional hired companion','npc',false,'resting');");
db("INSERT INTO public.character_permissions(character_id,user_id,can_control,can_inventory,can_edit,can_convert) VALUES ("
  + [lit(hired), lit(roles.OWNER.id), true, false, false, false].join(",") + ");");

// Install unchanged historical P8 prerequisites into the disposable database,
// after the previous P6/7 and ordinary assignment/gift tests have completed.
db(originals[0].content);
db(originals[1].content);
db("NOTIFY pgrst,'reload schema';");
const { runC34B14P14StatusSigned } = await import(pathToFileURL(originals[3].file));
await runC34B14P14StatusSigned({
  env: process.env, sql: db, q: lit, lit, roles, hired, forgeSource,
});
const after = protectedRows();
assert.deepEqual(after.catalog, baseline.catalog);
assert.deepEqual(after.stock, baseline.stock);
const beforeInventoryIds = new Set(baseline.inventory.map(row => row.id));
assert.deepEqual(after.inventory.filter(row => beforeInventoryIds.has(row.id)), baseline.inventory);
const beforeStoryIds = new Set(baseline.story.map(row => row.character_id));
assert.deepEqual(after.story.filter(row => beforeStoryIds.has(row.character_id)), baseline.story);
assert.equal(policies(), baselinePolicies);
console.log("PASS TR10F-P14-PRESERVATION: original P14 suite completed and previous Forge, inventory, Story and catalog rows retained");
