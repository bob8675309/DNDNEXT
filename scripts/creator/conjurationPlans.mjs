// Distinguish combatants from spell areas even when the names coincide.
export const conjurationPlans={};
const vacant='visible vacant space';
for(const [slug,kind,scale] of [
  ['animals','beast also fey',{5:2,7:3,9:4}],
  ['minor-elementals','elemental',{6:2,8:3}],
  ['woodland-beings','fey',{6:2,8:3}],
  ['celestial','celestial'],['elemental','matching element'],['fey','fey or fey in beast form']
]){
  const unstable=['elemental','fey'].includes(slug);
  const rule=slug==='celestial'?{maxCR:4,slot9MaxCR:5}:slug==='elemental'?
    {maxCR:5,eachSlotAbove5:1,sourceCubeFt:10,elements:['air','earth','fire','water']}:{maxCR:6,eachSlotAbove6:1};
  conjurationPlans['conjure-'+slug+'|PHB']=[
    ['summon',slug==='elemental'?'vacant within 10 ft of source':vacant,{kind,stats:'DM',friendly:true,initiative:scale?'group':'own',
      ...(scale?{countByMaxCR:{2:1,1:2,0.5:4,0.25:8},slotMultipliers:scale}:rule)}],
    ['command','verbal',{cost:'none',idle:'defend only',respectAlignment:['celestial','fey'].includes(slug)},[0]],
    ['vanish','zero HP or spell ends',{exceptBrokenConcentration:unstable},[0]],
    ...(unstable?[['lose control','concentration breaks while alive',{hostileTo:'caster and companions',dismissible:false,
      expiresMinutesFromSummon:60},[1,2],'Break control']]:[])];
}
conjurationPlans['conjure-elemental|XPHB']=[
  ['spirit','vacant space',{size:'Large',intangible:true,types:{air:'lightning',earth:'thunder',fire:'fire',water:'cold'}}],
  ['capture','visible creature enters space or starts within 5 ft',{optional:true,requiresEmpty:true,capacity:1,
    save:'DEX',failure:'restrained until released or spell ends',damageOnFailure:'8d8',eachSlotAbove5:'1d8'},[0]],
  ['repeat save','restrained target turn start',{save:'DEX',success:'release',damageOnFailure:'4d8',eachSlotAbove5:'1d8'},[1]]];
conjurationPlans['conjure-fey|XPHB']=[
  ['spirit',vacant,{size:'Medium',appearance:'chosen fey'}],
  ['teleport','later caster turns',{cost:'bonus action',maxFt:30,to:vacant},[0]],
  ['attack','on appearance or teleport',{attack:'melee spell',reachFt:5,hit:'3d12 psychic + casting modifier',eachSlotAbove6:'1d12'},[0]],
  ['frighten','hit',{sources:['caster','spirit'],until:'next caster turn starts'},[2]]];
conjurationPlans['conjure-minor-elementals|XPHB']=[
  ['emanation','self',{radiusFt:15,ground:'difficult for enemies'}],
  ['bonus damage','each caster hit against creature inside',{dice:'2d8',eachSlotAbove4:'1d8',
    choosePerAttack:['acid','cold','fire','lightning']},[0]]];
const move=['move','with caster movement on own turn',{maxFt:30,to:vacant},[0]];
conjurationPlans['conjure-plants|GRIMHOLLOWPG24']=[
  ['plants',vacant,{size:'Large',blockEntryExcept:'caster',casterLightlyObscuredWithinFt:5}],
  move,
  ['save','visible creature within 5 ft on approach, entry or turn end',{optional:true,save:'DEX',
    failure:'3d6 slashing',eachSlotAbove3:'1d6',timing:{events:['overtaken','enter','end'],limit:'once'}},[0,1]]];
conjurationPlans['conjure-constructs|FRHOF']=[
  ['spirits',vacant,{size:'Medium',intangible:true}],move,
  ['command','cast or later Magic action',{target:'one visible creature or object',withinFt:5},[0,1]],
  ['damage','command',{save:'DEX',failure:'3d6 force',success:'half',eachSlotAbove3:'1d6'},[2],'Force'],
  ['temporary HP','command',{amount:'1d6 + casting modifier',eachSlotAbove3:'1d6'},[2],'Ward']];
conjurationPlans['conjure-celestial|XPHB']=[
  ['cylinder','point in range',{radiusFt:10,heightFt:40,light:'bright',moveWithCasterOnOwnTurnFt:30}],
  ['select light','per visible creature inside',{optionalAfterCast:true,timing:{events:['appear','overtaken','enter','end'],limit:'once'}},[0]],
  ['heal','chosen light',{amount:'4d12 + casting modifier',eachSlotAbove7:'1d12'},[1],'Healing'],
  ['damage','chosen light',{save:'DEX',failure:'6d12 radiant',success:'half',eachSlotAbove7:'1d12'},[1],'Searing']];
