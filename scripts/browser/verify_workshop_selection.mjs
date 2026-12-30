import assert from "node:assert/strict";
import {readFileSync, writeFileSync} from "node:fs";

const ids = Object.fromEntries(["axe","leather","dust","hero","user"].map((name,i) =>
  [name, "00000000-0000-4000-8000-00000000000" + (i+1)]));
if (process.argv.includes("--prepare")) {
  const source = readFileSync("components/CraftingWorkspace.js", "utf8").replace(
    'import { supabase } from "../utils/supabaseClient";',
    `const supabase = {
      auth: {getUser: async () => ({data:{user:{id:${JSON.stringify(ids.user)}}}})},
      from(table) {
        if (table !== "craft_plans") throw Error("Unexpected table");
        return {insert: async payload => {
          window.receipts = [...(window.receipts || []), JSON.parse(JSON.stringify(payload))];
          return {error:null};
        }};
      }
    };`
  );
  assert.ok(source.includes("window.receipts") && !source.includes("supabaseClient"));
  const variants = ["", ".hb-armor-shield"].flatMap(suffix =>
    JSON.parse(readFileSync("public/items/magicvariants" + suffix + ".json", "utf8")).variants
  ).filter(v => ["moon_touched", "sharpness", "mobility", "armor_resistance"].includes(v.key));
  assert.equal(variants.length, 4);
  writeFileSync("components/__WorkshopProbe.js", source +
    "\nexport { RecipePreview, CraftBenchTab, variantRecipe };\n", {flag:"wx"});
  writeFileSync("pages/__workshop_probe.jsx", `
import { useState } from "react";
import { RecipePreview, CraftBenchTab, variantRecipe } from "../components/__WorkshopProbe";
const recipes = ${JSON.stringify(variants)}.map(variantRecipe);
const inventory = [
  [${JSON.stringify(ids.axe)},"Axe","Weapon",{dmgType:"S"}], ["mace","Mace","Weapon",{dmgType:"B"}],
  ["plate","Plate","Armor",{type:"HA"}], [${JSON.stringify(ids.leather)},"Leather","Armor",{type:"LA"}],
].map(([id,name,item_type,card_payload]) => ({id,item_name:"+3 "+name,item_type,
  card_payload:{...card_payload,enhancement_tier:3,enchanting:{slots:{
    A:{name:"Keep A",effect_text:"Old A"},B:{name:"Keep B",effect_text:"Old B"},C:{name:"Keep C",effect_text:"Old C"}
  }}}}));
export default function WorkshopProbe() {
  const [recipe, choose] = useState(recipes.find(r => r.key === "moon_touched"));
  const [items, replace] = useState(inventory);
  const props = {inventoryItems:items, materials:[
    {id:${JSON.stringify(ids.dust)}, name:"Arcane Catalyst", category:"Catalyst", rarity:"Rare", quantity:2, is_available:true},
    {id:"weak", name:"Common Catalyst", category:"Catalyst", rarity:"Common", quantity:1, is_available:true}
  ], characters:[{id:${JSON.stringify(ids.hero)},name:"Test Hero"}],
    recipeRules:[], materialEffects:[]};
  return <>
    {recipes.map(r => <button key={r.id} onClick={()=>choose(r)}>{r.key}</button>)}
    <button onClick={()=>replace(inventory.filter(i=>i.id!==${JSON.stringify(ids.axe)}))}>Remove axe</button>
    <button onClick={()=>replace(inventory)}>Restore axe</button>
    <section id="preview"><RecipePreview {...props} recipe={recipe} craftMode /></section>
    <section id="bench"><CraftBenchTab {...props} recipes={recipes} selectedRecipe={recipe} setSelectedRecipe={choose}/></section>
  </>;
}`, {flag:"wx"});
} else {
  const {chromium} = await import(process.env.PLAYWRIGHT_MODULE);
  const browser = await chromium.launch({executablePath:process.env.CHROME});
  const origin = "http://127.0.0.1:3187";
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", e => { errors.push(e.message); console.error(e.message); });
    await page.route("**/*", route => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());
    await page.goto(origin + "/__workshop_probe", {timeout:90000});
    const click = name => page.getByRole("button", {name, exact:true}).click();
    const bases = [
      page.locator("#preview select").filter({hasText:"Choose an owned, compatible item"}),
      page.locator("#bench select").filter({hasText:"No base item selected"}),
    ];
    const check = async (ids, value = "") => {
      for (const select of bases) {
        await select.waitFor();
        assert.deepEqual(await select.locator("option").evaluateAll(opts => opts.map(o=>o.value)), ["",...ids]);
        assert.equal(await select.inputValue(), value);
      }
    };
    await check([ids.axe,"mace"]);
    for (const select of bases) await select.selectOption("mace");
    await check([ids.axe,"mace"], "mace");
    await click("sharpness");
    await check([ids.axe]);
    await page.locator("#preview select").filter({hasText:"Test Hero"}).selectOption(ids.hero);
    await page.locator('#preview input[placeholder="d20 + modifiers"]').fill("17");
    const submit = page.getByRole("button",{name:"Submit Craft Attempt",exact:true});
    assert.ok(await submit.isDisabled());
    for (const select of bases) await select.selectOption(ids.axe);
    await check([ids.axe], ids.axe);
    assert.ok(await submit.isDisabled());
    await page.locator("#preview .craft-family-slot-button").first().click();
    const choices = page.locator("#preview .craft-family-ingredient-option");
    assert.equal(await choices.count(), 1);
    await choices.first().click();
    assert.ok(await submit.isEnabled());
    await submit.click();
    await page.waitForFunction(() => window.receipts?.length === 1);
    const attempt = await page.evaluate(() => window.receipts[0]);
    assert.equal(attempt.status, "submitted");
    assert.equal(attempt.target_inventory_item_id, ids.axe);
    assert.equal(attempt.selected_materials[0].inventory_item_id, ids.dust);
    assert.deepEqual(attempt.plan_payload.enchanting, attempt.result_item_payload.enchanting);
    assert.equal(attempt.plan_payload.enchanting.slot, "C");
    assert.equal(attempt.plan_payload.enchanting.variant.key, "sharpness");
    assert.equal(attempt.plan_payload.enchanting.catalyst.inventory_item_id, ids.dust);
    await click("Remove axe");
    await check([]);
    assert.ok(await submit.isDisabled());
    await click("Restore axe");
    await check([ids.axe]);
    assert.ok(await submit.isDisabled());
    await click("mobility");
    await check([ids.leather]);
    await click("armor_resistance");
    await bases[1].selectOption(ids.leather);
    await page.locator("#bench").getByLabel("Enchantment option").selectOption("fire");
    await page.locator("#bench .craft-material-select").selectOption(ids.dust);
    await page.getByRole("button",{name:"Create Draft Craft Plan",exact:true}).click();
    await page.waitForFunction(() => window.receipts?.length === 2);
    const draft = await page.evaluate(() => window.receipts[1]);
    assert.equal(draft.status, "draft");
    assert.equal(draft.target_inventory_item_id, ids.leather);
    assert.equal(draft.plan_payload.enchanting.slot, "B");
    assert.equal(draft.plan_payload.enchanting.variant.option, "fire");
    assert.match(draft.plan_payload.enchanting.effectText, /FIRE/);
    assert.deepEqual(draft.plan_payload.enchanting, draft.result_item_payload.enchanting);
    console.log("PASS intercepted Enchanting draft and attempt snapshots without database access");
    const submitVariant = async (key, baseId, option) => {
      await click(key);
      await bases[0].selectOption(baseId);
      const preview = page.locator("#preview");
      if (option) await preview.getByLabel("Enchantment option").selectOption(option);
      await preview.locator("select").filter({hasText:"Test Hero"}).selectOption(attempt.target_character_id);
      await preview.locator('input[placeholder="d20 + modifiers"]').fill("17");
      await preview.locator(".craft-family-slot-button").first().click();
      await preview.locator(".craft-family-ingredient-option.rarity-rare").filter({hasText:"Arcane Catalyst"}).click();
      const count = await page.evaluate(() => window.receipts.length);
      await submit.click();
      await page.waitForFunction(n => window.receipts.length === n + 1, count);
      return page.evaluate(() => window.receipts.at(-1));
    };
    const moon = await submitVariant("moon_touched", attempt.target_inventory_item_id);
    const armor = await submitVariant("armor_resistance", draft.target_inventory_item_id, "fire");
    const cases = [moon, armor, attempt];
    assert.deepEqual(cases.map(p => p.result_item_payload.enchanting.slot), ["A","B","C"]);
    for (const p of cases) {
      assert.equal(p.status, "submitted");
      assert.deepEqual(p.result_item_payload.enchanting, p.plan_payload.enchanting);
      assert.equal(p.selected_materials.length, 1);
      assert.equal(p.selected_materials[0].inventory_item_id, p.plan_payload.enchanting.catalyst.inventory_item_id);
    }
    assert.deepEqual(errors, []);
    if (process.env.WORKSHOP_RECEIPTS) {
      writeFileSync(process.env.WORKSHOP_RECEIPTS, Buffer.from(JSON.stringify(cases)).toString("base64"), {flag:"wx"});
    }
    console.log("PASS both mounted selectors, recipe switching, inventory removal and return, attempt readiness");
  } finally {
    await browser.close();
  }
}
