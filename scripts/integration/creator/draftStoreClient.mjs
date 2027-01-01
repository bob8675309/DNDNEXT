// Research transport, not imported by the deployed creator UI.
// Use only the signed user session, never a service key or actor parameter.
import {readCreatorDraft,previewCreatorDraft} from '../../../utils/spellRecipes/creatorDraft.mjs';
const check=(v,m)=>{if(!v)throw new TypeError(m);};
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const revision=x=>Number.isInteger(x)&&x>=0&&x<=100;
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const kinds=['spell','item','potion'];
const date=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const sameKeys=(x,ks)=>record(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k));
export const STORE_RPC=Object.freeze({save:'creator_draft_research_save_v1',get:'creator_draft_research_get_v1',
 list:'creator_draft_research_list_v1',history:'creator_draft_research_history_v1'});
export const STORE_MAX_WIRE_BYTES=200*1024; // conservative client limit; DB counts JSONB text separately

export function prepareSave({draftId,expectedRevision,requestId,draftText,restoreRevision=null,allowedKinds=kinds}){
 check(uuid(draftId)&&uuid(requestId)&&revision(expectedRevision),'Invalid save identity or revision.');
 check(restoreRevision===null||(revision(restoreRevision)&&restoreRevision>=1&&restoreRevision<=expectedRevision),'Invalid restore revision.');
 const p_contract=readCreatorDraft(draftText,allowedKinds);
 check(new TextEncoder().encode(JSON.stringify(p_contract)).length<=STORE_MAX_WIRE_BYTES,'Draft exceeds saved draft size limit.');
 return {p_draft_id:draftId,p_expected_revision:expectedRevision,p_request_id:requestId,p_contract,p_restore_revision:restoreRevision};
}
const receiptKeys=['draft_id','kind','head_revision','revision','base_revision','request_id','restored_from','contract','content_digest','created_at','replayed','executable','published'];
export function readStoredReceipt(row,{draftId,allowedKinds=kinds,requestedRevision=null,requestId=null}){
 check(sameKeys(row,receiptKeys)&&uuid(draftId)&&row.draft_id===draftId&&allowedKinds.includes(row.kind),'Invalid or wrong-kind saved receipt.');
 check(revision(row.revision)&&row.revision>0&&row.base_revision===row.revision-1&&revision(row.head_revision)&&row.head_revision>=row.revision
 &&(requestedRevision===null||row.revision===requestedRevision)&&(requestId===null||row.request_id===requestId)
 &&uuid(row.request_id)&&digest(row.content_digest)&&date(row.created_at)&&typeof row.replayed==='boolean'
 &&row.executable===false&&row.published===false&&
 (row.restored_from===null||(revision(row.restored_from)&&row.restored_from>0&&row.restored_from<=row.base_revision)),'Invalid saved revision receipt.');
 const view=previewCreatorDraft(JSON.stringify(row.contract),[row.kind]);
 check(view.contract.format===row.contract.format,'Invalid stored draft format.');
 // A server-supplied digest identifies PG17 canonical storage bytes; it is
 // not recomputed using JS serialization and not proof of rule provenance.
 return {draftId,kind:row.kind,revision:row.revision,headRevision:row.head_revision,
  requestId:row.request_id,restoredFrom:row.restored_from,digest:row.content_digest,
  createdAt:row.created_at,replayed:row.replayed,stale:row.revision!==row.head_revision,view};
}
const call=async(client,name,args)=>{
 const result=await client.rpc(name,args);
 if(result.error)throw Object.assign(new Error(result.error.message||'Draft storage request failed.'),{code:result.error.code});
 return result.data;
};
// Compare JSON structurally, independent of PostgreSQL's object key order.
// The canonical reader supplies bounded plain JSON.
function equal(a,b){
 if(a===b)return true;
 if(a===null||b===null||typeof a!==typeof b||typeof a!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 if(Array.isArray(a))return a.length===b.length&&a.every((v,i)=>equal(v,b[i]));
 return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
}
export async function saveStoredDraft(client,options){
 const args=prepareSave(options);
 const out=readStoredReceipt(await call(client,STORE_RPC.save,args),{draftId:args.p_draft_id,
  allowedKinds:[args.p_contract.draft.kind],requestedRevision:args.p_expected_revision+1,requestId:args.p_request_id});
 check(equal(out.view.contract,args.p_contract)&&out.restoredFrom===args.p_restore_revision,'Saved payload does not match request.');
 return out;
}
export async function loadStoredDraft(client,{draftId,requestedRevision=null,allowedKinds=kinds}){
 check(uuid(draftId)&&(requestedRevision===null||(revision(requestedRevision)&&requestedRevision>0)),'Invalid draft lookup.');
 const row=await call(client,STORE_RPC.get,{p_draft_id:draftId,p_revision:requestedRevision});
 if(row===null)return null;
 const out=readStoredReceipt(row,{draftId,requestedRevision,allowedKinds});
 check(requestedRevision!==null||!out.stale,'Current lookup returned historical receipt.');
 return out;
}
export async function listStoredDrafts(client,kind=null){
 check(kind===null||kinds.includes(kind),'Invalid draft filter.');
 const rows=await call(client,STORE_RPC.list,{p_kind:kind});
 check(Array.isArray(rows)&&rows.length<=100,'Invalid draft list.');
 const ids=new Set();
 for(const r of rows){
  check(sameKeys(r,['draft_id','kind','name','head_revision','content_digest','updated_at'])
    &&uuid(r.draft_id)&&!ids.has(r.draft_id)&&kinds.includes(r.kind)&&(kind===null||kind===r.kind)
    &&typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=300&&revision(r.head_revision)&&r.head_revision>0
    &&digest(r.content_digest)&&date(r.updated_at),'Invalid draft list row.');
  ids.add(r.draft_id);
 }
 return rows;
}
export async function listStoredHistory(client,draftId){
 check(uuid(draftId),'Invalid draft identity.');
 const rows=await call(client,STORE_RPC.history,{p_draft_id:draftId});
 check(Array.isArray(rows)&&rows.length<=100,'Invalid history.');
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  check(sameKeys(r,['revision','base_revision','restored_from','content_digest','created_at'])
    &&r.revision===rows.length-i&&r.base_revision===r.revision-1
    &&(r.restored_from===null||(revision(r.restored_from)&&r.restored_from>0&&r.restored_from<=r.base_revision))
    &&digest(r.content_digest)&&date(r.created_at),'Invalid revision history row.');
 }
 return rows;
}
