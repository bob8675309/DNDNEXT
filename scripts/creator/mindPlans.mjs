// Keep the two handbook printings independent. All cards are draft references.
export const mindPlans={};
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const add=(slug,...cards)=>{mindPlans[slug+'|'+edition]=cards};
  const action=modern?'Magic action':'action';
  add('antipathy-sympathy',
    ['aura','Huge or smaller creature or object',modern?{choose:'creature kind'}:{choose:'intelligent kind',alternativeAreaCubeFt:200}],
    ['save',modern?'within 120 ft':'visible or within 60 ft',{ability:'WIS',successImmunityMinutes:1},[0]],
    ['repeat','affected target turn end',{save:'WIS',when:modern?'beyond 120 ft':'beyond 60 ft and out of sight',
      success:'end and grant immunity',...(modern?{}:{alsoEveryHours:24,recognizeMagicOnSuccess:true})},[1]],
    ['repel','failed save',{condition:'frightened',move:modern?'as far as possible by safest route':'nearest safe place out of sight',
      ...(modern?{}:{suspend:'unseen and beyond 60 ft',resume:'sight or proximity returns'})},[2],'Antipathy'],
    ['attract','failed save',modern?{condition:'charmed',move:'closest by safest route',noWillingDepartureWithinFt:5}:
      {move:'enter area or reach target',noWillingDepartureOnArrival:true},[2],'Sympathy'],
    ['repeat',modern?'target deals damage':'target causes harm',{optional:true,save:'WIS',success:'end and grant immunity'},[4],'Sympathy']);
  add('confusion',
    ['save','everyone in sphere',{radiusFt:10,extraFtPerSlotAbove4:5,ability:'WIS'}],
    ['restrict','failure',{deny:modern?['bonus action','reaction']:['reaction']},[0]],
    ['behavior','each affected turn start',{die:'1d10',options:['full random movement without action','no movement or actions',
      'random melee target in reach or no action','normal choice'],...(modern?
        {bands:['1','2-6','7-8','9-10'],directionD4:['north','east','south','west'],attackMovement:false}:
        {direction:'d8 assigned directions',bands:['1','2-6','7-8','9-10']})},[1]],
    ['recovery','per affected creature',{rules:[{event:'Target turn end',test:'WIS save',optional:!modern},{event:'Spell ends',end:true}]},[2]]);
  add('crusaders-mantle',
    ['aura','moves with caster',{radiusFt:30,affects:modern?'self and allies':'nonhostile including self'}],
    ['bonus damage',modern?'weapon or unarmed hit inside':'weapon attack hit inside',{radiant:'1d4'},[0]]);
  add('divine-word',
    ['save',modern?'chosen creatures in range':'chosen visible creatures that hear caster',{ability:'CHA'}],
    ['threshold','failure, first matching current HP ceiling',{maxHP:[20,30,40,50],
      effects:['death','blind, deaf and stunned 60 min','blind and deaf 10 min','deaf 1 min']},[0]],
    ['banish','failure regardless of HP, away from home',{types:['celestial','elemental','fey','fiend'],
      to:'origin plane',barReturnHours:24,exception:'Wish'},[0]]);
  add('enhance-ability',
    ['touch','creature',{extraTargetsPerSlotAbove2:1,...(modern?{choicePerTarget:true}:{})}],
    ...Object.entries({STR:modern?{}:{carryMultiplier:2},DEX:modern?{}:{ignoreFallThroughFt:20,requires:'not incapacitated'},
      ...(modern?{}:{CON:{temporaryHP:'2d6',loseOnEnd:true}}),INT:{},WIS:{},CHA:{}})
      .map(([ability,bonus])=>['advantage','ability checks',{ability,...bonus},[0],ability]));
  add('eyebite',
    ['save','one visible creature',{ability:'WIS',withinFt:60,retargetCost:action,excludePriorSuccessThisCast:true}],
    ['sleep','failure',{condition:'unconscious',wake:['damage','another uses action to shake']},[0],'Asleep'],
    ['panic','failure',{condition:'frightened',movement:'Dash away by shortest safe route',end:'at least 60 ft away and cannot see caster'},[0],'Panicked'],
    ['sicken','failure',modern?{condition:'poisoned'}:{disadvantage:['attacks','checks'],optionalEndSave:'WIS each turn end'},[0],'Sickened']);
  add('dream',
    ['trance','known same-plane target',{messenger:'caster or touched willing creature',...(modern?
      {incapacitated:true,speed:0}:{aware:true,noActionsOrMovement:true,excludeNonsleepers:true})}],
    ['connect','while asleep',{awake:'wait or end',messengerCanEnd:true,perfectRecallOnWake:true},[0]],
    ['communicate','within dream',{conversation:true,shapeEnvironment:true},[1],'Visit'],
    ['nightmare','terrifying messenger',{maxWords:10,save:'WIS',...(modern?{}:{bodySampleDisadvantage:true})},[1],'Nightmare'],
    ['deny rest','failed save',{psychicOnWake:'3d6'},[3],'Nightmare']);
  add('modify-memory',
    ['save','visible creature',{ability:'WIS',advantage:'fighting caster'}],
    ['charm','failure',{incapacitated:true,awareness:'hears caster only',abortWithoutChange:['damage','another spell targets','unfinished description']},[0]],
    ['describe','understood speech required',{eventMaxMinutes:10,lookbackBySlot:{5:'24 hours',6:'7 days',7:'30 days',8:modern?'365 days':'one year',9:'any past'},
      mode:['erase','perfect recall','edit','replace']},[1]],
    ['apply','spell ends after completed description',{behavior:'DM judges plausibility',restore:['Remove Curse','Greater Restoration']},[2]]);
  add('magic-jar',
    ['transfer','caster soul enters container',{body:'catatonic',perceiveFrom:'container',noMovementOrReactions:true,
      onlyAction:'project to living body and end or attempt possession',rangeFt:100}],
    ['save','visible humanoid within 100 ft',{ability:'CHA',wards:['Protection from Evil and Good','Magic Circle'],successLockoutHours:24},[0]],
    ['possess','failure',{hostSoul:'perceives from jar, immobile',...(modern?
      {hostIncapacitated:true,replaceOnly:['HP','HP dice','STR','DEX','CON','speed','senses']}:
      {hostNoActions:true,retain:['alignment','INT','WIS','CHA','own class features'],useHostStatsExcept:'class features and retained traits'})},[1]],
    ['release','jar within 100 ft',{cost:action,casterTo:'jar',hostTo:'body'},[2]],
    ['host death','while possessed',{casterSave:'CHA vs own spell DC',survive:'success and jar within 100 ft',returnTo:'jar',otherwise:'die'},[2]],
    ['resolve','jar destroyed or spell ends',{destroyJarOnEnd:true,eachDisplacedSoul:'return to own living body within 100 ft or die'},[0,2]]);
}
mindPlans['fount-of-moonlight|XPHB']=[
  ['aura','self',{brightFt:20,additionalDimFt:20,resistance:'radiant'}],
  ['bonus damage','melee hit',{radiant:'2d6'},[0]],
  ['blind','immediately after damage from visible creature within 60 ft',{cost:'reaction',save:'CON',failure:'blind until next caster turn ends'},[0]]];
