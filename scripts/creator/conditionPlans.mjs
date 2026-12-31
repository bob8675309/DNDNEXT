// Offline condition cards. Recovery begins after the source has affected one target.
// A rule is a qualifying event, with either a test or automatic removal.
export const conditionPlans={};
const select=(target,params={})=>['select',target,params];
const save=(ability,failure,success='unaffected',extra={})=>
  ['save','per eligible target',{ability,failure,success,...extra},[0]];
const repeat=(event,test,extra={})=>({event,test,...extra});
const stop=event=>({event,end:true});
const recovery=(id,...rules)=>['recovery','while affected',{rules},[id]];
const end=(ability,optional=false,extra={})=>repeat('target turn ends',ability+' save',{optional,...extra});
const damage=(type,dice,when,extra={})=>['damage',when,{type,dice,...extra},[1]];
const visible='visible creature';
const harm='caster or companion harms target';
const hurt='caster or ally damages target';
const hostile='fighting caster or allies';
const types={person:'humanoid',beast:'beast',monster:'creature'};

for (const book of ['PHB','XPHB']) {
  const modern=book==='XPHB';
  const extra={extraTargetsPerHigherSlot:1};
  const group=modern?extra:{...extra,maxSeparationFt:30};
  const add=(name,...steps)=>{
    const key=name.includes('|')?name:name+'|'+book;
    if(Object.hasOwn(conditionPlans,key))throw Error('Duplicate plan '+key);
    conditionPlans[key]=structuredClone(steps);
  };
  for(const name of ['person','monster']){
    add('hold-'+name,
      select('visible '+types[name],{...group,...(!modern&&name==='monster'&&{exclude:'undead'})}),
      save('WIS','paralyzed'),recovery(1,end('WIS',!modern)));
    add(!modern&&name==='monster'?'charm-monster|XGE':'charm-'+name,
      select('visible '+types[name],group),
      save('WIS','charmed and friendly','unaffected',{advantage:hostile}),
      recovery(1,stop(modern?hurt:harm)),
      ['disclose','effect ends',{awareOf:'charm and caster'},[1]]);
  }
  for(const [name,type] of Object.entries(types)){
    const minutesByMinimumSlot={beast:{4:1,5:10,6:60,7:480},person:{5:1,6:10,7:60,8:480},monster:{8:60,9:480}};
    add('dominate-'+name,
      select('visible '+type,{minutesByMinimumSlot:minutesByMinimumSlot[name]}),
      save('WIS','charmed','unaffected',{advantage:hostile}),
      ['link','while charmed',{telepathy:true,samePlane:true},[1]],
      ['command',modern?'caster turn':'caster conscious',{actionCost:0,afterOrder:'self preservation',
        control:{scope:'orders only',requires:['active charm','same plane'],transferOwnership:false,
          onEnd:'restore prior controller',execution:modern?'target turn':'best effort'}},[2]],
      ...(!modern?[['direct control','caster action',{until:'end of next caster turn',limit:'chosen actions only'},[3]]]:[]),
      ['command reaction',modern?'while linked':'during direct control',{cost:'both reactions'},[modern?3:4]],
      recovery(1,repeat('target takes damage','WIS save')));
  }
  add('animal-friendship',
    select('visible beast',{...extra,...(!modern&&{maxINT:3,mustSeeAndHearCaster:true})}),
    save('WIS','charmed'),recovery(1,stop(modern?hurt:harm)));
  add('blindness-deafness',
    select(visible,extra),save('CON','choose blinded or deafened'),recovery(1,end('CON',!modern)));
  add('fear',
    select('each creature in cone',{lengthFt:30}),save('WIS','drop held items and become frightened'),
    ['compel','each frightened turn',{action:'Dash',direction:'safest route away',unless:'nowhere to move'},[1]],
    recovery(1,repeat('turn ends without sight line to caster','WIS save',{optional:!modern})));
  add('hypnotic-pattern',
    select('creatures seeing pattern',{cubeFt:30}),save('WIS','charmed'),
    ['restrict','while charmed',{condition:'incapacitated',speedFt:0},[1]],
    recovery(1,stop('target takes damage'),stop('another creature spends action shaking target')));
  add('tashas-hideous-laughter',
    select(visible,modern?extra:{minINT:5}),save('WIS','prone and incapacitated'),
    ['restrict','while affected',{cannotEndOwnProne:true,laughIfAble:true},[1]],
    recovery(1,end('WIS',!modern),repeat('target takes damage','WIS save',{advantage:true,optional:!modern})));
  add('slow',
    select('chosen creatures',{maxTargets:6,cubeFt:40}),save('WIS','slowed'),
    ['restrict','while slowed',{speedFactor:0.5,ac:-2,dexSave:-2,reactions:false,economy:'action or bonus action',
      attacks:modern?'one per Attack action':'one melee or ranged attack per turn'},[1]],
    ['casting interference',modern?'somatic spell':'one action spell',modern?
      {chance:{percent:25,outcome:'spell fails'}}:
      {roll:'1d20',min:11,result:'delay until next turn, spend action to finish or waste'},[1]],
    recovery(1,end('WIS')));
  add('crown-of-madness',
    select(modern?visible:'visible humanoid'),save('WIS','charmed','unaffected',modern?{autoSuccess:'nonhumanoid'}:{}),
    ['compel','action before movement',{attack:'melee against mentally chosen other',fallback:'act normally if no choice or no one in reach'},[1]],
    recovery(1,end('WIS',!modern),stop('caster omits later '+(modern?'Magic action':'action')+' upkeep')));
  add('compulsion',
    select('chosen visible creatures',{mustHear:!modern}),
    save('WIS',modern?'charmed':'compelled','unaffected',modern?{}:{autoSuccess:'charm immune'}),
    ['compel','bonus action sets horizontal direction',{when:'target next turn',movement:'as much as possible',
      route:modern?'safest':'avoid obvious lethal hazards, provoke opportunity attacks, may act first'},[1]],
    recovery(2,repeat('after compelled movement','WIS save',{optional:!modern})));
  add('flesh-to-stone',
    select(visible,modern?{}:{requires:'flesh'}),
    save('CON','restrained',modern?'speed zero until next caster turn starts':'unaffected',modern?{autoSuccess:'construct'}:{}),
    ['track saves','restrained target turn ends',{ability:'CON',repeatAt:'target turn end',track:{successes:3,failures:3,opening:'count',
      onSuccess:'End spell',onFailure:'Petrify for duration, then check concentration'}},[1]],
    ['petrify','failure threshold',{fullConcentration:'until removed',...(!modern&&{preserveBreakage:true})},[2]]);
  add('ray-of-enfeeblement',
    select('creature in range'),modern?
      save('CON','disadvantage on STR tests and subtract 1d8 from damage rolls','disadvantage on next attack before next caster turn starts'):
      ['attack','ranged spell',{onHit:'halve damage of STR weapon attacks'},[0]],
    recovery(1,end('CON',!modern)));
  add('ottos-irresistible-dance',
    select(visible,modern?{}:{exclude:'charm immune'}),
    modern?save('WIS','charmed and dancing','dance in place through next target turn only'):
      ['condition','on activation',{condition:'dancing'},[0]],
    ['restrict','full dance effect',{spendMovement:'dance in place',disadvantage:['DEX saves','attacks'],advantage:'attacks against dancer'},[1]],
    recovery(1,repeat('target spends action','WIS save',{optional:true})));
  for(const many of [true,false]){
    const dice=modern&&many?'5d10':'4d10';
    add(many?'weird':'phantasmal-killer',
      many?select(modern?'chosen creatures':'each creature',{sphereRadiusFt:30}):select(visible,{illusion:'target only'}),
      save('WIS',modern&&!many?'disadvantage on attacks and checks':'frightened',modern?'half initial damage only':'unaffected'),
      ...(modern?[damage('psychic',many?'10d10':'4d10','initial save result',many?{}:{perHigherSlot:'1d10'})]:[]),
      recovery(1,end('WIS',false,{onFailure:dice+' psychic'+(many?'':' plus 1d10 per higher slot')})));
  }
  add('sunburst',
    select('creatures in sunlight',{radiusFt:60}),save('CON','full and blinded for one minute','half only',modern?{}:{disadvantage:['undead','ooze']}),
    ['damage','save result',{type:'radiant',dice:'12d6'},[1]],recovery(1,end('CON')),
    ['dispel','in area',{remove:'spell-created darkness'},[0]]);
  add(modern?'synaptic-static':'synaptic-static|XGE',
    select('creatures in sphere',{radiusFt:20,...(!modern&&{minINT:3})}),save('INT','full and muddled','half only'),
    ['damage','save result',{type:'psychic',dice:'8d6'},[1]],
    ['roll penalty','muddled',{minutes:1,subtract:'1d6',on:['attack','ability check','CON save for concentration']},[1]],
    recovery(3,end('INT',!modern)));
  add('ensnaring-strike',
    select(modern?'immediately after weapon hit':'next weapon hit'),
    save('STR','restrained','vines shrivel',{advantage:'large or larger'}),
    ['damage','restrained target turn starts',{type:'piercing',dice:'1d6',perHigherSlot:'1d6'},[1]],
    recovery(1,repeat('action by target or helper in reach',modern?'STR Athletics check':'STR check',{dc:'spell save DC'})));
  const hit=modern?'immediately after melee weapon or unarmed hit':'next melee weapon hit';
  add('wrathful-smite',
    ['damage',hit,{type:modern?'necrotic':'psychic',extra:'1d6',...(modern&&{perHigherSlot:'1d6'})}],
    save('WIS','frightened'),recovery(1,modern?end('WIS'):repeat('target spends action','WIS check',{dc:'spell save DC'})));
  add('blinding-smite',
    ['damage',hit,{type:'radiant',extra:'3d8',...(modern&&{perHigherSlot:'1d8'})}],
    modern?['condition','on hit',{condition:'blinded'},[0]]:save('CON','blinded'),
    recovery(1,end('CON')));
  add('searing-smite',
    ['damage',hit,{type:'fire',extra:'1d6',perHigherSlot:'1d6'}],
    recovery(0,repeat('target turn starts','CON save',modern?
      {before:'1d6 fire plus 1d6 per higher slot'}:{onFailure:'1d6 fire'}),
      ...(!modern?[stop('doused'),stop('action by target or helper within 5 feet')]:[])));
  add('staggering-smite',
    ['damage',hit,{type:'psychic',extra:'4d6',...(modern&&{perHigherSlot:'1d6'})}],
    save('WIS',modern?'stunned until next caster turn ends':'disadvantage on attacks and checks, no reactions through next target turn'));
  add('sanctuary',
    select('warded creature'),
    ['save',modern?'attacker targets with attack roll or damaging spell':'attacker targets with attack or harmful spell',
      {ability:'WIS',exclude:'area effects',failure:'retarget or lose action effect'},[0]],
    recovery(0,stop('warded creature attacks'),stop(modern?'casts a spell':'casts affecting an enemy'),stop(modern?'deals damage':'damages another creature')));
  add('enthrall',
    select('chosen visible creatures',{mustHear:!modern}),
    save('WIS',modern?'minus 10 Perception checks and passive Perception':'disadvantage perceiving others','unaffected',
      modern?{autoSuccess:hostile}:{autoSuccess:'charm immune',advantage:hostile}),
    ...(!modern?[recovery(1,stop('target no longer hears caster'),stop('caster incapacitated or unable to speak'))]:[]));
  for(const many of [true,false]){
    add(many?'mass-suggestion':'suggestion',
      select('visible, hearing and understanding',{maxTargets:many?12:1,...(modern?
        {maxWords:25,require:'achievable without obvious damage to targets or allies'}:
        {maxSentences:2,require:'reasonable and not obviously harmful',exclude:'charm immune',conditionalStart:true}),
        ...(many&&{durationBySlot:{7:'10 days',8:'30 days',9:modern?'366 days':'year and day'}})}),
      save('WIS',modern?'charmed and pursues task':'pursues task'),
      recovery(1,stop('task complete'),stop(hurt)));
  }
  add('banishment',
    select(visible,extra),save('CHA','banish'),
    ['banish','failed save',{destination:modern?'harmless demiplane':'home plane if foreign, else harmless demiplane',incapacitated:'demiplane only'},[1]],
    ['return','effect ends',{placement:'original or nearest empty',exceptionAfterMinute:modern?
      'aberration, celestial, elemental, fey or fiend to random location on DM-selected associated plane':'foreign target remains home'},[2]]);
  add('calm-emotions',
    select('humanoids in sphere',{radiusFt:20}),save('CHA','choose per target','unaffected',{explicitVoluntaryFailure:!modern}),
    ['suppress','failed save',{conditions:['charmed','frightened'],alsoImmune:modern,resume:'unexpired effects only'},[1],'Suppress'],
    ['attitude','failed save',{toward:'selected hostiles',become:'indifferent',onExpiry:modern?'restore normal':'hostile unless DM overrides'},[1],'Indifference'],
    ['expire','indifference only',{events:modern?['damaged','witness ally damaged']:['attacked','harmed by spell','witness friend harmed']},[3],'Indifference']);
}
conditionPlans['sleep|XPHB']=[
  select('chosen creatures',{radiusFt:5}),
  save('WIS','incapacitated until next turn ends','unaffected',{autoSuccess:'does not sleep or exhaustion immune'}),
  recovery(1,repeat('next target turn ends','WIS save',{once:true,onFailure:'unconscious',autoSuccess:'does not sleep or exhaustion immune'}),
    stop('target takes damage'),stop('action to shake within 5 feet'))];
conditionPlans['sleep|PHB']=[
  select('creatures in area',{radiusFt:20,exclude:['unconscious','undead','charm immune']}),
  ['allocate','ascending current HP',{pool:'5d8',perHigherSlot:'2d8',spend:'current HP if affordable',condition:'unconscious'},[0]],
  recovery(1,stop('target takes damage'),stop('action to shake or slap awake'))];
conditionPlans['friends|XPHB']=[
  select(visible),save('WIS','charmed','unaffected',{autoSuccess:'not humanoid, fighting caster, or same cast on target within 24 hours'}),
  recovery(1,stop('target takes damage'),stop('caster attacks'),stop('caster deals damage'),stop('caster forces any save')),
  ['disclose','effect ends',{awareOf:'charm and caster'},[1]]];
conditionPlans['friends|PHB']=[
  select('one nonhostile creature'),['advantage','CHA checks toward target',{},[0]],
  ['attitude','effect ends',{aware:true,hostile:true,response:'DM discretion'},[1]]];
conditionPlans['cause-fear|XGE']=[
  select(visible,{exclude:['undead','construct'],extraTargetsPerHigherSlot:1,maxSeparationFt:30}),
  save('WIS','frightened'),recovery(1,end('WIS',true))];

const tier=(type,sides,when='failed save')=>['damage',when,
  {type,byCharacterLevel:{1:'1d'+sides,5:'2d'+sides,11:'3d'+sides,17:'4d'+sides}},[1]];
for(const modern of [false,true]){
  const book=modern?'XPHB':'PHB';
  const add=(slug,...steps)=>{
    const key=slug.includes('|')?slug:slug+'|'+book;
    if(Object.hasOwn(conditionPlans,key))throw Error('Duplicate plan '+key);
    conditionPlans[key]=steps;
  };
  add('bane',select('chosen visible creatures',{maxTargets:3,extraTargetsPerHigherSlot:1}),
    save('CHA','penalty'),['roll penalty','each attack and save',{subtract:'1d4'},[1]]);
  add('bless',select('chosen creatures',{maxTargets:3,extraTargetsPerHigherSlot:1}),
    ['roll bonus','each attack and save',{add:'1d4',optional:!modern},[0]]);
  add('chill-touch',select(modern?'target in reach':'creature in range'),
    ['attack','activation',{mode:modern?'melee spell':'ranged spell'},[0]],tier('necrotic',modern?10:8,'hit'),
    ['prevent healing','hit',{until:modern?'end of next caster turn':'start of next caster turn'},[1]],
    ...(!modern?[['disadvantage','undead hit',{on:'attacks against caster',until:'end of next caster turn'},[1]]]:[]));
  add('color-spray',select('creatures in cone',{origin:'caster',lengthFt:15}),
    modern?save('CON','blinded through next caster turn'):
      ['allocate','ascending current HP',{pool:'6d10',perHigherSlot:'2d10',exclude:['unconscious','cannot see'],
        spend:'current HP if affordable',condition:'blinded through next caster turn'},[0]]);
  add('command',select(visible,{extraTargetsPerHigherSlot:1,...(!modern&&{maxSeparationFt:30,exclude:['undead','language not understood','direct harm']})}),
    save('WIS','obey one word next turn'),
    ['compel','failed save',{approach:'direct route and end within five feet',drop:'drop held things and end',flee:'fastest retreat',
      grovel:'prone then end',halt:modern?'no movement, action or bonus action':'no movement or actions except minimum flight to stay aloft',
      other:modern?'listed commands only':'DM ruling, end if impossible'},[1]]);
  add('compelled-duel',select(visible),save('WIS','duel'),
    ['disadvantage','attacks against others',{except:'caster'},[1]],
    ['restrict','movement beyond 30 feet from caster',{rule:modern?'no willing movement beyond limit':'WIS save on attempt, success lifts limit this turn'},[1]],
    recovery(1,stop('caster attacks another creature'),stop('caster targets another enemy with spell'),
      stop(modern?'ally damages target':'friendly creature harms target with spell or deals damage'),
      stop('caster ends turn farther than 30 feet from target')));
  add('dissonant-whispers',select(modern?visible:'one creature'),save('WIS','full and retreat','half only',modern?{}:{autoSuccess:'deafened'}),
    ['damage','save result',{type:'psychic',dice:'3d6',perHigherSlot:'1d6'},[1]],
    ['compel','failed save',{cost:'immediate reaction if available',move:'as far away as possible',route:modern?'safest':'avoid obvious danger'},[1]]);
  add('faerie-fire',select('objects and creatures',{cubeFt:20}),['save','creatures only',{ability:'DEX',failure:'outlined'},[0]],
    ['reveal','objects and failed saves',{dimFt:10,colors:['blue','green','violet'],denyInvisibilityBenefits:true},[0,1]],
    ['advantage','attack against outlined target',{requires:'attacker sees target'},[2]]);
  add(modern?'mind-sliver':'mind-sliver|TCE',select(visible),save('INT','damage and penalty'),tier('psychic',6),
    ['roll penalty','failed save',{subtract:'1d4',on:'next saving throw',until:'end of next caster turn'},[1]]);
  add(modern?'mind-spike':'mind-spike|XGE',select(visible),save('WIS','damage and tracking','half only'),
    ['damage','save result',{type:'psychic',dice:'3d8',perHigherSlot:'1d8'},[1]],
    ['track','failed save while on same plane',{knowsLocation:true,denyHidingAndInvisibility:'caster only'},[1]]);
  add('poison-spray',select(modern?'creature in range':visible),
    modern?['attack','activation',{mode:'ranged spell'},[0]]:save('CON','damage'),tier('poison',12,modern?'hit':'failed save'));
  add('ray-of-sickness',select('creature in range'),['attack','activation',{mode:'ranged spell'},[0]],
    ['damage','hit',{type:'poison',dice:'2d8',perHigherSlot:'1d8'},[1]],
    modern?['condition','hit',{condition:'poisoned',until:'end of next caster turn'},[1]]:
      ['save','hit',{ability:'CON',failure:'poisoned through next caster turn'},[1]]);
  add('vicious-mockery',select(modern?'creature caster sees or hears':'visible creature hearing caster'),
    save('WIS','damage and disadvantage'),tier('psychic',modern?6:4),
    ['disadvantage','failed save',{on:'next attack roll',until:'end of next target turn'},[1]]);
}
conditionPlans['frostbite|XGE']=[
  select(visible),save('CON','damage and disadvantage'),tier('cold',6),
  ['disadvantage','failed save',{on:'next weapon attack roll',until:'end of next target turn'},[1]]];
conditionPlans['raulothims-psychic-lance|FTD']=[
  select('visible or named creature',{unseenAllowedIfNamed:true,outOfRange:'no effect'}),
  save('INT','damage and incapacitated until next caster turn starts','half only'),
  ['damage','save result',{type:'psychic',dice:'7d6',perHigherSlot:'1d6'},[1]]];
