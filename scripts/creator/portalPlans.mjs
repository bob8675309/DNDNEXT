// Reference only. D100 bands are inclusive maxima, not live travel or map actions.
export const portalPlans={};
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const add=(slug,...cards)=>{portalPlans[slug+'|'+edition]=cards};
  const action=modern?'Magic action':'action';
  add('teleport',
    ['destination','known on same plane',{linkedObjectMaxMonths:6,permanentCircleRequires:'known sigils'}],
    ['outcome','DM rolls d100',{order:['mishap','similar','off','exact'],inclusiveMax:{
      knownCircle:[0,0,0,100],linkedObject:[0,0,0,100],veryFamiliar:[5,13,24,100],
      casual:[33,43,53,100],onceOrDescribed:[43,53,73,100],falseDestination:[50,100,100,100]}},[0]],
    ['mishap','each occurrence',{forcePerTravelerOrObject:'3d10',reroll:true},[1]],
    ['similar','similar result',{location:modern?'closest similar':'usually closest similar on plane'},[1]],
    ['offset','off target',{distance:modern?'2d12 miles':'1d10 times 1d10 percent of intended distance',
      direction:'clockwise d8',one:modern?'east':'north'},[1]],
    ['transport','caster and visible willing companions',{maxCompanions:8},[0,1,2,3,4],'Party'],
    ['transport','single visible object',{unwillingCarrierAllowed:false,...(modern?{maxSize:'Large'}:{fitsCubeFt:10})},[0,1,2,3,4],'Object']);
  add('teleportation-circle',
    ['learn','sigil sequence',{initialMaterialDestinations:2,chosenBy:'DM',studyMinutes:1}],
    ['link','known permanent circle on same plane',{groundRadiusFt:5,until:'next caster turn ends'},[0],'Transit'],
    ['transfer','creature enters',{withinDestinationFt:5,occupied:'nearest vacancy'},[1],'Transit'],
    ['establish','same location daily',{period:modern?'365 days':'one year',...(modern?{}:{transitRequired:false})},[],'Permanent']);
  add('gate',
    ['open','visible vacancy to precise point on another plane',{diameterFt:[5,20],orientation:'chosen',
      veto:'planar ruler or deity in presence or domain',...(modern?{destinationVisible:true}:{})}],
    ['cross','through front on either side',{arrival:'nearest vacancy by opposite face'},[0],'Passage'],
    ['draw','speak actual name at cast, creature on another plane',{openBesideTarget:true,
      arrival:'nearest vacancy on caster side',grantControl:false},[0],'Named creature']);
  add('demiplane',
    ['door','visible flat solid surface',{size:'Medium',roomCubeFt:30,material:['wood','stone'],
      destinations:['new','own prior','other if nature and contents known']}],
    ['close','spell ends',{objects:'remain',creatures:modern?'remain unless opting out':'trapped'},[0]],
    ...(modern?[['exit','individual opts out as door vanishes',{arrival:'nearest vacancy to former door',prone:true},[1]]]:[]));
  add('astral-projection',
    ['project','caster and willing companions',{maxCompanions:8,alreadyAstral:modern?'end instantly':'fail and waste cast'}],
    ['suspend','physical body',{unconscious:true,noNeed:['air','food'],aging:false},[0]],
    ['duplicate','astral form',{copy:['stats','possessions'],isolateEffects:modern?'both ways':'astral to physical'},[1]],
    ['tether','explicit cord severing only',{result:modern?'both die':'instant death'},[2]],
    ['rejoin','leave Astral Plane',{moveBodyAndPossessions:true},[3],'Cross'],
    ['return','living with cord intact',{individual:'either form at zero HP',dismissAll:action,wake:true,
      ...(modern?{}:{dispelEither:'individual',prematureCasterReturn:'companions remain'})},[3],'Return']);
  add('mordenkainens-magnificent-mansion',
    ['dwelling','one entrance',{doorFt:[5,10],maxCubes:50,cubeFt:10,guestsFed:100,courses:9,...(modern?{contiguous:true}:{})}],
    ['admit','open door, caster and designated guests',{toggleWithinFt:30,closed:modern?'imperceptible':'invisible',
      ...(modern?{cost:'none'}:{})},[0]],
    ['serve','inside only',{staff:100,ordinaryTasks:true,noAttackOrDirectHarm:true,...(modern?{invulnerable:true}:{})},[0]],
    ['cleanup','removed creations vanish',{onEnd:'expel occupants and objects to nearest openings by door'},[0]]);
}
portalPlans['dream-of-the-blue-veil|TCE']=[
  ['vision','known Material world',{maxWillingCompanions:8,unconscious:true}],
  ['interrupt','any damage',{caster:'cancel everyone',other:'exclude damaged participant'},[0]],
  ['transport','full duration only',{safeWithinMiles:1},[1]],
  ['anchor','magic item from destination',{near:'creation site'},[2],'Item'],
  ['anchor','participant native to destination',{near:'birthplace'},[2],'Birth']];
portalPlans['gate-seal|SATO']=[
  ['seal','visible stationary cube',{sideFt:30,closePortals:true,preventOpening:true,untilDispelledAtSlot:6}],
  ['block','planar travel or portal effects',{directions:['entry','exit']},[0]]];
portalPlans['warp-sense|SATO']=[
  ['sense','portals including inactive',{radiusFt:30,blockedBy:['stone 1 ft','common metal 1 in','lead sheet','wood or dirt 3 ft']}],
  ['study','action on detected portal',{check:'casting ability DC 15',success:'plane and key, end spell',
    failure:'no further attempts on this portal this cast'},[0]]];
