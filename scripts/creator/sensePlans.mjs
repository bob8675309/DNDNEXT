// Offline authoring notes only. No card authorizes access to a campaign record.
export const sensePlans={};
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{sensePlans[slug+'|'+source]=cards};
  const barriers={stoneFt:1,woodFt:modern?1:3,dirtFt:modern?1:3,metalIn:1,metalKind:modern?'any':'common',leadSheet:true};
  const focus=modern?'Magic action':'action';
  const scan=()=>['sense','within range of caster',{radiusFt:30,blockedBy:barriers}];
  add('detect-evil-and-good',scan(),
    ['locate','matching creature',{types:['aberration','celestial','elemental','fey','fiend','undead']},[0]],
    ['sense','area',{subject:modern?'active Hallow and location':'consecrated or desecrated place or object'},[0]]);
  add('detect-magic',scan(),
    ['presence','magic in range',{locate:false},[0]],
    ['aura','magic sensed',{cost:focus,requires:'visible creature or object bearing magic',
      school:modern?'spell effects only':'if any'},[1]]);
  add('detect-poison-and-disease',scan(),
    ['identify','matching hazards',{result:['kind','location'],subjects:modern?
      ['poison','poisonous or venomous creature','magical contagion']:['poison','poisonous creature','disease']},[0]]);
  add('detect-thoughts',
    ['focus','on cast or repeat',{radiusFt:30,repeatCost:focus,eligible:modern?'language or telepathy':'INT above 3 and speaks a language'}],
    ['presence','search',{readContent:false,blockedBy:modern?barriers:{rockFt:2,nonLeadMetalIn:2,leadSheet:true}},[0]],
    ['read','visible or previously detected subject still in range',{depth:'surface only',requiresPriorDetectionIfUnseen:true},[0]],
    ['probe',modern?'next turn':'same subject',{cost:focus,save:'WIS',success:'end spell',
      failure:['reasoning','emotions','major concern'],awareEitherWay:true},[2]],
    ['escape','still focused after failed save',{cost:'target action',test:modern?'INT Arcana vs spell DC':'opposed INT checks',success:'end spell'},[3]]);
  add('find-traps',
    ['screen','line of sight',{intentionalDanger:true,excludeNaturalHazards:true}],
    ['sense','qualifying trap',{presence:true,danger:'general nature',locate:false},[0]]);
  add('locate-animals-or-plants',
    ['search','name or describe kind',{miles:5,kinds:modern?['beast','plant creature','nonmagical plant']:['beast','plant']}],
    ['report','nearest match',{direction:true,distance:true},[0]]);
  for(const creature of [false,true]){
    const blockedBy=creature&&!modern?'running water at least 10 ft wide':'any lead';
    add(creature?'locate-creature':'locate-object',
      ['search','familiar subject',{withinFt:1000,blockedBy,excludeChangedForm:creature,
        result:['direction','movement heading if moving']}],
      ['match','specific subject',{previouslySeenWithinFt:30},[0],'Specific'],
      ['match','nearest of kind',{...(creature?{previouslySeenWithinFt:30}:{kindOnly:true})},[0],'Nearest']);
  }
  add('identify',
    ['touch','entire casting',{continuous:true}],
    ['inspect','object',{magic:['properties','usage','attunement requirement','charges'],spells:['ongoing','creator']},[0],'Object'],
    ['inspect','creature',{spells:['ongoing']},[0],'Creature']);
  add('nondetection',
    ['touch','willing creature or place or object',{placeOrObjectMaxDimensionFt:10}],
    ['hide','while active',{block:[modern?'divination spell targeting':'divination magic targeting','magical scrying sensors']},[0]]);
  add('message',
    ['whisper','point toward recipient',{throughSolid:'familiar and known beyond obstruction',
      blockedBy:{magicalSilence:true,stoneFt:1,leadSheet:true,woodFt:modern?1:3,metalIn:modern?12:1,
        metalKind:modern?'any':'common'},...(!modern&&{routeAroundCorners:true})}],
    ['reply','optional whisper',{outboundAudience:'recipient only',replyAudience:'caster only'},[0]]);
  add('sending',
    ['address','mental message',{maxWords:25,recipient:modern?'met or described by someone who met them':'familiar'}],
    ['deliver','any distance',{crossPlane:true,chance:{percent:5,when:'different plane',outcome:'message lost'},failureNotice:modern,
      recognizeKnownSender:true,...(!modern&&{minINTToUnderstand:1})},[0]],
    ['reply','successful delivery',{optional:true,immediate:true,maxWords:25},[1]],
    ...(modern?[['block','recipient after delivery',{optional:true,hours:8,scope:'this sender',onRetry:'fail and inform sender'},[1]]]:[]));
  add('telepathy',
    ['link','familiar willing creature',{samePlane:true,breakOnPlaneChange:true}],
    ['share','instant two-way',{recognizeSender:true,content:['words','images','sounds','other senses'],
      ...(!modern&&{minINTToUnderstand:1})},[0]]);
  add('rarys-telepathic-bond',
    ['link','willing in range',{max:8,requires:modern?'language communication':'INT above 2'}],
    ['communicate','linked group',{sharedLanguageRequired:false,distance:'unlimited on same plane'},[0]]);
  const modes=modern?['spoken','signed']:['spoken'];
  add('tongues',
    ['understand','touched recipient',{modes,requiresPerception:true}],
    ['be understood','recipient communicates',{modes,audience:'perceives communication and knows a language'},[0]]);
  add('comprehend-languages',
    ['understand','perceived language',{modes,literal:true}],
    ['read','touch visible writing surface',{minutesPerPage:1,decodeSecrets:false,decodeSymbols:false}]);
  add('speak-with-animals',
    ['communicate','beasts',{mode:'verbal',interaction:modern?'Influence skill options':'small favors at DM discretion'}],
    ['inquire','within beast knowledge',{subjects:['nearby places','monsters','last day observations']},[0]]);
  add('speak-with-plants',
    ['animate','plants within 30 ft',{simpleCommands:true,uproot:false,...(modern&&{stationary:true})}],
    ['inquire','local observations',{lookbackDays:1,plantCreature:'shared language only'},[0]],
    ['terrain','for duration',{options:['normalize difficult plant growth','make planted terrain difficult'],
      ...(!modern&&{releaseFromEntangle:true})},[0]]);
  add('animal-messenger',
    ['select','visible Tiny Beast',modern?{save:'CHA',automaticSuccess:'CR other than zero',requiresFailure:true}:{save:false}],
    ['dispatch','eligible messenger',{visitedDestination:true,recipient:'description',maxWords:25,
      milesPerDay:25,flyingMilesPerDay:50,hoursPerSlotAboveTwo:48},[0]],
    ['deliver','arrive in time',{mimicSender:true,timeout:'lose message and return to origin'},[1]]);
  add('illusory-script',
    ['inscribe','writing surface',{readers:['caster','designated at casting','truesight'],dispel:'erase both versions'}],
    ['mask','other readers',{unreadable:true},[0],'Conceal'],
    ['substitute','other readers',{alter:['meaning','handwriting','language'],languageKnown:true},[0],'Decoy']);
}
