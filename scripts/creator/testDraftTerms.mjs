import assert from 'node:assert/strict';
import {termReview,termFields} from './resourceTermsDraft.mjs';
import {plans} from './spellPlans.mjs';
import {analyze,fork} from './spellDrafts.mjs';

const assignment={payer:'Creator',recipient:'Selected target',timing:'Activation'};
const terms={amount:'2',unit:'Charges',scale:'Higher slot level',increment:'3',cap:'6',
  limit:'2',period:'Long rest',consent:'Both'};
const check=(t,a=assignment)=>termReview({blocks:[{assignment:a,terms:t}]})[0];
assert.deepEqual(check(terms).examples,[2,5,6]);
assert.deepEqual(check({limit:'2',period:'Never'},null).issues,[]);
assert.deepEqual(check({consent:'DM review'},null).issues,[]);
for(const [k,[,options]] of Object.entries(termFields()))
  for(const v of options||[])assert.deepEqual(check({...terms,[k]:v}).issues,[]);
for(const t of [{amount:'0'},{amount:'1.5'},{increment:'-1'},{unit:'unknown'},{cap:'1'},
  {amount:'1e2'},{limit:'0'},{period:''},{consent:'maybe'},{scale:''},{unit:''},
  {amount:'9007199254740992'}]){
  const r=check({...terms,...t});
  assert.ok(r.issues.length);
  assert.deepEqual(r.examples,[]);
}
assert.ok(check({amount:'9007199254740991',unit:'GP',scale:'Additional use',increment:'1'}).issues.length);
for(const a of [null,{...assignment,payer:'No payment'},{...assignment,recipient:'Area'}])
  assert.ok(check(terms,a).issues.length);
const rows=analyze(Object.keys(plans).map(spell_key=>{
  const [slug,source]=spell_key.split('|');
  return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
let count=0;
for(const row of rows)for(const kind of ['spell','item','potion']){
  const d=fork(row,kind);
  assert.deepEqual(termReview(d),[]);
  for(const b of d.blocks)Object.assign(b,{terms,assignment});
  const snapshot=structuredClone(d);
  for(const f of termReview(d)){
    assert.deepEqual(f.examples,[2,5,6]);
    count++;
  }
  assert.deepEqual(d,snapshot);
  assert.deepEqual(termReview(fork(row,kind)),[]);
}
assert.equal(count,10728);
console.log('Cost, consent and limits passed',count,'cards');
