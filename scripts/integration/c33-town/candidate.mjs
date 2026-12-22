// Emit only into a new scratch directory. No production imports or routing.
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const out=process.argv[2];
function source(path,pin){
 const blob=execFileSync('git',['rev-parse','HEAD:'+path],{encoding:'utf8'}).trim();
 assert.equal(blob,pin);
 return execFileSync('git',['cat-file','blob',blob],{encoding:'utf8'});
}
function splice(text,start,end,insert){
 const i=text.indexOf(start), j=text.indexOf(end,i+1);
 assert.ok(i>=0 && j>i && i===text.lastIndexOf(start));
 return text.slice(0,i)+insert+text.slice(j);
}
const town=splice(source('pages/town/[id].js','a4e790e5941afb16660a112ee9189e4a84d4afb7'),
 'async function handleCraftWorkshop(', 'function townCrafterDisciplineFor(',`async function handleCraftWorkshop() {
  throw new Error("Open the crafter profile to review a saved plan.");
}

`);
let craft=source('components/CraftingWorkspace.js','e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba');
craft=splice(craft,'  async function saveDryRunAttempt(', '  async function completePlanTransaction(',`  async function saveDryRunAttempt() {
    setPlanQueueError("A server-issued attempt is required.");
  }

`);
craft=splice(craft,'      const { data, error } = await supabase.rpc("complete_craft_plan_v1"', '      await reloadPlans(plan.id);\n    } catch',`      await settleReviewedPlan(plan.id, reviewedBinding);
      setPlanQueueMessage("Completed. Reserved with the crafter for collection.");
`);
craft=splice(craft,'  async function approveCraft() {','      await onResolved?.(normalized.id);\n    } catch',`  async function approveCraft() {
    const dangerous = destructiveMaterialsFromPlan(normalized);
    if (dangerous.length && !window.confirm(destructiveMaterialMessage(dangerous))) return;
    setBusy(true); setError("");
    try {
      await settleReviewedPlan(normalized.id, reviewedBinding);
`);
// No automatic lookup of the latest attempt. Qualified private composition
// must supply a reviewed immutable binding and independent receipt reader.
craft=craft.replace('function CraftPlansTab({','function CraftPlansTab({ reviewedBinding,')
 .replace('function AdminCraftReviewModal({','function AdminCraftReviewModal({ reviewedBinding,');
craft+='\n'+settleReviewedPlan.toString()+'\n';
async function settleReviewedPlan(plan, binding) {
 if (!plan || !binding || binding.plan!==plan || !binding.attempt || !binding.readReceipt)
   throw new Error('Verified completion authority unavailable.');
 const {error}=await supabase.rpc('complete_craft_plan_v1',{p_plan_id:plan,p_attempt_id:binding.attempt});
 if(error) throw error;
 const receipt=await binding.readReceipt(plan,binding.attempt);
 if(receipt?.plan!==plan || receipt.attempt!==binding.attempt || !receipt.output ||
    !binding.crafter || receipt.custodian!==binding.crafter || receipt.status!=='reserved')
   throw new Error('Unable to confirm reserved output.');
}
assert.doesNotMatch(craft,/rpc\("complete_craft_plan_v1"|from\("crafting_attempts"\).insert/);
mkdirSync(out);
for(const [path,data] of [['pages/town/[id].js',town],['components/CraftingWorkspace.js',craft]]){
 mkdirSync(join(out,path,'..'),{recursive:true});
 writeFileSync(join(out,path),data,{flag:'wx'});
}
