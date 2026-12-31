// Offline authoring only. Fifth tuple field labels an alternative path.
// Each path includes its own cleanup. Unlabelled setup is pulled via dependencies.
export const formPlans = {};
function register(key,...cards) {
  if (Object.hasOwn(formPlans,key)) throw Error('Duplicate form plan '+key);
  formPlans[key]=cards;
}
const mental=['INT','WIS','CHA'];
const vitality=['HP','HP dice'];
const identity=['alignment','personality'];
const physical=['bludgeoning','piercing','slashing'];
const suspendedGear={gear:'meld',use:false,benefits:false};
const swapHP={pool:'form HP',snapshot:'prior HP',onRevert:'restore snapshot',atZero:'carry excess damage to original HP',unconscious:'only if original HP also exhausted'};
const firstPool={pool:'temporary HP',basis:'first form HP',refreshOnSwitch:false,removeOnEnd:'remaining grant'};
const beastPool={pool:'temporary HP',basis:'beast HP',removeOnEnd:'remaining grant'};
const crLimit='target CR, otherwise target level';

register('mass-polymorph|XGE',
  ['select','visible creatures',{maxTargets:10,independentForms:true}],
  ['save','each unwilling target',{ability:'WIS',automaticSuccess:'unwilling shapechanger',success:'unaffected'},[0]],
  ['transform','each affected target',{form:'previously seen beast',maxCR:'target CR, otherwise half level',retain:['HP',...identity],replaceMental:true},[1]],
  ['form vitality','on entry',{...beastPool,replaceable:false},[2]],
  ['restrict','while transformed',{anatomy:true,forbid:['speech','hands','casting'],...suspendedGear},[2]],
  ['revert','temporary HP depleted, death or expiry',{scope:'per target',onEarlySpellEnd:'lose all temporary HP'},[3,4]]);

for (const book of ['PHB','XPHB']) {
  const modern=book==='XPHB';
  const action=modern?'Magic action':'action';
  const add=(slug,...cards)=>register(slug+'|'+book,...cards);
  add('polymorph',
    ['select','one visible creature',{exclude:modern?[]:['shapechanger','zero HP']}],
    ['save',modern?'target':'unwilling target',{ability:'WIS',success:'unaffected'},[0]],
    ['transform','affected creature',{form:'beast',maxCR:crLimit,retain:modern?[...identity,'type',...vitality]:identity,replaceMental:true},[1]],
    ['form vitality','on entry',modern?beastPool:swapHP,[2]],
    ['restrict','while transformed',{anatomy:true,forbid:modern?['speech','casting']:['speech','casting','hands'],...suspendedGear},[2]],
    ['revert',modern?'no temporary HP remains or expiry':'form HP reaches zero, death or expiry',{restoreGear:true},[3,4]]);
  add('animal-shapes',
    ['select','any number of visible willing creatures',{independentForms:true}],
    ['transform','each recipient',{form:'beast',maxSize:'large',maxCR:4,
      retain:modern?['type',...vitality,'alignment','communication',...mental]:['alignment',...mental]},[0]],
    ['form vitality','on entry',modern?firstPool:swapHP,[1]],
    ['restrict','while transformed',{anatomy:true,forbid:modern?['casting']:['speech','casting'],...suspendedGear},[1]],
    ['switch form','later caster turns',{cost:action,sameEligibility:true},[1,2]],
    ['revert',modern?'target bonus action or expiry':'form HP reaches zero, death or expiry',{scope:'per target',restoreGear:true},[2,3]]);
  add('shapechange',
    ['select','self',{form:'previously seen creature',exclude:['construct','undead'],maxCR:modern?'own level or CR':'own level',
      ...(!modern&&{profile:'average without class levels or Spellcasting trait'})}],
    ['transform','on entry',modern?
      {retain:['type',...identity,...mental,...vitality,'proficiencies','communication','existing Spellcasting']}:
      {retain:['alignment',...mental,'physically usable features'],skillsAndSaves:'union, use higher matching bonus',
       speech:'requires capable form',senses:'only shared special senses from original',forbid:['legendary actions','lair actions']},[0]],
    ['form vitality','on entry',modern?firstPool:{...swapHP,hitDice:'new form'},[1]],
    ['equipment','on each change',modern?{options:['drop','resize and reshape to fit until reversion']}:
      {options:['drop','meld inactive','wear if DM permits'],resize:false},[1]],
    ['switch form','while active',{cost:action,sameEligibility:true,hp:modern?'keep original and first pool':'lower of current and new form HP'},[2,3]],
    ['revert',modern?'expiry':'form HP reaches zero or expiry',{restoreGear:'retained gear only'},[2,3]]);

  const creature='Creature to creature',object='Creature to object',animate='Object to creature';
  add('true-polymorph',
    ['select','one visible creature or nonmagical object',{object:'neither worn nor carried',excludeCreatures:modern?[]:['shapechanger','zero HP']}],
    ['save','unwilling creature only',{ability:'WIS',optional:true,success:'unaffected'},[0]],
    ['duration','affected target',{fullConcentration:'until dispelled',earlyEnd:modern?'death or destruction':'zero HP, death or destruction',
      ...(!modern&&{decision:{by:'DM',onDestruction:'revert',survival:'adjudicate after reversion'}})},[0]],
    ['transform','affected creature',{form:'different creature',maxCR:modern?'target CR or level':crLimit,retain:modern?[...identity,...vitality]:identity},[1,2],creature],
    ['form vitality','on entry',modern?{...beastPool,basis:'new form HP'}:swapHP,[3],creature],
    ['restrict','while transformed',{...suspendedGear,anatomy:true,speechAndCasting:modern?'forbidden':'requires capable form'},[3],creature],
    ['revert','effect ends',{restoreGear:true},[4,5],creature],
    ['transform','affected creature',{form:'nonmagical object',maxSize:'original size',include:'worn and carried gear',stats:'object'},[1,2],object],
    ['revert','effect ends',{retainMemoryOfInterval:false},[7],object],
    ['transform','eligible object',{form:'creature',maxCR:9,maxSize:'object size',attitude:'friendly to caster and allies'},[2],animate],
    ['command','while controlled',{turn:modern?'immediately after caster':'on caster turn, DM resolves movement and action'},[9],animate],
    ['release control',modern?'duration exceeds one hour':'transformation becomes permanent',{attitude:'depends on treatment'},[10],animate],
    ['revert','effect ends',{restore:'original object',
      endEvents:modern?['death','destruction']:['zero HP','death','destruction'],
      destroyedForm:'end transformation'},[9],animate]);

  add('alter-self',
    ['choose form','self',{activeModes:1,switchCost:action,replacePrevious:true}],
    ['grant movement','aquatic adaptation',{breathe:'underwater',swim:modern?'speed':'walking speed'},[0],'Aquatic'],
    ['appearance','physical change',{voice:true,unchanged:['stats','size','basic body shape'],editCost:action},[0],'Appearance'],
    ['replace strike','natural weapon',modern?
      {dice:'1d6',unarmed:true,attackAndDamageStat:'casting',types:{claws:'slashing',horns:'piercing',fangs:'piercing',hooves:'bludgeoning'}}:
      {dice:'1d6',unarmed:true,proficient:true,types:physical,magical:true,attackBonus:1,damageBonus:1},[0],'Natural weapons']);
  add('enlarge-reduce',
    ['select','visible creature or loose object',{object:'neither worn nor carried'}],
    ['save','unwilling creature',{ability:'CON',optional:true,success:'unaffected'},[0]],
    ['equipment','affected creature',{resizeCarried:true,restoreDropped:'immediate',...(modern&&{projectile:'restore after hit or miss'})},[1]],
    ...['Enlarge','Reduce'].flatMap((mode,i)=>[
      ['resize','affected target',{categories:i?-1:1,...(!modern&&{dimensionFactor:i?0.5:2,weightFactor:i?0.125:8,limitGrowthToSpace:true})},[1,2],mode],
      ['roll change','STR saves and checks',{result:i?'disadvantage':'advantage'},[3+i*3],mode],
      ['damage','hit with resized weapon'+(modern?' or unarmed strike':''),{delta:i?'-1d4':'+1d4',...(i&&{minimum:1})},[3+i*3],mode]
    ]));
  add('gaseous-form',
    ['transform','willing creature touched',{includeGear:true,form:'mist',...(modern?{extraTargetsPerSlot:1}:{exclude:'incorporeal'})}],
    ['grant movement','mist only',{flyFt:10,hover:true,shareSpace:true,narrowOpenings:true,liquids:'solid',otherMovement:false},[0]],
    ['modify defense','mist only',{advantageSaves:['STR','DEX','CON'],resist:modern?physical:'nonmagical damage',...(modern?{immune:'prone'}:{cannotFall:true})},[0]],
    ['restrict','mist only',{forbid:['speech','object interaction','drop items','attack','casting']},[0]],
    ['revert','zero HP or expiry'+(modern?' or target Magic action':''),{scope:'per target'},[1,2,3]]);
  add('wind-walk',
    ['transform','self and up to ten willing creatures',{form:'cloud',...(modern?{}:{visible:true})}],
    ['grant movement','cloud',{flyFt:300,...(modern&&{hover:true})},[0]],
    ['modify defense','cloud',{resist:modern?physical:'nonmagical weapons',...(modern&&{immune:'prone'})},[0]],
    ['restrict','cloud',{allowed:['Dash',modern?'Magic action to revert':'revert']},[0]],
    ['switch form','revert or resume before expiry',{minutes:1,transition:modern?'stunned':'incapacitated and immobile',...(modern&&{cost:action})},[0]],
    ['descend','expires while flying in cloud form',{ftPerRound:60,maxMinutes:1,landing:'safe then fall remaining distance'},[1]]);

  for (const group of [false,true]) {
    add(group?'seeming':'disguise-self',
      ['select',group?'any visible creatures':'self',group?{unwillingSave:'CHA',success:'unaffected'}:{}],
      ['illusion','per target',{body:true,equipment:true,maxHeightDeltaFt:1,keepLimbLayout:true,physical:false,...(!modern&&{dismiss:'action'})},[0]],
      ['inspect','observer examines appearance',{action:modern?'Study':'action',check:'INT investigation',dc:'spell save DC',touch:'physical mismatch'},[1]]);
  }
  add('greater-invisibility',
    ['condition','touch',{condition:'invisible',until:'expiry',...(!modern&&{include:'gear while carried or worn'})}]);
  add('see-invisibility',
    ['grant sense','self',{seeInvisible:['creatures','objects'],ethereal:'ghostly'}]);
  add('true-seeing',
    ['grant sense','willing creature touched',{mode:'truesight',rangeFt:120,...(!modern&&{also:['magically hidden secret doors','Ethereal Plane']})}]);
  add('levitate',
    ['select','one visible creature or loose object',{maxLb:500,weightAppliesTo:modern?'object':'either',unwillingSave:'CON',success:'unaffected'}],
    ['suspend','initial lift',{maxFt:20,horizontal:'push or pull on fixed surface as climbing'},[0]],
    ['adjust height','caster turn',{maxDeltaFt:20,selfCost:'movement',otherCost:action,otherMustStayInRange:true},[1]],
    ['descend','effect ends aloft',{safe:true},[1]]);
  add('water-walk',
    ['grant movement','willing recipients',{maxTargets:10,surface:'liquid',heatProtection:false,...(!modern&&{visible:true})}],
    modern?['cross surface','enter or leave liquid',{cost:'bonus action',fall:'pass through'},[0]]:
      ['ascend','submerged target',{ftPerRound:60,until:'surface'},[0]]);
  add('etherealness',
    ['shift plane','only from bordering plane',{to:'Border Ethereal',base:'self',willingTargetsPerSlotAbove7:3,includesSelf:true,groupRangeFt:10}],
    ['grant movement','while shifted',{directions:'all',verticalCost:2,originSightFt:60,interaction:'Ethereal only except special features'},[0]],
    ['return','expiry'+(modern?'':' or action dismissal'),{location:'corresponding space on origin plane'},[0]],
    ['shunt','return space occupied',{to:'nearest free space',type:'force',damagePerFt:2},[2]]);
  add('meld-into-stone',
    ['merge','touch stone large enough for self',{includeGear:true,nonmagicalDetection:false,...(!modern&&{useMovement:true})}],
    ['restrict','inside stone',{seeOutside:false,hearing:'disadvantage',awareOfTime:true,castOnSelf:true,move:'exit only'},[0]],
    ['exit','voluntary',{location:'entry',cost:modern?'5 feet':'movement',endEffect:true},[0]],
    ['expel','partial destruction or no longer fits, total destruction or transmutation',{minor:'ignore',partial:'6d6',total:50,type:modern?'force':'bludgeoning',location:'nearest free space to entry',condition:'prone'},[0]]);
  add('passwall',
    ['create passage','visible surface',{materials:['wood','plaster','stone'],maxWidthFt:5,maxHeightFt:8,maxDepthFt:20,stable:true}],
    ['eject','passage closes',{include:['creatures','objects'],destination:'nearest free space to source surface',safe:true},[0]]);
  add('stone-shape',
    ['reshape','touched stone',{objectMaxSize:'medium',sectionMaxFt:5,maxHinges:2,latch:true,fineMechanics:false}]);
  add('tree-stride',
    ['enter','living tree at least own size',{movementFt:5,limit:modern?'once per own turn':'once per round'}],
    ['locate','on entry',{kind:'matching living trees at least own size',radiusFt:500},[0]],
    ['teleport','same move',{optional:true,exitWithinFt:5,exitMovementFt:5,noMovement:'exit near entry',endTurnOutside:true},[1]]);
}

register('freedom-of-movement|PHB',
  ['grant movement','willing creature touched',{ignoreDifficultTerrain:true,underwater:'ignore movement and attack penalties'}],
  ['immunity','magical effects',{prevent:['speed reduction','paralyzed','restrained']}],
  ['escape','nonmagical restraints',{automatic:true,movementFt:5}]);
register('mirror-image|PHB',
  ['create decoys','self',{count:3,ac:'10 + DEX modifier',dismiss:'action'}],
  ['redirect target','before resolving attack against self',{die:'1d20',minimumByCount:{1:11,2:8,3:6},ignore:'no sight, other senses or sees through illusions'},[0]],
  ['destroy decoy','redirected attack hits its AC',{count:1,ignoreOtherEffects:true},[1]],
  ['expire','last decoy destroyed',{},[2]]);

register('guardian-of-nature|XGE',
  ['choose form','self',{activeModes:1}],
  ['speed','walking',{addFt:10},[0],'Primal Beast'],
  ['grant sense','self',{mode:'darkvision',rangeFt:120},[0],'Primal Beast'],
  ['advantage','STR attacks',{},[0],'Primal Beast'],
  ['damage','melee weapon hit',{extra:'1d6',type:'force'},[0],'Primal Beast'],
  ['temporary HP','self',{flat:10},[0],'Great Tree'],
  ['advantage','CON saves and DEX or WIS attacks',{},[0],'Great Tree'],
  ['terrain','bearer on ground',{radiusFt:15,difficultFor:'enemies'},[0],'Great Tree']);
register('tensers-transformation|XGE',
  ['transform','self',{casting:false,proficient:['armor','shields','simple and martial weapons','STR and CON saves']}],
  ['temporary HP','on entry',{flat:50,removeOnEnd:true},[0]],
  ['advantage','simple or martial weapon attack',{},[0]],
  ['damage','weapon attack hits',{extra:'2d12',type:'force'},[0]],
  ['extra attack','own Attack action',{total:2,exclude:'already has extra attacks'},[0]],
  ['save','immediately after expiry',{ability:'CON',dc:15,failure:'one exhaustion level'},[0]]);
register('draconic-transformation|FTD',
  ['grant sense','self',{mode:'blindsight',rangeFt:30,except:['total cover','successfully hidden']}],
  ['grant movement','self',{flyFt:60}],
  ['area','on casting or later bonus action',{shape:'cone',lengthFt:60}],
  ['save','each creature inside',{ability:'DEX',success:'half',failure:'full'},[2]],
  ['damage','save result',{dice:'6d8',type:'force'},[3]]);
register('investiture-of-flame|XGE',
  ['light','self',{brightFt:30,additionalDimFt:30}],
  ['modify defense','self',{immune:'fire',resist:'cold'}],
  ['damage','first move within range on a turn or end turn there',{radiusFt:5,type:'fire',dice:'1d10'}],
  ['area','action from self',{shape:'line',lengthFt:15,widthFt:5}],
  ['save','each creature in line',{ability:'DEX',success:'half',failure:'full'},[3]],
  ['damage','save result',{dice:'4d8',type:'fire'},[4]]);
register('investiture-of-ice|XGE',
  ['modify defense','self',{immune:'cold',resist:'fire'}],
  ['terrain','moving with bearer',{radiusFt:10,difficultFor:'others',ignore:'ice and snow movement penalty'}],
  ['area','action from self',{shape:'cone',lengthFt:15}],
  ['save','each creature inside',{ability:'CON',success:'half',failure:'full'},[2]],
  ['damage','save result',{dice:'4d6',type:'cold'},[3]],
  ['speed','failed save',{factor:0.5,until:'next caster turn starts'},[3]]);
register('investiture-of-stone|XGE',
  ['resist','nonmagical attacks',{types:physical}],
  ['save','action, other grounded creatures near self',{radiusFt:15,ability:'DEX',failure:'prone'}],
  ['grant movement','self',{passThrough:['stone','earth'],ignoreTerrainCost:true,stable:true}],
  ['eject','end movement inside solid',{to:'nearest empty space',endEffect:true,condition:'stunned through next own turn'},[2]]);
register('investiture-of-wind|XGE',
  ['disadvantage','ranged weapon attack against self',{}],
  ['grant movement','self',{flyFt:60}],
  ['fall','expires aloft unless prevented',{},[1]],
  ['area','action, visible point',{shape:'cube',sideFt:15,maxRangeFt:60}],
  ['save','each creature inside',{ability:'CON',success:'half',failure:'full'},[3]],
  ['damage','save result',{dice:'2d10',type:'bludgeoning'},[4]],
  ['push','failed save',{maxSize:'large',maxFt:10,from:'cube center'},[4]]);
register('investiture-of-venom|GRIMHOLLOWPG24',
  ['immunity','self',{type:'poison',condition:'poisoned'}],
  ['detect','visible creature',{maxFt:30,show:'poison resistance or immunity and poisoned immunity'}],
  ['save','bonus action on visible creature',{maxFt:30,ability:'CON',failure:'suppress poison defense until end of next own turn',chooseBy:'caster',count:1,onlyPresent:true,
    defenses:['poison damage resistance','poison damage immunity','poisoned condition immunity']}],
  ['area','Magic action from self',{shape:'line',lengthFt:15,widthFt:5}],
  ['save','each creature inside',{ability:'CON',success:'half',failure:'full'},[3]],
  ['damage','save result',{dice:'4d6',type:'poison'},[4]],
  ['condition','failed line save',{condition:'poisoned',until:'next own turn ends'},[4]]);
const elements=['acid','cold','fire','lightning','thunder'];
register('primordial-ward|XGE',
  ['resist','self',{types:elements}],
  ['replace defense','take covered damage',{cost:'reaction',optional:true,remove:'all granted resistances',immune:'trigger type',includeTrigger:true},[0]],
  ['expire','next own turn ends after reaction',{},[1]]);

for (const book of ['PHB','XPHB']) {
  const modern=book==='XPHB';
  register('magic-weapon|'+book,
    ['enchant','touch nonmagical weapon',{magical:true,attackAndDamageBonusByMinimumSlot:modern?{2:1,3:2,6:3}:{2:1,4:2,6:3},expireOnRecast:modern}]);
  register('elemental-weapon|'+book,
    ['enchant','touch nonmagical weapon',{magical:true,chooseType:elements,attackBonusByMinimumSlot:{3:1,5:2,7:3}}],
    ['damage','enchanted weapon hits',{type:'chosen',extraByMinimumSlot:{3:'1d4',5:'2d4',7:'3d4'}},[0]]);
  register('flame-blade|'+book,
    ['create weapon','free hand',{vanishOnRelease:true,resummon:'bonus action'}],
    ['attack',modern?'Magic action':'action',{mode:'melee spell'},[0]],
    ['damage','hit',{type:'fire',dice:'3d6',add:modern?'casting modifier':0,extra:'1d6',slotInterval:modern?1:2},[1]],
    ['light','blade present',{brightFt:10,additionalDimFt:10},[0]]);
  register('shillelagh|'+book,
    ['enchant','held club or quarterstaff',{optionalMeleeStat:'casting',...(modern?
      {byLevel:{1:'1d8',5:'1d10',11:'1d12',17:'2d6'},typeChoice:['normal','force']}:{magical:true,die:'1d8'})}],
    ['expire','released or recast',{},[0]]);
}
register('shadow-blade|XGE',
  ['create weapon','in hand',{category:'simple melee',proficient:true,magical:true,properties:['finesse','light','thrown'],rangeFt:[20,60]}],
  ['damage','hit',{type:'psychic',byMinimumSlot:{2:'2d8',3:'3d8',5:'4d8',7:'5d8'}},[0]],
  ['advantage','target in dim light or darkness',{},[0]],
  ['dismiss','turn ends after throw or drop',{resummon:'bonus action during duration'},[0]]);
register('holy-weapon|XGE',
  ['enchant','touch weapon',{magical:true}],
  ['light','weapon',{brightFt:30,additionalDimFt:30},[0]],
  ['damage','weapon attack hits',{extra:'2d8',type:'radiant'},[0]],
  ['dismiss','own bonus action',{burstRadiusFt:30,origin:'weapon',target:'chosen visible creatures'},[0]],
  ['save','per burst target',{ability:'CON',success:'half only',failure:'full and blind'},[3]],
  ['damage','burst save result',{dice:'4d8',type:'radiant'},[4]],
  ['condition','failed burst save',{condition:'blinded',minutes:1},[4]],
  ['save','each blinded target turn end',{ability:'CON',optional:true,success:'remove blindness'},[6]]);
register('magic-stone|XGE',
  ['enchant','touch pebbles',{min:1,max:3,expirePriorBatch:true}],
  ['attack','any bearer throws or slings',{mode:'ranged spell',throwFt:60,modifier:'original caster'},[0]],
  ['damage','hit',{type:'bludgeoning',dice:'1d6',add:'original casting modifier'},[1]],
  ['expire','hit or miss',{scope:'used pebble'},[1]]);
register('flame-arrows|XGE',
  ['enchant','touch quiver',{eligible:['arrows','bolts'],drawLimit:12,extraDrawsPerHigherSlot:2}],
  ['consume','ammunition drawn',{quantity:1,endAtLimit:true,limitScope:'new draws',eachDraw:'active until hit or miss'},[0]],
  ['damage','ranged weapon hit using drawn ammunition',{type:'fire',extra:'1d6'},[1]],
  ['expire','hit or miss',{scope:'ammunition'},[1]]);
