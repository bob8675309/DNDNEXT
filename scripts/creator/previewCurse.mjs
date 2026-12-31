// One subject, one curse. The caller supplies a confirmed trigger, distinct
// dawns and resolved cure castings. No RNG, time advancement or actor writes.
export function previewCurse({progression,lifecycle},initial,history){
  const {escalation:e,cure,culmination}=lifecycle||{};
  const natural=n=>Number.isSafeInteger(n)&&n>0;
  if(!Array.isArray(progression)||progression.length!==4||
    !natural(e?.die)||!natural(e.firstThreshold)||!natural(e.increase)||
    e.when!=='dawn'||e.advance!=='roll at or below threshold'||
    lifecycle.stacking!=='cumulative, later stage wins conflicts'||
    !Array.isArray(cure?.spells)||!cure.simultaneous||!natural(cure.componentsPerCaster)||
    !natural(cure.distinctCastersPerStage)||!culmination?.clearStages||!culmination.stopChecks||
    !['pass','fail'].includes(initial)||!Array.isArray(history))throw Error('Invalid curse parameters');
  let state=initial==='pass'?'resisted':'dormant',stage=0,threshold=e.firstThreshold,lastDawn=0;
  for(const event of history){
    if(state==='dormant'&&event.kind==='trigger'&&event.event===progression[0].event){
      state='active';
      stage=1;
    }else if(state==='active'&&event.kind==='dawn'){
      if(!natural(event.day)||event.day<=lastDawn||!natural(event.roll)||event.roll>e.die)
        throw Error('Check dawn and die');
      lastDawn=event.day;
      if(event.roll<=threshold){
        stage++;
        threshold=e.firstThreshold;
        if(stage===4)state='transformed';
      }else threshold+=e.increase;
    }else if(state==='active'&&event.kind==='cure'){
      // A single entry represents one simultaneous group, never banked casts.
      const group=event.casts;
      if(!Array.isArray(group)||group.length!==stage*cure.distinctCastersPerStage||
        Array.from(group).some(c=>typeof c?.caster!=='string'||!c.caster.trim()||
          !cure.spells.includes(c.spell)||c.components!==cure.componentsPerCaster)||
        new Set(group.map(c=>c.caster.trim())).size!==group.length)
        throw Error('Check cure group');
      state='cured';
    }else if(state==='transformed'&&event.kind==='reverse'&&event.confirmedWishOrEquivalent===true){
      state='reversed';
    }else throw Error('Event unavailable');
  }
  const layers=state==='active'?progression.slice(0,stage):state==='transformed'?[progression[3]]:[];
  return {state,stage:layers.length?stage:0,nextThreshold:state==='active'?threshold:null,
    effects:structuredClone(layers.map(s=>s.effects))};
}
