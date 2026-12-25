// Research-only effect application policy. Not a persistence or combat executor.
import assert from 'node:assert/strict';
import {validateEffects} from './timedEffectShadow.mjs';

const ident = value => typeof value === 'string' && value.trim().length > 0;
const allowed = new Set(['reject-cross-source','replace-cross-source']);
function clone(row) { return {...row}; }
export function applyEffectShadow(active, incoming, {crossSource='reject-cross-source'}={}) {
  validateEffects(active);
  assert(allowed.has(crossSource));
  validateEffects([incoming]);
  const found=active.findIndex(row=>row.bearer===incoming.bearer && row.key===incoming.key);
  const before=found<0?null:active[found];
  if(before && before.source!==incoming.source && crossSource==='reject-cross-source')
    return {status:'conflict',active:active.map(clone),replaced:null};
  const next=active.map(clone);
  if(found<0) {next.push(clone(incoming));validateEffects(next);return {status:'applied',active:next,replaced:null};}
  assert.equal(before.kind,incoming.kind,'effect identity cannot change mechanical kind');
  next[found]=clone(incoming);
  validateEffects(next);
  return {status:before.source===incoming.source?'refreshed':'replaced',active:next,replaced:clone(before)};
}
export function removeEffectShadow(active, {bearer,key,source,requireSourceMatch=true}={}) {
  validateEffects(active);
  assert(ident(bearer)&&ident(key)&&typeof requireSourceMatch==='boolean');
  if(requireSourceMatch) assert(ident(source));
  const found=active.findIndex(row=>row.bearer===bearer && row.key===key);
  if(found<0) return {status:'absent',active:active.map(clone),removed:null};
  const previous=active[found];
  if(requireSourceMatch && previous.source!==source) return {status:'source-mismatch',active:active.map(clone),removed:null};
  return {status:'removed',active:active.filter((_,i)=>i!==found).map(clone),removed:clone(previous)};
}
