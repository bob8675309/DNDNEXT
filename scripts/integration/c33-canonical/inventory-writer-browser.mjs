import { verifySheetEquipment } from "./sheet-equipment-browser.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const origin = "http://127.0.0.1:54321";
const next = "http://127.0.0.1:3175";
for (const [key, value] of Object.entries({
  GITHUB_ACTIONS: "true", PGHOST: "127.0.0.1", PGPORT: "54322", PGDATABASE: "postgres",
  DNDNEXT_TRANCHE10D_URL: origin, NEXT_PUBLIC_C33_INVENTORY_WRITER: "disposable",
})) assert.equal(process.env[key], value, key);
function sql(input) {
  try {
    return execFileSync("psql", ["-XqAt", "-v", "ON_ERROR_STOP=1"], { input, encoding: "utf8" }).trim();
  } catch (error) {
    const description = String(error.stderr || "").split("\n").find(line => line.startsWith("ERROR:"));
    throw Error(description || "Disposable PostgreSQL query failed");
  }
}
const lit = value => "'" + String(value).replaceAll("'", "''") + "'";
const success = response => { assert.ifError(response.error); return response.data; };
const policy = () => sql("SELECT jsonb_agg(to_jsonb(p) ORDER BY policyname) FROM pg_policies p WHERE tablename='inventory_items';");
assert.match(sql("SHOW server_version"), /^17\./);
assert.equal(JSON.parse(policy()).length, 4);
assert.equal(sql("SELECT to_regprocedure('public.c34_b14_p14_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)') IS NOT NULL"), "t");
const beforePolicies = policy();
const rows = (table, filter = "true") => JSON.parse(sql(
  "SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text), '[]') FROM " + table + " t WHERE " + filter));
const item = id => rows("public.inventory_items", "id=" + lit(id))[0];

async function actor(role, name) {
  const api = createClient(origin, process.env.DNDNEXT_TRANCHE10D_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const email = "c33-inventory-" + randomUUID() + "@example.invalid";
  const password = randomUUID() + "-G7!";
  success(await api.auth.signUp({ email, password }));
  const { user } = success(await api.auth.signInWithPassword({ email, password }));
  sql("INSERT INTO public.user_profiles VALUES (" + lit(user.id) + "," + lit(role) + ");" +
    "INSERT INTO public.players(user_id,name) VALUES (" + lit(user.id) + "," + lit(name) + ");");
  assert.equal(success(await api.rpc("c34_game_manager_capabilities_research_v1")).role, role);
  return { api, email, password, id: user.id };
}

const owner = await actor("player", "Canonical Inventory owner");
const recipient = await actor("player", "Canonical Inventory recipient");
const gm = await actor("gm", "Canonical Inventory GM");
const npc = randomUUID();
const merchant = randomUUID();
sql("INSERT INTO public.characters(id,name,kind,is_hidden,state) VALUES (" + lit(npc) +
  ",'Canonical consent companion','npc',false,'resting'), (" + lit(merchant) +
  ",'Canonical equipment merchant','merchant',false,'resting');" +
  "INSERT INTO public.character_permissions(character_id,user_id,can_control,can_inventory,can_edit,can_convert) VALUES (" + lit(npc) + "," + lit(owner.id) + ",true,false,false,false);");
const intent = {
  p_payload: { name: "Canonical Inventory Forge fighter", creation_request_id: randomUUID(), secret: null,
    sheet: { classKey: "fighter", level: 1, startingEquipmentSelections: { mode: "package", classOption: "A", ruleset: "vanilla" } } },
  p_spell_choices: [], p_magic_selections: [], p_private_backstory: "Fictional Inventory runner Story",
};
const create = () => owner.api.rpc("create_player_character_with_private_backstory_v1", intent);
const character = success(await create());
assert.match(character, /^[0-9a-f-]{36}$/);
const gear = rows("public.inventory_items", "owner_type='character' AND owner_id=" + lit(character));
assert.equal(gear.length, 1);
const [dagger] = gear;
const untouched = [
  "characters", "character_sheets", "character_backstory_secrets", "character_permissions", "character_stock",
  "character_currency", "character_progression", "character_level_events",
].map(name => "public." + name).concat([
  "private.character_creator_attribution", "private.player_creation_intent_reservations_v1",
]);
const protectedState = () => untouched.map(table => rows(table));
const baseline = protectedState();

async function reward(name, receiver = owner, kind = "player") {
  const data = { owner_type: kind, owner_id: receiver.id, item_id: randomUUID(),
    item_name: name, item_type: "Weapon", is_equipped: false, quantity: 1,
    card_payload: { name, item_type: "Weapon" } };
  if (kind === "player") data.user_id = receiver.id;
  return success(await gm.api.from("inventory_items").insert(data).select("id").single()).id;
}
const accountGear = await reward("Canonical account sword");
const bulkOne = await reward("Canonical batch sword");
const bulkTwo = await reward("Canonical batch shield");
const declined = await reward("Canonical declined sword");
const cancelled = await reward("Canonical cancelled sword");
const merchantItem = await reward("Canonical merchant sword", { id: merchant }, "merchant");
const { chromium } = createRequire(path.join(process.env.FORGE_BROWSER_TOOL_ROOT, "inventory-anchor.cjs"))("playwright-core");
const browser = await chromium.launch({ executablePath: process.env.FORGE_BROWSER_CHROME, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [], offsite = [], requests = [], failedReads = [];
let holdResponse;
let step = "browser login";
let observedPage;
process.on("uncaughtExceptionMonitor", error => {
  console.error("Inventory witness " + step + " at " + (observedPage?.url() || "(before navigation)") + ": " + error.message + "\nRecent loopback errors: " + JSON.stringify(failedReads.slice(-8)));
});

async function context() {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    const url = new URL(response.url());
    if (url.origin === origin && response.status() >= 400) failedReads.push([response.status(), url.pathname]);
  });
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.origin === origin) requests.push([request.method(), url.pathname]);
  });
  await context.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (holdResponse && url.origin === origin && url.pathname.endsWith("/" + holdResponse.rpc)) {
      const current = holdResponse;
      holdResponse = undefined;
      const response = await route.fetch({ maxRedirects: 0 });
      await current.onHit(response);
      await current.release;
      await route.fulfill({ response });
      current.onDelivered?.();
      return;
    }
    if (url.origin === origin && url.pathname === "/rest/v1/rpc/record_site_visit_v1") return route.abort();
    if (url.origin === next || url.origin === origin) return route.continue();
    if (!(url.origin === "https://cdn.jsdelivr.net" && url.pathname.startsWith("/npm/bootstrap@5.3.2/dist/"))) offsite.push(url.origin);
    return route.abort();
  });
  return page;
}
async function signIn(page, who) {
  await page.goto(next + "/__c33_inventory_signin");
  await page.getByLabel("Fixture email").fill(who.email);
  await page.getByLabel("Fixture password").fill(who.password);
  await page.getByRole("button", { name: "Start fixture session" }).click();
  await page.waitForFunction(id => document.querySelector("main output")?.textContent === id, who.id);
}
async function show(page, type, id) {
  observedPage = page;
  await page.goto(next + "/inventory?ownerType=" + type + "&ownerId=" + id, { waitUntil: "domcontentloaded" });
  try {
    await page.getByRole("heading", { name: "Inventory List", exact: true }).waitFor();
  } catch {
    const body = (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 370);
    const recent = JSON.stringify(requests.slice(-12));
    throw Error("Inventory list unavailable. Page: " + body + ". Browser errors: " +
      JSON.stringify(errors.slice(-3)) + ". Recent requests: " + recent);
  }
}
const itemCard = (page, name) => page.locator(".row.g-3 > div").filter({
  has: page.getByText(name, { exact: true }),
});
const status = (page, value) => page.getByRole("status").filter({ hasText: "Transfer " + value });
async function send(page, name, target) {
  await page.getByRole("combobox", { name: "Send " + name, exact: true }).selectOption(target);
  await status(page, "pending").waitFor();
}
try {
  const playerPage = await context(), gmPage = await context(), recipientPage = await context();
  await signIn(playerPage, owner);
  await signIn(gmPage, gm);
  await signIn(recipientPage, recipient);
  await show(playerPage, "player", owner.id);
  step = "account equipment and deletion";
  const accountCard = itemCard(playerPage, "Canonical account sword");
  await accountCard.getByRole("button", { name: "Equip", exact: true }).click();
  await accountCard.getByRole("button", { name: "Equipped", exact: true }).waitFor();
  assert.equal(item(accountGear).is_equipped, true);
  await accountCard.getByRole("button", { name: "Equipped", exact: true }).click();
  await accountCard.getByRole("button", { name: "Equip", exact: true }).waitFor();
  assert.equal(item(accountGear).equip_slot, null);
  playerPage.once("dialog", dialog => dialog.accept());
  await accountCard.getByRole("button", { name: "Delete" }).click();
  await accountCard.waitFor({ state: "detached" });
  assert.equal(item(accountGear), undefined);

  step = "merchant deletion";
  await show(gmPage, "merchant", merchant);
  const merchantCard = itemCard(gmPage, "Canonical merchant sword");
  gmPage.once("dialog", dialog => dialog.accept());
  await merchantCard.getByRole("button", { name: "Delete" }).click();
  await merchantCard.waitFor({ state: "detached" });
  assert.equal(item(merchantItem), undefined);
  console.log("PASS C33-INVENTORY-ORDINARY account equipment and account/merchant deletion readback");

  step = "Forge item and Profile";
  await show(playerPage, "character", character);
  await playerPage.getByRole("button", { name: "Open Profile", exact: true }).click();
  const profile = playerPage.getByRole("region", { name: "Canonical character profile" });
  await profile.getByRole("heading", { name: "Canonical Inventory Forge fighter", exact: true }).waitFor();
  await playerPage.getByRole("dialog", { name: "Character profile", exact: true })
    .getByRole("button", { name: "Close", exact: true }).click();
  step = "Forge offer";
  await send(playerPage, dagger.item_name, "npc:" + npc);
  assert.deepEqual(item(dagger.id), dagger);
  await show(gmPage, "npc", npc);
  await gmPage.getByRole("button", { name: "Accept offer" }).click();
  step = "manager settlement and equipment";
  const npcCard = itemCard(gmPage, dagger.item_name);
  await npcCard.getByRole("button", { name: "Equip", exact: true }).waitFor();
  await playerPage.getByRole("button", { name: "Refresh transfer status" }).click();
  await status(playerPage, "accepted").waitFor();
  assert.deepEqual([item(dagger.id).owner_type, item(dagger.id).owner_id], ["npc", npc]);
  await npcCard.getByRole("button", { name: "Equip", exact: true }).click();
  await npcCard.getByRole("button", { name: "Equipped", exact: true }).waitFor();
  assert.equal(item(dagger.id).is_equipped, true);
  console.log("PASS C33-INVENTORY-FORGE Story-wrapped starting gear, real Profile, consent acceptance and NPC P7 equipment");

  await show(playerPage, "player", owner.id);
  step = "terminal offers";
  const cancelBefore = item(cancelled), declineBefore = item(declined);
  await send(playerPage, "Canonical cancelled sword", "npc:" + npc);
  await playerPage.getByRole("button", { name: "Cancel offer" }).click();
  await status(playerPage, "cancelled").waitFor();
  assert.deepEqual(item(cancelled), cancelBefore);
  await send(playerPage, "Canonical declined sword", "npc:" + npc);
  await show(gmPage, "npc", npc);
  await gmPage.getByRole("button", { name: "Decline offer" }).click();
  await gmPage.getByRole("button", { name: "Decline offer" }).waitFor({ state: "detached" });
  await playerPage.getByRole("button", { name: "Refresh transfer status" }).click();
  await status(playerPage, "declined").waitFor();
  assert.deepEqual(item(declined), declineBefore);
  console.log("PASS C33-INVENTORY-CONSENT terminal cancel/decline leave the original rows unchanged");

  step = "account batch";
  await itemCard(playerPage, "Canonical batch sword").getByRole("checkbox").check();
  await itemCard(playerPage, "Canonical batch shield").getByRole("checkbox").check();
  await playerPage.locator("select").filter({ has: playerPage.getByRole("option", { name: /move selected to/i }) })
    .selectOption("player:" + recipient.id);
  await playerPage.getByRole("button", { name: "Move", exact: true }).click();
  await status(playerPage, "accepted").waitFor();
  await show(recipientPage, "player", recipient.id);
  await itemCard(recipientPage, "Canonical batch sword").waitFor();
  await itemCard(recipientPage, "Canonical batch shield").waitFor();
  for (const id of [bulkOne, bulkTwo]) assert.equal(item(id).user_id, recipient.id);
  console.log("PASS C33-INVENTORY-BATCH atomic account transfer and independently signed destination readback");

  step = "equipment revocation";
  // A visible NPC inventory does not imply independent P7 equipment rights.
  sql("UPDATE public.character_permissions SET can_inventory=true WHERE character_id=" + lit(npc) +
    " AND user_id=" + lit(owner.id));
  const setEquipmentGrant = enabled => gm.api.rpc("c34_b14_p6_set_npc_capability_v1", {
    p_npc_id: npc, p_user_id: owner.id, p_capability: "manage_equipment", p_enabled: enabled,
  }).then(success);
  const delegatedItem = success(await gm.api.from("inventory_items").insert({
    owner_type: "npc", owner_id: npc, user_id: owner.id, item_id: randomUUID(),
    item_name: "Canonical delegated shield", item_type: "Weapon", is_equipped: true, equip_slot: "weapon_2",
    quantity: 1, card_payload: { name: "Canonical delegated shield", item_type: "Weapon" },
  }).select("id").single()).id;
  assert.equal(success(await owner.api.from("inventory_items").select("id").eq("id", delegatedItem).single()).id,
    delegatedItem);
  await show(playerPage, "npc", npc);
  const delegated = itemCard(playerPage, "Canonical delegated shield");
  await delegated.waitFor();
  assert.equal(await delegated.getByRole("button", { name: "Equipped", exact: true }).count(), 0);
  await setEquipmentGrant(true);
  await playerPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  const staleEquip = delegated.getByRole("button", { name: "Equipped", exact: true });
  await staleEquip.waitFor();
  const equippedBeforeRevoke = item(delegatedItem);
  await setEquipmentGrant(false);
  await staleEquip.click();
  await playerPage.getByText("Equipment-management permission required", { exact: true }).waitFor();
  assert.deepEqual(item(delegatedItem), equippedBeforeRevoke);
  await playerPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await staleEquip.waitFor({ state: "detached" });
  sql("UPDATE public.character_permissions SET can_inventory=false WHERE character_id=" + lit(npc) +
    " AND user_id=" + lit(owner.id));
  console.log("PASS C33-INVENTORY-REVOCATION same browser and actor denied stale P7 equipment permission");

  step = "delayed actor switch and logout";
  // Hold a real successful response while changing the browser actor and owner.
  await show(gmPage, "npc", npc);
  let hit, release;
  const received = new Promise(resolve => { hit = resolve; });
  const delay = new Promise(resolve => { release = resolve; });
  holdResponse = { rpc: "c34_b14_p7_set_npc_equipment_v1", onHit: hit, release: delay };
  await itemCard(gmPage, dagger.item_name).getByRole("button", { name: "Equipped", exact: true }).click();
  try {
    await Promise.race([received, new Promise((_, reject) => {
      const timeout = setTimeout(() => reject(Error("No original equip response to hold")), 12000);
      timeout.unref();
    })]);
    const otherTab = await gmPage.context().newPage();
    await signIn(otherTab, recipient);
    await gmPage.getByText("You do not have permission to view this inventory.", { exact: true }).waitFor();
    await otherTab.close();
  } finally {
    release();
  }
  await show(gmPage, "player", recipient.id);
  await itemCard(gmPage, "Canonical batch sword").waitFor();
  assert.equal(await itemCard(gmPage, dagger.item_name).count(), 0);
  assert.equal(item(dagger.id).is_equipped, false);
  await gmPage.getByRole("button", { name: "Logout", exact: true }).click();
  await gmPage.waitForURL(next + "/login");
  assert.equal(await itemCard(gmPage, "Canonical batch sword").count(), 0);
  assert.deepEqual(protectedState(), baseline);
  assert.equal(policy(), beforePolicies);
  assert.deepEqual(errors, []);
  assert.deepEqual(offsite, []);
  assert.ok(!requests.some(([, name]) => /transfer_inventory_item_v1|dispatch_batch_intent_v1$/.test(name) &&
    !name.endsWith("c34_b14_p14_dispatch_batch_intent_v1")));
  console.log("PASS C33-INVENTORY-ISOLATION actor/owner switch during delayed P7 response, protected rows, four policies and zero legacy transfers");
  if (process.env.NEXT_PUBLIC_C33_SHEET_EQUIPMENT === "disposable") {
    step = "canonical Sheet equipment";
    // The original isolation case signs out this account from a second context.
    // Start a fresh GoTrue session before testing its independent Sheet rights.
    await signIn(recipientPage, recipient);
    function holdReply(rpc) {
      const acquired = Promise.withResolvers(), gate = Promise.withResolvers(), delivered = Promise.withResolvers();
      holdResponse = { rpc, onHit: async response => acquired.resolve(await response.json()),
        release: gate.promise, onDelivered: delivered.resolve };
      const ready = Promise.race([acquired.promise, new Promise((_, reject) => {
        const timer = setTimeout(() => reject(Error("No signed Sheet response to hold")), 12000);
        timer.unref();
      })]);
      return { ready, release: gate.resolve, delivered: delivered.promise };
    }
    await verifySheetEquipment({ owner, recipient, gm, character, intent, sql, lit, success, rows, item, policy,
      playerPage, recipientPage, show, itemCard, holdReply });
    assert.deepEqual(errors, []);
    assert.deepEqual(offsite, []);
  }
} finally {
  await browser.close();
}
