// One affected subject. This is a review cursor, not an automatic rules clock.
export function previewStages(progression,position){
  if(!Array.isArray(progression)||!progression.length||progression.length>50||
    Array.from(progression).some(s=>typeof s?.event!=='string'||!s.event.trim()||
      !s.effects||typeof s.effects!=='object'||Array.isArray(s.effects)||!Object.keys(s.effects).length))
    throw Error('Provide 1–50 steps with an event and an effects object.');
  if(!Number.isInteger(position)||position<0||position>progression.length)
    throw Error('Invalid step.');
  return {current:progression[position-1]||null,next:progression[position]||null,total:progression.length};
}
