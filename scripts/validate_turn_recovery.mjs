import assert from 'node:assert/strict';
import {recover,startDecision,attackBudget} from './lib/turnRecoveryShadow.mjs';
const ready={phase:'ready',body:{id:'P',hp:5,maxHp:10,tempHp:0,defeated:false},success:0,failure:0};
const damage=(amount,critical=false)=>({kind:'damage',amount,critical,damageType:'force',
 mitigation:{damageType:'force',resistant:false,equipmentResistance:false,immune:false,vulnerable:false,flatReduction:0}});
const down=recover(ready,damage(5,true));
assert.equal(startDecision(down),'death-save');assert.equal(down.failure,0);
const roll=(s,face)=>recover(s,{kind:'save',face});
const stable=[10,9,12,18].reduce(roll,down);
assert.equal(startDecision(stable),'skip-stable');assert.equal(stable.failure,0);
assert.deepEqual(recover(roll(down,1),{kind:'stabilized'}),stable);
assert.throws(()=>roll(stable,10));
assert.equal(recover(stable,damage(1,true)).failure,2);
assert.equal(recover(stable,damage(0)).phase,'stable');
const dead=roll(roll(down,1),9);
assert.equal(startDecision(dead),'skip-dead');
assert.throws(()=>recover(dead,{kind:'heal',amount:5}));
assert.equal(recover(ready,damage(15)).phase,'dead');
assert.equal(recover(ready,damage(14)).phase,'dying');
assert.equal(recover(down,damage(10)).phase,'dead');
assert.equal(roll(roll(down,1),20).body.hp,1);
assert.equal(recover(stable,{kind:'heal',amount:0}).phase,'stable');
assert.equal(recover(stable,{kind:'heal',amount:1}).phase,'ready');
const block={source:'S',bearer:'P',key:'deny',kind:'healingBlock',expiryActor:'source',phase:'start',remaining:1};
assert.deepEqual(recover(down,{kind:'heal',amount:5},[block]),down);
for(const face of [0,21,2.5,null])assert.throws(()=>roll(down,face));
console.log('PASS recovery saves, stabilization, critical and massive damage, healing denial and recovery');
const scope={actor:'P',epoch:1,limit:2};
const a={actor:'P',epoch:1,kind:'attack-action',request:'a',item:'blade',target:'T',hit:false};
const b={...a,request:'b',target:'U',hit:true};
assert.deepEqual(attackBudget(scope,[a,a]),{spentAction:true,remaining:1});
assert.equal(attackBudget(scope,[a,b]).remaining,0);
for(const change of [{target:'U'},{epoch:2},{actor:'Q'},{kind:'reaction'},{kind:'bonus'}])
 assert.throws(()=>attackBudget(scope,[a,{...a,...change}]));
assert.throws(()=>attackBudget(scope,[a,b,{...b,request:'c'}]));
assert.throws(()=>attackBudget({...scope,limit:1},[a,b]));
console.log('PASS earned attack budget, miss and replay, changed target, wrong actor, stale turn, reaction and bonus isolation');

import {zeroHpPolicy,rosterDecision} from './lib/turnRecoveryShadow.mjs';
const ordinary=Object.freeze({player:false,companion:false,named:false,important:false,
  hostile:true,boss:false,legendary:false,summoned:false});
for(const key of ['player','companion','named','important']) {
  const p={...ordinary,[key]:true};
  assert.equal(rosterDecision(down,p),'death-save');
  assert.equal(rosterDecision(down,p,'defeated'),'skip-defeated');
}
for(const key of ['boss','legendary']){
  const p={...ordinary,[key]:true,named:true};
  assert.equal(rosterDecision(down,p),'dm-review');
  assert.equal(rosterDecision(down,p,'death-saves'),'death-save');
}
assert.equal(rosterDecision(down,ordinary),'skip-defeated');
assert.equal(rosterDecision(down,{...ordinary,important:true}),'death-save');
assert.equal(rosterDecision(down,{...ordinary,hostile:false}),'dm-review');
const summon={...ordinary,companion:true,summoned:true};
assert.equal(rosterDecision(down,summon),'summoning-rules');
assert.equal(rosterDecision(down,summon,'death-saves'),'death-save');
assert.equal(rosterDecision(ready,ordinary,'defeated'),'regular-turn');
assert.equal(rosterDecision(dead,ordinary,'death-saves'),'skip-dead');
assert.equal(rosterDecision(stable,ordinary,'death-saves'),'skip-stable');
assert.equal(rosterDecision(roll(down,20),ordinary),'regular-turn');
assert.throws(()=>zeroHpPolicy({...ordinary,important:'false'}));
assert.throws(()=>zeroHpPolicy({...ordinary,controller:'GM'}));
assert.throws(()=>zeroHpPolicy(ordinary,'resurrect'));
console.log('PASS zero HP defaults, promotion, summon and boss precedence, override and recovery boundaries');
