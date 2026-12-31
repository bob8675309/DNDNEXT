// Shadowsteel lifecycle parameters are draft metadata only.
export const cursePlans={};
function curse(slug,ability,type,pass,fail,trigger,first,second,third,form){
  cursePlans['curse-of-'+slug+'|GRIMHOLLOWPG24']=[
    ['save','target creature',{ability}],
    ['resolve curse','initial save',{type,success:{aware:true,...pass},failure:{...fail,dormant:true}},[0]],
    ['staged effect','failed save only',{
      lifecycle:{
        escalation:{when:'dawn',die:20,firstThreshold:1,increase:1,advance:'roll at or below threshold'},
        stacking:'cumulative, later stage wins conflicts',
        cure:{spells:['Remove Curse','Greater Restoration'],simultaneous:true,
          distinctCastersPerStage:1,componentsPerCaster:1},
        culmination:{clearStages:true,stopChecks:true,permanent:true,reversal:'Wish or equivalent',
          playerControl:'NPC conversion requires adjudication'}
      },
      progression:[
        {event:trigger,effects:first},
        {event:'Failed dawn check in stage 1',effects:second},
        {event:'Failed dawn check in stage 2',effects:third},
        {event:'Failed dawn check in stage 3',effects:{transform:form}}
      ]
    },[0,1]]
  ];
}
const recurring={dice:'4d6',startOfTurn:'1d6',minutes:1};
curse('conceited-obsession','CHA','psychic',recurring,{dice:'8d10'},'See own reflection',
  {compulsion:'admire reflection and groom'},
  {compulsion:'seek reflections',advantage:'incoming attacks'},
  {compulsion:'remain among multiple reflections',disadvantage:'attacks'},'Weeping Willow');
curse('crushing-sensation','CON','thunder',recurring,{dice:'8d10'},'Hear loud noise',
  {avoid:['bright light','noise','temperature extremes','touch']},
  {armor:false,vulnerable:'thunder',disadvantage:'attack if either participant in bright light'},
  {compulsion:'stay in dark quiet lair',outside:'vulnerable to all except psychic'},'Sightless Agony');
curse('damned-aging','STR','necrotic',
  {dice:'2d10',minutes:1,vulnerableChooseOne:['bludgeoning','piercing','slashing']},
  {dice:'6d10'},'Finish long rest',{compulsion:'rest whenever possible'},
  {shortRestHitDiceFraction:0.25,round:'up'},
  {rapidAging:true,disadvantageSaves:['STR','DEX','CON']},'Body Snatcher');
curse('fastidious-pride','INT','psychic',{dice:'2d10'},{dice:'4d10',blindMinutes:1},
  'Hear own name spoken',{perception:'interpret speech as insults'},
  {shortRestBenefits:false,compulsion:'pursue goal'},
  {afterFailedD20:'disadvantage on next D20 test',perception:'conspiracy'},'Mind Siphon');
curse('foul-blight','CHA','necrotic',{dice:'3d10',prevent:['healing','temporary HP'],minutes:1},
  {dice:'6d10'},'Search for clothing or equipment',
  {cough:'prolonged speech',castingUnaffected:true},
  {decayRadiusFt:10,decay:['food','drink','jewelry','wood'],disadvantage:'CHA checks and saves',maintainConcentration:false},
  {healingOnly:'short rest Hit Dice',infestation:true},'Plague Carrion');
curse('ill-fated-fortune','DEX','thunder',{dice:'3d10',disadvantage:'first D20 test within minute'},
  {dice:'7d10'},'Walk through doorway',{setbacks:'minor accidents and equipment trouble'},
  {disadvantage:'DEX checks and saves'},
  {disadvantage:'initiative',speedFt:10,onMiss:'prone'},'Herald of Calamity');
curse('insatiable-greed','WIS','cold',{dice:'4d10'},
  {dice:'6d10',speedFt:0,minutes:1,recoverFtPerTurnEnd:5,cap:'normal speed',applicationBasis:'inferred from failed save and rest trigger'},
  'Finish short or long rest',{compulsion:'steal trinkets'},
  {compulsion:'hide loot',disadvantage:'WIS checks and saves'},
  {compulsion:'stay near hoard',reactions:false},'Verminous Abomination');
curse('lost-sentiment','INT','force',{dice:'3d10',aware:false,incapacitated:'through next turn'},
  {dice:'6d10',stunned:'through next turn'},'Finish long rest',
  {forget:'recent events and acquaintances'},
  {forget:'all but closest companions',disadvantage:'INT checks and saves'},
  {forget:'identity, goals and companions',bonusActions:false,compulsion:'investigate conspiracy'},'Dream Whisperer');
curse('ravenous-hunger','CON','poison',{dice:'2d10',poisoned:'through next turn'},
  {dice:'4d10',poisonedMinutes:1},'Eat meal',{appetite:'constant'},
  {compulsion:'eat nonfood',disadvantage:'CON saves',maxHPLoss:'character level or Hit Dice'},
  {diet:'humanoid flesh',allowD20Advantage:false},'Bloated Gastromorph');
curse('uncontrollable-wrath','WIS','psychic',{dice:'4d10',disadvantage:'reaction attacks',minutes:1},
  {dice:'8d10'},'Attack with weapon or cast using focus',{temper:'aggressive'},
  {compulsion:'fight alone',shortRestBenefits:false},
  {compulsion:'seek battle',longRestBenefits:false},'Avatar of Slaughter');
