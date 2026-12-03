import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { db, lit, requireDisposable } from "../tranche10d/composition.mjs";

requireDisposable();
assert.equal(process.env.DNDNEXT_TRANCHE10F_ASSIGNMENT_CONFIRM, "DISPOSABLE_AFTER_STAGE4_10E");
assert.ok(process.env.DNDNEXT_TRANCHE10D_ANON_KEY);
assert.match(db("SHOW server_version;"), /^17\./);
const apiUrl = process.env.DNDNEXT_TRANCHE10D_URL;
const anonKey = process.env.DNDNEXT_TRANCHE10D_ANON_KEY;
const repo = fileURLToPath(new URL("../../../", import.meta.url));
const toolsRoot = process.env.FORGE_BROWSER_TOOL_ROOT;
const chrome = process.env.FORGE_BROWSER_CHROME;
assert.ok(toolsRoot && path.isAbsolute(toolsRoot));
assert.ok(chrome && path.isAbsolute(chrome));
const requireTools = createRequire(path.join(toolsRoot, "forge-assignment-tools.cjs"));
const { build } = requireTools("esbuild");
const { chromium } = requireTools("playwright-core");
const bytes = readFileSync(path.join(repo, "components/AssignItemButton.js"));
assert.equal(createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex"),
  "dc09dc77c66896ed842d240c584225cde26581db");
const success = result => { assert.ifError(result.error); return result.data; };
async function actor(role) {
  const client = createClient(apiUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const email = "tr10f-mounted-" + randomUUID() + "@example.invalid";
  const password = "Tr10f-" + randomUUID() + "-Q7!";
  success(await client.auth.signUp({ email, password }));
  const { user } = success(await client.auth.signInWithPassword({ email, password }));
  db("INSERT INTO public.user_profiles VALUES (" + lit(user.id) + "," + lit(role) + ");"
    + "INSERT INTO public.players(user_id,name) VALUES (" + lit(user.id) + "," + lit("10F fictional mounted " + role) + ");");
  return { email, password, id: user.id };
}
const inventory = where => JSON.parse(db("SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb) FROM public.inventory_items i WHERE " + where));
const before = inventory("true");
const gm = await actor("gm");
const player = await actor("player");
const npc = "00000000-0000-0000-0000-000000009873";
assert.equal(db("SELECT kind FROM public.characters WHERE id=" + lit(npc)), "npc");
const result = await build({
  absWorkingDir: repo, entryPoints: ["scripts/browser/forge_10f_assignment_signed_dom.jsx"],
  bundle: true, write: false, jsx: "automatic", loader: { ".js": "jsx" }, target: "chrome120",
  define: { "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_SUPABASE_URL": JSON.stringify(apiUrl),
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": JSON.stringify(anonKey) },
});
assert.equal(result.outputFiles.length, 1);
const server = createServer((req, res) => {
  if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(
      '<!doctype html><html><head><link rel="icon" href="data:,"></head><body><div id="fixture-root"></div><script src="/fixture.js"></script></body></html>');
  } else if (req.url === "/fixture.js") {
    res.writeHead(200, { "Content-Type": "application/javascript" }).end(result.outputFiles[0].contents);
  } else res.writeHead(404).end();
});
let browser;
const ids = [];
try {
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  async function withPage(account, props, verify) {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [], unexpected = [], failed = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => {
      if (response.status() >= 400) failed.push(response.status() + " " + new URL(response.url()).pathname);
    });
    try {
      await context.route("**/*", route => {
        const url = new URL(route.request().url());
        if (url.origin === origin || url.origin === apiUrl) return route.continue();
        unexpected.push(url.origin);
        return route.abort();
      });
      await page.goto(origin);
      await page.waitForFunction(() => typeof window.mountAssignmentFixture === "function");
      const signedId = await page.evaluate(args => window.mountAssignmentFixture(args),
        { email: account.email, password: account.password, ...props });
      assert.equal(signedId, account.id);
      await verify(page);
    } finally {
      await context.close();
      assert.deepEqual(errors, []);
      assert.deepEqual(unexpected, []);
      assert.deepEqual(failed, []);
    }
  }
  for (const [ownerType, ownerId] of [["npc", npc], ["player", player.id]]) {
    const item = {
      id: randomUUID(), name: "10F mounted " + ownerType + " shield",
      type: "armor", rarity: "common", weight: "6", cost: "10", bonusAc: 2,
      card_payload: { bonusSavingThrow: 1 },
    };
    const props = { ownerType, ownerId, item };
    const verifyDisplay = async page => {
      const expected = item.name + " | armor | AC +2";
      const list = page.getByRole("list", { name: "Inventory result" });
      await list.getByText(expected, { exact: true }).waitFor();
      assert.equal(await list.getByRole("listitem").count(), 1);
    };
    await withPage(gm, props, async page => {
      await page.getByRole("button", { name: "Assign reward", exact: true }).click();
      await page.waitForFunction(() => document.querySelector("#completed")?.textContent === "1");
      assert.equal(await page.locator(".text-danger, [role=alert]").count(), 0);
      await verifyDisplay(page);
    });
    const saved = inventory("item_id=" + lit(item.id));
    assert.equal(saved.length, 1);
    assert.deepEqual([saved[0].owner_type, saved[0].owner_id, saved[0].item_name, saved[0].is_equipped],
      [ownerType, ownerId, item.name, false]);
    assert.equal(saved[0].card_payload.bonusAc, 2);
    assert.equal(saved[0].card_payload.bonusSavingThrow, 1);
    ids.push(saved[0].id);
    if (ownerType === "player") {
      assert.equal(saved[0].user_id, player.id);
      await withPage(player, { ...props, readOnly: true }, verifyDisplay);
    }
    console.log("PASS TR10F-MOUNTED-" + ownerType.toUpperCase());
  }
  const after = inventory("true");
  assert.equal(after.length, before.length + 2);
  assert.deepEqual(after.filter(row => !ids.includes(row.id)), before);
  console.log("PASS TR10F-MOUNTED-PRESERVATION: two original browser assignments and independent recipient display");
} finally {
  await browser?.close();
  if (server.listening) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}
