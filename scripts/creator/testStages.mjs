import assert from 'node:assert/strict';
import {stageAccounts,simulateStage} from './simulateStages.mjs';
import {plans} from './spellPlans.mjs';
import {fork,analyze} from './spellDrafts.mjs';
const blocks=['Preparation','On trigger'].map(timing=>({
  assignment:{payer:'Creator',recipient:'Selected target',timing},
  terms:{amount:'2',unit:'Charges',limit:'2',period:'Day',consent:'Both'},
  links:{pool:'Staff',capacity:'6',limitGroup:'Daily'},
  extraCosts:[{amount:'3',unit:'GP'}]
}));
const draft={kind:'item',blocks};
const [pool,gold]=stageAccounts(draft);
const zero=simulateStage(draft,null,{type:'reset'}).state;
const start={type:'start',key:gold.key,amount:5,maximum:8};
const stages=blocks.map(b=>({type:'activate',cards:[0,1],phase:b.assignment.timing,consent:true}));
const sequence={type:'sequence',stages};
function run(state,e,ok=true){
  const before=structuredClone(state);
  const r=simulateStage(draft,state,e);
  assert.equal(r.ok,ok,r.message);
  assert.deepEqual(state,before);
  if(!ok)assert.deepEqual(r.state,before);
  return r.state;
}
for(const amount of [-1,9,1.1,NaN])run(zero,{...start,amount},false);
const initial=run(run(zero,start),{...start,key:pool.key,amount:4});
run(initial,sequence,false);
run(initial,{...stages[0],phase:'Activation'},false);
run(initial,{...sequence,stages:[stages[0],{...stages[1],consent:false}]},false);
const paid=run(initial,stages[0]);
assert.equal(paid.balances[0].remaining,2);
run(paid,start,false);
const restore={type:'restore',key:gold.key,amount:99};
const ready=run(initial,restore);
assert.equal(ready.balances[0].remaining,8);
const done=run(ready,sequence);
assert.equal(done.balances[0].remaining,2);
assert.equal(done.pools[0].remaining,0);
assert.equal(done.limits[0].used,2);
assert.equal(done.events.length,5);
run(done,sequence,false);
assert.deepEqual(run(done,{type:'reset'}),zero);
const rows=analyze(Object.keys(plans).map(spell_key=>{
 const [slug,source]=spell_key.split('|');
 return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
let count=0;
for(const row of rows)for(const kind of ['spell','item','potion']){
 const d=fork(row,kind);
 d.blocks=blocks.map((b,i)=>({...d.blocks[i]??d.blocks[0],...b}));
 const copy=structuredClone(d);
 assert.deepEqual(simulateStage(d,ready,sequence).state,done);
 assert.deepEqual(simulateStage(d,initial,sequence).state,initial);
 assert.deepEqual(d,copy);
 count++;
}
console.log('Staged activation checks passed',count,'synthetic scenarios');

// Linked uses share only named counters. Costs and consent remain per phase.
const linked=structuredClone(sequence);
linked.stages[0].useName=' Cast ';
linked.stages[1].useName='cast';
const linkedDone=run(ready,linked);
assert.equal(linkedDone.limits[0].used,1);
assert.equal(linkedDone.balances[0].remaining,2);
assert.equal(linkedDone.pools[0].remaining,0);
assert.deepEqual(linkedDone.spent,done.spent);
const again=run(run(linkedDone,restore),{type:'recharge',pool:'staff',amount:6});
assert.equal(run(again,linked).limits[0].used,2);
run(initial,linked,false);
for(const change of [{phase:''},{phase:'Preparation'},{consent:false}]){
  const bad=structuredClone(linked);
  Object.assign(bad.stages[1],change);
  run(ready,bad,false);
}
const distinct=structuredClone(linked);
distinct.stages[1].useName='another';
assert.equal(run(ready,distinct).limits[0].used,2);
for(const b of blocks)b.terms.limit='1';
run(ready,sequence,false);
assert.equal(run(ready,linked).limits[0].used,1);
blocks[1].terms.period='Turn';
run(ready,linked,false);
blocks[1].terms.period='Day';
for(const b of blocks)b.links.payment='same';
run(ready,linked,false);
blocks[1].links.payment='other';
assert.equal(run(ready,linked).pools[0].remaining,0);
for(const b of blocks)delete b.links.limitGroup;
assert.deepEqual(run(ready,linked).limits.map(l=>l.used),[1,1]);
console.log('Linked use, consent, conflicting payment and rollback checks passed');
assert.match(simulateStage(draft,initial,{type:'sequence',stages:[linked.stages[0],linked.stages[0]]}).message,/distinct phases/);
