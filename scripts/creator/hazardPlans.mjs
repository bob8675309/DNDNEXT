// Each timing preview covers one qualifying subject. Review other triggers separately.
const firstOrStart={events:['enter','start'],limit:'first-entry'};
const moving={events:['appear','overtaken','enter','end'],limit:'once'};
const area=(when,ability,damage,extra={})=>['save',when,{ability,damage,success:'half damage only',...extra}];
const circle={rangeMiles:1,concentration:false,minimumSlotEachSecondary:3,failIfMissingSlot:true,
  endEarly:'any participant joins another circle casting of this spell'};
export const hazardPlans={
  'air-bubble|AAG':[
    ['air','visible willing creature',{headsCovered:1,freshAirUntilEnd:true,multipleHeads:'one globe suffices if breathing is shared',extraGlobesPerSlotAboveTwo:2}]
  ],
  'skywrite|XGE':[
    ['cloud writing','visible sky',{maxWords:10,stationary:true,disperse:'strong wind'}]
  ],
  'doomtide|FRHOF':[
    ['fog','sphere',{radiusFt:20,magicalDarkness:true,endOn:'strong wind'}],
    ['drift','caster turn start',{awayFt:10},[0]],
    ['save','fog exposure',{ability:'WIS',damage:'5d6 psychic',success:'half damage only',timing:moving,
      failure:'subtract 1d6 from saves through target next turn'},[1]],
    ['circle override','only on circle casting',{...circle,minSecondary:5,consume:'three black pearls from Pandemonium',
      duration:'until dispelled'},[0]]
  ],
  'red-rain|GRIMHOLLOWPG24':[
    ['spend','casting',{hitDice:8,failIfInsufficient:true}],
    ['rain','after 1d6 times 5 minutes',{radiusMiles:5,killMundanePlantsAfterMinutes:10},[0]],
    ['save','beast or plant creature',{ability:'WIS',failure:'frightened until outside for one minute'},[1]],
    ['exposure','per 10 minutes of direct rain',{exhaustion:1,damage:'2d10 necrotic',maxHPLoss:'necrotic damage dealt'},[1]],
    ['persist','while exhaustion from this spell remains',{retainMaxHPLoss:true,autoFail:'saves to remove poisoned'},[3]],
    ['aftermath','spell ends',{prevent:'beast and plant creature return and plant regrowth',days:'roll the eight expended dice'},[0,1]]
  ],
  'watery-sphere|XGE':[
    ['sphere','visible point',{radiusFt:5,maxHoverFt:10,move:'action, straight up to 30 ft',safeDescent:true}],
    ['save','inside or rammed',{ability:'STR',autoPass:'Huge or larger',voluntaryFail:'Large or smaller',
      success:'nearest free outside space chosen by creature',failure:'engulf and restrain'},[0]],
    ['capacity','carry restrained occupants',{choose:['four Medium or smaller','one Large'],overflow:'drop random prior occupant prone within 5 ft'},[1]],
    ['recovery','restrained occupant',{rules:[{event:'turn end',test:'STR save',optional:true}]},[1]],
    ['release','spell ends',{extinguishNormalFlamesFt:30,remainingOccupants:'prone where sphere falls',waterVanishes:true},[0,2]]
  ],
  'whirlwind|XGE':[
    ['cylinder','visible ground',{radiusFt:10,heightFt:30,move:'action up to 30 ft along ground',collect:'loose unattended objects up to Medium'}],
    ['save','first contact per turn',{ability:'DEX',damage:'10d6 bludgeoning',success:'half damage only',
      timing:{events:['appear','enter','overtaken'],limit:'once'}},[0]],
    ['save','Large or smaller after failed DEX',{ability:'STR',failure:'restrained and carried'},[1]],
    ['lift','restrained turn start',{feet:5,cap:'top',onEnd:'fall unless able to stay aloft'},[2]],
    ['recovery','escape launches in random direction 3d6 times 10 ft',{rules:[{event:'target action',test:'STR or DEX check vs spell DC'}]},[2]]
  ],
  'abi-dalzims-horrid-wilting|XGE':[
    area('30 ft cube','CON','12d8 necrotic',{exclude:['construct','undead'],disadvantage:['plant','water elemental']}),
    ['wither','same cube',{destroy:'nonmagical noncreature vegetation'},[0]]
  ],
  'aganazzars-scorcher|XGE':[area('30 by 5 ft line','DEX','3d8 fire',{perSlotAboveTwo:'1d8'})],
  'frost-fingers|IDROTF':[
    area('15 ft cone','CON','2d8 cold',{perSlotAboveOne:'1d8'}),
    ['freeze','same cone',{liquids:'unattended and nonmagical'},[0]]
  ],
  'gravity-fissure|EGW':[
    ['line','from caster',{lengthFt:100,widthFt:5}],
    ['save','in line',{ability:'CON',damage:'8d8 force',success:'half',perSlotAboveSix:'1d8'},[0]],
    ['save','outside but within 10 ft of line',{ability:'CON',failure:'8d8 force and pull into line',success:'none',perSlotAboveSix:'1d8'},[0]]
  ],
  'gravity-sinkhole|EGW':[
    area('visible point, 20 ft radius','CON','5d10 force',{perSlotAboveFour:'1d10'}),
    ['pull','failure',{straight:true,to:'nearest free space to center, including air'},[0]]
  ],
  'magnify-gravity|EGW':[
    area('visible point, 10 ft radius on casting turn','CON','2d8 force',{perSlotAboveOne:'1d8',failure:'half speed through target next turn'}),
    ['resist movement','unattended objects in sphere',{liftOrMove:'STR check vs spell DC',until:'caster next turn starts'},[0]]
  ],
  'pulse-wave|EGW':[
    ['direction','30 ft cone',{chooseOnce:['push','pull'],distanceFt:15,extraFtPerSlotAboveThree:5}],
    ['save','creatures in cone',{ability:'CON',damage:'6d6 force',perSlotAboveThree:'1d6',failure:'move',success:'half damage only'},[0]],
    ['move','fully inside cone',{objects:'unsecured only'},[0]]
  ],
  'tremor|GRIMHOLLOWPG24':[
    ['terrain','around caster',{radiusFt:15,difficult:true,excludeCaster:true}],
    ['save','affected creature',{timing:{events:['enter','overtaken','end'],limit:'once'},ability:'DEX',
      failure:'1d6 bludgeoning and prone',perSlotAboveOne:'1d6'},[0]]
  ],
  'dark-star|EGW':[
    ['sphere','chosen point',{maxRadiusFt:40,difficult:true,block:['darkvision','mundane light','sound','verbal casting']}],
    ['suppress','fully inside',{immune:'thunder for creatures and objects',deafen:true},[0]],
    ['save','creature exposure',{timing:firstOrStart,ability:'CON',damage:'8d10 force',success:'half'},[0]],
    ['disintegrate','this damage reduces creature to zero HP',{include:'worn and carried nonmagic items'},[2]]
  ],
  'overgrow|GRIMHOLLOWPG24':[
    ['target','Huge or smaller',{excludeWornOrCarried:true,extraPerSlotAboveTwo:1}],
    ['save','creature',{ability:'STR',failure:'restrained'},[0],'Creature'],
    ['recovery','restrained',{rules:[{event:'target turn end',test:'STR save',optional:true}]},[1],'Creature'],
    ['pin','object',{immobile:true,extraClimbCost:false,free:'STR Athletics vs spell DC if able to move weight'},[0],'Object']
  ],
  'ravenous-void|EGW':[
    ['sphere','visible point',{radiusFt:20,difficultInsideAndWithinFt:100,destroy:'unattended nonmagic objects fully inside'}],
    ['pull','within 100 ft of sphere',{unsecuredObjects:'appearance and caster turn start',creatures:'own turn start on failed STR save',
      destination:'nearest free space to center'},[0]],
    ['damage','inside sphere',{timing:firstOrStart,damage:'5d10 force',restrained:true,hoverIfAirborne:true},[0]],
    ['recovery','restraint',{rules:[{event:'self or reachable helper action',test:'STR check vs spell DC'},{event:'exit sphere',end:true}]},[2]],
    ['annihilate','spell reduces creature to zero HP',{include:'worn and carried nonmagic items'},[2]]
  ],
  'spellfire-storm|FRHOF':[
    ['cylinder','bright light',{radiusFt:20,heightFt:20,allowDesignatedExemptions:true}],
    ['save','exposure',{ability:'CON',damage:'4d10 radiant',success:'half',perSlotAboveFour:'1d10',
      timing:{events:['appear','enter','end'],limit:'once'}},[0]],
    ['save','each spell cast inside',{ability:'CON',failure:'no effect, casting action lost, slot retained'},[0]],
    ['circle override','only on circle casting',{...circle,consume:'blue star sapphire worth at least 25000 gp',
      byMinimumSecondary:{1:{radiusFt:40,heightFt:40,hours:1},4:{radiusFt:60,heightFt:60,hours:8},7:{radiusFt:100,heightFt:100,hours:24}}},[0]]
  ],
  'wither-and-bloom|SCC':[
    ['sphere','chosen point',{radiusFt:10,wither:'nonmagical vegetation'}],
    ['save','chosen creatures inside',{ability:'CON',damage:'2d6 necrotic',success:'half',perSlotAboveTwo:'1d6'},[0]],
    ['heal','one chosen creature inside',{optional:true,spendHitDice:1,extraDicePerSlotAboveTwo:1,add:'casting modifier'},[0]]
  ],
  'wrath-of-nature|XGE':[
    ['animate','visible point',{cubeFt:60,difficultForEnemies:'grass or undergrowth'}],
    ['save','caster turn start, enemies within 10 ft of trees',{ability:'DEX',failure:'4d6 slashing'},[0]],
    ['save','caster turn end, one grounded creature',{ability:'STR',failure:'restrained'},[0]],
    ['recovery','restrained by roots',{rules:[{event:'target action',test:'STR Athletics vs spell DC'}]},[2]],
    ['attack','bonus action with loose rock inside cube',{kind:'ranged spell',target:'visible creature inside',hit:'3d8 nonmagical bludgeoning'},[0]],
    ['save','rock hit',{ability:'STR',failure:'prone'},[4]]
  ]
};
