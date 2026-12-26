// Research-only cast initiation boundary. No actual action, slot, clock, permission or persistence authority.
import assert from 'node:assert/strict';
import {validateConcentrationShadow,startConcentrationShadow,concentrationEventShadow} from './concentrationShadow.mjs';
const MAX_ATTEMPTS=128; // synthetic fixture capacity, never a gameplay cap
const identityKeys=['caster','castId','recipeFingerprint','remaining'];
const recordKeys=[...identityKeys,'status'];
const plain=(v,keys)=>v!==null && typeof v==='object' && Object.getPrototypeOf(v)===Object.prototype &&
  Object.keys(v).length===keys.length && keys.every(k=>Object.hasOwn(v,k));
const id=v=>typeof v==='string' && v.trim()===v && v.length>0 && v.length<=128;
const fingerprint=v=>typeof v==='string' && /^sha256:[a-f0-9]{64}$/.test(v);
const validIntent=r=>id(r.caster)&&id(r.castId)&&fingerprint(r.recipeFingerprint)&&
  Number.isSafeInteger(r.remaining)&&r.remaining>=1&&r.remaining<=32;
const copyConcentration=s=>({sessions:s.sessions.map(r=>({...r})),effects:s.effects.map(r=>({...r}))});
const copy=s=>({concentration:copyConcentration(s.concentration),attempts:s.attempts.map(r=>({...r}))});
const matches=(r,event)=>r.caster===event.caster&&r.castId===event.castId&&r.recipeFingerprint===event.recipeFingerprint;

// Seed only a verified synthetic snapshot. Historic cast IDs before this snapshot are not known.
export function initCastingShadow(concentration) {
  validateConcentrationShadow(concentration);
  const state={concentration:copyConcentration(concentration),
    attempts:concentration.sessions.map(r=>({...r,status:'completed'}))};
  validateCastingShadow(state);
  return state;
}

export function validateCastingShadow(state) {
  assert(plain(state,['concentration','attempts']));
  validateConcentrationShadow(state.concentration);
  assert(Array.isArray(state.attempts)&&state.attempts.length<=MAX_ATTEMPTS);
  const used=new Map(),pending=new Set();
  for(const r of state.attempts) {
    assert(plain(r,recordKeys)&&validIntent(r)&&['pending','completed','cancelled'].includes(r.status));
    assert(!used.has(r.castId),'duplicate fixture cast identity');
    used.set(r.castId,r);
    if(r.status==='pending'){
      assert(!pending.has(r.caster),'multiple pending concentration casts');
      pending.add(r.caster);
    }
  }
  for(const session of state.concentration.sessions){
    const origin=used.get(session.castId);
    assert(origin&&origin.status==='completed'&&matches(origin,session)&&session.remaining<=origin.remaining,
      'active concentration requires matching completed attempt');
    assert(!pending.has(session.caster),'pending cast cannot retain previous concentration');
  }
}

// Called only after upstream cast initiation is accepted. Invalid initiation cannot end an existing cast.
// Existing concentration is ended at initiation, not at successful effect materialization.
export function beginCastingShadow(state,intent) {
  validateCastingShadow(state);
  assert(plain(intent,identityKeys)&&validIntent(intent),'invalid cast intent');
  assert(state.attempts.length<MAX_ATTEMPTS,'fixture attempt capacity');
  assert(!state.attempts.some(r=>r.castId===intent.castId),'cast identity already used');
  assert(!state.attempts.some(r=>r.caster===intent.caster&&r.status==='pending'),'pending cast already exists');
  const next=copy(state);
  const prior=next.concentration.sessions.find(r=>r.caster===intent.caster);
  let removed=[];
  if(prior){
    const ended=concentrationEventShadow(next.concentration,{caster:prior.caster,castId:prior.castId,kind:'voluntary-end'});
    next.concentration=ended.state;
    removed=ended.removed;
  }
  next.attempts.push({...intent,status:'pending'});
  validateCastingShadow(next);
  return {status:'begun',endedCast:prior?.castId??null,removed,state:next};
}

function pendingAttempt(state,event) {
  validateCastingShadow(state);
  assert(plain(event,['caster','castId','recipeFingerprint'])&&id(event.caster)&&id(event.castId)&&fingerprint(event.recipeFingerprint),'invalid settlement identity');
  const attempt=state.attempts.find(r=>r.castId===event.castId);
  assert(attempt&&matches(attempt,event),'foreign or unknown casting identity');
  assert.equal(attempt.status,'pending','cast no longer pending');
  return attempt;
}

// Materialization separately revalidates all bound effects. Rejection leaves the pending state
// unchanged, including the prior concentration already ended at initiation.
export function completeCastingShadow(state,event,incoming) {
  const attempt=pendingAttempt(state,event);
  const {status,...session}=attempt;
  const result=startConcentrationShadow(state.concentration,session,incoming);
  const next=copy(state);
  next.concentration=result.state;
  next.attempts.find(r=>r.castId===event.castId).status='completed';
  validateCastingShadow(next);
  return {status:'completed',state:next};
}

// Upstream may choose cancellation after a genuine interruption/failure. No revival or effect mint.
export function cancelCastingShadow(state,event) {
  pendingAttempt(state,event);
  const next=copy(state);
  next.attempts.find(r=>r.castId===event.castId).status='cancelled';
  validateCastingShadow(next);
  return {status:'cancelled',state:next};
}
