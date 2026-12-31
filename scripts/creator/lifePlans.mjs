// Edition-specific source notes for draft review only.
export const lifePlans={};
for(const source of ['PHB','XPHB']){
  const modern=source==='XPHB';
  const add=(slug,...cards)=>{lifePlans[slug+'|'+source]=cards};
  const returnGate=(limit,unit,extra={},legacyConfirmation=false)=>['review revival',
    extra.absentBody?'touch remains or name if body no longer exists':
    extra.require?'touch dead humanoid or fragment':'touch dead creature',{
      limit,unit,inclusive:true,clock:'elapsed after applicable preservation',
      soul:modern?{consent:'may refuse',knowsCaster:true,source:'2024 Dead glossary'}:
        legacyConfirmation?{consent:'DM confirmation',review:'verify legacy general consent rule for Revivify'}:
        {consent:'willing',free:true,source:'spell'},
      ...(modern&&{onReturn:{ongoingUnlessRemoved:['conditions','magical contagions','curses'],
        exhaustionReduction:1,attunement:'ended'}}),
      ...extra,...(extra.excludeUndead&&{undeadCheck:modern?'at death':'current'})
    }];
  const ordeal=['recovery penalty','after return',{initial:-4,tests:modern?'D20 tests':'attacks, saves, ability checks',
    perLongRest:1,cap:0},[1]];
  const cleanse=modern?['poison']:['poison','nonmagical disease'];
  add('gentle-repose',
    ['preserve','touch remains',{prevent:['decay','becoming undead']}],
    ['pause clock','during protection',{exclude:'protected days from revival window'},[0]]);
  add('revivify',
    returnGate(1,'minute',{excludeOldAge:true},true),
    ['revive','eligible',{hp:1,replaceParts:false},[0]]);
  add('raise-dead',
    returnGate(10,'days',{excludeUndead:true,requireVitalParts:true}),
    ['revive','eligible',{hp:1,closeFatalWounds:true,replaceParts:false,cleanse},[0]],ordeal);
  add('resurrection',
    returnGate(100,'years',{excludeUndead:true,excludeOldAge:true}),
    ['revive','eligible',{hp:'full',closeFatalWounds:true,replaceParts:true,cleanse},[0]],ordeal,
    ['caster strain','dead at least '+(modern?'365 days':'one year'),{
      prevent:'casting',disadvantage:ordeal[2].tests,until:'caster finishes long rest'},[1]]);
  add('true-resurrection',
    returnGate(200,'years',{excludeOldAge:true,absentBody:'speak name instead of touching',spaceWithinFt:10}),
    ['revive','eligible',{hp:'full',repairAndReplace:true,closeAllWounds:true,undoUndeath:true,
      cleanse:['poison','curses',modern?'magical contagions':'diseases']},[0]],
    ['create body','original no longer exists',{unoccupied:true,withinFt:10},[0,1]]);
  add('reincarnate',
    returnGate(10,'days',{require:'humanoid or fragment',humanoidRequired:true,allowFragment:true}),
    ['create body','eligible',{species:modern?'d10 or DM playable choice':'d100 or DM choice',adultRequired:!modern,
      ...(modern?{speciesChoicesBy:'returning creature',byD10:['aasimar','dragonborn','dwarf','elf','gnome','goliath','halfling','human','orc','tiefling']}:
        {d100InclusiveMax:[4,13,21,25,34,42,46,52,56,60,68,76,96,100],
          forms:['dragonborn','hill dwarf','mountain dwarf','drow','high elf','wood elf','forest gnome','rock gnome',
            'half-elf','half-orc','lightfoot halfling','stout halfling','human','tiefling']})},[0]],
    ['swap traits','soul enters body',{replace:'species traits',keep:['memories','other capabilities']},[1]]);
  for(const [slug,slot,count,sides,step,targets] of [
    ['cure-wounds',1,modern?2:1,8,modern?2:1,{touch:true,max:1}],
    ['mass-cure-wounds',5,modern?5:3,8,1,{radiusFt:30,visibleCenter:modern,max:6}],
    ['mass-healing-word',3,modern?2:1,4,1,{visible:true,max:6}],
    ['prayer-of-healing',2,2,8,1,modern?{remainInRange:true,max:5}:{visible:true,max:6}]
  ]){
    const rest=modern&&slug==='prayer-of-healing';
    add(slug,
      ['choose creatures','within range',{...targets,...(rest&&{lockout:'until recipient finishes long rest'})}],
      ['heal','each eligible recipient',{healing:{slot,count,sides,step,modifier:!rest,
        excluded:modern?[]:['undead','construct']}},[0]],
      ...(rest?[['rest benefit','eligible recipient',{type:'short rest'},[0]]]:[]));
  }
  add('heroes-feast',
    ['consume','complete meal',{hours:1,max:12,...(modern&&{placement:'adjacent unoccupied 10 ft cube on surface'})}],
    ['ward','meal completed',{hours:24,...(modern?{resist:'poison damage',immune:['frightened','poisoned']}:
      {cleanse:['disease','poison'],immune:['poison','frightened'],advantage:'WIS saves'})},[0]],
    ['raise maximum HP','meal completed',{dice:'2d10',gainSameHP:true,hours:24},[0]]);
  add('harm',
    ['save','visible creature',{ability:'CON'}],
    ['damage','resolve save',{type:'necrotic',dice:'14d6',success:'half',...(!modern&&{currentHPFloor:1})},[0]],
    ['reduce maximum HP','failure only',{amount:'necrotic damage taken',...(modern?{maxHPFloor:1}:{hours:1,earlyEnd:'disease removal'})},[1]]);
  add('feign-death',
    ['appear dead','willing touch',{fool:'inspection and status spells',...(!modern&&{dismiss:'action and touch'})}],
    ['condition','while active',{apply:['blinded','incapacitated'],speed:0},[0]],
    ['ward','while active',{resist:'all except psychic',...(modern?{immune:'poisoned'}:{suspend:['disease','poison']})},[0]]);
  add('circle-of-power',
    ['aura','follow caster',{radiusFt:30,targets:'self and allies'}],
    ['advantage','inside aura',{savesAgainst:'spells and magical effects'},[0]],
    ['prevent damage','successful qualifying save',{replace:'half damage with zero'},[1]]);
  add('holy-aura',
    ['select','chosen creatures within 30 ft',{eligibility:modern?'while inside':'at cast',...(!modern&&{dimFt:5})}],
    ['ward','eligible',{advantage:'all saves',disadvantage:'incoming attacks by others'},[0]],
    ['save','fiend or undead hits protected target in melee',{ability:'CON',failure:'blind',
      until:modern?'end of attacker next turn':'spell ends'},[0]]);
  add('antilife-shell',
    ['barrier','follow caster',{radiusFt:10,except:['construct','undead']}],
    ['block','affected creatures',{deny:['pass','reach through'],allow:['spells','ranged and reach weapons']},[0]],
    ['end','caster movement forces crossing',{endSpell:true},[0]]);
  add('globe-of-invulnerability',
    ['barrier','center on cast location',{stationary:true,radiusFt:10}],
    ['exclude effects','spell originates outside',{maxSpellLevel:5,perSlotAboveSix:1,canTarget:true,excludeAreaInside:true,
      ...(!modern&&{ignoreIncomingUpcast:true})},[0]]);
  add('fire-shield',
    ['light','self',{brightFt:10,additionalDimFt:10,...(!modern&&{dismiss:'action'})}],
    ...['Warm','Chill'].flatMap((path,i)=>[
      ['resistance','while active',{type:i?'fire':'cold'},[0],path],
      ['retaliate','melee hit within 5 ft',{target:'attacker',type:i?'cold':'fire',dice:'2d8'},[1+2*i],path]
    ]));
  add('blade-ward',modern?['subtract','attack roll against caster',{dice:'1d4'}]:
    ['resistance','weapon attacks',{types:['bludgeoning','piercing','slashing'],until:'end of caster next turn'}]);
  add('mage-armor',
    ['base AC','willing unarmored touch',{base:13,add:'DEX modifier'}],
    ['end','dons armor',{...(!modern&&{dismiss:'action'})},[0]]);
  add('shield-of-faith',['bonus','chosen creature',{stat:'AC',value:2}]);
  add('finger-of-death',
    ['save','visible creature',{ability:'CON'}],
    ['damage','resolve save',{dice:'7d8',add:30,type:'necrotic',success:'half'},[0]],
    ['reanimate','humanoid killed by this spell',{when:'caster next turn starts',form:'zombie',
      orders:'verbal',...(!modern&&{permanentControl:true})},[1]]);
  add('circle-of-death',
    ['save','each creature in sphere',{ability:'CON',radiusFt:60}],
    ['damage','resolve save',{dice:modern?'8d8':'8d6',type:'necrotic',success:'half',perSlotAboveSix:modern?'2d8':'2d6'},[0]]);
  add('inflict-wounds',
    modern?['save','touch',{ability:'CON'}]:['attack','within reach',{type:'melee spell'}],
    ['damage',modern?'resolve save':'hit',{dice:modern?'2d10':'3d10',type:'necrotic',perSlotAboveOne:'1d10',...(modern&&{success:'half'})},[0]]);
}
