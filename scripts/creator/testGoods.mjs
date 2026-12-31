import assert from 'node:assert/strict';
import {goodsReport,goodsRole} from './auditGoods.mjs';
import {plans} from './spellPlans.mjs';
import {fork,analyze} from './spellDrafts.mjs';

const before=structuredClone(plans);
const report=goodsReport();
const expected={
  perShot:['cordon-of-arrows'],perDraw:['flame-arrows'],finalCast:['forbiddance'],
  curePerCaster:['curse-of-damned-aging','curse-of-foul-blight','curse-of-ravenous-hunger'],
  negotiatedService:['planar-ally'],mealCompletion:['heroes-feast'],circleMaterial:['spellfire-storm'],
  reactionMaterialAndDice:['steal-immortality'],transformationInput:['create-spelljamming-helm'],
  corpseInput:['consume-mind'],bodySacrifice:['phoenix-flames'],output:['extract-iron'],
  action:['alter-self','detect-magic','magic-jar'],targetBudget:['animate-objects'],
  movementExemption:['overgrow'],formChange:['little-death']
};
assert.equal(new Set(report.map(r=>r.key)).size,27);
assert.equal(report.length,27);
const rows=analyze(report.map(({key})=>{
  const [slug,source]=key.split('|');
  return {slug,source,spell_key:key,name:slug,description:'Synthetic.',components_m:true,
    material_component:{text:'Synthetic token worth 200 GP'}};
}));
for(const {key,index,role,when} of report){
  assert.ok(expected[role]?.includes(key.split('|')[0]),key);
  for(const kind of ['item','potion']){
    const d=fork(rows.find(r=>r.key===key),kind);
    assert.equal(d.activation.material,undefined);
    const card=d.blocks.find(b=>b.index===index);
    assert.equal(card.when,when);
    assert.deepEqual(card.params,plans[key][index][2]);
    assert.equal(goodsRole([card.operation,card.when,card.params]),role);
  }
}
for(const slug of ['cordon-of-arrows','forbiddance','heroes-feast','planar-ally'])
  for(const source of ['PHB','XPHB'])assert.ok(report.some(r=>r.key===slug+'|'+source));
assert.equal(goodsRole(['extend','same place daily',{days:30,consumeMaterials:'every cast'}]),'review');
assert.equal(goodsRole(['consume','on hit',{pieces:1,endWhenEmpty:true}]),'review');
assert.equal(goodsRole(['staged effect','failed save only',{lifecycle:{cure:{componentsPerCaster:1}}}]),'review');
assert.deepEqual(plans,before);
console.log('Goods review passed for 27 cards and 54 transfers');
