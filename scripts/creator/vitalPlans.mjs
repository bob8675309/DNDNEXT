export const vitalPlans={};
const add=(slug,...cards)=>{vitalPlans[slug+'|GRIMHOLLOWPG24']=cards};
const levels=[5,11,17];
const cost=['spend','cast or fail',{requiredHPDice:7,optionalExtraPerSlotAbove7:1}];
add('bloat',
  ['save','visible creature',{ability:'CON',failure:'3d10 necrotic',success:'half'}],
  ['float','actual damage at least CON score',{upFt:5,move:'climb against fixed surfaces only',until:'next caster turn starts',land:'gently'},[0]]);
add('burst-forth',cost,
  ['teleport','through visible creature',{exit:'nearest vacant space'},[0]],
  ['save','target',{ability:'CON',necrotic:'spent dice + casting modifier',success:'half'},[0,1]]);
add('chains-of-beleth',
  ['sphere','visible ground point',{radiusFt:20}],
  ['save','initial occupants',{ability:'DEX',failure:'8d6 piercing and restrained until end',eachSlotAbove6:'1d6'},[0]],
  ['save','later exposure',{ability:'DEX',failure:'restrained while inside until freed',timing:{events:['enter','start'],limit:'first-entry'}},[0]],
  ['damage','restrained target turn end',{bludgeoning:'3d6',eachSlotAbove6:'1d6'},[1,2]],
  ['recovery','while restrained',{rules:[{event:'Escape action',test:'STR Athletics vs spell DC'},{event:'Spell ends',end:true}]},[1,2]]);
add('crown-of-radiance',
  ['light','self',{brightFt:30,additionalDimFt:30}],
  ['damage','fiend, fey or undead moves within 30 ft or starts turn there',{radiant:'2d8'},[0]]);
add('dazing-blast',
  ['save','one creature',{extraTargetsPerSlotAbove2:1,ability:'CON',forceEitherWay:'2d6',failure:'stunned until next target turn ends'}]);
add('earth-worm',
  ['maw','vacant ground',{bonusActionMoveFt:30}],
  ['bite','bonus action',{meleeSpellReachFt:5,hit:'3d8 piercing + casting modifier'},[0]],
  ['swallow','hit Large or smaller',{save:'DEX',failure:['blinded','restrained','total cover from outside'],cover:{degree:'total',against:'outside attacks and effects'}},[1]],
  ['damage','swallowed at caster turn start',{bludgeoning:'6d6'},[2]],
  ['escape','action',{check:'STR Athletics vs spell DC',success:'prone in vacancy within 10 ft'},[2]]);
add('elemental-exhalation',
  ['save','30 ft cone',{ability:'DEX',failure:'5d6 chosen type',success:'half only',eachSlotAbove3:'1d6'}],
  ...Object.entries({Air:{type:'thunder',pushFt:10},Coldfire:{type:'cold',fearUntil:'next caster turn starts'},
    Earth:{type:'bludgeoning',speedZeroUntil:'next target turn ends'},
    Fire:{type:'fire',nextTargetTurnEnd:'2d6 fire',extinguish:['action drop prone and roll','douse','submerge','smother']},
    Water:{type:'acid',prone:true}}).map(([label,params])=>['element','damage type on either result, rider only on failure',params,[0],label]));
add('flense',
  ['attack','visible creature',{attack:'ranged spell',onHit:'8d6 necrotic, save halves',initialSave:'CON',basis:'inferred from repeat save and catalogue save tag'}],
  ['expire','target out of range, at zero HP or no longer visible',{immediate:true},[0]],
  ['repeat','Magic action each own turn on same target',{save:'CON',failure:'8d6 necrotic',success:'half'},[0,1]]);
add('holy-word',
  ['attack','ranged spell',{hit:'1d8 radiant',extraD8AtLevels:levels}],
  ['restrict','hit fey, fiend or undead',{subtractSpeedFt:10,reactions:false,until:'next target turn ends'},[0]]);
add('lifesink',
  ['aura','self',{radiusFt:15}],
  ['damage','other creature',{necrotic:'4d6',timing:{events:['enter','start'],limit:'each'}},[0]],
  ['heal','caster turn start',{target:'caster',amount:'4d6 + creature count inside'},[0]]);
add('phoenix-flames',
  ['sacrifice','caster',{hp:0,death:true,consumeBody:true}],
  ['save','30 ft emanation',{ability:'CON',failure:'30d6 radiant and one exhaustion',success:'half damage only'},[0]],
  ['incinerate','this damage reduces creature to zero HP',{include:'nonmagical worn and carried gear',reviveOnly:['True Resurrection','Wish']},[1]],
  ['return','caster only',{minutes:10,at:'original cast site',as:'True Resurrection'},[0]]);
add('sanguine-fusillade',cost,
  ['damage','visible target',{piercing:'spent dice total'},[0]],
  ['darts','primary takes damage',{count:7,extraPerAdditionalDie:1,rangeFromPrimaryFt:60,allowPrimaryAndRepeats:true,
    simultaneous:true,attack:'ranged spell per dart',hit:'roll one spent HP die for piercing'},[0,1]]);
add('seal-spellcasting',
  ['mark','visible creature',{trigger:'target casts'}],
  ['save','first trigger',{ability:'CHA',failure:'normal slot spent, no effect',success:'cast and take 3d8 force',
    eachSlotAbove2:'1d8',endAfterSave:true},[0]]);
add('spirit-swarm',['save','visible creature with CHA at least 3',{ability:'CHA',failure:'8d8 psychic and frightened until end',success:'half only'}]);
add('suffocate',
  ['attack','visible creature',{attack:'ranged spell',hit:'restrained and cannot breathe'}],
  ['breath','while restrained',{rounds:'1 + CON modifier',minimumSeconds:30,secondsPerRound:6,minimumRounding:'up'},[0]],
  ['exhaust','out of breath at target turn end',{levels:1,onBreathing:'remove only suffocation levels'},[1]],
  ['recovery','while restrained',{rules:[{event:'Escape action',test:'STR Athletics vs spell DC'},{event:'Spell ends',end:true}]},[0]]);
add('theft-of-vitae',
  ['damage','reaction to visible creature damaged within 30 ft',{necrotic:'roll spent HP die',spendHitDice:1,extraHitDicePerSlot:0,insufficient:'fail'}],
  ['temporary HP','caster',{amount:'same roll + triggering damage',cap:15,extraCapPerSlotAbove2:10},[0]]);
add('wrack',
  ['save','visible creature',{ability:'CON',failure:'half speed and attack disadvantage'}],
  ['recovery','while affected',{rules:[{event:'Target turn end',test:'CON save'},{event:'Spell ends',end:true}]},[0]]);
vitalPlans['enervation|XGE']=[
  ['save','visible creature',{ability:'DEX',success:'2d8 necrotic then end',failure:'4d8 necrotic',eachSlotAbove5:'1d8'}],
  ['drain','after failed save on own turns',{cost:'action',automaticNecrotic:'4d8',eachSlotAbove5:'1d8',
    endIf:['other action','out of range','total cover']},[0]],
  ['heal','each damage event including successful save',{to:'caster',fractionOfNecroticTaken:0.5},[0,1]]];
vitalPlans['infestation|XGE']=[
  ['save','visible creature',{ability:'CON',failure:'1d6 poison',extraD6AtLevels:levels}],
  ['move','failure, mobile and speed at least 5 ft',{ft:5,d4:['north','south','east','west'],provoke:false,blocked:'stay'},[0]]];
vitalPlans['primal-savagery|XGE']=[['attack','one creature within 5 ft',{attack:'melee spell',hit:'1d10 acid',extraD10AtLevels:levels,revertAfterAttack:true}]];
vitalPlans['sapping-sting|EGW']=[['save','visible creature',{ability:'CON',failure:'1d4 necrotic and prone',extraD4AtLevels:levels}]];
vitalPlans['time-ravage|EGW']=[
  ['save','visible creature',{ability:'CON',failure:'10d12 necrotic',success:'half only'}],
  ['age','failed save',{daysToDeath:30,walkMultiplier:0.5,disadvantage:['attacks','checks','saves'],
    restoreOnly:['Wish','Greater Restoration at slot 9']},[0]]];
