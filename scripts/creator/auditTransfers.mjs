// Triage only. Source requirements never authorize charges or activation.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {analyze} from './spellDrafts.mjs';

const topics={
  payment:/\b(?:spend|spent|expend|pay|paid|payment|cost|hit dice|hp dice|hp die|hit die|sacrifice|consume)\b/i,
  role:/\b(?:caster|bearer|originator|your|own turn|self|wielder|wearer|ally|allies|target|creature|recipient)\b/i,
  expiry:/\b(?:expire|duration|until|ends?|concentration|rounds?|minutes?|hours?|days?|turns?|recovery|revert|permanent)\b/i,
  scaling:/\b(?:slots?|higher slot|spellcasting|spell dc|casting modifier|cantrip)\b/i
};
function terms(value){
  if(value&&typeof value==='object')
    return Object.entries(value).flatMap(([k,v])=>[k,...terms(v)]);
  return typeof value==='string'?[value]:[];
}
export function transferReport(row){
  const cards=row.steps.flatMap(([operation,when,params],index)=>{
    const text=terms([operation,when,params]).join(' ').replace(/([a-z])([A-Z])/g,'$1 $2');
    const flags=Object.keys(topics).filter(key=>topics[key].test(text));
    return flags.length?[{index,flags}]:[];
  });
  const donor=[];
  if(row.casting.materialReview)donor.push('material');
  if(row.lifecycle.concentration)donor.push('concentration');
  if(row.lifecycle.duration&&!/^instantaneous$/i.test(row.lifecycle.duration))donor.push('duration');
  if(row.targeting.shape)donor.push('area');
  return {key:row.key,donor,cards};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2])throw Error('Supply a private workshop input JSON file');
  const rows=analyze(JSON.parse(readFileSync(process.argv[2],'utf8')));
  console.log(JSON.stringify(rows.map(transferReport),null,2));
}
