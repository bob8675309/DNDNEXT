// Shared pools belong to the source. No live resources are spent here.
export const reservePlans={};
const add=(slug,...cards)=>{reservePlans[slug+'|FRHOF']=cards};
const elemental=['acid','cold','fire','lightning','thunder'];
add('alustriels-mooncloak',
  ['emanation','caster and allies inside',{dimFt:20,halfCover:true,resist:['cold','lightning','radiant']}],
  ['replace','caster fails save to avoid or end fear, grapple or restraint',{cost:'reaction',result:'success',end:true},[0],'Liberation'],
  ['heal','self or ally inside',{cost:'Magic action',hp:'4d10 + casting modifier',end:true},[0],'Respite']);
add('backlash',
  ['reduce','reaction to damage',{amount:'4d6 + casting modifier',eachSlotAbove4:'1d6'}],
  ['retaliate','optional against triggering creature in range',{save:'CON',failure:'4d6 force',success:'half',eachSlotAbove4:'1d6'},[0]]);
add('cacophonic-shield',
  ['emanation','self, exempt creatures at cast',{radiusFt:10,resist:'thunder',incomingRanged:'disadvantage'}],
  ['save','nonexempt creature',{ability:'CON',failure:'3d6 thunder and deafened until next caster turn starts',
    success:'half only',eachSlotAbove3:'1d6',timing:{events:['overtaken','enter','end'],limit:'once'}},[0]]);
add('dirge',
  ['emanation','self, exempt creatures at cast',{radiusFt:60,preventHealingInside:true}],
  ['save','nonexempt creature',{ability:'CON',failure:'3d10 necrotic and prone',success:'half and halve speed',
    speedUntil:'end of target next turn',timing:{events:['overtaken','enter','end'],limit:'once'}},[0]],
  ['circle','optional group cast',{minSecondary:2,minimumSlotEach:4,missingPayment:'fail',concentrationMinutes:10},[0,1],'Circle'],
  ['exhaust','failed save under circle',{levels:1,whileExhausted:'long rest restores no HP and removes no exhaustion'},[2],'Circle']);
add('elminsters-effulgent-spheres',
  ['pool','orbit caster',{spheres:6,extraPerSlotAbove6:1,endAtZero:true,types:elemental}],
  ['absorb','listed damage taken',{cost:'reaction',spend:1,resist:'triggering type until next caster turn starts'},[0],'Absorb'],
  ['blast','bonus action',{attack:'ranged spell',rangeFt:120,hit:'3d6 chosen listed type',spendEvenOnMiss:1},[0],'Blast']);
add('simbuls-synostodweomer',
  ['imbue','touch creature',{trigger:'target casts with a slot'}],
  ['heal','optional immediately on trigger',{spendTargetHPDice:'slot level',amount:'dice total + original caster modifier'},[0]]);
add('spellfire-flare',
  ['blasts','same or different targets',{count:1,extraPerSlotAbove1:1}],
  ['attack','each blast separately',{attack:'ranged spell',ignoreCover:['half','three quarters'],hit:'2d10 radiant'},[0]]);
reservePlans['weave-numen|GRIMHOLLOWPG24']=[
  ['sense','magic within 120 ft',{visibleBearers:'aura and school if any'}],
  ['pool','cast',{threads:13,extraPerSlotAbove6:2,endAtZero:true,loseRemainderOnEnd:true}],
  ['empower','cast spell',{spend:1,effectiveSlotBonus:1,temporaryHP:'1 + spell level'},[1],'Empower'],
  ['interrupt','visible caster within 120 ft',{cost:'reaction',spend:1,automaticThrough:3,
    otherwise:'casting check DC 10 + spell level',success:'spell fails'},[1],'Interrupt'],
  ['amplify','spell heals or damages',{maxSpend:6,bonusPerThread:4,affectedCreatures:1},[1],'Amplify']];
reservePlans['fizbans-platinum-shield|FTD']=[
  ['field','one creature including self',{dimFt:5,halfCover:true,resist:['acid','cold','fire','lightning','poison']}],
  ['evade','DEX save normally halves damage',{success:'none',failure:'half'},[0]],
  ['transfer','later turns',{cost:'bonus action',to:'another creature',withinCurrentFieldFt:60},[0,1]]];
reservePlans['shadow-of-moil|XGE']=[
  ['conceal','self',{heavilyObscured:true,resist:'radiant',lightWithinFt:10,brightTo:'dim',dimTo:'dark'}],
  ['retaliate','creature within 10 ft hits caster',{necrotic:'2d8'},[0]]];
reservePlans['spirit-shroud|TCE']=[
  ['spirits','self',{intangible:true,invulnerable:true,chooseAtCast:['radiant','necrotic','cold']}],
  ['bonus damage','hit creature within 10 ft',{dice:'1d8',extraD8AtSlots:[5,7,9]},[0],'Hit'],
  ['deny healing','takes extra damage',{until:'next caster turn starts'},[1],'Hit'],
  ['slow','chosen visible creature starts turn within 10 ft',{subtractFt:10,until:'next caster turn starts'},[0],'Slow']];
reservePlans['invulnerability|XGE']=[['immunity','self',{damage:'all'}]];
