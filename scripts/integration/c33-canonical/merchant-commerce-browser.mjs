import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const origin = "http://127.0.0.1:54321", next = "http://127.0.0.1:3176";
for (const [key, value] of Object.entries({
  GITHUB_ACTIONS: "true", PGHOST: "127.0.0.1", PGPORT: "54322", PGDATABASE: "postgres",
  DNDNEXT_TRANCHE10D_URL: origin, NEXT_PUBLIC_C33_COMMERCE: "disposable",
})) assert.equal(process.env[key], value, key);
const sql = input => execFileSync("psql", ["-XqAt", "-v", "ON_ERROR_STOP=1"], { input, encoding: "utf8" }).trim();
const q = value => "'" + String(value).replaceAll("'", "''") + "'";
const api = () => createClient(origin, process.env.DNDNEXT_TRANCHE10D_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const ok = result => { assert.ifError(result.error); return result.data; };
async function actor(label, balance, role = "player") {
  const client = api(), email = "merchant-" + randomUUID() + "@example.invalid", password = randomUUID() + "-B7!";
  ok(await client.auth.signUp({ email, password }));
  const { user } = ok(await client.auth.signInWithPassword({ email, password }));
  sql(`INSERT INTO public.user_profiles VALUES (${q(user.id)},${q(role)});
       INSERT INTO public.players(user_id,name) VALUES (${q(user.id)},${q(label)});
       INSERT INTO public.player_wallets(user_id,gp) VALUES (${q(user.id)},${balance});`);
  assert.equal(ok(await client.rpc("wallet_get", { p_user: null })), balance);
  return { client, id: user.id, email, password };
}
function merchant(name, state = "resting", hidden = false, enabled = true) {
  const id = randomUUID();
  sql(`INSERT INTO public.characters(id,name,kind,state,is_hidden,storefront_enabled)
       VALUES (${q(id)},${q(name)},'merchant',${q(state)},${hidden},${enabled});`);
  return id;
}
function stock(owner, name, quantity, price, recipe) {
  const id = randomUUID();
  const payload = recipe ? { name, recipe_item: true, item_type: "recipe", recipe_unlock: { recipe_id: recipe } }
    : { name, item_type: "weapon", item_rarity: "common" };
  sql(`INSERT INTO public.character_stock(id,character_id,display_name,qty,price_gp,card_payload)
       VALUES (${q(id)},${q(owner)},${q(name)},${quantity},${price},${q(JSON.stringify(payload))});`);
  return id;
}
function buy(who, seller, item, quantity = 1) {
  return who.client.rpc("buy_from_merchant", { p_merchant_id: seller, p_stock_uuid: item, p_qty: quantity });
}
const wallet = who => Number(sql("SELECT gp FROM public.player_wallets WHERE user_id=" + q(who.id)));
const qty = item => Number(sql("SELECT qty FROM public.character_stock WHERE id=" + q(item)));
const received = async (who, id) => ok(await who.client.from("inventory_items").select("id,owner_type,owner_id,user_id,card_payload")
  .eq("user_id", who.id).filter("card_payload->>stock_id", "eq", id));
const baseline = () => sql(`SELECT jsonb_build_array(
 (SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM pg_policies t WHERE tablename='inventory_items'),
 (SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_sheets t),
 (SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_backstory_secrets t),
 (SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.inventory_items t WHERE owner_type='character'),
 (SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.locations t)
)`);
const buyer = await actor("Finite Merchant Buyer", 30);
const other = await actor("Infinite Merchant Buyer", -1);
const poor = await actor("Empty Wallet Buyer", 0);
const seller = merchant("Traveling Test Merchant", "moving");
const second = merchant("Second Test Merchant");
const hidden = merchant("Hidden Test Merchant", "resting", true);
const disabled = merchant("Closed Test Merchant", "resting", false, false);
const item = stock(seller, "Traveling Test Sword", 3, 5);
const secondItem = stock(second, "Second Test Sword", 2, 3);
const hiddenItem = stock(hidden, "Hidden Test Sword", 1, 1);
const closedItem = stock(disabled, "Closed Test Sword", 1, 1);
const recipe = randomUUID(), recipeItem = stock(seller, "Recipe: Test Brew", 2, 4, recipe);
const preserved = baseline();
for (const [who, owner, id, units, code] of [
  [poor, seller, item, 1, "P0001"], [buyer, seller, item, 20, "P0001"],
  [buyer, hidden, hiddenItem, 1, "42501"], [buyer, disabled, closedItem, 1, "42501"],
  [buyer, second, item, 1, "P0001"], [buyer, seller, randomUUID(), 1, "P0001"],
]) assert.equal((await buy(who, owner, id, units)).error?.code, code);
assert.deepEqual([wallet(poor), wallet(buyer), qty(item), qty(hiddenItem), qty(closedItem)], [0, 30, 3, 1, 1]);
assert.equal((await buyer.client.rpc("wallet_get", { p_user: other.id })).error?.code, "P0001");
assert.ok(["PGRST202", "42501"].includes((await api().rpc("buy_from_merchant", {
  p_merchant_id: seller, p_stock_uuid: item, p_qty: 1,
})).error?.code));
assert.equal(ok(await buy(other, seller, recipeItem)), 1);
assert.equal(wallet(other), -1);
assert.equal(qty(recipeItem), 1);
assert.equal(sql(`SELECT count(*) FROM public.player_recipes WHERE player_id=${q(other.id)} AND recipe_id=${q(recipe)}`), "1");
assert.equal((await received(other, recipeItem)).length, 0);
assert.equal((await buy(other, seller, recipeItem)).error?.code, "P0001");
assert.equal(qty(recipeItem), 1);
const scarce = stock(second, "Single Test Sword", 1, 2);
const one = await actor("Concurrent Merchant One", 10), two = await actor("Concurrent Merchant Two", 10);
const results = await Promise.all([buy(one, second, scarce), buy(two, second, scarce)]);
assert.deepEqual(results.map(result => result.error?.code || "success").sort(), ["P0001", "success"]);
assert.deepEqual([wallet(one), wallet(two)].sort((a, b) => a - b), [8, 10]);
assert.equal((await received(one, scarce)).length + (await received(two, scarce)).length, 1);
assert.equal(qty(scarce), 0);
console.log("PASS C33-COMMERCE-TRANSACTION signed denials, infinite wallet, recipe unlock and concurrent buyer settlement");

const { chromium } = createRequire(path.join(process.env.FORGE_BROWSER_TOOL_ROOT, "merchant-anchor.cjs"))("playwright-core");
const browser = await chromium.launch({ executablePath: process.env.FORGE_BROWSER_CHROME,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [], offsite = [];
let purchases = 0, failWallet = false, dropPurchase = false;
const context = await browser.newContext({ serviceWorkers: "block" });
const page = await context.newPage();
page.on("pageerror", error => errors.push(error.message));
await context.route("**/*", async route => {
  const url = new URL(route.request().url());
  if (url.origin === origin && url.pathname === "/rest/v1/rpc/record_site_visit_v1") return route.abort();
  if (url.origin === origin && url.pathname.endsWith("/buy_from_merchant")) {
    purchases++;
    if (dropPurchase) {
      const outcome = await route.fetch({ maxRetries: 0, maxRedirects: 0 });
      assert.ok(outcome.ok());
      return route.abort();
    }
  }
  if (url.origin === origin && url.pathname.endsWith("/wallet_get") && failWallet && purchases > 0) {
    failWallet = false;
    return route.fulfill({ status: 503, json: { message: "Controlled failed wallet readback" } });
  }
  if (url.origin === next || url.origin === origin) return route.continue();
  if (!(url.origin === "https://cdn.jsdelivr.net" && url.pathname.startsWith("/npm/bootstrap@5.3.2/dist/"))) offsite.push(url.origin);
  return route.abort();
});
const dialog = page.getByRole("dialog", { name: "Character profile", exact: true });
async function open(id) {
  await page.evaluate(characterId => window.dispatchEvent(new CustomEvent("dndnext:open-npc-profile", {
    detail: { characterId },
  })), id);
  await dialog.getByRole("button", { name: "Let me browse your wares." }).click();
}
try {
  await page.goto(next + "/__c33_inventory_signin");
  await page.getByLabel("Fixture email").fill(buyer.email);
  await page.getByLabel("Fixture password").fill(buyer.password);
  await page.getByRole("button", { name: "Start fixture session" }).click();
  await page.waitForFunction(id => document.querySelector("main output")?.textContent === id, buyer.id);
  await page.goto(next + "/inventory?ownerType=player&ownerId=" + buyer.id, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Inventory List" }).waitFor();
  await open(seller);
  assert.equal(await dialog.getByRole("button", { name: "Merchant tools" }).count(), 0);
  await dialog.getByRole("tab", { name: /Traveling Test Sword/i }).click();
  const buyFive = dialog.getByRole("button", { name: "Buy for 5 gp", exact: true });
  await buyFive.waitFor();
  failWallet = true;
  await buyFive.dblclick();
  await dialog.getByText(/Purchase completed/).waitFor();
  await dialog.getByText(/Shop readback failed/).waitFor();
  assert.equal(purchases, 1);
  assert.equal(wallet(buyer), 25);
  assert.equal(qty(item), 2);
  assert.equal(sql("SELECT state FROM public.characters WHERE id=" + q(seller)), "moving");
  const delivery = await received(buyer, item);
  assert.deepEqual(delivery.map(row => [row.owner_type, row.owner_id, row.user_id, row.card_payload.purchase_price_gp]),
    [["player", buyer.id, buyer.id, 5]]);
  await dialog.getByRole("button", { name: "Return to Profile" }).click();
  await dialog.getByRole("button", { name: "Let me browse your wares." }).waitFor();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByText("Traveling Test Sword", { exact: true }).first().waitFor();
  console.log("PASS C33-COMMERCE-MOUNT moving Profile seller, actual finite purchase, independent Inventory receipt, one click pair and failed refresh kept success");

  await open(second);
  await dialog.getByRole("tab", { name: /Second Test Sword/i }).click();
  const buyThree = dialog.getByRole("button", { name: "Buy for 3 gp", exact: true });
  dropPurchase = true;
  await buyThree.click();
  await dialog.getByText(/Purchase outcome is unknown/).waitFor();
  assert.equal(purchases, 2);
  assert.equal(await buyThree.isDisabled(), true);
  assert.equal(wallet(buyer), 22);
  assert.equal(qty(secondItem), 1);
  assert.equal((await received(buyer, secondItem)).length, 1);
  assert.deepEqual(errors, []);
  assert.deepEqual(offsite, []);
  assert.equal(baseline(), preserved);
  console.log("PASS C33-COMMERCE-TRANSPORT committed response lost, one attempt, explicit uncertainty and protected data unchanged");
} catch (error) {
  console.error("Commerce browser at " + page.url() + ": " + error.message + "; browser errors: " + JSON.stringify(errors));
  throw error;
} finally {
  await browser.close();
}
