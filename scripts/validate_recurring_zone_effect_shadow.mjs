import assert from 'node:assert/strict';
import {initRecurringZoneEffects,applyRecurringZoneEvent,projectZoneGrants} from './lib/recurringZoneEffectShadow.mjs';
import {startConcentrationShadow,concentrationEventShadow} from './lib/concentrationShadow.mjs';
const fp='sha256:'+'a'.repeat(64);
const session=(caster,castId)=>({caster,castId,recipeFingerprint:fp,remaining:3});
const a=startConcentrationShadow({sessions:[],effects:[]},session('A','a'),[]).state;
const both=startConcentrationShadow(a,session('B','b'),[]).state;
const actors=[{id:'A',q:0,r:0,eligible:true},{id:'B',q:1,r:0,eligible:true},{id:'T',q:1,r:-1,eligible:true},{id:'H',q:0,r:1,eligible:false}];
const zone=(over={})=>({zoneId:'za',caster:'A',castId:'a',recipeFingerprint:fp,origin:{q:0,r:0},radiusFeet:5,maxMembers:4,remaining:2,concentration:true,excluded:['A'],triggers:['create','enter','start'],repeat:'once-per-turn',...over});
const policy=(z,over={})=>({zoneId:z.zoneId,caster:z.caster,castId:z.castId,recipeFingerprint:z.recipeFingerprint,conditions:['restrained'],damage:{type:'fire',quantity:2,sides:6,scope:'per-zone-event',save:{ability:'dex',dc:14,success:'half'}},...over});
const save=(zoneId,actor,over={})=>({zoneId,actor,ability:'dex',mode:'normal',faces:[13],bonus:0,...over});
const roll=(zoneId,actor,faces=[3,4])=>({zoneId,actor,faces});
const run=(state,event,inputs={},conc=both)=>applyRecurringZoneEvent(state,{sequence:state.area.sequence+1,...event},conc,{policy:null,saves:[],damageRolls:[],...inputs});
const empty=initRecurringZoneEffects(8,actors);
const started=run(empty,{kind:'start-turn',actor:'A'}).state;
const z=zone(),p=policy(z);
const initialSnapshot=JSON.stringify(started);
const born=run(started,{kind:'create-zone',zone:z},{policy:p,saves:[save('za','B'),save('za','T',{faces:[14]})],damageRolls:[roll('za',null)]});
assert.deepEqual(born.damage.map(r=>[r.actor,r.amount,r.raw]),[['B',7,7],['T',3,7]]);
assert.deepEqual(born.addedGrants.map(g=>g.actor),['B','T']);
assert.equal(JSON.stringify(started),initialSnapshot);
const independent=zone({zoneId:'zb',caster:'B',castId:'b',concentration:false,excluded:['B'],triggers:['enter']});
const ib=run(born.state,{kind:'create-zone',zone:independent},{policy:policy(independent,{damage:null})});
assert.equal(ib.damage.length,0);assert.deepEqual(ib.addedGrants.map(g=>g.actor),['A','T']);
assert.equal(ib.grants.filter(g=>g.actor==='T').length,2);
const outside=run(ib.state,{kind:'move',actor:'T',to:{q:2,r:-1}});
assert.deepEqual(outside.removedGrants.map(g=>g.zoneId),['za','zb']);
const reenter=run(outside.state,{kind:'move',actor:'T',to:{q:1,r:-1}});
assert.equal(reenter.damage.length,0); // once-per-turn damage already triggered at creation
assert.equal(reenter.addedGrants.length,2); // membership grants must return independently of trigger suppression
const ended=concentrationEventShadow(both,{caster:'A',castId:'a',kind:'dead'}).state;
const lost=run(reenter.state,{kind:'sync'},{},ended);
assert.deepEqual(lost.removedZones,[{zoneId:'za',reason:'concentration-ended'}]);
assert.deepEqual(lost.removedGrants.map(g=>g.zoneId),['za','za']);
assert.equal(lost.grants.filter(g=>g.actor==='T'&&g.condition==='restrained').length,1);
const tick=run(lost.state,{kind:'tick-zone',zoneId:'zb',caster:'B',castId:'b'},{},ended);
const expire=run(tick.state,{kind:'tick-zone',zoneId:'zb',caster:'B',castId:'b'},{},ended);
assert.deepEqual(expire.removedGrants.map(g=>g.zoneId),['zb','zb']);
assert.equal(projectZoneGrants(expire.state).length,0);
const per=zone({zoneId:'per'});
const perPolicy=policy(per,{damage:{type:'cold',quantity:2,sides:6,scope:'per-target-event',save:{ability:'dex',dc:14,success:'none'}},conditions:[]});
const separate=run(started,{kind:'create-zone',zone:per},{policy:perPolicy,saves:[save('per','B',{mode:'advantage',faces:[1,14]}),save('per','T',{mode:'disadvantage',faces:[20,13]})],damageRolls:[roll('per','T',[6,5])]});
assert.deepEqual(separate.damage.map(r=>[r.actor,r.amount,r.raw]),[['B',0,null],['T',11,11]]);
const bothFail=run(started,{kind:'create-zone',zone:per},{policy:perPolicy,saves:[save('per','B'),save('per','T')],damageRolls:[roll('per','B',[1,1]),roll('per','T',[6,6])]});
assert.deepEqual(bothFail.damage.map(r=>r.amount),[2,12]);
const noSave=policy(per,{damage:{...perPolicy.damage,save:null},conditions:[]});
assert.deepEqual(run(started,{kind:'create-zone',zone:per},{policy:noSave,damageRolls:[roll('per','B',[1,1]),roll('per','T',[2,2])]}).damage.map(r=>r.amount),[2,4]);
const allSave=run(started,{kind:'create-zone',zone:per},{policy:perPolicy,saves:[save('per','B',{faces:[14]}),save('per','T',{faces:[14]})]});
assert.deepEqual(allSave.damage.map(r=>r.amount),[0,0]);
const valid={policy:p,saves:[save('za','B'),save('za','T')],damageRolls:[roll('za',null)]};
for(const overrides of [
 {policy:{...p,castId:'foreign'}},{policy:{...p,conditions:['unknown']}},{policy:{...p,damage:{...p.damage,scope:'once-per-cast'}}},
 {saves:[save('za','B')]},{saves:[save('za','B'),save('za','B')]},{saves:[save('za','B'),save('za','H')]},
 {saves:[save('za','B',{ability:'wis'}),save('za','T')]},{saves:[save('za','B',{faces:[21]}),save('za','T')]},
 {damageRolls:[]},{damageRolls:[roll('za','T')]},{damageRolls:[roll('za',null,[7,2])]},
 {damageRolls:[roll('za',null),roll('za',null)]}
])assert.throws(()=>run(started,{kind:'create-zone',zone:z},{...valid,...overrides}));
assert.equal(JSON.stringify(started),initialSnapshot);
assert.throws(()=>run(born.state,{kind:'sync'},{policy:p}),/unexpected policy/);
assert.throws(()=>applyRecurringZoneEvent(born.state,{kind:'sync',sequence:born.state.area.sequence},both,{policy:null,saves:[],damageRolls:[]}),/out-of-order/);
const next=run(born.state,{kind:'end-turn',actor:'A'}).state;
const repeat=run(next,{kind:'start-turn',actor:'B'},{saves:[save('za','B')],damageRolls:[roll('za',null,[1,2])]});
assert.deepEqual(repeat.damage.map(r=>r.amount),[3]); // new event must roll again, no cast-wide reuse
console.log('PASS recurring zone effect: candidate-bound saves, shared/independent rolls, full/half/zero results, no-save and fresh event scopes');
console.log('PASS recurring zone effect: exact per-zone membership grants, overlapping source cleanup, expiry/concentration removal, input/sequence denial and atomic projection');
