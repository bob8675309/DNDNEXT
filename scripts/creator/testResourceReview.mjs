import assert from 'node:assert/strict';
import {plans} from './spellPlans.mjs';
import {analyze,fork,chainIndexes,pathIndexes} from './spellDrafts.mjs';
import {reviewResources} from './resourceReview.mjs';

const rows=analyze(Object.keys(plans).map(spell_key=>{
  const [slug,source]=spell_key.split('|');
  return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
const totals={};
let count=0;
for(const row of rows){
  const full=reviewResources(fork(row,'spell').blocks,plans);
  for(const f of full){
    totals[f.category]=(totals[f.category]||0)+1;
    const [b]=fork(row,'item',[f.index]).blocks;
    const copy=structuredClone(b);
    copy.params.changed=true;
    const pair=reviewResources([b,copy],plans);
    assert.equal(pair[0].edited,false);
    assert.equal(pair[0].repeated,false);
    assert.equal(pair[1].edited,true);
    assert.equal(pair[1].repeated,true);
    assert.match(pair[1].message,/Original rule/);
    assert.equal(reviewResources([],plans).length,0);
  }
  const paths=new Set(row.steps.map(s=>s[4]).filter(Boolean));
  const selections=[row.steps.map((_,i)=>i),...row.steps.map((_,i)=>chainIndexes(row,i)),
    ...Array.from(paths,p=>pathIndexes(row,p))];
  for(const ids of selections)for(const kind of ['spell','item','potion']){
    const draft=fork(row,kind,ids);
    const snapshot=structuredClone(draft);
    const review=reviewResources(draft.blocks,plans);
    assert.deepEqual(review,full.filter(f=>ids.includes(f.index)).map(f=>({...f,position:ids.indexOf(f.index)})));
    assert.deepEqual(draft,snapshot);
    count++;
  }
}
assert.deepEqual(totals,{prepaid:2,draw:1,cure:10,casterDice:7,death:1,shot:2,circle:4,
  targetDice:2,service:2,damage:1,maximum:1,deferred:2,optionalDice:1,combined:1,sacrifice:1});
assert.deepEqual(reviewResources([{sourceKey:'custom',params:{spendHitDice:1}}],plans),[]);
console.log('Resource review passed',count,'drafts across',Object.keys(totals).length,'categories');
