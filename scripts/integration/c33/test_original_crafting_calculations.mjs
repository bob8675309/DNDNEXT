// C33TX-78-107: original client-calculation preservation only. No database or app execution.
// Exact source pin is mandatory; reassess instead of silently updating it.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const bytes = readFileSync(new URL("../../../components/CraftingWorkspace.js", import.meta.url));
const sha = createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
if (sha !== "e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba") throw new Error("Original CraftingWorkspace blob mismatch: "+sha);
function run(source) {
 const lines=source.split(/\r?\n/);
 const names=["titleCase","rarity","normalizeAlchemySection","alchemySectionForRecipe","diceCountScaling","scaledDiceCount","scaledFlatBonus","steppedDieSize","alchemyCraftDcReductionForRarity","alchemyBrewRarityIndex","alchemyBrewRarityAtIndex","alchemyBrewQualityPreview","alchemyCraftDcReductionForRecipe","alchemyBaseDcByRarity","materialAlchemyProfile","normalizeAlchemyBonuses","formatAlchemyArea","alchemySaveDcPreview","craftPlanRequiresBaseItem","craftPlanCompletionReadiness","resolveCraftAttemptBand","successfulAttemptTier","latestAttemptForPlan"];
 const extracted=names.map(n=>{const a=lines.findIndex(x=>x.startsWith(`function ${n}(`));if(a<0)throw Error("missing "+n);const b=lines.findIndex((x,i)=>i>a&&x==="}");if(b<0)throw Error("end "+n);return {name:n,from:a+1,to:b+1,src:lines.slice(a,b+1).join("\n")}});
 const constants=["ALCHEMY_BASE_DC_BY_RARITY","ALCHEMY_RARITY_DC_REDUCTION","ALCHEMY_BREW_RARITIES"].map(n=>{const a=lines.find(x=>x.startsWith(`const ${n} = `));if(!a)throw Error(n);return a});
 const f=new Function(constants.concat(extracted.map(e=>e.src),`return {${names.join(",")}};`).join("\n"))();
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const roll=(r,d,t,delta)=>{const v=f.resolveCraftAttemptBand(r,d);return v.tier===t&&v.delta===delta};
 const brew=(r,m)=>f.alchemyBrewQualityPreview({rarity:r},m);
 const mat=(rarity,more={})=>({rarity,...more});
 const save={name:"Fixture bomb",save_ability:"Constitution"};
 const cases=[
 [78,"Non-numeric roll is unrolled",()=>roll("not a roll",20,"unrolled",null)],
 [79,"Total of one is mishap",()=>roll(1,0,"mishap",1)],
 [80,"Failure at DC minus five",()=>roll(15,20,"failure",-5)],
 [81,"Partial success lower boundary",()=>roll(16,20,"partial_success",-4)],
 [82,"Partial success upper boundary",()=>roll(19,20,"partial_success",-1)],
 [83,"Success at DC and DC plus nine",()=>roll(20,20,"success",0)&&roll(29,20,"success",9)],
 [84,"Critical success at DC plus ten",()=>roll(30,20,"critical_success",10)],
 [85,"Original rarity base DC ladder",()=>eq(["Common","Uncommon","Rare","Very Rare","Legendary"].map(f.alchemyBaseDcByRarity),[16,22,28,34,40])],
 [86,"Original ingredient DC reduction ladder",()=>eq(["Common","Uncommon","Rare","Very Rare","Legendary"].map(f.alchemyCraftDcReductionForRarity),[0,2,4,6,8])],
 [87,"Core reduction capped by finished rarity",()=>f.alchemyCraftDcReductionForRecipe("Legendary","Uncommon","core")===2],
 [88,"Lower-quality core retains its own reduction",()=>f.alchemyCraftDcReductionForRecipe("Uncommon","Very Rare","core")===2],
 [89,"Modifier receives no automatic rarity DC reduction",()=>f.alchemyCraftDcReductionForRecipe("Legendary","Legendary","modifier")===0],
 [90,"Three equal rarity ingredients leave brew rarity unchanged",()=>{const v=brew("Common",[mat("Common"),mat("Common"),mat("Common")]);return v.finishedRarity==="Common"&&v.qualitySteps===0}],
 [91,"Three surplus steps raise brew rarity once",()=>{const v=brew("Common",[mat("Uncommon"),mat("Uncommon"),mat("Uncommon")]);return v.finishedRarity==="Uncommon"&&v.qualitySteps===3}],
 [92,"Two surplus steps are banked",()=>{const v=brew("Common",[mat("Rare"),mat("Common"),mat("Common")]);return v.finishedRarity==="Common"&&v.stepsTowardNextTier===2}],
 [93,"Modifier excluded from core quality; explicit rarity floor preserved",()=>{const v=brew("Common",[mat("Common"),mat("Legendary",{slot_type:"modifier",alchemy:{bonuses:{brewRarityFloor:"Rare"}}})]);return v.qualitySteps===0&&v.finishedRarity==="Rare"}],
 [94,"Finished rarity capped at Legendary",()=>{const v=brew("Very Rare",Array(6).fill(mat("Legendary")));return v.finishedRarity==="Legendary"&&v.rarityIncrease===1}],
 [95,"25 percent on two dice stays banked",()=>{const v=f.diceCountScaling(2,25);return v.count===2&&v.remainderPct===25}],
 [96,"50 percent on two dice adds one",()=>f.scaledDiceCount(2,50)===3],
 [97,"25 percent on four dice adds one",()=>f.scaledDiceCount(4,25)===5],
 [98,"Flat modifier scales only with realized dice",()=>f.scaledFlatBonus(2,2,25)===2&&f.scaledFlatBonus(2,2,50)===3],
 [99,"Flat modifier rounds down",()=>f.scaledFlatBonus(3,2,50)===4],
 [100,"Die-size step and d12 cap",()=>f.steppedDieSize(4,1)===6&&f.steppedDieSize(10,5)===12],
 [101,"Save DC base with proficiency two",()=>f.alchemySaveDcPreview(save,{},2,20,20).dc===12],
 [102,"Ingredient save DC bonus",()=>f.alchemySaveDcPreview(save,{saveDcBonus:2},3,20,20).dc===16],
 [103,"Craft margin threshold at plus four",()=>f.alchemySaveDcPreview(save,{},2,23,20).marginBonus===0&&f.alchemySaveDcPreview(save,{},2,24,20).marginBonus===1],
 [104,"Pending roll preserves pending margin",()=>{const v=f.alchemySaveDcPreview(save,{},2,null,20);return v.pendingMargin===true&&v.dc===12}],
 [105,"No save formula produces no save DC",()=>f.alchemySaveDcPreview({name:"Healing Potion",effect_text:"Restore hit points"},{},2,20,20)===null],
 [106,"Alchemy and forge create fresh items; temper and enchanting require base",()=>!f.craftPlanRequiresBaseItem({discipline:"Alchemy"})&&!f.craftPlanRequiresBaseItem({recipe_kind:"forge"})&&f.craftPlanRequiresBaseItem({recipe_kind:"temper"})&&f.craftPlanRequiresBaseItem({discipline:"Enchanting"})],
 [107,"Plan readiness detects missing base and categories",()=>{const v=f.craftPlanCompletionReadiness({discipline:"Enchanting",target_character_id:"fixture",recipe_name:"Fixture",missing_categories:["Catalyst"]});return !v.ready&&v.checks.find(x=>x.key==="base").ok===false&&v.checks.find(x=>x.key==="missing").ok===false}]
 ];
 const results=cases.map(([id,name,fn])=>{try{return {id,name,pass:fn()===true}}catch(e){return {id,name,pass:false,error:String(e)}}});
 return {passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results,observations:{blankTotal:f.resolveCraftAttemptBand("",20),nameOnlyReadiness:f.craftPlanCompletionReadiness({discipline:"Enchanting",target_character_name:"Fixture",recipe_name:"Fixture",target_inventory_item_name:"Fixture base",selected_materials:[{category:"Catalyst",name:"Fixture catalyst"}]}).ready}};
}
const result = run(bytes.toString("utf8"));
for (const row of result.results) console.log((row.pass?"PASS":"FAIL")+" C33TX-"+row.id+": "+row.name+(row.error?" ("+row.error+")":""));
console.log(JSON.stringify(result.observations));
console.log("C33TX-78-107: "+result.passed+"/30 original client calculations; "+result.failed+" failed");
if (result.failed || result.passed !== 30) process.exitCode = 1;
