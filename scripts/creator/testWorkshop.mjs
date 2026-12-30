import assert from 'node:assert/strict';
import { analyze, fork, chainIndexes, dependencyWarnings } from './spellDrafts.mjs';
import { plans } from './spellPlans.mjs';

const sample = {slug:'death-ward',source:'XPHB',spell_key:'death-ward|XPHB',
  casting_time:'1 action',description:'Ignore the Poisoned condition. Roll 2d6 Fire damage.',
  higher_level_text:'Add 1d6.',scaling_text:'Add 1d6.'};
const alternate = {...sample,source:'PHB',spell_key:'death-ward|PHB'};
const [a,b]=analyze([alternate,sample]);
assert.equal(a.edition,'alternate printing');
assert.equal(a.steps.length,0);
assert.equal(b.clauses.length,3);
assert.deepEqual(b.clauses[1].params.dice,['2d6']);
assert.equal(sample.description.slice(b.clauses[0].start,b.clauses[0].end),'Ignore the Poisoned condition.');
assert.equal(b.steps.length,3);
assert.throws(()=>analyze([sample,sample]));
assert.throws(()=>analyze([{...sample,source:'PHB'}]));
assert.throws(()=>analyze([{...sample,description:''}]));
for(const indexes of [[-1],[1,1],[2,1],[3],new Array(2)])assert.throws(()=>fork(b,'item',indexes));
assert.throws(()=>fork(b,'grant'));
for(const [key,steps] of Object.entries(plans)){
  const [slug,source]=key.split('|');
  const [row]=analyze([{...sample,source,slug,spell_key:key}]);
  assert.ok(steps.length);
  steps.forEach((_,i)=>{
    const chain=chainIndexes(row,i);
    assert.equal(chain.at(-1),i);
    assert.deepEqual(dependencyWarnings(fork(row,'item',chain).blocks),[]);
  });
  for(const [op,when,params] of steps)assert.ok(op && when && Object.getPrototypeOf(params)===Object.prototype);
  for(const kind of ['potion','item','spell']){
    const d=fork(row,kind);
    assert.ok(d.draftOnly);
    assert.equal(d.blocks.length,steps.length);
    assert.equal('time' in d.activation,kind==='spell');
    assert.equal(d.blocks[0].sourceKey,key);
    d.blocks[0].params.test=1;
    assert.ok(!('test' in row.steps[0][2]));
  }
}
assert.equal(fork(b,'potion',[1]).blocks[0].params.hp,1);
assert.equal(fork(b,'item').lifecycle.concentration,null);
assert.equal(plans['counterspell|XPHB'][1][2].spendSlot,false);
assert.equal(plans['barkskin|XPHB'][0][2].acFloor,17);
console.log('Workshop draft tests passed',Object.keys(plans).length);
const pending=fork(a,'item');
assert.equal(pending.blocks.length,3);
assert.ok(pending.blocks.every(b=>b.operation==='review'));
assert.equal(pending.blocks[1].field,'description');
assert.deepEqual(pending.blocks[1].params.dice,['2d6']);

const solo=fork(b,'potion',[1]).blocks;
assert.equal(dependencyWarnings(solo).length,1);
const other={...fork(b,'potion',[0]).blocks[0],sourceKey:'death-ward|PHB'};
assert.equal(dependencyWarnings([other,...solo]).length,1);
assert.equal(dependencyWarnings(fork(b,'spell').blocks.reverse()).length,2);
assert.throws(()=>chainIndexes({steps:[['loop','now',{},[0]]]},0));
assert.throws(()=>chainIndexes({steps:[['bad','now',{},[-1]]]},0));
assert.deepEqual(chainIndexes({steps:plans['circle-of-scarlet|GRIMHOLLOWPG24']},3),[0,1,2,3]);
assert.deepEqual(chainIndexes({steps:plans['glyph-of-warding|XPHB']},4),[0,1,4]);
assert.equal(plans['armor-of-agathys|PHB'][1][2].requiresPool,'this source');
assert.equal(plans['armor-of-agathys|XPHB'][1][2].requiresPool,'any');
assert.equal(plans['hunters-mark|XPHB'][3][2].laterTurnRequired,false);
assert.equal(plans['hex|XPHB'][3][2].laterTurnRequired,true);
assert.equal(plans['power-word-kill|PHB'].length,2);
assert.equal(plans['power-word-kill|XPHB'][2][2].dice,'12d12');
assert.equal(plans['reanimate|GRIMHOLLOWPG24'][3][2].sourcePoolLoss,1);
