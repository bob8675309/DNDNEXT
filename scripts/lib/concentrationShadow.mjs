// P2 research only: deterministic concentration ownership and cleanup.
// No live actor authority, RNG, clock, persistence, or command replay ledger.
import assert from 'node:assert/strict';
import {validateEffects} from './timedEffectShadow.mjs';

const MAX_SESSIONS = 32;
const ident = value => typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= 128;
const fingerprint = value => typeof value === 'string' && /^sha256:[a-f0-9]{64}$/.test(value);
const sessionKeys = ['caster','castId','recipeFingerprint','remaining'];
const effectKeys = ['source','bearer','key','kind','expiryActor','phase','remaining','amount','concentrationId'];
const record = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const only = (value, keys) => record(value) && Object.keys(value).every(key=>keys.includes(key));
const copy = state => ({sessions:state.sessions.map(row=>({...row})),effects:state.effects.map(row=>({...row}))});

function validateSession(row) {
  assert(only(row,sessionKeys) && ident(row.caster) && ident(row.castId) && fingerprint(row.recipeFingerprint));
  assert(Number.isSafeInteger(row.remaining) && row.remaining >= 1 && row.remaining <= 32);
}

export function validateConcentrationShadow(state) {
  assert(only(state,['sessions','effects']) && Array.isArray(state.sessions) && state.sessions.length <= MAX_SESSIONS);
  const casts = new Map();
  const casters = new Set();
  for (const row of state.sessions) {
    validateSession(row);
    assert(!casters.has(row.caster),'multiple concentration sessions for caster');
    assert(!casts.has(row.castId),'duplicate active cast identity');
    casters.add(row.caster);
    casts.set(row.castId,row);
  }
  validateEffects(state.effects);
  for (const effect of state.effects) {
    assert(only(effect,effectKeys) && ident(effect.source) && ident(effect.bearer) && ident(effect.key));
    if (Object.hasOwn(effect,'amount')) assert(Number.isSafeInteger(effect.amount) && effect.amount >= 0 && effect.amount <= 1000);
    if (Object.hasOwn(effect,'concentrationId')) {
      assert(ident(effect.concentrationId));
      const owner = casts.get(effect.concentrationId);
      assert(owner && owner.caster === effect.source,'orphan or foreign concentration effect');
    }
  }
}

function withoutCast(state, castId) {
  const removed = state.effects.filter(row=>row.concentrationId===castId).map(row=>({...row}));
  const next = copy({sessions:state.sessions.filter(row=>row.castId!==castId),
    effects:state.effects.filter(row=>row.concentrationId!==castId)});
  return {state:next,removed};
}

// Supply only a completed synthetic start, not an attempted spell. Validate
// the entire replacement before returning; never clear the old session on a
// rejected candidate. Other active effects cannot be silently overwritten.
export function startConcentrationShadow(state, session, incoming) {
  validateConcentrationShadow(state);
  validateSession(session);
  assert(Array.isArray(incoming) && incoming.length <= 128);
  assert(!state.sessions.some(row=>row.castId===session.castId),'active cast identity already used');
  for (const row of incoming) {
    assert(only(row,effectKeys) && row.source===session.caster && row.concentrationId===session.castId,
      'incoming effects require exact cast and caster identity');
  }
  const prior = state.sessions.find(row=>row.caster===session.caster);
  const result = prior ? withoutCast(state,prior.castId) : {state:copy(state),removed:[]};
  result.state.sessions.push({...session});
  result.state.effects.push(...incoming.map(row=>({...row})));
  validateConcentrationShadow(result.state);
  return {status:prior?'replaced':'started',endedCast:prior?.castId??null,...result};
}

// Event identity is supplied by a synthetic trusted fixture. A future
// authoritative caller must separately validate damage, duration, saves,
// permission, ordering and replay. Duration ticks are explicit abstract units.
const eventKinds = new Set(['damage-check','incapacitated','dead','voluntary-end','duration-tick']);
export function concentrationEventShadow(state,event) {
  validateConcentrationShadow(state);
  assert(only(event,['caster','castId','kind','passed']) && ident(event.caster) && ident(event.castId) && eventKinds.has(event.kind));
  if (event.kind==='damage-check') assert(typeof event.passed==='boolean','resolved check required');
  else assert(!Object.hasOwn(event,'passed'),'unexpected check result');
  const current=state.sessions.find(row=>row.castId===event.castId);
  if (!current) return {status:'stale',state:copy(state),removed:[]};
  assert.equal(current.caster,event.caster,'foreign cast event');
  if (event.kind==='damage-check' && event.passed)
    return {status:'maintained',state:copy(state),removed:[]};
  if (event.kind==='duration-tick' && current.remaining>1) {
    const next=copy(state);
    next.sessions.find(row=>row.castId===event.castId).remaining--;
    validateConcentrationShadow(next);
    return {status:'ticked',state:next,removed:[]};
  }
  const result=withoutCast(state,current.castId);
  validateConcentrationShadow(result.state);
  return {status:'ended',reason:event.kind,...result};
}
