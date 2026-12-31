// Offline only. Synthetic donor fields make accidental inheritance observable.
import assert from 'node:assert/strict';
import {plans} from './spellPlans.mjs';
import {analyze, fork, chainIndexes, pathIndexes, dependencyWarnings} from './spellDrafts.mjs';

const rows=analyze(Object.keys(plans).map(spell_key=>{
  const [slug,source]=spell_key.split('|');
  return {slug,source,spell_key,name:slug,description:'Synthetic transfer fixture.',
    level:4,school:'fixture',casting_time:'donor time',ritual:true,components_v:true,
    components_m:true,material_text:'donor material',range_text:'donor range',
    area_type:'sphere',area_size:15,duration_text:'donor duration',concentration:true};
}));

let transfers=0,blocks=0;
for(const row of rows){
  const all=row.steps.map((_,i)=>i);
  assert.ok(all.length,row.key);
  const paths=new Set(row.steps.map(step=>step[4]).filter(Boolean));
  const selections=[all,...all.map(i=>chainIndexes(row,i)),...Array.from(paths,p=>pathIndexes(row,p))];
  for(const ids of selections){
    const spell=fork(row,'spell',ids);
    assert.deepEqual(spell.activation,row.casting);
    assert.deepEqual(spell.targeting,row.targeting);
    assert.deepEqual(spell.lifecycle,row.lifecycle);
    const item=fork(row,'item',ids);
    const potion=fork(row,'potion',ids);
    for(const draft of [item,potion]){
      const drink=draft===potion;
      assert.equal(draft.kind,drink?'potion':'item');
      assert.equal(draft.sourceKey,row.key);
      assert.equal(draft.draftOnly,true);
      assert.deepEqual(draft.activation,drink?
        {trigger:'drink',resource:'one dose'}:{trigger:'choose trigger',resource:'choose charge policy'});
      assert.deepEqual(draft.targeting,{recipient:drink?'drinker':'choose recipient'});
      assert.deepEqual(draft.lifecycle,{duration:null,concentration:null});
      assert.deepEqual(draft.blocks,spell.blocks);
      assert.deepEqual(draft.blocks.map(b=>b.index),ids);
      assert.deepEqual(dependencyWarnings(draft.blocks),[]);
      assert.deepEqual(JSON.parse(JSON.stringify(draft)),draft);
      for(const b of draft.blocks){
        assert.equal(b.sourceKey,row.key);
        assert.deepEqual(b.params,row.steps[b.index][2]);
        assert.notEqual(b.params,row.steps[b.index][2]);
        blocks++;
      }
      transfers++;
    }
    // Editing an item must leave the potion, spell and source unchanged.
    item.blocks[0].params.transferProbe=true;
    assert.equal(potion.blocks[0].params.transferProbe,undefined);
    assert.equal(spell.blocks[0].params.transferProbe,undefined);
    assert.equal(row.steps[ids[0]][2].transferProbe,undefined);
  }
}
assert.ok(transfers>0);
console.log('Workshop transfer checks passed',{keys:rows.length,transfers,blocks});
