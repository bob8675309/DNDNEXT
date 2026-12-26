// Synthetic lingering grants linked to damage-save or condition-only candidates. No live condition writes.
import assert from 'node:assert/strict';
import {initRecurringZoneEffects,applyRecurringZoneEvent,projectZoneGrants} from './recurringZoneEffectShadow.mjs';
import {resolveZoneSave,zoneSaveAbilities as abilities} from './zoneSaveShadow.mjs';
const clone=structuredClone;
const plain=(v,keys)=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&
  Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const id=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=128;
const identities=['zoneId','caster','castId','recipeFingerprint'];
const fields=[...identities,'condition','duration','phase','refresh','zoneEnd','recovery'];
const conditions=['blinded','deafened','poisoned','restrained'];
const same=(a,b)=>identities.every(k=>a[k]===b[k]);
const key=r=>JSON.stringify([r.zoneId,r.castId,r.actor,r.condition]);
const unique=arr=>new Set(arr).size===arr.length;
const MAX_GRANTS=256; // fixture bound, not gameplay
function validatePolicy(p){
  assert(plain(p,fields)&&[p.zoneId,p.caster,p.castId].every(id)&&typeof p.recipeFingerprint==='string'&&/^sha256:[a-f0-9]{64}$/.test(p.recipeFingerprint));
  assert(conditions.includes(p.condition)&&int(p.duration,1,32)&&['start','end'].includes(p.phase));
  assert(['keep','refresh'].includes(p.refresh)&&['remove','retain'].includes(p.zoneEnd));
  if(p.recovery!==null)assert(plain(p.recovery,['ability','dc'])&&abilities.includes(p.recovery.ability)&&int(p.recovery.dc,1,100));
}
function validate(state){
  assert(plain(state,['recurring','policies','lingering'])&&Array.isArray(state.policies)&&Array.isArray(state.lingering));
  projectZoneGrants(state.recurring);
  assert(state.lingering.length<=MAX_GRANTS&&unique(state.lingering.map(key))&&unique(state.policies.map(p=>p.zoneId)));
  for(const p of state.policies){
    validatePolicy(p);
    const z=state.recurring.area.zones.find(z=>z.zoneId===p.zoneId);
    const base=state.recurring.policies.find(b=>b.zoneId===p.zoneId);
    assert(z&&same(z,p)&&(base?.damage?.save||base?.conditionSave),'lingering policy must bind a live save zone');
  }
  for(const base of state.recurring.policies)if(base.conditionSave)assert(state.policies.some(p=>same(p,base)),'condition-only save requires effect policy');
  for(const g of state.lingering){
    assert(plain(g,[...fields,'actor','remaining'])&&id(g.actor)&&state.recurring.area.actors.some(a=>a.id===g.actor));
    const {actor,remaining,...p}=g;validatePolicy(p);
    assert(int(remaining,1,p.duration)&&state.recurring.area.usedIds.includes(p.zoneId));
    const live=state.recurring.area.zones.some(z=>z.zoneId===p.zoneId);
    const policy=state.policies.find(x=>x.zoneId===p.zoneId);
    if(live)assert.deepEqual(policy,p,'grant policy mismatch');
    else assert.equal(p.zoneEnd,'retain','orphan grant cannot survive zone removal');
  }
}
export function initLingeringZoneConditions(mapRadius,actors){
  return {recurring:initRecurringZoneEffects(mapRadius,actors),policies:[],lingering:[]};
}
function resolvedRecovery(input,g){
  assert(plain(input,['zoneId','castId','actor','condition','ability','mode','faces','bonus'])&&key(input)===key(g));
  const {ability,kept,total,dc,passed}=resolveZoneSave(g.recovery,input);
  return {zoneId:g.zoneId,castId:g.castId,actor:g.actor,condition:g.condition,ability,kept,total,dc,passed};
}
// Project effective flags as union of source contributions; no external source state is read or changed.
export function projectLingeringFlags(state){
  validate(state);
  const grants=[...projectZoneGrants(state.recurring),...state.lingering];
  const groups=new Map();
  for(const g of grants){
    const k=JSON.stringify([g.actor,g.condition]);
    if(!groups.has(k))groups.set(k,{actor:g.actor,condition:g.condition,sources:[]});
    groups.get(k).sources.push({zoneId:g.zoneId,castId:g.castId,kind:Object.hasOwn(g,'remaining')?'lingering':'while-inside'});
  }
  return [...groups.values()];
}
export function applyLingeringZoneEvent(state,event,concentration,inputs){
  validate(state);
  assert(plain(inputs,['recurring','lingeringPolicy','recoverySaves'])&&Array.isArray(inputs.recoverySaves));
  if(inputs.lingeringPolicy!==null){
    assert.equal(event.kind,'create-zone','unexpected lingering policy');
    validatePolicy(inputs.lingeringPolicy);
    assert(same(event.zone,inputs.lingeringPolicy)&&(inputs.recurring?.policy?.damage?.save||inputs.recurring?.policy?.conditionSave),'lingering application requires save policy');
  }
  if(event.kind==='create-zone'&&inputs.recurring?.policy?.conditionSave)assert(inputs.lingeringPolicy!==null,'condition-only save requires effect policy');
  const result=applyRecurringZoneEvent(state.recurring,event,concentration,inputs.recurring);
  const removedIds=new Set(result.removedZones.map(r=>r.zoneId));
  const next={recurring:result.state,policies:clone(state.policies.filter(p=>!removedIds.has(p.zoneId))),lingering:[]};
  if(inputs.lingeringPolicy!==null)next.policies.push(clone(inputs.lingeringPolicy));
  const removals=[],recoveries=[],applied=[];
  const boundary=event.kind==='start-turn'?'start':event.kind==='end-turn'?'end':null;
  const old=clone(state.lingering);
  // Fixture order: zone teardown, bearer expiry/recovery, then new failed-save application.
  // A new or refreshed grant does not consume its own application boundary.
  const expected=new Map(old.filter(g=>!(removedIds.has(g.zoneId)&&g.zoneEnd==='remove')&&
    boundary===g.phase&&event.actor===g.actor&&g.remaining>1&&g.recovery!==null).map(g=>[key(g),g]));
  assert.equal(inputs.recoverySaves.length,expected.size,'recovery save cardinality');
  const recoveryByKey=new Map();
  for(const r of inputs.recoverySaves){
    const k=key(r);assert(expected.has(k)&&!recoveryByKey.has(k),'unexpected or duplicate recovery save');
    recoveryByKey.set(k,resolvedRecovery(r,expected.get(k)));
  }
  for(const g of old){
    if(removedIds.has(g.zoneId)&&g.zoneEnd==='remove'){removals.push({grant:g,reason:'zone-ended'});continue;}
    if(boundary===g.phase&&event.actor===g.actor){
      if(g.remaining===1){removals.push({grant:g,reason:'duration-ended'});continue;}
      g.remaining--;
      const recovery=recoveryByKey.get(key(g));
      if(recovery){recoveries.push(recovery);if(recovery.passed){removals.push({grant:g,reason:'recovery-save'});continue;}}
    }
    next.lingering.push(g);
  }
  for(const r of result.resolvedSaves){
    const p=next.policies.find(p=>p.zoneId===r.zoneId);
    if(!p||r.save?.passed!==false)continue;
    assert(same(r,p));
    const grant={...clone(p),actor:r.actor,remaining:p.duration};
    const index=next.lingering.findIndex(g=>key(g)===key(grant));
    if(index<0){next.lingering.push(grant);applied.push({grant:clone(grant),status:'applied'});}
    else if(p.refresh==='refresh'){next.lingering[index]=grant;applied.push({grant:clone(grant),status:'refreshed'});}
  }
  validate(next);
  return {state:next,damage:result.damage,resolvedSaves:result.resolvedSaves,removedZones:result.removedZones,whileInside:result.grants,
    addedGrants:result.addedGrants,removedGrants:result.removedGrants,applied,removals,recoveries,flags:projectLingeringFlags(next)};
}
