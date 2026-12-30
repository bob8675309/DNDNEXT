import assert from 'node:assert/strict';
import { analyze, fork } from './spellDrafts.mjs';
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
