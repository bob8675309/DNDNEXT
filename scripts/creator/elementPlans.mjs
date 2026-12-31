// Each preview assumes one affected creature and manually confirmed qualifying events.
const temporary={minutes:60,maxActiveNonInstant:2,dismiss:'action'};
const radiant={dice:'4d8',type:'radiant',perSlotAboveFive:'1d8'};
const instantMovement={instant:true,damage:false};
export const elementPlans={
  'control-winds|XGE':[
    ['place','visible cube',{edgeFt:100,action:['switch','pause','resume']}],
    ['wind','horizontal direction',{choose:['calm','moderate','strong'],moderateOrStrong:'ranged weapon disadvantage crossing or targeting inside',
      strongExtraFtPerFtAgainst:1},[0],'Gusts'],
    ['wind','downward',{rangedWeaponDisadvantage:'crossing or targeting inside'},[0],'Downdraft'],
    ['save','flying only',{ability:'STR',failure:'prone',timing:{events:['enter','start'],limit:'first-entry'}},[2],'Downdraft'],
    ['wind','upward',{fallDamageFactor:0.5,verticalJumpBonusFt:10},[0],'Updraft']
  ],
  'gust|XGE':[
    ['target','visible point',{direction:'away from caster'}],
    ['save','Medium or smaller creature',{ability:'STR',failurePushMaxFt:5},[0],'Creature'],
    ['push','unheld uncarried object',{maxLb:5,maxFt:10,damage:false},[0],'Object'],
    ['sensory','air disturbance',{harmless:true},[0],'Sensory']
  ],
  'mold-earth|XGE':[
    ['target','visible dirt or stone',{cubeFt:5}],
    ['excavate','loose earth',{alongGroundFt:5,...instantMovement},[0],'Excavate'],
    ['decorate','shapes or colors',{...temporary},[0],'Decorate'],
    ['terrain','ground only',{toggleDifficulty:true,...temporary},[0],'Terrain']
  ],
  'shape-water|XGE':[
    ['target','visible water',{cubeFt:5}],
    ['redirect','move or change flow',{maxFt:5,...instantMovement},[0],'Flow'],
    ['animate','simple shapes',{...temporary},[0],'Shape'],
    ['alter','color or opacity',{uniform:true,...temporary},[0],'Appearance'],
    ['freeze','no creature inside',{...temporary,thawAtEnd:true},[0],'Freeze']
  ],
  'wall-of-gloom|GRIMHOLLOWPG24':[
    ['place','solid surface',{straightFt:[60,10,5],ringDiameterHeightThicknessFt:[20,20,5],
      blocksSight:true,dimFt:100,exempt:'caster and designated creatures'}],
    ['save','approach within 20 ft or start there',{ability:'CHA',failure:'incapacitated until target next turn starts'},[0]],
    ['save','inside wall',{ability:'CHA',failureExhaustion:1,timing:{events:['enter','end'],limit:'first-entry'}},[0]]
  ],
  'wall-of-light|XGE':[
    ['place','any orientation',{maxFt:[60,10,5],mayFloat:true,blocksSight:true,blocksMovement:false,brightFt:120,additionalDimFt:120}],
    ['save','in area on appearance',{ability:'CON',...radiant,success:'half damage only',failureBlindMinutes:1},[0]],
    ['recovery','blindness only',{rules:[{event:'target turn end',optional:true,test:'CON save'}]},[1]],
    ['damage','end turn inside',{...radiant,timing:{events:['end'],limit:'each'}},[0]],
    ['attack','action against visible creature',{kind:'ranged spell',withinFtOfWall:60,onHit:radiant},[0]],
    ['shorten','hit or miss',{loseFt:10,endAtFt:0},[4]]
  ],
  'wall-of-sand|XGE':[
    ['place','visible ground',{maxFt:[30,10,10],blocksSight:true,blocksMovement:false}],
    ['terrain','inside',{blinded:true,movementCostPerFt:3},[0]]
  ],
  'wall-of-water|XGE':[
    ['place','visible ground',{straightFt:[30,10,1],ringDiameterHeightThicknessFt:[20,20,1],difficult:true}],
    ['intercept','entering ranged weapon or crossing fire',{weaponAttack:'disadvantage',fireDamageFactor:0.5},[0]],
    ['freeze','cold spell passes through',{minimumSquareFtEdge:5,acPerSection:5,hpPerSection:15},[0]],
    ['breach','frozen section zero HP',{refills:false},[2]]
  ],
  'warding-wind|XGE':[
    ['wind','follow caster',{radiusFt:10,mph:20,deafensCasterAndOthers:true,difficultExceptCaster:true}],
    ['disperse','within area',{extinguish:'exposed torch or smaller',exclude:'wind-dispersible vapor, gas and fog'},[0]],
    ['disadvantage','ranged weapon crosses boundary',{direction:'either'},[0]]
  ],
  'bones-of-the-earth|XGE':[
    ['pillars','visible ground with sufficient width',{count:6,extraPerSlotAboveSix:2,diameterFt:5,heightFt:30,ac:5,hp:30}],
    ['save','under Medium or smaller creature',{ability:'DEX',voluntaryFailure:true,failure:'lift'},[0]],
    ['pin','lift obstructed',{damage:'6d6 bludgeoning',restrained:true},[1]],
    ['recovery','pin only, move off or fall on escape',{rules:[{event:'target action',test:'STR or DEX check vs spell DC'}]},[2]],
    ['rubble','pillar zero HP',{difficultRadiusFt:10,clearMinutesPerFiveFtDiameter:1},[0]]
  ],
  'dust-devil|XGE':[
    ['place','visible free air',{cubeFt:5}],
    ['save','end turn within 5 ft',{ability:'STR',damage:'1d8 bludgeoning',perSlotAboveTwo:'1d8',
      failurePushFt:10,success:'half damage only',timing:{events:['end'],limit:'each'}},[0]],
    ['move','bonus action',{maxFt:30},[0]],
    ['obscure','moves over sand, dust, loose dirt or light gravel',{heavy:true,radiusFt:10,until:'caster next turn starts'},[2]]
  ],
  'earthbind|XGE':[
    ['save','visible creature',{ability:'STR',failureFlySpeedFt:0}],
    ['descend','airborne after failure',{safe:true,ftPerRound:60,until:'ground or effect ends'},[0]]
  ],
  'maximilians-earthen-grasp|XGE':[
    ['hand','visible free ground',{squareFt:5,size:'Medium'}],
    ['save','visible target within 5 ft of hand',{ability:'STR',failure:'2d6 bludgeoning and restrained'},[0]],
    ['crush','caster action while restrained',{save:'STR',damage:'2d6 bludgeoning',success:'half'},[1]],
    ['recovery','restraint only',{rules:[{event:'target action',test:'STR check vs spell DC'},
      {event:'caster action to retarget or relocate to free space',end:true}]},[1]]
  ],
  'rimes-binding-ice|FTD':[
    ['save','30 ft cone',{ability:'CON',damage:'3d8 cold',perSlotAboveTwo:'1d8',success:'half damage only'}],
    ['hinder','failure',{speedFt:0,minutes:1},[0]],
    ['recovery','ice only',{rules:[{event:'target action',end:true},{event:'helper action within reach',end:true}]},[1]]
  ],
  'snillocs-snowball-swarm|XGE':[
    ['save','5 ft radius sphere',{ability:'DEX',damage:'3d6 cold',success:'half',perSlotAboveTwo:'1d6'}]
  ],
  'tidal-wave|XGE':[
    ['save','wave area',{maxFt:[30,10,10],ability:'DEX',damage:'4d8 bludgeoning',failure:'prone',success:'half damage only'}],
    ['extinguish','wave spreads then disappears',{unprotectedOnly:true,extraFt:30},[0]]
  ],
  'transmute-rock|XGE':[
    ['target','visible nonmagical stone or mud',{cubeFt:40}],
    ['terrain','ground becomes mud',{movementCostPerFt:4},[0],'Ground'],
    ['save','mud contact',{ability:'STR',failure:'restrained',timing:{events:['appear','enter','end'],limit:'first-entry'}},[1],'Ground'],
    ['recovery','pull free',{rules:[{event:'target action',end:true}]},[2],'Ground'],
    ['save','falling ceiling mud',{ability:'DEX',damage:'4d8 bludgeoning',success:'half'},[0],'Ceiling'],
    ['save','mud or quicksand becomes rock',{maxDepthFt:10,ability:'DEX',success:'safe free surface space',failure:'restrained'},[0],'Solidify'],
    ['recovery','target or helper in reach',{rules:[{event:'action to break rock',test:'DC 20 STR check'},
      {event:'rock destroyed',end:true}],ac:15,hp:25,immune:['poison','psychic']},[5],'Solidify']
  ]
};
