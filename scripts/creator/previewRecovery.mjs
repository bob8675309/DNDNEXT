// One already-affected target. The author supplies qualified events and outcomes.
// This preview never rolls, infers eligibility, advances a clock or mutates a draft.
export function previewRecovery(rules,events) {
  if (!Array.isArray(rules)||!rules.length||rules.length>20||
      !Array.isArray(events)||events.length>100) throw Error('Check recovery rules or history length');
  const names=new Set();
  for(const r of rules){
    if(!r||typeof r.event!=='string'||!r.event.trim()||names.has(r.event)||
      (r.end===true?r.test!==undefined:typeof r.test!=='string'||!r.test.trim())||
      ['end','optional','once','advantage'].some(k=>k in r&&typeof r[k]!=='boolean')||
      ['before','onFailure'].some(k=>k in r&&typeof r[k]!=='string'))
      throw Error('Use distinct events with either end=true or a named test');
    names.add(r.event);
  }
  const used=new Set(),log=[];
  let ended=false;
  for(const e of events){
    if(ended) throw Error('Effect has ended');
    const rule=rules[e?.index];
    if(!Number.isInteger(e?.index)||!rule||used.has(e.index))throw Error('Unavailable event');
    const choices=rule.end?['end']:['pass','fail'];
    if(!choices.includes(e.outcome))throw Error('Invalid result');
    if(rule.once)used.add(e.index);
    ended=e.outcome!=='fail';
    log.push([rule.event,rule.before,rule.test,rule.advantage?'advantage':null,e.outcome,
      ended?'effect ends':rule.onFailure||'continues'].filter(Boolean).join(' · '));
  }
  return {ended,log,available:ended?[]:rules.map((_,i)=>i).filter(i=>!used.has(i))};
}
