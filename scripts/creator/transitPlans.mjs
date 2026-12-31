export const transitPlans={
  'far-step|XGE':[
    ['teleport','cast',{to:'visible vacancy',maxFt:60}],
    ['repeat','on caster turns while active',{cost:'bonus action'},[0]]],
  'scatter|XGE':[
    ['select','visible creatures',{maxTargets:5}],
    ['save','unwilling only',{ability:'WIS',success:'resist'},[0]],
    ['teleport','willing or failed save',{eachTo:'visible vacant ground or floor',withinCasterFt:120},[1]]],
  'vortex-warp|SCC':[
    ['select','another visible creature',{extraRangeFtPerSlotAbove2:30}],
    ['save','target may opt to fail',{ability:'CON'},[0]],
    ['teleport','failure',{withinRange:true,to:'visible vacancy on supporting surface or liquid',squeeze:false},[1]]],
  'temporal-shunt|EGW':[
    ['select','triggering creature',{extraPerSlotAbove5:1,maxPairDistanceFt:30}],
    ['save','per target',{ability:'WIS',failure:'vanish, attack misses or spell wasted'},[0]],
    ['return','start of vanished target next turn',{to:'original or nearest vacancy',forget:['casting','effect']},[1]]],
  'thunder-step|XGE':[
    ['teleport','visible vacancy',{gear:'within carrying capacity'}],
    ['bring','optional willing companion',{maxSize:'caster',gear:'within capacity',withinCasterFt:5,
      vacantWithinArrivalFt:5,otherwise:'left behind'},[0]],
    ['burst','immediately after departure',{center:'origin',radiusFt:10,audibleFt:300,save:'CON',
      failure:'3d10 thunder',success:'half',eachSlotAbove3:'1d10'},[0]]],
  'ride-the-lightning|GRIMHOLLOWPG24':[
    ['line','caster to vacancy',{widthFt:5,maxFt:60,extraFtPerSlotAbove4:10}],
    ['save','all creatures in line',{ability:'DEX',failure:'4d6 lightning',success:'half',eachSlotAbove4:'1d6'},[0]],
    ['reappear','after line resolves',{at:'chosen endpoint'},[1]]],
  'kinetic-jaunt|SCC':[
    ['move','while active',{walkBonusFt:10,noOpportunityAttacks:true,passCreatures:'no terrain penalty'}],
    ['shunt','end turn sharing creature space',{to:'last vacant space occupied',force:'1d8'},[0]]],
  'zephyr-strike|XGE':[
    ['move','while active',{noOpportunityAttacks:true}],
    ['advantage','one weapon attack on own turn',{optional:true,uses:1,hit:'extra 1d8 force'},[0]],
    ['speed','hit or miss after use',{walkBonusFt:30,until:'turn end'},[1]]],
  'wardaway|FRHOF':[
    ['save','one creature',{ability:'CON',autoSuccess:['construct','undead'],failure:'2d4 force',success:'half only',eachSlotAbove1:'2d4'}],
    ['slow','failure',{speedMultiplier:0.5,until:'next caster turn starts',targetNextTurn:'action or bonus action only'},[0]]],
  'elminsters-elusion|FRHOF':[
    ['advantage','saves against magic',{includes:['spells','magical effects']}],
    ['negate','such a save succeeds and would halve damage',{damage:0},[0]]]
};
