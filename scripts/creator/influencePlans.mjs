// Choices and qualified rolls are supplied by the author, never by live actors.
const recover=(test,extra=[],optional=true)=>['recovery','per affected creature',{rules:[
  {event:'Target turn end',test,optional},...extra,{event:'Spell ends',end:true}]},[1]];
export const influencePlans={
  'antagonize|BMT':[
    ['save','one creature',{ability:'WIS',failure:'4d4 psychic',success:'half only',eachSlotAbove3:'1d4'}],
    ['compel','failure',{cost:'immediate target reaction',attack:'melee against another visible creature chosen by caster',
      unavailable:'disadvantage on next attack before next caster turn starts'},[0]]],
  'borrowed-knowledge|SCC':[
    ['proficiency','one untrained skill',{target:'self',endOnRecast:true}]],
  'skill-empowerment|XGE':[
    ['expertise','touch willing creature',{skillCount:1,requiresProficiency:true,excludeAlreadyDoubled:true,checkProficiencyMultiplier:2}]],
  'hunter-sense|GRIMHOLLOWPG24':[
    ['roll floor','willing touch, WIS Perception',{optional:true,minimumD20:10}]],
  'intellect-fortress|TCE':[
    ['protect','self or visible willing creature',{extraPerSlotAbove3:1,maxPairDistanceFt:30,resistance:'psychic',saveAdvantage:['INT','WIS','CHA']}]],
  'catnap|XGE':[
    ['sleep','visible willing creatures',{max:3,extraPerSlotAbove3:1,condition:'unconscious'}],
    ['interrupt','per target',{events:['damage','action shake or slap']},[0]],
    ['rest','full uninterrupted duration',{benefit:'short rest',lockout:'until long rest'},[1]]],
  'consume-mind|GRIMHOLLOWPG24':[
    ['access','consume brain of non-undead corpse',{maxUnpreservedDays:3}],
    ['recall','Magic action',{check:'casting ability',dc:'corpse INT score',attemptsPerFact:1},[0]]],
  'gift-of-gab|AI':[
    ['replace speech','chosen listeners within 5 ft',{casterSpeechSeconds:6,replacement:'verbal component'}]],
  'enemies-abound|XGE':[
    ['save','visible creature',{ability:'INT',autoSuccess:'fear immunity'}],
    ['confuse','failure',{enemies:'all visible',target:'random visible other in ability range',opportunityAttack:'mandatory if able'},[0]],
    ['recovery','per damage event',{rules:[{event:'Damage',test:'INT save',optional:true},{event:'Spell ends',end:true}]},[1]]],
  'fast-friends|AI':[
    ['save','humanoid seeing, hearing and understanding caster',{ability:'WIS',extraPerSlotAbove3:1}],
    ['charm','failure',{service:'friendly request',retask:'previous complete or cancelled',awareOnEnd:true},[0]],
    ['recovery','task review',{rules:[{event:'Risk or conflict',test:'WIS save, advantage if fighting party',optional:true},
      {event:'Certain death',end:true},{event:'Spell ends',end:true}]},[1]]],
  'frightful-start|GRIMHOLLOWPG24':[
    ['save','visible creature',{ability:'WIS',failure:'frightened until next caster turn starts'}]],
  'incite-greed|AI':[
    ['save','present gem to chosen creatures seeing caster',{ability:'WIS'}],
    ['charm','failure',{only:'approach safely',within5Ft:'stop and stare'},[0]],
    recover('WIS save',[{event:'Caster or companions cause harm',end:true}])],
  'incite-riot|GRIMHOLLOWPG24':[
    ['save','wave handkerchief at chosen creatures seeing caster',{ability:'WIS',advantage:'fighting caster or allies'}],
    ['charm','failure',{friendly:'caster and allies',action:'melee nearest other excluding party or approach nearest target'},[0]],
    recover('WIS save',[{event:'Damage from caster or allies',end:true}],false)],
  'nathairs-mischief|FTD':[
    ['cube','visible location',{sideFt:20,moveBeforeRollFt:10}],
    ['surge','cast and each caster turn start',{until:'next caster turn starts',eachCreature:true,
      outcomes:{1:'WIS or charmed',2:'DEX or blinded',3:'WIS or incapacitated with full random movement',4:'difficult terrain'}},[0]]],
  'psychic-scream|XGE':[
    ['save','chosen visible creatures',{max:10,minInt:3,ability:'INT',failure:'14d6 psychic and stunned',success:'half only'}],
    ['aftermath','killed by damage',{headDestroyedIfPresent:true},[0]],
    ['recovery','stunned survivors',{rules:[{event:'Target turn end',test:'INT save',optional:true}]},[0]]],
  'reality-break|EGW':[
    ['save','one creature',{ability:'WIS',failure:'no reactions'}],
    ['roll','affected turn start',{die:'1d10',outcomes:{'1-2':'6d12 psychic, stunned through turn',
      '3-5':'8d12 force, DEX save halves','6-8':'teleport with gear up to 30 ft to visible vacancy, 10d12 force and prone',
      '9-10':'10d12 cold, blinded through turn'}},[0]],recover('WIS save')],
  'serpent-tongue|GRIMHOLLOWPG24':[
    ['attack','bonus action',{attack:'melee spell',reachFt:10,hit:'1d12 piercing and poisoned until spell ends',eachSlotAbove3:'1d12'}]],
  'somnolence|GRIMHOLLOWPG24':[
    ['cost','spend one HP die or fail',{optionalExtraHPDicePerSlotAbove1:2,review:'nonsleepers and exhaustion-immune auto-save but no save specified'}],
    ['compare','sum spent dice and 2d12',{extraD12PerSlotAbove1:1,atLeastMaximumHP:'sleep 24 hours',otherwiseAtLeastCurrentHP:'sleep 1 minute'},[0]],
    ['wake early','damage or action shake within 5 ft',{exhaustionLevels:1},[1]]],
  'tashas-mind-whip|TCE':[
    ['save','visible creature',{ability:'INT',failure:'3d6 psychic',success:'half only',extraTargetsPerSlotAbove2:1,maxPairDistanceFt:30}],
    ['restrict','failure',{noReactionThrough:'next target turn end',nextTurnChooseOne:['movement','action','bonus action']},[0]]],
  'wipe-face|GRIMHOLLOWPG24':[
    ['curse','visible creature',{conditions:['blinded','incapacitated'],suffocating:true}],
    ['airway','at least 15 slashing damage',{breathingOnly:true,reseal:'next caster turn start'},[0]],
    ['recovery','while cursed',{rules:[{event:'Target turn end',test:'CON save',optional:true},{event:'Spell ends',end:true}]},[0]]]
};
