import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {previewCreatorEffect as preview} from '../utils/spellRecipes/previewCreatorEffect.mjs';
const {spells}=JSON.parse(readFileSync(new URL('./data/spell_mechanics_coverage.json',import.meta.url)));
for (const [name,group] of [['grasping-vine','M17'],['ray-of-sickness','M17'],['produce-flame','M23'],['starry-wisp','M23']])
  assert.ok(spells.some(s=>s.key===name+'|XPHB' && s.mechanics.includes(group)));
for(const kind of ['spell','item']){
  const source=Object.freeze({kind,id:'synthetic'});
  for(const condition of ['poisoned','restrained']){
    const effect=Object.freeze({kind:'condition',condition});
    assert.equal(preview(source,effect).status,'needs-immunity-check');
    assert.equal(preview(source,effect,{immuneConditions:[condition]}).status,'immune');
    assert.equal(preview(source,effect,{immuneConditions:[]}).status,'eligible');
    for(const bad of [null,'',new Array(1),['unreviewed']])
      assert.throws(()=>preview(source,effect,{immuneConditions:bad}));
  }
  const light={kind:'light',brightFeet:10,additionalDimFeet:20};
  assert.deepEqual(preview(source,light),{source,kind:'light',brightFeet:10,outerFeet:30,previewOnly:true});
  assert.equal(preview(source,{kind:'reveal'}).status,'needs-visibility-review');
  for(const bad of [-1,0.5,Infinity,NaN,999,'20',null])
    assert.throws(()=>preview(source,{...light,brightFeet:bad}));
  for(const bad of [{...light,reveal:true},{kind:'reveal',targetId:'secret'},{kind:'condition',condition:'other'},{}])
    assert.throws(()=>preview(source,bad));
}
console.log('PASS shared spell/item preview for M17 and M23, four catalog references, no execution');
