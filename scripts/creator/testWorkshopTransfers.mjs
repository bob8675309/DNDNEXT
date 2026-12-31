import {paymentReport} from './auditPayments.mjs';
import {materialEvidence} from './spellDrafts.mjs';
import {transferReport} from './auditTransfers.mjs';
// Offline only. Synthetic donor fields make accidental inheritance observable.
import assert from 'node:assert/strict';
import {plans} from './spellPlans.mjs';
import {analyze, fork, chainIndexes, pathIndexes, dependencyWarnings} from './spellDrafts.mjs';

const rows=analyze(Object.keys(plans).map(spell_key=>{
  const [slug,source]=spell_key.split('|');
  return {slug,source,spell_key,name:slug,description:'Synthetic transfer fixture.',
    level:4,school:'fixture',casting_time:'donor time',ritual:true,components_v:true,
    components_m:true,material_component:{text:'two synthetic tokens worth 5 GP each',cost:500,consume:true},range_text:'donor range',
    area_type:'sphere',area_size:15,duration_text:'donor duration',concentration:true};
}));

assert.equal(materialEvidence({}),null);
assert.deepEqual(materialEvidence({components_m:true}),{consumption:'unknown',checkSource:true});
const mixed=materialEvidence({raw_payload:{components:{m:{
  text:'a synthetic object worth 1,000+ GP plus two tokens worth 5 sp each',cost:100000,consume:true}}}});
assert.deepEqual(mixed,{consumption:'consumed',catalogCostCP:100000,checkQuantity:true,
  listedAmounts:[{amount:1000,unit:'gp'},{amount:5,unit:'sp'}]});
assert.deepEqual(materialEvidence({material_text:'2 Copper Pieces'}).listedAmounts,[{amount:2,unit:'cp'}]);
assert.equal(materialEvidence({material_text:'1.5 gp'}).listedAmounts,undefined);
assert.equal(materialEvidence({material_component:{consume:'optional'}}).consumption,'conditional');
assert.equal(materialEvidence({material_component:{consume:false}}).consumption,'retained');
assert.throws(()=>materialEvidence({material_component:{consume:'sometimes'}}));
assert.throws(()=>materialEvidence({material_component:{cost:-1}}));
const tagged=paymentReport({...rows[0],steps:[
  ['command','now',{cost:'none'}],['heal','now',{amount:'spent dice'}],
  ['charge','end of turn',{cost:'bonus action',spendSlot:false}],
  ['apply','now',{cost:'unusual'}],['move','now',{}]]});
assert.deepEqual(tagged.map(t=>t.topics),[['explicitZero'],['dice'],['action','slot','pool'],['unclassified']]);
assert.equal(tagged[2].expiry,true);
assert.equal(tagged[2].index,2);
assert.equal(tagged.length,4);
const probe=transferReport({...rows[0],steps:[['grant','now',{nested:{spendHitDice:1}}],
  ['apply','caster',{perHigherSlot:1,until:'end of turn'}]]});
assert.deepEqual(probe.donor,['material','concentration','duration','area']);
assert.deepEqual(probe.cards,[{index:0,flags:['payment']},{index:1,flags:['role','expiry','scaling']}]);
assert.ok(!JSON.stringify(probe).includes('synthetic tokens'));

assert.equal(plans['hunters-mark|XPHB'][3][2].newTarget,'visible creature within range');
assert.equal(plans['hunters-mark|PHB'][3][2].newTarget,undefined);
assert.equal(plans['hex|XPHB'][3][2].newTarget,undefined);
const glyph=transferReport(rows.find(row=>row.key==='glyph-of-warding|XPHB'));
assert.ok(glyph.cards.find(c=>c.index===4).flags.includes('payment'));
let transfers=0,blocks=0;
for(const row of rows){
  const all=row.steps.map((_,i)=>i);
  assert.ok(all.length,row.key);
  const paths=new Set(row.steps.map(step=>step[4]).filter(Boolean));
  const selections=[all,...all.map(i=>chainIndexes(row,i)),...Array.from(paths,p=>pathIndexes(row,p))];
  for(const ids of selections){
    const spell=fork(row,'spell',ids);
    assert.deepEqual(spell.activation,row.casting);
    assert.equal(spell.activation.material.catalogCostCP,500);
    assert.equal(spell.activation.material.checkQuantity,true);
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
