// Source-specific draft cards. Stat blocks and adjudication remain external.
export const companionPlans={};
const types=['celestial','fey','fiend'];
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const action=modern?'Magic action':'action';
  const add=(slug,...cards)=>{companionPlans[slug+'|'+source]=cards};
  add('find-familiar',
    ['bond','vacant space or change existing form',{limit:1,types,stats:'chosen animal',
      forms:modern?'listed forms or CR 0 Beast':'listed forms or DM approval'}],
    ['control','independent turn',{initiative:'own',obeys:true,canAttack:false},[0]],
    ['telepathy','within range',{rangeFt:100},[0]],
    ['borrow senses','through link',{cost:modern?'bonus action':'action',specialSenses:true,
      until:'next caster turn starts',...(modern?{}:{ownSenses:'blind and deaf'})},[2],'Senses'],
    ['deliver touch','on cast',{cost:'familiar reaction',rangeFt:100,...(modern?{}:{attackModifier:'caster'})},[0,1],'Relay'],
    ['dismiss','caster choice',{cost:action,options:['pocket','permanent']},[0]],
    ['drop gear','zero HP or pocket',{where:'departure space',zeroHP:'vanish until recast'},[0]],
    ['return','pocket only',{cost:action,rangeFt:30,space:'vacant'},[5,6],'Recall']);
  add('phantom-steed',
    ['mount','vacant ground',{size:'Large',stats:'riding horse',speedFt:100,rider:'caster or designee',
      milesPerHour:modern?13:10,...(modern?{}:{fastMph:13})}],
    ['gear','saddle, bit and bridle',{vanishBeyondFt:10,from:'mount'},[0]],
    ['expire','duration or any damage'+(modern?'':' or action dismissal'),{dismountMinutes:1},[0]]);
  add('mordenkainens-faithful-hound',
    ['guard','visible vacant space',{visibleTo:'caster only',invulnerable:true,
      ...(modern?{truesightFt:30,intangible:true}:{senses:'invisible and Ethereal, ignores illusions',stationary:true})}],
    ['expire','separation exceeds limit',{feet:modern?300:100,actionDismiss:!modern},[0]],
    ['alarm','Small or larger approaches without password',{radiusFt:30,passwordSet:'cast'},[1],'Alarm'],
    ['bite','caster turn start',{enemyCount:1,reachFt:5,...(modern?
      {save:'DEX',failure:'4d8 force'}:{attack:'casting modifier + proficiency',hit:'4d8 piercing'})},[1],'Bite'],
    ...(modern?[['move','later caster turns',{cost:action,maxFt:30},[1]]]:[]));
  add('unseen-servant',
    ['force','vacant ground',{invisible:true,size:'Medium',ac:10,hp:1,str:2,canAttack:false}],
    ['command','once on caster turn',{cost:'bonus action',mental:true,moveFt:15,interact:true,task:'simple human work'},[0]],
    ['expire','zero HP or ordered task would exceed leash',{leashFt:60},[1]],
    ['continue','valid order',{until:'complete then wait'},[2]]);
}
companionPlans['flock-of-familiars|LLK']=[
  ['summon','temporary group',{rules:'Find Familiar',count:3,subtractIfExisting:1,eachSlotAbove2:1,singleTypeFrom:types}],
  ['share senses','telepathy and sight or hearing',{miles:1},[0]],
  ['deliver touch','normal familiar delivery',{maxRelaysPerTurn:1,reaction:true},[0]]];
companionPlans['beast-bond|XGE']=[
  ['link','touch friendly or caster-charmed beast',{maxInt:3,requires:'mutual line of sight'}],
  ['telepathy','active link',{return:'simple feelings and ideas'},[0]],
  ['advantage','beast attacks target visible to caster',{withinCasterFt:5},[0]]];
for(const greater of [false,true]){
  companionPlans[greater?'find-greater-steed|XGE':'find-steed|PHB']=[
    ['bond','vacant space',{types,minInt:6,language:'one spoken by caster',limit:1,
      forms:greater?'greater list, paladin dragonnel with DM consent':'steed list or DM permission',
      ...(greater?{sharesLimitWith:'find steed',combat:'caster controls'}:{})}],
    ['telepathy','bonded',{miles:1},[0]],
    ['share spell','while mounted',{optional:true,requires:'caster as sole target'},[0],'Share'],
    ['vanish','zero HP or action dismissal',{...(greater?{dropGear:true}:{})},[0]],
    ['restore','recast after disappearance',{sameMount:true,fullHP:true,...(greater?{clearConditions:true}:{})},[3],'Restore'],
    ['release','action',{permanent:true,...(greater?{dropGear:true}:{})},[0],'Release']];
}
companionPlans['find-steed|XPHB']=[
  ['replace','vacant space',{types,stats:'Otherworldly Steed',level:'slot',appearance:'Large mount',limit:1}],
  ['control','mounted',{initiative:'shared',mode:'controlled mount'},[0]],
  ['protect','caster incapacitated',{independent:true,turn:'immediately after caster'},[0],'Protect'],
  ['vanish','zero HP or caster death',{dropGear:true},[0]],
  ['return','recast after disappearance',{choice:'previous or different'},[3],'Return']];
