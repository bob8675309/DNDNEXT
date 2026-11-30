import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { db, lit } from "../tranche10a/fixture_setup.mjs";
import { guard } from "../tranche10a/sources.mjs";
import { optIn } from "./sources.mjs";

function segment(source, before, after) {
 const start = source.indexOf(before);
 const end = source.indexOf(after, start + before.length);
 assert.ok(start >= 0 && end > start, "Missing 10C SQL source boundary: " + before);
 return source.slice(start, end);
}
function fn(source, name) {
 const start = source.toLowerCase().indexOf("create or replace function " + name + "(");
 assert.ok(start >= 0, "Missing 10C SQL function: " + name);
 const code = source.slice(start);
 const end = /\n(?:\$\$|\$function\$|\$fn\$);/.exec(code);
 assert.ok(end);
 return code.slice(0, end.index + end[0].length);
}

export async function prepareFixture({ workdir, users, character, other }) {
 assert.ok(guard());
 assert.equal(process.env.DNDNEXT_TRANCHE10C_CONFIRM, optIn);
 assert.ok(workdir.startsWith(process.env.RUNNER_TEMP + "/tranche10a-"));
 const read = path => readFileSync(join(workdir, path), "utf8");
 const stage = read("scripts/integration/c34/candidates/t46_progression_visibility_discovery_pg17.sql");
 const store = read("scripts/integration/c34/candidates/t46_p3_p4b_c2_merchant_buy_pg17.sql");
 const inv = read("scripts/fixtures/p1_3_original_merchant_inventory_extension_pg17.sql");
 const merchant = randomUUID();
 const merchantName = "10C Lantern Wares";
 const clue = "10C Curated Lantern Clue";
 const item = "10C Fixture Satchel";
 db(`
 BEGIN;
 DO $check$
 BEGIN
 IF current_database() <> 'postgres' OR current_setting('server_version_num')::int < 170000
  OR to_regclass('private.character_creator_attribution') IS NULL
  OR to_regclass('public.character_public_secret_revelations') IS NULL
  OR to_regclass('public.inventory_items') IS NOT NULL
  OR to_regclass('public.character_stock') IS NOT NULL
  OR to_regprocedure('public.c34_game_manager_capabilities_research_v1()') IS NULL
 THEN RAISE EXCEPTION '10C requires unchanged disposable 10B Stage 1–3'; END IF;
 END $check$;
 ${fn(read("sql/20260710_02_character_progression_foundation.sql"), "private.can_manage_character_progression_v1")}
 ${fn(read("sql/20260710_04_character_xp_level_up_review.sql"), "public.can_manage_character_progression_v1")}
 REVOKE ALL ON FUNCTION public.can_manage_character_progression_v1(uuid) FROM PUBLIC,anon;
 GRANT EXECUTE ON FUNCTION public.can_manage_character_progression_v1(uuid) TO authenticated;
 ${segment(stage, "CREATE TABLE private.c34_t46_progression_discoveries", "REVOKE EXECUTE ON FUNCTION public.get_character_progression_v1")}
 ${segment(store, "CREATE TABLE public.character_stock(", "CREATE TABLE IF NOT EXISTS public.player_wallets")}
 ${segment(inv, "CREATE TABLE public.inventory_items(", "-- The **two actual live CHECK definitions**")}
 -- Fixture-only SELECT for the exact original inventory page's target read.
 -- No INSERT/UPDATE/DELETE or inventory writer/transfer/commerce authority.
 ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
 REVOKE ALL ON public.inventory_items FROM PUBLIC,anon,authenticated;
 GRANT SELECT ON public.inventory_items TO authenticated;
 CREATE POLICY tr10c_fixture_read ON public.inventory_items FOR SELECT TO authenticated
 USING (
  (owner_type='npc' AND private.can_access_character_v1(owner_id::uuid,'inventory'))
  OR (owner_type='merchant' AND private.current_user_is_admin())
 );
 UPDATE public.user_profiles SET role='dm' WHERE id=${lit(users.dm.id)};
 INSERT INTO public.characters(id,name,kind,description,is_hidden,storefront_enabled)
 VALUES(${lit(merchant)},${lit(merchantName)},'merchant','A synthetic merchant navigation witness',false,true);
 INSERT INTO public.inventory_items(item_id,item_name,owner_type,owner_id,card_payload)
 VALUES('tr10c-satchel',${lit(item)},'npc',${lit(character)},jsonb_build_object('name',${lit(item)},'display_name',${lit(item)}));
 INSERT INTO public.character_progression(character_id,class_id,class_level,experience_points,pending_level_up,created_by)
 SELECT ${lit(other)},class_id,class_level,experience_points,false,created_by
 FROM public.character_progression WHERE character_id=${lit(character)};
 NOTIFY pgrst, 'reload schema';
 COMMIT;
 `);
 let ready;
 for (let n = 0; n < 40; n++) {
  ready = await users.gm.api.rpc("can_manage_character_progression_v1", {p_character_id:character});
  if (!ready.error || ready.error.code !== "PGRST202") break;
  await sleep(200);
 }
 assert.ifError(ready.error);
 assert.equal(ready.data, true);
 const publish = await users.gm.api.from("character_public_secret_revelations")
  .upsert({character_id:other, public_text:clue, is_revealed:true});
 assert.ifError(publish.error);
 const adjudicate = await users.gm.api.rpc("c34_t46_set_progression_discovery_v1", {
  p_character_id:other, p_viewer_user_id:users.inventory.id, p_field_key:"class",
  p_revealed:true, p_source:"gm_direct", p_note:"Synthetic 10C witness",
 });
 assert.ifError(adjudicate.error);
 assert.equal(adjudicate.data.fieldKey, "class");
 const authority = db(`SELECT concat(
  has_table_privilege('authenticated','public.inventory_items','INSERT')::int,
  has_table_privilege('authenticated','public.inventory_items','UPDATE')::int,
  has_table_privilege('authenticated','public.inventory_items','DELETE')::int);`);
 assert.equal(authority, "000");
 return { merchant, merchantName, clue, item };
}
