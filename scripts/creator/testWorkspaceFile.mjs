import assert from 'node:assert/strict';
import {workspaceFile,inspectWorkspace,restoreWorkspace} from './workspaceFile.mjs';
import {plans} from './spellPlans.mjs';
import {analyze,fork} from './spellDrafts.mjs';
const rows=analyze(Object.keys(plans).map(spell_key=>{
 const [slug,source]=spell_key.split('|');
 return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
const catalog=new Map(rows.map(r=>[r.key,r]));
const settings={ordinary:true,expensive:false};
const scenarios=new Map([['Test',[{type:'activate',cards:[0],phase:'',consent:false,useName:'',
 steps:{'Higher slot level':0,'Additional target':1,'Additional use':0}}]]]);
let count=0,migrations=0;
const read=x=>restoreWorkspace(JSON.stringify(x),catalog);
for(const row of rows)for(const kind of ['spell','item','potion']){
 const d=JSON.parse(JSON.stringify(fork(row,kind)));
 const legacy=read({...d,dependencyWarnings:['obsolete'],sharedCosts:{ignored:true}});
 assert.equal(legacy.legacy,true);
 assert.deepEqual(legacy.draft,d);
 d.blocks[0].terms={limit:'2',period:'Day'};
 d.blocks[0].operation='customized';
 d.blocks.push({sourceKey:'custom',operation:'custom',when:'activation',params:{}});
 const restored=read(workspaceFile(d,scenarios,settings,catalog));
 assert.deepEqual(restored,{draft:d,materials:settings,scenarios,legacy:false});
 // Simulate a later catalog definition without touching the saved workspace.
 const before=JSON.stringify(workspaceFile(d,scenarios,settings,catalog));
 const changed=structuredClone(row);
 changed.steps[0][2]={...changed.steps[0][2],syntheticRevision:true};
 const updated=new Map(catalog).set(row.key,changed);
 const review=inspectWorkspace(before,updated);
 const affected=d.blocks.flatMap((b,i)=>b.sourceKey===row.key?[i]:[]);
 assert.deepEqual(review.conflicts.map(c=>c.position),affected);
 assert.throws(()=>restoreWorkspace(before,updated),/Review all affected/);
 assert.throws(()=>restoreWorkspace(before,updated,affected.slice(1)),/Review all affected/);
 assert.throws(()=>restoreWorkspace(before,updated,[...affected,affected[0]]),/Review all affected/);
 const recovered=restoreWorkspace(before,updated,affected);
 assert.deepEqual(recovered.materials,settings);
 assert.deepEqual(recovered.scenarios,scenarios);
 for(const i of affected){
   const b=recovered.draft.blocks[i],original=d.blocks[i];
   assert.equal(b.sourceKey,'custom');
   assert.equal(b.index,undefined);assert.equal(b.requires,undefined);assert.equal(b.path,undefined);
   assert.deepEqual(b.params,original.params);
   assert.equal(b.operation,original.operation);assert.equal(b.when,original.when);
   assert.deepEqual(b.terms,original.terms);
   assert.deepEqual(b.previousSource,JSON.parse(before).origins[i]);
 }
 assert.deepEqual(recovered.draft.blocks.at(-1),d.blocks.at(-1));
 const saved=JSON.stringify(workspaceFile(recovered.draft,recovered.scenarios,settings,updated));
 assert.deepEqual(restoreWorkspace(saved,updated),recovered);
 assert.deepEqual(recovered.draft.activation,d.activation);
 assert.deepEqual(recovered.draft.targeting,d.targeting);
 assert.deepEqual(recovered.draft.lifecycle,d.lifecycle);
 assert.equal(JSON.stringify(workspaceFile(d,scenarios,settings,catalog)),before);
 migrations++;count++;
}
const d=fork(rows[0],'item');
d.blocks[0].terms={limit:'1',period:'Never'};
for(const mutate of [
 x=>x.format='future',x=>x.draft.draftOnly=false,x=>x.draft.sourceKey='unknown',
 x=>x.draft.blocks[0].requires=[500],x=>x.origins=[],x=>x.origins[0][2]=[],
 x=>x.scenarios[0][1][0].cards=[-1],x=>x.scenarios[0][1][0].consent='yes',
 x=>x.scenarios.push(x.scenarios[0]),x=>x.materials.ordinary='true',
 x=>x.draft.blocks[0].params=JSON.parse('{"__proto__":{}}')
]){
 const data=structuredClone(workspaceFile(d,scenarios,settings,catalog));
 mutate(data);assert.throws(()=>read(data));
}
assert.throws(()=>restoreWorkspace('{',catalog));
// Changed transferred sources must not affect unrelated source cards. Missing
// primary source cannot be recovered because the reference view has no root.
const donor=rows.find(r=>r.key!==d.sourceKey&&r.steps.length>1);
const combined=structuredClone(d);
combined.blocks.push(...fork(donor,'item').blocks);
const saved=JSON.stringify(workspaceFile(combined,scenarios,settings,catalog));
const withoutDonor=new Map(catalog);withoutDonor.delete(donor.key);
const affected=combined.blocks.flatMap((b,i)=>b.sourceKey===donor.key?[i]:[]);
assert.deepEqual(inspectWorkspace(saved,withoutDonor).conflicts.map(c=>c.position),affected);
assert.deepEqual(restoreWorkspace(saved,withoutDonor,affected).draft.blocks.slice(0,d.blocks.length),d.blocks);
const withoutRoot=new Map(catalog);withoutRoot.delete(d.sourceKey);
assert.throws(()=>inspectWorkspace(saved,withoutRoot));
const shifted=new Map(catalog).set(donor.key,{...donor,steps:[['custom','synthetic',{}],...donor.steps]});
assert.deepEqual(inspectWorkspace(saved,shifted).conflicts.map(c=>c.position),affected);
const malformed=JSON.parse(saved);malformed.origins[0][1]++;
assert.throws(()=>inspectWorkspace(JSON.stringify(malformed),shifted),/identity/);
const legacy=JSON.stringify(combined);
assert.throws(()=>inspectWorkspace(legacy,withoutDonor),/Source unavailable/);
// Clause snapshots (including changed offsets) and duplicate transfers.
const clause=donor.clauses[0];
const clauseDraft=structuredClone(combined);
clauseDraft.blocks.push({sourceKey:donor.key,field:clause.field,start:clause.start,end:clause.end,
 operation:'review',when:'unresolved',topics:clause.topics,params:{edited:true}});
clauseDraft.blocks.push(structuredClone(clauseDraft.blocks.at(-1)));
const clauseFile=JSON.stringify(workspaceFile(clauseDraft,scenarios,settings,catalog));
const changedClause=new Map(catalog).set(donor.key,{...donor,clauses:[{...clause,start:clause.start+1}]});
const clausePositions=clauseDraft.blocks.flatMap((b,i)=>b.sourceKey===donor.key?[i]:[]);
const result=restoreWorkspace(clauseFile,changedClause,clausePositions);
assert.equal(result.draft.blocks.at(-1).sourceKey,'custom');
assert.deepEqual(result.draft.blocks.at(-1).params,{edited:true});
assert.deepEqual(result.draft.blocks.at(-1).previousSource,[donor.key,clause]);
assert.deepEqual(result.draft.blocks.at(-1),result.draft.blocks.at(-2));
console.log('Changed-source recovery passed',migrations,'drafts plus transfer, missing source, shifted index and malformed snapshot checks');
console.log('Workspace and legacy draft round trips passed',count,'each');
