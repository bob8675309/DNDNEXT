// C33TX-108–119: original behavior characterization, including unsafe legacy behavior.
// Passing is NOT successor authority acceptance. No database or browser execution.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const bytes = readFileSync(new URL("../../../components/CraftingWorkspace.js", import.meta.url));
const sha = createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
if (sha !== "e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba") throw new Error("Original CraftingWorkspace blob mismatch: "+sha);
function characterize(source){
 const lines=source.split(/\r?\n/);
 const names=["crafterRecipeKey","recipeIdForKnownSave","normalizeKnownRecipeRow","requestedCraftRoll","savedCraftDc","resolveCraftAttemptBand","successfulAttemptTier","craftAttemptRpcPayload"];
 const excerpts=names.map(n=>{const a=lines.findIndex(x=>x.startsWith(`function ${n}(`));const b=lines.findIndex((x,i)=>i>a&&x==="}");if(a<0||b<0)throw Error("Missing original function "+n);return lines.slice(a,b+1).join("\n")});
 const gates=lines.filter(x=>x.includes("const crafterGate ="));
 if(gates.length!==1)throw Error("Original recipe gate anchor drift");
 const gate=gates[0].trim();
 const fns=new Function(excerpts.join("\n")+`\nreturn {${names.join(",")},gate:(isNpcCrafterPanel,isAdmin,hasCrafterKnownConfig,r)=>{${gate};return crafterGate;}}`)();
 const id="12345678-1234-4123-8123-123456789abc";
 const recipe={id:"db:"+id,recipe_id:id,name:"Synthetic"};
 const plan={plan_payload:{requested_roll_total:30,automation_preview:{final_dc:10}},result_item_payload:{requested_roll_total:1,automation_preview:{final_dc:40}}};
 const checks=[
 ["key retains db prefix",()=>fns.crafterRecipeKey(recipe)==="db:"+id],
 ["UUID migration key differs from db display key",()=>fns.normalizeKnownRecipeRow({recipe_id:id})!==fns.crafterRecipeKey(recipe)],
 ["generated key remains distinct from UUID",()=>fns.recipeIdForKnownSave({id:"forge:synthetic"})===""],
 ["empty knowledge gate permits reference",()=>fns.gate(true,false,false,{crafterKnown:false})],
 ["configured gate excludes unknown",()=>!fns.gate(true,false,true,{crafterKnown:false})],
 ["configured gate admits known",()=>fns.gate(true,false,true,{crafterKnown:true})],
 ["admin gate allows reference browsing",()=>fns.gate(true,true,true,{crafterKnown:false})],
 ["plan payload roll preferred",()=>fns.requestedCraftRoll(plan)===30],
 ["plan payload DC preferred",()=>fns.savedCraftDc(plan)===10],
 ["client roll and DC yield success",()=>fns.resolveCraftAttemptBand(fns.requestedCraftRoll(plan),fns.savedCraftDc(plan)).tier==="critical_success"],
 ["attempt RPC forwards supplied tier and actor",()=>{const p=fns.craftAttemptRpcPayload({actor_character_id:"fixture-recipient",result_tier:"critical_success",roll_total:30,dc:10});return p.actor_character_id==="fixture-recipient"&&p.result_tier==="critical_success"&&p.roll_total===30&&p.dc===10}],
 ["partial success not completion-success tier",()=>!fns.successfulAttemptTier("partial_success")]];
 return checks.map(([name,fn],i)=>({id:108+i,name,pass:fn()===true}));
}
const rows = characterize(bytes.toString("utf8"));
for(const row of rows) console.log((row.pass?"PASS":"FAIL")+" C33TX-"+row.id+": "+row.name);
const passed=rows.filter(row=>row.pass).length;
console.log("C33TX-108-119: "+passed+"/12 original authority characterization (not successor acceptance)");
if(rows.length!==12||passed!==12)process.exitCode=1;
