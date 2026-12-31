import assert from 'node:assert/strict';
import {slotReport,slotReview} from './auditSlotPayments.mjs';
import {plans} from './spellPlans.mjs';

const before=structuredClone(plans);
const rows=slotReport();
assert.deepEqual(plans,before);
assert.equal(rows.length,49);
assert.equal(new Set(rows.map(r=>r.key)).size,45);
assert.equal(rows.filter(r=>r.expiry).length,12);
assert.equal(rows.filter(r=>r.signals.join()==='scaling').length,38);
const cases={
  'antimagic-field|PHB':[1,'alreadySpent'],
  'counterspell|XPHB':[1,'preserveInterruptedSlot'],
  'glyph-of-warding|PHB':[4,'prepaid'],
  'glyph-of-warding|XPHB':[4,'prepaid'],
  'seal-spellcasting|GRIMHOLLOWPG24':[1,'scaling','spentOnFailure'],
  'simbuls-synostodweomer|FRHOF':[1,'targetHitDice'],
  'weave-numen|GRIMHOLLOWPG24':[2,'effectiveLevel'],
  'dirge|FRHOF':[2,'secondaryCaster'],
  'songals-elemental-suffusion|FRHOF':[2,'secondaryCaster'],
  'doomtide|FRHOF':[3,'secondaryCaster'],
  'spellfire-storm|FRHOF':[3,'secondaryCaster']
};
for(const [key,[index,...signals]] of Object.entries(cases))
  assert.deepEqual(rows.find(r=>r.key===key&&r.index===index)?.signals,signals,key);
for(const [slug,min] of [['dirge',4],['songals-elemental-suffusion',2],['doomtide',3],['spellfire-storm',3]]){
  const key=slug+'|FRHOF';
  const p=plans[key][cases[key][0]][2];
  assert.equal(p.minimumSlotEach??p.minimumSlotEachSecondary??p.eachSecondaryMustSpendSlotAtLeast,min);
}
for(const params of [{spendSlot:true},{paidUpFront:false,maxLevel:'glyph slot'},
  {failIfMissingSlot:true},{minimumSlotEach:0},{nested:{futureSlotCost:1},perHigherSlot:2}])
  assert.ok(slotReview(['circle','cast',params]).includes('review'));
console.log('Slot payment checks passed',rows.length,'cards');
