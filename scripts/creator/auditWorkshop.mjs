// Offline source-review inventory. A silent record is not proof of completeness.
import {plans} from './spellPlans.mjs';
import {pathToFileURL} from 'node:url';

const groups = {
  'Feedback and stacking':['warding-bond','tether-essence','circle-of-scarlet','dark-sacrament','mortality','shroud-blood'],
  'Timing and lifecycle':['consumption','true-polymorph','flame-arrows','wall-of-thorns','creeping-death','little-death',
    'evards-black-tentacles','flesh-to-stone','arboreal-curse'],
  'DM or controller decision':['zone-of-truth','dominate-person','dominate-beast','dominate-monster','move-earth','wish','imprisonment'],
  'Revival eligibility':['raise-dead','resurrection','true-resurrection','revivify','reincarnate'],
  'Rule clarification':['investiture-of-venom','somnolence','maelfas-quickened-class','dirge','earth-worm','flense',
    'suffocate','theft-of-vitae','leomunds-tiny-hut','magic-missile','hunters-mark']
};
function markers(value,field=''){
  if(value && typeof value==='object'){
    return Object.entries(value).flatMap(([key,child])=>markers(child,field?field+'.'+key:key));
  }
  if(typeof value!=='string')return [];
  if(/(?:^|\.)(?:\w*review)(?:\.|$)/i.test(field)||/\breview\b|\bunspecified\b|\bunresolved\b|\bmissing\b/i.test(value)){
    return [{field,note:value}];
  }
  return [];
}
export function auditWorkshop(registry=plans){
  const queue=[];
  for(const [key,steps] of Object.entries(registry)){
    const findings=steps.flatMap(([, ,params],i)=>markers(params).map(m=>({...m,card:i+1})));
    if(!findings.length)continue;
    const slug=key.split('|')[0];
    const group=slug.startsWith('curse-of-')?'Curse stages':
      Object.keys(groups).find(g=>groups[g].includes(slug))||'Unclassified';
    queue.push({key,group,explicit:steps.some(c=>Object.hasOwn(c[2],'review')),findings});
  }
  return queue.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
}
// Keep deliberate manual decisions visible separately from unresolved text.
export function decisionRegister(registry=plans){
  const records=[];
  for(const [key,steps] of Object.entries(registry)){
    steps.forEach(([, ,params],index)=>{
      for(const field of ['control','approval','decision','stability','speech']){
        const rule=params[field];
        if(rule?.by==='DM'||rule?.transferOwnership===false)
          records.push({key,card:index+1,field,rule:structuredClone(rule)});
      }
    });
  }
  return records.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(process.argv.includes('--decisions')?decisionRegister():auditWorkshop(),null,2));
}
