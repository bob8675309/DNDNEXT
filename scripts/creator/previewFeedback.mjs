// Offline examples only. Supply one resolved hit or restoration at a time.
// Start each independent event with a new trail. Carry the result along a
// single branch, resolving recipient defenses / healing caps between hops.
const id=value=>typeof value==='string'&&value.trim().length>0;
const amount=value=>Number.isSafeInteger(value)&&value>=0;

export function previewCopy(block,link,event){
  const {trail=[]}=event;
  const {operation,params}=block;
  const {route,basis,guard}=params.copy||{};
  const healing=operation==='copy healing';
  if((!healing&&operation!=='copy damage')||params.factor!==1||
    guard!=='once per link per event chain'||basis!==(healing?'HP restored':'damage taken')||
    !['either','target to originator'].includes(route)||
    ![link.id,link.target,link.originator,event.recipient].every(id)||link.target===link.originator||
    typeof link.active!=='boolean'||!amount(event.amount)||!['damage','healing'].includes(event.kind)||
    !Array.isArray(trail)||!trail.every(id))throw Error('Invalid copy preview');
  if(!link.active||!event.amount||event.kind!==(healing?'healing':'damage')||trail.includes(link.id))return null;
  const recipient=event.recipient===link.target?link.originator:
    route==='either'&&event.recipient===link.originator?link.target:null;
  if(!recipient)return null;
  return {recipient,kind:event.kind,amount:event.amount,trail:[...trail,link.id]};
}

// Extras are components of the same hit, never new trigger events.
export function previewExtra(rule,hit){
  if(rule.apply!=='once within triggering damage'||!['any','radiant'].includes(rule.triggerType)||
    !amount(hit.amount)||!id(hit.type)||!id(rule.type)||!id(rule.extra))throw Error('Invalid extra damage preview');
  if(!hit.amount||!(rule.triggerType==='any'||rule.triggerType===hit.type))return null;
  return {extra:rule.extra,type:rule.type};
}

export function previewPool(rule,failed,existing){
  const offer=rule.perFailedSave*failed;
  if(rule.grant!=='one pool per cast'||rule.existing!=='keep or replace'||
    !amount(rule.perFailedSave)||!amount(failed)||!amount(existing)||!amount(offer))throw Error('Invalid pool preview');
  return {keep:existing,replace:offer||null};
}

// Called for one distinct loss, after invisibility ends. No reaction is spent here.
export function previewReaction(rule,{active,available,spentDice}){
  if(rule.onLoss!=='any source including this spell'||rule.cost!=='reaction'||!rule.optional||
    !rule.requiresActiveSpell||rule.limit!=='one offer per loss'||rule.rounds!=='spent dice count'||
    typeof active!=='boolean'||typeof available!=='boolean'||!amount(spentDice)||!spentDice)
    throw Error('Invalid reaction preview');
  return active&&available?{optional:true,cost:rule.cost,rounds:spentDice}:null;
}
