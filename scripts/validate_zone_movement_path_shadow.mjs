import assert from 'node:assert/strict';
import {initLingeringZoneConditions,applyLingeringZoneEvent} from './lib/lingeringZoneConditionShadow.mjs';
import {projectZoneMovementPath} from './lib/zoneMovementPathShadow.mjs';
import {startConcentrationShadow,concentrationEventShadow} from './lib/concentrationShadow.mjs';
const fp='sha256:'+'a'.repeat(64);
const conc=startConcentrationShadow({sessions:[],effects:[]},{caster:'A',castId:'a',recipeFingerprint:fp,remaining:5},[]).state;
const dead=concentrationEventShadow(conc,{caster:'A',castId:'a',kind:'dead'}).state;
const actors=[{id:'A',q:0,r:0,eligible:true},{id:'B',q:-2,r:0,eligible:true},{id:'T',q:2,r:0,eligible:true},{id:'H',q:1,r:0,eligible:false}];
const identity={zoneId:'z',caster:'A',castId:'a',recipeFingerprint:fp};
const zone=(over={})=>({...identity,origin:{q:0,r:0},radiusFeet:5,maxMembers:4,remaining:3,concentration:true,excluded:['A'],triggers:['enter'],repeat:'each-event',...over});
const policy={...identity,conditions:[],damage:{type:'fire',quantity:1,sides:6,scope:'per-target-event',save:{ability:'wis',dc:14,success:'half'}}};
const linger={...identity,condition:'restrained',duration:3,phase:'end',refresh:'refresh',zoneEnd:'remove',recovery:null};
const run=(s,e,rec={},p=null,c=conc)=>applyLingeringZoneEvent(s,{sequence:s.recurring.area.sequence+1,...e},c,{recurring:{policy:null,saves:[],damageRolls:[],...rec},lingeringPolicy:p,recoverySaves:[]});
const started=run(initLingeringZoneConditions(8,actors),{kind:'start-turn',actor:'A'}).state;
const create=(repeat='each-event')=>run(started,{kind:'create-zone',zone:zone({repeat})},{policy},linger).state;
const turn=(s,actor,kind)=>run(s,{kind,actor}).state;
const bearerTurn=s=>turn(turn(s,'A','end-turn'),'B','start-turn');
const step=(q,saves=[],damageRolls=[])=>({to:{q,r:0},saves,damageRolls});
const hit=(q,face=13,d=5,zoneId='z',actor='B')=>step(q,[{zoneId,actor,ability:'wis',mode:'normal',faces:[face],bonus:0}],[{zoneId,actor,faces:[d]}]);
const request=(s,steps,over={})=>({kind:'actor-path',sequence:s.recurring.area.sequence+1,actor:'B',mode:'voluntary',steps,...over});
const route=(s,steps,over={},c=conc)=>projectZoneMovementPath(s,request(s,steps,over),c);
const before=bearerTurn(create());
const snap=JSON.stringify(before);
const wire=request(before,[hit(-1),step(0),step(1),step(2),hit(1,14,6),step(2)]);
const projected=projectZoneMovementPath(before,wire,conc);
assert.equal(projected.candidateCount,2);
assert.deepEqual(projected.steps.map(x=>x.damage.map(d=>d.amount)),[[5],[],[],[],[3],[]]);
assert.deepEqual(projected.steps.flatMap(x=>x.candidates).map(x=>[x.actor,x.trigger]),[['B','enter'],['B','enter']]);
assert.equal(projected.state.recurring.area.actors.find(a=>a.id==='B').q,2); // ended outside, still crossed and hit
assert.equal(projected.state.lingering.length,1);
assert.equal(projected.steps[4].applied.length,0); // success not refresh
assert.equal(projected.state.recurring.area.sequence,before.recurring.area.sequence+wire.steps.length);
assert.equal(JSON.stringify(before),snap);
let manual=before;
for(const x of wire.steps)manual=run(manual,{kind:'move',actor:'B',to:x.to},{saves:x.saves,damageRolls:x.damageRolls}).state;
assert.deepEqual(manual,projected.state);
assert.throws(()=>projectZoneMovementPath(projected.state,wire,conc),/out-of-order/);
for(const repeat of ['once-per-turn','once-per-zone-lifetime']){
  let s=bearerTurn(create(repeat));
  const first=route(s,[hit(-1,14),step(-2),step(-1),step(-2)]);
  assert.equal(first.candidateCount,1); // successful save consumes the trigger allowance too
  assert.equal(first.state.lingering.length,0);
  s=turn(first.state,'B','end-turn');s=turn(s,'B','start-turn');
  const second=route(s,[repeat==='once-per-turn'?hit(-1):step(-1)]);
  assert.equal(second.candidateCount,repeat==='once-per-turn'?1:0);
  assert.equal(second.state.lingering.length,repeat==='once-per-turn'?1:0);
}
const forced=create();
assert.throws(()=>route(forced,[hit(-1)]),/voluntary path/);
assert.equal(route(forced,[hit(-1)],{mode:'forced'}).candidateCount,1);
assert.throws(()=>route(forced,[hit(-1)],{mode:'teleport'}),/unsupported movement mode/);
assert.throws(()=>route(before,[hit(-1),step(1)]),/adjacent/);
assert.throws(()=>route(before,[hit(-1),step(-1)]),/adjacent/);
assert.throws(()=>route(before,[hit(-1),step(0),step(1),step(2),step(1)]),/cardinality/); // late roll missing
assert.throws(()=>route(before,[step(-1),step(0)]),/cardinality/);
assert.throws(()=>route(before,[hit(-1),hit(0)]),/cardinality/); // extra late rolls
assert.throws(()=>route(before,[hit(-1),{...step(0),actor:'T'}]),/invalid path step/);
assert.throws(()=>route(before,[]),/step budget/);
assert.throws(()=>route(before,Array.from({length:33},()=>step(0))),/step budget/);
assert.equal(JSON.stringify(before),snap);
const noConc=route(before,[step(-1),step(0)],{},dead);
assert.equal(noConc.candidateCount,0);
assert.deepEqual(noConc.steps[0].removedZones,[{zoneId:'z',reason:'concentration-ended'}]);
assert.deepEqual(noConc.steps[1].removedZones,[]);
// Distinct zones of the same cast keep distinct allowances. This is not cast-wide deduplication.
const z2=zone({zoneId:'z2',repeat:'once-per-zone-lifetime'});
let two=create('once-per-zone-lifetime');
two=run(two,{kind:'create-zone',zone:z2},{policy:{...policy,zoneId:'z2'}}).state;
two=bearerTurn(two);
const both=route(two,[step(-1,[...hit(-1).saves,...hit(-1,13,5,'z2').saves],[...hit(-1).damageRolls,...hit(-1,13,5,'z2').damageRolls])]);
assert.deepEqual(both.steps[0].candidates.map(c=>c.zoneId),['z','z2']);
const movable=zone({motion:{kind:'movable'},triggers:['zone-enter'],repeat:'once-per-zone-lifetime'});
const m=run(started,{kind:'create-zone',zone:movable},{policy},linger).state;
const zonePath=(s,steps,over={})=>projectZoneMovementPath(s,{kind:'zone-path',sequence:s.recurring.area.sequence+1,zoneId:'z',caster:'A',castId:'a',steps,...over},conc);
const sweep=zonePath(m,[hit(1,13,4,'z','T'),step(0),step(1)]);
assert.deepEqual(sweep.steps.flatMap(x=>x.candidates).map(x=>[x.actor,x.trigger]),[['T','zone-enter']]);
assert.deepEqual(sweep.state.recurring.area.actors,m.recurring.area.actors);
assert.equal(sweep.state.lingering[0].actor,'T');
assert.throws(()=>zonePath(m,[step(1)],{caster:'B'}),/foreign/);
const attached=zone({motion:{kind:'attached',anchor:'A'},triggers:['zone-enter']});
const a=run(started,{kind:'create-zone',zone:attached},{policy},linger).state;
const anchored=route(a,[hit(1,13,4,'z','T'),step(2)],{actor:'A'});
assert.equal(anchored.candidateCount,1);
assert.deepEqual(anchored.state.recurring.area.zones[0].origin,{q:2,r:0});
assert.equal(anchored.state.recurring.area.actors.find(a=>a.id==='A').q,2);
// Cumulative candidate ceiling must reject a path even though each step fits.
const crowd=[{id:'A',q:0,r:0,eligible:true},...Array.from({length:16},(_,i)=>({id:'x'+i,q:i%2===0?-1:2,r:0,eligible:true}))];
let crowded=run(initLingeringZoneConditions(8,crowd),{kind:'start-turn',actor:'A'}).state;
crowded=run(crowded,{kind:'create-zone',zone:zone({motion:{kind:'movable'},triggers:['zone-enter','zone-exit'],maxMembers:17})},{policy:{...identity,conditions:['restrained'],damage:null}}).state;
assert.throws(()=>zonePath(crowded,Array.from({length:17},(_,i)=>step(i%2===0?1:0))),/candidate budget/);
let large=run(initLingeringZoneConditions(8,Array.from({length:128},(_,i)=>({id:i===0?'A':'p'+i,q:0,r:0,eligible:false}))),{kind:'start-turn',actor:'A'}).state;
for(const zoneId of ['z','z2'])large=run(large,{kind:'create-zone',zone:zone({zoneId,motion:{kind:'movable'}})},{policy:{...identity,zoneId,conditions:['restrained'],damage:null}}).state;
assert.throws(()=>zonePath(large,Array.from({length:9},(_,i)=>step(i%2===0?1:0))),/work budget/);
console.log('PASS movement path: exact ordered adjacent steps, crossing despite outside endpoint, voluntary/forced boundary, independent repeat scopes, replay and per-step resolution');
console.log('PASS movement path: moving/attached zones, cumulative geometry and candidate budgets, concentration cleanup, immutable late rejection, prior single-step parity');
