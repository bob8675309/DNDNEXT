import {previewDarts,previewVitae,previewBreath,previewSleep,previewSuppression,previewLesson} from './previewClarifications.mjs';
import {previewCurse} from './previewCurse.mjs';
import { previewQuiver, previewThreshold, previewConsumption, previewTentacles, previewGhost } from './previewLifecycle.mjs';
import { previewRevival } from './previewRevival.mjs';
import { previewCopy, previewExtra, previewPool, previewReaction } from './previewFeedback.mjs';
import { previewStages } from './previewStages.mjs';
import { previewHealing } from './previewHealing.mjs';
import { previewTrack } from './previewTrack.mjs';
import { previewRecovery } from './previewRecovery.mjs';
import { previewTiming } from './previewTiming.mjs';
import assert from 'node:assert/strict';
import { analyze, fork, chainIndexes, pathIndexes, dependencyWarnings } from './spellDrafts.mjs';
import { auditWorkshop, decisionRegister } from './auditWorkshop.mjs';
import { plans } from './spellPlans.mjs';

const sample = {slug:'death-ward',source:'XPHB',spell_key:'death-ward|XPHB',
  casting_time:'1 action',description:'Ignore the Poisoned condition. Roll 2d6 Fire damage.',
  higher_level_text:'Add 1d6.',scaling_text:'Add 1d6.'};
const alternate = {...sample,source:'PHB',spell_key:'death-ward|PHB'};
const [a,b]=analyze([alternate,sample]);
assert.equal(a.edition,'alternate printing');
assert.equal(a.steps.length,3);
assert.match(a.steps[1][1],/^damage would/);
assert.notEqual(a.steps[1][1],b.steps[1][1]);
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
const [unknown]=analyze([{...sample,slug:'synthetic',spell_key:'synthetic|XPHB'}]);
const pending=fork(unknown,'item');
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

const source=key=>({key,steps:plans[key]});
const t=source('true-polymorph|XPHB');
assert.deepEqual(pathIndexes(t,'Object to creature'),[0,2,9,10,11,12]);
assert.deepEqual(pathIndexes(t,'Creature to object'),[0,1,2,7,8]);
assert.deepEqual(pathIndexes(t,'Creature to creature'),[0,1,2,3,4,5,6]);
assert.throws(()=>pathIndexes(t,'unknown'));
assert.throws(()=>pathIndexes(t,''));
assert.throws(()=>pathIndexes({steps:[['a','a',{},[],'A'],['b','b',{},[0],'B']]},'B'));
assert.equal(plans['polymorph|PHB'][3][2].pool,'form HP');
assert.equal(plans['polymorph|XPHB'][3][2].pool,'temporary HP');
assert.equal(plans['mass-polymorph|XGE'][3][2].replaceable,false);
assert.equal(plans['shapechange|XPHB'][2][2].refreshOnSwitch,false);
assert.equal(plans['animal-shapes|XPHB'][2][2].refreshOnSwitch,false);
assert.equal(plans['shapechange|PHB'][3][2].resize,false);
assert.equal(plans['flame-blade|XPHB'][2][2].slotInterval,1);
assert.equal(plans['flame-blade|PHB'][2][2].slotInterval,2);
let paths=0;
for(const [key,steps] of Object.entries(plans)){
  const [slug,source]=key.split('|');
  const [row]=analyze([{...sample,source,slug,spell_key:key}]);
  for(const path of new Set(steps.map(s=>s[4]).filter(Boolean))){
    paths++;
    const indexes=pathIndexes(row,path);
    for(const kind of ['item','spell','potion']){
      const d=fork(row,kind,indexes);
      assert.deepEqual(dependencyWarnings(d.blocks),[]);
      assert.ok(d.blocks.every(b=>!b.path||b.path===path));
      assert.ok(d.blocks.some(b=>b.path===path));
      assert.equal('time' in d.activation,kind==='spell');
    }
  }
}
assert.equal(paths,445);
assert.deepEqual(pathIndexes(source('glyph-of-warding|XPHB'),'Stored spell'),[0,1,4]);
assert.deepEqual(pathIndexes(source('glyph-of-warding|PHB'),'Explosive rune'),[0,1,2,3]);
assert.equal(plans['giant-insect|PHB'][0][0],'transform');
assert.equal(plans['giant-insect|XPHB'][0][0],'summon');
assert.equal(plans['barkskin|PHB'][0][2].acFloor,16);
assert.equal(plans['darkvision|PHB'][0][2].rangeFt,60);
assert.equal(plans['darkvision|XPHB'][0][2].rangeFt,150);
assert.equal(plans['counterspell|PHB'][1][0],'check');
assert.equal(plans['counterspell|XPHB'][0][0],'save');
const run=(key,i,...events)=>previewTiming(plans[key][i][2].timing,events).filter(x=>x.eligible).map(x=>x.event);
const scenario=['appear','overtaken','enter','end','next','start','enter','enter','end'];
assert.deepEqual(run('moonbeam|XPHB',1,...scenario),['appear','enter']);
assert.deepEqual(run('moonbeam|PHB',1,...scenario),['enter','start','enter']);
assert.deepEqual(run('moonbeam|XPHB',1,'overtaken','end','next','end'),['overtaken','end']);
assert.deepEqual(run('moonbeam|XPHB',1,'overtaken','end'),['overtaken']);
assert.deepEqual(run('spirit-guardians|XPHB',2,'appear','overtaken','end'),['overtaken']);
assert.deepEqual(run('spirit-guardians|PHB',2,'appear','overtaken','end'),[]);
assert.deepEqual(run('wall-of-fire|XPHB',1,...scenario),['appear']);
assert.deepEqual(run('wall-of-fire|XPHB',4,'enter','enter','end'),['enter','end']);
assert.deepEqual(run('spike-growth|XPHB',1,'travel','travel'),['travel','travel']);
assert.deepEqual(run('hunger-of-hadar|XPHB',1,'start','end'),['start']);
assert.deepEqual(run('hunger-of-hadar|XPHB',3,'start','end'),['end']);
assert.deepEqual(run('web|XPHB',2,'enter','enter'),['enter']);
assert.deepEqual(run('web|PHB',2,'enter','enter'),['enter','enter']);
assert.deepEqual(run('web|XPHB',6,'start','end'),['start']);
assert.throws(()=>previewTiming({events:['bad'],limit:'each'},[]));
assert.throws(()=>previewTiming({events:['enter'],limit:'invalid'},[]));
assert.throws(()=>previewTiming({events:['enter'],limit:'each'},['bad']));
assert.throws(()=>previewTiming({events:['enter'],limit:'each'},Array(101).fill('enter')));
for(const steps of Object.values(plans))for(const [, ,params] of steps){
  if(params.timing?.events) for(const e of params.timing.events)
    assert.equal(previewTiming(params.timing,[e])[0].eligible,true);
}
assert.equal(plans['ice-storm|XPHB'][3][2].dice,'2d10');
assert.equal(plans['ice-storm|PHB'][3][2].dice,'2d8');
assert.equal(plans['lightning-bolt|XPHB'].some(c=>c[0]==='ignite'),false);
assert.equal(plans['lightning-bolt|PHB'].some(c=>c[0]==='ignite'),true);
const rulesFor=key=>plans[key].find(c=>c[0]==='recovery')[2].rules;
const fail={index:0,outcome:'fail'},pass={index:0,outcome:'pass'};
const sleep=rulesFor('sleep|XPHB');
const second=previewRecovery(sleep,[fail]);
assert.match(second.log[0],/unconscious/);
assert.deepEqual(second.available,[1,2]);
assert.throws(()=>previewRecovery(sleep,[fail,pass]));
assert.equal(previewRecovery(sleep,[fail,{index:1,outcome:'end'}]).ended,true);
assert.equal(previewRecovery(sleep,[pass]).ended,true);
assert.throws(()=>previewRecovery(sleep,[pass,fail]));
assert.throws(()=>previewRecovery(sleep,[{index:2,outcome:'pass'}]));
assert.throws(()=>previewRecovery([{event:'invalid'}],[]));
assert.throws(()=>previewRecovery([sleep[0],sleep[0]],[]));
assert.throws(()=>previewRecovery(sleep,[{index:20,outcome:'end'}]));
assert.throws(()=>previewRecovery(sleep,Array(101).fill(fail)));
assert.equal(previewRecovery(rulesFor('hold-person|XPHB'),[fail,fail,pass]).ended,true);
assert.match(previewRecovery(rulesFor('searing-smite|XPHB'),[pass]).log[0],/fire.*CON/);
assert.doesNotMatch(previewRecovery(rulesFor('searing-smite|PHB'),[pass]).log[0],/fire/);
assert.match(previewRecovery(rulesFor('searing-smite|PHB'),[fail]).log[0],/CON.*fire/);
assert.equal(rulesFor('tashas-hideous-laughter|XPHB')[1].advantage,true);
assert.equal(rulesFor('wrathful-smite|PHB')[0].test,'WIS check');
assert.equal(rulesFor('wrathful-smite|XPHB')[0].test,'WIS save');
for(const steps of Object.values(plans))for(const [op,,params] of steps)if(op==='recovery'){
  const {rules}=params;
  for(const [index,r] of rules.entries()){
    assert.ok(previewRecovery(rules,[{index,outcome:r.end?'end':'pass'}]).ended);
    if(r.test)assert.ok(!previewRecovery(rules,[{index,outcome:'fail'}]).ended);
  }
}
for(const key of ['weird|XPHB','phantasmal-killer|XPHB'])
  assert.deepEqual(chainIndexes(source(key),2),[0,1,2]);
assert.equal(plans['poison-spray|XPHB'][1][0],'attack');
assert.equal(plans['poison-spray|PHB'][1][0],'save');
assert.equal(plans['ray-of-sickness|XPHB'][3][0],'condition');
assert.equal(plans['ray-of-sickness|PHB'][3][0],'save');
const tracked=Object.values(plans).flat().filter(s=>s[2].track);
assert.equal(tracked.length,10);
for(const [,,{track}] of tracked){
  if(track.opening==='count'){
    assert.deepEqual(previewTrack(track,[]),{successes:0,failures:1,result:null});
    assert.equal(previewTrack(track,['fail','pass','fail']).result,track.onFailure);
    assert.equal(previewTrack(track,['pass','fail','pass','pass']).result,track.onSuccess);
    assert.throws(()=>previewTrack(track,['fail','fail','pass']),/resolved/);
    assert.throws(()=>previewTrack(track,[],'exclude'),/opening/);
    continue;
  }
  if(track.opening==='review')assert.throws(()=>previewTrack(track,[]),/opening/);
  assert.equal(previewTrack(track,['pass','fail','pass','fail','pass'],'exclude').result,track.onSuccess);
  assert.equal(previewTrack(track,['fail','pass','fail','pass','fail'],'exclude').result,track.onFailure);
  assert.throws(()=>previewTrack(track,['pass','pass','pass','fail'],'exclude'),/resolved/);
  assert.deepEqual(previewTrack(track,[],'exclude'),{successes:0,failures:0,result:null});
}
const stone=plans['flesh-to-stone|XPHB'][2][2].track;
assert.equal(previewTrack(stone,['fail','fail'],'count').result,stone.onFailure);
assert.throws(()=>previewTrack({...stone,failures:0},[],'count'));
assert.throws(()=>previewTrack({...stone,successes:1.2},[],'count'));
assert.throws(()=>previewTrack(stone,['cure'],'count'));
const plague=plans['contagion|XPHB'];
assert.throws(()=>previewTrack(plague[2][2].track,[],'count'));
assert.equal(plague[3][2].countsTowardTrack,false);
assert.equal(plans['prismatic-wall|XPHB'][4][2].dice,'12d6');
assert.equal(plans['prismatic-wall|PHB'][4][2].dice,'10d6');
assert.equal(plans['stoneskin|PHB'][0][2].nonmagicalOnly,true);
assert.equal(plans['stoneskin|XPHB'][0][2].nonmagicalOnly,false);
const healingRule=key=>plans[key][1][2].healing;
const modernCure=healingRule('cure-wounds|XPHB');
const legacyCure=healingRule('cure-wounds|PHB');
const patient={level:2,modifier:3,missing:10,type:'other',blocked:false,roll:12};
assert.deepEqual(previewHealing(modernCure,patient),{formula:'4d8 + 3',restored:10,excess:5});
assert.deepEqual(previewHealing(legacyCure,{...patient,roll:null}),{formula:'2d8 + 3',min:2,max:16});
for(const type of ['undead','construct']){
  assert.equal(previewHealing(legacyCure,{...patient,type}).restored,0);
  assert.equal(previewHealing(modernCure,{...patient,type}).restored,10);
}
assert.equal(previewHealing(modernCure,{...patient,blocked:true}).restored,0);
assert.equal(previewHealing(modernCure,{...patient,modifier:-20}).restored,0);
assert.equal(previewHealing(modernCure,{...patient,missing:0}).excess,15);
assert.equal(previewHealing(healingRule('prayer-of-healing|XPHB'),patient).formula,'2d8');
assert.equal(previewHealing(healingRule('mass-cure-wounds|XPHB'),{...patient,level:6}).formula,'6d8 + 3');
for(const invalid of [{level:0},{level:10},{roll:3},{roll:33},{roll:5.5},{missing:-1},{type:'unknown'}])
  assert.throws(()=>previewHealing(modernCure,{...patient,...invalid}));
assert.throws(()=>previewHealing({...modernCure,step:-1},patient));
for(const key of Object.keys(plans)){
  const rule=plans[key].find(s=>s[2].healing?.slot)?.[2].healing;
  if(!rule)continue;
  for(let level=rule.slot;level<=9;level++){
    const {min,max}=previewHealing(rule,{...patient,level,roll:null});
    for(const roll of [min,max]){
      const {restored,excess}=previewHealing(rule,{...patient,level,roll});
      assert.equal(restored+excess,roll+(rule.modifier?3:0));
    }
  }
}
assert.equal(plans['raise-dead|XPHB'][0][2].requireVitalParts,true);
assert.equal(plans['true-resurrection|XPHB'][1][2].undoUndeath,true);
assert.equal(plans['resurrection|XPHB'][3][1],'dead at least 365 days');
assert.equal(plans['harm|PHB'][1][2].currentHPFloor,1);
assert.equal(plans['harm|XPHB'][1][2].currentHPFloor,undefined);
assert.equal(plans['harm|XPHB'][2][2].maxHPFloor,1);
assert.equal(plans['inflict-wounds|PHB'][0][0],'attack');
assert.equal(plans['inflict-wounds|XPHB'][0][0],'save');
assert.equal(plans['holy-aura|PHB'][2][2].until,'spell ends');
assert.deepEqual(pathIndexes(source('fire-shield|XPHB'),'Chill'),[0,3,4]);
const stagedKeys=Object.keys(plans).filter(key=>plans[key].some(s=>s[2].progression));
assert.equal(stagedKeys.length,14);
const stagedCurses=stagedKeys.filter(k=>k.startsWith('curse-of-'));
assert.equal(stagedCurses.length,10);
for(const key of stagedCurses){
  const row=source(key);
  const indexes=chainIndexes(row,2);
  assert.deepEqual(indexes,[0,1,2]);
  for(const kind of ['spell','item','potion']){
    const draft=fork(row,kind,indexes);
    const seq=draft.blocks[2].params.progression;
    assert.equal(seq.length,4);
    assert.equal(previewStages(seq,0).current,null);
    for(let n=0;n<4;n++){
      assert.deepEqual(previewStages(seq,n).next,previewStages(seq,n+1).current);
    }
    assert.equal(previewStages(seq,4).next,null);
    assert.ok(previewStages(seq,4).current.effects.transform);
    const rule=draft.blocks[2].params;
    const play=(...events)=>previewCurse(rule,'fail',events);
    const trigger={kind:'trigger',event:seq[0].event};
    const dawn=(day,roll)=>({kind:'dawn',day,roll});
    const cast=caster=>({caster,spell:'Remove Curse',components:1});
    const cure=(...casts)=>({kind:'cure',casts});
    assert.equal(previewCurse(rule,'pass',[]).state,'resisted');
    assert.equal(play().state,'dormant');
    assert.throws(()=>play(dawn(1,1)));
    assert.throws(()=>play({...trigger,event:'unrelated'}));
    assert.equal(play(trigger).nextThreshold,1);
    assert.equal(play(trigger,dawn(1,2)).nextThreshold,2);
    assert.throws(()=>play(trigger,dawn(1,3),dawn(1,1)));
    assert.throws(()=>play(trigger,dawn(1,21)));
    const two=[trigger,dawn(1,2),dawn(2,2)];
    assert.equal(play(...two).nextThreshold,1);
    assert.deepEqual(play(...two).effects,seq.slice(0,2).map(s=>s.effects));
    assert.equal(play(trigger,cure(cast('A'))).state,'cured');
    assert.throws(()=>play(...two,cure(cast('A'))));
    assert.throws(()=>play(...two,cure(cast('A'),cast('A'))));
    assert.throws(()=>play(...two,cure(cast('A'),{...cast('B'),components:0})));
    assert.equal(play(...two,cure(cast('A'),{...cast('B'),spell:'Greater Restoration'})).state,'cured');
    const three=[...two,dawn(3,1)];
    assert.equal(play(...three).effects.length,3);
    assert.equal(play(...three,cure(cast('A'),cast('B'),cast('C'))).state,'cured');
    const final=[...three,dawn(4,1)];
    assert.deepEqual(play(...final),{state:'transformed',stage:4,nextThreshold:null,effects:[seq[3].effects]});
    assert.throws(()=>play(...final,dawn(5,1)));
    assert.throws(()=>play(...final,cure(cast('A'))));
    assert.equal(play(...final,{kind:'reverse',confirmedWishOrEquivalent:true}).state,'reversed');
    seq[0].event='custom trigger';
    assert.notEqual(row.steps[2][2].progression[0].event,seq[0].event);
    assert.deepEqual(dependencyWarnings(draft.blocks),[]);
    assert.ok(dependencyWarnings(draft.blocks.slice(1)).length);
    for(const pos of [-1,1.5,5])assert.throws(()=>previewStages(seq,pos));
  }
}
for(const bad of [null,[],[null],Array(2),[{event:' ',effects:{speed:1}}],
  [{event:'ready',effects:[]}],[{event:'ready',effects:{}}],Array(51).fill({event:'next',effects:{x:true}})])
  assert.throws(()=>previewStages(bad,0));
assert.equal(plans['curse-of-lost-sentiment|GRIMHOLLOWPG24'][1][2].success.aware,false);
assert.equal(plans['curse-of-foul-blight|GRIMHOLLOWPG24'][2][2].progression[1].effects.maintainConcentration,false);
for(const edition of ['PHB','XPHB']){
  for(const slug of ['animate-dead','create-undead']){
    const row=source(slug+'|'+edition);
    assert.deepEqual(pathIndexes(row,'Renew'),[0,2,4]);
    assert.deepEqual(pathIndexes(row,'Create'),[0,1,3]);
    assert.equal(row.steps[2][2].newCreatures,false);
  }
  assert.equal(plans['clone|'+edition][0][2].matureDays,120);
  assert.deepEqual(chainIndexes(source('delayed-blast-fireball|'+edition),3),[0,1,2,3]);
}
for(const mode of ['Life','Query','Experience','Sight']){
  const row=source('soul-cage|XGE');
  const draft=fork(row,'item',pathIndexes(row,mode));
  assert.equal(draft.blocks.length,2);
  assert.equal(draft.blocks[0].params.sharedUses,6);
  assert.equal(draft.blocks[0].params.blockRevival,true);
}
assert.equal(plans['bestow-curse|XPHB'][3][2].failure,'forced Dodge');
assert.equal(plans['bestow-curse|PHB'][3][2].failure,'waste action');
assert.equal(plans['blink|XPHB'][0][2].minimum,4);
assert.equal(plans['blink|PHB'][0][2].minimum,11);
// Verify edition differences and avoid silently applying a donor's casting rules to items.
for(const [slug,phb,xphb] of [
  ['spiritual-weapon',false,true],['divine-favor',true,false],['witch-bolt',true,true],
  ['lightning-arrow',true,false],['hail-of-thorns',true,false],['true-strike',true,false]
]){
  const records=['PHB','XPHB'].map((edition,i)=>({...sample,slug,source:edition,
    spell_key:slug+'|'+edition,concentration:[phb,xphb][i]}));
  for(const [i,row] of analyze(records).entries()){
    assert.equal(fork(row,'spell').lifecycle.concentration,records[i].concentration);
    for(const kind of ['item','potion']){
      const d=fork(row,kind);
      assert.equal(d.lifecycle.concentration,null);
      assert.equal(d.lifecycle.duration,null);
      assert.equal('time' in d.activation,false);
    }
  }
}
assert.equal(plans['witch-bolt|PHB'][2][2].afterMiss,false);
assert.equal(plans['witch-bolt|XPHB'][2][2].afterMiss,true);
assert.equal(plans['shocking-grasp|PHB'][2][2].block,'reactions');
assert.equal(plans['shocking-grasp|XPHB'][2][2].block,'opportunity attacks');
assert.equal(plans['grasping-vine|XPHB'][4][2].capacity,1);
assert.equal(plans['grasping-vine|PHB'][2][0],'save');
assert.equal(plans['chromatic-orb|PHB'].length,2);
assert.equal(plans['chromatic-orb|XPHB'][2][2].distinctCreatures,true);
assert.equal(plans['sorcerous-burst|XPHB'][2][2].maxExtras,'casting ability modifier');
assert.equal(plans['flame-strike|PHB'][1][2].increase,'choose one');
assert.equal(plans['flame-strike|XPHB'][1][2].increase,'both');
assert.equal(plans['spiritual-weapon|PHB'][2][2].slotInterval,2);
assert.equal(plans['spiritual-weapon|XPHB'][2][2].slotInterval,1);
assert.equal(plans['steel-wind-strike|XGE'][2][2].optional,true);
assert.equal(plans['steel-wind-strike|XPHB'][2][2].optional,false);
assert.deepEqual(pathIndexes(source('plane-shift|PHB'),'Banish'),[4,5]);
assert.throws(()=>pathIndexes(source('plane-shift|XPHB'),'Banish'));
for(const edition of ['PHB','XPHB']){
  assert.equal(plans['meteor-swarm|'+edition][0][2].maxApplicationsPerCreature,1);
  assert.deepEqual(chainIndexes(source('dimension-door|'+edition),2),[0,1,2]);
  assert.deepEqual(chainIndexes(source('lightning-arrow|'+edition),3),[0,1,2,3]);
}
for(const edition of ['XGE','XPHB']){
  assert.deepEqual(chainIndexes(source('ice-knife|'+edition),3),[0,2,3]);
  assert.equal(plans['vitriolic-sphere|'+edition][2][2].perSlotAboveFour,undefined);
}
// A portable card may describe information without exposing unrelated branches.
for(const edition of ['PHB','XPHB']){
  const key=slug=>slug+'|'+edition;
  assert.equal(plans[key('find-traps')][1][2].locate,false);
  assert.equal(plans[key('detect-thoughts')][1][2].readContent,false);
  assert.deepEqual(chainIndexes(source(key('detect-thoughts')),4),[0,2,3,4]);
  assert.equal(plans[key('detect-magic')][1][2].locate,false);
  assert.equal(plans[key('detect-magic')][0][2].blockedBy.woodFt,edition==='PHB'?3:1);
  assert.equal(plans[key('message')][0][2].blockedBy.metalIn,edition==='PHB'?1:12);
  assert.equal(plans[key('sending')][1][2].failureNotice,edition==='XPHB');
  assert.deepEqual(plans[key('sending')][1][2].chance,{percent:5,when:'different plane',outcome:'message lost'});
  assert.equal(plans[key('beast-sense')][1][2].retainOwn,edition==='XPHB');
  assert.equal(plans[key('major-image')][0][2].untilDispelledWithoutConcentrationAtSlot,edition==='PHB'?6:4);
  assert.equal(plans[key('minor-illusion')][4][2].observerOnly,true);
  assert.deepEqual(pathIndexes(source(key('minor-illusion')),'Sound'),[0,1,2]);
  assert.deepEqual(pathIndexes(source(key('minor-illusion')),'Image'),[0,3,4]);
  assert.deepEqual(pathIndexes(source(key('identify')),'Creature'),[0,2]);
  const scry=source(key('scrying'));
  assert.deepEqual(pathIndexes(scry,'Creature'),[0,1]);
  assert.deepEqual(pathIndexes(scry,'Location'),[2]);
  for(const kind of ['spell','item','potion']){
    const draft=fork(scry,kind,pathIndexes(scry,'Location'));
    assert.equal(draft.draftOnly,true);
    assert.equal(draft.blocks[0].params.stationary,true);
    assert.equal(draft.blocks[0].params.connection,undefined);
    draft.blocks[0].params.senses.pop();
    assert.equal(scry.steps[2][2].senses.length,2);
  }
}
assert.equal(plans['sending|XPHB'][3][2].hours,8);
assert.equal(plans['sending|PHB'].length,3);
assert.equal(plans['locate-creature|XPHB'][0][2].blockedBy,'any lead');
assert.match(plans['locate-creature|PHB'][0][2].blockedBy,/running water/);
assert.equal(plans['augury|PHB'][0][2].result,'random reading');
assert.equal(plans['augury|XPHB'][0][2].result,'no answer');
assert.deepEqual(plans['tongues|XPHB'][0][2].modes,['spoken','signed']);
assert.deepEqual(plans['tongues|PHB'][0][2].modes,['spoken']);
// Preserve barrier stages, alternate casting modes and item transfer constraints.
for(const edition of ['PHB','XPHB']){
  const key=slug=>slug+'|'+edition;
  const cage=source(key('forcecage'));
  assert.deepEqual(pathIndexes(cage,'Box'),[3,4,5]);
  assert.deepEqual(pathIndexes(cage,'Cage'),[0,1,2]);
  assert.equal(cage.steps[3][2].edgeFtMax,10);
  assert.equal(cage.steps[0][2].gapIn,0.5);
  assert.deepEqual(chainIndexes(source(key('wall-of-ice')),4),[0,2,3,4]);
  assert.deepEqual(run(key('wall-of-ice'),4,'enter','enter','end','next','enter'),['enter','enter']);
  assert.equal(plans[key('wall-of-ice')][1][2].perSlotAboveSix,'2d6');
  assert.equal(plans[key('wall-of-ice')][4][2].perSlotAboveSix,'1d6');
  assert.equal(plans[key('hallucinatory-terrain')][0][2].tactile,false);
  assert.equal(plans[key('mirage-arcane')][0][2].tactile,true);
  assert.equal(plans[key('mirage-arcane')][0][2].concealCreatures,false);
  assert.equal(plans[key('knock')][2][2].permanentRemoval,false);
  assert.equal(plans[key('plant-growth')][0][2].movementCostPerFt,4);
  assert.deepEqual(pathIndexes(source(key('plant-growth')),'Enrichment'),[1]);
  for(const kind of ['item','potion']){
    const fab=source(key('fabricate'));
    const draft=fork(fab,kind,pathIndexes(fab,'Mineral'));
    assert.deepEqual(draft.blocks[0].params.exclude,['creatures','magic items']);
    assert.match(draft.blocks[0].params.skilledWork,/proficiency/);
    assert.equal(draft.blocks[1].params.cubeFt,5);
    assert.equal(fork(source(key('mending')),kind).blocks[0].params.restoreMagic,false);
    const creation=fork(source(key('creation')),kind);
    assert.equal(creation.blocks[2].params.result,'other spell fails');
    assert.equal(creation.blocks[1].params.minutes.gems,10);
    assert.ok(dependencyWarnings(creation.blocks.slice(1)).length);
  }
}
assert.deepEqual(run('evards-black-tentacles|PHB',1,'appear','enter','enter','end','next','start'),['enter','start']);
assert.deepEqual(run('evards-black-tentacles|XPHB',1,'appear','enter','end','next','start','end'),['appear','end']);
assert.equal(plans['evards-black-tentacles|XPHB'][1][2].ability,'STR');
assert.equal(plans['evards-black-tentacles|PHB'][1][2].ability,'DEX');
assert.match(plans['leomunds-tiny-hut|XPHB'][1][2].blockedMagic,/level 3/);
assert.equal(plans['wall-of-water|XGE'][3][2].refills,false);
assert.deepEqual(chainIndexes(source('wall-of-light|XGE'),5),[0,4,5]);
assert.deepEqual(pathIndexes(source('transmute-rock|XGE'),'Solidify'),[0,5,6]);
assert.deepEqual(run('transmute-rock|XGE',2,'enter','enter','end'),['enter','end']);
assert.equal(previewRecovery(rulesFor('rimes-binding-ice|FTD'),[{index:1,outcome:'end'}]).ended,true);
assert.equal(previewRecovery(rulesFor('maximilians-earthen-grasp|XGE'),[fail,{index:1,outcome:'end'}]).ended,true);
// A storm advances on the caster's clock. A tsunami has a round limit, not a turn reset.
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const storm=source('storm-of-vengeance|'+edition);
  const wave=source('tsunami|'+edition);
  assert.equal(storm.steps[0][2].radiusFt,modern?300:360);
  for(const kind of ['spell','item','potion']){
    const staged=(row,index)=>fork(row,kind,chainIndexes(row,index)).blocks[index].params.progression;
    const sequence=staged(storm,1);
    assert.equal(sequence.length,10);
    assert.equal(previewStages(sequence,2).current.effects.damage,modern?'4d6 acid':'1d6 acid');
    assert.equal(previewStages(sequence,3).current.effects.distinctTargets,6);
    assert.equal(previewStages(sequence,4).current.effects.damage,'2d6 bludgeoning');
    for(let n=5;n<=10;n++)assert.equal(previewStages(sequence,n).current.effects.damage,'1d6 cold');
    assert.equal(previewStages(sequence,10).next,null);
    sequence[4].effects.damage='custom';
    assert.equal(sequence[5].effects.damage,'1d6 cold');
    assert.equal(storm.steps[1][2].progression[4].effects.damage,'1d6 cold');
    const phases=staged(wave,2);
    assert.equal(phases.length,6);
    for(let i=0;i<6;i++){
      const {effects}=previewStages(phases,i+1).current;
      assert.equal(effects.damage,(6-i)+'d10 bludgeoning');
      assert.equal(effects.success,i?'no damage':'half');
      if(i)assert.equal(effects.maxPerRound,1);
    }
    assert.throws(()=>previewStages(phases,7));
  }
  const water=source('control-water|'+edition);
  assert.deepEqual(pathIndexes(water,'Flood'),[0,1,2]);
  assert.deepEqual(pathIndexes(water,'Whirlpool'),modern?[0,5,6,7]:[0,5,6,7,8]);
  assert.deepEqual(run(water.key,6,'start','enter','enter','end'),modern?['enter','end']:['start','enter']);
  assert.equal(water.steps[6][2].caughtOnFailure,!modern);
  assert.equal(plans['earthquake|'+edition][2][2].underStructure,modern?'forbidden':'automatic collapse');
  assert.equal(plans['earthquake|'+edition][4][2].damage,modern?'12d6 bludgeoning':'5d6 bludgeoning');
  assert.equal(plans['produce-flame|'+edition][1][2].endsOnThrow,!modern);
  assert.deepEqual(run('cordon-of-arrows|'+edition,1,'enter','enter','end'),['enter','end']);
}
assert.deepEqual(run('doomtide|FRHOF',2,'appear','overtaken','enter','end','next','end'),['appear','end']);
assert.deepEqual(run('spellfire-storm|FRHOF',1,'enter','end','next','end'),['enter','end']);
assert.deepEqual(chainIndexes(source('spellfire-storm|FRHOF'),2),[0,2]);
assert.equal(plans['spellfire-storm|FRHOF'][3][2].byMinimumSecondary[7].hours,24);
assert.equal(plans['doomtide|FRHOF'][3][2].minSecondary,5);
assert.deepEqual(pathIndexes(source('overgrow|GRIMHOLLOWPG24'),'Object'),[0,3]);
assert.equal(previewRecovery(rulesFor('ravenous-void|EGW'),[fail,{index:1,outcome:'end'}]).ended,true);
assert.deepEqual(chainIndexes(source('wither-and-bloom|SCC'),2),[0,2]);
assert.equal(plans['gravity-fissure|EGW'][2][2].success,'none');
assert.equal(plans['gravity-fissure|EGW'][1][2].success,'half');
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const familiar=source('find-familiar|'+edition);
  assert.equal(familiar.steps[1][2].canAttack,false);
  assert.equal(familiar.steps[3][2].cost,modern?'bonus action':'action');
  assert.deepEqual(pathIndexes(familiar,'Relay'),[0,1,4]);
  assert.deepEqual(pathIndexes(familiar,'Recall'),[0,5,6,7]);
  assert.equal(plans['animate-objects|'+edition][0][2].cost.huge,modern?3:8);
  assert.equal(plans['animate-objects|'+edition][1][2].rangeFt,500);
  assert.equal(plans['planar-binding|'+edition][1][2].durationBySlot[9],modern?'366 days':'year and day');
}
for(const key of ['conjure-elemental|PHB','conjure-fey|PHB']){
  assert.deepEqual(pathIndexes(source(key),'Break control'),[0,1,2,3]);
  assert.equal(plans[key][3][2].expiresMinutesFromSummon,60);
  assert.equal(plans[key][3][2].dismissible,false);
}
assert.throws(()=>pathIndexes(source('conjure-elemental|XPHB'),'Break control'));
assert.equal(plans['conjure-elemental|XPHB'][1][2].capacity,1);
assert.deepEqual(run('conjure-celestial|XPHB',1,'appear','enter','end','next','overtaken'),['appear','overtaken']);
assert.deepEqual(pathIndexes(source('infernal-calling|XGE'),'Talisman'),[0,4]);
assert.deepEqual(pathIndexes(source('infernal-calling|XGE'),'Contest'),[0,1,2,3]);
assert.equal(plans['infernal-calling|XGE'][3][2].minutes,'3d6');
assert.equal(plans['summon-greater-demon|XGE'][3][2].rounds,'1d6');
assert.equal(plans['flock-of-familiars|LLK'][2][2].maxRelaysPerTurn,1);
assert.equal(plans['undead-enthrallment|GRIMHOLLOWPG24'][3][2].permanentAfterMaintainedDays,30);
assert.equal(plans['greater-animate-dead|GRIMHOLLOWPG24'][3][2].max,4);
assert.equal(plans['deryans-helpful-homunculi|FRHOF'][1][2].assistantCount,1);
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const hand=source('bigbys-hand|'+edition);
  assert.deepEqual(pathIndexes(hand,'Grasp'),[0,1,4,5]);
  assert.deepEqual(pathIndexes(hand,'Push'),[0,1,3]);
  assert.equal(hand.steps[4][2].save,modern?'DEX':undefined);
  assert.equal(hand.steps[5][2].bludgeoning,modern?'4d6':'2d6');
  const grip=source('telekinesis|'+edition);
  assert.deepEqual(pathIndexes(grip,'Object'),[0,3,4]);
  assert.deepEqual(pathIndexes(grip,'Creature'),[0,1,2]);
  assert.equal(grip.steps[3][2].maxLb,modern?undefined:1000);
  assert.equal(grip.steps[3][2].maxSize,modern?'Huge':undefined);
  assert.equal(grip.steps[4][2].save,modern?'STR':undefined);
  assert.equal(plans['mage-hand|'+edition][1][2].activateMagicItems,false);
  assert.equal(plans['mordenkainens-sword|'+edition][1][2].moveFt,modern?30:20);
  assert.equal(plans['drawmijs-instant-summons|'+edition][3][2].transport,false);
  const chest=source('leomunds-secret-chest|'+edition);
  assert.equal(chest.steps[1][2].ifEthereal,modern?'remains discoverable':'irretrievably lost');
  assert.deepEqual(pathIndexes(chest,'Recall'),[0,1,2]);
}
const infusion=source('emmelines-essence-infusion|GRIMHOLLOWPG24');
for(const [i,path] of ['Aberration','Celestial','Dragon','Fey','Fiend'].entries()){
  const indexes=pathIndexes(infusion,path);
  assert.deepEqual(indexes,i===4?[0,1,10]:[0,1,2+i*2,3+i*2]);
  const item=fork(infusion,'item',indexes);
  assert.equal(item.blocks[0].params.attuneCaster,true);
  assert.equal(item.blocks[1].params.permanentAfterYears,1);
  assert.equal(item.activation.trigger,'choose trigger');
}
assert.equal(plans['blade-of-disaster|TCE'][2][2].criticalTotal,'12d12');
assert.equal(plans['blade-of-disaster|FRHOF'][2][2].criticalTotal,undefined);
assert.equal(plans['jims-magic-missile|AI'][2][2].cancelAllHits,true);
assert.deepEqual(chainIndexes(source('crown-of-stars|XGE'),3),[0,1,2,3]);
assert.equal(plans['immovable-object|EGW'][0][2].tiers[6].supportLb,20000);
assert.equal(plans['songals-elemental-suffusion|FRHOF'][2][2].eachSecondaryMustSpendSlotAtLeast,2);
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const row=source('teleport|'+edition);
  const {order,inclusiveMax}=row.steps[1][2];
  assert.deepEqual(order,['mishap','similar','off','exact']);
  const expected={knownCircle:[0,0,0,100],linkedObject:[0,0,0,100],veryFamiliar:[5,8,11,76],
    casual:[33,10,10,47],onceOrDescribed:[43,10,20,27],falseDestination:[50,50,0,0]};
  for(const [name,counts] of Object.entries(expected)){
    const outcomes=Array.from({length:100},(_,i)=>inclusiveMax[name].findIndex(max=>i+1<=max));
    assert.deepEqual(order.map((_,i)=>outcomes.filter(n=>n===i).length),counts);
  }
  assert.equal(row.steps[2][2].reroll,true);
  assert.equal(row.steps[2][2].forcePerTravelerOrObject,'3d10');
  assert.equal(row.steps[4][2].one,modern?'east':'north');
  assert.deepEqual(pathIndexes(row,'Party'),[0,1,2,3,4,5]);
  assert.deepEqual(pathIndexes(row,'Object'),[0,1,2,3,4,6]);
  assert.equal(row.steps[6][2].maxSize,modern?'Large':undefined);
  assert.equal(plans['demiplane|'+edition].some(c=>c[0]==='exit'),modern);
  assert.equal(plans['dispel-evil-and-good|'+edition][2][2].requiresHit,!modern);
  assert.equal(plans['gate|'+edition][2][2].grantControl,false);
  assert.deepEqual(run('forbiddance|'+edition,1,'start','enter','enter','end'),modern?['enter','end']:['start','enter']);
  assert.deepEqual(run('symbol|'+edition,1,'appear','enter','enter','end','next','end'),
    modern?['appear','end']:['appear','enter','end','end']);
  const symbol=source('symbol|'+edition);
  assert.equal(symbol.steps[pathIndexes(symbol,'Discord').at(-1)][2].save,modern?'WIS':'CON');
  if(modern)assert.throws(()=>pathIndexes(symbol,'Insanity'));
  else assert.equal(pathIndexes(symbol,'Insanity').length,3);
  assert.equal(plans['hallow|'+edition][0][2].types.includes('aberration'),modern);
}
assert.deepEqual(pathIndexes(source('linked-glyphs|AITFR-AVT'),'Spell'),[0,1,3,4]);
assert.deepEqual(pathIndexes(source('linked-glyphs|AITFR-AVT'),'Alarm'),[0,1,2]);
assert.equal(previewRecovery(rulesFor('snare|XGE'),[fail,{index:1,outcome:'pass'}]).ended,true);
assert.equal(plans['dream-of-the-blue-veil|TCE'][1][2].caster,'cancel everyone');
assert.equal(plans['gate-seal|SATO'][0][2].untilDispelledAtSlot,6);
assert.equal(plans['temple-of-the-gods|XGE'][3][2].minimum,1);
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const wish=source('wish|'+edition);
  assert.deepEqual(pathIndexes(wish,'Duplicate'),[0]);
  for(const path of ['Object','Health','Resistance','Immunity','Redo','Custom']){
    const indexes=pathIndexes(wish,path);
    assert.equal(indexes[0],1);
    assert.equal(indexes.length,2);
  }
  assert.equal(wish.steps[3][2].additionalSelf,modern);
  if(modern)assert.deepEqual(pathIndexes(wish,'Learning'),[1,8]);
  else assert.throws(()=>pathIndexes(wish,'Learning'));
  const jar=plans['magic-jar|'+edition];
  if(modern)assert.deepEqual(jar[2][2].replaceOnly,['HP','HP dice','STR','DEX','CON','speed','senses']);
  else assert.deepEqual(jar[2][2].retain,['alignment','INT','WIS','CHA','own class features']);
  assert.equal(jar[1][2].successLockoutHours,24);
  assert.equal(plans['modify-memory|'+edition][2][2].lookbackBySlot[8],modern?'365 days':'one year');
  assert.equal(plans['phantasmal-force|'+edition][3][2].psychic,modern?'2d8':'1d6');
  assert.equal(plans['dream|'+edition][3][2].bodySampleDisadvantage,modern?undefined:true);
  assert.equal(plans['enhance-ability|'+edition].some(c=>c[4]==='CON'),!modern);
  assert.equal(plans['confusion|'+edition][1][2].deny.includes('bonus action'),modern);
  assert.equal(rulesFor('confusion|'+edition)[0].optional,!modern);
  assert.deepEqual(chainIndexes(source('divine-word|'+edition),2),[0,2]);
}
assert.deepEqual(plans['confusion|XPHB'][2][2].bands,['1','2-6','7-8','9-10']);
assert.deepEqual(plans['confusion|PHB'][2][2].bands,['1','2-6','7-8','9-10']);
assert.equal(plans['confusion|PHB'][2][2].direction,'d8 assigned directions');
assert.deepEqual(plans['confusion|XPHB'][2][2].directionD4,['north','east','south','west']);
assert.equal(previewRecovery(rulesFor('psychic-scream|XGE'),[fail,pass]).ended,true);
assert.equal(previewRecovery(rulesFor('incite-riot|GRIMHOLLOWPG24'),[{index:1,outcome:'end'}]).ended,true);
assert.equal(plans['illusory-dragon|XGE'][3][2].maxFt,60);
assert.equal(plans['catnap|XGE'][2][2].benefit,'short rest');
// Complete reviewed-key baseline. A base plan does not imply gameplay support.
assert.equal(Object.keys(plans).length,1037);
assert.equal(Object.keys(plans).filter(k=>k.endsWith('|XPHB')).length,391);
const gh=name=>source(name+'|GRIMHOLLOWPG24');
for(const [name,count] of [['perfection',6],['primordial-power',5],['steal-immortality',5],['elemental-exhalation',5]]){
  const row=gh(name);
  const options=new Set(row.steps.map(c=>c[4]).filter(Boolean));
  assert.equal(options.size,count);
  for(const option of options){
    const ids=pathIndexes(row,option);
    assert.equal(ids[0],0);
    if(name==='steal-immortality'){
      assert.equal(ids[1],1);
      assert.equal(fork(row,'item',ids).blocks[0].params.spendHPDice,9);
    }
  }
}
assert.deepEqual(gh('binding-pledge').steps[1][2].reveal,['distance','direction']);
assert.equal(gh('dazing-blast').steps[0][2].forceEitherWay,'2d6');
assert.equal(gh('seal-spellcasting').steps[1][2].endAfterSave,true);
assert.deepEqual(pathIndexes(gh('weave-numen'),'Interrupt'),[1,3]);
assert.equal(gh('weave-numen').steps[4][2].maxSpend,6);
assert.deepEqual(run('chains-of-beleth|GRIMHOLLOWPG24',2,'enter','enter','next','start'),['enter','start']);
assert.deepEqual(run('lifesink|GRIMHOLLOWPG24',1,'enter','enter','start'),['enter','enter','start']);
for(const key of ['cacophonic-shield|FRHOF','dirge|FRHOF']){
  assert.deepEqual(run(key,1,'overtaken','enter','end','next','end'),['overtaken','end']);
}
assert.equal(plans['dirge|FRHOF'][2][2].minimumSlotEach,4);
assert.equal(plans['elminsters-effulgent-spheres|FRHOF'][2][2].spendEvenOnMiss,1);
assert.equal(previewRecovery(rulesFor('wrack|GRIMHOLLOWPG24'),[fail,pass]).ended,true);
assert.deepEqual(chainIndexes(gh('sanguine-fusillade'),2),[0,1,2]);
assert.equal(gh('phoenix-flames').steps[3][2].minutes,10);
assert.deepEqual(pathIndexes(source('ceremony|XGE'),'Wedding'),[0,6]);
const percentages={'augury':25,'commune':25,'control-water':25,'divination':25,'guards-and-wards':50,
  'gust-of-wind':50,'leomunds-secret-chest':5,'sending':5,'wish':33};
const chanceRows=Object.entries(plans).flatMap(([key,steps])=>steps.filter(c=>c[2].chance).map(c=>[key,c[2]]));
assert.equal(chanceRows.length,19);
for(const edition of ['PHB','XPHB']){
  for(const [slug,percent] of Object.entries({...percentages,...(edition==='XPHB'?{slow:25}:{})})){
    const entry=chanceRows.find(([key])=>key===slug+'|'+edition)[1];
    assert.equal(entry.chance.percent,percent);
    assert.equal(Boolean(entry.cumulative),['commune','divination','augury','leomunds-secret-chest'].includes(slug));
  }
  const wishRow=source('wish|'+edition);
  assert.ok(pathIndexes(wishRow,'Duplicate').every(i=>!wishRow.steps[i][2].chance));
  assert.equal(plans['leomunds-secret-chest|'+edition][1][2].afterDays,60);
}
assert.deepEqual(plans['summon-lesser-demons|XGE'][0][2].countByD6,[2,2,4,4,8,8]);
assert.deepEqual(plans['chaos-bolt|XGE'][1][2].typeByD8,['acid','cold','fire','force','lightning','poison','psychic','thunder']);
assert.equal(plans['chaos-bolt|XGE'][1][2].extraD6PerSlotAbove1,1);
const legacyBody=plans['reincarnate|PHB'][1][2];
const outcomes=Array.from({length:100},(_,i)=>legacyBody.forms[legacyBody.d100InclusiveMax.findIndex(limit=>limit>=i+1)]);
assert.equal(outcomes[99],'tiefling');
assert.deepEqual(legacyBody.forms.map(form=>outcomes.filter(value=>value===form).length),[4,9,8,4,9,8,4,6,4,4,8,8,20,4]);
assert.deepEqual(plans['reincarnate|XPHB'][1][2].byD10,['aasimar','dragonborn','dwarf','elf','gnome','goliath','halfling','human','orc','tiefling']);
assert.match(plans['air-bubble|AAG'][0][2].multipleHeads,/shared/);
for(const kind of ['spell','item','potion']){
  const params=row=>fork(row,kind).blocks.map(b=>b.params);
  const consume=params(gh('consumption'))[2];
  const a={target:'A',outcome:'pass'},b={target:'B',outcome:'fail'};
  assert.deepEqual(previewConsumption(consume,['A','B'],7,[a,b]),{active:['B'],repeats:[{target:'B',amount:7}]});
  assert.deepEqual(previewConsumption(consume,['A','B'],7,[a,b],'target'),
    {active:['B'],repeats:[{target:'B',amount:7}]});
  assert.deepEqual(previewConsumption(consume,['A','B'],7,[a],'spell').active,[]);
  assert.throws(()=>previewConsumption(consume,['A','B'],7,[a,b],'spell'));
  const tentacles=params(source('evards-black-tentacles|PHB'))[4];
  assert.equal(params(source('evards-black-tentacles|PHB'))[1].skipStartIfRestrainedByThisSpell,true);
  assert.deepEqual(previewTentacles(tentacles,true),{automatic:'3d6',save:false});
  assert.deepEqual(previewTentacles(tentacles,false),{automatic:null,save:true});
  assert.deepEqual(previewTentacles(tentacles,true,'automatic only'),{automatic:'3d6',save:false});
  assert.deepEqual(previewTentacles(tentacles,true,'automatic plus save'),{automatic:'3d6',save:true});
  const ghost=params(gh('little-death'))[1];
  assert.equal(previewGhost(ghost,9,26),9);
  assert.equal(previewGhost(ghost,9,26,'before casting'),9);
  assert.equal(previewGhost(ghost,9,26,'maximum'),26);
  assert.equal(previewGhost(ghost,9,26,'DM',13),13);
  assert.throws(()=>previewGhost(ghost,9,26,'DM',0));
  for(const row of [gh('arboreal-curse'),source('flesh-to-stone|PHB'),source('flesh-to-stone|XPHB')]){
    const repeat=params(row).find(block=>block.track);
    assert.equal(repeat.repeatAt,'target turn end');
    assert.equal(previewTrack(repeat.track,['fail','fail'],'count').result,repeat.track.onFailure);
    assert.equal(previewTrack(repeat.track,['fail','fail']).result,repeat.track.onFailure);
    assert.equal(previewTrack({...repeat.track,opening:'exclude'},['fail','fail']).result,null);
  }
  const arrows=params(source('flame-arrows|XGE'));
  const draws=Array.from({length:12},(_,i)=>({event:'draw',id:String(i)}));
  const hit={event:'hit',id:'11'},miss={event:'miss',id:'0'};
  const last=previewQuiver(arrows,3,[...draws,hit,miss]);
  assert.equal(last.remaining,0);
  assert.equal(last.active.length,10);
  assert.deepEqual(last.bonuses,[{id:'11',extra:'1d6',type:'fire'}]);
  assert.equal(previewQuiver(arrows,4,draws).remaining,2);
  assert.throws(()=>previewQuiver(arrows,3,[...draws,{event:'draw',id:'12'}]));
  assert.throws(()=>previewQuiver(arrows,3,[...draws,hit,hit]));
  assert.throws(()=>previewQuiver(arrows,3,[draws[0],miss,draws[0]]));
  assert.throws(()=>previewQuiver(arrows,2,[]));
  const threshold=params(gh('creeping-death'))[2];
  const ok={kind:'pass',total:5},bad={kind:'fail',total:7};
  const loss={kind:'loss',before:25,after:20};
  const rolls=[ok,bad,ok,ok];
  assert.deepEqual(previewThreshold(threshold,9,rolls),{threshold:22,successes:3,ended:true,dead:false});
  assert.equal(previewThreshold(threshold,9,[ok,bad,ok,loss]).dead,true);
  assert.equal(previewThreshold(threshold,9,[ok,bad,loss]).dead,false);
  assert.throws(()=>previewThreshold(threshold,9,[...rolls,loss]));
  assert.throws(()=>previewThreshold(threshold,9,[{kind:'pass',total:13}]));
  for(const edition of ['PHB','XPHB']){
    const modern=edition==='XPHB';
    const wall=params(source('wall-of-thorns|'+edition));
    const timeline=['appear','enter','enter','end','next','end'];
    const events=i=>previewTiming(wall[i].timing,timeline).filter(x=>x.eligible).map(x=>x.event);
    assert.deepEqual(events(1),['appear']);
    assert.deepEqual(events(4),modern?['enter','end']:['enter','end','end']);
    assert.equal(wall[3].type,'piercing');
    assert.equal(wall[6].type,'slashing');
    const shape=source('true-polymorph|'+edition);
    const branch=fork(shape,kind,chainIndexes(shape,12)).blocks;
    assert.deepEqual(branch.map(b=>b.index),[0,2,9,12]);
    assert.deepEqual(branch.at(-1).params.endEvents,modern?['death','destruction']:['zero HP','death','destruction']);
    if(!modern)for(const path of ['Object to creature','Creature to object','Creature to creature']){
      const duration=fork(shape,kind,pathIndexes(shape,path)).blocks.find(b=>b.operation==='duration');
      assert.deepEqual(duration.params.decision,{by:'DM',onDestruction:'revert',survival:'adjudicate after reversion'});
    }
  }
}
for(const kind of ['spell','item','potion']){
  const params=key=>fork(source(key),kind).blocks.map(b=>b.params);
  const grim=slug=>params(slug+'|GRIMHOLLOWPG24');
  for(const edition of ['PHB','XPHB']){
    const key='magic-missile|'+edition;
    const darts=params(key);
    assert.equal(plans[key][1][1],'simultaneous');
    assert.deepEqual(previewDarts(darts,1,['A','B','A'],[1,4,3]),[
      {target:'A',damage:2,type:'force'},{target:'B',damage:5,type:'force'},{target:'A',damage:4,type:'force'}]);
    assert.equal(previewDarts(darts,9,Array(11).fill('A'),Array(11).fill(1)).length,11);
    assert.throws(()=>previewDarts(darts,1,['A','B','A'],[2]));
    assert.throws(()=>previewDarts(darts,2,['A','B','A'],[1,2,3]));
    assert.throws(()=>previewDarts(darts,1,['A','B','A'],[1,2,5]));
  }
  assert.deepEqual(params('leomunds-tiny-hut|PHB')[0].capacity,{caster:1,others:9});
  assert.equal(params('leomunds-tiny-hut|XPHB')[0].capacity,undefined);
  assert.equal(params('hunters-mark|PHB')[1].type,'triggering weapon damage type');
  assert.equal(params('hunters-mark|XPHB')[1].type,'force');
  assert.equal(grim('earth-worm')[2].cover.degree,'total');
  assert.equal(grim('flense')[0].initialSave,'CON');
  const lesson=grim('maelfas-quickened-class')[0];
  assert.deepEqual([3,4,5,6,7,8,9].map(slot=>previewLesson(lesson,slot)),
    ['1 day','1 day','10 days','10 days','30 days','30 days','one year']);
  assert.throws(()=>previewLesson(lesson,2));
  assert.equal(params('dirge|FRHOF')[1].speedUntil,'end of target next turn');
  const slumber=grim('somnolence');
  const target={current:10,maximum:20,sleeps:true,exhaustionImmune:false};
  assert.equal(previewSleep(slumber,9,target),'unaffected');
  assert.equal(previewSleep(slumber,10,target),'sleep 1 minute');
  assert.equal(previewSleep(slumber,20,target),'sleep 24 hours');
  assert.equal(previewSleep(slumber,20,{...target,sleeps:false}),'exempt');
  assert.equal(previewSleep(slumber,20,{...target,exhaustionImmune:true}),'exempt');
  const venom=grim('investiture-of-venom')[2];
  const [resist,immune,condition]=venom.defenses;
  assert.deepEqual(previewSuppression(venom,[immune,condition],immune),[condition]);
  assert.throws(()=>previewSuppression(venom,[immune,condition],resist));
  assert.throws(()=>previewSuppression(venom,[immune,condition],[immune,condition]));
  const breath=grim('suffocate')[1];
  assert.deepEqual([-4,0,4,5,9].map(mod=>previewBreath(breath,mod)),[5,5,5,6,10]);
  assert.throws(()=>previewBreath(breath,1.2));
  const vitae=grim('theft-of-vitae');
  assert.deepEqual(previewVitae(vitae,2,0),{status:'insufficient'});
  assert.deepEqual(previewVitae(vitae,2,1,8,6,11),{status:'ready',spent:1,necrotic:6,temporaryHP:15});
  assert.deepEqual(previewVitae(vitae,3,4,8,6,11),{status:'ready',spent:1,necrotic:6,temporaryHP:17});
  assert.equal(previewVitae(vitae,9,1,12,8,100).temporaryHP,85);
  assert.throws(()=>previewVitae(vitae,2,1,6,8,10));
  assert.throws(()=>previewVitae(vitae,1,1,8,4,10));
}
const queue=auditWorkshop();
assert.deepEqual(queue,[]);
const sampleQueue=auditWorkshop({'wish|example':[['x','y',{review:['a','b']}]],
  'revivify|example':[['x','y',{soul:{review:'confirm'}}]]});
assert.equal(sampleQueue.filter(r=>r.explicit).length,1);
assert.deepEqual(sampleQueue.map(r=>r.group),['Revival eligibility','DM or controller decision']);
const decisions=decisionRegister();
assert.equal(decisions.length,13);
assert.equal(new Set(decisions.map(x=>x.key)).size,13);
assert.equal(decisions.filter(x=>x.rule.by==='DM').length,7);
assert.equal(decisions.filter(x=>x.rule.transferOwnership===false).length,6);
assert.equal(auditWorkshop({example:[['x','y',{review:['a','b']}]]})[0].findings[0].field,'review.0');
for(const kind of ['spell','item','potion']){
  for(const {key,card,field,rule} of decisions){
    const row=source(key);
    const draft=fork(row,kind,chainIndexes(row,card-1));
    assert.equal(draft.draftOnly,true);
    assert.deepEqual(draft.blocks.at(-1).params[field],rule);
    assert.deepEqual(dependencyWarnings(draft.blocks),[]);
  }
  for(const edition of ['PHB','XPHB']){
    const modern=edition==='XPHB';
    for(const name of ['beast','person','monster']){
      const row=source('dominate-'+name+'|'+edition);
      const blocks=fork(row,kind).blocks;
      assert.equal(blocks[3].when,modern?'caster turn':'caster conscious');
      assert.equal(blocks[3].params.control.transferOwnership,false);
      assert.deepEqual(blocks[3].params.control.requires,['active charm','same plane']);
      assert.equal(blocks.some(b=>b.operation==='direct control'),!modern);
      assert.equal(blocks.find(b=>b.operation==='command reaction').params.cost,'both reactions');
      assert.equal(previewRecovery(rulesFor(row.key),[pass]).ended,true);
    }
    assert.equal(fork(source('move-earth|'+edition),kind).blocks[1].params.stability.automatic,false);
    const truth=fork(source('zone-of-truth|'+edition),kind).blocks[2].params;
    assert.ok(truth.mayRemainSilent&&truth.speech.evasionAllowed&&!truth.speech.forceAnswer);
  }
  const release=fork(source('imprisonment|XPHB'),kind).blocks[2].params.approval;
  assert.equal(release.withinYears,10);
  assert.equal(release.automaticTimeout,false);
  const wish=source('wish|XPHB');
  assert.equal(fork(wish,kind,pathIndexes(wish,'Custom')).blocks.at(-1).params.decision.automatic,false);
  assert.equal(fork(wish,kind,pathIndexes(wish,'Duplicate')).blocks[0].params.decision,undefined);
}
assert.equal(auditWorkshop({example:[['x','y',{failure:{review:'confirm'}}]]})[0].findings[0].field,'failure.review');
assert.match(gh('curse-of-insatiable-greed').steps[1][2].failure.applicationBasis,/inferred/);
for(const kind of ['spell','item','potion'])for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const gates={};
  for(const [slug,limit,unit] of [['revivify',1,'minute'],['raise-dead',10,'days'],
    ['reincarnate',10,'days'],['resurrection',100,'years'],['true-resurrection',200,'years']]){
    const row=source(slug+'|'+edition);
    const draft=fork(row,kind,chainIndexes(row,row.steps.length-1));
    const rule=draft.blocks[0].params;
    assert.equal(draft.blocks[0].operation,'review revival');
    assert.equal(rule.limit,limit);
    assert.equal(rule.unit,unit);
    assert.equal(rule.soul.consent,modern?'may refuse':'willing');
    if(modern){
      assert.equal(rule.soul.knowsCaster,true);
      assert.equal(rule.onReturn.attunement,'ended');
      assert.equal(rule.onReturn.exhaustionReduction,1);
    }else assert.equal(rule.onReturn,undefined);
    const check=changes=>previewRevival(rule,{unit,elapsed:limit,dead:true,body:'body',touched:true,
      oldAge:false,undeadNow:false,undeadAtDeath:false,humanoid:true,vitalParts:true,
      willing:true,free:true,dmConfirmed:true,...changes});
    gates[slug]=check;
    assert.equal(check({}).status,'eligible');
    assert.equal(check({elapsed:limit+0.01}).reason,'outside window');
    assert.equal(check({dead:false}).reason,'living');
    assert.equal(check({willing:false}).reason,'refused');
    assert.equal(check({willing:undefined}).status,'pending');
    assert.equal(check({free:false}).status,'blocked');
    if(!modern)assert.equal(check({free:undefined}).reason,'soul freedom');
    assert.equal(check({touched:false}).reason,'touch required');
    assert.equal(check({body:'unavailable',nameSpoken:true}).reason,'body required');
    assert.equal(check({body:'fragment'}).status,slug==='reincarnate'?'eligible':'blocked');
    assert.equal(check({oldAge:true}).status,['raise-dead','reincarnate'].includes(slug)?'eligible':'blocked');
    assert.throws(()=>check({elapsed:-1}));
    assert.throws(()=>check({elapsed:Infinity}));
    assert.throws(()=>check({unit:'seconds'}));
  }
  assert.equal(gates.revivify({dmConfirmed:false}).status,'eligible');
  assert.equal(gates.reincarnate({body:'fragment',humanoid:false}).reason,'humanoid required');
  assert.equal(gates['raise-dead']({vitalParts:false}).reason,'vital parts absent');
  assert.equal(gates.resurrection({vitalParts:false}).status,'eligible');
  for(const check of [gates['raise-dead'],gates.resurrection]){
    assert.equal(check({undeadAtDeath:true}).status,modern?'blocked':'eligible');
    assert.equal(check({undeadNow:true}).status,modern?'eligible':'blocked');
  }
  const restore=gates['true-resurrection'];
  const absent={body:'destroyed',touched:false,unoccupied:true,distanceFt:10,nameSpoken:true};
  assert.equal(restore({...absent,undeadAtDeath:true}).status,'eligible');
  assert.equal(restore({...absent,nameSpoken:false}).reason,'speak name');
  assert.equal(restore({...absent,distanceFt:11}).reason,'choose arrival space');
  assert.equal(restore({...absent,unoccupied:false}).status,'pending');
}
assert.equal(auditWorkshop({example:[['x','y',{guard:'review recursive links'}]]})[0].findings[0].field,'guard');

for(const kind of ['spell','item','potion']){
  const blocks=row=>fork(row,kind).blocks;
  const bond={id:'bond',target:'A',originator:'B',active:true};
  const tether={id:'tether',target:'B',originator:'A',active:true};
  const hit={kind:'damage',amount:6,recipient:'A'};
  const [, ,damage,heal]=blocks(source('tether-essence|EGW'));
  for(const edition of ['PHB','XPHB']){
    const copy=blocks(source('warding-bond|'+edition))[2];
    const first=previewCopy(copy,bond,hit);
    assert.deepEqual(first,{recipient:'B',kind:'damage',amount:6,trail:['bond']});
    assert.equal(previewCopy(copy,bond,{...hit,recipient:'B'}),null);
    assert.equal(previewCopy(copy,bond,{...hit,kind:'healing'}),null);
    assert.equal(previewCopy(copy,{...bond,active:false},hit),null);
    const back=previewCopy(damage,tether,{...first,amount:3});
    assert.deepEqual(back,{recipient:'A',kind:'damage',amount:3,trail:['bond','tether']});
    assert.equal(previewCopy(copy,bond,back),null);
    assert.equal(previewCopy(damage,tether,back),null);
    assert.deepEqual(previewCopy(copy,bond,hit),first);
  }
  for(const [block,eventKind] of [[damage,'damage'],[heal,'healing']]){
    for(const recipient of ['A','B']){
      const event={recipient,kind:eventKind,amount:4};
      const copy=previewCopy(block,tether,event);
      assert.equal(copy.recipient,recipient==='A'?'B':'A');
      assert.equal(copy.amount,4);
      assert.equal(previewCopy(block,tether,copy),null);
      assert.equal(previewCopy(block,tether,{...event,amount:0}),null);
      assert.equal(previewCopy(block,tether,{...event,recipient:'C'}),null);
    }
  }
  assert.throws(()=>previewCopy(damage,tether,{...hit,amount:-1}));
  assert.throws(()=>previewCopy(damage,{...tether,target:'A'},hit));
  const extra=blocks(gh('dark-sacrament'))[5].params;
  const mortality=blocks(gh('mortality'))[4].params;
  assert.deepEqual(previewExtra(extra,{amount:3,type:'radiant'}),{extra:'1d4',type:'radiant'});
  assert.equal(previewExtra(extra,{amount:3,type:'cold'}),null);
  assert.equal(previewExtra(mortality,{amount:0,type:'cold'}),null);
  assert.deepEqual(previewExtra(mortality,{amount:3,type:'necrotic'}),{extra:'1d4',type:'necrotic'});
  const pool=blocks(gh('circle-of-scarlet'))[4].params;
  assert.deepEqual(previewPool(pool,3,12),{keep:12,replace:30});
  assert.deepEqual(previewPool(pool,0,40),{keep:40,replace:null});
  assert.throws(()=>previewPool(pool,0.5,12));
  const shroud=blocks(gh('shroud-blood'));
  assert.equal(shroud[3].params.endsParent,false);
  const offer=(active,available)=>previewReaction(shroud[2].params,{active,available,spentDice:2});
  assert.deepEqual(offer(true,true),{optional:true,cost:'reaction',rounds:2});
  assert.equal(offer(true,false),null);
  assert.equal(offer(false,true),null);
}
assert.equal(auditWorkshop({example:[['x','y',{sub:{review:'check order'}}]]})[0].group,'Unclassified');
console.log('Workshop draft tests passed',Object.keys(plans).length,paths,'paths');
