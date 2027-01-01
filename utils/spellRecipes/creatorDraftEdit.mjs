// Pure transactional authoring operations. The original reader is the sole
// canonical boundary; every edit is re-read before it is returned.
import {previewCreatorDraft,CREATOR_DRAFT_FORMAT,CREATOR_DRAFT_MAX_CHARS} from './creatorDraft.mjs';

const own=(v,k)=>Object.hasOwn(v,k);
const check=(ok,message)=>{if(!ok)throw new TypeError(message);};
const kinds=['spell','item','potion'];
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const only=(row,keys)=>check(record(row)&&Object.keys(row).every(k=>keys.includes(k)),'Unexpected edit fields.');
const headerFields=['name','activation','targeting','lifecycle'];
const cardFields=['operation','when','params','assignment','terms','links','extraCosts'];
const optional=['assignment','terms','links','extraCosts'];

const templates={
 custom:{operation:'custom',when:'activation',params:{}},
 damage:{operation:'damage',when:'activation',params:{dice:'1d6',type:'fire'}},
 heal:{operation:'heal',when:'activation',params:{dice:'1d6'}},
 'temporary HP':{operation:'temporary HP',when:'activation',params:{amount:5}},
 save:{operation:'save',when:'activation',params:{ability:'DEX'}},
 condition:{operation:'condition',when:'activation',params:{condition:'poisoned'}},
 light:{operation:'light',when:'activation',params:{brightFt:10,additionalDimFt:10}},
 reveal:{operation:'reveal',when:'activation',params:{}},
 speed:{operation:'speed',when:'activation',params:{addFt:10}},
 resist:{operation:'resist',when:'activation',params:{type:'fire'}},
 'grant sense':{operation:'grant sense',when:'activation',params:{mode:'darkvision',rangeFt:60}},
 teleport:{operation:'teleport',when:'activation',params:{maxFt:30}},
 area:{operation:'area',when:'activation',params:{shape:'sphere',radiusFt:10}}
};
export const CREATOR_EFFECT_TEMPLATES=Object.freeze(Object.keys(templates));

const envelope=(kind)=>({
 draftOnly:true,kind,name:'Untitled '+kind,sourceKey:'custom',
 activation:kind==='potion'?{trigger:'drink',resource:'one dose'}:kind==='item'?{trigger:'choose trigger',resource:'choose charge policy'}:{},
 targeting:kind==='potion'?{recipient:'drinker'}:{},
 lifecycle:{},blocks:[],
 review:['source eligibility and full text','dependencies and ordering','scaling and costs','targets and DC','duration, concentration and stacking','authority and replay']
});
const project=(draft,allowedKinds)=>previewCreatorDraft(JSON.stringify({format:CREATOR_DRAFT_FORMAT,draft}),allowedKinds);

export function createCreatorDraft(kind,allowedKinds=kinds) {
 check(kinds.includes(kind),'Unknown draft kind.');
 return project(envelope(kind),allowedKinds);
}

// Keys are source-qualified indices and diagnostic text, not mutable list
// positions. Compare multiplicity so a previously imported problem cannot
// excuse a newly broken chain or extra duplicate identity.
function issueCounts(view) {
 const counts=new Map();
 for(const card of view.cards) {
   const b=view.contract.draft.blocks[card.position];
   for(const issue of card.issues) {
     const key=JSON.stringify([b.sourceKey,b.index,issue]);
     counts.set(key,(counts.get(key)||0)+1);
   }
 }
 return counts;
}
function preserveDependencies(before,after) {
 const prior=issueCounts(before);
 for(const [key,count] of issueCounts(after))
   check(count<=(prior.get(key)||0),'This change would break a source prerequisite or duplicate a source card. Move or remove dependent cards first.');
}

// Accept JSON, including actions, not arbitrary JS objects or caller-supplied
// authority. A bad edit cannot mutate the previous draft; UI retains it.
// JSON.stringify silently turns Infinity into null. Reject overflowing numeric
// literals and unsafe keys before any parsed edit or field is reserialized.
export function parseCreatorEditJson(text) {
 check(typeof text==='string'&&text.length<=CREATOR_DRAFT_MAX_CHARS,'Edit exceeds review limit.');
 return JSON.parse(text,(key,value)=>{
   check(!['__proto__','constructor','prototype'].includes(key),'Unsafe edit key.');
   check(typeof value!=='number'||Number.isFinite(value),'Non-finite draft number.');
   return value;
 });
}
export function editCreatorDraft(draftText,actionText,allowedKinds=kinds) {
 const before=previewCreatorDraft(draftText,allowedKinds);
 const action=parseCreatorEditJson(actionText);
 check(record(action),'Expected an edit object.');
 const d=before.contract.draft;
 const locate=()=>{check(Number.isSafeInteger(action.position)&&action.position>=0&&action.position<d.blocks.length,'Effect card no longer exists.');return d.blocks[action.position];};
 switch(action.type) {
 case 'header':
   only(action,['type','changes']);only(action.changes,headerFields);
   for(const k of headerFields)if(own(action.changes,k))d[k]=action.changes[k];
   break;
 case 'card': {
   only(action,['type','position','changes']);only(action.changes,cardFields);
   const b=locate();
   for(const k of cardFields)if(own(action.changes,k)){
     if(optional.includes(k)&&action.changes[k]===null)delete b[k];
     else b[k]=action.changes[k];
   }
   break;
 }
 case 'add': {
   only(action,['type','template']);
   check(typeof action.template==='string'&&own(templates,action.template),'Unknown effect template.');
   d.blocks.push({sourceKey:'custom',...structuredClone(templates[action.template])});
   break;
 }
 case 'move': {
   only(action,['type','position','direction']);locate();
   check(action.direction===1||action.direction===-1,'Invalid move direction.');
   const next=action.position+action.direction;
   check(next>=0&&next<d.blocks.length,'Effect card is already at the edge.');
   const [b]=d.blocks.splice(action.position,1);d.blocks.splice(next,0,b);
   break;
 }
 case 'remove':
   only(action,['type','position']);locate();d.blocks.splice(action.position,1);break;
 default: throw new TypeError('Unknown draft edit.');
 }
 // before owns its parsed data; re-read unmodified input for the comparison.
 const after=project(d,allowedKinds);
 preserveDependencies(previewCreatorDraft(draftText,allowedKinds),after);
 return after;
}
