export const shelterPlans={
  'galders-tower|LLK':[
    ['tower','round or square',{stories:2,extraPerSlotAbove3:1,heightPerStoryFt:10,maxSqFtPerStory:100,
      access:'ladder and hatch',interior:'warm and dry',choosePerStory:['bedroom','study','dining','lounge','washroom','observatory','empty']}],
    ['cleanup','removed creations vanish',{onEnd:'other contents safely outside on ground'},[0]],
    ['renew','recast while active',{hours:24,permanent:'daily same site and configuration for one year'},[0]]],
  'mighty-fortress|XGE':[
    ['raise','visible ground without structures',{sideFt:120,liftOccupantsSafely:true,turrets:4,turretFt:[20,20,30],
      wallsFt:[80,1,20],maxOuterDoors:4,keepSideFt:50,floors:3,ceilingFt:10,minRoomSideFt:5,keepWallIn:6}],
    ['serve','inside',{dailyGuests:100,courses:9,unseenServants:100,command:'designated creatures',removedCreations:'dust'},[0]],
    ['section','10 ft square',{ac:15,hpPerInch:30,immune:['poison','psychic'],zeroHP:'destroy, DM rules on adjacent collapse'},[0]],
    ['expire','seven days or recast elsewhere',{safeGround:true,permanent:'same site every seven days for one year'},[0]]],
  'temple-of-the-gods|XGE':[
    ['temple','visible ground, vacant cube',{maxSideFt:120,door:'caster and designees',dedication:'holy symbol',
      light:['none','dim','bright'],permanent:'daily same place for one year'}],
    ['exclude','chosen types attempt entry',{types:['celestial','elemental','fey','fiend','undead'],save:'CHA',failureDeniedHours:24},[0]],
    ['penalty','chosen types inside even after successful entry',{subtract:'1d4',from:['attacks','checks','saves']},[1],'Opposition'],
    ['heal','level 1+ spell restores HP inside',{add:'caster WIS modifier',minimum:1},[0],'Healing'],
    ['barrier','opaque force',{block:['physical passage through exterior','ethereal entry','divination sensors and targeting inside'],
      unaffectedBy:['Dispel Magic','Antimagic Field'],destroyedBy:'Disintegrate'},[0],'Barrier']],
  'druid-grove|XGE':[
    ['grove','outdoors or underground',{cubeFt:[30,90],excludeStructures:true,immune:'friends or spoken password',
      dailyYear:'until dispelled',dispel:'one chosen effect per success, ends when all removed'}],
    ['fog','chosen ground squares',{sideFt:5,heightFt:10,obscurement:'heavy',extraFtPerFoot:2},[0]],
    ['undergrowth','other ground squares',{sideFt:5,as:'Entangle',overlapFog:false},[0]],
    ['guard','up to four trees',{stats:'awakened tree without speech',intruders:'fight until gone or slain',
      command:'spoken in area, free',idle:'inactive',leaveArea:false,end:'root if possible'},[0]],
    ...[['Gust of Wind',2],['Spike Growth',1],['Wind Wall',2]].map(([spell,locations])=>
      ['extra','choose one',{spell,locations,continuous:spell==='Gust of Wind'},[0,1,2,3],spell])]
};
