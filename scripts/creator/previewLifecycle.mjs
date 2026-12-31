// Isolated offline histories. No RNG, persistence, clock or actor mutations.
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export function previewQuiver(cards,slot,history){
  const [quiver,draw,damage,expire]=cards;
  if(!integer(slot,3,9)||!integer(quiver.drawLimit,1,100)||!integer(quiver.extraDrawsPerHigherSlot,0,100)||
    draw.limitScope!=='new draws'||draw.quantity!==1||!draw.endAtLimit||
    draw.eachDraw!=='active until hit or miss'||expire.scope!=='ammunition'||!Array.isArray(history))
    throw Error('Check ammunition rules');
  let remaining=quiver.drawLimit+(slot-3)*quiver.extraDrawsPerHigherSlot;
  const used=new Set(),active=new Set(),bonuses=[];
  for(const {event,id} of history){
    if(typeof id!=='string'||!id.trim())throw Error('Projectile ID required');
    if(event==='draw'){
      if(!remaining||used.has(id))throw Error('Invalid draw');
      remaining--;
      used.add(id);
      active.add(id);
    }else{
      if(!['hit','miss'].includes(event)||!active.delete(id))throw Error('Invalid projectile outcome');
      if(event==='hit')bonuses.push({id,extra:damage.extra,type:damage.type});
    }
  }
  return {remaining,active:[...active],bonuses};
}

// Start with the original rolled threshold. Increasing it is not HP loss.
export function previewThreshold(rule,initial,history){
  if(!integer(initial,1,10000)||!Array.isArray(history)||rule.dice!=='2d6'||
    rule.successRounding!=='down'||!integer(rule.successesToEnd,1,100)||rule.consecutive!==false)
    throw Error('Check threshold parameters');
  let threshold=initial,successes=0,ended=false,dead=false;
  for(const event of history){
    if(ended)throw Error('Effect ended');
    if(event.kind==='loss'){
      if(!integer(event.before,1,1000000)||!integer(event.after,0,event.before-1))throw Error('Expected HP loss');
      dead=event.after<=threshold;
    }else{
      if(!['pass','fail'].includes(event.kind)||!integer(event.total,2,12))throw Error('Check save and dice total');
      if(event.kind==='pass'){
        threshold+=Math.floor(event.total/2);
        successes++;
      }else threshold+=event.total;
    }
    ended=dead||successes>=rule.successesToEnd;
  }
  return {threshold,successes,ended,dead};
}

export function previewConsumption(rule,targets,amount,history,scope=rule.expiry){
  const active=new Set(targets),repeats=[];
  if(!Array.isArray(targets)||!targets.length||active.size!==targets.length||
    !Array.from(active).every(id=>typeof id==='string'&&id.trim())||!integer(amount,1,10000)||
    !Array.isArray(history)||!['target','spell'].includes(scope)||!rule.expiryChoices.includes(scope))
    throw Error('Choose expiry scope and valid targets');
  for(const {target,outcome} of history){
    if(!active.has(target)||!['pass','fail'].includes(outcome))throw Error('Invalid target save');
    if(outcome==='fail')repeats.push({target,amount});
    else if(scope==='target')active.delete(target);
    else active.clear();
  }
  return {active:[...active],repeats};
}

export function previewTentacles(rule,restrained,mode=rule.startMode){
  if(typeof restrained!=='boolean')throw Error('Check restraint');
  if(!restrained)return {automatic:null,save:true};
  if(!rule.startChoices.includes(mode))throw Error('Choose restrained start ruling');
  return {automatic:rule.dice,save:mode==='automatic plus save'};
}

export function previewGhost(rule,before,maximum,mode=rule.startHP,custom){
  if(!integer(maximum,1,1000000)||!integer(before,1,maximum)||!rule.hpChoices.includes(mode))
    throw Error('Check caster HP and ghost ruling');
  if(mode==='DM'&&!integer(custom,1,maximum))throw Error('Choose ghost HP');
  return mode==='before casting'?before:mode==='maximum'?maximum:custom;
}
