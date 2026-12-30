// Timing only. The author supplies qualifying events, never coordinates or live game state.
// A timeline is scoped to one instance, one trigger card and one creature.
export function previewTiming(timing,sequence) {
  const allowed=['appear','start','enter','overtaken','ram','travel','end'];
  const {events,limit}=timing||{};
  if(!Array.isArray(events)||!events.length||!Array.from(events).every(e=>allowed.includes(e))||
     !['each','first-entry','once'].includes(limit)||!Array.isArray(sequence)||sequence.length>100)
    throw Error('Check events, timing limit and timeline length.');
  let used=false,entered=false,turn=1;
  return Array.from(sequence,event=>{
    if(event==='next'){
      used=entered=false;
      return {turn:++turn,event,eligible:false,reason:'fresh turn'};
    }
    if(!allowed.includes(event))throw Error('Unknown event');
    let reason='';
    if(!events.includes(event))reason='not a trigger';
    else if(limit==='once' && used)reason='already triggered this turn';
    else if(limit==='first-entry' && entered && event==='enter')reason='repeat entry';
    if(event==='enter')entered=true;
    if(!reason)used=true;
    return {turn,event,eligible:!reason,reason:reason||'trigger'};
  });
}
