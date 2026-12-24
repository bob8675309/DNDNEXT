// Research-only deterministic effect projection. No runtime imports or writes.
import assert from 'node:assert/strict';

const kinds = new Set(['speedPenalty','opportunityBlock','healingBlock','incomingAdvantage','outgoingDisadvantage','savePenalty']);
const id = v => typeof v === 'string' && v.length > 0;
const integer = (v,min,max) => Number.isInteger(v) && v >= min && v <= max;
export function validateEffects(rows) {
  assert(Array.isArray(rows) && rows.length <= 128);
  const keys = new Set();
  for (const r of rows) {
    assert(id(r.source) && id(r.bearer) && id(r.key) && kinds.has(r.kind));
    assert(['source','bearer'].includes(r.expiryActor) && ['start','end'].includes(r.phase));
    assert(integer(r.remaining,1,32));
    if (r.kind === 'speedPenalty') assert(integer(r.amount,0,1000));
    const key = JSON.stringify([r.bearer,r.key]);
    assert(!keys.has(key),'duplicate effect identity');
    keys.add(key);
  }
}
export function advanceBoundary(rows, actor, phase) {
  validateEffects(rows);
  assert(id(actor) && ['start','end'].includes(phase));
  return rows.flatMap(r => {
    if (r.phase !== phase || r[r.expiryActor] !== actor) return [{...r}];
    return r.remaining === 1 ? [] : [{...r,remaining:r.remaining-1}];
  });
}
export function restrictions(rows,bearer,baseSpeed) {
  validateEffects(rows);
  assert(id(bearer) && integer(baseSpeed,0,1000));
  const own=rows.filter(r=>r.bearer===bearer);
  return {speed:Math.max(0,baseSpeed-Math.max(0,...own.filter(r=>r.kind==='speedPenalty').map(r=>r.amount))),
    opportunityBlocked:own.some(r=>r.kind==='opportunityBlock'),
    healingBlocked:own.some(r=>r.kind==='healingBlock')};
}
export function attackProjection(rows,attacker,target,{baseAdvantage=false,baseDisadvantage=false,commit=false}={}) {
  validateEffects(rows);
  assert(id(attacker)&&id(target)&&[baseAdvantage,baseDisadvantage,commit].every(v=>typeof v==='boolean'));
  const matches=r=>(r.kind==='incomingAdvantage'&&r.bearer===target)||(r.kind==='outgoingDisadvantage'&&r.bearer===attacker);
  // The original resolver consumes one rider per direction. Do not invent
  // generalized stacking semantics for multiple qualifying one-shot effects.
  assert(rows.filter(r=>matches(r)&&r.kind==='incomingAdvantage').length<=1,'multiple incoming riders outside bounded proof');
  assert(rows.filter(r=>matches(r)&&r.kind==='outgoingDisadvantage').length<=1,'multiple outgoing riders outside bounded proof');
  const adv=baseAdvantage||rows.some(r=>matches(r)&&r.kind==='incomingAdvantage');
  const dis=baseDisadvantage||rows.some(r=>matches(r)&&r.kind==='outgoingDisadvantage');
  return {mode:adv===dis?'normal':adv?'advantage':'disadvantage',
    consumed:commit?rows.filter(matches).map(r=>({bearer:r.bearer,key:r.key})):[],
    remaining:rows.filter(r=>!commit||!matches(r)).map(r=>({...r}))};
}
export function saveProjection(rows,bearer,{commit=false,face}={}) {
  validateEffects(rows);
  assert(id(bearer)&&typeof commit==='boolean');
  const matches=r=>r.kind==='savePenalty'&&r.bearer===bearer;
  const active=rows.filter(matches);
  assert(active.length<=1,'multiple save penalties outside bounded proof');
  if(commit&&active.length) assert(integer(face,1,4));
  return {pending:active.length===1,penalty:commit&&active.length?face:0,
    remaining:rows.filter(r=>!commit||!matches(r)).map(r=>({...r}))};
}
