// Ward triggers apply per eligible creature. No geometry or ownership is inferred.
export const sanctuaryPlans={};
const outsiders=['celestial','elemental','fey','fiend','undead'];
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const add=(slug,...cards)=>{sanctuaryPlans[slug+'|'+edition]=cards};
  const types=modern?['aberration',...outsiders]:outsiders;
  const action=modern?'Magic action':'action';
  add('forbiddance',
    ['ward','no overlap with same spell',{floorSqFt:40000,heightFt:30,denyEntry:['teleport','portal','planar travel']}],
    ['damage','chosen types unless password spoken on entry',{chooseOneOrMore:types,damage:'5d10',
      chooseAtCast:['radiant','necrotic'],timing:{events:['enter',modern?'end':'start'],limit:'first-entry'}},[0]],
    ['extend','same place daily',{days:30,until:'dispelled',consumeMaterials:'last cast'},[0]]);
  add('antimagic-field',
    ['suppress','mobile self area',{radiusFt:10,durationContinues:true,exceptions:['artifact','deity'],
      exceptionScope:modern?'ongoing spells':'spells and magical effects',dispelMagic:false,cancelOtherFields:false}],
    ['block','inside or targeting inside',{casting:true,areaOverlapOnly:true,...(modern?
      {magicActions:true,createMagicalEffects:true}:{spentSlotConsumed:true})},[0]],
    ['disable','magic item properties inside or affecting inside',modern?{temporary:true}:
      {weapon:'wielder or target inside',projectiles:'restore on full exit'},[0]],
    ['seal','entry and exit',{teleport:false,planarTravel:false,temporarilyClosePortals:true},[0]],
    ...(modern?[]:[['suspend','summoned or magically created creatures and objects',{temporary:true,creaturesReturn:'space leaves field'},[0]]]));
  add('dispel-evil-and-good',
    ['protect','attacks against caster',{disadvantageFrom:outsiders}],
    ['cleanse','touch',{cost:action,fromListedTypes:['charm','fear','possession'],endsSpell:true},[0],'Cleanse'],
    ['dismiss',modern?'visible listed creature within 5 ft':'melee spell attack on listed creature in reach',
      {cost:action,requiresHit:!modern,endsSpell:true},[0],'Dismiss'],
    ['save','eligible dismissal',{ability:'CHA',failureAwayFromHome:'home plane',fey:'Feywild',undead:'Shadowfell'},[2],'Dismiss']);
  const energy=modern?{chooseDamageType:true}:{exclude:['bludgeoning','piercing','slashing']};
  add('hallow',
    ['ward','touch point, fail on overlap',{maxRadiusFt:60,types,selection:modern?'choose types':'all except exclusions',
      block:modern?'voluntary entry':'entry',charmFearPossession:modern?'suppress from chosen types inside':'prevent and remove on entry'}],
    ['extra','choose one',modern?{creatureScope:'chosen types where applicable'}:
      {optional:true,allowDMOption:true,scope:'all, followers or kind',optionalSave:'CHA',success:'ignore extra until leaving',
        timing:{events:['enter','start'],limit:'first-entry'}} ,[0]],
    ...Object.entries({
      Courage:{prevent:'frightened'},Darkness:{suppress:'normal light and lower level spell light'},
      Daylight:{bright:true,override:'lower level spell darkness'},Rest:{block:'interred corpses becoming undead'},
      Interference:{block:modern?'teleport and interplanar entry or exit':'teleport, extradimensional and interplanar movement'},
      Fear:{condition:'frightened'},Resistance:energy,Vulnerability:energy,
      Silence:{sound:'no origin inside or transmission in'},Tongues:{communicate:'any creature inside'}
    }).map(([path,params])=>[path.toLowerCase(),'while applicable',params,[1],path]));
  add('guards-and-wards',
    ['ward','stronghold',{maxSqFt:2500,heightFt:20,exemptions:modern?'named individuals or password within 5 ft':'individual effects or spoken password',
      shape:modern?'one 50 ft square or contiguous 100 x 5 ft or 25 x 10 ft squares':'distribute across areas walked while casting',
      dailyRenewal:modern?'365 days':'one year',dispel:modern?'individually, ends after all four':'specific effect only'}],
    ['corridors','fog',{heavyObscurement:true,chance:{percent:50,when:'noncaster chooses branch',outcome:'perceive opposite direction'}},[0]],
    ['doors','all',{lock:'Arcane Lock',maxWallDisguises:10},[0]],
    ['stairs','Web',{regrowMinutes:10,after:modern?'destruction':'burn or tear'},[0]],
    ...Object.entries({Lights:{programmedCorridors:4},Mouth:{locations:2},Cloud:{locations:2,returnWithinMinutes:10,
      after:modern?'dispersal':'wind dispersal'},Gust:{continuous:true,roomsOrCorridors:1},Suggestion:{mentalOnEntry:true,squareFtPerSide:5}})
      .map(([path,params])=>['extra spell','choose one',{spell:({Lights:'Dancing Lights',Mouth:'Magic Mouth',Cloud:'Stinking Cloud',Gust:'Gust of Wind'})[path]||path,...params},[0,1,2,3],path]));
  add('symbol',
    ['inscribe','surface or closable object',{maxDiameterFt:10,diameterApplies:modern?'all':'surface',
      breakIfObjectMovedBeyondFt:10,detectAgainstSpellDC:modern?'WIS Perception':'INT Investigation',
      trigger:'set at cast with filters and exceptions'}],
    ['activate','activation, first entry or turn end',{dimRadiusFt:60,minutes:10,
      timing:{events:['appear','enter','end'],limit:modern?'once':'first-entry'}},[0]],
    ...Object.entries({
      Death:{save:'CON',failure:'10d10 necrotic',success:'half'},
      Discord:{save:modern?'WIS':'CON',minutes:1,noMeaningfulCommunication:true,disadvantage:['attacks','checks']},
      Fear:{save:'WIS',condition:'frightened',minutes:1,moveAwayMinFtIfAble:30,dropHeld:!modern},
      Pain:{save:'CON',condition:'incapacitated',minutes:1},
      Sleep:{save:'WIS',condition:'unconscious',minutes:10,wake:modern?'damage or action shake':'damage or action shake or slap'},
      Stunning:{save:'WIS',condition:'stunned',minutes:1},
      ...(modern?{}:{Hopelessness:{save:'CHA',minutes:1,prevent:'attacks and harmful targeting'},
        Insanity:{save:'INT',minutes:1,prevent:['actions','reading','understanding speech'],speech:'gibberish',movement:'DM'}})
    }).map(([path,params])=>['save','apply on failure unless specified',params,[1],path]));
}
sanctuaryPlans['snare|XGE']=[
  ['trap','ground or floor',{consume:'rope',radiusFt:5,detect:'INT Investigation vs spell DC'}],
  ['save','Small through Large moves onto area',{ability:'DEX',failure:'restrained inverted 3 ft up',endAfterTriggerWhen:'none restrained'},[0]],
  ['recovery','while restrained',{rules:[{event:'Target turn end',test:'DEX save',optional:true},
    {event:'Action by target or helper in reach',test:'INT Arcana vs spell DC'},{event:'Spell ends',end:true}]},[1]]];
sanctuaryPlans['linked-glyphs|AITFR-AVT']=[
  ['inscribe','surface or closable object',{detectionDiameterFt:10,breakIfMovedBeyondFt:10,detectBoth:'INT Investigation vs spell DC'}],
  ['trigger','configurable detection glyph',{filters:['circumstances','physical','kind','alignment','password'],singleUse:true},[0]],
  ['alarm','at effect glyph',{maxLinkMiles:100,pingCasterWithinMiles:1,wakes:true},[1],'Alarm'],
  ['store','cast prepared spell during setup',{maxLinkFt:100,levelCap:4,slot5Plus:'cap equals slot',defer:true},[0],'Spell'],
  ['release','triggered',{single:'triggering creature',area:'effect glyph',harmfulCreations:'nearest effect glyph',
    concentration:'full duration'},[1,3],'Spell']];
