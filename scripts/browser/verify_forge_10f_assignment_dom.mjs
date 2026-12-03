import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

// Mounted original React component, fictional recipients, deferred in-memory
// service. No application database, credentials, server or network required.
const repo = fileURLToPath(new URL("../../", import.meta.url));
const component = path.join(repo, "components/AssignItemButton.js");
const toolsRoot = process.env.FORGE_BROWSER_TOOL_ROOT;
const chrome = process.env.FORGE_BROWSER_CHROME;
assert.ok(toolsRoot && path.isAbsolute(toolsRoot), "Set FORGE_BROWSER_TOOL_ROOT to the existing browser tools directory");
assert.ok(chrome && path.isAbsolute(chrome), "Set FORGE_BROWSER_CHROME to an installed Chromium binary");
const requireTools = createRequire(path.join(toolsRoot, "forge-assignment-tools.cjs"));
const { build } = requireTools("esbuild");
const { chromium } = requireTools("playwright-core");
let browser, bundle;

before(async () => {
  const bytes = await readFile(component);
  assert.equal(createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex"),
    "dc09dc77c66896ed842d240c584225cde26581db", "Original assignment component must be unchanged");
  const result = await build({
    absWorkingDir: repo,
    entryPoints: ["scripts/browser/forge_10f_assignment_dom.jsx"],
    bundle: true, write: false, jsx: "automatic", loader: { ".js": "jsx" }, target: "chrome120",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [{
      name: "fictional-assignment-service",
      setup(plugin) {
        plugin.onResolve({ filter: /^\.\.\/utils\/supabaseClient$/ }, args => {
          assert.equal(path.resolve(args.importer), component);
          return { path: "assignment-service", namespace: "fixture" };
        });
        plugin.onLoad({ filter: /^assignment-service$/, namespace: "fixture" }, () => ({
          contents: "export const supabase = window.assignmentFixtureService;", loader: "js",
        }));
      },
    }],
  });
  assert.equal(result.outputFiles.length, 1);
  bundle = result.outputFiles[0].text;
  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
});
after(async () => { await browser?.close(); });

async function withPage(recipient, run) {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [], requests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => requests.push(request.url()));
  try {
    await page.setContent('<!doctype html><html><body><div id="fixture-root"></div></body></html>');
    await page.evaluate(recipient => {
      window.assignmentRecipient = recipient;
      window.assignmentCalls = [];
      let pending;
      window.assignmentFixtureService = {
        auth: { async getUser() {
          window.assignmentCalls.push(["getUser"]);
          return { data: { user: { id: "fictional-player" } } };
        } },
        from(table) {
          window.assignmentCalls.push(["from", table]);
          return { insert(row) {
            if (pending) throw new Error("Unexpected overlapping fixture request");
            window.assignmentCalls.push(["insert", structuredClone(row)]);
            return new Promise((resolve, reject) => { pending = { resolve, reject }; });
          } };
        },
      };
      window.finishAssignment = outcome => {
        if (!pending) throw new Error("No pending fixture request");
        const request = pending;
        pending = null;
        if (outcome === "reject") request.reject(new Error("Connection interrupted"));
        else request.resolve({ error: outcome === "error" ? { message: "Item could not be saved" } : null });
      };
    }, recipient);
    await page.addScriptTag({ content: bundle });
    await page.getByRole("button", { name: "Give Training Shield", exact: true }).waitFor();
    await run(page);
  } finally {
    await context.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
  }
}

const calls = page => page.evaluate(() => window.assignmentCalls);
const finish = (page, result) => page.evaluate(result => window.finishAssignment(result), result);
const completed = page => page.locator("#completed").textContent();
async function start(page) {
  const button = page.getByRole("button", { name: "Give Training Shield", exact: true });
  assert.match(await button.getAttribute("class"), /fixture-assign/);
  await button.click();
  const pending = page.getByRole("button", { name: "Assigning…", exact: true });
  await pending.waitFor();
  await page.waitForFunction(() => window.assignmentCalls.filter(call => call[0] === "insert").length === 1);
  assert.equal(await pending.isDisabled(), true);
  assert.equal(await completed(page), "0");
  // Native button activation while disabled does not submit another item.
  await pending.evaluate(element => element.click());
  assert.equal((await calls(page)).filter(call => call[0] === "insert").length, 1);
}
async function expectCompleted(page) {
  await page.waitForFunction(() => document.querySelector("#completed")?.textContent === "1");
  const button = page.getByRole("button", { name: "Give Training Shield", exact: true });
  await button.waitFor();
  assert.equal(await button.isEnabled(), true);
  assert.equal(await page.locator(".text-danger").count(), 0);
}

for (const [recipient, type, id] of [
  ["npc", "npc", "mira-lantern"], ["merchant", "merchant", "bralen-stables"],
  ["player", "player", "fictional-player"], ["default", "player", "fictional-player"],
]) {
  test(`mounted ${recipient} assignment waits for completion and preserves item metadata`, async () => {
    await withPage(recipient, async page => {
      await start(page);
      const log = await calls(page);
      assert.deepEqual(log.map(call => call[0]), [...(recipient === "default" ? ["getUser"] : []), "from", "insert"]);
      assert.equal(log.at(-2)[1], "inventory_items");
      const row = log.at(-1)[1];
      assert.deepEqual([row.owner_type, row.owner_id, row.item_id, row.item_name, row.is_equipped],
        [type, id, "training-shield", "Training Shield", false]);
      assert.equal(row.card_payload.bonusAc, 2);
      assert.equal(row.card_payload.bonusSavingThrow, 1);
      assert.equal(row.user_id, type === "player" ? id : undefined);
      await finish(page, "success");
      await expectCompleted(page);
    });
  });
}

for (const [outcome, message] of [["error", "Item could not be saved"], ["reject", "Connection interrupted"]]) {
  test(`mounted assignment displays ${outcome} and permits a subsequent successful attempt`, async () => {
    await withPage("npc", async page => {
      await start(page);
      await finish(page, outcome);
      await page.getByText(message, { exact: true }).waitFor();
      assert.equal(await completed(page), "0");
      const button = page.getByRole("button", { name: "Give Training Shield", exact: true });
      assert.equal(await button.isEnabled(), true);
      await button.click();
      await page.getByRole("button", { name: "Assigning…", exact: true }).waitFor();
      await page.waitForFunction(() => window.assignmentCalls.filter(call => call[0] === "insert").length === 2);
      assert.equal(await page.locator(".text-danger").count(), 0);
      assert.equal((await calls(page)).filter(call => call[0] === "insert").length, 2);
      await finish(page, "success");
      await expectCompleted(page);
    });
  });
}
