import assert from "node:assert/strict";
import {readFileSync, writeFileSync} from "node:fs";

if (process.argv.includes("--prepare")) {
  const source = readFileSync("components/CraftingWorkspace.js", "utf8").replace(
    'import { supabase } from "../utils/supabaseClient";',
    `const supabase = {
      auth: {getUser: async () => ({data:{user:{id:"synthetic"}}})},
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
  ["axe","Axe","Weapon",{dmgType:"S"}], ["mace","Mace","Weapon",{dmgType:"B"}],
  ["plate","Plate","Armor",{type:"HA"}], ["leather","Leather","Armor",{type:"LA"}],
].map(([id,name,item_type,card_payload]) => ({id,item_name:"+3 "+name,item_type,card_payload}));
export default function WorkshopProbe() {
  const [recipe, choose] = useState(recipes.find(r => r.key === "moon_touched"));
  const [items, replace] = useState(inventory);
  const props = {inventoryItems:items, materials:[
    {id:"rare", name:"Arcane Catalyst", category:"Catalyst", rarity:"Rare", quantity:2, is_available:true},
    {id:"weak", name:"Common Catalyst", category:"Catalyst", rarity:"Common", quantity:1, is_available:true}
  ], characters:[{id:"pc",name:"Test Hero"}],
    recipeRules:[], materialEffects:[]};
  return <>
    {recipes.map(r => <button key={r.id} onClick={()=>choose(r)}>{r.key}</button>)}
    <button onClick={()=>replace(inventory.filter(i=>i.id!=="axe"))}>Remove axe</button>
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
    await check(["axe","mace"]);
    for (const select of bases) await select.selectOption("mace");
    await check(["axe","mace"], "mace");
    await click("sharpness");
    await check(["axe"]);
    await page.locator("#preview select").filter({hasText:"Test Hero"}).selectOption("pc");
    await page.locator('#preview input[placeholder="d20 + modifiers"]').fill("17");
    const submit = page.getByRole("button",{name:"Submit Craft Attempt",exact:true});
    assert.ok(await submit.isDisabled());
    for (const select of bases) await select.selectOption("axe");
    await check(["axe"], "axe");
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
    assert.equal(attempt.target_inventory_item_id, "axe");
    assert.equal(attempt.selected_materials[0].inventory_item_id, "rare");
    assert.deepEqual(attempt.plan_payload.enchanting, attempt.result_item_payload.enchanting);
    assert.equal(attempt.plan_payload.enchanting.slot, "C");
    assert.equal(attempt.plan_payload.enchanting.variant.key, "sharpness");
    assert.equal(attempt.plan_payload.enchanting.catalyst.inventory_item_id, "rare");
    await click("Remove axe");
    await check([]);
    assert.ok(await submit.isDisabled());
    await click("Restore axe");
    await check(["axe"]);
    assert.ok(await submit.isDisabled());
    await click("mobility");
    await check(["leather"]);
    await click("armor_resistance");
    await bases[1].selectOption("leather");
    await page.locator("#bench").getByLabel("Enchantment option").selectOption("fire");
    await page.locator("#bench .craft-material-select").selectOption("rare");
    await page.getByRole("button",{name:"Create Draft Craft Plan",exact:true}).click();
    await page.waitForFunction(() => window.receipts?.length === 2);
    const draft = await page.evaluate(() => window.receipts[1]);
    assert.equal(draft.status, "draft");
    assert.equal(draft.target_inventory_item_id, "leather");
    assert.equal(draft.plan_payload.enchanting.slot, "B");
    assert.equal(draft.plan_payload.enchanting.variant.option, "fire");
    assert.match(draft.plan_payload.enchanting.effectText, /FIRE/);
    assert.deepEqual(draft.plan_payload.enchanting, draft.result_item_payload.enchanting);
    console.log("PASS intercepted Enchanting draft and attempt snapshots without database access");
    assert.deepEqual(errors, []);
    console.log("PASS both mounted selectors, recipe switching, inventory removal and return, attempt readiness");
  } finally {
    await browser.close();
  }
}
