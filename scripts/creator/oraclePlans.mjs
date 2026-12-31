// Manual reference only. A described answer, audience or sensor grants no live access.
export const oraclePlans={};
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{oraclePlans[slug+'|'+source]=cards};
  const act=modern?'Magic action':'action';
  const sensor={invisible:true,appearanceIfSeen:'luminous orb'};
  add('arcane-eye',
    ['sensor','hover within range',{invisible:true,allDirections:true,visualOnly:true,darkvisionFt:30,
      ...(modern?{invulnerable:true}:{samePlane:true})}],
    ['move','any direction',{cost:modern?'bonus action':'action',maxFt:30,minimumOpeningInches:1,blockedBySolids:true},[0]]);
  add('beast-sense',
    ['touch','willing beast',{willing:true}],
    ['perceive','through beast',{specialSenses:true,retainOwn:modern,
      ...(!modern&&{toggle:'action',suppressOwn:['sight','hearing']})},[0]]);
  add('clairvoyance',
    ['sensor','familiar or obvious location',{...sensor,stationary:true,intangible:true,invulnerable:true}],
    ['perceive','one mode at a time',{choose:['sight','hearing'],switchCost:modern?'bonus action':'action'},[0]]);
  add('scrying',
    ['save','same-plane creature',{ability:'WIS',knowledge:{heard:5,met:0,wellKnown:-5},
      connection:{likeness:-2,possession:-4,bodySample:-10},successLockoutHours:24,
      ...(modern?{awareness:'unease only'}:{allowWillingFailureIfAware:true})},[],'Creature'],
    ['sensor','failed save',{...sensor,followsWithinFt:10,senses:['sight','hearing']},[0],'Creature'],
    ['sensor','previously seen location',{...sensor,stationary:true,senses:['sight','hearing']},[],'Location']);
  add('find-the-path',
    ['destination','specific known place',{samePlane:true,movingAllowed:false}],
    ['guide','while on same plane',{report:['distance','direction','most direct physical route at forks'],guaranteeSafety:false},[0]]);
  add('foresight',
    ['touch','willing creature',{endOnRecast:true}],
    ['advantage','target rolls',{rolls:modern?'D20 tests':'attacks, checks and saves',...(!modern&&{preventSurprise:true})},[0]],
    ['disadvantage','others attack target',{roll:'attack'},[0]]);
  const repeat=(random=false)=>['repeat risk','subsequent cast before long rest',{
    cumulative:true,chance:{percent:25,per:'cast after first',reset:'long rest'},result:!modern&&random?'random reading':'no answer',
    ...(!modern&&{secretDMRoll:true})}];
  add('augury',repeat(true),
    ['omen','planned action',{withinMinutes:30,dmChoice:['good','bad','mixed','neutral'],ignoreChangedCircumstances:true},[0]]);
  add('divination',repeat(true),
    ['ask','specific event or goal',{maxQuestions:1,withinDays:7,reply:'truthful DM response',ignoreChangedCircumstances:true},[0]]);
  add('commune',repeat(),
    ['ask','before spell ends',{maxQuestions:3,format:'yes or no',unknown:'unclear',allowShortClarification:true},[0]]);
  add('commune-with-nature',
    ['survey','natural setting',{outdoorMiles:3,naturalUndergroundFt:300,excludeBuiltAreas:true}],
    ['inquire','local features',{maxFacts:3,topics:modern?
      ['settlements','planar portals','DM-selected CR 10+ celestial, elemental, fey, fiend or undead','prevalent plant, mineral or beast','water']:
      ['terrain or water','common resources, animals or peoples','powerful supernatural creatures','planar influence','buildings']},[0]]);
  add('contact-other-plane',
    ['save','caster',{ability:'INT',dc:15}],
    ['ask','success before expiry',{maxQuestions:5,answer:'single word or brief clarification',allowUnknown:true},[0]],
    ['backlash','failure',{damage:'6d6 psychic',effect:modern?'incapacitated':'no actions, comprehension or reading, incoherent speech',
      ends:['long rest','greater restoration']},[0]]);
  add('legend-lore',
    ['name or describe','person, place or object',{requires:modern?'fame':'legendary importance',otherwise:'no lore'}],
    ['report','qualifying subject',{authority:'DM',accurate:true,detail:'increases with prior knowledge',figurativeAllowed:true},[0]]);
  add('light',
    ['touch','object',modern?{maxSize:'Large',excludeOtherWornOrCarried:true}:{maxDimensionFt:10,hostileHolderSave:'DEX negates'}],
    ['illuminate','eligible object',{brightFt:20,additionalDimFt:20,colorChoice:true,opaqueCoverBlocks:true,
      endOnRecast:true,...(!modern&&{dismiss:'action'})},[0]]);
  add('continual-flame',
    ['illuminate','touched object',{heat:false,coverable:true,quenchable:false,
      ...(modern?{brightFt:20,additionalDimFt:20,fuel:false}:{brightness:'torch',oxygen:false})}]);
  add('dancing-lights',
    ['create','in range',{maxLights:4,alternative:'combine four into Medium humanoid shape',dimFt:10}],
    ['move','bonus action',{maxFt:60,withinFtOfAnother:20,vanishOutsideRange:true},[0]]);
  add('guidance',
    ['touch','willing creature',{chooseSkill:modern}],
    ['bonus','ability check',{dice:'1d4',...(modern?{eachMatchingSkillCheck:true}:
      {uses:1,timing:'before or after check',endOnUse:true})},[0]]);
  add('glibness',
    ['substitute','CHA check',{replaceDieWith:15,optional:true}],
    ['mask','magical truth assessment',{result:'truthful'}]);
  add('pass-without-trace',
    ['select','self and chosen creatures',{radiusFt:30,...(modern&&{whileInside:true})}],
    ['conceal','qualifying subjects',{stealthBonus:10,leaveTracks:false,...(!modern&&{tracking:'magical only'})},[0]]);
  const examine={cost:modern?'Study':'action',test:'INT Investigation vs spell DC',observerOnly:true};
  add('minor-illusion',
    ['illusion','in range',{endOnRecast:true,...(!modern&&{dismiss:'action'})}],
    ['sound','chosen sound',{volume:'whisper to scream',intermittentAllowed:true},[0],'Sound'],
    ['examine','sound',{...examine,onDetection:'faint'},[1],'Sound'],
    ['image','object',{cubeFt:5,visualOnly:true},[0],'Image'],
    ['examine','image',{...examine,physicalContactReveals:true,onDetection:'faint'},[3],'Image']);
  for(const major of [false,true]){
    add(major?'major-image':'silent-image',
      ['image','in range',major?{cubeFt:20,visiblePoint:true,senses:['sight','sound','smell','temperature'],
        harmless:true,untilDispelledWithoutConcentrationAtSlot:modern?4:6}:{cubeFt:15,visualOnly:true}],
      ['move','within range',{cost:act,animateMovement:true,...(major&&{allowConversation:true,casterInRange:true})},[0]],
      ['examine','individual observer',{...examine,physicalContactReveals:true,onDetection:'see through',
        ...(major&&{otherSenses:'faint'})},[0]]);
  }
  add('mislead',
    ['double','caster position',{...(modern&&{intangible:true,invulnerable:true})}],
    ['invisibility','caster',{endOn:modern?['attack roll','damage dealt','casting']:['attack','casting'],preserveDouble:true},[0]],
    ['move','control double',{cost:act,speedMultiplier:2,allowSpeech:true},[0]],
    ['perceive','through double',{senses:['sight','hearing'],...(!modern&&{toggle:'bonus action',suppressOwn:true})},[0]]);
}
