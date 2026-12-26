// Research-only D&D 2024 concentration damage check; controlled dice, not server authority.
import assert from 'node:assert/strict';
import {validateConcentrationShadow,concentrationEventShadow} from './concentrationShadow.mjs';

const keys = ['ruleset','caster','castId','damage','saveBonus','rollMode'];
const id = v => typeof v==='string' && v.trim()===v && v.length>0 && v.length<=128;
const int = (v,min,max) => Number.isSafeInteger(v) && v>=min && v<=max;
const copy = state => ({sessions:state.sessions.map(r=>({...r})),effects:state.effects.map(r=>({...r}))});
const die = draw => {
  const value=draw();
  assert(int(value,1,20),'invalid controlled d20');
  return value;
};

// damage is the already-resolved amount taken, not the attempted damage or HP loss alone.
// 0 is an explicit no-check sentinel; upstream damage/mitigation is not calculated here.
export function concentrationDamageDC(damage) {
  assert(int(damage,0,Number.MAX_SAFE_INTEGER),'invalid damage taken');
  return damage===0?null:Math.min(30,Math.max(10,Math.floor(damage/2)));
}

// Bonus and rollMode are resolved synthetic context. No user/client-supplied success flag.
// This is one event, not a durable replay ledger or authorization boundary.
export function resolveConcentrationDamageShadow(state,event,draw) {
  validateConcentrationShadow(state);
  assert(event && Object.getPrototypeOf(event)===Object.prototype && Object.keys(event).every(k=>keys.includes(k)));
  assert.equal(event.ruleset,'dnd-2024','unsupported ruleset');
  assert(id(event.caster) && id(event.castId));
  assert(int(event.saveBonus,-100,100),'invalid synthetic save bonus');
  assert(['normal','advantage','disadvantage'].includes(event.rollMode),'invalid resolved roll mode');
  const dc=concentrationDamageDC(event.damage);
  const active=state.sessions.find(r=>r.castId===event.castId);
  if (!active) return {status:'stale',state:copy(state),removed:[],check:null};
  assert.equal(active.caster,event.caster,'foreign cast event');
  if (dc===null) return {status:'no-damage',state:copy(state),removed:[],check:null};
  assert.equal(typeof draw,'function','controlled dice required');
  const rolls=[die(draw)];
  if (event.rollMode!=='normal') rolls.push(die(draw));
  const kept=event.rollMode==='advantage'?Math.max(...rolls):Math.min(...rolls);
  const total=kept+event.saveBonus;
  const passed=total>=dc;
  return {...concentrationEventShadow(state,{kind:'damage-check',caster:event.caster,castId:event.castId,passed}),
    check:{dc,rolls,kept,bonus:event.saveBonus,total,passed}};
}
