import { boonPlans } from './boonPlans.mjs';
import { reservePlans } from './reservePlans.mjs';
import { vitalPlans } from './vitalPlans.mjs';
import { mindPlans } from './mindPlans.mjs';
import { illusionPlans } from './illusionPlans.mjs';
import { influencePlans } from './influencePlans.mjs';
import { portalPlans } from './portalPlans.mjs';
import { transitPlans } from './transitPlans.mjs';
import { sanctuaryPlans } from './sanctuaryPlans.mjs';
import { shelterPlans } from './shelterPlans.mjs';
import { manipulationPlans } from './manipulationPlans.mjs';
import { spectralPlans } from './spectralPlans.mjs';
import { objectPlans } from './objectPlans.mjs';
import { controlPlans } from './controlPlans.mjs';
import { companionPlans } from './companionPlans.mjs';
import { conjurationPlans } from './conjurationPlans.mjs';
import { weatherPlans } from './weatherPlans.mjs';
import { minorElementPlans } from './minorElementPlans.mjs';
import { hazardPlans } from './hazardPlans.mjs';
import { barrierPlans } from './barrierPlans.mjs';
import { elementPlans } from './elementPlans.mjs';
import { terrainPlans } from './terrainPlans.mjs';
import { sensePlans } from './sensePlans.mjs';
import { oraclePlans } from './oraclePlans.mjs';
import { strikePlans } from './strikePlans.mjs';
import { travelPlans } from './travelPlans.mjs';
import { cursePlans } from './cursePlans.mjs';
import { eventPlans } from './eventPlans.mjs';
import { lifePlans } from './lifePlans.mjs';
import { progressionPlans } from './progressionPlans.mjs';
import { conditionPlans } from './conditionPlans.mjs';
import { zonePlans } from './zonePlans.mjs';
import { earlierPlans } from './earlierPlans.mjs';
import { formPlans } from './formPlans.mjs';
import { linkedPlans } from './linkedPlans.mjs';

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
    ['expire','immediately after target attack roll, damage dealt or cast',{},[0]]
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
    ['heal','eat one as bonus action',{flat:1,nourishDays:1},[0]],
    ['expire','duration ends',{remove:'unused berries'},[0]]
  ],
  'freedom-of-movement|XPHB': [
    ['grant movement','willing touched creature',{ignoreDifficultTerrain:true,swim:'own speed'}],
    ['immunity','magical sources only',{effects:'speed reduction, paralyzed, restrained'}],
    ['escape','nonmagical restraint',{spendMovementFt:5,automatic:true}]
  ],
  'fly|XPHB': [
    ['grant movement','willing touched creature',{mode:'fly',speedFt:60,hover:true}],
    ['fall','expires aloft unless fall can be stopped',{},[0]]
  ],
  'feather-fall|XPHB': [
    ['limit descent','falling creatures',{maxTargets:5,ftPerRound:60}],
    ['prevent damage','lands during duration',{only:'this fall',expire:'individually on landing'},[0]]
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
    ['save','per creature',{ability:'DEX',failure:'full',success:'half'},[0]],
    ['damage','save result',{dice:'8d6',type:'fire',perHigherSlot:'1d6'},[1]],
    ['ignite','independent of save',{target:'flammable object neither worn nor carried'},[0]]
  ],
  'healing-word|XPHB': [
    ['heal','on activation',{target:'one visible creature',dice:'2d4',add:'casting modifier',perHigherSlot:'2d4'}]
  ],
  'magic-missile|XPHB': [
    ['allocate','before impact',{count:3,perHigherSlot:1,target:'visible creature',allowRepeat:true}],
    ['auto-hit','simultaneous',{scope:'each dart'},[0]],
    ['damage','per dart',{dice:'1d4',flat:1,type:'force',rollSharing:'independent'},[1]]
  ],
  'chain-lightning|XPHB': [
    ['branch targets','from first visible creature or object',{maxExtra:3,perHigherSlot:1,radiusFt:30,distinct:true}],
    ['save','per target',{ability:'DEX',failure:'full',success:'half'},[0]],
    ['damage','save result',{dice:'10d8',type:'lightning'},[1]]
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
    ['replace HP','would fall to zero',{hp:1,consume:'shared ward'},[0]],
    ['prevent death','instant kill without damage',{consume:'shared ward'},[0]]
  ],
  'mirror-image|XPHB': [
    ['create decoys','on activation',{count:3,target:'self'}],
    ['redirect hit','attack roll hits bearer',{diePerDecoy:'1d6',anyAtLeast:3,ignore:'blinded attacker or blindsight or truesight',destroy:1},[0]],
    ['expire','no decoys remain',{},[0]]
  ],
  'warding-bond|XPHB': [
    ['link','touch willing other',{maxFt:60}],
    ['modify defense','while linked',{ac:1,saves:1,resistance:'all damage'},[0]],
    ['copy damage','linked target damaged',{to:'originator',factor:1,copy:{route:'target to originator',basis:'damage taken',guard:'once per link per event chain'}},[0]],
    ['expire','originator zero HP or out of range or either relinked',{},[0]]
  ],
  'counterspell|XPHB': [
    ['save','eligible cast in progress',{ability:'CON',target:'other caster'}],
    ['interrupt','failed save',{cancelEffect:true,spendAction:true,spendSlot:false},[0]]
  ],
  'arcane-vigor|XPHB': [
    ['reserve dice','on activation',{pool:'unused HP dice',min:1,max:2,perHigherSlot:1}],
    ['heal','roll reserved dice',{target:'self',add:'casting modifier',consumeReserved:true},[0]]
  ],
  'heat-metal|XPHB': [
    ['mark','on activation',{target:'visible manufactured metal object'}],
    ['damage','initial or later bonus action in range',{target:'contacting creatures',dice:'2d8',type:'fire',perHigherSlot:'1d8'},[0]],
    ['save','damaged holder or wearer',{ability:'CON',failure:'drop if possible'},[1]],
    ['disadvantage','did not drop regardless of save',{on:'attacks and checks',until:'next own turn starts'},[2]]
  ],
  'spirit-guardians|XPHB': [
    ['area','follow bearer',{radiusFt:15,shape:'emanation',exclude:'designated at creation'}],
    ['speed','inside',{factor:0.5},[0]],
    ['save','area enters creature or creature enters or ends turn inside',{ability:'WIS',timing:{events:['overtaken','enter','end'],limit:'once'},success:'half',failure:'full'},[0]],
    ['damage','save result',{dice:'3d8',type:'evil necrotic, otherwise radiant',perHigherSlot:'1d8'},[2]]
  ],
  'vampiric-touch|XPHB': [
    ['attack','initial or later Magic action',{target:'one in reach, reselectable',mode:'melee spell'}],
    ['damage','hit',{dice:'3d6',type:'necrotic',perHigherSlot:'1d6'},[0]],
    ['heal','damage dealt',{target:'self',basis:'actual necrotic',factor:0.5},[1]]
  ],
  'contingency|XPHB': [
    ['store spell','cast both now',{maxLevel:5,action:true,selfEligible:true,payBoth:true,replacePrevious:true}],
    ['release','first configured event',{target:'self',mandatory:true,uses:1},[0]],
    ['expire','component leaves bearer',{},[0]]
  ],
  'glyph-of-warding|XPHB': [
    ['anchor','inscribe surface or closable object',{maxDiameterFt:10,breakBeyondFt:10,notice:'perception vs DC'}],
    ['arm','custom trigger with exceptions',{uses:1,choice:'rune or stored spell'},[0]],
    ['save','rune only',{radiusFt:20,shape:'sphere',ability:'DEX',success:'half',failure:'full'},[1],'Explosive rune'],
    ['damage','rune save result',{dice:'5d8',perHigherSlot:'1d8',chooseAtCreation:'acid cold fire lightning thunder'},[2],'Explosive rune'],
    ['release','stored spell only',{baseMaxLevel:3,maxLevel:'glyph slot',prepared:true,paidUpFront:true,target:'triggering creature or centered there',concentration:'full duration',hostilePlacement:'nearest intruder'},[1],'Stored spell']
  ],
  'tashas-bubbling-cauldron|XPHB': [
    ['create dispenser','ground, free space within 5 ft',{movable:false,stock:'max(1,casting modifier)',choice:'one common or uncommon potion'}],
    ['withdraw','ally or creator bonus action in reach',{quantity:1,expireWhenEmpty:true},[0]],
    ['expire','consumption removes vial, recast removes unused potions',{trackBy:'creator and batch'},[1]]
  ],
  'spare-the-dying|XPHB': [
    ['stabilize','on activation',{target:'living creature at zero HP'}]
  ],
  'absorb-elements|XGE': [
    ['resist','qualifying incoming energy',{type:'triggering type',until:'next own turn starts'}],
    ['damage','first melee hit on next own turn',{type:'stored type',dice:'1d6',uses:1},[0]]
  ],
  'booming-blade|TCE': [
    ['attack','weapon strike',{mode:'melee',maxFt:5}],
    ['mark','hit',{until:'next own turn starts'},[0]],
    ['damage','marked target moves voluntarily',{minFt:5,type:'thunder',dice:'1d8',uses:1},[1]]
  ],
  'chaos-bolt|XGE': [
    ['attack','initial or rebound',{mode:'ranged spell',distinct:true}],
    ['damage','hit',{dice:'2d8 + 1d6',choose:'one of the two d8s',extraD6PerSlotAbove1:1,
      typeByD8:['acid','cold','fire','force','lightning','poison','psychic','thunder']},[0]],
    ['rebound','matching d8s',{maxFt:30,origin:'last target',reroll:true,exclude:'all prior targets'},[1]]
  ],
  'life-transference|XGE': [
    ['damage','on activation',{target:'self',dice:'4d8',type:'necrotic',reducible:false}],
    ['heal','self damage taken',{target:'visible other',factor:2},[0]]
  ],
  'silvery-barbs|SCC': [
    ['reroll','triggering success',{die:'d20',keep:'lower'}],
    ['advantage','optional different visible creature',{uses:1,maxMinutes:1,on:'next attack, check or save',stack:false}]
  ],
  'healing-spirit|XGE': [
    ['area','visible location',{shape:'cube',sideFt:5,uses:'max(2,1+casting modifier)'}],
    ['heal','first entry per turn or turn starts inside',{optional:true,target:'self or visible creature except constructs and undead',dice:'1d6'},[0]],
    ['move area','bonus action',{maxFt:30,visible:true},[0]]
  ],
  'blood-bond|GRIMHOLLOWPG24': [
    ['reserve dice','fail if insufficient',{pool:'HP dice',spend:3}],
    ['temporary HP','on payment',{amount:'sum spent dice'},[0]],
    ['link','same plane only',{grants:'tracking, telepathy, remote self/touch targeting'},[0]],
    ['damage','target ends early',{type:'necrotic',removeAndMatch:'remaining temporary HP from this source'},[1,2]]
  ],
  'life-tether|GRIMHOLLOWPG24': [
    ['save','choose visible target or retarget',{ability:'WIS',failure:'link'}],
    ['copy damage','originator damaged while linked',{to:'target',factor:0.5,round:'down',type:'necrotic'},[0]],
    ['retarget','linked creature at zero HP',{cost:'bonus action',repeatSave:true},[0]]
  ],
  'sanguine-shield|GRIMHOLLOWPG24': [
    ['reserve dice','fail if insufficient',{pool:'HP dice',spend:2}],
    ['temporary HP','count injured including self',{radiusFt:30,each:5,cap:15},[0]],
    ['cover','while source temporary HP remains',{removePoolOnEnd:true},[1]]
  ],
  'mirror-spell|GRIMHOLLOWPG24': [
    ['copy spell','visible other creature casting',{baseMaxLevel:3,automaticThrough:2,otherwise:'casting check DC 10 + level'}],
    ['release','successful copy',{slot:false,components:false,level:'minimum',stats:'copier'},[0]]
  ]
};

for (const group of [linkedPlans,formPlans,earlierPlans,zonePlans,conditionPlans,progressionPlans,lifePlans,cursePlans,eventPlans,strikePlans,travelPlans,sensePlans,oraclePlans,barrierPlans,elementPlans,terrainPlans,weatherPlans,minorElementPlans,hazardPlans,controlPlans,companionPlans,conjurationPlans,manipulationPlans,spectralPlans,objectPlans,portalPlans,transitPlans,sanctuaryPlans,shelterPlans,mindPlans,illusionPlans,influencePlans,boonPlans,reservePlans,vitalPlans]) for (const [key,cards] of Object.entries(group)) {
  if (Object.hasOwn(plans,key)) throw Error('Overlapping plan '+key);
  plans[key]=cards;
}
