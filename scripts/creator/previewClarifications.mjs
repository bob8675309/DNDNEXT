// Offline calculations use supplied rolls. No HP, inventory or slot writes.
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function previewDarts([allocation,impact,damage],slot,targets,rolls){
  if(!integer(slot,1,9)||!integer(allocation.count,1,100)||!integer(allocation.perHigherSlot,0,100)||
    !allocation.allowRepeat||impact.scope!=='each dart'||damage.rollSharing!=='independent'||
    damage.dice!=='1d4'||!integer(damage.flat,0,100)||!Array.isArray(targets)||!Array.isArray(rolls)||
    targets.length!==allocation.count+(slot-1)*allocation.perHigherSlot||rolls.length!==targets.length)
    throw Error('Check dart allocation and rolls');
  // Retain per-impact records even when a target receives several darts.
  return Array.from(targets,(target,i)=>{
    if(typeof target!=='string'||!target.trim()||!integer(rolls[i],1,4))throw Error('Check target and d4');
    return {target,damage:rolls[i]+damage.flat,type:damage.type};
  });
}

export function previewVitae([cost,grant],slot,available,dieSize,roll,triggeringDamage){
  if(!integer(slot,2,9)||cost.spendHitDice!==1||cost.extraHitDicePerSlot!==0||
    !integer(available,0,1000)||!integer(grant.cap,1,10000)||!integer(grant.extraCapPerSlotAbove2,0,10000))
    throw Error('Check slot and Hit Dice');
  if(!available)return {status:'insufficient'};
  if(!integer(dieSize,2,100)||!integer(roll,1,dieSize)||!integer(triggeringDamage,1,1000000))
    throw Error('Check die result and damage');
  const cap=grant.cap+(slot-2)*grant.extraCapPerSlotAbove2;
  return {status:'ready',spent:1,necrotic:roll,temporaryHP:Math.min(cap,roll+triggeringDamage)};
}

export function previewBreath(rule,modifier){
  if(!integer(modifier,-100,100)||!integer(rule.secondsPerRound,1,3600)||
    !integer(rule.minimumSeconds,1,3600)||rule.minimumRounding!=='up'||rule.rounds!=='1 + CON modifier')
    throw Error('Check breath duration');
  return Math.max(1+modifier,Math.ceil(rule.minimumSeconds/rule.secondsPerRound));
}

export function previewSleep([cost,compare],total,{current,maximum,sleeps,exhaustionImmune}){
  if(!integer(maximum,1,1000000)||!integer(current,0,maximum)||!integer(total,0,1000000)||
    typeof sleeps!=='boolean'||typeof exhaustionImmune!=='boolean')throw Error('Check target and sleep total');
  if((!sleeps&&cost.sleepExcludedIfAny.includes('does not sleep'))||
    (exhaustionImmune&&cost.sleepExcludedIfAny.includes('immune to exhaustion')))return 'exempt';
  return total>=maximum?compare.atLeastMaximumHP:total>=current?compare.otherwiseAtLeastCurrentHP:'unaffected';
}

export function previewSuppression(rule,present,chosen){
  if(!Array.isArray(present)||!rule.onlyPresent||rule.count!==1||rule.chooseBy!=='caster'||
    !rule.defenses.includes(chosen)||!present.includes(chosen))throw Error('Choose one existing poison defense');
  return present.filter(defense=>defense!==chosen);
}

export function previewLesson(rule,slot){
  if(!integer(slot,3,9))throw Error('Check lesson slot');
  const minimum=Math.max(...Object.keys(rule.durationByMinimumSlot).map(Number).filter(n=>n<=slot));
  if(!Number.isFinite(minimum))throw Error('No duration for slot');
  return rule.durationByMinimumSlot[minimum];
}
