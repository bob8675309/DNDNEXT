import assert from 'node:assert/strict';
import {catalogue} from './masterCatalogue.mjs';
import {plans} from './spellPlans.mjs';
const a=catalogue();
assert.deepEqual(a.summary,{plans:1037,labels:552,cards:3576,unclassified:382,variants:78,alchemy:345,potions:34});
const seen=new Set();
for(const row of a.effects){
 assert.ok(row.uses.length);
 for(const u of row.uses){
  const id=JSON.stringify([u.key,u.index]);
  assert(!seen.has(id)); seen.add(id);
  const [op,time,params,deps=[]]=plans[u.key][u.index];
  assert.equal(row.label,op); assert.equal(u.timing,time);
  assert.deepEqual(u.dependencies,deps);
  for(const name of Object.keys(params??{})) assert(row.parameters.includes(name));
 }
}
assert.equal(seen.size,Object.values(plans).flat().length);
const byName=name=>a.variants.find(v=>v.name===name&&v.file==='magicvariants.json').rarityByValue;
assert.deepEqual(byName('+N'),{1:'uncommon',2:'rare',3:'very rare'});
for(const type of ['Weapon','Armor']) assert.deepEqual(byName('Enspelled '+type),{0:'uncommon',1:'uncommon',2:'rare',3:'rare',4:'very rare',5:'very rare',6:'legendary',7:'legendary',8:'legendary'});
const param=(key,op)=>plans[key+'|XPHB'].find(c=>c[0]===op)[2];
for(const key of ['fireball','lightning-bolt']){
 assert.equal(param(key,'damage').dice,'8d6');
 assert.equal(param(key,'damage').perHigherSlot,'1d6');
 assert.equal(param(key,'save').success,'half');
}
assert.equal(param('shield','modify defense').ac,5);
assert.equal(param('cure-wounds','heal').healing.sides,8);
assert.equal(param('healing-word','heal').dice,'2d4');
assert.equal(a.alchemy.find(x=>x.name==='Healing Potion').gp,50);
assert.deepEqual(a,JSON.parse(JSON.stringify(a)));
console.log('PASS',a.summary);
