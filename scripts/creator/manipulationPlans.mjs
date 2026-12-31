// Remote effects are authoring references only. Range and collision are manual.
export const manipulationPlans={};
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const add=(slug,...cards)=>{manipulationPlans[slug+'|'+edition]=cards};
  const action=modern?'Magic action':'action';
  const oppose=modern?{save:'STR',on:'failure'}:{contest:'casting ability vs STR',on:'caster wins'};
  add('telekinesis',
    ['focus','cast or later '+action,{visible:true,targets:1,releaseOnSwitch:true,moveFt:30,withinRange:true}],
    ['lift','Huge or smaller creature',{...oppose,restrainedUntil:'end of next caster turn',suspendIfLifted:true},[0],'Creature'],
    ['maintain','repeat resolution on same creature',{cost:action,...(modern?{fallUnless:'renewed by failed save'}:{})},[1],'Creature'],
    ['manipulate','object',{...(modern?{maxSize:'Huge'}:{maxLb:1000}),fineControl:true,unattended:'automatic'},[0],'Object'],
    ['disarm','worn or carried object',{...oppose,against:'carrier',detachBeforeMovement:true},[3],'Object']);
  add('mage-hand',
    ['hand','chosen point',{vanishBeyondFt:30,vanishOnRecast:true,...(modern?{}:{dismiss:'action'})}],
    ['handle',modern?'on cast or later Magic action':'action',{canAttack:false,activateMagicItems:false,maxLb:10,
      tasks:['manipulate','open unlocked','stow or retrieve in open container','pour vial']},[0]],
    ['move',modern?'during later Magic action':'each use',{maxFt:30},[1]]);
  add('bigbys-hand',
    ['hand','visible vacant space',{object:true,size:'Large',blocksSpace:false,ac:20,hp:'caster maximum',endAtZero:true,
      ...(modern?{}:{str:26,dex:10})}],
    ['direct','cast or later bonus action',{moveBeforeChoiceFt:60,choose:1},[0]],
    ['attack','target within 5 ft',{attack:'melee spell',force:modern?'5d8':'4d8',eachSlotAbove5:'2d8'},[1],'Fist'],
    ['push','creature within 5 ft',{...(modern?{maxSize:'Huge',save:'STR',on:'failure'}:
      {contest:'hand STR vs Athletics',advantageThrough:'Medium',on:'hand wins'}),
      maxFt:'5 + 5 times casting modifier',handFollowsWithinFt:5},[1],'Push'],
    ['grapple','Huge or smaller creature within 5 ft',modern?{save:'DEX',on:'failure',escapeDC:'spell save DC'}:
      {check:'grapple with hand STR',advantageThrough:'Medium'},[1],'Grasp'],
    ['crush','while grappling',{cost:'bonus action',bludgeoning:modern?'4d6':'2d6',add:'casting modifier',eachSlotAbove5:'2d6'},[4],'Grasp'],
    ['half cover','interpose',modern?{against:'originating in or passing through hand',terrain:'difficult for enemies'}:
      {against:'one chosen creature',followUntil:'new command',blockThroughStr:26,stronger:'difficult terrain toward caster'},[1],'Interpose']);
  add('tensers-floating-disk',
    ['disk','visible vacant space',{diameterFt:3,thicknessIn:1,heightFt:3}],
    ['follow','caster beyond 20 ft',{stopWithinFt:20,allowStairs:true,blockElevationChangeAtFt:10},[0]],
    ['expire','overload or separation',{maxLb:500,maxSeparationFt:100,dropOnOverload:true},[0]]);
}
manipulationPlans['catapult|XGE']=[
  ['launch','unworn uncarried object',{minLb:1,maxLb:5,extraLbPerSlotAbove1:5,straightFt:90,stopOnSolid:true,then:'fall'}],
  ['save','creature in trajectory',{ability:'DEX',failure:'impact and stop',success:'continue'},[0]],
  ['damage','solid impact or failed save',{both:'projectile and struck target',bludgeoning:'3d8',eachSlotAbove1:'1d8'},[0,1]]];
manipulationPlans['lightning-lure|TCE']=[
  ['save','one visible creature',{withinFt:15,ability:'STR'}],
  ['pull','failure',{towardCasterFt:10,straight:true},[0]],
  ['damage','after pull within 5 ft',{lightning:'1d8',extraD8AtLevels:[5,11,17]},[1]]];
