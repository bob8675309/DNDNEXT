import assert from 'node:assert/strict';
import {plans} from './creator/spellPlans.mjs';
import {analyze,fork,chainIndexes,pathIndexes} from './creator/spellDrafts.mjs';
import {readCreatorDraft,previewCreatorDraft,CREATOR_DRAFT_FORMAT} from '../utils/spellRecipes/creatorDraft.mjs';
const rows=analyze(Object.keys(plans).map(spell_key=>{
 const [slug,source]=spell_key.split('|');
 return {spell_key,slug,source,name:slug,description:'Synthetic draft fixture.'};
}));
const catalog=new Map(rows.map(r=>[r.key,r]));
let full=0,transfers=0,paths=0,cards=0,partial=0;
const expectedKeys=['draftOnly','kind','name','sourceKey','activation','targeting','lifecycle','blocks','review'];
for (const row of rows) for(const kind of ['spell','item','potion']) {
 const parsed=d=>JSON.parse(JSON.stringify(d));
 const check=d=>{
   const input=parsed(d);
   const view=previewCreatorDraft(JSON.stringify({...input,sharedCosts:{fake:true},dependencyWarnings:['fake']}),[kind]);
   assert.deepEqual(view.contract,{format:CREATOR_DRAFT_FORMAT,draft:input});
   assert.equal(view.executable,false);assert.equal(view.sourceVerified,false);assert.equal(view.requiresRuleReview,true);
   assert.equal(view.partialCount+view.manualCount,input.blocks.length);
   assert.deepEqual(readCreatorDraft(JSON.stringify(view.contract),[kind]),view.contract);
   assert.equal(Object.keys(view.contract.draft).every(k=>expectedKeys.includes(k)),true);
   return view;
 };
 const d=fork(row,kind);
 d.blocks[0].terms={amount:'2',unit:'Charges'};
 d.blocks[0].assignment={payer:'Current controller',recipient:'Selected target',timing:'On trigger'};
 d.blocks[0].links={pool:'Example',capacity:'5'};
 d.blocks[0].extraCosts=[{amount:'1',unit:'GP'}];
 const result=check(d);full++;cards+=result.cards.length;partial+=result.partialCount;
 for (let j=0;j<row.steps.length;j++){check(fork(row,kind,chainIndexes(row,j)));transfers++;}
 for (const path of new Set(row.steps.map(s=>s[4]).filter(Boolean))){check(fork(row,kind,pathIndexes(row,path)));paths++;}
}
function view(key,kind){return previewCreatorDraft(JSON.stringify(fork(catalog.get(key),kind)),[kind]);}
for (const kind of ['spell','item','potion']){
 const condition=view('ray-of-sickness|XPHB',kind).cards.find(c=>c.operation==='condition');
 assert.equal(condition.preview.status,'needs-immunity-check');
 const light=view('produce-flame|XPHB',kind).cards.find(c=>c.operation==='light');
 assert.deepEqual([light.preview.brightFeet,light.preview.outerFeet],[20,40]);
 const reveal=view('starry-wisp|XPHB',kind).cards.find(c=>c.operation==='reveal');
 assert.equal(reveal.preview.status,'needs-visibility-review');
 assert.equal(view('fireball|XPHB',kind).cards.find(c=>c.operation==='damage').disposition,'manual-review');
}
const d=JSON.parse(JSON.stringify(fork(catalog.get('produce-flame|XPHB'),'item')));
d.blocks[0].params.brightFt=9999;
assert.equal(previewCreatorDraft(JSON.stringify(d)).cards[0].disposition,'manual-review');
const migrated={...d.blocks[0],sourceKey:'custom',previousSource:[d.sourceKey,0,catalog.get(d.sourceKey).steps[0]]};
for (const key of ['index','requires','path'])delete migrated[key];
d.blocks=[migrated,d.blocks[2],d.blocks[2]];
const v=previewCreatorDraft(JSON.stringify(d));
assert.equal(v.cards[0].recovered,true);assert.equal(v.cards[0].disposition,'manual-review');
assert.ok(v.cards[1].issues.some(s=>s.includes('Missing earlier')));
assert.ok(v.cards[2].issues.some(s=>s.includes('Repeated')));
for (const mutate of [
 x=>x.draftOnly=false,x=>x.kind='unknown',x=>x.sourceKey='wrong',x=>x.blocks[0].previousSource=['invalid'],
 x=>x.blocks[0].index=0,x=>x.blocks[0].params=JSON.parse('{"__proto__":{}}'),
 x=>x.blocks[1].requires=[-1],x=>x.blocks[1].operation='',x=>x.blocks[0].execute=true,
 x=>x.blocks[0].extraCosts=[{amount:1}],x=>x.authorized=true,x=>x.rows=[],
 x=>x.blocks=new Array(501).fill(x.blocks[0])
]){
 const x=structuredClone(d);mutate(x);
 assert.throws(()=>readCreatorDraft(JSON.stringify(x)));
}
assert.throws(()=>readCreatorDraft(JSON.stringify(d),['spell']));
assert.throws(()=>readCreatorDraft(JSON.stringify({format:'DNDNext-workshop-1',draft:d,scenarios:[]})));
assert.throws(()=>readCreatorDraft(JSON.stringify({format:CREATOR_DRAFT_FORMAT,draft:d,executable:true})));
assert.throws(()=>readCreatorDraft('{"a":1e999}'));
assert.throws(()=>readCreatorDraft(' '.repeat(5000001)));
console.log('Creator draft contract passed',full,'full drafts,',transfers,'prerequisite chains,',paths,'paths;',cards,'cards,',partial,'partial display projections; all non-executable.');
console.log('PASS source recovery, wrong editor, invalid payloads, unsupported operations, derived-summary distrust and spell/item/potion parity.');
