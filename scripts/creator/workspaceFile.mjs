import {sameDiceValue} from './auditDiceChains.mjs';
import {assignmentOptions} from './effectAssignments.mjs';
import {termFields} from './resourceTermsDraft.mjs';

export function sourceRecord(b,catalog){
  if(b.sourceKey==='custom'&&b.index===undefined)return null;
  const row=catalog.get(b.sourceKey);
  if(!row)throw Error('Source unavailable: '+b.sourceKey);
  if(Number.isInteger(b.index)){
    const step=row.steps[b.index];
    if(!step||!sameDiceValue(step[3]||[],b.requires)|| (step[4]||null)!==b.path)
      throw Error('Source card or prerequisites changed: '+b.sourceKey);
    return [b.sourceKey,b.index,step];
  }
  const c=row.clauses.find(v=>v.field===b.field&&v.start===b.start&&v.end===b.end);
  if(!c||!sameDiceValue(c.topics,b.topics))throw Error('Clause unavailable: '+b.sourceKey);
  return [b.sourceKey,c];
}

export function workspaceFile(draft,scenarios,materials,catalog){
  return {format:'DNDNext-workshop-1',draft,scenarios:[...scenarios],materials,
    origins:draft.blocks.map(b=>sourceRecord(b,catalog))};
}

export function restoreWorkspace(text,catalog){
  const check=(ok,message='Invalid workshop file.')=>{if(!ok)throw Error(message)};
  const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const string=v=>typeof v==='string';
  check(text.length<=5000000,'File exceeds workshop limit.');
  const file=JSON.parse(text);
  function inspect(v,depth){
    check(depth<48&&!(typeof v==='number'&&!Number.isFinite(v)));
    if(v&&typeof v==='object')for(const [key,value] of Object.entries(v)){
      check(!['__proto__','constructor','prototype'].includes(key));
      inspect(value,depth+1);
    }
  }
  inspect(file,0);
  check(object(file));
  const legacy=!Object.hasOwn(file,'format');
  check(legacy||file.format==='DNDNext-workshop-1','Unsupported workshop version.');
  const d=legacy?file:file.draft;
  check(object(d)&&d.draftOnly===true&&['spell','item','potion'].includes(d.kind)&&
    string(d.name)&&catalog.has(d.sourceKey)&&Array.isArray(d.blocks)&&d.blocks.length<=500&&
    object(d.activation)&&object(d.targeting)&&object(d.lifecycle));
  const options=assignmentOptions(d.kind);
  const fields=termFields();
  const strings=x=>object(x)&&Object.values(x).every(string);
  for(const b of d.blocks){
    check(object(b)&&string(b.sourceKey)&&string(b.operation)&&string(b.when)&&object(b.params));
    check(b.index===undefined||Number.isInteger(b.index));
    if(b.index===undefined)check(b.requires===undefined&&b.path===undefined);
    else check(b.sourceKey!=='custom');
    if(b.topics!==undefined)check(Array.isArray(b.topics)&&b.topics.every(string));
    if(b.assignment!==undefined)check(strings(b.assignment)&&Object.entries(b.assignment).every(([k,v])=>
      Object.hasOwn(options,k)&&(!v||options[k].includes(v))));
    if(b.terms!==undefined)check(strings(b.terms)&&Object.entries(b.terms).every(([k,v])=>
      Object.hasOwn(fields,k)&&(!fields[k][1]||fields[k][1].includes(v))));
    if(b.links!==undefined)check(strings(b.links)&&Object.keys(b.links).every(k=>['pool','payment','capacity','limitGroup'].includes(k)));
    if(b.extraCosts!==undefined)check(Array.isArray(b.extraCosts)&&b.extraCosts.length<=100&&
      b.extraCosts.every(x=>strings(x)&&(!x.unit||fields.unit[1].includes(x.unit))));
  }
  const origins=d.blocks.map(b=>sourceRecord(b,catalog));
  if(!legacy)check(sameDiceValue(file.origins,origins),'Source definitions changed. Open with the original workshop.');
  const materials=legacy?file.componentPreview?.settings:file.materials;
  if(!legacy||materials!==undefined)check(object(materials)&&typeof materials.ordinary==='boolean'&&typeof materials.expensive==='boolean');
  const entries=legacy?[]:file.scenarios;
  check(Array.isArray(entries)&&entries.length<=100);
  const scenarios=new Map();
  for(const pair of entries){
    check(Array.isArray(pair)&&pair.length===2);
    const [key,stages]=pair;
    check(string(key)&&key.trim()&&!scenarios.has(key)&&Array.isArray(stages)&&stages.length&&stages.length<=200);
    for(const s of stages){
      check(object(s)&&s.type==='activate'&&typeof s.consent==='boolean'&&string(s.useName)&&
        (s.phase===''||options.timing.includes(s.phase))&&object(s.steps)&&
        fields.scale[1].every(k=>Number.isSafeInteger(s.steps[k])&&s.steps[k]>=0));
      check(Array.isArray(s.cards)&&s.cards.length&&new Set(s.cards).size===s.cards.length&&s.cards.every(i=>{
        const b=d.blocks[i];return Number.isInteger(i)&&b&&(b.terms||b.links||b.extraCosts);
      }),'Scenario references an unavailable card.');
    }
    scenarios.set(key,stages);
  }
  // Never trust previously exported warnings, previews or execution state.
  const draft={};
  for(const key of ['kind','sourceKey','draftOnly','name','activation','targeting','lifecycle','blocks','review'])
    if(Object.hasOwn(d,key))draft[key]=d[key];
  return {draft,materials,scenarios,legacy};
}
