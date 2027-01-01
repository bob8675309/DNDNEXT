import assert from 'node:assert/strict';
import {assignmentOptions,assignmentReview} from './effectAssignments.mjs';
import {plans} from './spellPlans.mjs';
import {analyze,fork} from './spellDrafts.mjs';

const rows=analyze(Object.keys(plans).map(spell_key=>{
  const [slug,source]=spell_key.split('|');
  return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
let total=0;
for(const kind of ['spell','item','potion']){
  const actor=assignmentOptions(kind).payer[0];
  const check=assignment=>assignmentReview({kind,blocks:[{assignment}]})[0].issues;
  const free={payer:'No payment',recipient:'Area',timing:'No payment'};
  assert.deepEqual(check(free),[]);
  for(const invalid of [null,{}, {...free,payer:actor},{...free,timing:'Each use'},
    {...free,recipient:'unknown'}])assert.ok(check(invalid).length);
  assert.equal(check({...free,payer:'Secondary casters',timing:'Preparation'}).length,kind==='spell'?0:1);
  for(const row of rows){
    const draft=fork(row,kind);
    assert.deepEqual(assignmentReview(draft),[]);
    const snapshot=structuredClone(draft);
    for(const block of draft.blocks){
      block.assignment={payer:actor,recipient:'Selected target',timing:'On trigger'};
      total++;
    }
    draft.blocks.reverse();
    const exported=JSON.parse(JSON.stringify(draft));
    assert.deepEqual(assignmentReview(exported),draft.blocks.map((_,position)=>({position,issues:[]})));
    for(const block of draft.blocks)delete block.assignment;
    draft.blocks.reverse();
    assert.deepEqual(draft,snapshot);
    assert.deepEqual(fork(row,kind),snapshot);
  }
}
assert.equal(total,10728);
console.log('Assignment checks passed for',total,'cards');
