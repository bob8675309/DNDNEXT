import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const toolsRoot = process.env.FORGE_BROWSER_TOOL_ROOT;
const chrome = process.env.FORGE_BROWSER_CHROME;
assert.ok(toolsRoot && path.isAbsolute(toolsRoot), "Set FORGE_BROWSER_TOOL_ROOT to the existing esbuild and Playwright tools directory");
assert.ok(chrome && path.isAbsolute(chrome), "Set FORGE_BROWSER_CHROME to an installed Chromium binary");
const requireTools = createRequire(path.join(toolsRoot, "forge-ability-tools.cjs"));
const { chromium } = requireTools("playwright-core");
const { build } = requireTools("esbuild");

const scores = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
const keys = ["str", "dex", "con", "int", "wis", "cha"];
const wizardArray = [8, 12, 13, 15, 14, 10];
const fighterArray = [15, 14, 13, 8, 10, 12];
const triples = [[1, 1, 1], [1, 2, 3], [1, 3, 5], [2, 4, 6], [4, 5, 6], [6, 6, 6]];
const quads = [[6, 1, 4, 1], [6, 5, 4, 2], [1, 1, 1, 1], [6, 6, 6, 6], [2, 2, 3, 2], [2, 4, 4, 4]];
const slot = (page, key) => page.locator(".npc-forge-ability-wall__row.is-" + key);
const score = (page, index) => page.getByRole("spinbutton", { name: scores[index] + " base score" });
const die = (page, total) => page.getByRole("button", { name: "Rolled total " + total + ". Unassigned.", exact: true });
const state = async (page) => JSON.parse(await page.locator("#forge-ability-state").textContent());
const button = (page, name) => page.getByRole("button", { name, exact: true });
const storageKey = "dndnext:player-character-forge:draft:v1:ability-regression";
const clericId = "00000000-0000-4000-8000-000000000345";
const rogueId = "00000000-0000-4000-8000-000000000347";
const otherBackgroundId = "00000000-0000-4000-8000-000000000348";
const backgroundId = "00000000-0000-4000-8000-000000000346";
const progressionStorage = "dndnext:player-character-forge:draft:v1:class-progression";
const clericFeatures = { 1: ["Divine Order"], 2: ["Channel Divinity"], 3: ["Cleric Subclass"],
  4: ["Ability Score Improvement"], 5: ["Sear Undead"], 19: ["Epic Boon"], 20: ["Greater Divine Intervention"] };
const rows = {
  class_catalog_preferred: [
    { id: rogueId, class_key: "rogue", class_name: "Rogue", source: "XPHB", ruleset: "vanilla",
      hit_die: 8, primary_abilities: ["dex"], saving_throws: ["dex", "int"],
      raw_payload: { startingProficiencies: { skills: [{ choose: { from: ["arcana", "stealth", "history", "medicine"], count: 4 } }] } } },
    { id: clericId, class_key: "cleric", class_name: "Cleric", source: "XPHB", ruleset: "vanilla",
      hit_die: 8, primary_abilities: ["wis"], saving_throws: ["wis", "cha"], spellcasting_ability: "wis",
      caster_progression: "full", raw_payload: {} },
    { id: "ability-fighter", class_key: "fighter", class_name: "Fighter", source: "XPHB", ruleset: "vanilla",
      hit_die: 10, primary_abilities: ["str"], saving_throws: ["str", "con"], raw_payload: {} },
    { id: "ability-wizard", class_key: "wizard", class_name: "Wizard", source: "XPHB", ruleset: "vanilla",
      hit_die: 6, primary_abilities: ["int"], saving_throws: ["int", "wis"], spellcasting_ability: "int",
      caster_progression: "full", raw_payload: {} },
  ],
  character_option_catalog_preferred: [
    { id: backgroundId, option_key: "lantern-keeper", option_type: "background", name: "Lantern Keeper", source: "XPHB",
      raw_payload: { skillProficiencies: [{ arcana: true }] } },
    { id: otherBackgroundId, option_key: "river-guide", option_type: "background", name: "River Guide", source: "XPHB",
      raw_payload: { skillProficiencies: [{ choose: { from: ["history", "medicine"], count: 1 } }] } },
    ...["Arcana", "Stealth", "History", "Medicine"].map((name) =>
      ({ id: "fixture-skill-" + name, option_key: name.toLowerCase(), option_type: "skill", name, source: "XPHB" })),
    { id: "ability-lucky", option_key: "lucky", option_type: "feat", name: "Lucky", source: "XPHB", category: "Origin", raw_payload: {} },
  ],
  items_catalog: [],
  spells_catalog: [],
  class_feature_option_catalog: [],
  class_feature_catalog: [
    ...[[1, "Divine Order", "Protector"], [5, "Sear Undead", "Lantern Ward"]].map(([level, name, option]) => ({
      id: "fixture-permanent-" + level, name, class_key: "cleric", level, feature_type: "class",
      source: "XPHB", class_source: "XPHB", description: "Choose one of the following options.",
      entries: [{ type: "entries", name: option, entries: ["Fictional permanent selection."] }],
    })),
    { id: "fixture-asi-level-4", class_key: "cleric", name: "Ability Score Improvement", class_name: "Cleric", level: 4,
      feature_type: "class", source: "XPHB", class_source: "XPHB", description: "Ability Score Improvement." },
    { id: "fixture-life-level-3", class_key: "cleric", name: "Disciple of Life", level: 3, feature_type: "subclass",
      source: "XPHB", class_source: "XPHB", subclass_name: "Life Domain", subclass_short_name: "Life",
      description: "A fictional fixture for the source-defined acquisition level." },
  ],
  class_level_progression: Array.from({ length: 20 }, (_, index) => ({
    class_level: index + 1, proficiency_bonus: 2 + Math.floor(index / 4), features: clericFeatures[index + 1] || [],
  })),
};
let browser;
let server;
let origin;
let scratch;

before(async () => {
  scratch = await mkdtemp(path.join(tmpdir(), "dndnext-forge-abilities-"));
  const bundle = path.join(scratch, "abilities.js");
  server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = "http://127.0.0.1:" + server.address().port;
  await build({
    absWorkingDir: repo, entryPoints: ["scripts/browser/forge_ability_scores_dom.jsx"],
    outfile: bundle, bundle: true, jsx: "automatic", loader: { ".js": "jsx" }, target: "chrome120",
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.NEXT_PUBLIC_SUPABASE_URL": JSON.stringify(origin),
      "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '"local-ability-fixture-only"',
    },
  });
  const js = await readFile(bundle);
  const css = await readFile(path.join(scratch, "abilities.css"));
  server.on("request", async (req, res) => {
    const { pathname, searchParams } = new URL(req.url, origin);
    const table = pathname.match(/^\/rest\/v1\/([a-z_]+)$/)?.[1];
    if (req.method === "GET" && Object.hasOwn(rows, table)) {
      const level = searchParams.get("class_level");
      const classKey = searchParams.get("class_key");
      const data = rows[table].filter((row) =>
        (table !== "class_level_progression" || !level || level === "eq." + row.class_level) &&
        (table !== "class_feature_catalog" || !classKey || classKey === "eq." + row.class_key));
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(data));
    } else if (req.method === "POST" && pathname === "/rest/v1/rpc/get_player_forge_starting_equipment_v1") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const { p_class_id, p_background_id, p_level } = JSON.parse(body);
      if (![clericId, rogueId].includes(p_class_id) || ![backgroundId, otherBackgroundId].includes(p_background_id) || !Number.isInteger(p_level)) {
        res.writeHead(400).end();
      } else {
        res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({
          catalogReady: true, sourceIncomplete: true, level: p_level,
          classOptions: [], backgroundOptions: [], choiceOptions: {},
        }));
      }
    } else if (req.method === "GET" && pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(
        '<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="/abilities.css"><title>Forge ability regression</title><div id="forge-fixture"></div><script src="/abilities.js"></script>');
    } else if (req.method === "GET" && pathname === "/abilities.js") {
      res.writeHead(200, { "Content-Type": "application/javascript" }).end(js);
    } else if (req.method === "GET" && pathname === "/abilities.css") {
      res.writeHead(200, { "Content-Type": "text/css" }).end(css);
    } else if (req.method === "GET" && (/^\/media\/(?:classes|subclasses|species)\/[\w-]+\.webp$/.test(pathname) ||
        /^\/ui\/forge\/backgrounds\/(?:icons|crests|banners)\/[\w-]+\.webp$/.test(pathname))) {
      const artwork = await readFile(path.join(repo, "public", pathname)).catch(() => null);
      if (artwork) res.writeHead(200, { "Content-Type": "image/webp" }).end(artwork);
      else res.writeHead(404).end();
    } else if (req.method === "GET" && /^\/ui\/forge\/training\/[\w-]+\.svg$/.test(pathname)) {
      const icon = await readFile(path.join(repo, "public", pathname)).catch(() => null);
      if (icon) res.writeHead(200, { "Content-Type": "image/svg+xml" }).end(icon);
      else res.writeHead(404).end();
    } else {
      res.writeHead(404).end();
    }
  });
  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
});

after(async () => {
  await browser?.close();
  if (server?.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  if (scratch) await rm(scratch, { recursive: true, force: true });
});

async function withPage(run, { reducedMotion = "reduce", draft = null, mode = "player", progressionDraft = null } = {}) {
  const context = await browser.newContext({ reducedMotion, viewport: { width: 1550, height: 1040 } });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const browserErrors = [];
  const external = [];
  const unexpectedResponses = [];
  try {
    if (draft) await page.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: storageKey, value: draft });
    if (progressionDraft) await page.addInitScript(({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    }, { key: progressionStorage, value: progressionDraft });
    page.on("pageerror", (error) => browserErrors.push(error.message));
    page.on("response", (response) => {
      if (!response.ok()) unexpectedResponses.push(response.status() + " " + response.url());
    });
    await page.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === origin) return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    await page.goto(progressionDraft ? origin + "/?progression" : mode === "npc" ? origin + "/?mode=npc" : origin);
    if (progressionDraft) {
      await run(page);
      return;
    }
    if (mode === "npc") {
      await button(page, "Wizard").click();
      await button(page, "Abilities").click();
    }
    await waitForWizard(page);
    await run(page);
  } finally {
    await context.close();
    assert.deepEqual(browserErrors, []);
    assert.deepEqual(external, []);
    assert.deepEqual(unexpectedResponses, []);
  }
}

function waitForWizard(page) {
  return page.waitForFunction(() => JSON.parse(document.querySelector("#forge-ability-state")?.textContent || "{}").selectedClass === "wizard");
}

async function reloadDraft(page) {
  await page.reload();
  await waitForWizard(page);
}

async function chooseDice(page, method, groups) {
  await page.evaluate((groups) => window.queueForgeAbilityDice(groups), groups);
  await button(page, method).click();
  assert.equal(await page.getByRole("button", { name: "Roll dice first" }).count(), 6);
  await page.evaluate((groups) => window.queueForgeAbilityDice(groups), groups);
  await button(page, "Roll Dice").click();
}

async function assign(page, total, key) {
  await die(page, total).click();
  await slot(page, key).getByRole("button", { name: "Place selected die" }).click();
}

async function expectScores(page, values) {
  assert.deepEqual(await Promise.all(scores.map((_, index) => score(page, index).inputValue())), values.map(String));
}

function expectSheet(snapshot, expected, hp, spell) {
  assert.deepEqual(keys.map((key) => snapshot.finalAbilities[key]), expected);
  assert.deepEqual(keys.map((key) => snapshot.sheet.abilities[key].score), expected);
  assert.equal(snapshot.sheet.hp, hp);
  assert.equal(snapshot.sheet.maxHp, hp);
  if (spell) assert.deepEqual([snapshot.sheet.spellcasting.spellSaveDc, snapshot.sheet.spellcasting.spellAttackBonus], spell);
}

async function expectGuide(page, index, value, modifier) {
  await slot(page, keys[index]).hover();
  const guide = page.locator(".npc-forge-ability-guide__focus");
  assert.match(await guide.innerText(), new RegExp(scores[index] + "[\\s\\S]*Score " + value + "\\s+•\\s+Modifier " + (modifier.startsWith("+") ? "\\" : "") + modifier));
  assert.ok(await guide.locator("li").count() >= 2);
}

test("3d6 allocates six totals, displays rules math, and persists assignments across reload", async () => withPage(async (page) => {
  await chooseDice(page, "Standard 3d6", triples);
  assert.ok((await state(page)).errors.includes("Assign all six generated totals."));
  const expected = [3, 6, 9, 18, 12, 15];
  for (const [index, total] of expected.entries()) await assign(page, total, keys[index]);
  const complete = await state(page);
  assert.equal(Object.keys(complete.allocation).length, 6);
  assert.equal(new Set(Object.values(complete.allocation)).size, 6);
  assert.ok(!complete.errors.includes("Assign all six generated totals."));
  expectSheet(complete, expected, 11, [14, 6]);
  await expectGuide(page, 3, 18, "+4");
  const assigned = slot(page, "int").getByRole("button", { name: /^Rolled total 18/ });
  await assigned.hover();
  const tooltip = await assigned.getByRole("tooltip").textContent();
  assert.match(tooltip, /3d6.*Dice: 6, 6, 6.*6 \+ 6 \+ 6 = 18/);
  assert.doesNotMatch(tooltip, /Dropped:/);

  await reloadDraft(page);
  await page.locator("[data-forge-assigned-roll]").last().waitFor();
  const restored = await state(page);
  assert.deepEqual(restored.rolls, complete.rolls);
  assert.deepEqual(restored.allocation, complete.allocation);
  expectSheet(restored, expected, 11, [14, 6]);
}));

test("4d6 displays dropped math, supports drag swaps and returns, then resets on reroll", async () => withPage(async (page) => {
  await chooseDice(page, "4d6 drop lowest", quads);
  const original = await state(page);
  assert.deepEqual(original.rolls.map(({ total, droppedIndex }) => [total, droppedIndex]), [[11, 1], [15, 3], [3, 0], [18, 0], [7, 0], [12, 0]]);
  await die(page, 11).hover();
  assert.match(await die(page, 11).getByRole("tooltip").textContent(), /Dropped: 1.*6 \+ 4 \+ 1 = 11/);
  await die(page, 11).dragTo(slot(page, "str"));
  await assign(page, 15, "dex");
  const sourceDie = slot(page, "str").getByRole("button", { name: /^Rolled total 11/ });
  await sourceDie.dragTo(slot(page, "dex"));
  assert.deepEqual((await state(page)).allocation, { str: original.rolls[1].id, dex: original.rolls[0].id });
  await slot(page, "dex").getByRole("button", { name: /^Rolled total 11/ }).dragTo(slot(page, "wis"));
  assert.deepEqual((await state(page)).allocation, { str: original.rolls[1].id, wis: original.rolls[0].id });
  assert.equal(await slot(page, "wis").getByLabel("Wisdom modifier +0").count(), 1);
  await slot(page, "str").getByRole("button", { name: "Return rolled total 15 from Strength to the dice tray" }).click();
  await die(page, 15).waitFor();
  assert.deepEqual((await state(page)).allocation, { wis: original.rolls[0].id });
  await die(page, 15).click();
  assert.equal((await state(page)).selectedRollId, original.rolls[1].id);

  await page.evaluate((quads) => window.queueForgeAbilityDice(quads.reverse()), quads);
  await page.getByRole("button", { name: /Roll Again/ }).click();
  const rerolled = await state(page);
  assert.deepEqual(rerolled.rolls.map(({ total }) => total), [12, 7, 18, 3, 15, 11]);
  assert.ok(rerolled.rolls.every(({ id }) => !original.rolls.some((roll) => roll.id === id)));
  assert.deepEqual(rerolled.allocation, {});
  assert.equal(rerolled.selectedRollId, "");
  assert.equal(await page.locator("[data-forge-assigned-roll]").count(), 0);
  assert.equal(await page.getByRole("button", { name: /^Rolled total.* Unassigned\.$/ }).count(), 6);
  assert.ok(rerolled.errors.includes("Assign all six generated totals."));
}));

test("Point Buy enforces input bounds and exact budget, and restores spent points", async () => withPage(async (page) => {
  await button(page, "Point Buy").click();
  await expectScores(page, [8, 8, 8, 8, 8, 8]);
  assert.equal(await score(page, 0).getAttribute("min"), "8");
  assert.equal(await score(page, 0).getAttribute("max"), "15");
  for (const value of ["7", "16", "8.5"]) {
    await score(page, 0).fill(value);
    assert.equal(await score(page, 0).inputValue(), "8");
  }
  const spent = [15, 14, 13, 12, 10, 8];
  for (const [index, value] of spent.entries()) await score(page, index).fill(String(value));
  assert.equal(await page.getByText("0 / 27 remaining").count(), 1);
  assert.ok(!(await state(page)).errors.includes("Spend the full 27-point Point Buy budget."));
  await score(page, 5).fill("9");
  await expectScores(page, spent);
  await score(page, 1).fill("13");
  assert.equal(await page.getByText("2 / 27 remaining").count(), 1);
  assert.ok((await state(page)).errors.includes("Spend the full 27-point Point Buy budget."));
  await score(page, 5).fill("10");
  await reloadDraft(page);
  await page.getByText("0 / 27 remaining").waitFor();
  await expectScores(page, [15, 13, 13, 12, 10, 10]);
  expectSheet(await state(page), [15, 13, 13, 12, 10, 10], 17, [11, 3]);
}));

test("Standard Class Array switches class placement and keeps inputs read-only", async () => withPage(async (page) => {
  await expectScores(page, wizardArray);
  assert.deepEqual(await Promise.all(scores.map((_, index) => score(page, index).evaluate((input) => input.readOnly))), Array(6).fill(true));
  await expectGuide(page, 0, 8, "-1");
  expectSheet(await state(page), wizardArray, 17, [12, 4]);
  await button(page, "Fighter").click();
  await expectScores(page, fighterArray);
  expectSheet(await state(page), fighterArray, 25);
  assert.equal((await state(page)).sheet.spellcasting, null);
  await button(page, "Wizard").click();
  await expectScores(page, wizardArray);
  await button(page, "Manual Assign").click();
  await score(page, 0).fill("19");
  await button(page, "Standard Class Array").click();
  await expectScores(page, wizardArray);
}));

test("Manual Assign, bonus modes and guide stay consistent with the outgoing sheet", async () => withPage(async (page) => {
  await button(page, "Manual Assign").click();
  const entered = [1, 9, 13, 18, 20, 11];
  for (const [index, value] of entered.entries()) await score(page, index).fill(String(value));
  await expectScores(page, entered);
  await expectGuide(page, 0, 1, "-5");
  await expectGuide(page, 5, 11, "+0");
  expectSheet(await state(page), entered, 17, [14, 6]);
  const bonus = page.locator(".npc-forge-ability-bonus-card");
  const choices = bonus.getByRole("combobox");
  await choices.nth(0).selectOption("int");
  await choices.nth(1).selectOption("int");
  assert.ok((await state(page)).errors.some((error) => error.includes("Choose different abilities")));
  await choices.nth(1).selectOption("con");
  await bonus.getByRole("button", { name: /Add bonuses/ }).click();
  expectSheet(await state(page), [1, 9, 14, 20, 20, 11], 20, [15, 7]);
  await expectGuide(page, 3, 20, "+5");

  await button(page, "+1 in three different stats").click();
  for (const name of ["Dexterity", "Constitution", "Wisdom", "Charisma"]) {
    await bonus.locator(".npc-forge-ability-choice").filter({ has: page.getByText(name, { exact: true }) }).click();
  }
  assert.deepEqual((await state(page)).bonus.plusOnes, ["dex", "con", "wis"]);
  expectSheet(await state(page), [1, 10, 14, 18, 20, 11], 20, [14, 6]);
  await expectGuide(page, 1, 10, "+0");
  await reloadDraft(page);
  await bonus.getByRole("button", { name: /Add bonuses/ }).waitFor();
  await expectScores(page, entered);
  expectSheet(await state(page), [1, 10, 14, 18, 20, 11], 20, [14, 6]);
  await button(page, "Bonus feat").click();
  assert.match(await bonus.innerText(), /specific feat is chosen later in Training/);
  assert.ok((await state(page)).errors.includes("Choose the Species Bonus feat."));
  expectSheet(await state(page), entered, 17, [14, 6]);
}));

function waitForSettledDice(page) {
  return page.waitForFunction(() => {
    const dice = [...document.querySelectorAll('[aria-label="Ability score result dice"] button[data-settled]')];
    return dice.length === 6 && dice.every((die) => die.dataset.settled === "true");
  }, null, { timeout: 15000 });
}

test("Animated dice and rerolls settle with authoritative totals and equal results remain independently assignable", async () => withPage(async (page) => {
  const repeatedTotals = [[1, 2, 3], [2, 2, 2], ...triples.slice(2)];
  await chooseDice(page, "Standard 3d6", repeatedTotals);
  await waitForSettledDice(page);
  const equalDice = die(page, 6);
  assert.equal(await equalDice.count(), 2);
  await equalDice.first().click();
  await slot(page, "str").getByRole("button", { name: "Place selected die" }).click();
  await assign(page, 6, "dex");
  const snapshot = await state(page);
  assert.notEqual(snapshot.allocation.str, snapshot.allocation.dex);
  assert.equal(snapshot.sheet.abilities.str.score, 6);
  assert.equal(snapshot.sheet.abilities.dex.score, 6);

  await page.evaluate((groups) => window.queueForgeAbilityDice(groups), triples);
  await page.getByRole("button", { name: /Roll Again/ }).click();
  const rerolled = await state(page);
  assert.deepEqual(rerolled.allocation, {});
  assert.ok(rerolled.rolls.every(({ id }) => !snapshot.rolls.some((roll) => roll.id === id)));
  assert.ok(await page.getByLabel("Ability score result dice").locator('button[data-settled="false"]').count() > 0);
  await waitForSettledDice(page);
  assert.equal(await visibleDice(page).count(), 6);
}, { reducedMotion: "no-preference" }));

test("Draft restoration discards obsolete roll IDs and preserves a separate storage scope", async () => {
  const rolls = triples.map((dice, index) => ({ id: "fixture-" + index, method: "3d6", dice, droppedIndex: -1, total: dice.reduce((total, die) => total + die, 0) }));
  await withPage(async (page) => {
    const restored = await state(page);
    assert.deepEqual(restored.rolls, rolls);
    assert.deepEqual(restored.allocation, {});
    assert.equal(restored.selectedRollId, "");
    assert.ok(restored.errors.includes("Assign all six generated totals."));
    assert.equal(await page.locator("[data-forge-assigned-roll]").count(), 0);
    const otherScope = storageKey + "-other";
    const data = await page.evaluate(({ active, other }) => {
      localStorage.setItem(other, JSON.stringify({ version: 1, controller: { draft: { name: "Rowan Elsewhere" } } }));
      return JSON.parse(localStorage.getItem(active)).controller;
    }, { active: storageKey, other: otherScope });
    assert.equal(data.draft.name, "Mira Lantern");
    await button(page, "Manual Assign").click();
    assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).controller.draft.name, otherScope), "Rowan Elsewhere");
  }, { draft: { version: 1, controller: { step: 3, rolls, allocation: { str: "old-roll" }, selectedRollId: "old-roll",
    draft: { name: "Mira Lantern", classKey: "wizard", classOptionId: "ability-wizard", abilityMethod: "3d6" } } } });
});

for (const [mode, hp] of [["player", 35], ["npc", 13]]) {
  test(mode + " Manual Assign normalizes the input and preserves high scores in the guide, preview and sheet", async () => withPage(async (page) => {
    assert.equal((await state(page)).playerMode, mode === "player");
    await button(page, "Manual Assign").click();
    const intelligence = score(page, 3);
    assert.equal(await intelligence.getAttribute("min"), "1");
    assert.equal(await intelligence.getAttribute("max"), "30");
    await intelligence.fill("30");
    await score(page, 2).fill("24");
    await expectGuide(page, 3, 30, "+10");
    await expectGuide(page, 2, 24, "+7");

    const inputs = ["-2", "7.6", "24", "31", "12.6", "20"];
    for (const [index, value] of inputs.entries()) await score(page, index).fill(value);
    const expected = [1, 8, 24, 30, 13, 20];
    await expectScores(page, expected);
    expectSheet(await state(page), expected, hp, [20, 12]);

    const choices = page.locator(".npc-forge-ability-bonus-card").getByRole("combobox");
    await choices.nth(0).selectOption("int");
    await choices.nth(1).selectOption("con");
    for (const [base, final] of [[18, 20], [19, 20], [20, 20], [24, 24], [30, 30]]) {
      await intelligence.fill(String(base));
      const snapshot = await state(page);
      assert.equal(snapshot.base.int, base);
      assert.equal(snapshot.sheet.abilities.int.score, final);
    }
    expectSheet(await state(page), expected, hp, [20, 12]);

    await button(page, "Review").click();
    const preview = page.locator(".npc-forge-review-abilities > div");
    assert.deepEqual(await preview.locator("strong").allTextContents(), expected.map(String));
    assert.deepEqual(await preview.locator("small").allTextContents(), ["-5", "-1", "+7", "+10", "+1", "+5"]);
    assert.ok(await page.locator(".npc-forge-review-banner").getByText(hp + " HP", { exact: true }).isVisible());

    if (mode === "player") {
      await button(page, "Abilities").click();
      await reloadDraft(page);
      await expectScores(page, expected);
      await expectGuide(page, 3, 30, "+10");
      expectSheet(await state(page), expected, hp, [20, 12]);
    }
  }, { mode }));
}

test("Restoring a saved Manual Assign draft normalizes old out-of-range and fractional scores", async () => {
  const baseAbilities = { str: 0, dex: "8.6", con: 27, int: "30.75", wis: { score: "11.4" }, cha: "invalid" };
  const saved = { version: 1, controller: { step: 3, draft: {
    name: "Mira Lantern", classKey: "wizard", classOptionId: "ability-wizard", abilityMethod: "manual", level: 3, baseAbilities,
  } } };
  await withPage(async (page) => {
    const expected = [1, 9, 27, 30, 11, 10];
    await expectScores(page, expected);
    expectSheet(await state(page), expected, 38, [20, 12]);
    const persisted = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).controller.draft.baseAbilities, storageKey);
    assert.deepEqual(keys.map((key) => persisted[key]), expected);
  }, { draft: saved });
});

test("Changing class preserves Point Buy scores and unspent budget while clearing class choices", async () => {
  const priorChoices = {
    skills: ["arcana"], expertise: ["arcana"], spells: { "fixture-spell": "known" },
    equipment: { mode: "package", classOption: "fixture-package" },
  };
  await withPage(async (page) => {
    assert.deepEqual((await state(page)).classChoices, priorChoices);
    await button(page, "Point Buy").click();
    const custom = [15, 14, 13, 8, 9, 10];
    for (const [index, value] of custom.entries()) await score(page, index).fill(String(value));
    await expectScores(page, custom);
    assert.equal(await page.getByText("3 / 27 remaining").count(), 1);

    await button(page, "Fighter").click();
    const purchased = await state(page);
    assert.equal(purchased.method, "pointBuy");
    assert.equal(purchased.selectedClass, "fighter");
    await expectScores(page, custom);
    assert.equal(await page.getByText("3 / 27 remaining").count(), 1);
    assert.ok(purchased.errors.includes("Spend the full 27-point Point Buy budget."));
    assert.deepEqual(purchased.classChoices, { skills: [], expertise: [], spells: {}, equipment: {} });
    expectSheet(purchased, custom, 25);

    await score(page, 3).fill("11");
    await button(page, "Wizard").click();
    await expectScores(page, [15, 14, 13, 11, 9, 10]);
    assert.equal(await page.getByText("0 / 27 remaining").count(), 1);
    assert.ok(!(await state(page)).errors.includes("Spend the full 27-point Point Buy budget."));
  }, { draft: { version: 1, controller: { step: 3, draft: {
    classKey: "wizard", classOptionId: "ability-wizard", abilityMethod: "standard", level: 3,
    selectedClassSkills: priorChoices.skills, expertiseSkills: priorChoices.expertise,
    spellSelections: priorChoices.spells, startingEquipment: priorChoices.equipment,
  } } } });
});

test("Changing class preserves all Manual Assign scores and recalculates class statistics", async () => withPage(async (page) => {
  await button(page, "Manual Assign").click();
  const custom = [19, 17, 16, 13, 11, 5];
  for (const [index, value] of custom.entries()) await score(page, index).fill(String(value));
  await expectScores(page, custom);

  await button(page, "Fighter").click();
  const manual = await state(page);
  assert.equal(manual.method, "manual");
  assert.equal(manual.selectedClass, "fighter");
  assert.equal(manual.sheet.spellcasting, null);
  await expectScores(page, custom);
  expectSheet(manual, custom, 31);

  await button(page, "Wizard").click();
  await expectScores(page, custom);
  expectSheet(await state(page), custom, 23, [11, 3]);
}));

for (const [method, groups, totals] of [
  ["Standard 3d6", triples, [3, 18, 6]],
  ["4d6 drop lowest", quads, [11, 15, 18]],
]) {
  test("Changing class preserves " + method + " dice, allocations and selected die", async () => withPage(async (page) => {
    await chooseDice(page, method, groups);
    await assign(page, totals[0], "str");
    await assign(page, totals[1], "int");
    await die(page, totals[2]).click();
    const before = await state(page);
    assert.equal(Object.keys(before.allocation).length, 2);
    assert.ok(before.selectedRollId);
    await button(page, "Fighter").click();
    const fighter = await state(page);
    assert.equal(fighter.selectedClass, "fighter");
    assert.equal(fighter.method, before.method);
    assert.deepEqual(fighter.rolls, before.rolls);
    assert.deepEqual(fighter.allocation, before.allocation);
    assert.equal(fighter.selectedRollId, before.selectedRollId);
    assert.deepEqual(fighter.finalAbilities, before.finalAbilities);
    assert.equal(fighter.sheet.spellcasting, null);
    assert.equal(await page.locator("[data-forge-assigned-roll]").count(), 2);
  }));
}

function savedRolls(groups = triples) {
  return groups.map((dice, index) => ({
    id: "fixture-" + index, method: "3d6", dice, droppedIndex: -1,
    total: dice.reduce((total, die) => total + die, 0),
  }));
}

function savedDiceDraft(rolls, allocation, selectedRollId = "") {
  return { version: 1, controller: { step: 3, rolls, allocation, selectedRollId,
    draft: { classKey: "wizard", classOptionId: "ability-wizard", abilityMethod: "3d6", level: 3,
      speciesBonus: { mode: "feat", featId: "ability-lucky" } } } };
}

test("A restored roll draft requires six distinct assigned IDs", async () => {
  const rolls = savedRolls();
  const duplicate = Object.fromEntries(keys.map((key) => [key, rolls[0].id]));
  await withPage(async (page) => {
    const snapshot = await state(page);
    assert.deepEqual(snapshot.rolls, rolls);
    assert.deepEqual(snapshot.allocation, { str: rolls[0].id });
    assert.deepEqual(snapshot.errors, ["Assign all six generated totals."]);
    assert.equal(await page.locator("[data-forge-assigned-roll]").count(), 1);
    assert.deepEqual(keys.map((key) => snapshot.sheet.abilities[key].score), [3, 10, 10, 10, 10, 10]);

    for (const [index, key] of keys.slice(1).entries()) await assign(page, rolls[index + 1].total, key);
    const complete = await state(page);
    assert.deepEqual(complete.errors, []);
    assert.deepEqual(complete.rolls, rolls);
    assert.deepEqual(Object.values(complete.allocation), rolls.map(({ id }) => id));
    expectSheet(complete, [3, 6, 9, 12, 15, 18], 11, [11, 3]);
  }, { draft: savedDiceDraft(rolls, duplicate) });
});

test("Restoring a partial draft keeps valid assignments and clears only stale or repeated entries", async () => {
  const rolls = savedRolls();
  const saved = { wis: rolls[4].id, int: "obsolete", str: rolls[0].id, con: rolls[0].id, dex: "" };
  const expected = { str: rolls[0].id, wis: rolls[4].id };
  await withPage(async (page) => {
    const restored = await state(page);
    assert.deepEqual(restored.rolls, rolls);
    assert.deepEqual(restored.allocation, expected);
    assert.equal(restored.selectedRollId, rolls[2].id);
    assert.deepEqual(restored.errors, ["Assign all six generated totals."]);
    assert.equal(await page.locator("[data-forge-assigned-roll]").count(), 2);
    assert.equal(await page.getByRole("button", { name: /^Rolled total.* Unassigned\.$/ }).count(), 4);
    expectSheet(restored, [3, 10, 10, 10, 15, 10], 14, [10, 2]);

    const persisted = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).controller, storageKey);
    assert.deepEqual(persisted.rolls, rolls);
    assert.deepEqual(persisted.allocation, expected);
    assert.equal(persisted.diceRevealed, true);
  }, { draft: savedDiceDraft(rolls, saved, rolls[2].id) });
});

test("A fully assigned draft restores identical totals by distinct IDs and can complete", async () => {
  const rolls = savedRolls([[1, 2, 3], [2, 2, 2], ...triples.slice(2)]);
  const allocation = Object.fromEntries(keys.map((key, index) => [key, rolls[index].id]));
  await withPage(async (page) => {
    const restored = await state(page);
    assert.deepEqual(restored.rolls, rolls);
    assert.deepEqual(restored.allocation, allocation);
    assert.deepEqual(restored.errors, []);
    assert.equal(await page.locator("[data-forge-assigned-roll]").count(), 6);
    assert.equal(await slot(page, "str").locator("[data-forge-assigned-roll]").getAttribute("data-forge-assigned-roll"), rolls[0].id);
    assert.equal(await slot(page, "dex").locator("[data-forge-assigned-roll]").getAttribute("data-forge-assigned-roll"), rolls[1].id);
    expectSheet(restored, [6, 6, 9, 12, 15, 18], 11, [11, 3]);
  }, { draft: savedDiceDraft(rolls, allocation) });
});

test("Bonus Feat keeps base scores while restoring a valid selected feat", async () => {
  await withPage(async (page) => {
    const snapshot = await state(page);
    assert.equal(snapshot.bonus.featId, "ability-lucky");
    assert.deepEqual(snapshot.errors, []);
    assert.deepEqual(snapshot.sheet.feats, ["Lucky"]);
    expectSheet(snapshot, wizardArray, 17, [12, 4]);
  }, { draft: { version: 1, controller: { step: 3, draft: {
    classKey: "wizard", classOptionId: "ability-wizard", abilityMethod: "standard", level: 3,
    baseAbilities: Object.fromEntries(keys.map((key, index) => [key, wizardArray[index]])),
    speciesBonus: { mode: "feat", featId: "ability-lucky" },
  } } } });
});

function visibleDice(page) {
  return page.getByRole("button", { name: /^Rolled total.* Unassigned\.$/ });
}

test("A just-rolled, unassigned dice pool remains available after reload and class change", async () => withPage(async (page) => {
  await chooseDice(page, "Standard 3d6", triples);
  const original = await state(page);
  assert.deepEqual(original.allocation, {});
  assert.equal(await visibleDice(page).count(), 6);

  await reloadDraft(page);
  assert.deepEqual((await state(page)).rolls, original.rolls);
  assert.equal(await visibleDice(page).count(), 6);
  assert.equal(await button(page, "Roll Dice").count(), 0);
  const persisted = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).controller, storageKey);
  assert.equal(persisted.diceRevealed, true);

  await button(page, "Fighter").click();
  assert.equal((await state(page)).selectedClass, "fighter");
  assert.deepEqual((await state(page)).rolls, original.rolls);
  assert.equal(await visibleDice(page).count(), 6);
}));

test("Returning the last die keeps the same revealed pool when revisiting Abilities", async () => withPage(async (page) => {
  await chooseDice(page, "Standard 3d6", triples);
  const original = await state(page);
  await assign(page, 3, "str");
  await slot(page, "str").getByRole("button", { name: "Return rolled total 3 from Strength to the dice tray" }).click();
  assert.deepEqual((await state(page)).allocation, {});
  assert.equal(await visibleDice(page).count(), 6);

  await button(page, "Back").click();
  assert.equal((await state(page)).step, "class");
  assert.equal(await page.getByLabel("Ability dice tray").count(), 0);
  await button(page, "Abilities").click();
  assert.equal((await state(page)).step, "abilities");
  assert.deepEqual((await state(page)).rolls, original.rolls);
  assert.equal(await visibleDice(page).count(), 6);
}));

test("Changing the ability method hides prior dice and waits for a new roll", async () => withPage(async (page) => {
  await chooseDice(page, "Standard 3d6", triples);
  const original = await state(page);
  await assign(page, 3, "str");
  await button(page, "Standard 3d6").click();
  assert.deepEqual((await state(page)).rolls, original.rolls);
  assert.equal(await page.locator("[data-forge-assigned-roll]").count(), 1);

  await page.evaluate((groups) => window.queueForgeAbilityDice(groups), quads);
  await button(page, "4d6 drop lowest").click();
  await button(page, "Roll Dice").waitFor();
  assert.deepEqual((await state(page)).allocation, {});
  assert.equal(await visibleDice(page).count(), 0);
  await reloadDraft(page);
  await button(page, "Roll Dice").waitFor();
  assert.equal(await visibleDice(page).count(), 0);
  await page.evaluate((groups) => window.queueForgeAbilityDice(groups), quads);
  await button(page, "Roll Dice").click();
  assert.deepEqual((await state(page)).rolls.map(({ total }) => total), [11, 15, 3, 18, 7, 12]);

  await button(page, "Manual Assign").click();
  assert.equal(await page.getByLabel("Ability dice tray").count(), 0);
  await page.evaluate((groups) => window.queueForgeAbilityDice(groups), triples);
  await button(page, "Standard 3d6").click();
  await button(page, "Roll Dice").waitFor();
  assert.equal(await visibleDice(page).count(), 0);
}));

test("Reset clears revealed dice, allocations and the selected die", async () => withPage(async (page) => {
  await chooseDice(page, "4d6 drop lowest", quads);
  const revealed = await state(page);
  await assign(page, 11, "str");
  await die(page, 15).click();

  page.once("dialog", (dialog) => dialog.accept());
  await button(page, "Reset draft").click();
  assert.equal((await state(page)).step, "species");
  await button(page, "Wizard").click();
  await button(page, "Abilities").click();
  await button(page, "Roll Dice").waitFor();
  const reset = await state(page);
  assert.equal(reset.method, "4d6");
  assert.deepEqual(reset.allocation, {});
  assert.equal(reset.selectedRollId, "");
  assert.ok(reset.rolls.every(({ id }) => !revealed.rolls.some((roll) => roll.id === id)));
  assert.equal(await visibleDice(page).count(), 0);
  await reloadDraft(page);
  await button(page, "Roll Dice").waitFor();
  assert.equal(await visibleDice(page).count(), 0);
}));

test("Legacy drafts with no valid assignment keep the Roll Dice prompt", async () => {
  const rolls = savedRolls();
  for (const allocation of [{}, { str: "obsolete" }]) {
    await withPage(async (page) => {
      await button(page, "Roll Dice").waitFor();
      assert.deepEqual((await state(page)).rolls, rolls);
      assert.deepEqual((await state(page)).allocation, {});
      assert.equal(await visibleDice(page).count(), 0);
    }, { draft: savedDiceDraft(rolls, allocation) });
  }
});

function classDraft(step, level, selectedKey = "") {
  const options = [{ key: "XPHB:life-domain", name: "Life Domain", source: "XPHB", firstLevel: 3 }];
  return { version: 1, controller: { step, draft: {
    name: "Mira Lantern", classKey: "cleric", classOptionId: clericId, level, abilityMethod: "manual",
    baseAbilities: { str: 10, dex: 10, con: 14, int: 10, wis: 16, cha: 10 },
  } }, choices: { class: {
    classId: clericId, classKey: "cleric", className: "Cleric", classSource: "XPHB", options, level,
    selectedKey, catalogReady: true, featureCatalogReady: true, featureGroups: [], featureSelections: {},
  } } };
}

test("Mounted Class guide shows catalog features on their rows and tracks the starting level", async () => {
  await withPage(async (page) => {
    const input = page.getByRole("spinbutton", { name: "Starting character level" });
    await input.waitFor();
    const guide = page.getByRole("table");
    await page.getByRole("button", { name: "Open Subclass Browser. Subclass selection unlocks at level 3." }).waitFor();
    await input.fill("3");
    await page.getByRole("button", { name: "Open Subclass Browser", exact: true }).waitFor();
    for (const [level, name] of [[1, "Divine Order"], [2, "Channel Divinity"], [5, "Sear Undead"], [19, "Epic Boon"], [20, "Greater Divine Intervention"]]) {
      const row = guide.getByRole("row").filter({ has: page.getByRole("button", { name: "View " + name + " details", exact: true }) });
      assert.equal(await row.locator("strong").innerText(), String(level));
    }
    for (const level of [1, 3, 5, 9, 13, 17, 20]) {
      await input.fill(String(level));
      const current = guide.locator(".is-current");
      assert.equal(await current.locator("strong").innerText(), String(level));
      assert.match(await current.innerText(), new RegExp("\\+" + (2 + Math.floor((level - 1) / 4))));
    }
  }, { progressionDraft: classDraft(2, 1) });
});

test("Mounted review restores the chosen subclass and class statistics after revisiting Abilities", async () => {
  await withPage(async (page) => {
    const preview = page.locator(".npc-forge-review-banner");
    await preview.getByText(/Cleric level 17.*Life Domain/).waitFor();
    assert.match(await preview.innerText(), /Cleric level 17.*Life Domain/);
    assert.match(await preview.innerText(), /PB \+6[\s\S]*122 HP[\s\S]*17d8/);
    const nav = page.getByRole("navigation", { name: "Character creation steps" });
    await nav.getByRole("button", { name: /Abilities/ }).click();
    assert.equal(await score(page, 2).inputValue(), "14");
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), progressionStorage);
    assert.equal(saved.choices.class.selectedKey, "XPHB:life-domain");
    assert.equal(saved.controller.draft.level, 17);
    await page.reload();
    await score(page, 2).waitFor();
    const restored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), progressionStorage);
    assert.deepEqual(restored.choices.class, saved.choices.class);
    assert.equal(restored.controller.draft.baseAbilities.con, 14);
  }, { progressionDraft: classDraft(9, 17, "XPHB:life-domain") });
});

test("Starting-level edits select exactly one progression row and preserve unrelated draft choices", async () => {
  const saved = classDraft(2, 4, "XPHB:life-domain");
  Object.assign(saved.controller.draft, { selectedClassSkills: ["medicine"], secret: "The lamp speaks at dusk." });
  await withPage(async (page) => {
    const input = page.getByRole("spinbutton", { name: "Starting character level" });
    await input.waitFor();
    const current = page.getByRole("table").locator(".is-current");
    for (const [entered, level] of [["4.5", 5], ["4.49", 4], ["", 1], ["-3", 1], ["25", 20], ["2.5", 3]]) {
      await input.fill(entered);
      assert.equal(await input.inputValue(), String(level));
      assert.equal(await current.count(), 1);
      assert.equal(await current.locator("strong").innerText(), String(level));
      const restored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), progressionStorage);
      assert.equal(restored.controller.draft.level, level);
      for (const field of ["selectedClassSkills", "secret", "baseAbilities", "classOptionId"]) {
        assert.deepEqual(restored.controller.draft[field], saved.controller.draft[field]);
      }
    }
  }, { progressionDraft: saved });
});

test("Restored fractional levels reach the mounted progression, feat, spell and equipment reads as integers", async () => {
  const restored = classDraft(2, "4.5", "XPHB:life-domain");
  restored.controller.draft.backgroundOptionId = backgroundId;
  await withPage(async (page) => {
    const requestFor = (matches) => page.waitForRequest((request) => matches(new URL(request.url())));
    const [featRead, equipmentRead] = await Promise.all([
      requestFor((url) => url.pathname === "/rest/v1/class_feature_catalog" &&
        url.searchParams.get("name")?.includes("Ability Score Improvement")),
      requestFor((url) => url.pathname === "/rest/v1/rpc/get_player_forge_starting_equipment_v1"),
      page.reload(),
    ]);
    assert.equal(new URL(featRead.url()).searchParams.get("level"), "lte.5");
    assert.deepEqual(equipmentRead.postDataJSON(), {
      p_class_id: clericId, p_background_id: backgroundId, p_level: 5,
    });
    const current = page.getByRole("table").locator(".is-current");
    assert.equal(await current.locator("strong").innerText(), "5");
    await current.getByRole("button", { name: "View Sear Undead details" }).waitFor();
  }, { progressionDraft: restored });
  await withPage(async (page) => {
    const [spellRead] = await Promise.all([
      page.waitForRequest((request) => {
        const url = new URL(request.url());
        return url.pathname === "/rest/v1/class_level_progression" && url.searchParams.has("class_level");
      }),
      page.reload(),
    ]);
    assert.equal(new URL(spellRead.url()).searchParams.get("class_level"), "eq.5");
  }, { progressionDraft: classDraft(5, "4.5", "XPHB:life-domain") });
  await withPage(async (page) => {
    const preview = page.locator(".npc-forge-review-banner");
    await preview.getByText(/Cleric level 5.*Life Domain/).waitFor();
    assert.match(await preview.innerText(), /PB \+3[\s\S]*38 HP[\s\S]*5d8/);
  }, { progressionDraft: classDraft(9, "4.5", "XPHB:life-domain") });
});

test("Restored drafts normalize legacy starting levels in the generated sheet", async () => {
  for (const [level, expected] of [["4.5", 5], ["", 1], ["Infinity", 1], [null, 1], [-2, 1], [22, 20], [9, 9]]) {
    const { draft } = classDraft(3, level).controller;
    Object.assign(draft, { classKey: "wizard", classOptionId: "ability-wizard" });
    await withPage(async (page) => {
      const { sheet } = await state(page);
      assert.equal(sheet.level, expected);
      assert.equal(sheet.meta.level, expected);
      assert.equal(sheet.proficiencyBonus, 2 + Math.floor((expected - 1) / 4));
      assert.equal(sheet.hitDice, expected + "d6");
      assert.equal(sheet.maxHp, 8 + (expected - 1) * 6);
      const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
      assert.equal(stored.controller.draft.level, expected);
    }, { draft: { version: 1, controller: { step: 3, draft } } });
  }
});

test("A saved subclass becomes inactive below entry and returns after reload and raising the level", async () => {
  const fixture = classDraft(9, 5, "XPHB:life-domain");
  fixture.controller.draft.secret = "A quiet lantern keeps the secret.";
  const base = "cleric-xphb-base-1-divine-order-named";
  const later = "cleric-xphb-base-5-sear-undead-named";
  const choices = { [base]: ["protector|XPHB"], [later]: ["lantern-ward|XPHB"] };
  for (const [id, keys] of Object.entries(choices)) {
    fixture.choices.class.featureGroups.push({
      id, level: id === base ? 1 : 5, count: 1, required: true,
      options: [{ key: keys[0], name: id === base ? "Protector" : "Lantern Ward", source: "XPHB" }],
    });
  }
  fixture.choices.class.featureSelections = choices;
  await withPage(async (page) => {
    const preview = page.locator(".npc-forge-review-banner");
    await preview.getByText(/Cleric level 5.*Life Domain/).waitFor();
    const classReview = page.locator(".npc-forge-review-section").filter({ has: page.getByText("Class Progression", { exact: true }) });
    await classReview.getByRole("button", { name: "Edit", exact: true }).click();
    const input = page.getByRole("spinbutton", { name: "Starting character level" });
    await input.fill("2");
    await page.getByRole("button", { name: "Open Subclass Browser. Subclass selection unlocks at level 3." }).waitFor();
    const saved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), progressionStorage);
    const below = (await saved()).choices.class;
    assert.equal(below.selectedKey, "XPHB:life-domain");
    assert.deepEqual(below.featureSelections, { [base]: choices[base] });
    assert.deepEqual(below.retainedFeatureSelections, choices);
    await page.getByText("Life Domain is saved and becomes available at level 3.").waitFor();
    await page.getByText("Some saved class choices are unavailable with this level or selection.").waitFor();
    // Hydrate the Review step to inspect a draft whose other required steps are intentionally incomplete.
    await page.evaluate((key) => {
      const savedDraft = JSON.parse(localStorage.getItem(key));
      savedDraft.controller.step = 9;
      localStorage.setItem(key, JSON.stringify(savedDraft));
    }, progressionStorage);
    await page.reload();
    await preview.getByText(/Cleric level 2/).waitFor();
    assert.equal(await preview.getByText(/Life Domain/).count(), 0);
    await classReview.getByText("Protector", { exact: true }).waitFor();
    assert.equal(await classReview.getByText("Lantern Ward", { exact: true }).count(), 0);
    await classReview.getByRole("button", { name: "Edit", exact: true }).click();
    await input.waitFor();
    assert.equal(await input.inputValue(), "2");
    await input.fill("3");
    await page.getByRole("table").locator(".is-current").getByRole("button", { name: "View Disciple of Life details" }).waitFor();
    await input.fill("5");
    await page.waitForFunction(({ key, id }) => JSON.parse(localStorage.getItem(key)).choices.class.featureSelections[id]?.[0] === "lantern-ward|XPHB", { key: progressionStorage, id: later });
    const restored = await saved();
    assert.equal(restored.choices.class.selectedKey, "XPHB:life-domain");
    assert.deepEqual(restored.choices.class.featureSelections, choices);
    for (const field of ["name", "secret", "baseAbilities"]) assert.deepEqual(restored.controller.draft[field], fixture.controller.draft[field]);

    await page.locator("button[data-class-key='wizard']").click();
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).choices.class.classKey === "wizard", progressionStorage);
    await page.locator("button[data-class-key='cleric']").click();
    await page.waitForFunction((key) => {
      const { class: state } = JSON.parse(localStorage.getItem(key)).choices;
      return state.classKey === "cleric" && state.featureCatalogReady;
    }, progressionStorage);
    const afterSwitch = (await saved()).choices.class;
    assert.equal(afterSwitch.selectedKey, "");
    assert.deepEqual(afterSwitch.retainedFeatureSelections, {});
  }, { progressionDraft: fixture });
});

test("Review excludes saved Expertise without proficiency even before visiting Training", async () => {
  const fixture = classDraft(9, 5, "XPHB:life-domain");
  fixture.controller.draft.selectedClassSkills = ["medicine"];
  const id = "fixture-expertise";
  fixture.choices.class.featureGroups = [{
    id, kind: "expertise", label: "Expertise", required: true, count: 2, level: 1, placement: "training",
    options: [{ key: "arcana|XPHB", name: "Arcana" }, { key: "medicine|XPHB", name: "Medicine" }],
  }];
  fixture.choices.class.featureSelections = { [id]: ["arcana|XPHB", "medicine|XPHB"] };
  await withPage(async (page) => {
    const training = page.locator(".npc-forge-review-section").filter({ has: page.getByText("Training & Professions", { exact: true }) });
    await training.getByText("Medicine", { exact: true }).first().waitFor();
    assert.equal(await training.getByText("Arcana", { exact: true }).count(), 0);
    const persisted = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), progressionStorage);
    assert.deepEqual(persisted.choices.class.retainedFeatureSelections[id], ["arcana|XPHB", "medicine|XPHB"]);
  }, { progressionDraft: fixture });
});


test("Mounted Expertise survives one grant, pauses after the last is removed, and returns with proficiency", async () => {
  const fixture = classDraft(9, 6);
  const skills = ["arcana", "stealth", "history", "medicine"];
  const keys = skills.map((key) => key + "|XPHB");
  const id = "rogue-expertise";
  Object.assign(fixture.controller.draft, {
    classKey: "rogue", classOptionId: rogueId, backgroundOptionId: backgroundId,
    selectedClassSkills: skills, secret: "The river keeps a secret.",
  });
  fixture.choices.class = {
    ...fixture.choices.class, classId: rogueId, classKey: "rogue", className: "Rogue", options: [],
    featureGroups: [{ id, kind: "expertise", label: "Expertise", required: true, count: 4, level: 1, placement: "training",
      options: skills.map((name, index) => ({ key: keys[index], name })) }],
    featureSelections: { [id]: keys },
  };
  await withPage(async (page) => {
    const training = page.locator(".npc-forge-review-section").filter({ has: page.getByText("Training & Professions", { exact: true }) });
    const edit = training.getByRole("button", { name: "Edit", exact: true });
    await training.getByText("arcana", { exact: true }).waitFor();
    const waitForPicks = (expected) => page.waitForFunction(({ key, id, expected }) => {
      const picks = JSON.parse(localStorage.getItem(key)).choices.class.featureSelections[id];
      return JSON.stringify(picks) === JSON.stringify(expected);
    }, { key: progressionStorage, id, expected });
    const sheet = (backgroundSkills) => page.evaluate(({ key, backgroundSkills }) =>
      window.forgeExpertiseFixture(JSON.parse(localStorage.getItem(key)), backgroundSkills), { key: progressionStorage, backgroundSkills });
    const checkArcana = async (backgroundSkills, proficient, expertise, complete, expectedModifier) => {
      const result = await sheet(backgroundSkills);
      const flags = result.sheet.proficiencies.skills.arcana;
      assert.deepEqual(flags, { proficient, expertise });
      const abilityModifier = Math.floor((result.sheet.abilities.int.score - 10) / 2);
      assert.equal(abilityModifier + (flags.proficient ? result.sheet.proficiencyBonus * (flags.expertise ? 2 : 1) : 0), expectedModifier);
      assert.equal(result.complete, complete);
      assert.equal(result.sheet.meta.expertiseSkills.includes("arcana"), expertise);
    };
    const nav = page.getByRole("navigation", { name: "Character creation steps" });
    const skillRow = (name) => page.locator(".npc-forge-training-skill-list article").filter({ has: page.getByRole("button", { name: new RegExp("^" + name + " ") }) });
    const openSavedStep = async (step) => {
      await page.addInitScript(({ key, step }) => {
        const marker = "expertise-fixture-open-step-" + step;
        if (sessionStorage.getItem(marker)) return;
        const saved = JSON.parse(localStorage.getItem(key));
        saved.controller.step = step;
        localStorage.setItem(key, JSON.stringify(saved));
        sessionStorage.setItem(marker, "1");
      }, { key: progressionStorage, step });
      await page.reload();
    };

    await waitForPicks(keys);
    await checkArcana(["arcana"], true, true, true, 6);
    await nav.getByRole("button", { name: /Background/ }).click();
    await page.getByRole("button", { name: /^River Guide/ }).click();
    await page.waitForFunction(({ key, id }) => JSON.parse(localStorage.getItem(key)).controller.draft.backgroundOptionId === id,
      { key: progressionStorage, id: otherBackgroundId });
    await waitForPicks(keys);
    await checkArcana([], true, true, true, 6);

    await openSavedStep(4);
    await skillRow("Arcana").getByRole("button", { name: "Deselect" }).click();
    await waitForPicks(keys.slice(1));
    await checkArcana([], false, false, false, 0);
    await openSavedStep(9);
    await training.getByText("stealth", { exact: true }).waitFor();
    assert.equal(await training.getByText("arcana", { exact: true }).count(), 0);
    await edit.click();
    await skillRow("Arcana").getByRole("button", { name: "Select", exact: true }).click();
    await waitForPicks(keys);
    await checkArcana([], true, true, true, 6);

    await nav.getByRole("button", { name: /Class/, exact: false }).click();
    const level = page.getByRole("spinbutton", { name: "Starting character level" });
    await level.fill("5");
    await waitForPicks(keys.slice(0, 2));
    await checkArcana([], true, true, true, 6);
    assert.deepEqual((await sheet([])).sheet.proficiencies.skills.history, { proficient: true, expertise: false });
    await level.fill("6");
    await waitForPicks(keys);
    await checkArcana([], true, true, true, 6);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), progressionStorage);
    assert.equal(saved.controller.draft.secret, fixture.controller.draft.secret);
  }, { progressionDraft: fixture });
});

test("Shared NPC sheet assembly preserves trained Expertise and leaves untrained class picks inactive", async () => {
  await withPage(async (page) => {
    const draft = {
      name: "Tarin Vale", classKey: "wizard", level: 2, selectedClassSkills: ["arcana"],
      expertiseSkills: ["stealth"], baseAbilities: { int: 16 },
    };
    const group = {
      id: "wizard-expertise", kind: "expertise", label: "Scholar Expertise", level: 2, count: 2,
      required: true, placement: "training", options: [
        { key: "arcana|XPHB", name: "Arcana", source: "XPHB" },
        { key: "history|XPHB", name: "History", source: "XPHB" },
      ],
    };
    const saved = { controller: { draft }, choices: { class: {
      level: 2, featureCatalogReady: true, featureGroups: [group],
      featureSelections: { [group.id]: ["arcana|XPHB", "history|XPHB"] },
    } } };
    const { sheet } = await page.evaluate((value) => window.forgeExpertiseFixture(value, ["stealth"]), saved);
    assert.deepEqual(sheet.proficiencies.skills.arcana, { proficient: true, expertise: true });
    assert.deepEqual(sheet.proficiencies.skills.stealth, { proficient: true, expertise: true });
    assert.deepEqual(sheet.proficiencies.skills.history, { proficient: false, expertise: false });
    assert.deepEqual(sheet.classFeatureChoices[group.id].selections.map(({ key }) => key), ["arcana|XPHB"]);
  }, { mode: "npc" });
});
