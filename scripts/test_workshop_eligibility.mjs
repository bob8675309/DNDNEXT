import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildEnchantingPreview, isEnchantingCatalyst, variantBaseRequirements } from "../utils/enchanting.js";

// Exercise the actual workshop functions without mounting React or connecting to Supabase.
const source = readFileSync("components/CraftingWorkspace.js", "utf8");
const names = ["workshopEnchantment", "rows", "rarity", "titleCase", "variantRecipe", "normalizeBenchInventoryItem",
  "isCraftBaseCandidate", "physicalItemKind", "normalizedEnchantingAppliesTo",
  "physicalEnhancementTier", "enchantingSlotProfileForRecipe", "retainCatalogRequirements"];
const bodies = names.map(name => {
  const start = source.indexOf("function " + name + "(");
  const end = source.indexOf("\n}", start);
  assert.ok(start >= 0 && end > start, name);
  return source.slice(start, end + 2);
});
const physical = source.match(/^const PHYSICAL_VARIANTS = .*$/m)[0];
const workshop = new Function("buildEnchantingPreview", "isEnchantingCatalyst", "variantBaseRequirements", [physical, ...bodies,
  "return {" + names.join(",") + "};"].join("\n"))(buildEnchantingPreview, isEnchantingCatalyst, variantBaseRequirements);
const recipes = new Map();
for (const suffix of ["", ".hb-armor-shield"]) {
  const data = JSON.parse(readFileSync("public/items/magicvariants" + suffix + ".json", "utf8"));
  for (const variant of workshop.rows(data)) {
    const recipe = workshop.variantRecipe(variant);
    if (recipe) recipes.set(recipe.key, recipe);
  }
}
const item = (name, type, payload = {}, tier = 3) => workshop.normalizeBenchInventoryItem({
  id: 1, item_name: "+" + tier + " " + name, item_type: type, card_payload: payload,
});
const allows = (base, key) => {
  const recipe = recipes.get(key);
  assert.ok(recipe, key);
  return workshop.isCraftBaseCandidate(base, recipe);
};
const mace = item("Mace", "Weapon", {dmgType:"B", item_description:"Resists slashing damage"});
const axe = item("Axe", "Weapon", {dmgType:"S"});
assert.equal(allows(mace, "moon_touched"), true);
assert.equal(allows(mace, "sharpness"), false);
assert.equal(allows(axe, "sharpness"), true);
assert.equal(allows(item("Axe", "Weapon", {dmgType:"S"}, 2), "sharpness"), false);
assert.equal(allows(item("Relic", "Weapon"), "sylvan_talon"), false);
assert.equal(allows(item("Dagger", "Weapon"), "sylvan_talon"), true);
assert.equal(allows(item("Plate", "Armor", {type:"HA"}), "mobility"), false);
assert.equal(allows(item("Leather", "Armor", {type:"LA|XPHB"}), "mobility"), true);
assert.equal(allows(axe, "mobility"), false);
const db = workshop.retainCatalogRequirements(recipes.get("sharpness"), {
  id:"db:1", discipline:"Enchanting", rarity:"Very Rare", requires:{weaponFamily:["axe"]},
});
assert.equal(workshop.isCraftBaseCandidate(axe, db), true);
const conflicting = workshop.retainCatalogRequirements(recipes.get("sharpness"), {
  id:"db:2", discipline:"Enchanting", category:"Armor", rarity:"Very Rare",
});
assert.equal(workshop.isCraftBaseCandidate(axe, conflicting), false);
assert.equal(workshop.isCraftBaseCandidate(item("Mail", "Armor", {dmgType:"S"}), conflicting), false);
assert.equal(workshop.isCraftBaseCandidate(item("Axe", "Weapon", {dmgType:"B"}), db), false);
assert.equal(workshop.isCraftBaseCandidate(item("Sword", "Weapon", {dmgType:"S"}), db), false);
assert.equal(source.split("normalizedInventory.filter((item) => isCraftBaseCandidate(item, ").length - 1, 2);
assert.equal(source.split("baseCandidates.find((item) => String(item.id) === String(baseItemId)) || null").length - 1, 2);
console.log("PASS workshop catalog, normalized items, tier and duplicate recipe restrictions");

const catalyst = {id:"dust", name:"Sigil Dust", rarity:"Rare", quantity:1};
const bind = (materials, key = "sharpness", base = axe, option = null) =>
  workshop.workshopEnchantment(recipes.get(key), base, option, materials);
for (const bad of [[], ...[{quantity:0}, {id:axe.id}, {is_admin_virtual:true}, {rarity:"Common"},
  {id:"catalog-virtual"}, {raw:{quantity:0}}].map(change => [{...catalyst,...change}])]) {
  assert.ok(bind(bad).issue);
}
assert.equal(bind([catalyst]).snapshot.slot, "C");
assert.equal(bind([catalyst], "moon_touched").snapshot.slot, "A");
assert.ok(bind([catalyst], "vorpal").issue);
const armor = item("Plate", "Armor", {type:"HA"});
assert.ok(bind([catalyst], "armor_resistance", armor).issue);
assert.ok(bind([catalyst], "armor_resistance", armor, "invalid").issue);
assert.equal(bind([catalyst], "armor_resistance", armor, "fire").snapshot.slot, "B");
console.log("PASS A/B/C snapshots, catalyst identity, availability, rarity and option checks");
