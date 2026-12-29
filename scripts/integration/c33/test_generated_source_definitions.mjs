// C33TX-264–279: historical generated definition archive, T0; no DB catalog closure.
import {prepareSourceRecipeDefinitions} from "./prepare_source_recipe_definitions.mjs";
function verify(out){
 const {rows,counts,displayOnly}=out;
 const rowsFor=p=>rows.filter(r=>r.profession===p),held=rows.filter(r=>r.disposition==="legacy-collision-held"),unique=rows.filter(r=>r.disposition==="unique-source-reference");
 const groups=new Map();for(const row of rows){if(!groups.has(row.key))groups.set(row.key,[]);groups.get(row.key).push(row)}
 const candidates=new Set(rows.map(r=>JSON.stringify([r.sourceId,r.key])));
 const pairs=displayOnly.map(x=>x.keys.slice().sort().join("|")).sort();
 const sample=rows.filter(r=>r.key==="alchemy:antitoxin");
 const checks=[
 ["all original generated rows captured before display dedup",()=>rows.length===267&&groups.size===249&&candidates.size===267],
 ["Alchemy full original transformed projection retained",()=>rowsFor("alchemy").length===134&&rowsFor("alchemy").every(r=>r.definition.original_projection.alchemy_details&&Number.isFinite(r.definition.original_projection.base_dc))],
 ["Smithing forge and temper projections retained",()=>rowsFor("smithing").length===60&&rowsFor("smithing").filter(r=>r.definition.original_projection.kind==="forge").length===59&&rowsFor("smithing").some(r=>r.key==="temper:progression")],
 ["Enchanting core and homebrew variants kept separately",()=>rowsFor("enchanting").length===73&&counts["public/items/magicvariants.json"]===34&&counts["public/items/magicvariants.hb-armor-shield.json"]===39],
 ["raw source and original full projection present on every row",()=>rows.every(r=>r.definition.raw_source&&r.definition.original_projection&&r.definition.original_projection.discipline.toLowerCase()===r.profession)],
 ["source path and pinned blob provenance preserved",()=>rows.every(r=>typeof r.sourcePath==="string"&&/^[0-9a-f]{40}$/.test(r.sourceBlob)&&Number.isInteger(r.ordinal)&&r.ordinal>=0)],
 ["source-qualified identity stable and ordinal is evidence only",()=>rows.every(r=>r.definition.source_id===r.sourceId&&r.definition.recipe_key===r.key&&r.definition.source_kind==="generated"&&!Object.hasOwn(r.definition,"ordinal"))],
 ["eighteen ambiguous legacy aliases preserve all thirty-six rows",()=>held.length===36&&new Set(held.map(r=>r.key)).size===18&&held.every(r=>groups.get(r.key).length===2)],
 ["all 231 unique legacy references retained without promotion",()=>unique.length===231&&unique.every(r=>groups.get(r.key).length===1)],
 ["Antitoxin distinct raw rows and normalized projections both preserved",()=>sample.length===2&&sample.every(r=>r.disposition==="legacy-collision-held"&&r.definition.original_projection.ingredient_slots.length===4)&&JSON.stringify(sample[0].definition.raw_source)!==JSON.stringify(sample[1].definition.raw_source)],
 ["two further display-only collisions have four distinct keys",()=>displayOnly.length===2&&JSON.stringify(pairs)===JSON.stringify(["alchemy:potion-of-dragon-majesty|alchemy:potion-of-dragon-s-majesty","alchemy:potion-of-watchful-rest|alchemy:watchful-rest"].sort())],
 ["display-only collisions do not collapse distinct recipe identities",()=>displayOnly.every(x=>x.keys.every(k=>groups.get(k).length===1))],
 ["full original alchemy slot and output fields preserved",()=>rowsFor("alchemy").every(r=>Array.isArray(r.definition.original_projection.ingredient_slots)&&Number.isFinite(r.definition.original_projection.output_quantity))],
 ["forge original item and preview retained",()=>rowsFor("smithing").filter(r=>r.definition.original_projection.kind==="forge").every(r=>r.definition.original_projection.catalog_item&&r.definition.original_projection.item_preview)],
 ["original enchanting raw variant and applies-to projection preserved",()=>rowsFor("enchanting").every(r=>r.definition.raw_source&&Array.isArray(r.definition.original_projection.applies_to))],
 ["archive is JSON serializable and never grants submit or complete",()=>JSON.parse(JSON.stringify(rows)).length===267&&rows.every(r=>!Object.hasOwn(r,"can_submit")&&!Object.hasOwn(r,"can_complete")&&!Object.hasOwn(r,"active_revision"))]
 ];
 return checks.map(([name,fn],i)=>({id:264+i,name,pass:fn()===true}));
}
const result=verify(prepareSourceRecipeDefinitions());
for(const r of result)console.log((r.pass?"PASS":"FAIL")+" C33TX-"+r.id+": "+r.name);
console.log("C33TX-264–279: "+result.filter(r=>r.pass).length+"/"+result.length);
if(result.length!==16||result.some(r=>!r.pass))process.exitCode=1;
