// Pure fixture composition: area event -> bounded save/damage projections and while-inside grants.
// No HP, conditions, RLS or combat authority writes. Policies are trusted synthetic inputs.
import assert from 'node:assert/strict';
import {initPersistentAreas,validatePersistentAreas,applyPersistentAreaEvent} from './persistentAreaShadow.mjs';
import {sphereMembers} from './areaSaveShadow.mjs';
import {controlledRolls} from './repeatShadow.mjs';
const clone=structuredClone;
const plain=(v,keys)=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&
  Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const unique=arr=>new Set(arr).size===arr.length;
const identity=['zoneId','caster','castId','recipeFingerprint'];
const same=(a,b)=>identity.every(k=>a[k]===b[k]);
const conditionKinds=['blinded','deafened','poisoned','restrained'];
const damageKinds=['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder'];
const abilities=['str','dex','con','int','wis','cha'];

function validatePolicy(zone,p){
  assert(plain(p,[...identity,'conditions','damage'])&&same(zone,p),'zone policy identity mismatch');
  assert(Array.isArray(p.conditions)&&p.conditions.length<=conditionKinds.length&&unique(p.conditions)&&p.conditions.every(c=>conditionKinds.includes(c)));
  assert(p.conditions.length>0||p.damage!==null,'empty zone policy');
  if(p.damage===null)return;
  const d=p.damage;
  assert(plain(d,['type','quantity','sides','scope','save'])&&damageKinds.includes(d.type)&&int(d.quantity,1,32)&&int(d.sides,2,100));
  assert(['per-zone-event','per-target-event'].includes(d.scope),'unsupported roll scope');
  if(d.save!==null)assert(plain(d.save,['ability','dc','success'])&&abilities.includes(d.save.ability)&&int(d.save.dc,1,100)&&['none','half'].includes(d.save.success));
}

function validate(state){
  assert(plain(state,['area','policies'])&&Array.isArray(state.policies));
  validatePersistentAreas(state.area);
  assert.equal(state.policies.length,state.area.zones.length);
  assert(unique(state.policies.map(p=>p.zoneId)));
  for(const z of state.area.zones)validatePolicy(z,state.policies.find(p=>p.zoneId===z.zoneId));
}

export function initRecurringZoneEffects(mapRadius,actors){
  return {area:initPersistentAreas(mapRadius,actors),policies:[]};
}

// A grant is a contribution, not a mutable game condition or a stacking bonus.
// Determine membership independently of trigger repeat suppression. Other zone or non-zone sources
// are not cleared by removing this contribution.
export function projectZoneGrants(state){
  validate(state);
  return state.area.zones.flatMap(z=>{
    const p=state.policies.find(p=>p.zoneId===z.zoneId);
    if(!p.conditions.length)return [];
    const members=sphereMembers(z.origin,z.radiusFeet,state.area.actors.map(a=>({...a,eligible:a.eligible&&!z.excluded.includes(a.id)})),state.area.mapRadius);
    return members.flatMap(actor=>p.conditions.map(condition=>({zoneId:z.zoneId,caster:z.caster,castId:z.castId,recipeFingerprint:z.recipeFingerprint,actor,condition})));
  });
}
const grantKey=g=>JSON.stringify([g.zoneId,g.castId,g.actor,g.condition]);
const candidateKey=c=>JSON.stringify([c.zoneId,c.actor]);
const damageKey=(c,d)=>JSON.stringify([c.zoneId,d.scope==='per-zone-event'?null:c.actor]);

function exactRows(rows,expected,key,fields,label){
  assert(Array.isArray(rows)&&rows.length===expected.size,label+' cardinality');
  const found=new Map();
  for(const row of rows){
    assert(plain(row,fields),label+' shape');
    const k=key(row);
    assert(expected.has(k)&&!found.has(k),label+' unexpected or duplicate identity');
    found.set(k,row);
  }
  return found;
}

export function applyRecurringZoneEvent(state,event,concentration,inputs){
  validate(state);
  assert(plain(inputs,['policy','saves','damageRolls']),'invalid resolution inputs');
  if(event?.kind==='create-zone')validatePolicy(event.zone,inputs.policy);
  else assert.equal(inputs.policy,null,'unexpected policy change');
  const before=projectZoneGrants(state);
  const projected=applyPersistentAreaEvent(state.area,event,concentration);
  const next={area:projected.state,policies:clone(state.policies.filter(p=>projected.state.zones.some(z=>z.zoneId===p.zoneId)))};
  if(event.kind==='create-zone')next.policies.push(clone(inputs.policy));
  validate(next);
  const policyByZone=new Map(next.policies.map(p=>[p.zoneId,p]));
  const candidates=projected.candidates.filter(c=>policyByZone.get(c.zoneId).damage!==null);
  const expectedSaves=new Set(candidates.filter(c=>policyByZone.get(c.zoneId).damage.save!==null).map(candidateKey));
  const saves=exactRows(inputs.saves,expectedSaves,candidateKey,['zoneId','actor','ability','mode','faces','bonus'],'save');
  const pending=candidates.map(c=>{
    const d=policyByZone.get(c.zoneId).damage;
    let save=null,fraction='full';
    if(d.save){
      const r=saves.get(candidateKey(c));
      assert.equal(r.ability,d.save.ability,'save ability mismatch');
      assert(['normal','advantage','disadvantage'].includes(r.mode)&&int(r.bonus,-100,100),'invalid resolved save modifier');
      assert(Array.isArray(r.faces)&&r.faces.length===(r.mode==='normal'?1:2)&&r.faces.every(f=>int(f,1,20)),'invalid controlled d20');
      const face=r.mode==='advantage'?Math.max(...r.faces):Math.min(...r.faces);
      const total=face+r.bonus,passed=total>=d.save.dc;
      save={ability:r.ability,mode:r.mode,faces:[...r.faces],kept:face,bonus:r.bonus,total,dc:d.save.dc,passed};
      if(passed)fraction=d.save.success;
    }
    return {c,d,save,fraction};
  });
  const expectedRolls=new Set(pending.filter(r=>r.fraction!=='none').map(r=>damageKey(r.c,r.d)));
  const rolls=exactRows(inputs.damageRolls,expectedRolls,r=>JSON.stringify([r.zoneId,r.actor]),['zoneId','actor','faces'],'damage');
  const totals=new Map();
  // Reuse the existing controlled dice primitive with one cache per explicit event group.
  for(const {c,d,fraction} of pending){
    if(fraction==='none')continue;
    const key=damageKey(c,d);
    if(totals.has(key))continue;
    const r=rolls.get(key);
    assert(Array.isArray(r.faces)&&r.faces.length===d.quantity&&r.faces.every(f=>int(f,1,d.sides)),'invalid damage faces');
    const roll=controlledRolls([r.faces]);
    totals.set(key,roll({rollGroup:'zone-event',dice:{sides:d.sides,quantity:{kind:'fixed',value:d.quantity},rollScope:'once-per-cast'}},{target:c.actor}));
  }
  const damage=pending.map(({c,d,save,fraction})=>{
    const raw=fraction==='none'?null:totals.get(damageKey(c,d));
    return {...c,type:d.type,save,fraction,raw,amount:fraction==='none'?0:fraction==='half'?Math.floor(raw/2):raw};
  });
  const after=projectZoneGrants(next),oldKeys=new Set(before.map(grantKey)),newKeys=new Set(after.map(grantKey));
  return {state:next,damage,removedZones:projected.removed,grants:after,
    addedGrants:after.filter(g=>!oldKeys.has(grantKey(g))),removedGrants:before.filter(g=>!newKeys.has(grantKey(g)))};
}
