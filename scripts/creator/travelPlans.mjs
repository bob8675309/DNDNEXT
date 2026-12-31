// Draft descriptions only. No map reads, collision resolution or position updates.
export const travelPlans={};
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{travelPlans[slug+'|'+source]=cards};
  add('dimension-door',
    ['destination','in range',{specify:['sight','visualize','distance and direction']}],
    ['passenger','optional',{willing:true,withinFt:5,...(modern?{arrivalWithinFt:5}:{maxSize:'caster',enforceCarryLimits:true})},[0]],
    ['teleport','arrival check',{blocked:modern?'either space occupied by creature or filled by objects':'caster space occupied by object or creature',
      onBlock:'fail and deal 4d6 force to each traveler'},[0,1]]);
  add('expeditious-retreat',
    ['dash','on cast',{optional:!modern}],
    ['dash','while active',{cost:'bonus action',optional:true},[0]]);
  add('arcane-gate',
    ['link','two visible ground spaces',{nearFt:10,far:'within range',opaque:true,vertical:true,
      ...(modern?{size:'Large',unoccupied:true}:{diameterFt:10,failOnCreature:true,visibleFromActiveSideOnly:true})}],
    ['transport','enter open side',{exit:'other open side',distance:'adjacent'},[0]],
    ['rotate','caster turn',{cost:'bonus action',change:'active faces'},[0]]);
  add('word-of-recall',
    ['designate','prior casting at sanctuary',{deityLinkRequired:!modern}],
    ['teleport','no effect without sanctuary',{caster:true,maxWillingOthers:5,withinFt:5,
      arrival:'nearest unoccupied to designated point'},[0]]);
  add('transport-via-plants',
    ['link','Large or larger inanimate plant',{destination:'plant previously seen or touched',samePlane:true}],
    ['transport','any creature enters origin',{movementCostFt:5,oneWay:true},[0]]);
  add('plane-shift',
    ['group','linked hands',{caster:true,maxWillingOthers:8},[],'Destination'],
    ['travel','another plane',{arrival:'DM chooses in or near requested destination'},[0],'Destination'],
    ['group','linked hands',{caster:true,maxWillingOthers:8},[],'Circle'],
    ['travel','known sigils on another plane',{overflow:'nearest unoccupied adjacent spaces'},[2],'Circle'],
    ...(!modern?[
      ['attack','unwilling creature in reach',{kind:'melee spell'},[],'Banish'],
      ['save','hit',{ability:'CHA',failure:'random place on chosen plane',automaticReturn:false},[4],'Banish']
    ]:[]));
  add('maze',
    ['banish','visible creature',{destination:'maze demiplane'}],
    ['escape','target attempt',{cost:modern?'Study':'action',dc:20,check:modern?'INT Investigation':'INT',
      ...(!modern&&{automatic:['minotaur','goristro']}),success:'end spell'},[0]],
    ['return','end',{destination:'origin',occupied:'nearest free'},[0]]);
  add('grasping-vine',
    ['summon','visible free space',{placement:modern?'surface':'ground'}],
    ['target','cast or repeat on later turn',{origin:'vine',withinFt:30,repeatCost:'bonus action',visibleRequired:!modern},[0]],
    ...(modern?[
      ['attack','melee spell',{onHit:'4d8 bludgeoning'},[1]],
      ['pull','hit',{toward:'vine',maxFt:30},[2]],
      ['grapple','hit',{maxSize:'Huge',escape:'spell save DC',capacity:1,perSlotAboveFour:1,release:'no action'},[2,3]]
    ]:[
      ['save','vine lashes',{ability:'DEX'},[1]],
      ['pull','failed save',{toward:'vine',feet:20},[2]]
    ]));
  add('spiritual-weapon',
    ['summon','in range',{...(!modern&&{endOnRecast:true})}],
    ['attack','on cast or subsequent bonus action',{optional:true,kind:'melee spell',reachFt:5,moveBeforeRepeatFt:20},[0]],
    ['damage','hit',{dice:'1d8',type:'force',add:'casting modifier',extraDie:'1d8',baseSlot:2,slotInterval:modern?1:2},[1]]);
  add('call-lightning',
    ['cloud','visible overhead point',{radiusFt:60,heightFt:10,existingStorm:'control outdoors',...(!modern&&{failIfNoRoom:true})}],
    ['strike','cast or repeat',{target:'visible point below cloud',repeatCost:modern?'Magic action':'action',retarget:true},[0]],
    ['save','within 5 ft of strike',{ability:'DEX'},[1]],
    ['damage','resolve save',{dice:'3d10',type:'lightning',success:'half',existingStormBonus:'1d10',perSlotAboveThree:'1d10'},[2]]);
  add('swift-quiver',
    ['supply','magical ammunition',{requires:modern?'arrow or bolt weapon':'quiver in possession',
      behavesAs:'nonmagical',disintegrate:modern?'hit or miss':'spell ends',...(!modern&&{endOnQuiverLoss:true})}],
    ['attack','bonus action',{attacks:2,alsoOnCast:modern,optional:true},[0]]);
}
for(const source of ['XGE','XPHB'])travelPlans['steel-wind-strike|'+source]=[
  ['attack','visible creatures',{kind:'melee spell',maxTargets:5,separateRolls:true}],
  ['damage','each hit',{dice:'6d10',type:'force'},[0]],
  ['teleport','after attacks regardless of hits',{optional:source==='XGE',visibleFree:true,withinFtOfOneTarget:5},[0]]
];
