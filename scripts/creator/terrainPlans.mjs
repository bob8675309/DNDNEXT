// Reference-only choices. Do not mutate maps, inventory or crafting state.
export const terrainPlans={};
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{terrainPlans[slug+'|'+source]=cards};
  add('evards-black-tentacles',
    ['terrain','visible ground',{squareFt:20,difficult:true}],
    ['save','qualifying event',{ability:modern?'STR':'DEX',...(!modern&&{skipStartIfRestrainedByThisSpell:true}),timing:modern?
      {events:['appear','enter','end'],limit:'once'}:{events:['enter','start'],limit:'first-entry'}},[0]],
    ['restrain','failed save',{damage:'3d6 bludgeoning',until:'escape or end'},[1]],
    ['recovery','restraint only',{rules:[{event:'target action',test:modern?'STR Athletics vs spell DC':'STR or DEX check vs spell DC'}]},[2]],
    ...(!modern?[['damage','already restrained here at turn start',{dice:'3d6',type:'bludgeoning',
      startChoices:['automatic only','automatic plus save'],startMode:'automatic only'},[2]]]:[]));
  add('hallucinatory-terrain',
    ['illusion','natural landscape',{cubeFt:150,senses:['vision','hearing','smell'],tactile:false,
      exclude:['creatures','equipment','manufactured structures']}],
    ['discern','touch or examination',{obviousByTouch:'no check',otherwise:'INT Investigation vs spell DC',
      cost:modern?'Study':'careful examination',result:'faint overlay for observer'},[0]]);
  add('mirage-arcane',
    ['illusion','terrain up to one mile square',{senses:['vision','hearing','smell','touch'],tactile:true,
      structures:'modify or add',alterCreatureAppearance:false,concealCreatures:false,addCreatures:false,...(!modern&&{preserveGeneralShape:true})}],
    ['terrain','inside area',{changeDifficulty:true,removedFragments:'vanish'},[0]],
    ['discern','truesight',{seeOriginal:true,retainPhysicalInteraction:true},[0]]);
  add('move-earth',
    ['reshape','choose dirt, sand or clay',{maxSideFt:40,changeLimit:'half longest dimension',minutes:10,stone:false}],
    ['shift','gradual change',{carryPlants:true,growPlants:false,stability:{by:'DM',ifUnstable:'possible collapse',automatic:false}},[0]],
    ['retarget','optional during concentration',{intervalMinutes:10},[0]]);
  add('plant-growth',
    ['terrain','one action',{normalPlants:true,radiusFt:100,movementCostPerFt:4,allowExcludedAreas:true},[],'Overgrowth'],
    ['enrich','eight hours',{radiusMiles:0.5,foodYieldFactor:2,duration:modern?'365 days':'one year',
      ...(modern&&{maxBenefitsPerYear:1})},[],'Enrichment']);
  add('reverse-gravity',
    ['invert','cylinder',{radiusFt:50,heightFt:100,targets:'unanchored creatures and objects'}],
    ['save','creature can reach fixed object',{ability:'DEX',success:'hold on and avoid ascent'},[0]],
    ['fall','unsecured',{direction:'up',collision:'normal fall impact',otherwise:'suspend at top'},[0,1]],
    ['fall','effect ends',{direction:'down'},[2]]);
  add('create-or-destroy-water',
    ['fill','open container',{maxGallons:10,extraGallonsPerSlotAboveOne:10,clean:true},[],'Create'],
    ['rain','exposed flames',{cubeFt:30,extraFtPerSlotAboveOne:5,extinguish:true},[],'Rain'],
    ['remove water','open container',{maxGallons:10,extraGallonsPerSlotAboveOne:10},[],'Destroy'],
    ['remove fog','area',{cubeFt:30,extraFtPerSlotAboveOne:5},[],'Clear fog']);
  add('create-food-and-water',
    ['supply','ground or containers',{foodLb:45,cleanWaterGallons:30,
      ...(!modern&&{sustainsOneDay:'15 humanoids or 5 steeds',waterSpoils:false})}],
    ['spoil','uneaten food only',{hours:24},[0]]);
  add('purify-food-and-drink',
    ['purify','nonmagical food and drink',{radiusFt:5,remove:['poison',modern?'rot':'disease']}]);
  add('mending',
    ['repair','touch single break or tear',{maxDimensionFt:1,physicalRepair:true,magicItem:true,
      restoreMagic:false,...(!modern&&{construct:true})}]);
  add('fabricate',
    ['materials','visible sufficient raw input',{preserveMaterial:true,quality:'from inputs',
      exclude:['creatures','magic items'],skilledWork:'requires relevant artisan tool proficiency'}],
    ['fabricate','nonmineral',{maxSize:'Large',volume:'10 ft cube or eight connected 5 ft cubes'},[0],'Nonmineral'],
    ['fabricate','stone, metal or mineral',{maxSize:'Medium',cubeFt:5},[0],'Mineral']);
  add('creation',
    ['create','previously seen form and material',{cubeFt:5,extraFtPerSlotAboveFive:5,object:'vegetable or mineral'}],
    ['expire','shortest constituent duration',{minutes:{vegetable:1440,stoneOrCrystal:720,preciousMetal:60,
      gems:10,adamantineOrMithral:1}},[0]],
    ['prevent','used as material component',{result:'other spell fails'},[0]]);
}
