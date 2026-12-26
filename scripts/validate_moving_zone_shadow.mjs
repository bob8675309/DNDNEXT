import assert from 'node:assert/strict';
import {initPersistentAreas,applyPersistentAreaEvent,validatePersistentAreas} from './lib/persistentAreaShadow.mjs';
import {initLingeringZoneConditions,applyLingeringZoneEvent} from './lib/lingeringZoneConditionShadow.mjs';
import {startConcentrationShadow,concentrationEventShadow} from './lib/concentrationShadow.mjs';
const fp='sha256:'+'a'.repeat(64);
const conc=startConcentrationShadow({sessions:[],effects:[]},{caster:'A',castId:'a',recipeFingerprint:fp,remaining:5},[]).state;
const dead=concentrationEventShadow(conc,{caster:'A',castId:'a',kind:'dead'}).state;
const actors=[{id:'A',q:0,r:0,eligible:true},{id:'B',q:1,r:0,eligible:true},{id:'T',q:2,r:0,eligible:true},{id:'L',q:-1,r:0,eligible:true},{id:'H',q:2,r:-1,eligible:false}];
const zone=(over={})=>({zoneId:'aura',caster:'A',castId:'a',recipeFingerprint:fp,origin:{q:0,r:0},radiusFeet:5,maxMembers:4,remaining:2,concentration:true,excluded:[],triggers:['enter','exit','zone-enter','zone-exit'],repeat:'each-event',motion:{kind:'attached',anchor:'A'},...over});
const run=(s,e,c=conc)=>applyPersistentAreaEvent(s,{sequence:s.sequence+1,...e},c);
const list=r=>r.candidates.map(c=>[c.zoneId,c.actor,c.trigger]);
const started=run(initPersistentAreas(8,actors),{kind:'start-turn',actor:'A'}).state;
const aura=run(started,{kind:'create-zone',zone:zone()});
assert.equal(aura.candidates.length,0);
const fixed=zone({zoneId:'fixed',concentration:false,origin:{q:-1,r:0},triggers:['enter','exit']});delete fixed.motion;
// Different cast: fixed/nonconcentration must not conflict with the aura's identity.
fixed.castId='b';
const both=run(aura.state,{kind:'create-zone',zone:fixed}).state;
const before=JSON.stringify(both);
const moved=run(both,{kind:'move',actor:'A',to:{q:1,r:0}});
assert.deepEqual(list(moved),[['aura','L','zone-exit'],['aura','T','zone-enter'],['fixed','A','exit']]);
assert.deepEqual(moved.state.zones.map(z=>z.origin),[{q:1,r:0},{q:-1,r:0}]);
assert.equal(moved.state.actors.find(a=>a.id==='A').q,1);
assert.equal(JSON.stringify(both),before);
assert(!moved.candidates.some(c=>c.zoneId==='aura'&&c.actor==='A')); // anchor never exits its own zone
const walker=run(moved.state,{kind:'move',actor:'T',to:{q:3,r:0}});
assert.deepEqual(list(walker),[['aura','T','exit']]);
const gone=run(both,{kind:'move',actor:'A',to:{q:1,r:0}},dead);
assert.deepEqual(gone.removed,[{zoneId:'aura',reason:'concentration-ended'}]);
assert.deepEqual(list(gone),[['fixed','A','exit']]);
const target=zone({zoneId:'target',origin:{q:1,r:0},motion:{kind:'attached',anchor:'B'}});
const attached=run(started,{kind:'create-zone',zone:target}).state;
const bMoved=run(attached,{kind:'move',actor:'B',to:{q:2,r:0}});
assert.deepEqual(list(bMoved),[['target','A','zone-exit']]);
assert.deepEqual(bMoved.state.zones[0].origin,{q:2,r:0});
const manual=zone({zoneId:'manual',motion:{kind:'movable'},repeat:'once-per-turn'});
const m=run(started,{kind:'create-zone',zone:manual}).state;
const moveZone=(s,to,over={})=>run(s,{kind:'move-zone',zoneId:'manual',caster:'A',castId:'a',to,...over});
const shifted=moveZone(m,{q:1,r:0});
assert.deepEqual(list(shifted),[['manual','L','zone-exit'],['manual','T','zone-enter']]);
assert.deepEqual(shifted.state.actors,m.actors); // no creature movement
assert.deepEqual(list(moveZone(shifted.state,{q:0,r:0})),[]); // one per bearer per turn, including exit then enter
let next=run(shifted.state,{kind:'end-turn',actor:'A'}).state;
next=run(next,{kind:'start-turn',actor:'B'}).state;
assert.throws(()=>moveZone(next,{q:0,r:0}),/caster fixture turn/);
next=run(next,{kind:'end-turn',actor:'B'}).state;
next=run(next,{kind:'start-turn',actor:'A'}).state;
assert.deepEqual(list(moveZone(next,{q:0,r:0})),[['manual','L','zone-enter'],['manual','T','zone-exit']]);
for(const bad of [{motion:{kind:'attached',anchor:'missing'}},{motion:{kind:'attached',anchor:'B'}},{motion:{kind:'movable',anchor:'A'}},{motion:{kind:'unknown'}},{motion:null},{origin:{q:1,r:0}}])assert.throws(()=>run(started,{kind:'create-zone',zone:zone(bad)}));
const invalidStatic=zone();delete invalidStatic.motion;assert.throws(()=>run(started,{kind:'create-zone',zone:invalidStatic}));
for(const [to,over] of [[{q:2,r:0},{}],[{q:0,r:0},{}],[{q:9,r:0},{}],[{q:1,r:0},{caster:'B'}],[{q:1,r:0},{castId:'foreign'}],[{q:1,r:0},{targets:['T']}],[{q:1,r:0},{zoneId:'foreign'}]])assert.throws(()=>moveZone(m,to,over));
assert.throws(()=>run(aura.state,{kind:'move-zone',zoneId:'aura',caster:'A',castId:'a',to:{q:1,r:0}}));
assert.throws(()=>applyPersistentAreaEvent(m,{sequence:m.sequence,kind:'sync'},conc));
const corrupt=structuredClone(aura.state);corrupt.zones[0].origin.q=1;assert.throws(()=>validatePersistentAreas(corrupt));
const noCross=zone({triggers:['enter','exit']});
const silent=run(started,{kind:'create-zone',zone:noCross}).state;
assert.equal(run(silent,{kind:'move',actor:'A',to:{q:1,r:0}}).candidates.length,0);
const cap=zone({zoneId:'cap',motion:{kind:'movable'},maxMembers:2,excluded:['A','L']});
const limited=run(started,{kind:'create-zone',zone:cap}).state;
// At (2,0) the excluded A,L and hidden H don't count. Use a tighter cap
// with an initial location containing one eligible member and then cross two.
const cap1=run(started,{kind:'create-zone',zone:zone({zoneId:'cap1',motion:{kind:'movable'},maxMembers:1,excluded:['A','L']})}).state;
const snap=JSON.stringify(cap1);
assert.throws(()=>run(cap1,{kind:'move-zone',zoneId:'cap1',caster:'A',castId:'a',to:{q:1,r:0}}),/member cap/);
assert.equal(JSON.stringify(cap1),snap);
assert.equal(run(limited,{kind:'move-zone',zoneId:'cap',caster:'A',castId:'a',to:{q:1,r:0}}).state.zones[0].origin.q,1);
const dur=run(shifted.state,{kind:'tick-zone',zoneId:'manual',caster:'A',castId:'a'}).state;
const expire=run(dur,{kind:'tick-zone',zoneId:'manual',caster:'A',castId:'a'});
assert.deepEqual(expire.removed,[{zoneId:'manual',reason:'duration-ended'}]);
// End-to-end composition: swept target fails a condition-only save; the
// independently moving aura does not route a damage roll or grant on exit.
const doEffect=(s,e,rec={},p=null,c=conc)=>applyLingeringZoneEvent(s,{sequence:s.recurring.area.sequence+1,...e},c,{recurring:{policy:null,saves:[],damageRolls:[],...rec},lingeringPolicy:p,recoverySaves:[]});
const id={zoneId:'sweep',caster:'A',castId:'a',recipeFingerprint:fp};
let es=doEffect(initLingeringZoneConditions(8,actors),{kind:'start-turn',actor:'A'}).state;
es=doEffect(es,{kind:'create-zone',zone:zone({...id,motion:{kind:'movable'},triggers:['zone-enter']})},{policy:{...id,conditions:[],damage:null,conditionSave:{ability:'wis',dc:14}}},{...id,condition:'restrained',duration:2,phase:'end',refresh:'keep',zoneEnd:'remove',recovery:null}).state;
const event={kind:'move-zone',zoneId:'sweep',caster:'A',castId:'a',to:{q:1,r:0}};
const esBefore=JSON.stringify(es);
assert.throws(()=>doEffect(es,event));
assert.equal(JSON.stringify(es),esBefore);
const swept=doEffect(es,event,{saves:[{zoneId:'sweep',actor:'T',ability:'wis',mode:'normal',faces:[13],bonus:0}]});
assert.deepEqual(swept.resolvedSaves.map(r=>[r.actor,r.trigger,r.save.passed]),[['T','zone-enter',false]]);
assert.deepEqual(swept.flags.map(f=>f.actor),['T']);
assert.deepEqual(swept.damage,[]);
const cleaned=doEffect(swept.state,{kind:'sync'},{},null,dead);
assert.equal(cleaned.flags.length,0);
// While-inside conditions are projected from the new geometry even if no
// zone-movement trigger is enabled. Leaving removes only that source.
const auraId={zoneId:'membership',caster:'A',castId:'a',recipeFingerprint:fp};
let ws=doEffect(initLingeringZoneConditions(8,actors),{kind:'start-turn',actor:'A'}).state;
ws=doEffect(ws,{kind:'create-zone',zone:zone({...auraId,triggers:['enter']})},{policy:{...auraId,conditions:['restrained'],damage:null}}).state;
const fixedId={zoneId:'other',caster:'A',castId:'b',recipeFingerprint:fp};
const f=zone({...fixedId,concentration:false,origin:{q:-1,r:0},triggers:['enter']});delete f.motion;
ws=doEffect(ws,{kind:'create-zone',zone:f},{policy:{...fixedId,conditions:['restrained'],damage:null}}).state;
const newMembership=doEffect(ws,{kind:'move',actor:'A',to:{q:1,r:0}});
assert.deepEqual(newMembership.addedGrants.map(g=>[g.zoneId,g.actor]),[['membership','T']]);
assert.deepEqual(newMembership.removedGrants.map(g=>[g.zoneId,g.actor]),[['membership','L'],['other','A']]);
assert.deepEqual(newMembership.flags.find(x=>x.actor==='L').sources.map(x=>x.zoneId),['other']);
assert.equal(newMembership.damage.length,0);assert.equal(newMembership.resolvedSaves.length,0);
console.log('PASS moving areas: attached anchor co-movement, distinct actor and sweep triggers, manual movement, duplicate suppression, overlapping fixed zones');
console.log('PASS moving areas: identity, turn, adjacency and bounds denial, no hidden targets, immutable failed projections, condition-only sweep and cleanup');
