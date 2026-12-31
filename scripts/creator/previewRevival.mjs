// Offline eligibility only. Caller supplies elapsed time in the card's
// own unit after applicable preservation. Never infer consent from silence.
export function previewRevival(rule,input){
  const fail=reason=>({status:'blocked',reason});
  const hold=reason=>({status:'pending',reason});
  const validTime=n=>Number.isFinite(n)&&n>=0;
  if(!rule?.inclusive||!validTime(rule.limit)||!rule.limit||
    !['minute','days','years'].includes(rule.unit)||input?.unit!==rule.unit||
    !validTime(input.elapsed)||!['body','fragment','destroyed','unavailable'].includes(input.body)||
    !['willing','may refuse','DM confirmation'].includes(rule.soul?.consent))
    throw Error('Check revival rule, body and elapsed time unit');
  if(input.dead===false)return fail('living');
  if(input.dead!==true)return hold('death status');
  if(input.elapsed>rule.limit)return fail('outside window');
  if(rule.excludeOldAge){
    if(input.oldAge===true)return fail('old age');
    if(input.oldAge!==false)return hold('cause of death');
  }
  if(rule.excludeUndead){
    if(!['at death','current'].includes(rule.undeadCheck))throw Error('Check undead timing');
    const undead=rule.undeadCheck==='at death'?input.undeadAtDeath:input.undeadNow;
    if(undead===true)return fail('undead');
    if(undead!==false)return hold('undead status');
  }
  if(input.body==='destroyed'&&rule.absentBody){
    if(input.nameSpoken!==true)return hold('speak name');
    if(!validTime(rule.spaceWithinFt)||!validTime(input.distanceFt)||
      input.distanceFt>rule.spaceWithinFt||input.unoccupied!==true)return hold('choose arrival space');
  }else{
    if(input.body!=='body'&&!(rule.allowFragment&&input.body==='fragment'))return fail('body required');
    if(input.touched!==true)return hold('touch required');
  }
  if(rule.humanoidRequired){
    if(input.humanoid===false)return fail('humanoid required');
    if(input.humanoid!==true)return hold('creature type');
  }
  if(rule.requireVitalParts){
    if(input.vitalParts===false)return fail('vital parts absent');
    if(input.vitalParts!==true)return hold('check vital parts');
  }
  if(input.willing===false)return fail('refused');
  if(input.free===false)return fail('return prevented');
  if(rule.soul.free&&input.free!==true)return hold('soul freedom');
  if(input.willing!==true)return hold('consent');
  if(rule.soul.consent==='DM confirmation'&&input.dmConfirmed!==true)return hold('legacy ruling');
  return {status:'eligible'};
}
