// Replay one target's qualifying repeat saves only. A disputed opening save needs a ruling.
export function previewTrack(track,history,opening=track?.opening){
  if(!track || ![track.successes,track.failures].every(n=>Number.isInteger(n)&&n>=1&&n<=50)
    || ![track.onSuccess,track.onFailure].every(s=>typeof s==='string'&&s.trim())
    || !Array.isArray(history)) throw Error('Use thresholds of 1–50 and label both outcomes.');
  if(!['exclude','count'].includes(opening) || (track.opening!=='review'&&opening!==track.opening))
    throw Error('Choose how to treat the opening failure.');
  let successes=0,failures=Number(opening==='count');
  for(const roll of history){
    if(successes>=track.successes||failures>=track.failures)throw Error('Already resolved.');
    if(roll==='pass')successes++;
    else if(roll==='fail')failures++;
    else throw Error('Unknown save outcome.');
  }
  const result=successes===track.successes?track.onSuccess:failures===track.failures?track.onFailure:null;
  return {successes,failures,result};
}
