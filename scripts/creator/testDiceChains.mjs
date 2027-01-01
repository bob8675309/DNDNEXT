import assert from 'node:assert/strict';
import {plans} from './spellPlans.mjs';
import {analyze,fork} from './spellDrafts.mjs';
import {inspectDiceChains,diceChainReport} from './auditDiceChains.mjs';

const before=structuredClone(plans);
const report=diceChainReport();
const keys=[...new Set(report.map(r=>r.key))];
assert.equal(keys.length,22);
assert.equal(report.length,90);
const omitted=report.filter(r=>!r.includesReservation);
assert.equal(omitted.length,26);
assert.equal(new Set(omitted.map(r=>r.key)).size,11);
const rows=analyze(keys.map(spell_key=>{
  const [slug,source]=spell_key.split('|');
  return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
const clean={warnings:[],findings:[]};
const reasons=blocks=>inspectDiceChains(blocks).findings.map(f=>f.reason);
for(const kind of ['item','potion']){
  for(const row of rows)assert.deepEqual(inspectDiceChains(fork(row,kind).blocks),clean);
  for(const {key,index,chain,includesReservation} of report){
    const row=rows.find(r=>r.key===key);
    const blocks=fork(row,kind,chain).blocks;
    const snapshot=structuredClone(blocks);
    const audit=inspectDiceChains(blocks);
    assert.deepEqual(blocks,snapshot);
    assert.deepEqual(audit.warnings,[]);
    assert.equal(blocks.filter(b=>b.index===0).length,Number(includesReservation));
    if(!includesReservation){
      assert.equal(audit.findings.at(-1).reason,'review omitted casting cost');
      assert.deepEqual(inspectDiceChains([fork(row,kind,[0]).blocks[0],...blocks]),clean);
      continue;
    }
    assert.deepEqual(audit,clean);
    const [first,...rest]=blocks;
    assert.ok(reasons([first,...blocks]).includes('repeated reservation'));
    first.params.extra=1;
    assert.ok(reasons(blocks).includes('edited reservation'));
    delete first.params.extra;
    if(!index)continue;
    assert.ok(reasons([first,...blocks]).includes('ambiguous reservation'));
    const foreign=fork(rows.find(r=>r.key!==key),kind,[0]).blocks[0];
    for(const broken of [rest,[...rest,first],[foreign,...rest]]){
      assert.ok(reasons(broken).includes('missing earlier reservation'));
      assert.ok(inspectDiceChains(broken).warnings.length);
    }
    for(const prerequisite of chain.slice(0,-1))
      assert.ok(inspectDiceChains(blocks.filter(b=>b.index!==prerequisite)).warnings.length);
  }
}
assert.deepEqual(plans,before);
console.log('Dice checks passed for 180 chains and 44 full drafts');
