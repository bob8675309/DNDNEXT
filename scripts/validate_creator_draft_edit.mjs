import assert from 'node:assert/strict';
import {plans} from './creator/spellPlans.mjs';
import {analyze,fork} from './creator/spellDrafts.mjs';
import {previewCreatorDraft,readCreatorDraft} from '../utils/spellRecipes/creatorDraft.mjs';
import {createCreatorDraft,editCreatorDraft,CREATOR_EFFECT_TEMPLATES} from '../utils/spellRecipes/creatorDraftEdit.mjs';
import {CREATOR_EFFECT_OPERATIONS} from '../utils/spellRecipes/creatorEffectVocabulary.mjs';
const kinds=['spell','item','potion'];
const text=v=>JSON.stringify(v.contract);
function edit(v,action,k=[v.contract.draft.kind]){
 const next=editCreatorDraft(text(v),JSON.stringify(action),k);
 assert.equal(next.executable,false);
 assert.equal(next.sourceVerified,false);
 assert.equal(next.requiresRuleReview,true);
 assert.deepEqual(readCreatorDraft(text(next),k),next.contract);
 return next;
}
const sourceOps=[...new Set(Object.values(plans).flatMap(x=>x.map(s=>s[0])))].sort();
assert.deepEqual(CREATOR_EFFECT_OPERATIONS,sourceOps);
let templateCount=0,vocabCount=0;
for(const kind of kinds){
 const blank=createCreatorDraft(kind,[kind]);
 assert.equal(blank.contract.draft.sourceKey,'custom');
 assert.equal(blank.contract.draft.blocks.length,0);
 assert.throws(()=>createCreatorDraft(kind,kinds.filter(k=>k!==kind)));
 for(const template of CREATOR_EFFECT_TEMPLATES){
   const added=edit(blank,{type:'add',template});
   const card=added.contract.draft.blocks[0];
   assert.equal(card.sourceKey,'custom');assert.equal(card.operation,template);
   assert.deepEqual(edit(added,{type:'remove',position:0}).contract,blank.contract);
   templateCount++;
 }
 const one=edit(blank,{type:'add',template:'custom'});
 for(const operation of CREATOR_EFFECT_OPERATIONS){
   const changed=edit(one,{type:'card',position:0,changes:{operation,when:'review',params:{custom:true}}});
   assert.equal(changed.contract.draft.blocks[0].operation,operation);
   vocabCount++;
 }
}
const rows=analyze(Object.keys(plans).map(spell_key=>{
 const [slug,source]=spell_key.split('|');
 return {spell_key,slug,source,name:slug,description:'Synthetic editing fixture.'};
}));
let full=0,transitions=0;
for(const row of rows)for(const kind of kinds){
 const d=fork(row,kind);
 const orig=previewCreatorDraft(JSON.stringify(d),[kind]);
 const changed=edit(orig,{type:'header',changes:{name:'Edited '+kind,activation:{trigger:'review'}}});
 assert.deepEqual(changed.contract.draft.blocks,d.blocks);
 const originalCard=d.blocks[0];
 const modified=edit(changed,{type:'card',position:0,changes:{params:{...originalCard.params,authorNote:'review'},assignment:{payer:'caster'},terms:{amount:'2',unit:'Charges'},links:{pool:'example'},extraCosts:[{amount:'1',unit:'GP'}]}});
 assert.deepEqual(modified.contract.draft.blocks[0],{...originalCard,params:{...originalCard.params,authorNote:'review'},assignment:{payer:'caster'},terms:{amount:'2',unit:'Charges'},links:{pool:'example'},extraCosts:[{amount:'1',unit:'GP'}]});
 assert.deepEqual(modified.contract.draft.blocks.slice(1),d.blocks.slice(1));
 const added=edit(modified,{type:'add',template:'light'});
 const last=added.contract.draft.blocks.length-1;
 const moved=edit(added,{type:'move',position:last,direction:-1});
 const returned=edit(moved,{type:'move',position:last-1,direction:1});
 assert.deepEqual(returned.contract,added.contract);
 assert.deepEqual(edit(returned,{type:'remove',position:last}).contract,modified.contract);
 // It is valid to remove optional overrides, never provenance.
 const cleared=edit(modified,{type:'card',position:0,changes:{assignment:null,terms:null,links:null,extraCosts:null}});
 for(const k of ['assignment','terms','links','extraCosts'])assert.equal(Object.hasOwn(cleared.contract.draft.blocks[0],k),false);
 full++;transitions+=7;
}
const key='demo|XPHB',other='other|XPHB';
const indexed=(sourceKey,index,requires=[])=>({sourceKey,index,operation:'light',when:'activation',path:null,requires,params:{brightFt:10,additionalDimFt:5}});
const view=blocks=>previewCreatorDraft(JSON.stringify({...createCreatorDraft('spell').contract.draft,blocks}));
const linked=view([indexed(key,0),indexed(key,1,[0]),indexed(key,2,[1]),indexed(other,0)]);
const saved=text(linked);
for(const action of [
 {type:'remove',position:0},{type:'remove',position:1},{type:'move',position:0,direction:1},
 {type:'move',position:2,direction:-1},{type:'move',position:-1,direction:1},{type:'move',position:3,direction:1},
 {type:'card',position:0,changes:{sourceKey:'custom'}},{type:'card',position:0,changes:{index:3}},
 {type:'card',position:0,changes:{requires:[]}},{type:'card',position:0,changes:{path:'altered'}},
 {type:'card',position:0,changes:{previousSource:[key,0,[]]}},
 {type:'header',changes:{kind:'potion'}},{type:'header',changes:{draftOnly:false}},
 {type:'header',changes:{name:''}},{type:'card',position:0,changes:{params:[]}},
 {type:'card',position:0,changes:{terms:{amount:1}}},{type:'add',template:'__proto__'},
 {type:'remove',position:0,force:true},{type:'execute'}
]){
 assert.throws(()=>edit(linked,action)); assert.equal(text(linked),saved);
}
assert.throws(()=>editCreatorDraft(saved,'{"type":"card","position":0,"changes":{"params":{"__proto__":{}}}}'));
assert.throws(()=>editCreatorDraft(saved,'{"type":"card","position":0,"changes":{"params":{"x":1e999}}}'));
const otherMoved=edit(linked,{type:'move',position:3,direction:-1});
assert.equal(otherMoved.contract.draft.blocks[2].sourceKey,other);
const dependentRemoved=edit(linked,{type:'remove',position:2});
assert.equal(dependentRemoved.contract.draft.blocks.length,3);
const priorBroken=view([indexed(key,1,[0]),indexed(other,0),indexed(other,1,[0])]);
assert.ok(priorBroken.cards[0].issues.length);
assert.throws(()=>edit(priorBroken,{type:'remove',position:1})); // existing missing key doesn't permit another
assert.equal(edit(priorBroken,{type:'header',changes:{name:'Review pre-existing issue'}}).cards[0].issues.length,1);
const duplicate=view([indexed(key,0),indexed(key,0),indexed(key,1,[0])]);
assert.ok(duplicate.cards[1].issues.length);
assert.equal(edit(duplicate,{type:'remove',position:1}).cards.every(c=>!c.issues.length),true);
const recovered=view([{sourceKey:'custom',operation:'light',when:'review',params:{brightFt:5,additionalDimFt:5},previousSource:[key,0,['light','activation',{}]]}]);
const modifiedRecovery=edit(recovered,{type:'card',position:0,changes:{params:{brightFt:15,additionalDimFt:10}}});
assert.deepEqual(modifiedRecovery.contract.draft.blocks[0].previousSource,recovered.contract.draft.blocks[0].previousSource);
assert.equal(modifiedRecovery.cards[0].disposition,'manual-review');
const max=view(Array.from({length:500},()=>({sourceKey:'custom',operation:'custom',when:'review',params:{}})));
assert.throws(()=>edit(max,{type:'add',template:'light'}));
console.log('PASS creator editing:',full,'full draft round trips;',transitions,'validated edit transitions;',vocabCount,'catalog operation/kind combinations;',templateCount,'template/kind combinations.');
console.log('PASS prerequisite order, source identity, duplicate/missing dependencies, historical snapshots, unsafe actions, limits and all draft-only guards.');
