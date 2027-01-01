// Creator authoring contract, NOT an execution or persistence contract.
// Accept the workshop's exported draft JSON or our explicit versioned draft.
// Workspace files (private scenarios and source snapshots) stay in the workshop.
import {previewCreatorEffect} from './previewCreatorEffect.mjs';

export const CREATOR_DRAFT_FORMAT = 'DNDNext-creator-draft-1';
export const CREATOR_DRAFT_MAX_CHARS = 5000000;
export const CREATOR_DRAFT_MAX_BYTES = 20000000;
const kinds = ['spell','item','potion'];
const draftKeys = ['draftOnly','kind','name','sourceKey','activation','targeting','lifecycle','blocks','review'];
const derivedKeys = ['componentPreview','sharedCosts','termReview','assignmentReview','resourceReview','dependencyWarnings','diceReview'];
const blockKeys = ['sourceKey','index','operation','path','when','params','requires','field','start','end','topics','assignment','terms','links','extraCosts','previousSource'];
const record = v => v!==null && typeof v==='object' && !Array.isArray(v) && Object.getPrototypeOf(v)===Object.prototype;
const string = v => typeof v==='string';
const label = v => string(v) && v.trim().length>0 && v.length<=300;
const index = v => Number.isSafeInteger(v) && v>=0;
const sourceKey = v => string(v) && (v==='custom' || /^[a-z0-9][a-z0-9-]*\|[A-Z0-9-]+$/.test(v)) && v.length<=240;
const stringRecord = v => record(v) && Object.values(v).every(string);
const strings = v => Array.isArray(v) && v.every(string);
const check = (ok,message) => { if (!ok) throw new TypeError(message); };
function keys(value,allow,message) {
  check(record(value)&&Object.keys(value).every(k=>allow.includes(k)),message);
}

function inspectJson(value) {
  let entries=0;
  function visit(v,depth) {
    check(++entries<=200000 && depth<=40,'Draft structure exceeds review limits.');
    if (v===null || string(v) || typeof v==='boolean') return;
    if (typeof v==='number') {
      check(Number.isFinite(v),'Non-finite draft number.');
      return;
    }
    check(Array.isArray(v)||record(v),'Expected JSON data.');
    check(Object.keys(v).length<=1000,'Too many entries in a draft field.');
    for (const [k,item] of Object.entries(v)) {
      check(!['__proto__','constructor','prototype'].includes(k),'Unsafe draft key.');
      visit(item,depth+1);
    }
  }
  visit(value,0);
}

function validateBlock(b,i) {
  const fail='Invalid effect card '+(i+1)+'.';
  keys(b,blockKeys,fail);
  check(sourceKey(b.sourceKey)&&label(b.operation)&&label(b.when)&&record(b.params),fail);
  if (b.sourceKey==='custom') {
    check(!['index','requires','path','field','start','end','topics'].some(k=>Object.hasOwn(b,k)),fail);
    if (Object.hasOwn(b,'previousSource')) {
      // Retained, unverified historical evidence; never restore the active link.
      const h=b.previousSource;
      check(Array.isArray(h)&&sourceKey(h[0])&&h[0]!=='custom'&&
        ((h.length===3&&index(h[1])&&Array.isArray(h[2]))||(h.length===2&&record(h[1]))),fail);
    }
  } else {
    check(!Object.hasOwn(b,'previousSource'),fail);
    if (Object.hasOwn(b,'index')) {
      check(index(b.index)&&Array.isArray(b.requires)&&b.requires.every(j=>index(j)&&j<b.index)&&
        (b.path===null||label(b.path))&&
        !['field','start','end','topics'].some(k=>Object.hasOwn(b,k)),fail);
    } else {
      check(label(b.field)&&index(b.start)&&index(b.end)&&b.end>=b.start&&strings(b.topics)&&
        !Object.hasOwn(b,'requires')&&!Object.hasOwn(b,'path'),fail);
    }
  }
  for (const k of ['assignment','terms','links'])
    if (Object.hasOwn(b,k)) check(stringRecord(b[k]),fail);
  if (Object.hasOwn(b,'extraCosts'))
    check(Array.isArray(b.extraCosts)&&b.extraCosts.length<=100&&b.extraCosts.every(stringRecord),fail);
}

// Parse JSON, not arbitrary objects with getters. Copy only draft fields. Never
// use caller-supplied preview summaries, authority, catalog payloads or recipes.
export function readCreatorDraft(text,allowedKinds=kinds) {
  check(string(text)&&text.length<=CREATOR_DRAFT_MAX_CHARS,'Draft file exceeds review limit.');
  check(Array.isArray(allowedKinds)&&allowedKinds.length>0&&allowedKinds.every(k=>kinds.includes(k)),'Invalid editor kinds.');
  const raw=JSON.parse(text);
  inspectJson(raw);
  check(record(raw),'Expected a draft object.');
  let d=raw;
  if (Object.hasOwn(raw,'format')) {
    check(raw.format===CREATOR_DRAFT_FORMAT,'Use Export draft JSON, not a workspace or catalog-import file.');
    keys(raw,['format','draft'],'Unexpected versioned draft fields.');
    d=raw.draft;
    keys(d,draftKeys,'Unexpected versioned draft fields.');
  } else keys(d,[...draftKeys,...derivedKeys],'Unexpected workshop draft fields.');
  check(d.draftOnly===true&&kinds.includes(d.kind)&&allowedKinds.includes(d.kind),'Draft kind does not match this editor.');
  check(label(d.name)&&sourceKey(d.sourceKey)&&record(d.activation)&&record(d.targeting)&&record(d.lifecycle)&&
    Array.isArray(d.blocks)&&d.blocks.length<=500,'Invalid draft identity or envelope.');
  if (Object.hasOwn(d,'review')) check(strings(d.review),'Invalid review notes.');
  d.blocks.forEach(validateBlock);
  const draft=Object.fromEntries(draftKeys.filter(k=>Object.hasOwn(d,k)).map(k=>[k,d[k]]));
  return {format:CREATOR_DRAFT_FORMAT,draft};
}

// Narrowly project already-reviewed *display* effects; preserve all other
// fields verbatim as authoring data. No automatic conversion into P1 recipes.
function partialPreview(d,b) {
  if (b.previousSource) return null;
  let effect;
  if (b.operation==='condition'&&['poisoned','restrained'].includes(b.params.condition))
    effect={kind:'condition',condition:b.params.condition};
  else if (b.operation==='light'&&Object.hasOwn(b.params,'brightFt')&&Object.hasOwn(b.params,'additionalDimFt'))
    effect={kind:'light',brightFeet:b.params.brightFt,additionalDimFeet:b.params.additionalDimFt};
  else if (b.operation==='reveal') effect={kind:'reveal'};
  else return null;
  // Potions share the item preview vocabulary, not its activation semantics.
  try { return previewCreatorEffect({kind:d.kind==='spell'?'spell':'item',id:b.sourceKey},effect); }
  catch { return null; }
}

export function previewCreatorDraft(text,allowedKinds=kinds) {
  const contract=readCreatorDraft(text,allowedKinds),d=contract.draft;
  const seen=new Map();
  const cards=d.blocks.map((b,position)=>{
    const issues=[];
    if (Object.hasOwn(b,'index')) {
      const prior=seen.get(b.sourceKey)||new Set();
      for (const j of b.requires) if (!prior.has(j)) issues.push('Missing earlier source card '+(j+1)+'.');
      if (prior.has(b.index)) issues.push('Repeated source card; review stacking and separate uses.');
      prior.add(b.index);seen.set(b.sourceKey,prior);
    }
    const preview=partialPreview(d,b);
    return {position,operation:b.operation,sourceKey:b.sourceKey,
      disposition:preview?'partial-preview':'manual-review',
      recovered:!!b.previousSource,issues,preview};
  });
  return {contract,previewOnly:true,executable:false,sourceVerified:false,requiresRuleReview:true,cards,
    partialCount:cards.filter(c=>c.preview).length,manualCount:cards.filter(c=>!c.preview).length};
}
