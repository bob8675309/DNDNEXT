import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadVariantPacks, packUrls, selectionIssue, baseAllowsVariant} from "../utils/magicVariantCatalog.mjs";
import {resolveEnchantingRecipeRarity} from "../utils/enchanting.js";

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
