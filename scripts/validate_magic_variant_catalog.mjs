import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadVariantPacks, packUrls, selectionIssue, baseAllowsVariant} from "../utils/magicVariantCatalog.mjs";
import {resolveEnchantingRecipeRarity, enchantingRequirementCheck} from "../utils/enchanting.js";

const read = url => JSON.parse(readFileSync("public" + url, "utf8"));
const response = data => ({ok:true, json:async()=>data});
const {variants, unavailable} = await loadVariantPacks(url=>response(read(url)));
assert.deepEqual(unavailable, []);
const byKey = Object.fromEntries(variants.map(v=>[v.key,v]));
assert.equal(variants.length,78);
assert.ok(baseAllowsVariant({type:"MA"},byKey.hunters_armor_grim_hollow_pg24));
assert.equal(byKey.hunters_armor_grim_hollow_pg24.name, "Hunter's Armor");
assert.equal(Object.keys(byKey).length,78);
const partial = await loadVariantPacks(url=>{
  if (url===packUrls[1]) throw new Error("offline");
  return response(read(url));
});
assert.equal(partial.variants.length,39);
assert.deepEqual(partial.unavailable,[packUrls[1]]);
const duplicate = await loadVariantPacks(url=>response({items:[{name:url,key:"same"}]}));
assert.deepEqual(duplicate.variants,[{name:packUrls[0],key:"same"}]);
const nested = Object.freeze({entries:["test"]});
assert.equal((await loadVariantPacks(()=>response({Synthetic:nested}))).variants[0].name,"Synthetic");
const axe={name:"Axe",dmgType:"S"};
const mace={name:"Mace",dmgType:"B"};
assert.ok(baseAllowsVariant(mace,byKey.dancing));
assert.ok(baseAllowsVariant(axe,byKey.vorpal));
assert.ok(!baseAllowsVariant(mace,byKey.vorpal));
assert.ok(!baseAllowsVariant(axe,byKey.sylvan_talon));
assert.ok(baseAllowsVariant({name:"Dagger"},byKey.sylvan_talon));
assert.ok(baseAllowsVariant({type:"LA|XPHB"},byKey.mobility));
assert.ok(!baseAllowsVariant({type:"HA"},byKey.mobility));
assert.ok(!baseAllowsVariant({},byKey.mobility));
assert.ok(selectionIssue(byKey.vorpal,"vorpal","",2));
assert.equal(selectionIssue(byKey.vorpal,"vorpal","",3),"");
assert.ok(selectionIssue(null,"removed","",3));
let choices=0;
for (const v of variants.filter(v=>v.options?.length)) {
  assert.ok(selectionIssue(v,v.key,"",3));
  assert.ok(selectionIssue(v,v.key,"unknown",3));
  for (const value of v.options) {
    assert.equal(selectionIssue(v,v.key,String(value),3),"");
    const rarity = resolveEnchantingRecipeRarity(v, String(value));
    assert.equal(rarity.toLowerCase(), (v.rarityByValue?.[value] || v.rarity).toLowerCase());
    choices++;
  }
}
console.log("PASS", variants.length, "variants,",choices,"option/rarity pairs, pack isolation and eligibility");

// Compare the catalog and model at an unlocked tier for each restricted family.
const parity = (base, variant, expected) => {
  assert.equal(baseAllowsVariant(base, variant), expected, variant.key);
  const item = {name: base.name, type: base.type, payload: {...base, enhancement_tier: 3}};
  const result = enchantingRequirementCheck(item, {variant});
  assert.equal(result.ok, expected, variant.key + " " + result.reason);
};
parity({type:"M", name:"Relic"}, byKey.sylvan_talon, false);
parity({type:"M", name:"Relic", weapon_family:"Spear"}, byKey.sylvan_talon, true);
parity({type:"M", name:"Dagger", weaponFamily:"axe"}, byKey.sylvan_talon, false);
parity({type:"M", name:"Mace"}, byKey.moon_touched, true);
parity({type:"M", name:"Axe", dmgType:"S"}, byKey.sharpness, true);
parity({type:"M", name:"Mace", dmgType:"B", damageText:"bonus slashing"}, byKey.sharpness, false);
parity({type:"M", item_description:"Resists slashing damage"}, byKey.sharpness, false);
parity({type:"M", damageText:"1d8 slashing"}, byKey.sharpness, true);
for (const variant of [byKey.mobility, byKey.dragondodger]) {
  parity({type:"LA|XPHB"}, variant, true);
  parity({type:"Armor", armor_weight:"Light"}, variant, true);
  parity({type:"HA", armorWeight:"light"}, variant, false);
  parity({type:"Armor"}, variant, false);
}
assert.equal(baseAllowsVariant({card_payload:{damage_type:"S"}}, byKey.sharpness), true);
assert.equal(baseAllowsVariant({raw:{card_payload:{type:"MA"}}}, byKey.mobility), false);
console.log("PASS shared base requirements, tiered model and catalog");
