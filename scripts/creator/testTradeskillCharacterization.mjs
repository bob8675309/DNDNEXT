// Research-only snapshot characterization. Does not import the workshop, call
// Supabase, simulate ownership, award items, or authorize crafting. Do not
// refresh these pins to make historical evidence pass; add a new witness.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

const root = fileURLToPath(new URL("../../", import.meta.url));
const pins = {
  "components/CraftingWorkspace.js": "34c929b2503472c0de20443445531630756f4c84",
  "docs/alchemy-brew-guide-v10.json": "3a1907f5a4eff77f0d49872ad376b9c4bd33ec64",
  "public/items/alchemy-catalog.json": "101f9aa8f4a1cc21e3ae7911b9bc29402b2048f1",
  "utils/enchanting.js": "8d34be2de877cc94c4668edca2607afa7b71ec04",
  "utils/craftingProfessions.js": "0b69defb7683b84a5b8d15ecfeb5f215107a18a1",
};
function pinned(path) {
  const bytes = readFileSync(join(root, path));
  assert.equal(createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex"), pins[path], path);
  return bytes.toString("utf8");
}
const lines = pinned("components/CraftingWorkspace.js").split("\n");
const constants = [
  "ALCHEMY_BASE_DC_BY_RARITY", "ALCHEMY_FINAL_DC_FLOOR", "ALCHEMY_RARITY_DC_REDUCTION",
  "ALCHEMY_BREW_RARITIES", "ALCHEMY_DURATION_UNIT_STEPS", "SMITHING_TEMPER_DC_FLOORS",
  "ALCHEMY_REAGENT_FAMILIES", "ALCHEMY_REAGENT_FAMILY_BY_KEY", "ALCHEMY_NON_THEME_TAGS",
];
const names = [
  "titleCase", "rarity", "alchemyBrewRarityIndex", "alchemyBrewRarityAtIndex",
  "alchemyBrewQualityPreview", "alchemyCraftDcReductionForRarity",
  "alchemyCraftDcReductionForRecipe", "alchemyBaseDcByRarity", "materialAlchemyProfile",
  "normalizeAlchemyBonuses", "diceCountScaling", "scaledDiceCount", "scaledFlatBonus",
  "steppedDieSize", "normalizeDurationUnit", "steppedDurationUnit", "fixedDurationUnitProfile",
  "durationUnitSeconds", "scaledDurationSeconds", "normalizeAlchemySection",
  "alchemySectionForRecipe", "alchemySaveDcPreview", "smithingProfile",
  "applySmithingAttemptPreview", "effectiveAbsorptionPercent", "absorptionOutcomeLabel", "formatScaledWeaponDamage",
  "normalizeReagentFamily", "inferReagentFamily", "inferReagentFamilyFromText", "materialTags",
  "normalizeAlchemyTag", "displayAlchemyTag", "alchemyTagAliasKeys", "alchemyBrewTags",
  "materialMatchesAlchemyTags", "materialMeetsAlchemySlot",
];
const source = [
  ...constants.map(name => {
    const start = lines.findIndex(line => line.startsWith("const " + name + " = "));
    assert.ok(start >= 0, name);
    const end = lines.findIndex((line,index)=>index>=start && (index===start ? line.endsWith(";") : /^(\]\)?;)$/.test(line)));
    assert.ok(end>=start && end-start<100,name);
    return lines.slice(start,end+1).join("\n");
  }),
  ...names.map(name => {
    const start = lines.findIndex(line => line.startsWith("function " + name + "("));
    const end = lines.findIndex((line, index) => index > start && line === "}");
    assert.ok(start >= 0 && end > start, name);
    return lines.slice(start, end + 1).join("\n");
  }),
  "({" + [...constants, ...names].join(",") + "})",
].join("\n");
const f = runInNewContext(source, {}, { timeout: 1000, codeGeneration: { strings: false, wasm: false } });
const guide = JSON.parse(pinned("docs/alchemy-brew-guide-v10.json"));
const catalog = JSON.parse(pinned("public/items/alchemy-catalog.json"));
const enchant = await import("data:text/javascript;base64," + Buffer.from(pinned("utils/enchanting.js")).toString("base64"));
const professions = await import("data:text/javascript;base64," + Buffer.from(pinned("utils/craftingProfessions.js")).toString("base64"));
const rarities = [...f.ALCHEMY_BREW_RARITIES];

function core(rarity, name = "Synthetic", alchemy = {}) {
  return { name, rarity, alchemy, slot_type: "core" };
}
// Compose original pure helpers only. Excludes rule-specific tier/complexity,
// missing slots, default bonuses and hosted rows. This is NOT a full preview.
function qualityAndDc(formulaRarity, materials) {
  const quality = f.alchemyBrewQualityPreview({ rarity: formulaRarity }, materials);
  const base = f.alchemyBaseDcByRarity(quality.finishedRarity);
  const reduction = materials.reduce((sum, item) => {
    const bonuses = f.normalizeAlchemyBonuses(f.materialAlchemyProfile(item).bonuses || {});
    return sum + Math.max(0, bonuses.craftDcReduction +
      f.alchemyCraftDcReductionForRecipe(item.rarity, quality.finishedRarity, item.slot_type));
  }, 0);
  return { rarity: quality.finishedRarity, steps: quality.qualitySteps, dc: Math.max(f.ALCHEMY_FINAL_DC_FLOOR, base - reduction) };
}
let allMin=Infinity, allMax=0;
let synthetic = 0, atOrAboveFormulaGrade = 0, promoted = 0, min = Infinity, max = 0, equalOrEasierUpgrade = 0, adjacent = 0;
for (let base = 0; base < rarities.length; base++) {
  for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) for (let c = 0; c < 5; c++) {
    const trio = [a,b,c];
    const result = qualityAndDc(rarities[base], trio.map(i => core(rarities[i])));
    const steps = trio.reduce((s,i) => s + Math.max(0,i-base),0);
    const finish = Math.min(4,base+Math.floor(steps/3));
    assert.deepEqual(result, { rarity: rarities[finish], steps, dc: Math.max(10,16+6*finish-trio.reduce((s,i)=>s+2*Math.min(i,finish),0)) });
    synthetic++; allMin=Math.min(allMin,result.dc); allMax=Math.max(allMax,result.dc);
    if (trio.some(i=>i<base)) continue;
    atOrAboveFormulaGrade++;
    if (finish>base) promoted++;
    min = Math.min(min,result.dc); max = Math.max(max,result.dc);
    for(let i=0;i<3;i++) {
      if(trio[i]===4) continue;
      const upgraded = [...trio]; upgraded[i]++;
      const next = qualityAndDc(rarities[base], upgraded.map(j=>core(rarities[j])));
      adjacent++;
      if(next.dc<=result.dc) equalOrEasierUpgrade++;
    }
  }
  assert.equal(qualityAndDc(rarities[base], Array.from({length:3},()=>core(rarities[base]))).dc,16);
}
assert.equal(synthetic,625);
assert.equal(atOrAboveFormulaGrade,225);
assert.deepEqual(qualityAndDc("Common",[core("Rare"),core("Common"),core("Common")]),{rarity:"Common",steps:2,dc:16});
assert.deepEqual(qualityAndDc("Common",[core("Uncommon"),core("Uncommon"),core("Uncommon")]),{rarity:"Uncommon",steps:3,dc:16});
const asMaterial = (row, slot_type="core")=>({name:row.item_name,rarity:row.item_rarity,alchemy:row.payload.alchemy,slot_type});
const inputs = catalog.items.filter(row => row.payload?.alchemy && row.payload.alchemy.kind!=="crafted_product");
assert.equal(inputs.length,231);
assert.equal(guide.brews.length,114);
const lookup = name => {
  const rows = inputs.filter(row=>row.item_name===name);
  assert.equal(rows.length,1,name);
  return rows[0];
};
const healing = guide.brews.find(brew=>brew.name==="Healing Potion");
assert.deepEqual(healing.cores,["mushroom","mushroom","root"]);
const examples = [];
for(const selected of [
  ["Bramblecup Fungus","Candlecap","Fieldroot"],
  ["King's Redcap","Candlecap","Fieldroot"],
  ["Ghostcap Mushroom","Moonmilk Fungus","Ambervein Root"],
  ["King's Redcap","Cloudcap Spore","Heartroot Cluster"],
  ["Crowncap Polypore","King's Redcap","Dragonheart Root"],
]) {
  const rows = selected.map(lookup);
  assert.deepEqual(rows.map(row=>row.payload.alchemy.family),healing.cores);
  const materials = rows.map(row=>asMaterial(row));
  const effect = materials.reduce((n,m)=>n+f.normalizeAlchemyBonuses(m.alchemy.bonuses).effectPct,0);
  const dieSteps = materials.reduce((n,m)=>n+f.normalizeAlchemyBonuses(m.alchemy.bonuses).dieSteps,0);
  const doses = 1+materials.reduce((n,m)=>n+f.normalizeAlchemyBonuses(m.alchemy.bonuses).extraDoses,0);
  const p = qualityAndDc(healing.rarity,materials);
  examples.push({selected,...p,effect,doses,listedGp:rows.reduce((n,r)=>n+r.price_gp,0),
    dice:f.scaledDiceCount(healing.base_dice_count,effect)+"d"+f.steppedDieSize(healing.base_die_size,dieSteps)+"+"+f.scaledFlatBonus(healing.base_flat_bonus,healing.base_dice_count,effect)});
}
assert.equal(examples[0].dice,"3d4+3");
assert.equal(examples[1].dice,"4d4+4");
assert.equal(examples[1].rarity,"Common");
assert.equal(examples[1].dc,examples[0].dc);
assert.equal(examples[2].dc,16);
const catalyst = asMaterial(lookup("Pure Catalyst"),"modifier");
assert.deepEqual(qualityAndDc("Common",[core("Common"),core("Common"),core("Common"),catalyst]),{rarity:"Common",steps:0,dc:12});
const modifierFloor = core("Legendary","Synthetic rarity floor",{bonuses:{brewRarityFloor:"Rare"}});
modifierFloor.slot_type="modifier";
assert.deepEqual(qualityAndDc("Common",[core("Common"),core("Common"),core("Common"),modifierFloor]),{rarity:"Rare",steps:0,dc:28});
assert.equal(f.diceCountScaling(2,25).remainderPct,25);
assert.equal(f.scaledFlatBonus(2,2,50),3);
assert.equal(f.scaledDurationSeconds(60,0,1),3600);
assert.equal(f.scaledDurationSeconds(3600,0,1),86400);
assert.equal(f.alchemySaveDcPreview({save_ability:"Dexterity"},{saveDcBonus:3},6,20,16).dc,24);

// Actual core picker predicate on checked-in explicit family rows, plus a
// separate hypothetical at-or-above-formula grade restriction. No inventory,
// quantities, required modifier availability or stored slot overrides. Ordered
// reference choices permit repeats and are NOT craftability or unique products.
let slots = 0, empty = 0, gradeAbove = 0, combinations = 0, allCombinations=0, emptyAnyGrade=0;
const noAtFormulaGrade = [];
for (const brew of guide.brews) {
  let product = 1, allProduct=1;
  for(const family of brew.cores) {
    slots++;
    const candidates=inputs.filter(row=>f.materialMeetsAlchemySlot(asMaterial(row),{family,slot_type:"core",min_rarity:brew.rarity}));
    const matches=candidates.filter(row=>f.alchemyBrewRarityIndex(row.item_rarity)>=f.alchemyBrewRarityIndex(brew.rarity));
    if(!candidates.length)emptyAnyGrade++;
    allProduct*=candidates.length;
    if(!matches.length){empty++;noAtFormulaGrade.push(brew.name+":"+family);}
    if(matches.some(row=>f.alchemyBrewRarityIndex(row.item_rarity)>f.alchemyBrewRarityIndex(brew.rarity)))gradeAbove++;
    product*=matches.length;
  }
  combinations+=product; allCombinations+=allProduct;
}
assert.equal(slots,342);
assert.equal(emptyAnyGrade,0);
assert.equal(f.materialMeetsAlchemySlot(asMaterial(lookup("Fieldroot")),{family:"root",slot_type:"core",min_rarity:"Legendary"}),true);
assert.equal(f.materialMeetsAlchemySlot(asMaterial(lookup("Candlecap")),{family:"root",slot_type:"core",min_rarity:"Common"}),false);
const heroismSlot={family:"any",slot_type:"modifier",allowed_families:["holy_vital"],required_tags_any:["Radiant"]};
assert.equal(f.materialMeetsAlchemySlot({alchemy:{kind:"modifier",family:"holy_vital",brewTags:["Holy"]}},heroismSlot),true);
assert.equal(f.materialMeetsAlchemySlot({alchemy:{kind:"modifier",family:"essence",brewTags:["Radiant"]}},heroismSlot),false);
assert.equal(f.materialMeetsAlchemySlot({alchemy:{kind:"modifier",family:"holy_vital",brewTags:["Fire"]}},heroismSlot),false);

const forge = f.applySmithingAttemptPreview({discipline:"Smithing",kind:"forge"},{base_dc:10,final_dc:10},[{slot_type:"physical",smithing:{dcModifier:3}}]);
assert.equal(forge.final_dc,13);
const generic = f.applySmithingAttemptPreview({discipline:"Smithing",kind:"forge"},{base_dc:10,final_dc:13},[{slot_type:"physical"}]);
assert.equal(generic.final_dc,10);
for (let stage=1;stage<=3;stage++) {
  const attempt = f.applySmithingAttemptPreview({discipline:"Smithing",kind:"temper"},{base_dc:10},[{slot_type:"physical",smithing:{dcModifier:3},existing_work:true},{slot_type:"temper",temper_stage:stage,essence_dc_modifier:2}]);
  assert.equal(attempt.final_dc, f.SMITHING_TEMPER_DC_FLOORS[stage]+2);
}
assert.deepEqual([0,100,150,200].map(f.effectiveAbsorptionPercent),[0,100,125,150]);
assert.equal(f.absorptionOutcomeLabel(150),"Immunity; heal 25% of incoming damage");
assert.equal(f.formatScaledWeaponDamage({count:1,size:8},25),"1d8");

const recipe={name:"Synthetic Fire Binding",rarity:"Rare",appliesTo:["weapon"],summary:"Fire"};
const item={name:"Sword +2",type:"M",rarity:"Rare",payload:{enhancement_tier:2}};
const low={name:"Fire Mote Essence",rarity:"Common"};
const matched={name:"Fire Shard Essence",rarity:"Uncommon"};
const higher={name:"Fire Core Essence",rarity:"Rare"};
const mismatched={name:"Cold Core Essence",rarity:"Rare"};
assert.equal(enchant.isEnchantingCatalyst(low,recipe,"B"),false);
for (const m of [matched,higher,mismatched]) {
  assert.equal(enchant.isEnchantingCatalyst(m,recipe,"B"),true);
  assert.equal(enchant.enchantingCatalystEffect(m,recipe,"B").dc_modifier,0);
}
assert.equal(enchant.enchantingCatalystEffect(higher,recipe,"B").affinity_tags.includes("fire"),true);
assert.equal(enchant.enchantingCatalystEffect(mismatched,recipe,"B").affinity_tags.includes("fire"),false);
const matchedPreview=enchant.buildEnchantingPreview(recipe,item,null,matched);
const higherPreview=enchant.buildEnchantingPreview(recipe,item,null,higher);
assert.equal(matchedPreview.valid,true);
assert.equal(matchedPreview.effectText,higherPreview.effectText);
assert.equal(matchedPreview.outputRarity,higherPreview.outputRarity);
// A known helper-level seam: truthy invalid catalyst accepted by this helper;
// normal picker calls isEnchantingCatalyst separately. Not a server exploit test.
assert.equal(enchant.buildEnchantingPreview(recipe,item,null,low).valid,true);
assert.deepEqual(enchant.enchantingUnlockedSlots(0),[]);
assert.deepEqual(enchant.enchantingUnlockedSlots(3),["A","B","C"]);
assert.deepEqual([...professions.PROFESSION_KEYS],["alchemy","smithing","scribe","enchanting"]);
assert.equal(professions.TRADE_SKILL_KEYS.length,8);
console.log("Pinned tradeskill characterization",JSON.stringify({
  synthetic, atOrAboveFormulaGrade, promoted, dcRange:[min,max], adjacent, equalOrEasierUpgrade,
  allCoreGradeDcRange:[allMin,allMax], staticCoreSlots:slots,emptyAnyGrade,slotsWithNoAtFormulaGrade:empty,slotsWithHigherGrade:gradeAbove,
  orderedStaticCoreChoicesAllGrades:allCombinations,orderedStaticCoreChoicesAtOrAboveFormulaGrade:combinations,noAtFormulaGrade,
  examples, enchantmentCatalystHelperGap:true,
},null,2));
