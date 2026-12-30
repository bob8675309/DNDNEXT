// Hand-decomposed base behavior. Ordered event cards, never execution instructions.
// Original catalog keys are exact. A different printing requires its own review.
export const plans = {
  'preserve|GRIMHOLLOWPG24': [
    ['suspend decay','placed inside sack',{target:'perishable items',maxLb:5,preventAging:true}]
  ],
  'protection-from-poison|XPHB': [
    ['remove condition','touch',{condition:'poisoned'}],
    ['advantage','save to avoid or end condition',{condition:'poisoned'}],
    ['resist','while active',{type:'poison'}]
  ],
  'invisibility|XPHB': [
    ['condition','touch',{condition:'invisible'}],
    ['expire','immediately after target attack roll, damage dealt or cast',{}]
  ],
  'lesser-restoration|XPHB': [
    ['remove condition','touch',{choose:1,options:'blinded deafened paralyzed poisoned'}]
  ],
  'heroism|XPHB': [
    ['immunity','willing touched creature',{condition:'frightened'}],
    ['temporary HP','start of each target turn',{amount:'casting modifier'}]
  ],
  'jump|XPHB': [
    ['jump','once on each willing touched target turn',{spendMovementFt:10,maxFt:30}]
  ],
  'longstrider|XPHB': [
    ['speed','touch',{addFt:10}]
  ],
  'spider-climb|XPHB': [
    ['grant movement','willing touched creature',{mode:'climb',speed:'own speed',ceiling:true,handsFree:true}]
  ],
  'water-breathing|XPHB': [
    ['grant respiration','chosen willing creatures',{maxTargets:10,medium:'water',keepNormal:true}]
  ],
  'regenerate|XPHB': [
    ['heal','touch',{dice:'4d8',flat:15}],
    ['heal','each target turn start',{flat:1}],
    ['regrow','severed body parts',{afterMinutes:2}]
  ],
  'resistance|XPHB': [
    ['reduce damage','once per turn when willing touched target suffers chosen type',{dice:'1d4',types:'acid bludgeoning cold fire lightning necrotic piercing poison radiant slashing thunder'}]
  ],
  'goodberry|XPHB': [
    ['create consumables','in hand',{count:10}],
    ['heal','eat one as bonus action',{flat:1,nourishDays:1}],
    ['expire','duration ends',{remove:'unused berries'}]
  ],
  'freedom-of-movement|XPHB': [
    ['grant movement','willing touched creature',{ignoreDifficultTerrain:true,swim:'own speed'}],
    ['immunity','magical sources only',{effects:'speed reduction, paralyzed, restrained'}],
    ['escape','nonmagical restraint',{spendMovementFt:5,automatic:true}]
  ],
  'fly|XPHB': [
    ['grant movement','willing touched creature',{mode:'fly',speedFt:60,hover:true}],
    ['fall','expires aloft unless fall can be stopped',{}]
  ],
  'feather-fall|XPHB': [
    ['limit descent','falling creatures',{maxTargets:5,ftPerRound:60}],
    ['prevent damage','lands during duration',{only:'this fall',expire:'individually on landing'}]
  ],
  'false-life|XPHB': [
    ['temporary HP','self',{dice:'2d4',flat:4}]
  ],
  'darkvision|XPHB': [
    ['grant sense','willing touched creature',{mode:'darkvision',rangeFt:150}]
  ],
  'blur|XPHB': [
    ['disadvantage','attacks against bearer',{except:'perceived via blindsight or truesight'}]
  ],
  'barkskin|XPHB': [
    ['modify defense','willing touched creature',{acFloor:17}]
  ],
  'aid|XPHB': [
    ['modify HP','chosen creatures',{maxTargets:3,current:5,maximum:5,perHigherSlot:5}]
  ],
  'fireball|XPHB': [
    ['area','on activation',{origin:'chosen point',shape:'sphere',radiusFt:20,targets:'each creature'}],
    ['save','per creature',{ability:'DEX',failure:'full',success:'half'}],
    ['damage','save result',{dice:'8d6',type:'fire',perHigherSlot:'1d6'}],
    ['ignite','independent of save',{target:'flammable object neither worn nor carried'}]
  ],
  'healing-word|XPHB': [
    ['heal','on activation',{target:'one visible creature',dice:'2d4',add:'casting modifier',perHigherSlot:'2d4'}]
  ],
  'magic-missile|XPHB': [
    ['allocate','before impact',{count:3,perHigherSlot:1,target:'visible creature',allowRepeat:true}],
    ['auto-hit','simultaneous',{scope:'each dart'}],
    ['damage','per dart',{dice:'1d4',flat:1,type:'force',rollSharing:'review'}]
  ],
  'chain-lightning|XPHB': [
    ['branch targets','from first visible creature or object',{maxExtra:3,perHigherSlot:1,radiusFt:30,distinct:true}],
    ['save','per target',{ability:'DEX',failure:'full',success:'half'}],
    ['damage','save result',{dice:'10d8',type:'lightning'}]
  ],
  'misty-step|XPHB': [
    ['teleport','on activation',{target:'self',maxFt:30,visible:true,unoccupied:true}]
  ],
  'shield|XPHB': [
    ['modify defense','attack hits or Magic Missile targets self',{ac:5,includeTrigger:true,until:'next own turn starts'}],
    ['prevent damage','while active',{only:'Magic Missile'}]
  ],
  'death-ward|XPHB': [
    ['arm','on activation',{uses:1,target:'touched creature'}],
    ['replace HP','would fall to zero',{hp:1,consume:'shared ward'}],
    ['prevent death','instant kill without damage',{consume:'shared ward'}]
  ],
  'mirror-image|XPHB': [
    ['create decoys','on activation',{count:3,target:'self'}],
    ['redirect hit','attack roll hits bearer',{diePerDecoy:'1d6',anyAtLeast:3,ignore:'blinded attacker or blindsight or truesight',destroy:1}],
    ['expire','no decoys remain',{}]
  ],
  'warding-bond|XPHB': [
    ['link','touch willing other',{maxFt:60}],
    ['modify defense','while linked',{ac:1,saves:1,resistance:'all damage'}],
    ['copy damage','linked target damaged',{to:'originator',factor:1,guard:'review recursive links'}],
    ['expire','originator zero HP or out of range or either relinked',{}]
  ],
  'counterspell|XPHB': [
    ['save','eligible cast in progress',{ability:'CON',target:'other caster'}],
    ['interrupt','failed save',{cancelEffect:true,spendAction:true,spendSlot:false}]
  ],
  'arcane-vigor|XPHB': [
    ['reserve dice','on activation',{pool:'unused HP dice',min:1,max:2,perHigherSlot:1}],
    ['heal','roll reserved dice',{target:'self',add:'casting modifier',consumeReserved:true}]
  ],
  'heat-metal|XPHB': [
    ['mark','on activation',{target:'visible manufactured metal object'}],
    ['damage','initial or later bonus action in range',{target:'contacting creatures',dice:'2d8',type:'fire',perHigherSlot:'1d8'}],
    ['save','damaged holder or wearer',{ability:'CON',failure:'drop if possible'}],
    ['disadvantage','did not drop regardless of save',{on:'attacks and checks',until:'next own turn starts'}]
  ],
  'spirit-guardians|XPHB': [
    ['area','follow bearer',{radiusFt:15,shape:'emanation',exclude:'designated at creation'}],
    ['speed','inside',{factor:0.5}],
    ['save','area enters creature or creature enters or ends turn inside',{ability:'WIS',limit:'once per creature per turn',success:'half',failure:'full'}],
    ['damage','save result',{dice:'3d8',type:'evil necrotic, otherwise radiant',perHigherSlot:'1d8'}]
  ],
  'vampiric-touch|XPHB': [
    ['attack','initial or later Magic action',{target:'one in reach, reselectable',mode:'melee spell'}],
    ['damage','hit',{dice:'3d6',type:'necrotic',perHigherSlot:'1d6'}],
    ['heal','damage dealt',{target:'self',basis:'actual necrotic',factor:0.5}]
  ],
  'contingency|XPHB': [
    ['store spell','cast both now',{maxLevel:5,action:true,selfEligible:true,payBoth:true,replacePrevious:true}],
    ['release','first configured event',{target:'self',mandatory:true,uses:1}],
    ['expire','component leaves bearer',{}]
  ],
  'glyph-of-warding|XPHB': [
    ['anchor','inscribe surface or closable object',{maxDiameterFt:10,breakBeyondFt:10,notice:'perception vs DC'}],
    ['arm','custom trigger with exceptions',{uses:1,choice:'rune or stored spell'}],
    ['save','rune only',{radiusFt:20,shape:'sphere',ability:'DEX',success:'half',failure:'full'}],
    ['damage','rune save result',{dice:'5d8',chooseAtCreation:'acid cold fire lightning thunder'}],
    ['release','stored spell only',{baseMaxLevel:3,prepared:true,paidUpFront:true,target:'triggering creature or centered there',concentration:'full duration',hostilePlacement:'nearest intruder'}]
  ],
  'tashas-bubbling-cauldron|XPHB': [
    ['create dispenser','ground, free space within 5 ft',{movable:false,stock:'max(1,casting modifier)',choice:'one common or uncommon potion'}],
    ['withdraw','ally or creator bonus action in reach',{quantity:1,expireWhenEmpty:true}],
    ['expire','consumption removes vial, recast removes unused potions',{trackBy:'creator and batch'}]
  ],
  'spare-the-dying|XPHB': [
    ['stabilize','on activation',{target:'living creature at zero HP'}]
  ],
  'absorb-elements|XGE': [
    ['resist','qualifying incoming energy',{type:'triggering type',until:'next own turn starts'}],
    ['damage','first melee hit on next own turn',{type:'stored type',dice:'1d6',uses:1}]
  ],
  'booming-blade|TCE': [
    ['attack','weapon strike',{mode:'melee',maxFt:5}],
    ['mark','hit',{until:'next own turn starts'}],
    ['damage','marked target moves voluntarily',{minFt:5,type:'thunder',dice:'1d8',uses:1}]
  ],
  'chaos-bolt|XGE': [
    ['attack','initial or rebound',{mode:'ranged spell',distinct:true}],
    ['damage','hit',{dice:'2d8 + 1d6',choose:'one d8 face determines type, check source table'}],
    ['rebound','matching d8s',{maxFt:30,origin:'last target',reroll:true,exclude:'all prior targets'}]
  ],
  'life-transference|XGE': [
    ['damage','on activation',{target:'self',dice:'4d8',type:'necrotic',reducible:false}],
    ['heal','self damage taken',{target:'visible other',factor:2}]
  ],
  'silvery-barbs|SCC': [
    ['reroll','triggering success',{die:'d20',keep:'lower'}],
    ['advantage','optional different visible creature',{uses:1,maxMinutes:1,on:'next attack, check or save',stack:false}]
  ],
  'healing-spirit|XGE': [
    ['area','visible location',{shape:'cube',sideFt:5,uses:'max(2,1+casting modifier)'}],
    ['heal','first entry per turn or turn starts inside',{optional:true,target:'self or visible creature except constructs and undead',dice:'1d6'}],
    ['move area','bonus action',{maxFt:30,visible:true}]
  ],
  'blood-bond|GRIMHOLLOWPG24': [
    ['reserve dice','fail if insufficient',{pool:'HP dice',spend:3}],
    ['temporary HP','on payment',{amount:'sum spent dice'}],
    ['link','same plane only',{grants:'tracking, telepathy, remote self/touch targeting'}],
    ['damage','target ends early',{type:'necrotic',removeAndMatch:'remaining temporary HP from this source'}]
  ],
  'life-tether|GRIMHOLLOWPG24': [
    ['save','choose visible target or retarget',{ability:'WIS',failure:'link'}],
    ['copy damage','originator damaged while linked',{to:'target',factor:0.5,round:'down',type:'necrotic'}],
    ['retarget','linked creature at zero HP',{cost:'bonus action',repeatSave:true}]
  ],
  'sanguine-shield|GRIMHOLLOWPG24': [
    ['reserve dice','fail if insufficient',{pool:'HP dice',spend:2}],
    ['temporary HP','count injured including self',{radiusFt:30,each:5,cap:15}],
    ['cover','while source temporary HP remains',{removePoolOnEnd:true}]
  ],
  'mirror-spell|GRIMHOLLOWPG24': [
    ['copy spell','visible other creature casting',{baseMaxLevel:3,automaticThrough:2,otherwise:'casting check DC 10 + level'}],
    ['release','successful copy',{slot:false,components:false,level:'minimum',stats:'copier'}]
  ]
};
