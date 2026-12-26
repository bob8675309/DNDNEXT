import assert from 'node:assert/strict';
import {concentrationDamageDC,resolveConcentrationDamageShadow} from './lib/concentrationCheckShadow.mjs';
import {startConcentrationShadow} from './lib/concentrationShadow.mjs';
const session=(caster,castId)=>({caster,castId,recipeFingerprint:'sha256:'+'1'.repeat(64),remaining:2});
const effect=(source,key,concentrationId)=>({source,bearer:'T',key,kind:'speedPenalty',amount:10,expiryActor:'source',phase:'end',remaining:2,...(concentrationId?{concentrationId}:{})});
const independent=effect('A','independent');
const first=startConcentrationShadow({sessions:[],effects:[independent]},session('A','a'),[effect('A','bound-a','a')]).state;
const both=startConcentrationShadow(first,session('B','b'),[effect('B','bound-b','b')]).state;
const snapshot=JSON.stringify(both);
const event={ruleset:'dnd-2024',caster:'A',castId:'a',damage:21,saveBonus:0,rollMode:'normal'};
const resolve=(overrides,rolls,state=both)=>{
  let called=0;
  const result=resolveConcentrationDamageShadow(state,{...event,...overrides},()=>{
    assert(called<rolls.length,'unexpected draw');
    return rolls[called++];
  });
  assert.equal(called,rolls.length,'expected draw unused');
  return result;
};
for(const [damage,dc] of [[0,null],[1,10],[19,10],[20,10],[21,10],[22,11],[23,11],[59,29],[60,30],[61,30],[1000,30],[Number.MAX_SAFE_INTEGER,30]])
  assert.equal(concentrationDamageDC(damage),dc);
for(const bad of [-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'20',null])
  assert.throws(()=>concentrationDamageDC(bad));
const maintained=resolve({},[10]);
assert.equal(maintained.status,'maintained');assert.equal(maintained.check.dc,10);
assert.deepEqual(maintained.state,both);
const failed=resolve({},[9]);
assert.equal(failed.status,'ended');assert.deepEqual(failed.removed,[effect('A','bound-a','a')]);
assert.deepEqual(failed.state.effects,[independent,effect('B','bound-b','b')]);
assert.equal(failed.state.sessions[0].castId,'b');
assert.equal(resolve({damage:60,saveBonus:10},[20]).status,'maintained');
assert.equal(resolve({damage:60,saveBonus:9},[20]).status,'ended'); // natural 20 is not automatic
assert.equal(resolve({saveBonus:9},[1]).status,'maintained'); // natural 1 is not automatic
assert.equal(resolve({rollMode:'advantage'},[4,12]).check.kept,12);
assert.equal(resolve({rollMode:'disadvantage'},[12,4]).check.kept,4);
assert.equal(resolve({damage:0},[]).status,'no-damage');
assert.equal(resolve({castId:'old'},[]).status,'stale');
assert.equal(resolve({},[],failed.state).status,'stale');
assert.equal(resolve({damage:21},[10],maintained.state).status,'maintained'); // separately resolved damage event
for(const overrides of [{caster:'B'},{damage:-1},{rollMode:'both'},{saveBonus:101},{saveBonus:0.5},{ruleset:'dnd-2014'},{passed:true},{castId:''}]){
  assert.throws(()=>resolveConcentrationDamageShadow(both,{...event,...overrides},()=>assert.fail('invalid event drew dice')),
    e=>e instanceof assert.AssertionError && e.message!=='invalid event drew dice');
}
for(const bad of [0,21,1.5,'12',undefined])
  assert.throws(()=>resolveConcentrationDamageShadow(both,event,()=>bad),/invalid controlled/);
assert.equal(JSON.stringify(both),snapshot);
console.log('PASS D&D 2024 concentration check: DC floor, rounding, ceiling, controlled d20, modifiers and resolved advantage/disadvantage');
console.log('PASS concentration damage check: cast-scoped failure, zero/stale no-roll, invalid/foreign pre-roll denial and immutable input');
