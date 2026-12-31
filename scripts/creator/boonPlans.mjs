// Offline options. A path retains its prerequisites, including shared costs.
export const boonPlans={};
const add=(slug,...cards)=>{boonPlans[slug+'|GRIMHOLLOWPG24']=cards};
const choices=(options,requires=[0])=>Object.entries(options).map(([path,params])=>
  ['grant','chosen at cast',params,requires,path]);
add('assisted-aim',
  ['select','creatures',{max:3,extraPerSlotAbove1:1}],
  ['enhance','ranged weapons',{attackBonus:1,normalRangeMultiplier:2,longRangeMultiplier:2},[0]]);
add('binding-pledge',
  ['bind','willing pledge',{durationByMinimumSlot:{3:'30 days',5:'one year',7:'until dispelled'}}],
  ['locate','breach',{notifyImmediately:true,reveal:['distance','direction'],until:'end'},[0],'Breach'],
  ['notify','dispel',{immediate:true,revealLocation:false},[0],'Dispel']);
add('call-the-rabid-beast',
  ['transform','touch',{temporaryHP:20,acFloor:17,strAttackDamageBonus:5,fearImmune:true,casting:false,concentration:false}],
  ['bite','bonus action',{slashing:'1d6 + STR modifier'},[0]],
  ['save','each target turn start',{ability:'WIS',dc:10,failure:'lose control until spell ends'},[0]],
  ['compel','uncontrolled turns',{attack:'melee nearest creature',outOfReach:'approach, Dash if needed'},[2]]);
add('fiend-flesh',['transform','willing touch',{resist:['cold','fire','lightning'],immuneDamage:'poison'}]);
add('maelfas-quickened-class',
  ['teach','ten willing creatures',{endsPreviousCasting:true,loseGrantOnEnd:true,
    durationByMinimumSlot:{3:'30 days',5:'10 days',7:'30 days',9:'one year'},review:'source drops to 10 days at slot 5 and specifies one year at 9'}],
  ...choices({Spell:{requires:'known or prepared',addToList:true,prepared:true,countsAgainstLimit:false},
    Skill:{requires:'proficient',grant:'proficiency'},Language:{requires:'speak, read and write',grant:'all three'}}));
add('perfection',
  ['restore','visible creature',{end:'poisoned',suppress:'curses',fullHP:true,abilityFloor:18}],
  ...choices({
    Aphaelon:{immune:'charmed',reaction:'reroll failed save, must keep new roll'},
    Empyreus:{immune:'frightened',firstHitEachOwnTurn:'4d6 extra force'},
    Miklas:{immune:['poison damage','poisoned'],healAtOwnTurnStart:'4d6'},
    Morael:{temporaryHP:30,reaction:'take damage instead of ally within 60 ft'},
    Solyma:{immune:'thunder',reaction:'return damage taken from visible creature as fire'},
    Zabriel:{truesightFt:60,turnEnd:'may give Heroic Inspiration to ally without it'}}));
add('primordial-power',
  ['language','one creature',{grant:'speak and understand Primordial'}],
  ...choices({
    Air:{resist:['lightning','thunder'],flyFt:30},
    Coldfire:{resist:'cold',bonusAction:'spend one HP die, heal roll + CON modifier',lockout:'next turn after taking fire'},
    Earth:{saveAdvantage:['forced movement','prone'],tremorsenseFt:30},
    Fire:{resist:'fire',reaction:'one melee weapon or unarmed attack against damaging creature within 5 ft'},
    Water:{resist:'acid',breatheUnderwater:true,swimFt:60}}));
add('steal-immortality',
  ['cost','reaction to visible listed type reaching zero HP',{spendHPDice:9,failIfInsufficient:true,consume:'gemmed skull worth at least 1000 gp'}],
  ['inherit','after cost',{temporaryHP:'twice spent dice total',addTargetType:true,resist:['bludgeoning','piercing','slashing'],
    immune:'poisoned',noNeed:['food','drink','air'],until:'recast or zero HP'},[0]],
  ...Object.entries({
    Celestial:{resist:['radiant','necrotic'],flyFt:60},Elemental:{resist:['acid','cold','fire','lightning','thunder']},
    Fey:{bonusAction:['invisible until next own turn starts','teleport to visible vacancy within 60 ft']},
    Fiend:{resist:['cold','fire'],flyFt:60},Undead:{immune:['necrotic','charmed','frightened']}
  }).map(([type,p])=>['inherit','match triggering type',p,[1],type]));
boonPlans['ceremony|XGE']=[
  ['rite','touch and stay within 10 ft throughout casting',{choose:1}],
  ...choices({
    Atonement:{target:'willing with changed alignment',check:'WIS Insight DC 20',success:'restore original alignment'},
    Water:{target:'vial of water',result:'holy water'},
    'Coming of Age':{target:'young adult humanoid',once:true,hours:24,optionalCheckBonus:'1d4'},
    Dedication:{target:'willing humanoid entering divine service',once:true,hours:24,optionalSaveBonus:'1d4'},
    Funeral:{target:'corpse',days:7,preventUndeathExcept:'Wish'},
    Wedding:{target:'willing adult humanoids',days:7,acBonus:2,withinEachOtherFt:30,repeatOnlyIf:'widowed'}})];
boonPlans['tashas-otherworldly-guise|TCE']=[
  ['transform','self',{flyFt:40,acBonus:2,magicWeapons:true,optionalCastingModifier:['weapon attack','weapon damage'],
    attacksOnOwnAttackAction:2,ignoreIfAlreadyMultiple:true}],
  ...choices({Lower:{immune:['fire','poison damage','poisoned']},Upper:{immune:['radiant','necrotic','charmed']}})];
boonPlans['gift-of-alacrity|EGW']=[['initiative','willing touch',{optionalBonus:'1d8'}]];
boonPlans['fortunes-favor|EGW']=[
  ['luck','self or visible willing creature',{extraTargetsPerSlotAbove2:1}],
  ['replace','after advantage or disadvantage',{dismissForTarget:true,extraD20:1,chooser:'beneficiary',
    options:['own attack','own check','own save','incoming attack'],mayKeepOriginal:true},[0]]];
