// Reference plans only. No creature, payment or initiative mutations.
export const controlPlans={};
const vacant='visible vacant space';
const circle=['ward','optional at cast',{covers:'caster space',until:'spell ends',consumeBloodAtEnd:true,
  prevents:'summoned demons crossing or harming circle or targeting occupants'},[0],'Circle'];
controlPlans['summon-lesser-demons|XGE']=[
  ['summon',vacant,{roll:'DM review missing roll bands',countByMaxCR:{1:2,0.5:4,0.25:8},choice:'DM',
    multipliers:{6:2,7:2,8:3,9:3},initiative:'group',vanish:'zero HP or end'}],
  ['pursue','hostile to all',{attack:'nearest non-demons'},[0]],circle];
controlPlans['summon-greater-demon|XGE']=[
  ['summon',vacant,{maxCR:5,eachSlotAbove4:1,initiative:'own',vanish:'zero HP or end unless lingering'}],
  ['command','cast and subsequent caster turns',{cost:'none',verbal:true,for:'next turn',idle:'attack attackers in reach'},[0]],
  ['save','each demon turn end while controlled',{ability:'CHA',trueName:'disadvantage',failure:'keep control',
    success:'lose control for duration, pursue and attack nearest non-demons'},[1]],
  ['linger','early concentration end while uncontrolled and alive',{rounds:'1d6'},[2],'Break control'],circle];
controlPlans['infernal-calling|XGE']=[
  ['summon',vacant,{maxCR:6,eachSlotAbove5:1,initiative:'own',controller:'DM',attitude:'unfriendly',vanish:'zero HP or end unless lingering'}],
  ['order','each caster turn',{cost:'none',verbal:true,automatic:'aligned with desires',onCompliance:'complete and report'},[0]],
  ['contest','otherwise without talisman',{caster:'CHA deception, intimidation or persuasion',against:'WIS insight',
    trueName:'caster advantage',failure:'command immunity for duration, voluntary service possible'},[1],'Contest'],
  ['linger','early concentration end while immune and alive',{minutes:'3d6',autonomous:true},[2],'Contest'],
  ['compel','individual talisman',{specificDevil:true,extraCR:1,check:false},[0],'Talisman']];
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  controlPlans['planar-binding|'+source]=[
    ['check','in range throughout cast',{types:['celestial','elemental','fey','fiend']}],
    ['save','cast complete',{ability:'CHA',failure:'bound',durationBySlot:{6:'10 days',7:'30 days',8:'180 days',9:modern?'366 days':'year and day'}},[0]],
    ['bind','failed save',{extendCreatingSpell:'match duration',hostile:'twist orders'},[1]],
    ['report','early completion',{samePlane:'return to caster',otherPlane:'wait at binding site until end'},[2]]];
  controlPlans['planar-ally|'+source]=[
    ['request','known higher power',{space:'vacant',types:['celestial','elemental','fiend'],namedRequest:'DM decides',compelled:false}],
    ['negotiate','communication possible',{suggestedGP:{minute:100,hour:1000,day:10000},maxDays:10,
      adjust:'DM by risk and ethos, alternate payment possible',...(modern?{}:{joinsGroup:'full XP share'})},[0]],
    ['depart','no deal immediately, otherwise completion or expiry',{to:'home plane',report:'after service if possible'},[1]]];
}
for(const reaper of [true,false]){
  controlPlans[reaper?'spirit-of-death|BMT':'homunculus-servant|EFA']=[
    ['summon',reaper?vacant:'vacant space',{ally:true,level:'slot',...(reaper?
      {stats:'reaper spirit',vanish:'zero HP or end'}:{stats:'homunculus servant',replaceExisting:true})}],
    ['command','shared initiative immediately after caster',{cost:'none',...(reaper?{verbal:true}:{}),idle:'Dodge and avoid danger'},[0]]];
}
controlPlans['deryans-helpful-homunculi|FRHOF']=[
  ['spirits','for duration',{intangible:true,invulnerable:true,proficiencies:['Arcana','casting artisan tools']}],
  ['assist','caster crafting item',{assistantCount:1,timeMultiplier:0.5},[0]]];
controlPlans['create-homunculus|XGE']=[
  ['gate','fail if one lives',{limit:1}],
  ['cost','cast',{damage:'2d4 piercing',reducible:false},[0]],
  ['construct','touch components',{diesWithCaster:true},[1]],
  ['transfer','long rest end on same plane',{optional:true,maxHitDiceFraction:0.5,perDie:'roll + CON',
    caster:'reduce maximum',casterFloor:1,recipient:'increase maximum and current HP'},[2]],
  ['restore','next long rest end or construct death',{otherRemoval:false},[3]]];
controlPlans['create-magen|IDROTF']=[
  ['construct','transform prepared doll',{type:'caster choice',obeys:true}],
  ['reduce maximum HP','appearance',{target:'caster',amount:'CR',minimum:1,restore:'Wish only'},[0]]];
const order=(rangeFt,idle='self defense',persistent=true)=>['command','mental',{
  rangeFt,cost:'bonus action',sameOrder:true,idle,...(persistent?{options:'next action and movement or general task',continueUntilComplete:true}:{})},[0]];
const revert=['revert','zero HP',{overflow:'original object'},[0]];
controlPlans['tiny-servant|XGE']=[
  ['animate','touch unattached Tiny mundane object not carried by another',{count:1,eachSlotAbove3:2,stats:'Tiny Servant',until:'zero HP or end'}],
  order(120),revert];
controlPlans['animate-objects|PHB']=[
  ['animate','mundane, unworn and uncarried through Huge',{budget:10,cost:{tiny:1,small:1,medium:2,large:4,huge:8},eachSlotAbove5:2,
    stats:'size table',blindsightFt:30,blindBeyond:true,speedFt:30,attachedSpeedFt:0,withoutLimbs:'fly and hover if free',until:'zero HP or end'}],
  order(500),revert,
  ['slam','attack order',{count:1,reachFt:5,attack:'size table',damage:'bludgeoning or DM piercing/slashing'},[1]]];
controlPlans['animate-objects|XPHB']=[
  ['animate','mundane, unworn, uncarried, unfixed through Huge',{budget:'casting modifier',cost:{throughMedium:1,large:2,huge:3},
    stats:'Animated Object',initiative:'shared immediately after caster',until:'zero HP or end'}],
  order(500,'Dodge and avoid harm',false),revert,
  ['scale','slam per slot above 5',{throughMedium:'1d4',large:'1d6',huge:'1d12'},[0]]];
controlPlans['danse-macabre|XGE']=[
  ['animate','visible Small or Medium corpses',{max:5,eachSlotAbove5:2,choice:['zombie','skeleton'],attackAndDamageBonus:'casting modifier'}],
  order(60),['revert','end',{inanimate:true},[0]]];
for(const greater of [true,false]){
  controlPlans[(greater?'greater-animate-dead':'undead-enthrallment')+'|GRIMHOLLOWPG24']=[
    ['animate','corpses in range',greater?{max:5,maxCR:2,eachSlotAbove5:1}:{count:1,maxCR:3,corpses:'GM by size',controlCap:4}],
    greater?order(120):order(60,'Dodge'),
    ['expire','unless renewed or permanent',{controlHours:24,stopOrders:true},[0]],
    ['renew','recast before expiry instead of animating',{ownOnly:true,hours:24,max:greater?4:1,
      ...(greater?{waivePricedComponents:true}:{permanentAfterMaintainedDays:30})},[2],'Renew']];
}
