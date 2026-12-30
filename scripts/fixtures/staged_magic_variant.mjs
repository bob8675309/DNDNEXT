// Run production transforms with synthetic inputs, without a browser or database.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const read = path => readFileSync(path, "utf8");
const builder = read("components/MagicVariantBuilder.js");
const admin = read("pages/admin.js");
const source = read("components/AssignItemButton.js");
const handler = source.slice(source.indexOf("  function extractCardPayload"), source.indexOf("\n  return (\n    <>")) + "\nhandleAssign";
const callback = admin.match(/onBuild=\{([\s\S]*?\n          \})\}/)[1];
const handle = builder.match(/function handleBuild\(\) \{[\s\S]*?\n  \}/)[0];
const applyAC = runInNewContext(builder.match(/function applyBonusToAC[\s\S]*?\n\}/)[0] + "\napplyBonusToAC");

export function stageVariant(tab="shield", type="S|XPHB", ac=2, bonus=1) {
  const base = {id:"source-" + tab, name:"Fixture " + tab, weight:"6", cost:"10", type, ac};
  if (["melee","ranged","thrown"].includes(tab)) {
    Object.assign(base,{dmg1:"1d6",dmgType:"P",property:tab==="thrown"?["T"]:[]});
  }
  let staged;
  const onBuild = runInNewContext("("+callback+")", {
    selected:{name:"Wrong base"}, itemsWithUi:[base], classifyUi:()=>({}),
    setShowBuilder:()=>{}, setStagedCustom: row=>{staged=row;}
  });
  runInNewContext(handle+"\nhandleBuild()", {
    base, issue:"", onBuild, tab, bonus, composedName:"+"+bonus+" Fixture "+tab,
    preview:{rarity:"Uncommon",lines:["Synthetic enhancement"]},
    materialKey:"",selA:null,selB:null,selAOpt:"",selBOpt:"",
    blended:"",statDamage:"",statRange:"",statProps:"",statAC:base.dmg1?"":applyAC(String(ac),bonus)
  });
  return staged;
}

export async function assignVariant(item, ownerId, supabase) {
  let completed=0, error=null;
  await runInNewContext(handler, {item, ownerId, ownerType:"player", supabase,
    setLoading:()=>{}, setError:value=>{error=value;}, onAssigned:()=>{completed++;}})();
  return {completed,error};
}
