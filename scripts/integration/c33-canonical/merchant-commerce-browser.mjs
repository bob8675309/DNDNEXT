import {verifyMerchantP20} from "./merchant-p20-signed.mjs";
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
const walletReader = await actor("Disposable Wallet Reader", 2, "gm");
assert.equal(ok(await walletReader.client.rpc("wallet_get", { p_user: buyer.id })), 30);
assert.equal(ok(await walletReader.client.rpc("wallet_get", { p_user: other.id })), -1);
sql("UPDATE public.user_profiles SET role='player' WHERE id=" + q(walletReader.id));
assert.equal((await walletReader.client.rpc("wallet_get", { p_user: other.id })).error?.code, "P0001");
assert.equal(ok(await walletReader.client.rpc("wallet_get", { p_user: null })), 2);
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
let purchases = 0, failWallet = false, dropPurchase = false, missingOnce = false;
const holds = new Map();
function holdOnce(pathname, { allowNavigationCancel = false } = {}) {
  const taken = Promise.withResolvers();
  const released = Promise.withResolvers();
  const delivered = Promise.withResolvers();
  holds.set(pathname, { taken, released, delivered, allowNavigationCancel });
  return { ready: taken.promise, release: released.resolve, delivered: delivered.promise };
}
async function waitForHolds(...responses) {
  let timer;
  try {
    await Promise.race([Promise.all(responses.map(response => response.ready)), new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error("Expected genuine commerce response was not observed.")), 12000);
    })]);
  } finally {
    clearTimeout(timer);
  }
}
const context = await browser.newContext({ serviceWorkers: "block" });
const page = await context.newPage();
page.on("pageerror", error => errors.push(error.message));
await context.route("**/*", async route => {
  const url = new URL(route.request().url());
  if (url.origin === origin && url.pathname === "/rest/v1/rpc/record_site_visit_v1") return route.abort();
  if (url.origin === origin && url.pathname.endsWith("/buy_from_merchant")) {
    purchases++;
    if (missingOnce) {
      missingOnce = false;
      return route.fulfill({ status: 404, json: { code: "PGRST202", message: "Fixture purchase endpoint missing" } });
    }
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
  const held = url.origin === origin ? holds.get(url.pathname) : null;
  if (held) {
    holds.delete(url.pathname);
    try {
      const response = await route.fetch({ maxRedirects: 0, maxRetries: 0 });
      assert.ok(response.ok());
      held.taken.resolve();
      await held.released.promise;
      await route.fulfill({ response });
      held.delivered.resolve(true);
    } catch (error) {
      held.taken.reject(error);
      held.delivered.resolve(false);
      if (!held.allowNavigationCancel || page.url() !== next + "/login") throw error;
    }
    return;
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
async function afterDelivery(...held) {
  await waitForHolds(...held.map(response => ({ ready: response.delivered })));
  assert.deepEqual(await Promise.all(held.map(response => response.delivered)), held.map(() => true));
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)));
}
async function signIn(target, who) {
  await target.goto(next + "/__c33_inventory_signin");
  await target.getByLabel("Fixture email").fill(who.email);
  await target.getByLabel("Fixture password").fill(who.password);
  await target.getByRole("button", { name: "Start fixture session" }).click();
  await target.waitForFunction(id => document.querySelector("main output")?.textContent === id, who.id);
}
try {
  await signIn(page, buyer);
  await page.goto(next + "/inventory?ownerType=player&ownerId=" + buyer.id, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Inventory List" }).waitFor();
  await verifyMerchantP20({sql,q,ok,buy,stock,wallet,qty,buyer,other,poor,rival:walletReader,
    seller,second,hidden,hiddenItem,disabled,closedItem,
    mounted: async () => {
      await open(seller);
      await dialog.getByRole("option", { name: /P20 Market Sword/i }).click();
      await dialog.getByRole("button", { name: "Buy for 3 gp", exact: true }).dblclick();
      await dialog.getByText(/Purchase completed/).waitFor();
      await dialog.getByRole("button", { name: "Close", exact: true }).click();
      await dialog.waitFor({ state: "detached" });
      assert.equal(purchases, 1);
    },
  });
  // Start the original browser sequence with a fresh view of the restored fixture.
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Inventory List" }).waitFor();
  assert.equal(purchases, 1);
  purchases = 0;
  await open(seller);
  assert.equal(await dialog.getByRole("button", { name: "Merchant tools" }).count(), 0);
  await dialog.getByRole("option", { name: /Traveling Test Sword/i }).click();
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

  // Hold real stock and wallet reads on one merchant; switch to another
  // while the old responses are still in flight in the same mounted shell.
  const stockHold = holdOnce("/rest/v1/character_stock");
  const walletHold = holdOnce("/rest/v1/rpc/wallet_get");
  try {
    await open(seller);
    await waitForHolds(stockHold, walletHold);
    // A fictional ledger reseed makes the two genuine wallet reads distinguishable.
    sql("UPDATE public.player_wallets SET gp=26 WHERE user_id=" + q(buyer.id));
    await open(second);
    await dialog.getByRole("option", { name: /Second Test Sword/i }).waitFor();
    await dialog.getByText("26 gp", { exact: true }).waitFor();
  } finally {
    stockHold.release();
    walletHold.release();
  }
  await afterDelivery(stockHold, walletHold);
  await page.waitForFunction(() => !document.querySelector('[role="dialog"]')?.textContent.includes("Traveling Test Sword"));
  assert.equal(await dialog.getByText("25 gp", { exact: true }).count(), 0);
  console.log("PASS C33-COMMERCE-READS genuinely signed late stock and wallet responses cannot replace the current merchant view");

  await dialog.getByRole("option", { name: /Second Test Sword/i, selected: true }).waitFor();
  const buyThree = dialog.getByRole("button", { name: "Buy for 3 gp", exact: true });
  missingOnce = true;
  await buyThree.click();
  await dialog.getByText("Fixture purchase endpoint missing", { exact: true }).waitFor();
  assert.equal(purchases, 2);
  assert.equal(wallet(buyer), 26);
  assert.equal(qty(secondItem), 2);

  // Revoke the seller's current eligibility after rendering an actionable card.
  await page.waitForFunction(() => [...document.querySelectorAll('[role="dialog"] button')]
    .some(button => button.textContent === "Buy for 3 gp" && !button.disabled));
  sql("UPDATE public.characters SET storefront_enabled=false WHERE id=" + q(second));
  await buyThree.click();
  await dialog.getByText("Merchant unavailable", { exact: true }).waitFor();
  assert.equal(purchases, 3);
  assert.equal(wallet(buyer), 26);
  assert.equal(qty(secondItem), 2);
  sql("UPDATE public.characters SET storefront_enabled=true WHERE id=" + q(second));
  await dialog.getByRole("button", { name: "Refresh shop" }).click();
  await dialog.getByRole("option", { name: /Second Test Sword/i, selected: true }).waitFor();
  dropPurchase = true;
  await buyThree.click();
  await dialog.getByText(/Purchase outcome is unknown/).waitFor();
  dropPurchase = false;
  assert.equal(purchases, 4);
  assert.equal(await buyThree.isDisabled(), true);
  assert.equal(wallet(buyer), 23);
  assert.equal(qty(secondItem), 1);
  assert.equal((await received(buyer, secondItem)).length, 1);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  console.log("PASS C33-COMMERCE-TRANSPORT missing and revoked endpoints fail closed; committed response lost with one attempt and explicit uncertainty");

  // The old authenticated request can commit, but a replacement actor must
  // receive neither its result nor its delivery.
  await open(second);
  await dialog.getByRole("option", { name: /Second Test Sword/i, selected: true }).waitFor();
  const purchaseHold = holdOnce("/rest/v1/rpc/buy_from_merchant");
  const authTab = await context.newPage();
  try {
    await buyThree.click();
    await waitForHolds(purchaseHold);
    await signIn(authTab, other);
    await dialog.waitFor({ state: "detached" });
  } finally {
    purchaseHold.release();
  }
  await afterDelivery(purchaseHold);
  assert.equal(purchases, 5);
  assert.equal(wallet(buyer), 20);
  assert.equal(wallet(other), -1);
  assert.equal((await received(buyer, secondItem)).length, 2);
  assert.equal((await received(other, secondItem)).length, 0);
  await page.goto(next + "/inventory?ownerType=player&ownerId=" + other.id);
  await page.getByRole("heading", { name: "Inventory List" }).waitFor();
  await open(seller);
  await dialog.getByText("∞ gp", { exact: true }).waitFor();

  // A fresh sign-in for the same actor also invalidates an older response.
  const priorSessionWallet = holdOnce("/rest/v1/rpc/wallet_get");
  try {
    await dialog.getByRole("button", { name: "Refresh shop" }).click();
    await waitForHolds(priorSessionWallet);
    sql("UPDATE public.player_wallets SET gp=43 WHERE user_id=" + q(other.id));
    await signIn(authTab, other);
    await dialog.getByText("43 gp", { exact: true }).waitFor();
  } finally {
    priorSessionWallet.release();
  }
  await afterDelivery(priorSessionWallet);
  assert.equal(await dialog.getByText("∞ gp", { exact: true }).count(), 0);
  const logoutWallet = holdOnce("/rest/v1/rpc/wallet_get", { allowNavigationCancel: true });
  try {
    await dialog.getByRole("button", { name: "Refresh shop" }).click();
    await waitForHolds(logoutWallet);
    await authTab.getByRole("button", { name: "Logout", exact: true }).click();
    await dialog.waitFor({ state: "detached" });
    await page.waitForURL(next + "/login");
  } finally {
    logoutWallet.release();
  }
  await waitForHolds({ ready: logoutWallet.delivered });
  await authTab.close();
  assert.equal(await dialog.count(), 0);
  console.log("PASS C33-COMMERCE-SESSION old submitted purchase delivered to its original buyer, actor switch, same-actor reauthentication and logout isolated");
  assert.deepEqual(errors, []);
  assert.deepEqual(offsite, []);
  assert.equal(baseline(), preserved);
  console.log("PASS C33-COMMERCE-PRESERVATION Stage 4 policies, Forge gear, Sheets, Story and location roster unchanged");
} catch (error) {
  const body = (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(-440);
  console.error("Commerce browser at " + page.url() + ": " + error.message + "; browser errors: " +
    JSON.stringify(errors) + "; page: " + body);
  throw error;
} finally {
  await browser.close();
}

// J102 needs the original guarded shop RPC and a real wallet. Each market
// window must restore the complete pre-window fixture before the next starts.
const {runMarket}=await import("./forge-market-p20-signed.mjs");
for(const ruleset of ["vanilla","dndnext-homebrew"]) {
  await runMarket({sql,q,actor,buy,ok,wallet,qty,ruleset});
  assert.equal(baseline(),preserved);
}
await runMarket({sql,q,actor,ok,ruleset:"dndnext-homebrew",j103:true});
assert.equal(baseline(),preserved);
