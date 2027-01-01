import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {plans} from '../../creator/spellPlans.mjs';
import {analyze,fork} from '../../creator/spellDrafts.mjs';
import {createCreatorDraft} from '../../../utils/spellRecipes/creatorDraftEdit.mjs';
import {prepareSave,readStoredReceipt,saveStoredDraft,loadStoredDraft,listStoredDrafts,listStoredHistory,STORE_RPC} from './draftStoreClient.mjs';
const kinds=['spell','item','potion'];
const entries=analyze(Object.keys(plans).map(spell_key=>{
 const [slug,source]=spell_key.split('|');
 return {spell_key,slug,source,name:slug,description:'Synthetic persistence fixture.'};
}));
const storeId=randomUUID(),requestId=randomUUID(),now='2027-01-01T00:00:00Z',content_digest='a'.repeat(64);
const makeReceipt=(args,extra={})=>({draft_id:args.p_draft_id,kind:args.p_contract.draft.kind,revision:args.p_expected_revision+1,
 base_revision:args.p_expected_revision,head_revision:args.p_expected_revision+1,request_id:args.p_request_id,restored_from:args.p_restore_revision,
 contract:args.p_contract,content_digest,created_at:now,replayed:false,executable:false,published:false,...extra});
const reorder=v=>Array.isArray(v)?v.map(reorder):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).reverse().map(([k,x])=>[k,reorder(x)])):v;
let count=0;
for(const row of entries)for(const kind of kinds){
 const opts={draftId:storeId,expectedRevision:0,requestId,draftText:JSON.stringify(fork(row,kind)),allowedKinds:[kind]};
 const args=prepareSave(opts);
 assert.deepEqual(Object.keys(args).sort(),['p_contract','p_draft_id','p_expected_revision','p_request_id','p_restore_revision']);
 const receipt=makeReceipt(args,{contract:reorder(args.p_contract)});
 const fake={rpc:async(name,p)=>{assert.equal(name,STORE_RPC.save);assert.deepEqual(p,args);return {data:receipt,error:null};}};
 const out=await saveStoredDraft(fake,opts);
 assert.deepEqual(out.view.contract,args.p_contract);assert.equal(out.view.executable,false);assert.equal(out.stale,false);
 count++;
}
const opts={draftId:storeId,expectedRevision:0,requestId,draftText:JSON.stringify(createCreatorDraft('spell').contract),allowedKinds:['spell']};
const args=prepareSave(opts),good=makeReceipt(args),parse=r=>readStoredReceipt(r,{draftId:storeId,allowedKinds:['spell'],requestedRevision:1,requestId});
for(const bad of [{...good,published:true},{...good,executable:true},{...good,draft_id:randomUUID()},{...good,request_id:randomUUID()},
 {...good,head_revision:0},{...good,revision:2},{...good,base_revision:1},{...good,content_digest:'client'},
 {...good,kind:'item'},{...good,owner_id:randomUUID()},{...good,restored_from:1},{...good,contract:{...good.contract,published:true}}])
 assert.throws(()=>parse(bad));
assert.equal(parse({...good,head_revision:2,replayed:true}).stale,true);
assert.throws(()=>prepareSave({...opts,expectedRevision:-1}));
assert.throws(()=>prepareSave({...opts,restoreRevision:1}));
assert.throws(()=>prepareSave({...opts,allowedKinds:['potion']}));
const tooLarge=structuredClone(good.contract);tooLarge.draft.activation.note='a'.repeat(205000);
assert.throws(()=>prepareSave({...opts,draftText:JSON.stringify(tooLarge)}));
const changed=structuredClone(good.contract);changed.draft.name='tampered';
await assert.rejects(()=>saveStoredDraft({rpc:async()=>({data:{...good,contract:changed}})},opts),/does not match/);
await assert.rejects(()=>saveStoredDraft({rpc:async()=>({error:{message:'Revision conflict',code:'40001'}})},opts),{code:'40001'});
assert.equal(await loadStoredDraft({rpc:async()=>({data:null})},{draftId:storeId}),null);
await assert.rejects(()=>loadStoredDraft({rpc:async()=>({data:{...good,head_revision:2}})},{draftId:storeId}),/historical/);
const summary={draft_id:storeId,kind:'spell',name:'Untitled spell',head_revision:1,content_digest,updated_at:now};
assert.deepEqual(await listStoredDrafts({rpc:async()=>({data:[summary]})},'spell'),[summary]);
await assert.rejects(()=>listStoredDrafts({rpc:async()=>({data:[summary,summary]})},'spell'));
await assert.rejects(()=>listStoredDrafts({rpc:async()=>({data:[{...summary,kind:'potion'}]})},'spell'));
const history={revision:1,base_revision:0,restored_from:null,content_digest,created_at:now};
assert.deepEqual(await listStoredHistory({rpc:async()=>({data:[history]})},storeId),[history]);
await assert.rejects(()=>listStoredHistory({rpc:async()=>({data:[{...history,revision:2}]})},storeId));
console.log('PASS saved draft transport:',count,'catalog draft/kind round trips, strict receipts, stale replay, wrong-kind, size and conflict guards.');
