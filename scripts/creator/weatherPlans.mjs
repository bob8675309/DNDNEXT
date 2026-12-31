// Offline reference cards. Stage previews require manual confirmation of each event.
export const weatherPlans={};
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{weatherPlans[slug+'|'+source]=cards};
  const action=modern?'Magic action':'action';
  add('control-weather',
    ['weather','outdoor casting',{radiusMiles:5,initial:'DM',endOn:modern?'go indoors':'lose clear sky access'}],
    ['adjust','cast or after previous transition completes',{
      step:1,direction:'up or down',allowWindDirection:true,delay:'1d4 times 10 minutes',
      precipitation:['clear','scattered clouds','overcast or fog','rain, snow or hail','severe precipitation'],
      temperature:[modern?'heat wave':'extreme heat','hot','warm','cool','cold',modern?'freezing':'arctic'],
      wind:['calm','moderate','strong','gale','storm']},[0]],
    ['restore','effect ends',{gradual:true},[0]]);
  add('control-water',
    ['select','water within area',{cubeFt:100,water:modern?'any':'freestanding',repeatOrSwitch:action}],
    ['raise','standing water',{maxRiseFt:20,...(!modern&&{spillAshore:true})},[0],'Flood'],
    ['wave','large body of water instead',{heightFt:20,repeat:'next caster turn start while flooding',
      carryVehiclesUpTo:'Huge',chance:{percent:25,when:'wave strikes vehicle up to Huge',outcome:'capsize'}},[0],'Flood'],
    ['trench','separate water',{acrossArea:true,refillRoundsAfterSwitchOrEnd:1},[0],'Part'],
    ['redirect','flowing water',{allowUphill:true,outside:'resume terrain flow'},[0],'Redirect'],
    ['vortex','center of area',{minSquareFtEdge:50,minDepthFt:25,baseWidthFt:5,topMaxWidthFt:50,heightFt:25,
      pullWithinFt:25,pullFt:10,subjects:modern?'creatures in water':'creatures and objects in water'},[0],'Whirlpool'],
    ['save','creature in vortex',{ability:'STR',damage:'2d8 bludgeoning',success:'half',caughtOnFailure:!modern,
      timing:{events:['enter',modern?'end':'start'],limit:'first-entry'}},[5],'Whirlpool'],
    ['swim away','resist current',{check:'STR Athletics vs spell DC',cost:modern?'action':'action if caught',
      ...(!modern&&{disadvantageIfCaught:true})},[5],'Whirlpool'],
    ...(!modern?[['damage','object enters first time per turn or remains each round',{dice:'2d8',type:'bludgeoning'},[5],'Whirlpool']]:[]));
  const storm=[
    {event:'Cloud forms',effects:{save:'CON',failure:'2d6 thunder and deafened',deafenedUntil:modern?'spell ends':'5 minutes'}},
    {event:'Acid rain',effects:{damage:modern?'4d6 acid':'1d6 acid',targets:'creatures and objects below'}},
    {event:'Lightning',effects:{distinctTargets:6,targets:'creatures or objects',save:modern?'DEX for each target':'DEX for creatures',
      damage:'10d6 lightning',success:'half'}},
    {event:'Hail',effects:{damage:'2d6 bludgeoning',targets:'creatures below'}},
    ...Array.from({length:6},()=>({event:'Freezing rain',effects:{
      damage:'1d6 cold',targets:'creatures below',difficultTerrain:true,heavilyObscured:true,
      rangedWeaponAttacks:false,strongWind:true,...(!modern&&{disperseFog:true,severeConcentrationDistraction:true})}}))
  ];
  add('storm-of-vengeance',
    ['cloud','chosen point',{radiusFt:modern?300:360,...(!modern&&{visible:true,maxBelowFt:5000})}],
    ['staged effect','maintain concentration',{progression:storm.map(({event,effects},i)=>({
      event:(i===0?'Cast':modern?'Caster turn '+(i+1)+' start':'Round '+(i+1)+' on caster turn')+' · '+event,effects
    }))},[0]]);
  add('tsunami',
    ['wave','chosen point',{maxLengthFt:300,maxHeightFt:300,thicknessFt:50}],
    ['advance','later caster turns',{start:'carry occupants 50 ft away from caster',laterTargets:'Huge or smaller inside or overtaken',
      maxMovingDamagePerRound:1,turnEndHeightLossFt:50,subsequentDamageLoss:'1d10',endAtZeroHeight:true},[0]],
    ['staged effect','maximum-height example only, stop earlier for a shorter wall',{
      progression:Array.from({length:6},(_,i)=>({
        event:i?'Advance '+i+' while wave remains':'Appearance',
        effects:{save:'STR',damage:(6-i)+'d10 bludgeoning',success:i?'no damage':'half',
          ...(i&&{maxPerRound:1,moveFt:50})}
      }))},[0,1]],
    ['swim','caught in wave',{check:'STR Athletics vs spell DC',failure:'cannot move',exit:'fall to ground'},[0]]);
  add('earthquake',
    ['quake','visible ground',{radiusFt:100,difficultTerrain:true,extras:modern?'caster choice':'DM terrain ruling'}],
    ['save','grounded at cast and caster turn ends',{ability:'DEX',failure:modern?'prone and break concentration':'prone'},[0]],
    ['fissures',modern?'casting turn end':'next caster turn start',{count:'1d6',widthFt:10,depthFt:'1d10 times 10',
      edgeToEdge:true,choose:modern?'caster':'DM',underStructure:modern?'forbidden':'automatic collapse',
      save:'DEX',failure:'fall in',...(modern&&{success:'move with edge'})},[0]],
    ['structural damage',modern?'cast and caster turn end':'cast and caster turn start',{groundContact:true,bludgeoning:50},[0]],
    ['collapse',modern?'structure at zero HP':'structure at zero HP or applicable fissure',{within:'half structure height',save:'DEX',
      damage:modern?'12d6 bludgeoning':'5d6 bludgeoning',failure:'prone and buried',success:'half damage only'},[2,3]],
    ['recovery','burial only',{rules:[{event:'target action',test:'DC 20 STR Athletics'}],dmMayAdjustDC:!modern},[4]],
    ...(!modern?[['save','grounded and concentrating',{ability:'CON',failure:'break concentration'},[0]]]:[]));
  add('otilukes-freezing-sphere',
    ['release','choose delivery',{immediate:'point in range',delayed:{transferable:true,throwFt:40,sling:'normal range',
      maySetDown:true,detonate:'impact or one minute, whichever comes first'}}],
    ['burst','release resolved',{radiusFt:60,save:'CON',damage:'10d6 cold',success:'half',perSlotAboveSix:'1d6'},[0]],
    ['freeze','strike water',{eligible:modern?'body of water':'mostly water liquid excluding creatures',
      squareFtEdge:30,depthIn:6,minutes:1,restrain:'surface swimmers'},[0]],
    ['recovery','ice restraint',{rules:[{event:'target action',test:modern?'STR Athletics vs spell DC':'STR check vs spell DC'}]},[2]]);
}
