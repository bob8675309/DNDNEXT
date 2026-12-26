// Research-only fixed, attached and independently movable sphere zones. Emits trigger candidates, never damage or live effects.
import assert from 'node:assert/strict';
import {sphereMembers} from './areaSaveShadow.mjs';
import {hexDistance} from '../../utils/encounterHex.js';
import {validateConcentrationShadow} from './concentrationShadow.mjs';
const MAX_ACTORS=128,MAX_ZONES=16,MAX_WORK=256,MAX_IDS=256;
const id=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=128;
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const plain=(v,keys)=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&
  Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const unique=(rows)=>new Set(rows).size===rows.length;
const phaseNames=['create','enter','exit','start','end'];
const motionPhases=['zone-enter','zone-exit'];
const zoneFields=['zoneId','caster','castId','recipeFingerprint','origin','radiusFeet','maxMembers','remaining','concentration','excluded','triggers','repeat'];
const stateFields=['mapRadius','actors','zones','usedIds','sequence','turnNumber','turn'];
const clone=s=>structuredClone(s);
const hex=(v,mapRadius)=>plain(v,['q','r'])&&int(v.q,-mapRadius,mapRadius)&&int(v.r,-mapRadius,mapRadius)&&hexDistance({q:0,r:0},v)<=mapRadius;
const recipeId=v=>typeof v==='string'&&/^sha256:[a-f0-9]{64}$/.test(v);
function members(state,z){
  return sphereMembers(z.origin,z.radiusFeet,state.actors.map(a=>({...a,eligible:a.eligible&&!z.excluded.includes(a.id)})),state.mapRadius);
}
function validateZone(state,z,live){
  const motion=Object.hasOwn(z??{},'motion');
  assert(plain(z,[...zoneFields,...(motion?['motion']:[]),...(live?['fired']:[])]),'invalid zone fields');
  assert(id(z.zoneId)&&id(z.caster)&&id(z.castId)&&recipeId(z.recipeFingerprint)&&state.actors.some(a=>a.id===z.caster));
  assert(hex(z.origin,state.mapRadius)&&int(z.radiusFeet,1,1280)&&int(z.maxMembers,1,MAX_ACTORS)&&int(z.remaining,1,32));
  assert(typeof z.concentration==='boolean'&&['each-event','once-per-turn','once-per-zone-lifetime'].includes(z.repeat));
  assert(Array.isArray(z.excluded)&&z.excluded.length<=MAX_ACTORS&&unique(z.excluded)&&z.excluded.every(x=>state.actors.some(a=>a.id===x)));
  if(motion){
    assert(z.motion?.kind==='movable'||z.motion?.kind==='attached','invalid motion kind');
    if(z.motion.kind==='movable')assert(plain(z.motion,['kind']),'invalid movable policy');
    else {
      assert(plain(z.motion,['kind','anchor']),'invalid attached policy');
      const anchor=state.actors.find(a=>a.id===z.motion.anchor);
      assert(anchor&&z.origin.q===anchor.q&&z.origin.r===anchor.r,'attached origin must match anchor');
    }
  }
  assert(Array.isArray(z.triggers)&&z.triggers.length>0&&unique(z.triggers)&&z.triggers.every(x=>phaseNames.includes(x)||(motion&&motionPhases.includes(x))));
  assert(members(state,z).length<=z.maxMembers,'zone member cap exceeded');
  if(live){
    assert(Array.isArray(z.fired)&&unique(z.fired)&&z.fired.every(x=>state.actors.some(a=>a.id===x)));
    assert(z.repeat!=='each-event'||z.fired.length===0);
  }
}
export function validatePersistentAreas(state){
  assert(plain(state,stateFields)&&int(state.mapRadius,0,256));
  assert(Array.isArray(state.actors)&&state.actors.length<=MAX_ACTORS&&unique(state.actors.map(a=>a.id)));
  for(const a of state.actors)assert(plain(a,['id','q','r','eligible'])&&id(a.id)&&hex({q:a.q,r:a.r},state.mapRadius)&&typeof a.eligible==='boolean');
  assert(Array.isArray(state.zones)&&state.zones.length<=MAX_ZONES&&state.zones.length*state.actors.length<=MAX_WORK,'zone work cap exceeded');
  assert(Array.isArray(state.usedIds)&&state.usedIds.length<=MAX_IDS&&unique(state.usedIds)&&state.usedIds.every(id));
  assert(unique(state.zones.map(z=>z.zoneId)));
  const castIdentity=new Map();
  for(const z of state.zones){
    validateZone(state,z,true);assert(state.usedIds.includes(z.zoneId));
    const prior=castIdentity.get(z.castId);
    if(prior)assert(prior.caster===z.caster&&prior.recipeFingerprint===z.recipeFingerprint&&prior.concentration===z.concentration,'conflicting zone cast identity');
    else castIdentity.set(z.castId,z);
  }
  assert(int(state.sequence,0,Number.MAX_SAFE_INTEGER)&&int(state.turnNumber,0,Number.MAX_SAFE_INTEGER));
  assert(state.turn===null||state.actors.some(a=>a.id===state.turn));
}
export function initPersistentAreas(mapRadius,actors){
  const state={mapRadius,actors:clone(actors),zones:[],usedIds:[],sequence:0,turnNumber:0,turn:null};
  validatePersistentAreas(state);return state;
}
// A trusted synthetic concentration snapshot must be supplied for every event.
// Missing cast ends dependent zones; a mismatched owner or recipe is rejected, not silently rebound.
function liveConcentration(z,snapshot){
  if(!z.concentration)return true;
  const found=snapshot.sessions.find(r=>r.castId===z.castId);
  if(!found)return false;
  assert(found.caster===z.caster&&found.recipeFingerprint===z.recipeFingerprint,'zone concentration identity mismatch');
  return true;
}
const eventFields={
  'start-turn':['actor'], 'end-turn':['actor'], 'move':['actor','to'],
  'create-zone':['zone'], 'move-zone':['zoneId','caster','castId','to'], 'tick-zone':['zoneId','caster','castId'], 'sync':[]
};
export function applyPersistentAreaEvent(state,event,concentration){
  validatePersistentAreas(state);validateConcentrationShadow(concentration);
  assert(event&&Object.hasOwn(eventFields,event.kind)&&plain(event,['kind','sequence',...eventFields[event.kind]]),'invalid event shape');
  assert(int(event.sequence,1,Number.MAX_SAFE_INTEGER)&&event.sequence===state.sequence+1,'duplicate or out-of-order event');
  const next=clone(state),removed=[],candidates=[];
  next.sequence=event.sequence;
  next.zones=next.zones.filter(z=>{if(liveConcentration(z,concentration))return true;removed.push({zoneId:z.zoneId,reason:'concentration-ended'});return false;});
  const fire=(z,actor,trigger)=>{
    if(!z.triggers.includes(trigger))return;
    if(z.repeat!=='each-event'&&z.fired.includes(actor))return;
    if(z.repeat!=='each-event')z.fired.push(actor);
    candidates.push({zoneId:z.zoneId,castId:z.castId,caster:z.caster,recipeFingerprint:z.recipeFingerprint,actor,trigger,
      sequence:event.sequence,turn:next.turnNumber});
  };
  const actor=event.actor===undefined?null:next.actors.find(a=>a.id===event.actor);
  switch(event.kind){
    case 'start-turn':
      assert(actor&&next.turn===null,'invalid turn start');
      next.turn=actor.id;next.turnNumber++;
      for(const z of next.zones){if(z.repeat==='once-per-turn')z.fired=[];if(members(next,z).includes(actor.id))fire(z,actor.id,'start');}
      break;
    case 'end-turn':
      assert(actor&&next.turn===actor.id,'invalid turn end');
      for(const z of next.zones)if(members(next,z).includes(actor.id))fire(z,actor.id,'end');
      next.turn=null;
      break;
    case 'move': {
      assert(actor&&next.turn!==null&&hex(event.to,next.mapRadius),'invalid movement');
      assert.equal(hexDistance(actor,event.to),1,'only adjacent fixture movement supported');
      const prior=new Map(next.zones.map(z=>[z.zoneId,new Set(members(next,z))]));
      Object.assign(actor,event.to);
      // Simultaneous anchor and zone movement: compare membership only after both move.
      for(const z of next.zones)if(z.motion?.kind==='attached'&&z.motion.anchor===actor.id)z.origin=clone(event.to);
      for(const z of next.zones)validateZone(next,z,true);
      for(const z of next.zones){
        const before=prior.get(z.zoneId),after=new Set(members(next,z));
        const attached=z.motion?.kind==='attached'&&z.motion.anchor===actor.id;
        // The moved anchor retains its relative position; other bearers are crossed
        // by zone motion, not creature movement. Fixed zones retain old semantics.
        const ids=attached?[...new Set([...before,...after])].sort():[actor.id];
        for(const a of ids){
          if(!before.has(a)&&after.has(a))fire(z,a,attached?'zone-enter':'enter');
          else if(before.has(a)&&!after.has(a))fire(z,a,attached?'zone-exit':'exit');
        }
      }
      break;
    }
    case 'move-zone': {
      const z=next.zones.find(z=>z.zoneId===event.zoneId);
      assert(z&&z.caster===event.caster&&z.castId===event.castId,'unknown or foreign zone movement');
      assert(z.motion?.kind==='movable'&&next.turn===z.caster,'zone movement requires movable policy and caster fixture turn');
      assert(hex(event.to,next.mapRadius)&&hexDistance(z.origin,event.to)===1,'only adjacent fixture zone movement supported');
      const before=new Set(members(next,z));
      z.origin=clone(event.to);
      validateZone(next,z,true);
      const after=new Set(members(next,z));
      for(const a of [...new Set([...before,...after])].sort()){
        if(!before.has(a)&&after.has(a))fire(z,a,'zone-enter');
        else if(before.has(a)&&!after.has(a))fire(z,a,'zone-exit');
      }
      break;
    }
    case 'create-zone':{
      assert(next.turn!==null,'zone creation requires an open fixture turn');
      assert(next.zones.length<MAX_ZONES&&next.usedIds.length<MAX_IDS&&(next.zones.length+1)*next.actors.length<=MAX_WORK,'zone work cap exceeded');
      validateZone(next,event.zone,false);
      const z={...clone(event.zone),fired:[]};
      assert(!next.usedIds.includes(z.zoneId),'zone identity already used');
      assert(liveConcentration(z,concentration),'missing active concentration');
      next.usedIds.push(z.zoneId);next.zones.push(z);
      for(const a of members(next,z))fire(z,a,'create');
      break;
    }
    case 'tick-zone':{
      const z=next.zones.find(z=>z.zoneId===event.zoneId);
      assert(z&&z.caster===event.caster&&z.castId===event.castId,'unknown or foreign duration tick');
      if(z.remaining===1){next.zones=next.zones.filter(a=>a.zoneId!==z.zoneId);removed.push({zoneId:z.zoneId,reason:'duration-ended'});}
      else z.remaining--;
      break;
    }
    case 'sync':break;
  }
  // The number of emitted candidates and geometry work are bounded; no roll or mutation of inputs.
  assert(candidates.length<=MAX_WORK);
  validatePersistentAreas(next);
  return {state:next,candidates,removed};
}
