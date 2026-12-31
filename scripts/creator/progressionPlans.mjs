// Reference cards only. Repeat-save totals never include unrelated tests.
const counter=(onSuccess,onFailure,opening='review')=>({
  ability:'CON',track:{successes:3,failures:3,opening,onSuccess,onFailure}
});
const repeat=(success,failure,requires,opening)=>[
  'track saves','affected target turn ends',counter(success,failure,opening),requires
];
const diseases=[
  {ability:'WIS',disadvantage:['checks','saves'],blind:true},
  {ability:'STR',disadvantage:['checks','saves','attacks']},
  {ability:'CHA',disadvantage:['checks'],vulnerable:'all damage'},
  {ability:'INT',disadvantage:['checks','saves'],combat:'confusion'},
  {ability:'DEX',disadvantage:['checks','saves','attacks']},
  {ability:'CON',disadvantage:['checks','saves'],damage:'stun through next turn'}
];
export const progressionPlans={
  'contagion|PHB':[
    ['attack','melee spell hit',{condition:'poisoned'}],
    repeat('Clear poison and end','Clear poison and apply one disease',[0],'exclude'),
    ['disease','failure threshold',{chooseOne:diseases,naturalCures:true},[1]]
  ],
  'contagion|XPHB':[
    ['save','touch',{ability:'CON',failure:'11d8 necrotic and poisoned'}],
    ['disadvantage','while poisoned',{choose:'one ability for saves'},[0]],
    repeat('End spell','Persist for seven days',[0,1],'exclude'),
    ['cure gate','attempt to remove poison',{test:'CON save',failure:'block cure',countsTowardTrack:false},[0,1]]
  ],
  'flash-fever|GRIMHOLLOWPG24':[
    ['save','visible creature',{ability:'CON',failure:'4d6 fire and fever'}],
    ['damage','fever at target turn start',{dice:'2d6',type:'fire'},[0]],
    repeat('End fever','Deal 8d6 fire and end fever',[0,1],'exclude')
  ],
  'arboreal-curse|GRIMHOLLOWPG24':[
    ['save','visible creature',{ability:'CON',success:'speed zero until caster next start',failure:'restrained'}],
    ['track saves','restrained target turn ends',{...counter('End restraint','Petrify as tree','count'),repeatAt:'target turn end'},[0]],
    ['transformation','failure threshold',{destruction:'death',reversal:'greater restoration, wish or similar within year',
      permanentAfter:'year and day'},[1]]
  ]
};

for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{progressionPlans[slug+'|'+source]=cards};
  const colors=['red','orange','yellow','green','blue','indigo','violet'];
  const damage=['fire','acid','lightning','poison','cold'];
  for(const wall of [false,true]){
    const cards=wall?[
      ['barrier','unoccupied placement',{opaque:true,feet:[90,30],thicknessInches:1,sphereDiameterFt:30,
        brightFt:100,dimExtraFt:100,exempt:'caster and designated creatures',...(modern&&{ac:10})}],
      ['save','sees wall and approaches within 20 ft or starts there',{ability:'CON',failure:'blind one minute'},[0]],
      ['layers','destroy in order, no regeneration',{colors,antimagicField:false,
        blocks:{red:'mundane ranged attacks',orange:'magical ranged attacks',indigo:'spells'},
        destroy:['25 cold','strong wind','60 force','passwall or portal','25 fire','daylight','dispel magic'],
        similarLastTwo:!modern},[0]],
      ['save','each remaining layer reached or crossed',{ability:'DEX',order:colors},[2]]
    ]:[
      ['ray','each creature in 60 ft cone',{die:'d8',colors,eight:'roll twice ignoring further eights'}],
      ['save','each target',{ability:'DEX'},[0]]
    ];
    const gate=cards.length-1;
    add(wall?'prismatic-wall':'prismatic-spray',...cards,
      ['damage','red through blue',{typesInOrder:damage,dice:modern?'12d6':'10d6',success:'half'},[gate]],
      ['condition','indigo failed DEX',{apply:'restrained'},[gate]],
      repeat('End restraint',modern?'Petrify until greater restoration or similar':'Petrify permanently',[gate+2],'exclude'),
      ['condition','violet failed DEX',{apply:'blinded'},[gate]],
      ['save','caster next turn starts',{ability:'WIS',always:'clear blindness',failure:'DM selects plane for transport'},[gate+4]]);
  }
  add('imprisonment',
    ['save','creature',{ability:'WIS',success:modern?'spell immunity 24 hours':'immune against caster'}],
    ['suspend','failure',{ageless:true,needs:[],ward:'divination',...(modern&&{teleport:false})},[0]],
    ['release','condition or level 9 dispel on prison or component',{
      trigger:modern?'observable action at casting':'optional reasonable trigger',
      ...(modern&&{approval:{by:'DM',requires:'high likelihood',withinYears:10,automaticTimeout:false}}),
      ...(!modern&&{componentReuse:'release previous captive'})},[1]],
    ...Object.entries({Burial:'underground',Chains:'restrained',Prison:'sealed demiplane',
      Gem:'one inch, light passes',Sleep:'cannot awaken'}).map(([path,form])=>['contain','choose one',{form},[1],path]));
  add('greater-restoration',
    ['target','touch',{kind:'creature'}],
    ...Object.entries({Exhaustion:'reduce one level',Condition:'end one charm or petrification',
      Curse:'end one curse including cursed attunement',Ability:'remove one ability reduction',
      Health:'remove one maximum HP reduction'}).map(([path,effect])=>['restore','choose one',{effect},[0],path]));
  add('remove-curse',
    ['target','touch',{kind:'creature or object'}],
    ['cleanse','ordinary target',{remove:'all curses'},[0],'Ordinary'],
    ['unbind','cursed magic item',{remove:'attunement',retainCurse:true},[0],'Cursed item']);
  add('dispel-magic',
    ['target','select',{kind:'creature, object or magical effect'}],
    ['dispel','each active spell',{automaticThrough:'slot level',above:'casting ability check',dcBase:10,add:'spell level'},[0]]);
  add('mind-blank',
    ['ward','willing touch',{immune:['psychic','charmed'],block:['thoughts','emotions',
      ...(modern?['alignment','remote observation','magical location','mind control']:['divination'])],includesWish:true}]);
  add('protection-from-energy',
    ['resistance','willing touch',{chooseOne:['acid','cold','fire','lightning','thunder']}]);
  add('stoneskin',
    ['resistance','willing touch',{types:['bludgeoning','piercing','slashing'],nonmagicalOnly:!modern}]);
  add('protection-from-evil-and-good',
    ['ward','willing touch',{against:['aberration','celestial','elemental','fey','fiend','undead']}],
    ['disadvantage','warded attacker type',{roll:'incoming attack'},[0]],
    ['prevent','warded source',{effects:['charm','fear','possession'],existing:'advantage on new saves'},[0]]);
  add('aura-of-purity',
    ['aura','follow caster',{radiusFt:30,targets:modern?'self and allies':'nonhostile creatures'}],
    ['resistance','inside',{type:'poison',...(!modern&&{prevent:'disease'})},[0]],
    ['advantage','inside',{savesAgainst:['blind','charm','deafness','fear','paralysis','poisoned','stun']},[0]]);
  add('aura-of-vitality',
    ['aura','follow caster',{radiusFt:30}],
    ['heal',modern?'cast and caster turn start':'bonus action',{dice:'2d6',optional:true,chooseOne:'creature inside'},[0]]);
  add('beacon-of-hope',
    ['target','choose in range',{count:'any'}],
    ['advantage','saves',{types:['WIS','death']},[0]],
    ['maximize','healing received',{allSources:true},[0]]);
}
