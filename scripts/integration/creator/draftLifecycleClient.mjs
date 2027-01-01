// Isolated research adapter; no deployed UI imports, publication or gameplay.
import {prepareSave,saveStoredDraft,loadStoredDraft,listStoredHistory,STORE_RPC} from './draftStoreClient.mjs';
const kinds=['spell','item','potion'];
const check=(v,m)=>{if(!v)throw new TypeError(m);};
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const rev=x=>Number.isInteger(x)&&x>=1&&x<=100;
const gen=x=>Number.isInteger(x)&&x>=0&&x<=1000000000;
const date=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const keys=(x,ks)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k));
const meta=['draft_id','kind','head_revision','generation','archived','updated_at'];
export const LIFECYCLE_RPC=Object.freeze(Object.fromEntries(['save','get','list','history','archive','purge'].map(k=>[k,'creator_draft_research_'+k+'_v2'])));
const call=async(client,op,args)=>{
 const r=await client.rpc(LIFECYCLE_RPC[op],args);
 if(r.error)throw Object.assign(new Error(r.error.message||'Draft lifecycle request failed.'),{code:r.error.code});
 return r.data;
};
function metadata(r,extra=[],draftId=r?.draft_id,allowedKinds=kinds){
 check(keys(r,[...meta,...extra])&&uuid(draftId)&&r.draft_id===draftId&&kinds.includes(r.kind)&&allowedKinds.includes(r.kind)
 &&rev(r.head_revision)&&gen(r.generation)&&typeof r.archived==='boolean'&&date(r.updated_at),'Invalid draft lifecycle metadata.');
 return {draftId,kind:r.kind,headRevision:r.head_revision,generation:r.generation,archived:r.archived,updatedAt:r.updated_at};
}
function envelope(r,options){
 const m=metadata(r,['revision','quarantined','receipt'],options.draftId,options.allowedKinds);
 check(rev(r.revision)&&r.revision<=m.headRevision&&(options.requestedRevision==null?r.revision===m.headRevision:r.revision===options.requestedRevision)
 &&typeof r.quarantined==='boolean','Invalid or unexpected lifecycle revision.');
 if(r.quarantined)check(r.receipt===null,'Quarantined content must not be returned.');
 else check(r.receipt&&r.receipt.draft_id===m.draftId&&r.receipt.kind===m.kind&&r.receipt.head_revision===m.headRevision&&r.receipt.revision===r.revision,
 'Inconsistent lifecycle receipt.');
 return {...m,revision:r.revision,quarantined:r.quarantined,view:null};
}
export function prepareLifecycleSave(o){
 check(gen(o.generation),'Invalid lifecycle generation.');
 return {...prepareSave(o),p_generation:o.generation};
}
export async function saveLifecycleDraft(client,o){
 const args=prepareLifecycleSave(o),r=await call(client,'save',args);
 const m=envelope(r,{draftId:o.draftId,allowedKinds:[args.p_contract.draft.kind],requestedRevision:o.expectedRevision+1});
 check(!m.quarantined&&!m.archived&&m.generation===o.generation,'Unexpected saved lifecycle.');
 const view=await saveStoredDraft({rpc:async(name)=>{check(name===STORE_RPC.save,'Invalid save adapter.');return {data:r.receipt};}},o);
 return {...view,...m,view:view.view};
}
export async function loadLifecycleDraft(client,{draftId,requestedRevision=null,allowedKinds=kinds}){
 check(uuid(draftId)&&(requestedRevision===null||rev(requestedRevision)),'Invalid lifecycle lookup.');
 const r=await call(client,'get',{p_draft_id:draftId,p_revision:requestedRevision});
 if(r===null)return null;
 const m=envelope(r,{draftId,requestedRevision,allowedKinds});
 if(m.quarantined)return m;
 // The existing canonical reader is an independent fail-closed boundary.
 // Invalid legacy data must never be turned into editable or executable content.
 const view=await loadStoredDraft({rpc:async()=>({data:r.receipt})},{draftId,requestedRevision,allowedKinds});
 return {...view,...m,view:view.view};
}
export async function listLifecycleDrafts(client,{kind=null,archived=false}={}){
 check((kind===null||kinds.includes(kind))&&(archived===null||typeof archived==='boolean'),'Invalid lifecycle list filter.');
 const rows=await call(client,'list',{p_kind:kind,p_archived:archived});
 check(Array.isArray(rows)&&rows.length<=100,'Invalid lifecycle list.');
 const seen=new Set();
 return rows.map(r=>{
  const m=metadata(r,['quarantined','name'],r?.draft_id,kind===null?kinds:[kind]);
  check(!seen.has(m.draftId)&&(archived===null||m.archived===archived)&&typeof r.quarantined==='boolean'
  &&typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=300&&(!r.quarantined||r.name==='Quarantined draft'),'Invalid lifecycle list row.');
  seen.add(m.draftId);return {...m,quarantined:r.quarantined,name:r.name};
 });
}
export function listLifecycleHistory(client,draftId){
 return listStoredHistory({rpc:async(name,p)=>{check(name===STORE_RPC.history,'Invalid history adapter.');return {data:await call(client,'history',p)};}},draftId);
}
function transitionArgs(o){
 check(uuid(o.draftId)&&uuid(o.requestId)&&rev(o.expectedRevision)&&gen(o.generation),'Invalid lifecycle request.');
 return {p_draft_id:o.draftId,p_request_id:o.requestId,p_expected_revision:o.expectedRevision,p_generation:o.generation};
}
export async function setLifecycleArchived(client,o){
 check(typeof o.archived==='boolean','Archive state required.');
 const r=await call(client,'archive',{...transitionArgs(o),p_archived:o.archived});
 const m=metadata(r,['request_id','replayed'],o.draftId);
 check(r.request_id===o.requestId&&m.archived===o.archived&&m.generation===o.generation+1&&m.headRevision===o.expectedRevision&&typeof r.replayed==='boolean','Invalid archive receipt.');
 return {...m,requestId:r.request_id,replayed:r.replayed};
}
export async function purgeLifecycleDraft(client,o){
 check(o.confirm===true&&o.generation>0,'Explicit permanent removal confirmation required.');
 const r=await call(client,'purge',{...transitionArgs(o),p_confirm:true});
 check(keys(r,['draft_id','request_id','head_revision','generation','purged_at','purged','replayed'])&&r.draft_id===o.draftId&&r.request_id===o.requestId
 &&r.head_revision===o.expectedRevision&&r.generation===o.generation&&r.purged===true&&date(r.purged_at)&&typeof r.replayed==='boolean','Invalid purge receipt.');
 return {draftId:r.draft_id,requestId:r.request_id,headRevision:r.head_revision,generation:r.generation,purgedAt:r.purged_at,purged:true,replayed:r.replayed};
}
