import assert from 'node:assert/strict';
import {previewMaterials} from './previewMaterials.mjs';
const spell={components:['v','s','m'],materialReview:true,material:{consumption:'consumed'}};
const priced=(amount,unit='gp')=>({...spell,material:{...spell.material,listedAmounts:[{amount,unit}]}});
for(const ordinary of [false,true])for(const expensive of [false,true]){
  const policy={ordinary,expensive};
  for(const [activation,required] of [[spell,ordinary],[priced(0),ordinary],[priced(99),ordinary],
    [priced(100),ordinary],[priced(101),expensive],[priced(10001,'cp'),expensive],
    [priced(1000,'sp'),ordinary],[priced(201,'ep'),expensive],[priced(10,'pp'),ordinary],
    [{...spell,material:{...spell.material,catalogCostCP:10001}},expensive]]){
    const original=structuredClone(activation);
    const view=previewMaterials(activation,policy);
    assert.equal(view.status,required?'required':'waived');
    assert.deepEqual(view.effectiveComponents,required?['v','s','m']:['v','s']);
    assert.deepEqual(activation,original);
  }
}
const mixed=priced(250);
mixed.material.listedAmounts.push({amount:50,unit:'gp'});
mixed.material.checkQuantity=true;
const view=previewMaterials(mixed);
assert.equal(view.status,'partial');
assert.deepEqual(view.prices.map(p=>p.required),[true,false]);
assert.equal(view.checkQuantity,true);
assert.deepEqual(view.effectiveComponents,spell.components);
assert.equal(previewMaterials({components:['s']}).status,'none');
assert.equal(previewMaterials({...spell,material:{...spell.material,checkSource:true}}).status,'review');
for(const bad of [null,{}, {components:['m']},priced(-1),priced('100'),priced(2,'toString'),
  priced(Number.MAX_SAFE_INTEGER),{...spell,components:['v']}])
  assert.equal(previewMaterials(bad).status,'review');
console.log('Material policy checks passed');
