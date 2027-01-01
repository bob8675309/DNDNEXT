import assert from 'node:assert/strict';
import {simulateCosts} from './simulateCosts.mjs';
import {plans} from './spellPlans.mjs';
import {fork,analyze} from './spellDrafts.mjs';

const block={assignment:{payer:'Creator',recipient:'Selected target',timing:'Activation'},
  terms:{amount:'2',unit:'Charges',scale:'Additional target',increment:'3',cap:'6',
    consent:'Both',period:'Long rest',limit:'2'},links:{pool:'Wand',capacity:'6',limitGroup:'Day',payment:'Spark'},
  extraCosts:[{amount:'4',unit:'GP'}]};
const d={kind:'item',blocks:[block,structuredClone(block)]};
const zero=simulateCosts(d,null,{type:'reset'}).state;
const event={type:'activate',cards:[0,1],consent:true,steps:{'Additional target':1}};
function run(state,e,success=true){
  const before=structuredClone(state),draft=structuredClone(d);
  const r=simulateCosts(d,state,e);
  assert.deepEqual(state,before);
  assert.deepEqual(d,draft);
  assert.equal(r.ok,success,r.message);
  if(!success)assert.deepEqual(r.state,state);
  return r.state;
}
for(const invalid of [{cards:[]},{cards:[1,1]},{cards:[-1]},{consent:false},
  {steps:{'Additional target':-1}},{steps:{'Additional target':1.5}}])run(zero,{...event,...invalid},false);
const one=run(zero,event);
assert.equal(one.pools[0].remaining,1);
assert.equal(one.limits[0].used,1);
assert.deepEqual(one.spent.map(t=>t.amount),[5,8]);
run(one,event,false);
run(one,{type:'recharge',pool:'wand',amount:0},false);
const refill={type:'recharge',pool:'wand',amount:99};
const two=run(run(one,refill),{...event,cards:[1],steps:{'Additional target':3}});
assert.equal(two.pools[0].remaining,0);
assert.equal(two.spent[1].amount,12);
const full=run(two,refill);
run(full,event,false);
run(run(full,{type:'interval',period:'Turn'}),event,false);
run(full,{type:'interval',period:'Never'},false);
const rested=run(full,{type:'interval',period:'Long rest'});
assert.equal(rested.limits[0].used,0);
run(rested,event);
assert.deepEqual(run(rested,{type:'reset'}),zero);
// Failure of the second pool must not consume the first.
d.blocks[0].links={pool:'Other',capacity:'10'};
run(one,event,false);
d.blocks[0].terms.period='Never';
const single={...event,cards:[0]};
const permanent=run(zero,single);
assert.equal(run(permanent,{type:'interval',period:'Day'}).limits[0].used,1);
const rows=analyze(Object.keys(plans).map(spell_key=>{
  const [slug,source]=spell_key.split('|');
  return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
let count=0;
for(const row of rows)for(const kind of ['spell','item','potion']){
  const draft=fork(row,kind);
  Object.assign(draft.blocks[0],structuredClone(d.blocks[1]));
  const before=structuredClone(draft);
  const r=simulateCosts(draft,zero,single);
  assert.equal(r.ok,true,r.message);
  assert.equal(r.state.pools[0].remaining,1);
  assert.deepEqual(draft,before);
  count++;
}
console.log('Simulation passed',count,'drafts');
