// T0 historical source archive; never import this research helper in runtime code.
// Full original generated recipe projection, before display dedup; raw inputs retained.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function pin(p,sha){
 const bytes=readFileSync(new URL(p === "components/CraftingWorkspace.js" ? "./original/CraftingWorkspace.js.txt" : "../../../"+p,import.meta.url));
 const actual=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 if(actual!==sha)throw Error("Original blob mismatch "+p);
 return bytes.toString("utf8");
}
function prepare(inputs,prev){
 const pa=prev.indexOf("const pins="),pb=prev.indexOf("function examine(inputs)"),pe=prev.indexOf("\nconst inputs={};",pb);
 if(pa<0||pb<0||pe<0)throw Error("census boundary");
 const source=inputs["components/CraftingWorkspace.js"],lines=source.split(/\r?\n/);
 const functionNames=["alchemyFormulaRecipe","alchemyRecipeFamilySlots","alchemyDetailForName","alchemyNumericProfile","alchemySectionForRecipe","alchemyGroupForRecipe","formatAlchemyDuration","alchemyBaseDcByRarity","defaultAlchemyOutputQuantity","reagentFamilyLabel","normalizeAlchemySlot","alchemyFamilySlot","normalizeRecipeNameKey","abilityElixirSlots","abilityPoisonSlots","parseDurationDice","normalizeDurationUnit","parseDurationSeconds","parseDiceExpression","normalizeAlchemySection","formatDurationDice","scaledDurationSeconds","formatDurationSeconds","normalizeReagentFamily","diceCountScaling","steppedDurationUnit","singularDurationUnit","formatBonusPercent","fixedDurationUnitProfile","durationUnitSeconds"];
 const constNames=["ALCHEMY_STANDARD_USE","ALCHEMY_BREW_FORMULA_GUIDE","ABILITY_NAMES","ALCHEMY_DETAIL_OVERRIDES","ALCHEMY_BASE_DC_BY_RARITY","ALCHEMY_REAGENT_FAMILY_BY_KEY","ALCHEMY_REAGENT_FAMILIES","ALCHEMY_DURATION_UNIT_STEPS"];
 const extra=constNames.map(n=>{const a=lines.findIndex(x=>x.startsWith("const "+n+" = "));if(a<0)throw Error(n);const b=lines[a].endsWith(";")?a:lines.findIndex((x,i)=>i>a&&/^[}\])]+;$/.test(x));if(b<a)throw Error(n);return {a,body:lines.slice(a,b+1).join("\n")}}).sort((a,b)=>a.a-b.a).map(x=>x.body);
 let body=prev.slice(pb,pe);
 const rep=(a,b)=>{if(body.split(a).length!==2)throw Error("census anchor drift "+a);body=body.replace(a,()=>b)};
 rep('const constants=[','names.push(...'+JSON.stringify(functionNames)+');\n const constants=[');
 rep('const p=lines.findIndex','defs.push(...'+JSON.stringify(extra)+');\n const p=lines.findIndex');
 rep('id:recipe.id});','id:recipe.id,raw,projection:recipe});');
 if(body.split("f.alchemyId(r)").length!==3)throw Error("alchemy call drift");
 body=body.replaceAll("f.alchemyId(r)","f.alchemyFormulaRecipe(r)");
 rep('return {results,counts,rawCounts:','return {candidateRows:candidates,displayGroups:[...displayGroups],results,counts,rawCounts:');
 const out=new Function(body+"\nreturn examine;")()(inputs);
 if(out.results.length!==20||out.results.some(r=>!r.pass)||out.candidates!==267||out.distinctKeys!==249)throw Error("source census mismatch");
 const groups=new Map();for(const r of out.candidateRows){if(!groups.has(r.key))groups.set(r.key,[]);groups.get(r.key).push(r)}
 const rows=out.candidateRows.map(r=>{
  const path=r.origin.startsWith("CraftingWorkspace:")?"components/CraftingWorkspace.js":r.origin;
  const sourceId=r.origin; // source namespace, not ordinal or current blob
  const disposition=groups.get(r.key).length>1?"legacy-collision-held":"unique-source-reference";
  const definition={source_kind:"generated",source_id:sourceId,discipline:r.discipline.toLowerCase(),recipe_key:r.key,raw_source:r.raw,original_projection:r.projection};
  return {sourceId,sourcePath:path,ordinal:r.ordinal,key:r.key,profession:r.discipline.toLowerCase(),disposition,definition};
 });
 const displayOnly=out.displayGroups.filter(([,r])=>r.length>1&&new Set(r.map(x=>x.key)).size>1).map(([displayKey,r])=>({displayKey,keys:r.map(x=>x.key),origins:r.map(x=>x.origin)}));
 return {rows,counts:out.counts,displayOnly};
}
export function prepareSourceRecipeDefinitions(){
 const prev=pin("scripts/integration/c33/test_source_backed_recipe_census.mjs","c204a747ccddbc4db6a7512ab65ed3f8eacaebe6");
 const pins={"components/CraftingWorkspace.js":"e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba","public/items/all-items.json":"9d2a7b70d29997e73a2d60dbde58dcf91fe768a8","public/items/magicvariants.json":"472ef3778563ba56f572ca034ce4e237f559d6c0","public/items/magicvariants.hb-armor-shield.json":"3da9b60c81b338252f6b8d54d8b01cbe081f3d16","sql/20260630_01_npc_known_recipes.sql":"bdc67681c8d81b99bc9d83f1d367dc931a9c9ef1","sql/20260630_02_npc_known_recipe_keys.sql":"69317a4195fbe50abb989442febf4f132fc0c84b","sql/20260619_02_recipe_purchase_unlocks_and_reroll.sql":"e5d724a7915f5d52be10c07f72517b901ca1996e"};
 const inputs=Object.fromEntries(Object.entries(pins).map(([p,h])=>[p,pin(p,h)]));
 const out=prepare(inputs,prev);
 return {...out,rows:out.rows.map(r=>({...r,sourceBlob:pins[r.sourcePath]}))};
}
