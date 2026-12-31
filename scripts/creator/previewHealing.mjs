// One eligible recipient. Test level is a potency input, not a resource charge.
export function previewHealing(rule,input){
  const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  if(!rule||!integer(rule.slot,1,9)||!integer(rule.count,1,100)||!integer(rule.sides,2,100)
    ||!integer(rule.step,0,100)||typeof rule.modifier!=='boolean'||!Array.isArray(rule.excluded)
    ||rule.excluded.some(t=>!['undead','construct'].includes(t)))throw Error('Check healing parameters.');
  const {level,modifier,missing,type,blocked,roll}=input;
  if(!integer(level,rule.slot,9))throw Error('Choose a level from '+rule.slot+' to 9.');
  if(!integer(missing,0,1000000)||!['other','undead','construct'].includes(type)||typeof blocked!=='boolean')
    throw Error('Check recipient and missing HP.');
  if(rule.modifier&&!integer(modifier,-100,100))throw Error('Check the healing modifier.');
  const count=rule.count+(level-rule.slot)*rule.step;
  const bonus=rule.modifier?modifier:0;
  const formula=count+'d'+rule.sides+(bonus>0?' + '+bonus:bonus<0?' − '+(-bonus):'');
  const reason=rule.excluded.includes(type)?'Excluded creature type':blocked?'Healing prevented':null;
  if(reason)return {formula,reason,restored:0};
  const max=count*rule.sides;
  if(roll===null)return {formula,min:count,max};
  if(!integer(roll,count,max))throw Error(formula+' requires a dice total from '+count+' to '+max+'.');
  const amount=Math.max(0,roll+bonus);
  return {formula,restored:Math.min(missing,amount),excess:Math.max(0,amount-missing)};
}
