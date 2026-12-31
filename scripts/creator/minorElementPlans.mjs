// Branch choices belong to one casting. Keep temporary caps scoped to the original spell.
export const minorElementPlans={};
const choice=(operation,when,params,path,requires=[])=>[operation,when,params,requires,path];
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{minorElementPlans[slug+'|'+source]=cards};
  const cap={maxActive:3,...(!modern&&{dismiss:'action'})};
  add('cordon-of-arrows',
    ['plant','nonmagical arrows or bolts',{count:modern?'up to four':'four',extraPerSlotAboveTwo:2,
      exempt:'caster and designated creatures',...(modern&&{casterSpace:true,preventUproot:true})}],
    ['save','within 30 ft',{ability:'DEX',failure:modern?'2d4 piercing':'1d6 piercing',
      timing:{events:['enter','end'],limit:'first-entry'}},[0]],
    ['consume','each shot regardless of save',{pieces:1,endWhenEmpty:true},[1]]);
  add('sunbeam',
    ['light','active',{sunlight:true,brightFt:30,additionalDimFt:30,origin:modern?'above caster':'hand'}],
    ['line','on cast or repeat',{lengthFt:60,widthFt:5,repeatCost:modern?'Magic action':'action'},[0]],
    ['save','each creature in line',{ability:'CON',damage:'6d8 radiant',success:'half damage only',
      failure:'blinded until caster next turn',...(!modern&&{disadvantage:['undead','ooze']})},[1]]);
  add('produce-flame',
    ['light','hand',{brightFt:modern?20:10,additionalDimFt:modern?20:10,endOnRecast:true,
      ...(modern?{heat:false,ignite:false}:{dismiss:'action',protectCasterAndGear:true})}],
    ['attack',modern?'Magic action':'on cast or later action',{kind:'ranged spell',rangeFt:modern?60:30,
      target:modern?'creature or object':'creature',endsOnThrow:!modern},[0]],
    ['damage','hit',{dice:'1d8',type:'fire',addDieAtLevels:[5,11,17]},[1]]);
  add('druidcraft',
    choice('forecast','local weather',{aheadHours:24,displayRounds:1},'Forecast'),
    choice('open','flower, seed pod or leaf bud',{instant:true},'Bloom'),
    choice('sensory','harmless',{cubeFt:5},'Sensory'),
    choice('flame','candle, torch or campfire',{choose:['ignite','extinguish']},'Fire'));
  add('prestidigitation',
    choice('sensory','instant',{harmless:true},'Sensory'),
    choice('flame','candle, torch or small campfire',{choose:['ignite','extinguish']},'Fire'),
    choice('alter','object',{maxCubicFt:1,choose:['clean','soil']},'Clean or soil'),
    choice('alter','nonliving material',{...cap,maxCubicFt:1,choose:['warm','chill','flavor'],minutes:60},'Sensation'),
    choice('mark','object or surface',{...cap,minutes:60},'Mark'),
    choice('create','hand-sized',{...cap,choose:['nonmagical trinket','illusory image'],until:'end of caster next turn',
      ...(modern&&{trinketDamage:false,trinketValue:0})},'Creation'));
  const minute={...cap,minutes:1};
  add('thaumaturgy',
    choice('appearance','own eyes',minute,'Eyes'),
    choice('amplify','own voice',{...minute,maxFactor:3,...(modern&&{advantage:'CHA Intimidation'})},'Voice'),
    choice('alter','flames',{...minute,options:['flicker','brightness','color']},'Fire'),
    choice('move','unlocked door or window',{instant:true,choose:['open','shut']},'Opening'),
    choice('sound','chosen point',{instant:true},'Sound'),
    choice('shake','ground',{...minute,harmless:true},'Tremor'));
}
minorElementPlans['elementalism|XPHB']=[
  choice('breeze','5 ft cube',{close:'unheld doors and shutters',stir:'dust, leaves or fabric'},'Air'),
  choice('dust','dirt or sand',{choose:['dust 5 ft square','write one word']},'Earth'),
  choice('embers','5 ft cube',{harmless:true,scentMinutes:1,ignite:['candle','torch','lamp']},'Fire'),
  choice('water','mist or clean water',{mistCubeFt:5,alternativeCups:1,evaporateMinutes:1},'Water'),
  choice('sculpt','1 ft cube',{materials:['dirt','sand','fire','smoke','mist','water'],minutes:60},'Sculpt')
];
const breath=['acid','cold','fire','lightning','poison'];
for(const source of ['XGE','XPHB'])minorElementPlans['dragons-breath|'+source]=[
  ['grant','willing touch',{choose:breath,...(source==='XGE'&&{mouthRequired:true})}],
  ['exhale','repeatable by recipient',{coneFt:15,cost:source==='XGE'?'action':'Magic action'},[0]],
  ['save','creatures in cone',{ability:'DEX',damage:'3d6 chosen type',success:'half',perSlotAboveTwo:'1d6'},[1]]
];
const lasting={minutes:60,maxActive:3,dismiss:'action'};
Object.assign(minorElementPlans,{
  'control-flames|XGE':[
    ['target','visible nonmagical flame',{cubeFt:5}],
    choice('spread','fuel present',{oneDirectionFt:5},'Spread',[0]),
    choice('extinguish','in cube',{instant:true},'Extinguish',[0]),
    choice('alter','illumination',{...lasting,areaFactors:[0.5,2],allowColor:true},'Light',[0]),
    choice('animate','simple shapes',lasting,'Shapes',[0])
  ],
  'pyrotechnics|XGE':[
    ['extinguish','visible nonmagical fire',{cubeFt:5}],
    choice('save','within 10 ft',{ability:'CON',failure:'blind through caster next turn'},'Fireworks',[0]),
    choice('obscure','smoke',{radiusFt:20,heavy:true,aroundCorners:true,minutes:1,endOn:'strong wind'},'Smoke',[0])
  ],
  'immolation|XGE':[
    ['save','visible creature',{ability:'DEX',damage:'8d6 fire',success:'half damage only'}],
    ['burn','failure',{brightFt:30,additionalDimFt:30,mundaneExtinguish:false},[0]],
    ['recovery','burning target',{rules:[{event:'turn end',test:'DEX save',onFailure:'4d6 fire'}]},[1]],
    ['transform','killed by spell damage',{result:'ash'},[0]]
  ],
  'melfs-minute-meteors|XGE':[
    ['reserve','orbit caster',{count:6,extraPerSlotAboveThree:2}],
    ['launch','cast or later bonus action',{spend:[1,2],rangeFt:120,splitTargets:true},[0]],
    ['save','destination or solid impact per meteor',{radiusFt:5,ability:'DEX',damage:'2d6 fire',success:'half'},[1]]
  ],
  'tashas-caustic-brew|TCE':[
    ['save','30 by 5 ft line',{ability:'DEX',failure:'coated'}],
    ['damage','coated target starts turn',{dice:'2d4',type:'acid',perSlotAboveOne:'2d4',timing:{events:['start'],limit:'each'}},[0]],
    ['recovery','remove acid',{rules:[{event:'target action to wash or scrape',end:true},{event:'helper action to wash or scrape',end:true}]},[0]]
  ],
  'elemental-bane|XGE':[
    ['save','visible creature',{ability:'CON',choose:['acid','cold','fire','lightning','thunder'],extraTargetsPerSlotAboveFour:1,maxSeparationFt:30}],
    ['suppress','failed save',{resistance:'chosen type'},[0]],
    ['extra damage','first damage of chosen type each turn',{dice:'2d6',type:'chosen'},[1]]
  ],
  'ashardalons-stride|FTD':[
    ['movement','caster',{extraFt:20,extraFtPerSlotAboveThree:5,provokeOpportunityAttacks:false}],
    ['damage','move within 5 ft of creature or unattended object',{dice:'1d6',type:'fire',perSlotAboveThree:'1d6',maxPerTargetPerTurn:1},[0]]
  ]
});
