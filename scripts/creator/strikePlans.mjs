// Reference plans only. Keep attack counts separate from damage dice and save outcomes.
export const strikePlans={};
const tiers=[5,11,17];
const types=['acid','cold','fire','lightning','poison','thunder'];
const attack=(target='creature',extra={})=>['attack',target,{kind:'ranged spell',...extra}];
const hit=(dice,type,extra={})=>['damage','hit',{dice,type,...extra},[0]];
const save=(when,extra={})=>['save',when,{ability:'DEX',...extra}];
const half=(dice,type,extra={})=>['damage','resolve save',{dice,type,success:'half',...extra},[0]];
const scale={addDieAtLevels:tiers};
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{strikePlans[slug+'|'+source]=cards};
  add('arms-of-hadar',
    save('each creature within 10 ft of caster',{ability:'STR'}),
    half('2d6','necrotic',{perSlotAboveOne:'1d6'}),
    ['prevent','failed save',{block:'reactions',until:'target next turn starts'},[0]]);
  add('chromatic-orb',
    attack(modern?'target':'visible creature',{chooseType:types}),
    hit('3d8','chosen',{perSlotAboveOne:'1d8'}),
    ...(modern?[['leap','matching values on at least two damage d8s',{
      withinFtOfPrevious:30,distinctCreatures:true,maxLeaps:'slot level',newAttack:true,newDamageRoll:true},[0,1]]]:[]));
  add('eldritch-blast',
    attack(modern?'creature or object':'creature',{beams:1,addBeamAtLevels:tiers,splitAllowed:true,rollPerBeam:true}),
    hit('1d10','force',{per:'beam'}));
  add('fire-bolt',
    attack('creature or object'),hit('1d10','fire',scale),
    ['ignite','object hit',{flammable:true,excludeWornOrCarried:true},[0]]);
  add('guiding-bolt',
    attack(),hit('4d6','radiant',{perSlotAboveOne:'1d6'}),
    ['advantage','hit',{roll:'next attack against target',expires:'end of caster next turn'},[0]]);
  add('hellish-rebuke',
    save('reaction to damage from visible creature',{target:'damage source',withinFt:60}),
    half('2d10','fire',{perSlotAboveOne:'1d10'}));
  add('ray-of-frost',
    attack(),hit('1d8','cold',scale),
    ['speed','hit',{deltaFt:-10,until:'caster next turn starts'},[0]]);
  add('sacred-flame',
    save('visible creature',{ignoreSaveBonusFrom:modern?'half and three quarters cover':'cover'}),
    ['damage','failed save',{dice:'1d8',type:'radiant',...scale},[0]]);
  add('scorching-ray',
    attack('one or more targets',{rays:3,perSlotAboveTwo:1,rollPerRay:true}),hit('2d6','fire',{per:'ray'}));
  add('shocking-grasp',
    attack('creature',{kind:'melee spell',...(!modern&&{advantage:'metal armor'})}),
    hit('1d8','lightning',scale),
    ['prevent','hit',{block:modern?'opportunity attacks':'reactions',until:'target next turn starts'},[0]]);
  add('thorn-whip',
    attack('creature',{kind:'melee spell'}),hit('1d6','piercing',scale),
    ['pull','hit',{maxSize:'Large',maxFt:10,toward:'caster',optional:modern},[0]]);
  if(modern)add('true-strike',
    attack('weapon target',{kind:'component weapon',attackAndDamageAbility:'casting'}),
    ['damage','hit',{choose:['weapon type','radiant'],extraRadiantDie:'1d6',addExtraAtLevels:tiers},[0]]);
  else add('true-strike',
    ['mark','choose target',{requiresActiveSpell:true}],
    ['advantage','caster next turn',{roll:'first attack against marked target'},[0]]);
  add('divine-favor',['extra damage','weapon hit during effect',{dice:'1d4',type:'radiant'}]);
  add('destructive-wave',
    save('chosen creatures within 30 ft',{ability:'CON'}),
    half('5d6','thunder'),half('5d6','choice',{choose:['radiant','necrotic']}),
    ['condition','failed save',{apply:'prone'},[0]]);
  for(const volley of [false,true]){
    add(volley?'conjure-volley':'conjure-barrage',
      save(modern?'chosen visible creatures':'all creatures',{
        component:modern?'brandish casting weapon':'throw nonmagical weapon or fire nonmagical ammunition',
        area:volley?{cylinderRadiusFt:40,heightFt:20}:{coneFt:60}}),
      half(volley?'8d8':modern?'5d8':'3d8',modern?'force':'component damage type',
        modern&&!volley?{perSlotAboveThree:'1d8'}:{}));
  }
  add('fire-storm',
    save('each creature in area',{maxCubes:10,edgeFt:10,adjacency:modern?'contiguous with another':'shared face',
      ...(!modern&&{maySparePlants:true})}),
    half('7d10','fire'),
    ['ignite','objects in area',{flammable:true,excludeWornOrCarried:true,...(!modern&&{damageObjects:true})},[0]]);
  add('flame-strike',
    save('each creature in cylinder',{radiusFt:10,heightFt:40}),
    ['damage','resolve save',{fire:modern?'5d6':'4d6',radiant:modern?'5d6':'4d6',success:'half',
      perSlotAboveFive:'1d6',increase:modern?'both':'choose one'},[0]]);
  add('meteor-swarm',
    save('each creature in any sphere',{visiblePoints:4,radiusFt:40,maxApplicationsPerCreature:1,
      ...(!modern&&{aroundCorners:true})}),
    ['damage','resolve save',{fire:'20d6',bludgeoning:'20d6',success:'half'},[0]],
    ['damage objects','inside area',{objects:modern?'nonmagical unattended':'objects',ignite:'unattended flammables'},[0]]);
  add('melfs-acid-arrow',
    attack('target'),
    ['damage','initial',{dice:'4d4',type:'acid',miss:'half',perSlotAboveTwo:'1d4'},[0]],
    ['damage','hit only at end of target next turn',{dice:'2d4',type:'acid',perSlotAboveTwo:'1d4'},[0,1]]);
  add('lightning-arrow',
    ['replace damage',modern?'bonus action immediately after ranged weapon hit or miss':'next ranged weapon attack',{
      dice:'4d8',type:'lightning',miss:'half',perSlotAboveThree:'1d8',replaceOtherEffects:modern}],
    ['save','hit or miss',{ability:'DEX',radiusFt:10,center:'attack target'},[0]],
    ['damage','resolve save',{dice:'2d8',type:'lightning',success:'half',perSlotAboveThree:'1d8'},[1]],
    ['restore','after burst',{object:'weapon or ammunition'},[2]]);
  add('hail-of-thorns',
    save(modern?'bonus action immediately after ranged weapon hit':'next ranged weapon hit',{
      includeTarget:true,radiusFt:5,retainAttack:true}),
    half('1d10','piercing',{perSlotAboveOne:'1d10',...(!modern&&{maxDice:6})}));
  add('witch-bolt',
    attack(),hit(modern?'2d12':'1d12','lightning',{perSlotAboveOne:'1d12'}),
    ['repeat damage','later caster turns',{automatic:true,dice:'1d12',type:'lightning',afterMiss:modern,
      cost:modern?'bonus action':'action',endsOn:['out of range','total cover',...(!modern?['other action']:[])]},[0,1]]);
}
for(const source of ['XGE','XPHB']){
  strikePlans['ice-knife|'+source]=[
    attack(),hit('1d10','piercing'),
    ['save','hit or miss',{ability:'DEX',includeTarget:true,radiusFt:5},[0]],
    ['damage','failed save',{dice:'2d6',type:'cold',perSlotAboveOne:'1d6'},[2]]
  ];
  strikePlans['vitriolic-sphere|'+source]=[
    save('each creature in sphere',{radiusFt:20}),half('10d4','acid',{perSlotAboveFour:'2d4'}),
    ['damage','failed save at end of target next turn',{dice:'5d4',type:'acid'},[0,1]]
  ];
}
strikePlans['divine-smite|XPHB']=[
  ['extra damage','bonus action immediately after melee weapon or unarmed hit',{
    dice:'2d8',type:'radiant',perSlotAboveOne:'1d8',extraAgainstFiendOrUndead:'1d8'}]
];
strikePlans['sorcerous-burst|XPHB']=[
  attack('creature or object',{chooseType:[...types,'psychic']}),hit('1d8','chosen',scale),
  ['add die','each damage d8 showing eight',{optional:true,die:'d8',maxExtras:'casting ability modifier'},[1]]
];
strikePlans['starry-wisp|XPHB']=[
  attack('creature or object'),hit('1d8','radiant',scale),
  ['reveal','hit',{dimFt:10,prevent:'invisibility benefits',until:'end of caster next turn'},[0]]
];
