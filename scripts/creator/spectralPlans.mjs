// Keep attack sequencing and charge consumption distinct from damage.
export const spectralPlans={};
for(const modern of [false,true]){
  spectralPlans['mordenkainens-sword|'+(modern?'XPHB':'PHB')]=[
    ['sword','within range',{hover:true}],
    ['direct',modern?'later turns':'each caster turn',{cost:'bonus action',moveFt:modern?30:20,to:'visible spot',retarget:true},[0]],
    ['attack','appearance or direction',{attack:'melee spell',reachFt:5,force:modern?'4d12 + casting modifier':'3d10'},[0,1]]];
  spectralPlans['blade-of-disaster|'+(modern?'FRHOF':'TCE')]=[
    ['rift',modern?'chosen space':'visible vacant space',{lengthFt:3,passBarriers:true}],
    ['direct',modern?'later turns':'caster turn',{cost:'bonus action',moveFt:modern?60:30,...(modern?{}:{to:'visible vacant space'})},[0]],
    ['attack','appearance or direction',{maxAttacks:2,attack:'melee spell',reachFt:5,criticalFrom:18,
      ...(modern?{targets:'creature or object per attack',force:'10d6'}:
        {targets:'creature, loose object or structure per attack',force:'4d12',criticalTotal:'12d12'})},[0,1]]];
}
Object.assign(spectralPlans,{
  'crown-of-stars|XGE':[
    ['orbit','cast',{motes:7,eachSlotAbove7:2}],
    ['light','remaining motes',{atLeastFour:{brightFt:30,additionalDimFt:30},oneToThree:{dimFt:30}},[0]],
    ['launch','bonus action',{target:'one creature or object',rangeFt:120,attack:'ranged spell',hit:'4d12 radiant'},[0]],
    ['spend','hit or miss',{motes:1,updateLight:true,endAtZero:true},[1,2]]],
  'holy-star-of-mystra|FRHOF':[
    ['mote','above caster',{brightFt:5,additionalDimFt:5,cover:'three quarters'}],
    ['bolt','cast or later bonus action',{target:'one creature',rangeFt:120,attack:'ranged spell',
      hit:'4d10 + casting modifier',choose:['force','radiant']},[0],'Bolt'],
    ['deflect','successful save vs non-area spell targeting only self',{cost:'reaction',maxLevel:7,
      saveBy:'original caster',dc:'original caster spell save DC'},[0],'Deflect']],
  'enspelled-armament|GRIMHOLLOWPG24':[
    ['replicate','simple or martial weapon',{inHand:true,proficiency:true,durationHoursAtSlot5Plus:8}],
    ['attack','replica only',{optionalCastingModifier:['attack','damage'],ammo:false,replaceType:'force',eachSlotAbove2:'1d4'},[0]],
    ['return','immediately after ranged throw resolves',{to:'hand'},[0]]],
  'green-flame-blade|TCE':[
    ['attack','component weapon',{attack:'melee',creatureWithinFt:5}],
    ['hit','normal weapon effects',{extraFireD8AtLevels:[5,11,17]},[0]],
    ['leap','optional on hit',{differentVisibleCreatureWithinTargetFt:5,fire:'casting modifier',extraFireD8AtLevels:[5,11,17]},[1]]],
  'branding-smite|PHB':[
    ['bonus damage','next weapon hit on creature before end',{radiant:'2d6',eachSlotAbove2:'1d6'}],
    ['reveal','until end',{dimFt:5,becomeVisible:true,preventInvisibility:true},[0]]],
  'shining-smite|XPHB':[
    ['bonus damage','triggering hit',{radiant:'2d6',eachSlotAbove2:'1d6'}],
    ['mark','until end',{brightFt:5,advantageAgainst:true,suppressInvisibleBenefits:true},[0]]],
  'supernal-smite|GRIMHOLLOWPG24':[
    ['bonus damage','triggering hit',{force:'4d6'}],
    ['interrupt','target concentrating',{automatic:true},[0]],
    ['dispel','each ongoing spell on target',{automaticThrough:3,otherwise:'casting ability check DC 10 + level per spell'},[0]]],
  'jims-magic-missile|AI':[
    ['darts','visible creature per dart',{count:3,perSlotAbove1:{darts:1,royaltyGP:1}}],
    ['roll','resolve all rolls before damage',{attack:'ranged spell per dart'},[0]],
    ['backfire','any natural 1',{cancelAllHits:true,forceToCasterPerDart:1},[1]],
    ['damage','hit without backfire',{force:'2d4',criticalTotal:'5d4'},[2]]],
  'laerals-silver-lance|FRHOF':[
    ['line','chosen creatures',{lengthFt:120,widthFt:5}],
    ['save','per target',{ability:'STR',failure:'3d10 force and prone',success:'half damage only',eachSlotAbove3:'1d10'},[0]]],
  'spray-of-cards|BMT':[
    ['cone','all creatures',{lengthFt:15}],
    ['save','per target',{ability:'DEX',failure:'2d10 force and blind until end of target next turn',
      success:'half damage only',eachSlotAbove2:'1d10'},[0]]],
  'sylun-s-viper|FRHOF':[
    ['temporary HP','cast',{amount:15,eachSlotAbove3:5,expireWhen:'no temporary HP remain'}],
    ['climb','while active',{speed:'walking speed'},[0],'Climb'],
    ['bite','Magic action',{attack:'ranged spell',creatureWithinFt:50,hit:'1d6 force',eachSlotAbove3:'1d6'},[0],'Bite'],
    ['poison','hit',{until:'next caster turn starts',incapacitatedWhilePoisoned:true},[2],'Bite']],
  'viscous-sheath|GRIMHOLLOWPG24':[
    ['spend','cast or fail',{hpDice:7}],
    ['retaliate','melee hit within 5 ft',{necrotic:'roll spent dice + casting modifier'},[0],'Retaliate'],
    ['trap','melee weapon hit',{cost:'reaction',save:'STR',capacity:7,eachSlotAbove4:1},[0],'Trap'],
    ['stick','failure',{weaponUsable:false,grappleWhileHeld:true,releasingGrip:'end grapple only'},[2],'Trap'],
    ['free','spell ends or successful action check',{check:'Athletics vs spell save DC'},[3],'Trap']],
  'songals-elemental-suffusion|FRHOF':[
    ['imbue','self',{elements:['acid','cold','fire','lightning','thunder'],chooseResistance:1,flyFt:30,hover:true}],
    ['pulse','cast and each later caster turn start',{emanationFt:15,chosenCreatures:true,save:'DEX',
      failure:'2d6 chosen element and prone',success:'half damage only'},[0]],
    ['extend','circle casting',{castMinutes:1,concentrationMinutes:10,extraRecipientsPerSecondary:1,maxExtra:9,
      eachSecondaryMustSpendSlotAtLeast:2,otherwise:'spell fails'},[0,1],'Circle']]
});
