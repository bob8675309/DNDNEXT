// Offline reference data only. Placement, visibility and collision require separate adjudication.
export const barrierPlans={};
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{barrierPlans[slug+'|'+source]=cards};
  const shapes={choose:['dome','sphere','flat'],maxRadiusFt:10,flat:{panels:10,edgeFt:10,contiguous:true}};
  add('wall-of-force',
    ['place','chosen point',{...shapes,anyOrientation:true,floatingAllowed:true,invisible:true,thicknessIn:0.25}],
    ['displace','intersecting creature',{side:'caster choice'},[0]],
    ['barrier','while present',{blocks:['physical passage','ethereal travel'],damageImmune:true,
      dispelMagic:false,destroy:'disintegrate'},[0]]);
  add('wall-of-ice',
    ['place','solid surface',{...shapes,thicknessFt:1}],
    ['displace','intersecting creature',{side:modern?'caster choice':'one side',save:'DEX',
      cold:'10d6',success:'half',perSlotAboveSix:'2d6'},[0]],
    ['section','each 10 ft',{ac:12,hp:30,vulnerable:'fire',...(modern&&{immune:['cold','poison','psychic']})},[0]],
    ['breach','section reaches zero HP',{replace:'frigid air in destroyed section only'},[2]],
    ['save','first passage through breach per turn',{ability:'CON',cold:'5d6',success:'half',perSlotAboveSix:'1d6',
      timing:{events:['enter'],limit:'first-entry'}},[3]]);
  add('wall-of-stone',
    ['place','supported by existing stone',{nonmagical:true,panels:10,contiguous:true,
      options:[{feet:[10,10],thicknessIn:6},{feet:[10,20],thicknessIn:3}],
      spansOver20Ft:'halve panel size for supports',avoidOccupiedSpace:true}],
    ['displace','intersecting creature',{side:'caster choice'},[0]],
    ['escape','would be enclosed',{save:'DEX',success:'optional reaction move up to speed to escape'},[0]],
    ['panel','per panel',{ac:15,hpPerInch:30,zero:'destroy panel, DM checks adjacent collapse',
      ...(modern&&{immune:['poison','psychic']})},[0]],
    ['resolve','spell ends',{fullConcentration:'permanent and undispellable',otherwise:'disappear'},[0]]);
  for(const solid of [false,true]){
    const path=solid?'Box':'Cage';
    const key='forcecage|'+source;
    const steps=barrierPlans[key]??=[];
    const i=steps.length;
    steps.push(
      ['place','stationary invisible cube',solid?{edgeFtMax:10,block:['matter','spells both ways']}:
        {edgeFtMax:20,barDiameterIn:0.5,gapIn:0.5},[],path],
      ['contain','fully inside',{partialOrOversize:'push outward until clear',block:['nonmagical exit','ethereal travel'],dispelMagic:false},[i],path],
      ['save','teleport or planar exit attempt',{ability:'CHA',failure:'stay inside and expend effect',success:'allow travel'},[i+1],path]);
  }
  add('otilukes-resilient-sphere',
    ['enclose','Large or smaller creature or object',{unwilling:'DEX save negates'}],
    ['barrier','both directions',{block:['objects','energy','spells','damage'],air:true,damageImmune:true,weightless:true},[0]],
    ['move','enclosed creature action',{rollSpeedFactor:0.5,othersMayCarry:true},[1]],
    ['destroy','disintegrate targets sphere',{harmContents:false},[1]]);
  add('arcane-lock',
    ['lock','touch closed entry or container',{bypass:'caster and designated creatures',
      ...(modern?{mundaneUnlock:false}:{breakOrPickDCBonus:10})}],
    ['password','optional spoken key',{withinFt:5,minutes:1,effect:modern?'unlock':'suppress'},[0]]);
  add('knock',
    ['target','visible secured object',{audibleFt:300}],
    ['open','mundane obstruction',{unlockCount:1,unstick:true,unbar:true},[0],'Mundane'],
    ['suppress','arcane lock',{minutes:10,permanentRemoval:false},[0],'Arcane']);
  add('leomunds-tiny-hut',
    ['place','stationary shelter',{radiusFt:10,...(modern?{requireFullFit:true}:
      {shape:'dome',maxSize:'Medium',capacityReview:'nine creature limit, confirm caster counting'})}],
    ['passage','boundary',{allow:'initial creatures and objects only',
      blockedMagic:modern?'spells through level 3 and their incoming effects':'all spells and magical effects'},[0]],
    ['interior','sheltered',{dry:true,comfortable:true,lighting:['dim','dark'],opaqueOutside:true,transparentInside:true},[0]],
    ['end','caster leaves',{alsoOnRecast:modern},[0]]);
  add('magic-circle',
    ['place','visible ground point',{radiusFt:10,heightFt:20,chooseTypes:['celestial','elemental','fey','fiend','undead'],hoursPerSlotAboveThree:1}],
    ...['Exclude','Contain'].map((path,i)=>['ward','chosen types',{preventWillingNonmagic:i?'exit':'entry',
      teleportOrPlanarSave:'CHA',protect:i?'outside':'inside',incomingAttacks:'disadvantage',
      prevent:['possession','charm','fear']},[0],path]));
  add('mordenkainens-private-sanctum',
    ['place','cube in range',{minEdgeFt:5,maxEdgeFt:100,extraFtPerSlotAboveFour:100,...(!modern&&{dismiss:'action'})}],
    ['ward','choose independently',{options:['sound crossing','vision including darkvision','divination sensors entering or appearing',
      'divination targeting creatures inside','teleport across boundary','planar travel inside']},[0]],
    ['extend','daily casting at same place',{interval:modern?'365 days':'one year',result:modern?'until dispelled':'permanent'},[0,1]]);
  add('rope-trick',
    ['entrance','touch rope',{invisible:true,openingFt:[3,5],...(modern?{stopAtCeiling:true}:{ropeMaxFt:60})}],
    ['shelter','climb rope',{capacity:8,maxSize:'Medium',retractRope:true,seeOut:true,
      blockBothWays:modern?['attacks','spells','other effects']:['attacks','spells']},[0]],
    ['eject','effect ends',{dropAllContents:true},[1]]);
}
