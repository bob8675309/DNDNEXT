// Research-only ordered, bounded multi-step path composition.
// No pathfinding, speed, action, roll generation, permission or live mutation.
import assert from 'node:assert/strict';
import {applyPersistentAreaEvent} from './persistentAreaShadow.mjs';
import {applyLingeringZoneEvent,projectLingeringFlags} from './lingeringZoneConditionShadow.mjs';
const plain=(v,keys)=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&
  Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const MAX_STEPS=32,MAX_PATH_WORK=2048,MAX_PATH_CANDIDATES=256;

export function projectZoneMovementPath(state,request,concentration){
  projectLingeringFlags(state);
  const area=state.recurring.area;
  const creature=request?.kind==='actor-path';
  assert(creature||request?.kind==='zone-path','unknown path kind');
  assert(plain(request,creature?['kind','sequence','actor','mode','steps']:['kind','sequence','zoneId','caster','castId','steps']),'invalid path envelope');
  assert(Number.isSafeInteger(request.sequence)&&request.sequence===area.sequence+1,'duplicate or out-of-order path');
  assert(Array.isArray(request.steps)&&request.steps.length>0&&request.steps.length<=MAX_STEPS,'path step budget');
  assert(Number.isSafeInteger(request.sequence+request.steps.length-1),'path sequence overflow');
  assert(request.steps.length*area.actors.length*Math.max(1,area.zones.length)<=MAX_PATH_WORK,'path work budget');
  if(creature){
    assert(['voluntary','forced'].includes(request.mode),'unsupported movement mode');
    assert(area.turn!==null&&(request.mode==='forced'||area.turn===request.actor),'voluntary path requires bearer fixture turn');
  }
  const events=[];
  for(let i=0;i<request.steps.length;i++){
    const step=request.steps[i];
    assert(plain(step,['to','saves','damageRolls'])&&Array.isArray(step.saves)&&Array.isArray(step.damageRolls),'invalid path step');
    events.push(creature?{kind:'move',sequence:request.sequence+i,actor:request.actor,to:step.to}:
      {kind:'move-zone',sequence:request.sequence+i,zoneId:request.zoneId,caster:request.caster,castId:request.castId,to:step.to});
  }
  // The exact same existing geometry primitive establishes the whole path and
  // cumulative candidate bound before resolution. No interpolated or inferred steps.
  let geometry=area,count=0;
  const candidates=[];
  for(const event of events){
    const result=applyPersistentAreaEvent(geometry,event,concentration);
    count+=result.candidates.length;assert(count<=MAX_PATH_CANDIDATES,'path candidate budget');
    candidates.push(result.candidates);geometry=result.state;
  }
  let next=state;
  const steps=[];
  for(let i=0;i<events.length;i++){
    const result=applyLingeringZoneEvent(next,events[i],concentration,{
      recurring:{policy:null,saves:request.steps[i].saves,damageRolls:request.steps[i].damageRolls},lingeringPolicy:null,recoverySaves:[]
    });
    const {state:updated,...projection}=result;
    steps.push({sequence:events[i].sequence,candidates:candidates[i],...projection});
    next=updated;
  }
  assert.deepEqual(next.recurring.area,geometry,'path geometry and resolution drift');
  return {state:next,steps,candidateCount:count};
}
