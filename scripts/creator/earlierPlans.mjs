// Explicit earlier printings for comparison. This index never decides campaign eligibility.
export const earlierPlans = {
  'contingency|PHB': [
    ['store spell','cast both now',{maxLevel:5,action:true,selfEligible:true,payBoth:true,replacePrevious:true}],
    ['release','first configured event',{target:'self',mandatory:true,uses:1},[0]],
    ['expire','component leaves bearer',{},[0]]
  ],
  'death-ward|PHB': [
    ['arm','touch',{uses:1}],
    ['replace HP','damage would drop target to zero HP',{hp:1,consume:'shared ward'},[0]],
    ['prevent death','instant death without damage',{consume:'shared ward'},[0]]
  ],
  'giant-insect|PHB': [
    ['transform','existing insects in range',{chooseOneGroup:{centipedes:10,spiders:3,wasps:5,scorpions:1},form:'matching giant',otherKinds:'DM discretion'}],
    ['command','on caster turn',{verbal:true,resolver:'DM'},[0]],
    ['revert','zero HP, expiry or action dismissal',{scope:'individual'},[0]]
  ],
  'glyph-of-warding|PHB': [
    ['anchor','surface or closable object',{maxDiameterFt:10,breakBeyondFt:10,notice:'INT investigation vs spell DC'}],
    ['arm','configured event with exceptions',{uses:1},[0]],
    ['save','rune only',{radiusFt:20,shape:'sphere',aroundCorners:true,ability:'DEX',success:'half',failure:'full'},[1],'Explosive rune'],
    ['damage','rune save result',{dice:'5d8',perHigherSlot:'1d8',chooseAtCreation:'acid cold fire lightning thunder'},[2],'Explosive rune'],
    ['release','stored spell only',{maxLevel:'glyph slot',prepared:true,paidUpFront:true,target:'triggering creature or centered there',concentration:'full duration',hostilePlacement:'nearest intruder'},[1],'Stored spell']
  ],
  'aid|PHB': [
    ['modify HP','chosen creatures',{maxTargets:3,current:5,maximum:5,perHigherSlot:5}]
  ],
  'barkskin|PHB': [
    ['modify defense','willing creature touched',{acFloor:16,regardlessOfArmor:true}]
  ],
  'blur|PHB': [
    ['disadvantage','attack against bearer',{except:'not reliant on sight or sees through illusions'}]
  ],
  'darkvision|PHB': [
    ['grant sense','willing creature touched',{mode:'darkvision',rangeFt:60}]
  ],
  'feather-fall|PHB': [
    ['limit descent','falling creatures',{maxTargets:5,ftPerRound:60}],
    ['prevent damage','lands before expiry',{only:'this fall',canLandStanding:true,endFor:'landed target'},[0]]
  ],
  'fly|PHB': [
    ['grant movement','willing creature touched',{mode:'fly',speedFt:60,extraTargetsPerSlot:1}],
    ['fall','expires aloft unless prevented',{},[0]]
  ],
  'jump|PHB': [
    ['jump','touch',{distanceFactor:3}]
  ],
  'longstrider|PHB': [
    ['speed','touch',{addFt:10,extraTargetsPerSlot:1}]
  ],
  'spider-climb|PHB': [
    ['grant movement','willing creature touched',{mode:'climb',speed:'walking speed',ceiling:true,handsFree:true}]
  ],
  'water-breathing|PHB': [
    ['grant respiration','visible willing creatures',{maxTargets:10,medium:'water',keepNormal:true}]
  ],
  'invisibility|PHB': [
    ['condition','touch',{condition:'invisible',include:'gear while worn or carried',extraTargetsPerSlot:1}],
    ['expire','attack or cast',{scope:'individual'},[0]]
  ],
  'lesser-restoration|PHB': [
    ['cleanse','touch',{choose:1,options:['one disease','blinded','deafened','paralyzed','poisoned']}]
  ],
  'protection-from-poison|PHB': [
    ['neutralize','touch',{poisons:1,choice:'known or random'}],
    ['advantage','saving throws against poisoning',{}],
    ['resist','while active',{type:'poison'}]
  ],
  'regenerate|PHB': [
    ['heal','touch',{dice:'4d8',flat:15}],
    ['heal','target turn starts',{flat:1}],
    ['regrow','severed parts',{afterMinutes:2,immediate:'held to stump'}]
  ],
  'resistance|PHB': [
    ['roll bonus','willing touched target chooses one save',{die:'1d4',timing:'before or after roll',uses:1,endOnUse:true}]
  ],
  'goodberry|PHB': [
    ['create consumables','in hand',{maxCount:10}],
    ['heal','action to eat one',{flat:1,nourishDays:1},[0]],
    ['expire','24 hours after casting',{lose:'potency only'},[0]]
  ],
  'healing-word|PHB': [
    ['heal','visible creature',{dice:'1d4',add:'casting modifier',perHigherSlot:'1d4',exclude:['undead','construct']}]
  ],
  'chain-lightning|PHB': [
    ['branch targets','first visible creature or object',{maxExtra:3,perHigherSlot:1,radiusFt:30,distinct:true}],
    ['save','each target',{ability:'DEX',failure:'full',success:'half'},[0]],
    ['damage','save result',{type:'lightning',dice:'10d8'},[1]]
  ],
  'counterspell|PHB': [
    ['compare level','qualifying cast',{automaticThrough:'slot used'}],
    ['check','incoming spell above slot',{ability:'casting',dc:'10 + incoming spell level'},[0]],
    ['interrupt','automatic or check succeeds',{cancelEffect:true},[0,1]]
  ],
  'fireball|PHB': [
    ['area','chosen point',{shape:'sphere',radiusFt:20,aroundCorners:true}],
    ['save','each creature inside',{ability:'DEX',failure:'full',success:'half'},[0]],
    ['damage','save result',{type:'fire',dice:'8d6',perHigherSlot:'1d6'},[1]],
    ['ignite','independent of save',{target:'flammable objects neither worn nor carried'},[0]]
  ],
  'heat-metal|PHB': [
    ['mark','visible manufactured metal object',{}],
    ['damage','initial or later bonus action',{target:'creatures in contact',dice:'2d8',type:'fire',perHigherSlot:'1d8'},[0]],
    ['save','damaged holder or wearer',{ability:'CON',failure:'drop if possible'},[1]],
    ['disadvantage','did not drop',{on:'attacks and checks',until:'next caster turn starts'},[2]]
  ],
  'magic-missile|PHB': [
    ['allocate','visible creatures',{count:3,perHigherSlot:1,allowRepeat:true}],
    ['auto-hit','simultaneous',{scope:'each dart'},[0]],
    ['damage','per dart',{type:'force',dice:'1d4',flat:1,rollSharing:'independent'},[1]]
  ],
  'misty-step|PHB': [
    ['teleport','self',{maxFt:30,visible:true,unoccupied:true}]
  ],
  'shield|PHB': [
    ['modify defense','attack hits or Magic Missile targets self',{ac:5,includeTrigger:true,until:'next own turn starts'}],
    ['prevent damage','while active',{only:'Magic Missile'}]
  ],
  'spirit-guardians|PHB': [
    ['area','follow bearer',{radiusFt:15,exclude:'visible creatures designated at cast'}],
    ['speed','inside',{factor:0.5},[0]],
    ['save','first entry on a turn or start turn inside',{timing:{events:['enter','start'],limit:'first-entry'},ability:'WIS',failure:'full',success:'half'},[0]],
    ['damage','save result',{type:'evil necrotic, otherwise radiant',dice:'3d8',perHigherSlot:'1d8'},[2]]
  ],
  'vampiric-touch|PHB': [
    ['attack','initial or later action on own turn',{mode:'melee spell',target:'creature in reach'}],
    ['damage','hit',{type:'necrotic',dice:'3d6',perHigherSlot:'1d6'},[0]],
    ['heal','damage dealt',{target:'self',basis:'actual necrotic',factor:0.5},[1]]
  ]
};
