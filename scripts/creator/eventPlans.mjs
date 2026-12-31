// Source-keyed draft cards. None grants control, creates a creature or spends resources.
export const eventPlans={};
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{eventPlans[slug+'|'+source]=cards};
  add('clone',
    ['prepare','undisturbed vessel',{subject:modern?'touch creature or cubic inch of flesh':'living creature',
      age:'same or younger',matureDays:120}],
    ['transfer soul','original dies after maturation',{requires:'free and willing soul',retain:['personality','memories','abilities'],
      equipment:false},[0]],
    ['block revival','transfer succeeded',{target:'original remains'},[1]]);
  add('awaken',
    ['target','touch',{eligible:modern?'beast or plant creature INT up to 3, or natural plant':'Huge or smaller beast or plant with absent INT or INT up to 3'}],
    ['modify','eligible',{INT:10,language:'one from caster',naturalPlant:'mobile plant with senses and DM statistics'},[0]],
    ['charm','awakened',{days:30,breakOn:modern?'caster or allies deal damage':'caster or companions cause harm',
      after:'creature chooses attitude'},[1]]);
  add('simulacrum',
    ['copy','beast or humanoid stays in range throughout',{material:'snow or ice',...(modern&&{withinFt:10,touchBoth:true})}],
    ['form','casting completed',{type:'construct',maxHPFactor:0.5,acts:'caster turn',obeys:'caster',levels:false,
      ...(modern?{rest:false,canDuplicate:false}:{equipment:false,regainSlots:false,learn:false})},[0]],
    ['repair','damaged',{gpPerHP:100,requires:modern?'caster long rest within 5 ft':'alchemy laboratory'},[1]],
    ['destroy','zero HP or caster recasts',{revert:'melting snow'},[1]]);
  for(const greater of [false,true]){
    const capacity=greater?{6:{ghoul:3},7:{ghoul:4},8:{ghoul:5,ghastOrWight:2},9:{ghoul:6,ghastOrWight:3,mummy:2}}:
      {baseSlot:3,create:1,renew:4,perExtraSlot:2};
    const command={hours:24,command:'bonus action',withinFt:greater?120:60,
      sharedOrder:true,persistUntilComplete:true,default:modern?'Dodge and avoid harm':'defend against hostiles'};
    add(greater?'create-undead':'animate-dead',
      ['select mode','choose creation or renewal',{nightOnly:greater,capacity,chooseOneForm:greater}],
      ['animate','new subjects',{size:['Small','Medium'],type:'humanoid',distinct:true,
        forms:greater?'corpse to chosen undead':'bones to skeleton, corpse to zombie'},[0],'Create'],
      ['reassert control','previously animated with same spell before expiry',{newCreatures:false},[0],'Renew'],
      ['control','after creation',command,[1],'Create'],
      ['control','after renewal',command,[2],'Renew']);
  }
  add('speak-with-dead',
    ['screen','corpse with mouth',{exclude:modern?'undead at death':'undead',repeatLockDays:10}],
    ['question','animating spirit only',{max:5,knowledge:'in life only',truth:'not assured',restoreSoul:false},[0]]);
  add('bestow-curse',
    ['save','touch',{ability:'WIS',failure:'curse',concentrationThrough:4,
      durationByMinimumSlot:{3:'1 minute',4:'10 minutes',5:'8 hours',7:'24 hours',9:'until dispelled'},
      ...(!modern&&{removeCurse:true,alternate:'DM approval and comparable power'})}],
    ['disadvantage','cursed',{chooseAbility:true,rolls:['checks','saves']},[0],'Ability'],
    ['disadvantage','cursed',{rolls:'attacks against caster'},[0],'Attacks'],
    ['save','start of cursed turn in combat',{ability:'WIS',failure:modern?'forced Dodge':'waste action'},[0],'Action'],
    ['extra damage','caster attack or spell damages target',{dice:'1d8',type:'necrotic'},[0],'Damage']);
  add('geas',
    ['save','visible recipient of verbal order',{ability:'WIS',requires:'understands',failure:'charmed',
      durationByMinimumSlot:{5:'30 days',7:modern?'365 days':'one year',9:'until removed'}}],
    ['damage','direct disobedience while charmed',{dice:'5d10',type:'psychic',maxPerDay:1},[0]],
    ['end','certain death order or removal',{remedies:['remove curse','greater restoration','wish'],...(!modern&&{dismiss:'action'})},[0]]);
  add('alarm',
    ['ward','door, window or area',{cubeFt:20,allowExemptions:true}],
    ['alert','touch or entry',{sound:'bell',seconds:10,radiusFt:60},[0],'Audible'],
    ['alert','touch or entry',{mental:true,withinMiles:1,wakeCaster:true},[0],'Mental']);
  add('magic-mouth',
    ['record','visible object not worn or carried by another',{maxWords:25,maxMinutes:10}],
    ['play','specified sight or sound within 30 ft',{voice:'caster',retainVolume:true,mode:['once','repeat']},[0]]);
  add('sequester',
    ['hide','touch object or willing creature',{invisible:true,block:['divination targeting','scrying',...(modern?['magical detection']:[])]}],
    ['suspend','creature only',{age:false,...(modern?{unconscious:true,needs:[]}:{timeStopped:true})},[0]],
    ['end','damage or optional condition',{conditionOccursOrVisibleWithinMiles:1},[0]]);
  add('delayed-blast-fireball',
    ['place bead','chosen point',{baseDice:12,sides:6,perSlotAboveSeven:1}],
    ['accumulate','caster turn ends while active',{extraDice:1},[0]],
    ['save','touch active bead',{ability:'DEX',failure:'detonate',success:'optional throw up to 40 ft',
      detonateOn:modern?'enter creature space or hit solid object':'strike creature or solid object'},[0]],
    ['detonate','effect ends once',{radiusFt:20,ability:'DEX',type:'fire',failure:'accumulated dice',success:'half',
      ignite:'unattended flammables',...(!modern&&{aroundCorners:true,damageObjects:true})},[1,2]]);
  add('time-stop',
    ['extra turns','caster only',{dice:'1d4',add:1,othersFrozen:true}],
    ['end','affect another creature or its carried or worn object, or exceed displacement',{maxFtFromOrigin:1000},[0]]);
  add('haste',
    ['enhance','visible willing creature',{speedFactor:2,ACBonus:2,advantage:'DEX saves'}],
    ['additional action','each turn',{choose:[modern?'one attack':'one weapon attack','Dash','Disengage','Hide',modern?'Utilize':'Use an Object']},[0]],
    ['lethargy','effect ends',{until:'through next turn',apply:modern?'incapacitated and speed zero':'no movement or actions'},[0]]);
  add('blink',
    ['roll','caster turn ends',{die:modern?'d6':'d20',minimum:modern?4:11,alreadyEthereal:modern?'end':'casting fails'}],
    ['shift','qualifying roll',{plane:'Ethereal',sightFt:60,interaction:'same plane only'},[0]],
    ['return','next turn starts or effect ends while shifted',{visibleFreeFt:10,fallback:'nearest free',
      ...(!modern&&{ties:'random',dismiss:'action'})},[1]]);
  add('blight',
    ['save','visible creature',{ability:'CON',...(modern?{plantCreature:'auto fail'}:
      {exclude:['undead','construct'],plantCreatureOrMagicalPlant:'disadvantage and maximum damage'})},[],'Creature'],
    ['damage','resolve save',{dice:'8d8',type:'necrotic',perSlotAboveFour:'1d8',success:'half'},[0],'Creature'],
    ['wither','nonmagical plant object',{dies:true,save:false},[],'Plant object']);
}
for(const source of ['XGE','XPHB'])eventPlans['toll-the-dead|'+source]=[
  ['save','visible creature',{ability:'WIS',...(source==='XPHB'&&{audibleFt:10})}],
  ['damage','failed save',{type:'necrotic',fullHP:'1d8',missingHP:'1d12',addDieAtLevels:[5,11,17]},[0]]
];

const remedies=['greater restoration','heal','wish'];
Object.assign(eventPlans,{
  'feeblemind|PHB':[
    ['damage','visible creature',{type:'psychic',dice:'4d6'}],
    ['save','after damage',{ability:'INT',failure:{INT:1,CHA:1,block:['casting','item activation','language','communication'],recognizeFriends:true}},[0]],
    ['end','repeat INT save success or remedy',{optionalEveryDays:30,remedies},[1]]
  ],
  'befuddlement|XPHB':[
    ['save','visible creature',{ability:'INT'}],
    ['damage','resolve save',{type:'psychic',dice:'10d12',success:'half'},[0]],
    ['prevent','failure only',{block:['casting','Magic action'],repeatSaveDays:30,endOnSuccess:true,remedies},[0]]
  ],
  'death-armor|FRHOF':[
    ['advantage','touched creature',{roll:'death saves'}],
    ['retaliate','melee hit within 5 ft',{target:'attacker',dice:'2d4',type:'necrotic',maxPerTurn:1},[0]]
  ],
  'creeping-death|GRIMHOLLOWPG24':[
    ['spend','fail if insufficient',{hitDice:8,threshold:'total rolled'}],
    ['death gate','HP reduced to threshold or below',{immediate:true},[0]],
    ['raise threshold','bonus action',{ability:'CON',dice:'2d6',success:'half increase',
      successesToEnd:3,consecutive:false,successRounding:'down',order:['increase threshold','count success','end at threshold'],
      deathCheck:'only on HP reduction while active'},[0,1]]
  ],
  'bloodletter|GRIMHOLLOWPG24':[
    ['imbue','touch nonmagical weapon',{firstHitOnly:true}],
    ['save','first creature hit',{ability:'CON',failure:'wound',maxWounds:1},[0]],
    ['damage','wounded target turn starts',{dice:'2d6',type:'necrotic',perSlotAboveTwo:'1d6',endOn:'healing received'},[1]]
  ],
  'creeping-touch|GRIMHOLLOWPG24':[
    ['transform','detach hand',{form:'spider',telepathyFt:100}],
    ['share senses','Magic action',{suspendOwn:true,until:'next turn start'},[0]],
    ['recall','bonus action',{onArrival:'reattach and end'},[0]],
    ['restore hand','killed or absent at expiry',{damage:'1d6 psychic'},[0]]
  ],
  'melting-curse|GRIMHOLLOWPG24':[
    ['save','creature and visible worn or held metal item',{ability:'DEX',advantage:'magic item'}],
    ['melt','failure',{damage:'5d8 fire',perSlotAboveSix:'1d8',then:'drop and reset'},[0]],
    ['melt','same creature touches item again',{damage:'5d8 fire',perSlotAboveSix:'1d8',reset:'contact or effect ends'},[0]]
  ],
  'little-death|GRIMHOLLOWPG24':[
    ['die','caster',{hp:0,secretHours:'1d8'}],
    ['transform','next turn starts at body',{form:'ghost',retain:['HP','Hit Dice','INT','WIS','CHA','languages'],
      addProficiency:['attacks','ability DC'],hpChoices:['before casting','maximum','DM'],startHP:'before casting',snapshot:'remaining HP immediately before spell reduces HP to zero'},[0]],
    ['resolve','duration, zero ghost HP or Magic action',{componentOnBody:'revive at half maximum HP',absent:'die'},[1],'Viable body'],
    ['persist','body destroyed or nonviable',{until:'revival effect on body'},[1],'Ruined body']
  ],
  'soul-cage|XGE':[
    ['capture','humanoid dies',{blockRevival:true,sharedUses:6,release:['sixth use','cage destroyed','expiry']}],
    ['heal','bonus action',{dice:'2d8',recipient:'self'},[0],'Life'],
    ['question','no action',{truthful:true,knowledge:'in life only',telepathic:true},[0],'Query'],
    ['advantage','bonus action',{next:'attack, check or save',expires:'next turn start'},[0],'Experience'],
    ['sensor','action',{place:'previously seen on current plane',invisible:true,concentrationMinutes:10,senses:['sight','hearing']},[0],'Sight']
  ]
});
