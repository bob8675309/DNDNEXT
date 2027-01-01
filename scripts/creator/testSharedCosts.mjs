import assert from 'node:assert/strict';
import {sharedCosts} from './sharedCosts.mjs';
import {plans} from './spellPlans.mjs';
import {analyze,fork} from './spellDrafts.mjs';
const config={
  assignment:{payer:'Creator',recipient:'Selected target',timing:'Activation'},
  terms:{amount:'2',unit:'Charges',limit:'3',period:'Day'},
  links:{pool:'Wand',capacity:'5',payment:'Spark',limitGroup:'Daily'},
  extraCosts:[{amount:'4',unit:'GP'}]
};
const check=(...blocks)=>sharedCosts({kind:'spell',blocks});
const second=structuredClone(config);
second.links.payment=' SPARK ';
const joined=check(config,second);
assert.deepEqual(joined.issues,[]);
assert.deepEqual(joined.totals.map(t=>t.amount),[2,8]);
assert.equal(joined.pools[0].remaining,3);
assert.deepEqual(joined.limits[0].cards,[1,2]);
assert.deepEqual(joined.payments[0].cards,[1,2]);
delete second.links.payment;
assert.equal(check(config,second).pools[0].remaining,1);
for(const edit of [
  b=>b.links.capacity='4',b=>b.terms.period='Round',b=>b.terms.limit='4',
  b=>b.assignment.payer='Caster',b=>b.assignment.timing='On trigger',
  b=>b.terms.amount='3',b=>b.terms.unit='GP',b=>b.extraCosts.push({}),
  b=>b.extraCosts.push({...b.extraCosts[0]}),b=>b.extraCosts[0].amount='9007199254740991',
  b=>b.links.pool='',b=>b.links.capacity='-1',b=>b.terms.consent='Both'
]){
  const b=structuredClone(config);edit(b);
  const review=check(config,b);
  assert.ok(review.issues.length,String(edit));
  assert.deepEqual(review.totals,[]);
}
assert.match(check(config,second,second).issues.join(' '),/capacity/);
const mixed=structuredClone(config);
mixed.extraCosts.push({amount:"4",unit:"GP",payment:"fee"});
assert.ok(check(mixed).issues.length);
mixed.extraCosts.reverse();
assert.ok(check(mixed).issues.length);
const rows=analyze(Object.keys(plans).map(spell_key=>{
  const [slug,source]=spell_key.split('|');
  return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
let count=0;
for(const row of rows)for(const kind of ['spell','item','potion']){
  const d=fork(row,kind);
  assert.equal(sharedCosts(d).totals.length,0);
  for(const b of d.blocks)Object.assign(b,structuredClone(config));
  const snapshot=structuredClone(d);
  const result=sharedCosts(d);
  assert.deepEqual(result.issues,[]);
  assert.equal(result.pools[0].spent,2);
  assert.equal(result.totals[1].amount,4*d.blocks.length);
  assert.deepEqual(d,snapshot);
  count++;
}
console.log('Shared costs passed',count,'drafts');
