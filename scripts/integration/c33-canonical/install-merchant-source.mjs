import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { pathToFileURL } from "node:url";

for (const [key, value] of Object.entries({
  GITHUB_ACTIONS: "true", PGHOST: "127.0.0.1", PGPORT: "54322", PGDATABASE: "postgres",
  PGUSER: "postgres", DNDNEXT_TRANCHE10D_URL: "http://127.0.0.1:54321",
})) assert.equal(process.env[key], value, key);
assert.ok(!process.env.PGSERVICE && !process.env.PGHOSTADDR);
const held = path.resolve(process.argv[2]);
const root = "scripts/integration/c34/";
assert.equal(execFileSync("git", ["-C", held, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  "ce2e0cee3b33fa2c665db96b24189debe0d1947b");
function pin(file, blob) {
  const name = path.join(held, file);
  assert.equal(execFileSync("git", ["hash-object", name], { encoding: "utf8" }).trim(), blob, file);
  return name;
}
const buyerPath = pin("scripts/fixtures/forge_original_merchant_buy_source_pg17.sql", "72fd9f0f80a83adaec67caf80a762e238f1dcd8c");
const guardPath = pin(root + "candidates/t46_p3_p4b_c2b_merchant_eligibility_guard.mjs", "bde3cb3bd79a20fa2777a902c8e091d591d56f28");
const walletPath = pin(root + "t29_hosted_original_commerce_procs.json", "8928aaf6c90ce10cd2fad84d1bd1fae2a33b07f4");
const t29Path = pin(root + "t29_disposable_commerce_role_gate_pg17.sql", "c87a71603feb81a50886a5a59b9a0036206818f8");
const { buildC2B2GuardedOriginalBuyer } = await import(pathToFileURL(guardPath));
const original = readFileSync(buyerPath, "utf8");
const t29 = readFileSync(t29Path, "utf8");
const wallet = JSON.parse(readFileSync(walletPath, "utf8")).functions.wallet_get;
const helper = t29.slice(
  t29.indexOf("CREATE OR REPLACE FUNCTION private.current_user_can_manage_player_gold_v1"),
  t29.indexOf("REVOKE ALL ON FUNCTION private.current_user_can_manage_merchant_stock_v1"),
);
const anchor = "target <> caller and caller_role = 'player'";
assert.equal(wallet.definition.split(anchor).length, 2);
const guardedWallet = wallet.definition.replace(anchor, "target <> caller and not private.current_user_can_manage_player_gold_v1(target)");
const sql = input => execFileSync("psql", ["-XqAt", "-v", "ON_ERROR_STOP=1"], { input, encoding: "utf8" }).trim();
assert.match(sql("SHOW server_version;"), /^17\./);
assert.equal(sql("SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass"), "4");
assert.equal(sql("SELECT to_regprocedure('public.c34_b14_p14_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)') IS NOT NULL"), "t");
const acl = (func, allowed = true) => `REVOKE ALL ON FUNCTION ${func} FROM PUBLIC,anon,authenticated;${allowed ?
  "GRANT EXECUTE ON FUNCTION "+func+" TO authenticated;" : ""}`;
const buys = "public.buy_from_merchant(uuid,uuid,integer)", wallets = "public.wallet_get(uuid)";
sql(`
 BEGIN;
 ALTER TABLE public.character_stock ADD COLUMN IF NOT EXISTS item_id text;
 ALTER TABLE public.character_stock ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
 ALTER TABLE public.player_wallets ADD COLUMN IF NOT EXISTS gp numeric NOT NULL DEFAULT 0;
 ALTER TABLE public.player_wallets ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
 CREATE TABLE IF NOT EXISTS public.player_recipes (
   player_id uuid NOT NULL, recipe_id uuid NOT NULL, discovered_at timestamptz,
   PRIMARY KEY(player_id, recipe_id)
 );
 ALTER TABLE public.player_recipes ENABLE ROW LEVEL SECURITY;
 REVOKE ALL ON public.player_recipes, public.player_wallets FROM PUBLIC,anon,authenticated;
 ALTER TABLE public.character_stock ENABLE ROW LEVEL SECURITY;
 REVOKE ALL ON public.character_stock FROM PUBLIC,anon,authenticated;
 GRANT SELECT ON public.character_stock TO authenticated;
 CREATE POLICY canonical_commerce_visible_stock ON public.character_stock
   FOR SELECT TO authenticated USING (EXISTS (
     SELECT 1 FROM public.characters c WHERE c.id=character_id AND c.kind='merchant'
       AND c.is_hidden IS NOT TRUE AND c.storefront_enabled IS TRUE
   ));
 ${original}
 ${acl(buys)}
 ${wallet.definition};
 ${acl(wallets, false)}
 COMMIT;
`);
assert.equal(sql(`SELECT md5(pg_get_functiondef('${buys}'::regprocedure))`), "1dbe8c24c4c718396d7256f6f7465354");
assert.equal(sql(`SELECT md5(pg_get_functiondef('${wallets}'::regprocedure))`), wallet.md5);

// Preserve the original hidden-seller RED through genuine signed PostgREST.
const client = createClient(process.env.DNDNEXT_TRANCHE10D_URL, process.env.DNDNEXT_TRANCHE10D_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const email = "commerce-red-" + randomUUID() + "@example.invalid", password = randomUUID() + "-D7!";
assert.ifError((await client.auth.signUp({ email, password })).error);
const login = await client.auth.signInWithPassword({ email, password });
assert.ifError(login.error);
const actor = login.data.user.id, merchant = randomUUID(), stock = randomUUID();
for (const id of [actor, merchant, stock]) assert.match(id, /^[a-f0-9-]{36}$/);
sql(`
 INSERT INTO public.characters(id,name,kind,is_hidden,storefront_enabled,state)
 VALUES ('${merchant}','Original RED merchant','merchant',true,true,'resting');
 INSERT INTO public.character_stock(id,character_id,display_name,qty,price_gp,card_payload)
 VALUES ('${stock}','${merchant}','Original RED item',1,1,'{}');
 INSERT INTO public.player_wallets(user_id,gp) VALUES ('${actor}',5);
 NOTIFY pgrst, 'reload schema';
`);
let red;
for (let attempt = 0; attempt < 25; attempt++) {
  red = await client.rpc("buy_from_merchant", { p_merchant_id: merchant, p_stock_uuid: stock, p_qty: 1 });
  if (red.error?.code !== "PGRST202") break;
  await new Promise(resolve => setTimeout(resolve, 180));
}
assert.ifError(red.error);
assert.equal(red.data, 1);
assert.equal(sql(`SELECT gp FROM public.player_wallets WHERE user_id='${actor}'`), "4");
assert.equal(sql(`SELECT count(*) FROM public.inventory_items WHERE user_id='${actor}' AND card_payload->>'stock_id'='${stock}'`), "1");
console.log("PASS C33-COMMERCE-RED genuine signed original buyer settled against a hidden seller in disposable data");
sql(`
 BEGIN;
 ${helper}
 ${acl("private.current_user_can_manage_player_gold_v1(uuid)", false)}
 ${guardedWallet};
 ${acl(wallets)}
 ${buildC2B2GuardedOriginalBuyer(original)}
 ${acl(buys)}
 NOTIFY pgrst, 'reload schema';
 COMMIT;
`);
assert.equal(sql("SELECT has_function_privilege('authenticated','public.character_stock','UPDATE')"), "f");
console.log("PASS C33-COMMERCE-SOURCE exact original buyer and wallet hashes, then original eligibility preface and T29 wallet role guard; genuine original RED kept separate from the guarded lane");
