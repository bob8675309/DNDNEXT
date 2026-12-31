// Offline templates. Percentages describe rules only. No dice are rolled.
export const objectPlans={};
for(const edition of ['PHB','XPHB']){
  const modern=edition==='XPHB';
  const action=modern?'Magic action':'action';
  objectPlans['drawmijs-instant-summons|'+edition]=[
    ['link','touch object with unique sapphire per cast',{maxLb:10,longestFt:6,invisibleMarks:['object','name on gem'],
      ...(!modern?{endOn:'successful dispel on gem'}:{})}],
    ['invoke','say name and crush sapphire',{cost:action},[0]],
    ['recall','not held or carried by another',{to:'hand',crossPlanes:true,ends:true},[1],'Recall'],
    ['locate','held or carried by another',{transport:false,identifyHolder:true,location:modern?'current':'approximate'},[1],'Locate']];
  objectPlans['leomunds-secret-chest|'+edition]=[
    ['store','touch chest and replica',{plane:'Ethereal',nonlivingOnly:true,dimensionsFt:[3,2,2]}],
    ['expire','recast or replica destroyed',{...(!modern?{dismiss:'action'}:{}),afterDays:60,
      chance:{percent:5,per:'day after day 60',outcome:'spell ends'},cumulative:true,check:modern?'day end':'daily',
      ifEthereal:modern?'remains discoverable':'irretrievably lost'},[0]],
    ['recall','touch replica while chest away',{cost:action,vacantGroundWithinFt:5},[0,1],'Recall'],
    ['return','touch both while chest present',{cost:action,to:'Ethereal'},[0,1],'Return']];
  objectPlans['nystuls-magic-aura|'+edition]=[
    ['illusion','touch',{target:modern?'willing creature or unworn uncarried object':'willing creature or object not worn or carried by another',
      choose:modern?'by target type':'one or both',dailyCastsUntilDispelled:30,sameTarget:true,...(!modern?{sameEffect:true}:{})}],
    ['mask',modern?'creature':'chosen mask',{treatedByMagicAs:modern?'different creature type':'chosen type or alignment'},[0],'Mask'],
    ['aura',modern?'object':'chosen false aura',{options:['magical','nonmagical','chosen school'],
      ...(!modern?{optionalDisplayToHandlers:true}:{})},[0],'Aura']];
}
Object.assign(objectPlans,{
  'wristpocket|EGW':[
    ['store','held by caster alone',{maxLb:5,to:'extradimensional pocket'}],
    ['toggle','action per transfer',{retrieve:'free hand',return:'pocket'},[0]],
    ['release','ends while stored',{to:'caster feet'},[0]]],
  'galders-speedy-courier|LLK':[
    ['load','invulnerable air courier',{chestInsideFt:[3,3,3],otherInteraction:false}],
    ['address','name recipient',{eligible:['living, met and seen','body sample possessed']},[0]],
    ['send','lid closes',{adjacent:true,crossPlaneSlot:8,returnIf:'blocked detection or disallowed plane'},[1]],
    ['retrieve','recipient only',{inform:['contents','time left'],endWhenEmpty:true},[2]],
    ['return','delivery blocked, refused or expired',{remaining:'ground at caster feet'},[2,3]]],
  'immovable-object|EGW':[
    ['fix','touch',{maxLb:10,exempt:'caster and designated creatures',supportLb:4000,overload:'fall',
      tiers:{4:{supportLb:8000,dcBonus:5,hours:24},6:{supportLb:20000,dcBonus:10,until:'dispelled'}}}],
    ['suppress','optional password spoken',{withinFt:5,minutes:1},[0],'Password'],
    ['move','action',{check:'STR vs adjusted spell save DC',successFt:10},[0],'Force']],
  'create-spelljamming-helm|AAG':[
    ['transform','hold rod and touch vacant chair',{maxSize:'Large',consume:'rod',result:'spelljamming helm'}]],
  'distort-value|AI':[
    ['illusion','object',{maxSideFt:1,eachSlotAbove1Ft:1,perceivedValueMultipliers:[2,0.5]}],
    ['inspect','examination',{check:'INT Investigation vs spell save DC',success:'true value'},[0]]],
  'calling-card|GRIMHOLLOWPG24':[
    ['mark','touch corpse',{choice:['visible rune or word','invisible']}],
    ['detect','Study corpse specifically',{automatic:true,includesInvisible:true},[0]]],
  'intaglio|GRIMHOLLOWPG24':[
    ['copy','trace mundane text or image to supplied medium',{pagesPerMagicAction:1}],
    ['replace','spellbook procedure',{timeMultiplier:0.5,gpMultiplier:0.5},[0]]],
  'encode-thoughts|GGR':[
    ['strand','vacant within 5 ft',{size:'Tiny',weightless:true,stationaryUnlessCarried:true,expireOnRecast:true}],
    ['encode','thought, memory or message',{from:'self or read thoughts during qualifying concentration'},[0],'Write'],
    ['read','cast holding strand or Detect Thoughts on it',{receiveImmediately:true},[0],'Read']],
  'illusory-instrument|GRIMHOLLOWPG24':[
    ['instrument','remembered mundane instrument',{weightless:true,tangibleOnlyToCaster:true,focus:true,expireAtFt:10,dismiss:'free'}],
    ...['Mimic','Beat','Loop','Record'].map((label,i)=>['play','bonus action',
      [{sound:'everyday'},{tempo:'chosen'},{loop:'instrument performance'},{recordAndReplayFt:15}][i],[0],label])],
  'jims-glowing-coin|AI':[
    ['throw','component coin',{glow:'Light spell'}],
    ['save','chosen visible creatures within 30 ft of coin',{ability:'WIS',failureDisadvantage:['Perception','initiative']},[0]]],
  'magic-mirror|GRIMHOLLOWPG24':[
    ['select','triggering spell',{replacement:'visible creature',withinFt:60}],
    ['redirect','replace self only',{automaticThrough:5,otherwise:'casting ability check DC 10 + level',failure:'retain self'},[0]]]
});
objectPlans['emmelines-essence-infusion|GRIMHOLLOWPG24']=[
  ['enchant','mundane weapon',{magical:true,choice:'blood type',attuneCaster:true,beneficiary:'attuned only'}],
  ['maintain','while attuned',{dispellable:true,permanentAfterYears:1,then:'spell ends'},[0]],
  ['bonus damage','weapon hits',{psychic:'1d6'},[1],'Aberration'],
  ['telepathy','same plane',{damagedByThisWeaponWithinHours:24,minDamage:1},[2],'Aberration'],
  ['bonus damage','weapon hits',{radiant:'1d6'},[1],'Celestial'],
  ['toggle light','bonus action',{brightFt:30,additionalDimFt:30},[4],'Celestial'],
  ['critical','this weapon',{from:19},[1],'Dragon'],
  ['advantage','save to avoid or end frightened',{active:true},[1],'Dragon'],
  ['bonus damage','weapon hits',{force:'1d4'},[1],'Fey'],
  ['teleport','this weapon hits creature within 30 ft',{optional:true,perTurn:1,visibleVacantWithinTargetFt:5},[8],'Fey'],
  ['bonus damage','weapon hits',{necrotic:'1d6',bonusActionChangeTo:['cold','fire']},[1],'Fiend']];
