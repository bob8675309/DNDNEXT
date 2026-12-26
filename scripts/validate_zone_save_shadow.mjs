import assert from 'node:assert/strict';
import {resolveZoneSave} from './lib/zoneSaveShadow.mjs';
import {initLingeringZoneConditions,applyLingeringZoneEvent,projectLingeringFlags} from './lib/lingeringZoneConditionShadow.mjs';
import {startConcentrationShadow,concentrationEventShadow} from './lib/concentrationShadow.mjs';
const fp='sha256:'+'a'.repeat(64);
const conc=startConcentrationShadow({sessions:[],effects:[]},{caster:'A',castId:'a',recipeFingerprint:fp,remaining:5},[]).state;
const ended=concentrationEventShadow(conc,{caster:'A',castId:'a',kind:'dead'}).state;
const actors=[{id:'A',q:0,r:0,eligible:true},{id:'B',q:1,r:0,eligible:true},{id:'C',q:1,r:-1,eligible:true},{id:'H',q:0,r:1,eligible:false}];
const identity={zoneId:'z',caster:'A',castId:'a',recipeFingerprint:fp};
const zone={...identity,origin:{q:0,r:0},radiusFeet:5,maxMembers:3,remaining:2,concentration:true,excluded:['A'],triggers:['create','enter','start'],repeat:'once-per-turn'};
const spec={ability:'wis',dc:14};
const base={...identity,conditions:[],damage:null,conditionSave:spec};
const effect={...identity,condition:'restrained',duration:2,phase:'end',refresh:'refresh',zoneEnd:'remove',recovery:{ability:'str',dc:12}};
const save=(actor,over={})=>({zoneId:'z',actor,ability:'wis',mode:'normal',faces:[13],bonus:0,...over});
const recovery=(over={})=>({zoneId:'z',castId:'a',actor:'B',condition:'restrained',ability:'str',mode:'normal',faces:[12],bonus:0,...over});
const run=(s,event,rec={},p=null,r=[],c=conc)=>applyLingeringZoneEvent(s,{sequence:s.recurring.area.sequence+1,...event},c,{recurring:{policy:null,saves:[],damageRolls:[],...rec},lingeringPolicy:p,recoverySaves:r});
const initial=run(initLingeringZoneConditions(8,actors),{kind:'start-turn',actor:'A'}).state;
const initialText=JSON.stringify(initial);
const rows=[save('C',{mode:'advantage',faces:[1,14]}),save('B',{mode:'disadvantage',faces:[20,13]})];
const create=(rec={},p=effect)=>run(initial,{kind:'create-zone',zone},{policy:base,saves:rows,...rec},p);
const created=create();
assert.deepEqual(created.resolvedSaves.map(x=>[x.actor,x.save.kept,x.save.passed]),[['B',13,false],['C',14,true]]);
assert.deepEqual(created.damage,[]);
assert.deepEqual(created.whileInside,[]);
assert.deepEqual(created.flags.map(f=>f.actor),['B']);
assert.equal(created.applied[0].grant.remaining,2);
const out=run(created.state,{kind:'move',actor:'B',to:{q:2,r:0}}).state;
assert.equal(projectLingeringFlags(out).length,1);
const returned=run(out,{kind:'move',actor:'B',to:{q:1,r:0}});
assert.equal(returned.resolvedSaves.length,0); // same turn suppresses repeat
let s=run(returned.state,{kind:'end-turn',actor:'A'}).state;
const next=run(s,{kind:'start-turn',actor:'B'},{saves:[save('B',{faces:[14]})]});
assert.equal(next.resolvedSaves[0].save.passed,true);
assert.equal(next.applied.length,0); // success does not grant or refresh
const recovered=run(next.state,{kind:'end-turn',actor:'B'},{},null,[recovery()]);
assert.equal(recovered.removals[0].reason,'recovery-save');
assert.equal(recovered.flags.length,0);
assert.equal(run(created.state,{kind:'sync'},{},null,[],ended).flags.length,0);
const allPass=create({saves:[save('B',{faces:[14]}),save('C',{faces:[15]})]});
assert.equal(allPass.flags.length,0);assert.equal(allPass.resolvedSaves.length,2);
for(const bad of [
  {saves:[save('B')]},{saves:[save('B'),save('B')]},{saves:[save('B'),save('H')]},
  {saves:[save('B'),save('C',{ability:'dex'})]},{saves:[save('B'),save('C',{faces:[0]})]},
  {saves:[save('B'),save('C',{bonus:101})]},{damageRolls:[{zoneId:'z',actor:null,faces:[1]}]},
  {policy:{...base,conditionSave:{ability:'wis',dc:0}}},{policy:{...base,conditions:['restrained']}},
  {policy:{...base,damage:{type:'fire',quantity:1,sides:6,scope:'per-zone-event',save:{ability:'wis',dc:14,success:'half'}}}}
])assert.throws(()=>create(bad));
assert.throws(()=>create({},null));
assert.equal(JSON.stringify(initial),initialText);
const corrupt=structuredClone(created.state);corrupt.policies=[];corrupt.lingering=[];
assert.throws(()=>projectLingeringFlags(corrupt));
assert.equal(resolveZoneSave(spec,{ability:'wis',mode:'normal',faces:[1],bonus:13}).passed,true); // save does not auto-fail
assert.equal(resolveZoneSave(spec,{ability:'wis',mode:'normal',faces:[20],bonus:-7}).passed,false); // save does not auto-succeed
const damage={...identity,conditions:[],damage:{type:'cold',quantity:1,sides:6,scope:'per-target-event',save:{ability:'wis',dc:14,success:'none'}}};
const mixed=create({policy:damage,saves:[save('B'),save('C',{faces:[14]})],damageRolls:[{zoneId:'z',actor:'B',faces:[5]}]});
assert.deepEqual(mixed.damage.map(d=>[d.actor,d.amount]),[['B',5],['C',0]]);
assert.deepEqual(mixed.resolvedSaves.map(d=>[d.actor,d.save.passed]),[['B',false],['C',true]]);
assert.deepEqual(mixed.flags.map(f=>f.actor),['B']);
// Separate save-only and damage zones affect the same bearer on one turn.
// The actor identity alone cannot consume or overwrite the other zone's save.
const z2={...zone,zoneId:'z2',castId:'b',caster:'C',concentration:false,triggers:['start']};
const d2={...damage,zoneId:'z2',castId:'b',caster:'C'};
const two=run(created.state,{kind:'create-zone',zone:z2},{policy:d2}).state;
const end=run(two,{kind:'end-turn',actor:'A'}).state;
const s2=save('B',{zoneId:'z2',faces:[14]});
const combined=run(end,{kind:'start-turn',actor:'B'},{saves:[s2,save('B')]});
assert.deepEqual(combined.resolvedSaves.map(x=>[x.zoneId,x.save.passed]),[['z',false],['z2',true]]);
assert.deepEqual(combined.damage.map(x=>[x.zoneId,x.amount]),[['z2',0]]);
assert.equal(combined.applied[0].status,'refreshed');
assert.throws(()=>run(end,{kind:'start-turn',actor:'B'},{saves:[save('B'),save('B')]}));
console.log('PASS condition-only zones: exact candidate saves, no damage rolls, failed-only grants, recovery, movement and trigger suppression');
console.log('PASS shared zone save: controlled modifiers, no natural-roll auto result, original damage outcomes, malformed and ambiguous policy denial');
