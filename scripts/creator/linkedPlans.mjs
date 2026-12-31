// Each optional fourth field lists prerequisite card indexes in this printing.
// They support authoring warnings only. No automatic imports or rule grants.
export const linkedPlans = {};
function plan(key, ...cards) {
  if (Object.hasOwn(linkedPlans,key)) throw Error('Duplicate plan '+key);
  linkedPlans[key] = cards;
}

function spirit(key,block,forms) {
  plan(key,
    ['summon','visible unoccupied space in range',{block,forms,level:'slot',attitude:'ally'}],
    ['initiative','manifest',{count:'controller',turn:'immediately after controller'},[0]],
    ['command','summon turn',{verbal:true,actionCost:0,fallback:'Dodge and move away from danger'},[0,1]],
    ['dismiss','summon at zero HP or effect ends',{},[0]]);
}
for (const book of ['TCE','XPHB']) {
  const summon = (name,block,forms)=>spirit('summon-'+name+'|'+book,block+' Spirit',forms);
  summon('aberration','Aberrant',book==='TCE'?['beholderkin','slaad','star spawn']:['beholderkin','mind flayer','slaad']);
  summon('beast','Bestial',['air','land','water']);
  summon('celestial','Celestial',['avenger','defender']);
  summon('construct','Construct',['clay','metal','stone']);
  summon('elemental','Elemental',['air','earth','fire','water']);
  summon('fey','Fey',['fuming','mirthful','tricksy']);
  summon('fiend','Fiendish',['demon','devil','yugoloth']);
  summon('undead','Undead',['ghostly','putrid','skeletal']);
}
spirit('summon-dragon|XPHB','Draconic Spirit',[]);
spirit('summon-draconic-spirit|FTD','Draconic Spirit',['chromatic','gem','metallic']);
spirit('summon-shadowspawn|TCE','Shadow Spirit',['fury','despair','fear']);
spirit('summon-plant|GRIMHOLLOWPG24','Plant Spirit',['blooming','oaken','thorny']);
spirit('summon-sea-spirit|GRIMHOLLOWPG24','Sea Serpent Spirit',['enormous mouth','glowing lantern','scaled wings']);
spirit('giant-insect|XPHB','Giant Insect',['centipede','spider','wasp']);

for (const book of ['PHB','XPHB']) {
  const modern = book==='XPHB';
  const add = (name,...cards)=>plan(name+'|'+book,...cards);
  const exclude = modern?[]:['undead','construct'];
  const cleanse = modern?['blinded','deafened','poisoned']:['blinded','deafened','diseases'];
  add('aura-of-life',
    ['area','moves with bearer',{radiusFt:30,eligible:modern?'self and allies':'nonhostile including self'}],
    ['resist','inside',{type:'necrotic',lockMaxHPReduction:true},[0]],
    ['heal','starts turn inside at zero HP',{target:modern?'ally':'living nonhostile',flat:1},[0]]);
  add('armor-of-agathys',
    ['temporary HP','self',{flat:5,perHigherSlot:5}],
    ['retaliate','melee hit against bearer',{type:'cold',flat:5,perHigherSlot:5,requiresPool:modern?'any':'this source'},[0]],
    ['expire',modern?'no temporary HP remains':'duration ends',{removeSourcePool:!modern},[0]]);
  add('heal',
    ['heal','visible creature',{flat:70,perHigherSlot:10,exclude}],
    ['cleanse','same eligible creature',{remove:cleanse},[0]]);
  add('mass-heal',
    ['allocate','visible creatures',{pool:700,resource:'healing',exclude}],
    ['heal','per allocation',{amount:'allocated share'},[0]],
    ['cleanse','each healed recipient',{remove:cleanse},[1]]);
  add('power-word-heal',
    ['heal',modern?'one visible creature':'touch',{amount:'full',exclude}],
    ['cleanse','same eligible target',{remove:['charmed','frightened','paralyzed','stunned',...(modern?['poisoned']:[])]},[0]],
    ['stand','if prone',{cost:'reaction',optional:true},[0]]);
  add('power-word-kill',
    ['threshold','visible creature',{hpAtMost:100}],
    ['instant death','at or below threshold',{damage:false},[0]],
    ...(modern?[['damage','above threshold',{type:'psychic',dice:'12d12'},[0]]]:[]));
  add('power-word-stun',
    ['threshold','visible creature',{hpAtMost:150}],
    ['condition','at or below threshold',{condition:'stunned'},[0]],
    ['save','each stunned target turn end',{ability:'CON',success:'end stun'},[1]],
    ...(modern?[['speed','above threshold',{ft:0,until:'next own turn starts'},[0]]]:[]));
  for (const hex of [true,false]) {
    add(hex?'hex':'hunters-mark',
      ['mark','visible creature',{hoursByMinimumSlot:hex&&modern?{1:1,2:4,3:8,5:24}:{1:1,3:8,5:24}}],
      ['damage',!hex&&!modern?'weapon hit on marked target':'attack hit on marked target',
        {dice:'1d6',type:hex?'necrotic':modern?'force':'triggering weapon damage type'},[0]],
      hex?['disadvantage','marked target ability checks',{ability:'choose at cast'},[0]]:
        ['advantage','locate marked target',{checks:['WIS perception','WIS survival']},[0]],
      ['retarget','marked creature reaches zero HP',{cost:'bonus action',laterTurnRequired:hex||!modern,optional:true,
        ...(modern&&!hex&&{newTarget:'visible creature within range'})},[0]],
      ...(hex&&!modern?[['expire','Remove Curse on target',{},[0]]]:[]));
  }
  add('banishing-smite',
    ['damage',modern?'immediately after melee weapon or unarmed hit':'next weapon hit',{dice:'5d10',type:'force'}],
    ['threshold','after attack damage',{hpAtMost:50},[0]],
    ...(modern?[['save','threshold met',{ability:'CHA',failure:'banish'},[1]]]:
      [['banish','threshold met and foreign native',{destination:'home plane'},[1]]]),
    ['banish',modern?'failed save':'threshold met and local native',{destination:'demiplane',condition:'incapacitated'},[modern?2:1]],
    ['return','demiplane effect ends',{placement:'original or nearest free space'},[3]]);
  add('disintegrate',
    ['select','visible target',{options:['creature','nonmagical object','force creation']}],
    ['save','creature only',{ability:'DEX',success:'none'},[0]],
    ['damage','failed save',{dice:'10d6',flat:40,type:'force',perHigherSlot:'3d6'},[1]],
    ['disintegrate',modern?'damage reduces to zero HP':'damage leaves zero HP',
      {include:'nonmagical worn and carried gear',revival:['true resurrection','wish']},[2]],
    ['disintegrate','eligible noncreature',{throughLarge:'whole',hugeOrLargerCubeFt:10},[0]]);
}

plan('power-word-fortify|XPHB',
  ['allocate','visible recipients',{maxTargets:6,pool:120}],
  ['temporary HP','per recipient',{amount:'allocated share'},[0]]);
plan('power-word-pain|XGE',
  ['threshold','visible creature without charm immunity',{hpAtMost:100}],
  ['speed','threshold met',{maxFt:10},[0]],
  ['disadvantage','threshold met',{on:'attacks, checks and saves except CON saves'},[0]],
  ['save','attempt to cast while affected',{ability:'CON',failure:'waste cast'},[0]],
  ['save','affected turn end',{ability:'CON',optional:true,success:'end pain'},[0]]);
plan('power-word-maim|GRIMHOLLOWPG24',
  ['threshold','target creature',{hpAtMost:125}],
  ['damage','at or below threshold',{dice:'8d10',type:'necrotic'},[0]],
  ['condition','at or below threshold',{condition:'prone'},[0]],
  ['save','each affected turn end',{ability:'CON',success:'end condition'},[2]],
  ['speed','above threshold',{ft:0,until:'next own turn starts'},[0]]);
plan('spare-the-dying|PHB',
  ['stabilize','touch living target at zero HP',{exclude:['undead','construct']}]);
plan('false-life|PHB',
  ['temporary HP','self',{dice:'1d4',flat:4,perHigherSlot:5,removeOnEnd:true}]);
plan('heroism|PHB',
  ['immunity','willing touched creature',{condition:'frightened',extraTargetsPerSlot:1}],
  ['temporary HP','each target turn starts',{amount:'casting modifier',removeOnEnd:true},[0]]);
plan('warding-bond|PHB',
  ['link','willing touched creature',{maxFt:60}],
  ['modify defense','linked target',{ac:1,saves:1,resistance:'all damage'},[0]],
  ['copy damage','target takes damage',{to:'originator',factor:1,copy:{route:'target to originator',basis:'damage taken',guard:'once per link per event chain'}},[0]],
  ['expire','originator zero HP, link range exceeded, recast on either or action dismissal',{},[0]]);
plan('tether-essence|EGW',
  ['save','two visible creatures',{ability:'CON',voluntaryFailure:true,disadvantageWithinFt:30}],
  ['link','both fail',{rangeAfterLink:'unbounded'},[0]],
  ['copy damage','either takes damage',{factor:1,to:'other',copy:{route:'either',basis:'damage taken',guard:'once per link per event chain'}},[1]],
  ['copy healing','either restores HP',{factor:1,to:'other',copy:{route:'either',basis:'HP restored',guard:'once per link per event chain'}},[1]],
  ['expire','either reaches zero HP or effect ends on either',{endBoth:true},[1]]);
plan('motivational-speech|AI',
  ['temporary HP','hearing recipients',{maxTargets:5,flat:5,perHigherSlot:5}],
  ['advantage','while affected',{on:'WIS saves'},[0]],
  ['advantage','hit by attack',{on:'next attack roll'},[0]],
  ['expire','source pool depleted',{scope:'individual'},[0]]);
plan('negative-energy-flood|XGE',
  ['select','visible creature',{branch:'undead or other'}],
  ['temporary HP','undead only',{dice:'5d12',factor:0.5},[0]],
  ['save','other only',{ability:'CON',success:'half',failure:'full'},[0]],
  ['damage','save result',{type:'necrotic',dice:'5d12'},[2]],
  ['summon','killed by damage, next own turn starts',{block:'zombie',pursue:'nearest visible creature'},[3]]);

const grim = (slug,...steps)=>plan(slug+'|GRIMHOLLOWPG24',...steps);
function paid(slug,count,scale,...steps) {
  grim(slug,['reserve dice','activation',{pool:'HP dice',spend:count,perHigherSlot:scale,insufficient:'fail'}],...steps);
}
grim('arcane-aegis',
  ['temporary HP','self',{dice:'2d10',perHigherSlot:'2d10'}],
  ['retaliate','melee hit against bearer',{type:'force',amount:'temporary HP lost to hit'},[0]],
  ['expire','no temporary HP remains',{},[0]]);
grim('thorn-armor',
  ['temporary HP','willing target',{dice:'3d6',perHigherSlot:'2d6'}],
  ['retaliate','melee attack roll hits bearer',{type:'piercing',amount:'temporary HP lost to hit'},[0]],
  ['expire','this source pool depleted',{},[0]]);
grim('shared-judgement',
  ['damage','reduce undead to zero HP on own turn',{target:'visible creature',maxFt:60,optional:true,limit:1,
    cost:'none',type:'radiant',dice:'5d6',perHigherSlot:'1d6'}]);
grim('vampiric-claws',
  ['replace strike','claw unarmed damage',{dice:'1d6',type:'slashing',attackAndDamageStat:'casting'}],
  ['temporary HP','each damaging unarmed strike',{amount:'casting modifier',removeOnEnd:true}]);
grim('fleshcrawl',
  ['save','visible creature',{ability:'CON',success:'half only',failure:'full and summon'}],
  ['damage','save result',{type:'necrotic',dice:'8d10'},[0]],
  ['summon','failed save',{block:'Fleshling Construct',level:'slot',attitude:'ally'},[0]],
  ['command','immediately after controller on shared initiative',{verbal:true,actionCost:0,fallback:'Dodge and avoid danger'},[2]],
  ['dismiss','summon reaches zero HP or effect ends',{},[2]]);
paid('blood-rush',1,'optional +1',
  ['heal','self',{basis:'spent HP dice',rolls:2,combine:'sum',add:'casting modifier once'},[0]]);
paid('blood-wisp',2,'optional +1',
  ['summon','orbit self',{hp:'spent dice + casting modifier',ac:'10 + casting modifier',saves:'caster'},[0]],
  ['reroll','each spell damage roll',{optional:true,count:1,keep:'new'},[1]],
  ['damage','reroll used',{target:'wisp',amount:'replacement result'},[2]],
  ['expire','wisp at zero HP',{},[1]]);
paid('blood-tide',6,'optional +1',
  ['area','from caster',{shape:'line',lengthFt:100,widthFt:10}],
  ['save','each creature in line',{ability:'DEX',success:'half only',failure:'full and push and prone'},[1]],
  ['push','failed save',{ft:100,direction:'along line',condition:'prone'},[2]],
  ['damage','save result',{type:'bludgeoning',amount:'spent dice + casting modifier'},[0,2]]);
paid('bloodbane-rune',1,1,
  ['mark','weapon',{concentrationMinutesByMinSlot:{2:10,3:60}}],
  ['alert','wielded near undead',{maxFt:30},[1]],
  ['damage','marked weapon damages undead',{limit:'once per turn',type:'radiant',amount:'roll spent dice'},[0,1]]);
paid('boil-blood',1,0,
  ['damage','willing target',{type:'fire',amount:'roll spent dice'},[0]],
  ['remove condition','after damage',{condition:'poisoned'},[1]]);
paid('circle-of-scarlet',4,0,
  ['area','chosen point',{shape:'cylinder',radiusFt:20,heightFt:100}],
  ['save','each creature inside',{ability:'CON',success:'half',failure:'full'},[1]],
  ['damage','save result',{type:'necrotic',amount:'spent dice + casting modifier'},[0,2]],
  ['temporary HP','caster',{perFailedSave:10,grant:'one pool per cast',existing:'keep or replace'},[2]]);
paid('consumption',1,0,
  ['damage','chosen creature',{type:'necrotic',amount:'roll spent dice',extraTargetsPerSlot:1},[0]],
  ['save','each target turn end',{ability:'CON',failure:'repeat original damage',success:'end effect',
    expiryChoices:['target','spell'],expiry:'target'},[1]]);
paid('crimson-lash',1,0,
  ['create weapon','in hand',{category:'simple',proficient:true,properties:['L','F','R'],statChoice:'casting',
    type:'necrotic',die:'spent die size',attacksByMinSlot:{3:2,5:3}},[0]],
  ['modify HP','each weapon damage event',{reduceMaximumBy:'actual damage taken'},[1]]);
paid('dark-sacrament',4,0,
  ['attack','using component',{mode:'melee spell',maxFt:5}],
  ['damage','hit',{amount:'spent dice + 4d8',perHigherSlot:'1d8',type:'necrotic'},[0,1]],
  ['instant death','this damage reduces target to zero HP',{},[2]],
  ['choose blessing','on kill',{options:['advantage on all saves','size +1, temporary HP max(1,CON modifier) each turn start and +1d4 weapon damage','proficiency +2']},[3]],
  ['damage','radiant damage received during blessing',{extra:'1d4',type:'radiant',triggerType:'radiant',apply:'once within triggering damage'},[4]],
  ['expire','blessing reaches ten minutes or bearer reaches zero HP',{},[4]]);
paid('extract-iron',3,'optional +1',
  ['create material','roll spent dice',{material:'iron',lb:'sum'},[0]],
  ['fabricate','from created iron',{weightLimit:'total created lb',magical:false,quality:'poor functional'},[1]]);
paid('heartseeker',6,0,
  ['attack','chosen creature',{mode:'ranged spell'}],
  ['damage','hit',{amount:'roll spent dice',type:'piercing'},[0,1]],
  ['critical','lodged arrow',{on:'first successful attack after target turn ends each round'},[1]],
  ['save','target turn end',{ability:'CON',failure:'continue',success:'3d8 necrotic then end'},[2]]);
paid('mortality',5,0,
  ['save','aberration, celestial, elemental, fey or fiend',{ability:'CHA',success:'none'}],
  ['modify HP','failed save',{subtractFromCurrentAndMax:'same spent dice total'},[0,1]],
  ['transform','failed save',{type:'humanoid',remove:'all damage resistance and immunity'},[1]],
  ['damage','affected target takes damage',{extra:'1d4',type:'necrotic',triggerType:'any',apply:'once within triggering damage'},[3]],
  ['instant death','affected creature reaches zero HP',{changes:'permanent',reverse:'revival and curse removal'},[3]]);
paid('reanimate',3,0,
  ['revive','touch corpse',{maxMinutesDead:10,hp:1,exclude:'old age',restoreParts:false,consumedMaterialGP:300},[0]],
  ['temporary HP','revival',{amount:'roll spent dice'},[0,1]],
  ['decay','each target turn start',{sourcePoolLoss:1},[2]],
  ['roll bonus','source pool remains',{d20:2},[2]],
  ['exhaustion','source pool depleted',{levels:1},[2]]);
paid('sanguine-poppet',3,'optional +1',
  ['animate','material component',{ac:'10 + proficiency + casting modifier',hp:30,extraHoursPerSlot:1}],
  ['command','bonus action',{moveFt:30,senses:'sight and hearing until next own turn starts'},[1]],
  ['expire','poppet at zero HP or farther than one mile',{},[1]],
  ['detonate','Magic action ends effect',{radiusFt:30,origin:'poppet'},[1]],
  ['save','each creature in sphere',{ability:'DEX',failure:'full',success:'half'},[4]],
  ['damage','save result',{amount:'roll spent dice',type:'necrotic'},[0,5]]);
paid('sense-lifeblood',2,0,
  ['detect','visible creatures',{exclude:'exhaustion immune',show:'kinship and HP band',concentrationHoursByMinSlot:{3:1,5:8}}],
  ['damage','own attack hits bloodied eligible target',{limit:'once on own turn',optional:true,type:'necrotic',amount:'roll spent dice'},[0,1]]);
paid('shroud-blood',1,0,
  ['advantage','self or willing creature within 30 feet',{on:'DEX stealth',extraTargetsPerSlot:1}],
  ['condition','loses invisibility',{cost:'reaction',optional:true,condition:'invisible',rounds:'spent dice count',
    onLoss:'any source including this spell',requiresActiveSpell:true,limit:'one offer per loss'},[0,1]],
  ['expire','after attack roll, damage dealt or cast',{scope:'invisibility',endsParent:false},[2]]);
paid('splattering-smite',5,0,
  ['heal','melee weapon or unarmed hit on own turn',{target:'self',limit:'once per own turn',amount:'roll spent dice'},[0]]);
paid('vibrating-humors',1,1,
  ['save','visible creature within 30 feet',{ability:'CON',success:'none'}],
  ['damage','failed save',{type:'thunder',amount:'roll spent dice'},[0,1]],
  ['disadvantage','failed save',{on:'DEX stealth'},[1]],
  ['save','affected turn end',{ability:'CON',success:'end effect'},[3]]);
paid('wilting-smite',2,0,
  ['suppress','struck creature',{remove:'all damage resistances',until:'next own turn starts'}],
  ['damage','same strike',{extra:'roll spent dice',type:'necrotic'},[0,1]]);
