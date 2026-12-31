// Source-qualified draft cards only. Timings describe eligible events, never grants.
// Each timing applies to one card per target per turn and zone instance.
export const zonePlans = {};
const area = params=>['area','on activation',params];
const timing = (events,limit='each')=>({events:events.split(' '),limit});
const trigger = (schedule,params={},requires=[0])=>
  ['trigger','eligible events',{timing:schedule,...params},requires];
const save = (index,ability,failure='full',success='half',extra={})=>
  ['save','per trigger',{ability,failure,success,...extra},[index]];
const damage = (index,type,dice,perHigherSlot,when='save result')=>
  ['damage',when,{type,dice,...(perHigherSlot&&{perHigherSlot})},[index]];
const sphere = {shape:'sphere',radiusFt:20};
const first = timing('enter start','first-entry');
const end = timing('appear enter end','first-entry');
const moving = timing('appear enter overtaken end','once');
const fixed = timing('appear enter end','once');
const obscured = {...sphere,obscurity:'heavy'};

for (const book of ['PHB','XPHB']) {
  const modern=book==='XPHB';
  const add=(slug,...cards)=>{
    const key=slug+'|'+book;
    if(Object.hasOwn(zonePlans,key)) throw Error('Duplicate zone '+key);
    zonePlans[key]=structuredClone(cards);
  };
  add('moonbeam',
    area({shape:'cylinder',radiusFt:5,heightFt:40,light:'dim'}),
    trigger(modern?moving:first),
    save(1,'CON','full and check form','half',modern?{}:{disadvantage:'shapechanger'}),
    damage(2,'radiant','2d10','1d10'),
    ['revert','failed save',{target:modern?'shape-shifted creature':'shapechanger',forbidShiftUntil:'exit'},[2]],
    ['move area','later caster turn',{cost:modern?'Magic action':'action',maxFt:60},[0]]);
  add('cloud-of-daggers',
    area({shape:'cube',sideFt:5}),trigger(modern?moving:first),
    damage(1,'slashing','4d4','2d4','automatic'),
    ...(modern?[['teleport area','later caster turn',{cost:'Magic action',maxFt:30},[0]]]:[]));
  for(const poison of [true,false]){
    add(poison?'cloudkill':'incendiary-cloud',
      area({...obscured,...(!modern&&{aroundCorners:true})}),
      trigger(modern?moving:poison?first:end,!modern&&poison?{breathingRequired:false}:{}),
      save(1,poison?'CON':'DEX'),
      poison?damage(2,'poison','5d8','1d8'):damage(2,'fire','10d8'),
      ['move area','caster turn starts',{ft:10,heading:poison?'away from caster':'away in chosen direction',
        ...(!modern&&poison&&{follow:'ground, sinks into openings'})},[0]],
      ['disperse','wind',{minimum:modern||poison?'strong':'10 mph',endEffect:true},[0]]);
  }
  add('insect-plague',
    area({...sphere,difficult:true,obscurity:'light',...(!modern&&{aroundCorners:true})}),
    trigger(modern?fixed:end),save(1,'CON'),damage(2,'piercing','4d10','1d10'));
  add('blade-barrier',
    area({shape:'wall or ring',lengthFt:100,diameterFt:60,heightFt:20,thicknessFt:5,cover:'three quarters',difficult:true}),
    trigger(modern?fixed:first),save(1,'DEX'),damage(2,modern?'force':'slashing','6d10'));
  add('wall-of-fire',
    area({shape:'wall or ring',solidSurface:true,lengthFt:60,diameterFt:20,heightFt:20,thicknessFt:1,opaque:true,hotSide:'choose at creation'}),
    trigger(timing('appear')),save(1,'DEX'),damage(2,'fire','5d8','1d8'),
    trigger(timing('enter end','first-entry'),{enter:'wall only',end:'wall or within 10 feet on hot side, count once'}),
    damage(4,'fire','5d8','1d8','automatic, no repeat save'));
  add('wall-of-thorns',
    area({shape:'wall or ring',solidSurface:true,lengthFt:60,heightFt:10,ringHeightFt:20,diameterFt:20,thicknessFt:5,blocksSight:true,movementCost:4}),
    trigger(timing('appear')),save(1,'DEX'),damage(2,'piercing','7d8','1d8'),
    trigger(timing('enter end',modern?'once':'first-entry'),{scope:'recurring only',independentOf:'appearance'}),
    save(4,'DEX'),damage(5,'slashing','7d8','1d8'));
  add('hunger-of-hadar',
    area({...sphere,difficult:true,illumination:'none',audibleFt:30,blind:'fully inside'}),
    trigger(timing('start')),damage(1,'cold','2d6',null,'automatic'),
    trigger(timing('end')),save(3,'DEX','full','none'),damage(4,'acid','2d6'),
    ...(modern?[['scale','per higher slot',{chooseOne:['cold','acid'],extra:'1d6'},[2,5]]]:[]));
  add('grease',
    area({shape:'ground square',sideFt:10,difficult:true,...(modern&&{flammable:false})}),
    trigger(timing('appear enter end'),{appear:'standing only'}),save(1,'DEX','prone','none'));
  add('sleet-storm',
    area({shape:'cylinder',radiusFt:modern?20:40,heightFt:modern?40:20,obscurity:'heavy',ground:'difficult',extinguish:'exposed flames'}),
    trigger(first),save(1,'DEX',modern?'prone and lose concentration':'prone','none'),
    ...(!modern?[trigger(timing('start'),{only:'concentrating on spell'}),save(3,'CON','lose concentration','none',{dc:'spell save DC'})]:[]));
  add('spike-growth',
    area({shape:modern?'ground in sphere':'ground',radiusFt:20,difficult:true,camouflaged:true}),
    trigger(timing('travel'),{stepFt:5,measure:'movement into or within area'}),
    damage(1,'piercing','2d4',null,'each complete step'),
    ['detect','area unseen at cast, before entry',{check:modern?'Search, WIS Perception or Survival':'WIS Perception',dc:'spell save DC'},[0]]);
  add('web',
    area({shape:'cube',sideFt:20,layerDepthFt:5,difficult:true,obscurity:'light'}),
    ['expire','not anchored between solids or layered on surface',{collapse:true,end:'next caster turn starts'},[0]],
    trigger(modern?first:timing('enter start'),{...(!modern&&{entryOnOwnTurn:true})}),
    save(2,'DEX','restrained while inside until freed','none'),
    ['escape','action while restrained',{check:modern?'STR Athletics':'STR',dc:'spell save DC'},[3]],
    ['burn','exposed to fire',{cubeFt:5,removeAfterRounds:1},[0]],
    trigger(timing('start'),{only:'within burning section'},[5]),
    damage(6,'fire','2d4',null,'automatic'));
  add('stinking-cloud',
    area({...obscured,...(!modern&&{aroundCorners:true})}),
    trigger(timing('start'),{inside:modern?'inside':'completely inside'}),
    save(1,'CON',modern?'poisoned through turn end, no action or bonus action while so poisoned':'spend action retching','none',
      modern?{}:{autoSuccess:'poison immunity or no need to breathe'}),
    ['disperse','wind',modern?{minimum:'strong'}:{roundsByMinimumMph:{10:4,20:1}},[0]]);
  add('flaming-sphere',
    area({shape:'sphere',diameterFt:5,placement:modern?'free ground space':'free space',brightFt:20,additionalDimFt:20}),
    ['move area','bonus action',{maxFt:30,barrierFt:5,pitFt:10,stopOnRam:true,...(modern&&{rollOnGround:true})},[0]],
    trigger(timing('ram end'),{endWithinFt:5},[0,1]),save(2,'DEX'),damage(3,'fire','2d6','1d6'),
    ['ignite','flammable object contact',{exclude:'worn or carried'},[0]]);
  add('guardian-of-faith',
    area({shape:'guardian',size:'large',placement:'visible free space',hover:true,occupiesSpace:true,...(modern&&{invulnerable:true})}),
    trigger(timing(modern?'enter start':'enter','first-entry'),{target:'enemy',enter:'moves to a space within 10 feet',radiusFt:10}),
    save(1,'DEX'),['damage','save result',{type:'radiant',flat:20},[2]],
    ['expire','cumulative actual damage dealt',{threshold:60},[3]]);
  add('entangle',
    area({shape:'ground square',sideFt:20,difficult:true,cleanup:'remove plants'}),
    trigger(timing('appear'),{exclude:modern?'caster':'none'}),
    save(1,'STR','restrained until freed or expiry','none'),
    ['escape','action while restrained',{check:modern?'STR Athletics':'STR',dc:'spell save DC'},[2]]);
  add('gust-of-wind',
    area({shape:'line',origin:'caster',lengthFt:60,widthFt:10,costTowardCaster:2}),
    trigger(timing(modern?'appear end':'start')),save(1,'STR','push 15 feet along line away from caster','none'),
    ['disperse','strong wind',{remove:'gas, vapor, exposed flames',chance:{percent:50,when:'protected flame',outcome:'extinguish'}},[0]],
    ['redirect','bonus action',{laterTurnsOnly:modern},[0]]);
  add('zone-of-truth',
    area({shape:'sphere',radiusFt:15}),trigger(first),
    save(1,'CHA','no deliberate lies inside','none',{informCaster:true,awareTarget:true,mayRemainSilent:true,speech:{by:'DM',evasionAllowed:true,forceAnswer:false,detectBeliefs:false}}));
  add('wind-wall',
    area({shape:'continuous ground path',lengthFt:50,heightFt:15,thicknessFt:1}),
    trigger(timing('appear')),save(1,'STR'),damage(2,'bludgeoning',modern?'4d8':'3d8'),
    ['barrier','while active',{block:['fog','smoke','gas','gaseous creatures','small or smaller flying creatures or objects'],
      lift:'loose light materials',deflect:'ordinary projectiles miss, except heavy siege and giant projectiles'},[0]]);
  add('fog-cloud',
    area({...obscured,radiusPerHigherSlotFt:20,...(!modern&&{aroundCorners:true})}),
    ['disperse','wind',{minimum:modern?'strong':'10 mph'},[0]]);
  add('silence',
    area({...sphere,block:'sound creation and passage, verbal casting'}),
    ['immunity','fully inside',{damage:'thunder',targets:'creatures and objects'},[0]],
    ['condition','creature fully inside',{condition:'deafened',until:'no longer fully inside'},[0]]);
  for(const dark of [true,false]){
    add(dark?'darkness':'daylight',
      area({shape:'sphere',radiusFt:dark?15:60,...(!modern&&dark&&{aroundCorners:true})}),
      ['anchor','optional object',{eligible:modern?'not worn or carried':'held by caster or not worn or carried',
        follows:true,shape:modern?'emanation':'sphere',opaqueCover:'block'},[0]],
      ['light','inside',dark?{darkvision:false,nonmagicalLight:false}:{brightFt:60,additionalDimFt:60,sunlight:modern},[0]],
      ['dispel','areas overlap',{other:dark?'spell light':'spell darkness',maxLevel:dark?2:3},[0]]);
  }
}

const aura=timing('overtaken enter end','once');
Object.assign(zonePlans,{
  'conjure-animals|XPHB':[
    area({shape:'large intangible pack',placement:'visible free space',radiusFt:10}),
    ['advantage','caster within 5 feet',{on:'STR saves'},[0]],
    ['move area','move on own turn',{maxFt:30,to:'visible free space'},[0]],
    trigger(aura,{target:'visible creature within 10 feet',optional:true}),
    save(3,'DEX','full','none'),damage(4,'slashing','3d10','1d10')],
  'conjure-woodland-beings|XPHB':[
    area({shape:'emanation',origin:'self',radiusFt:10}),
    trigger(aura,{target:'visible creature',optional:true}),save(1,'WIS'),
    damage(2,'force','5d8','1d8'),['grant action','while active',{action:'Disengage',cost:'bonus action'},[0]]],
  'yolandes-regal-presence|XPHB':[
    area({shape:'emanation',origin:'self',radiusFt:10}),
    trigger(aura,{target:'visible creature',optional:true}),save(1,'WIS'),
    damage(2,'psychic','4d6'),['condition','failed save',{condition:'prone',optionalPushFt:10},[2]]],
  'jallarzis-storm-of-radiance|XPHB':[
    area({shape:'cylinder',radiusFt:10,heightFt:40,origin:'visible point'}),
    ['restrict','inside',{conditions:['blinded','deafened'],verbalCasting:false},[0]],
    trigger(fixed),save(2,'CON'),damage(3,'radiant','2d10','1d10'),damage(3,'thunder','2d10','1d10')],
  'create-bonfire|XGE':[
    area({shape:'cube',sideFt:5,origin:'visible ground'}),trigger(end),save(1,'DEX','full','none'),
    ['damage','failed save',{type:'fire',byLevel:{1:'1d8',5:'2d8',11:'3d8',17:'4d8'}},[2]],
    ['ignite','inside',{target:'flammable objects neither worn nor carried'},[0]]],
  'dawn|XGE':[
    area({shape:'cylinder',radiusFt:30,heightFt:40,light:'bright sunlight'}),
    trigger(timing('appear end')),save(1,'CON'),damage(2,'radiant','4d10'),
    ['move area','bonus action while within 60 feet',{maxFt:60},[0]]],
  'maddening-darkness|XGE':[
    area({shape:'sphere',radiusFt:60,aroundCorners:true,darkvision:false,blockLight:'mundane or spell level 8 or lower',sound:'disturbing voices'}),
    trigger(timing('start')),save(1,'WIS'),damage(2,'psychic','8d8')],
  'maelstrom|XGE':[
    area({origin:'visible ground or water',radiusFt:30,waterDepthFt:5,difficult:true}),
    trigger(timing('start')),save(1,'STR','full and pull','none'),damage(2,'bludgeoning','6d6'),
    ['pull','failed save',{ft:10,to:'center'},[2]]],
  'sickening-radiance|XGE':[
    area({shape:'sphere',radiusFt:30,light:'dim green',aroundCorners:true}),
    trigger(first),save(1,'CON','full and afflict','none'),damage(2,'radiant','4d10'),
    ['afflict','failed save',{exhaustion:1,dimFt:5,negateInvisibilityBenefits:true},[2]],
    ['expire','spell ends',{remove:'only exhaustion levels and light from this effect'},[4]]],
  'storm-sphere|XGE':[
    area({...sphere,difficult:true}),trigger(timing('appear end')),save(1,'STR','full','none'),
    damage(2,'bludgeoning','2d6','1d6'),
    ['attack','bonus action',{mode:'ranged spell',maxFtFromCenter:60,advantage:'inside'},[0]],
    damage(4,'lightning','4d6','1d6','hit'),
    ['disadvantage','within 30 feet of sphere',{on:'WIS Perception to listen'},[0]]]
});

// Immediate areas and their independent environmental effects.
const appearance=()=>trigger(timing('appear'));
const ignite=()=>['ignite','independent of save',{target:'flammable objects neither worn nor carried'},[0]];
function cantrip(key,geometry,ability,type){
  zonePlans[key]=[area(geometry),appearance(),save(1,ability,'full','none'),
    ['damage','failed save',{type,byLevel:{1:'1d6',5:'2d6',11:'3d6',17:'4d6'}},[2]]];
}
for(const modern of [false,true]){
  const book=modern?'XPHB':'PHB';
  const other=modern?'XPHB':'XGE';
  const burst=modern?{shape:'emanation',radiusFt:5}:{rangeFt:5};
  cantrip('word-of-radiance|'+other,{...burst,targets:'chosen visible creatures'},'CON','radiant');
  cantrip('thunderclap|'+other,{...burst,audibleFt:100,...(!modern&&{exclude:'self'})},'CON','thunder');
  if(modern)cantrip('acid-splash|XPHB',{shape:'sphere',radiusFt:5},'DEX','acid');
  else zonePlans['acid-splash|PHB']=[
    ['select','visible creatures',{maxTargets:2,maxSeparationFt:5}],
    ['save','per target',{ability:'DEX',failure:'full',success:'none'},[0]],
    ['damage','failed save',{type:'acid',byLevel:{1:'1d6',5:'2d6',11:'3d6',17:'4d6'}},[1]]];
  zonePlans['burning-hands|'+book]=[
    area({shape:'cone',lengthFt:15,origin:'self'}),appearance(),save(1,'DEX'),damage(2,'fire','3d6','1d6'),ignite()];
  zonePlans['lightning-bolt|'+book]=[
    area({shape:'line',lengthFt:100,widthFt:5,origin:'self'}),appearance(),save(1,'DEX'),damage(2,'lightning','8d6','1d6'),
    ...(!modern?[ignite()]:[])];
  zonePlans['cone-of-cold|'+book]=[
    area({shape:'cone',lengthFt:60,origin:'self'}),appearance(),save(1,'CON'),damage(2,'cold','8d8','1d8'),
    ['freeze','creature killed by spell',{form:'statue',until:'thaws'},[3]]];
  zonePlans['ice-storm|'+book]=[
    area({shape:'cylinder',radiusFt:20,heightFt:40}),appearance(),save(1,'DEX'),
    damage(2,'bludgeoning',modern?'2d10':'2d8',modern?'1d10':'1d8'),damage(2,'cold','4d6'),
    ['terrain','on impact',{difficult:true,until:'end of next caster turn'},[0]]];
  zonePlans['shatter|'+book]=[
    area({shape:'sphere',radiusFt:10,audible:true}),appearance(),
    save(1,'CON','full','half',{disadvantage:modern?'construct':'inorganic creature'}),
    damage(2,'thunder','3d8','1d8'),
    ['object damage','nonmagical objects neither worn nor carried',{basis:'same damage',save:false},[3]]];
  zonePlans['thunderwave|'+book]=[
    area({shape:'cube',sideFt:15,origin:'self',audibleFt:300}),appearance(),save(1,'CON','full and push'),
    damage(2,'thunder','2d8','1d8'),['push','failed save',{awayFt:10},[2]],
    ['push','unsecured objects entirely inside',{awayFt:10,automatic:true},[0]]];
  zonePlans['thunderous-smite|'+book]=[
    ['damage',modern?'immediately after melee weapon or unarmed hit':'first melee weapon hit',
      {extra:'2d6',type:'thunder',audibleFt:300,...(modern&&{perHigherSlot:'1d6'})}],
    ['save','creature struck',{ability:'STR',failure:'push 10 feet away and prone',success:'none'},[0]]];
}
cantrip('sword-burst|TCE',{radiusFt:5,exclude:'self'},'DEX','force');
zonePlans['earth-tremor|XGE']=[
  area({ground:true,rangeFt:10,exclude:'self'}),appearance(),save(1,'DEX','full and prone','none'),
  damage(2,'bludgeoning','1d6','1d6'),
  ['terrain','loose earth or stone',{difficult:true,until:'cleared',manualMinutesPerFiveFootDiameterMin:1},[0]]];
zonePlans['erupting-earth|XGE']=[
  area({shape:'cube',sideFt:20,origin:'visible ground'}),appearance(),save(1,'DEX'),
  damage(2,'bludgeoning','3d12','1d12'),
  ['terrain','ground in area',{difficult:true,until:'cleared',manualMinutesPerFiveFootSquareMin:1},[0]]];
