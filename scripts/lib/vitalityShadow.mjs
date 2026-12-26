// Pure P2 reference projection, NOT a game executor, rule publication, or authorization.
// All faces, modifier bindings, damage affinities and effect rows are trusted fixture inputs.
// Keep actual settlement in the existing database authorities.
import assert from 'node:assert/strict';
import { restrictions } from './timedEffectShadow.mjs';

const integer = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
const isId = v => typeof v === 'string' && v.length > 0 && v.length <= 128;
const sides = [4,6,8,10,12,20];
const types = ['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder'];
// These are test work bounds, not universal gameplay limits.
const MAX = 1000000;
function shape(value, fields, label) {
  assert(value && Object.getPrototypeOf(value) === Object.prototype, label);
  assert.deepEqual(Object.keys(value).sort(), [...fields].sort(), label);
}
function dense(values, count, label) {
  assert(Array.isArray(values) && values.length === count && Object.keys(values).length === count, label);
  for (let i=0;i<count;i++) assert(Object.hasOwn(values,i),label);
}
function validateState(s) {
  shape(s,['id','hp','maxHp','tempHp','defeated'],'fixture vitality state');
  assert(isId(s.id) && integer(s.maxHp,1,MAX) && integer(s.hp,0,s.maxHp) && integer(s.tempHp,0,MAX));
  assert.equal(s.defeated,s.hp===0,'inconsistent fixture defeated state');
}

// Closed experimental amount descriptor; same slot-scaling shape as P1 where applicable.
// No spell-name dispatch. Temporary HP and source-bound modifiers are not yet P1 nodes.
export function resolveVitalityAmountShadow(formula, context, faces) {
  shape(formula,['kind','baseSlot','baseDice','perSlotDice','sides','flatBonus','perSlotBonus','modifier'],'formula');
  assert(['heal','grant-temp-hp'].includes(formula.kind));
  assert(integer(formula.baseSlot,1,9) && integer(formula.baseDice,1,40) && integer(formula.perSlotDice,0,40));
  assert(sides.includes(formula.sides) && integer(formula.flatBonus,0,100) && integer(formula.perSlotBonus,0,100));
  assert(['casting','none'].includes(formula.modifier));
  assert(formula.baseDice+(9-formula.baseSlot)*formula.perSlotDice<=40,'formula dice bound');
  shape(context,['slotLevel','castingModifier'],'fixture amount binding');
  assert(integer(context.slotLevel,formula.baseSlot,9));
  if (formula.modifier==='casting') assert(integer(context.castingModifier,-5,10),'missing/invalid fixture casting modifier');
  else assert.equal(context.castingModifier,null,'unexpected modifier');
  const delta=context.slotLevel-formula.baseSlot;
  const count=formula.baseDice+delta*formula.perSlotDice;
  dense(faces,count,'exact dice cardinality');
  let roll=0;
  for (const face of faces) { assert(integer(face,1,formula.sides),'invalid controlled face'); roll+=face; }
  const modifier=context.castingModifier??0;
  const bonus=formula.flatBonus+delta*formula.perSlotBonus;
  return {kind:formula.kind,roll,modifier,bonus,amount:Math.max(0,roll+bonus+modifier)};
}

// Distinct operations. Damage amount is already the outcome of the roll/branch
// (e.g. full/half/zero); typed mitigation is a resolved authoritative *fixture*,
// never raw inventory or a client-provided entitlement. No state mutation or I/O.
export function projectVitalityShadow(state, operation, effects=[]) {
  validateState(state);
  const blocked=restrictions(effects,state.id,0).healingBlocked;
  assert(operation&&typeof operation==='object');
  if(operation.kind==='heal') {
    shape(operation,['kind','amount'],'heal shape');
    assert(integer(operation.amount,0,MAX));
    const applied=blocked?0:Math.min(operation.amount,state.maxHp-state.hp);
    const hp=state.hp+applied;
    // The checked-in historical SQL clears defeated even on zero unblocked healing.
    // This shadow deliberately preserves zero-HP defeat; discrepancy is tested separately.
    return {state:{...state,hp,defeated:hp===0},result:{kind:'heal',requested:operation.amount,applied,blocked}};
  }
  if(operation.kind==='grant-temp-hp') {
    shape(operation,['kind','amount','choice'],'temp HP shape');
    assert(integer(operation.amount,0,MAX));
    assert(state.tempHp===0?operation.choice===null:['keep','replace'].includes(operation.choice),'existing temp HP requires explicit fixture choice');
    const tempHp=operation.choice==='keep'?state.tempHp:operation.amount;
    return {state:{...state,tempHp},result:{kind:'grant-temp-hp',offered:operation.amount,retained:tempHp,choice:operation.choice}};
  }
  assert.equal(operation.kind,'damage','unsupported vitality operation');
  shape(operation,['kind','amount','damageType','mitigation'],'damage shape');
  assert(integer(operation.amount,0,MAX) && types.includes(operation.damageType));
  const m=operation.mitigation;
  shape(m,['damageType','resistant','equipmentResistance','immune','vulnerable','flatReduction'],'resolved mitigation fixture');
  assert.equal(m.damageType,operation.damageType,'typed mitigation mismatch');
  for(const k of ['resistant','equipmentResistance','immune','vulnerable']) assert.equal(typeof m[k],'boolean');
  assert(integer(m.flatReduction,0,MAX));
  const resistant=m.resistant||m.equipmentResistance;
  const afterResistance=m.immune?0:resistant?Math.floor(operation.amount/2):operation.amount;
  const flatApplied=m.immune?0:Math.min(afterResistance,m.flatReduction);
  const afterFlat=afterResistance-flatApplied;
  const damage=afterFlat*(m.vulnerable?2:1);
  const tempAbsorbed=Math.min(state.tempHp,damage);
  const hpLost=Math.min(state.hp,damage-tempAbsorbed);
  const hp=state.hp-hpLost;
  return {state:{...state,hp,tempHp:state.tempHp-tempAbsorbed,defeated:hp===0},
    result:{kind:'damage',damageType:operation.damageType,raw:operation.amount,afterResistance,flatApplied,afterFlat,damage,tempAbsorbed,hpLost,overkill:damage-tempAbsorbed-hpLost}};
}
