import assert from 'node:assert/strict';
import {plans} from './spellPlans.mjs';
import {analyze,fork} from './spellDrafts.mjs';
import {vitalityReport,vitalityRole} from './auditVitality.mjs';

const before=structuredClone(plans);
const report=vitalityReport();
assert.equal(report.filter(r=>r.flagged).length,68);
assert.equal(report.length,93);
assert.equal(report.filter(r=>r.role==='temporaryHP').length,26);
assert.equal(report.filter(r=>r.role==='reserveDice').length,22);
const keys=[...new Set(report.map(r=>r.key))];
assert.equal(keys.length,80);
const rows=analyze(keys.map(spell_key=>{
  const [slug,source]=spell_key.split('|');
  return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
for(const {key,index,role,operation,when} of report){
  assert.notEqual(role,'review',key);
  for(const kind of ['item','potion']){
    const d=fork(rows.find(r=>r.key===key),kind);
    const b=d.blocks.find(b=>b.index===index);
    assert.deepEqual([b.operation,b.when,b.params],[operation,when,plans[key][index][2]]);
    assert.notEqual(b.params,plans[key][index][2]);
    assert.equal(vitalityRole([b.operation,b.when,b.params]),role);
  }
}
function params(slug,role){
  const matches=report.filter(r=>r.key.startsWith(slug+'|')&&r.role===role);
  assert.equal(matches.length,1,slug);
  const [{key,index}]=matches;
  return plans[key][index][2];
}
for(const slug of ['burst-forth','sanguine-fusillade'])
  assert.equal(params(slug,'casterDice').requiredHPDice,7);
assert.equal(params('sanguine-fusillade','reuseSpentDice').count,7);
assert.equal(params('wither-and-bloom','targetDice').optional,true);
assert.equal(params('simbuls-synostodweomer','targetDice').spendTargetHPDice,'slot level');
assert.equal(params('theft-of-vitae','casterDice').spendHitDice,1);
assert.equal(params('theft-of-vitae','casterDice').extraHitDicePerSlot,0);
assert.equal(params('theft-of-vitae','temporaryHP').extraCapPerSlotAbove2,10);
const pool=params('circle-of-scarlet','temporaryHP');
assert.equal(pool.perFailedSave*3,30);
assert.equal(pool.grant,'one pool per cast');
assert.equal(pool.existing,'keep or replace');
for(const slug of ['sleep','color-spray'])assert.equal(params(slug,'effectBudget').spend,'current HP if affordable');
assert.equal(params('phoenix-flames','sacrifice').death,true);
assert.deepEqual(plans,before);
console.log('Vitality review passed for 93 cards and 186 transfers');
