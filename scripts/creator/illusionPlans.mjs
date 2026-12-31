export const illusionPlans={};
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const add=(slug,...cards)=>{illusionPlans[slug+'|'+edition]=cards};
  const study=modern?'Study':'action';
  const reveal=['discern','physical interaction or successful examination',{costToExamine:study,
    check:'INT Investigation vs spell DC',observerOnly:'transparent with hollow audio'},[0]];
  add('programmed-illusion',
    ['script','imperceptible until trigger',{cubeFt:30,audiovisual:true,trigger:'sight or sound within 30 ft'}],
    ['play','trigger while ready',{maxMinutes:5,dormantMinutesAfter:10,reusable:true},[0]],reveal);
  add('project-image',
    ['copy','previously seen place in range',{ignoreObstacles:true,intangible:true,appearanceAndVoice:'self',endOnDamage:true}],
    ['direct','movement, gesture and speech',modern?{cost:'Magic action',moveFt:60}:{cost:'action',speedMultiplier:2},[0]],
    ['perceive','sight and hearing from copy',modern?{remote:true}:{toggle:'bonus action',ownSenses:'blind and deaf while linked'},[0]],reveal);
  add('phantasmal-force',
    ['save','visible creature',{ability:'INT',...(modern?{}:{exclude:['undead','construct']})}],
    ['illusion','failure',{cubeFt:10,observer:'target only',multisensory:true,rationalizeContradictions:true},[0]],
    ['examine','target checks illusion',{cost:study,check:'INT Investigation vs spell DC',success:'end spell'},[1]],
    ['damage','plausible hazard or creature on caster turn',{optional:true,insideOrWithinFt:5,
      psychic:modern?'2d8':'1d6',perceivedType:'matches illusion'},[1]]);
  add('wish',
    ['duplicate','another spell',{maxLevel:8,waiveRequirements:true,stress:false},[],'Duplicate'],
    ['stress','any non-duplication option',{untilLongRest:'unpreventable 1d10 necrotic per subsequent spell level',
      strength:modern?'set to 3':'reduce to 3 only if higher',days:'2d4',daysRecoveredPerLightRestDay:2,
      chance:{percent:33,outcome:'permanent inability to cast Wish'}}],
    ['create','visible empty ground',{objects:1,magic:false,maxGP:25000,maxDimensionFt:300},[1],'Object'],
    ['restore','visible creatures',{maxVisible:20,additionalSelf:modern,fullHP:true,cleanse:'Greater Restoration effects'},[1],'Health'],
    ['resist','visible creatures',{max:10,damageTypes:1,...(modern?{permanent:true}:{})},[1],'Resistance'],
    ['immunity','visible creatures',{max:10,hours:8,choose:'one spell or magical effect'},[1],'Immunity'],
    ['reroll','one roll in last round',{allowAdvantageOrDisadvantage:true,chooseOriginalOrNew:true,reviseConsequences:true},[1],'Redo'],
    ['adjudicate','custom request',{authority:'DM',risks:['failure','partial result','side effects'],...(modern?
      {decision:{by:'DM',consider:['regional consequences','divine intervention'],automatic:false},fails:['undo multiverse','threaten Sigil','affect Lady of Pain']}:{})},[1],'Custom'],
    ...(modern?[['replace feat','self',{eligibleOnly:true,blockIfPrerequisite:true,exchangeBenefits:true},[1],'Learning']]:[]));
}
illusionPlans['illusory-dragon|XGE']=[
  ['dragon','visible vacancy',{size:'Huge',occupiesSpace:true,attacksMiss:true,autoPassSaves:true,immune:['damage','conditions']}],
  ['fear','enemies seeing appearance',{save:'WIS',failure:'frightened 1 minute',optionalRepeat:'turn end out of sight'},[0],'Fear'],
  ['discern','action',{check:'INT Investigation vs spell DC',success:'see through and advantage vs breath'},[0],'Breath'],
  ['move','bonus action',{maxFt:60},[0],'Breath'],
  ['breath','during movement',{coneFt:60,chooseAtCast:['acid','cold','fire','lightning','necrotic','poison'],
    save:'INT',failure:'7d6',success:'half'},[2,3],'Breath']];
illusionPlans['mental-prison|XGE']=[
  ['save','visible creature',{ability:'INT',autoSuccess:'charm immune',psychicEitherWay:'5d10',success:'end'}],
  ['restrain','failure',{privateIllusion:true,blockBeyond:['sight','hearing']},[0]],
  ['break','moves out, reaches through or melee attacks through',{psychic:'10d10',end:true},[1]]];
illusionPlans['ghost-light|GRIMHOLLOWPG24']=[
  ['touch','object',{maxDimensionFt:10,observers:'chosen visible creatures within 10 ft at cast'}],
  ['light','specified observers only',{brightFt:20,additionalDimFt:20},[0]]];
illusionPlans['neutralize-aura|GRIMHOLLOWPG24']=[
  ['conceal','touch willing creature',{extraPerSlotAbove1:1,imperceptibleTo:['fey','fiend','celestial','undead']}],
  ['expire','immediately after qualifying event',{events:['attack roll','damage dealt','spell cast','move within 5 ft of listed type']},[0]]];
