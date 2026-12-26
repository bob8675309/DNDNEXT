// Common controlled save projection for synthetic zone triggers and recovery.
// Effective modifiers, DC and roll faces are trusted fixture inputs, not live authority.
import assert from 'node:assert/strict';
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export const zoneSaveAbilities=Object.freeze(['str','dex','con','int','wis','cha']);
export function resolveZoneSave(spec,input){
  assert(zoneSaveAbilities.includes(spec?.ability)&&int(spec.dc,1,100),'invalid save specification');
  assert.equal(input.ability,spec.ability,'save ability mismatch');
  assert(['normal','advantage','disadvantage'].includes(input.mode)&&int(input.bonus,-100,100),'invalid resolved save modifier');
  assert(Array.isArray(input.faces)&&input.faces.length===(input.mode==='normal'?1:2)&&input.faces.every(f=>int(f,1,20)),'invalid controlled d20');
  const kept=input.mode==='advantage'?Math.max(...input.faces):Math.min(...input.faces);
  const total=kept+input.bonus;
  return {ability:input.ability,mode:input.mode,faces:[...input.faces],kept,bonus:input.bonus,total,dc:spec.dc,passed:total>=spec.dc};
}
