// Genuine signed research. No hosted requests, no application or gameplay writes.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
import {createCreatorDraft,editCreatorDraft} from '../../../utils/spellRecipes/creatorDraftEdit.mjs';
import {prepareSave,saveStoredDraft,loadStoredDraft,listStoredDrafts,listStoredHistory,STORE_RPC} from './draftStoreClient.mjs';
const env=process.env;
for(const [k,v] of Object.entries({CI:'true',GITHUB_ACTIONS:'true',PGHOST:'127.0.0.1',PGPORT:'54322',PGDATABASE:'postgres',
 PGUSER:'postgres',DNDNEXT_CREATOR_STORE_LOCAL_CONFIRM:'DISPOSABLE_CREATOR_DRAFT_STORE_ONLY',DNDNEXT_CREATOR_STORE_LOCAL_URL:'http://127.0.0.1:54321'}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,'1');assert.ok(env.DNDNEXT_CREATOR_STORE_LOCAL_ANON_KEY);
const url=env.DNDNEXT_CREATOR_STORE_LOCAL_URL,key=env.DNDNEXT_CREATOR_STORE_LOCAL_ANON_KEY;
const sql=q=>execFileSync('psql',['-X','-v','ON_ERROR_STOP=1','-qAt','-c',q],{encoding:'utf8',timeout:30000}).trim();
const rejects=(q,code)=>{const p=spawnSync('psql',['-X','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose','-qAt','-c',q],{encoding:'utf8',timeout:30000});
 assert.ok(p.status===1||p.status===3,String(p.stderr));assert.match(String(p.stderr),new RegExp('ERROR: +'+code+':'))};
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const id=x=>{assert.match(x,/^[0-9a-f-]{36}$/);return lit(x)+'::uuid'};
const mark=(n,s)=>console.log('PASS CDSTORE-'+String(n).padStart(2,'0')+': '+s);
assert.match(sql('SHOW server_version'),/^17\./);
assert.equal(sql('select count(*) from auth.users'),'0');
execFileSync('psql',['-X','-v','ON_ERROR_STOP=1','-c',"SET dndnext.creator_fixture='DISPOSABLE_CREATOR_DRAFT_STORE_ONLY'",'-f','scripts/integration/creator/creator_draft_store_pg17.sql'],{stdio:'inherit',timeout:30000});
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email='creator-store-'+randomUUID()+'@example.invalid',password='Disposable-'+randomUUID()+'!';
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);
 const claims=await who.auth.getClaims();assert.ifError(claims.error);
 assert.equal(verified.data.user.id,claims.data.claims.sub);assert.equal(claims.data.claims.role,'authenticated');assert.equal(claims.data.claims.is_anonymous,false);
 return {who,id:verified.data.user.id,email,password,token:signed.data.session.access_token,session:claims.data.claims.session_id};
}
const [owner,other,quota]=await Promise.all([account(),account(),account()]);
const guest=client();assert.ifError((await guest.auth.signInAnonymously()).error);
const guestClaims=await guest.auth.getClaims();assert.ifError(guestClaims.error);assert.equal(guestClaims.data.claims.is_anonymous,true);
const second=client();assert.ifError((await second.auth.signInWithPassword({email:owner.email,password:owner.password})).error);
const signedOut=client();
const raw=async(who,op,args)=>who.rpc(STORE_RPC[op],args);
const deny=async(who,op,args,code)=>{const r=await raw(who,op,args);assert.ok(r.error,'unexpected success '+op);if(code)assert.ok(r.error.code===code||(who===signedOut&&code==='42501'&&r.error.code==='PGRST202'),JSON.stringify(r.error));return r.error};
const blank=kind=>createCreatorDraft(kind).contract;
const named=(contract,name)=>editCreatorDraft(JSON.stringify(contract),JSON.stringify({type:'header',changes:{name}})).contract;
const opts=(draftId,expectedRevision,contract,extra={})=>({draftId,expectedRevision,requestId:randomUUID(),draftText:JSON.stringify(contract),...extra});
const saved=[],initialArgs=[];
async function retrySchema(){
 for(let i=0;i<40;i++){const r=await raw(owner.who,'list',{p_kind:null});
  if(r.error?.code==='PGRST202'){await new Promise(r=>setTimeout(r,200));continue;}assert.ifError(r.error);return}
 throw Error('Local PostgREST did not reload');
}
await retrySchema();
for(const kind of ['spell','item','potion']){
 const x=opts(randomUUID(),0,blank(kind));initialArgs.push(x);
 const s=await saveStoredDraft(owner.who,x);saved.push(s);assert.equal(s.kind,kind);assert.equal(s.revision,1);assert.equal(s.view.executable,false);
 assert.equal(s.view.contract.draft.kind,kind);
}
mark(1,'genuine signed owner created three draft kinds with server-owned immutable revision receipts');
const [spell,item,potion]=saved;
assert.equal((await listStoredDrafts(owner.who)).length,3);
assert.equal((await listStoredDrafts(owner.who,'potion'))[0].draft_id,potion.draftId);
assert.equal((await listStoredDrafts(other.who)).length,0);
assert.equal((await loadStoredDraft(second,{draftId:spell.draftId})).digest,spell.digest);
mark(2,'account-scoped list, kind filter and independent signed same-account session reopen');
const initial=initialArgs[0],updated=opts(spell.draftId,1,named(spell.view.contract,'Edited spell'));
const v2=await saveStoredDraft(owner.who,updated);assert.equal(v2.revision,2);assert.notEqual(v2.digest,spell.digest);
assert.equal((await loadStoredDraft(owner.who,{draftId:spell.draftId})).digest,v2.digest);
assert.equal((await loadStoredDraft(owner.who,{draftId:spell.draftId,requestedRevision:1})).digest,spell.digest);
assert.deepEqual((await listStoredHistory(owner.who,spell.draftId)).map(x=>x.revision),[2,1]);
mark(3,'new revision changes current head while earlier definition, digest and metadata survive');
const replay=await saveStoredDraft(second,initial);assert.equal(replay.revision,1);assert.equal(replay.headRevision,2);
assert.equal(replay.replayed,true);assert.equal(replay.stale,true);assert.equal(replay.digest,spell.digest);
await assert.rejects(()=>saveStoredDraft(owner.who,{...initial,draftText:updated.draftText}),{code:'23505'});
mark(4,'exact retry returns original receipt, changed request collision rejected; no replay overwrites current head');
await assert.rejects(()=>saveStoredDraft(second,opts(spell.draftId,1,named(spell.view.contract,'Stale tab'))),{code:'40001'});
assert.equal((await loadStoredDraft(owner.who,{draftId:spell.draftId})).digest,v2.digest);
mark(5,'stale tab cannot silently replace current head');
const simultaneous=['A','B'].map(n=>opts(spell.draftId,2,named(spell.view.contract,'Concurrent '+n)));
const results=await Promise.allSettled(simultaneous.map((o,i)=>saveStoredDraft(i?second:owner.who,o)));
assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
assert.equal(results.find(x=>x.status==='rejected').reason.code,'40001');
const v3=results.find(x=>x.status==='fulfilled').value;assert.equal(v3.revision,3);
assert.equal((await listStoredHistory(owner.who,spell.draftId)).length,3);
mark(6,'two signed concurrent updates have exactly one committed successor');
const r=opts(spell.draftId,3,spell.view.contract,{restoreRevision:1});
const v4=await saveStoredDraft(second,r);assert.equal(v4.revision,4);assert.equal(v4.restoredFrom,1);assert.equal(v4.digest,spell.digest);
assert.equal((await loadStoredDraft(owner.who,{draftId:spell.draftId,requestedRevision:3})).digest,v3.digest);
await assert.rejects(()=>saveStoredDraft(owner.who,opts(spell.draftId,4,v2.view.contract,{restoreRevision:1})),{code:'22023'});
mark(7,'restore creates a new revision with exact prior payload; forged restore fails without change');
await assert.rejects(()=>saveStoredDraft(owner.who,opts(spell.draftId,4,item.view.contract)),{code:'22023'});
assert.equal((await loadStoredDraft(owner.who,{draftId:spell.draftId})).revision,4);
mark(8,'stored identity kind is immutable; no cross-kind overwrite');
assert.equal(await loadStoredDraft(other.who,{draftId:spell.draftId}),null);
assert.equal(await loadStoredDraft(other.who,{draftId:spell.draftId,requestedRevision:1}),null);
assert.deepEqual(await listStoredHistory(other.who,spell.draftId),[]);
await deny(other.who,'save',prepareSave(initial),'42501');
await deny(other.who,'save',prepareSave(updated),'42501');
assert.equal(await loadStoredDraft(owner.who,{draftId:randomUUID()}),null);
mark(9,'outsider cannot enumerate, reopen, replay or write a guessed foreign UUID');
assert.ifError((await other.who.auth.updateUser({data:{role:'admin',user_id:owner.id,is_admin:true}})).error);
assert.ifError((await other.who.auth.refreshSession()).error);
assert.equal(await loadStoredDraft(other.who,{draftId:spell.draftId}),null);
await deny(other.who,'save',prepareSave(initial),'42501');
mark(10,'user-controlled metadata cannot confer owner or administrator access');
for(const who of [signedOut,guest]){
 await deny(who,'save',prepareSave(opts(randomUUID(),0,blank('spell'))),'42501');
 await deny(who,'get',{p_draft_id:spell.draftId,p_revision:null},'42501');
 await deny(who,'list',{p_kind:null},'42501');
 await deny(who,'history',{p_draft_id:spell.draftId},'42501');
}
mark(11,'signed-out and genuine anonymous Auth accounts denied across all API routes');
for(const who of [owner.who,other.who,guest]){
 const direct=await who.schema('creator_draft_research').from('revisions').select('*');assert.ok(direct.error);
 const helper=await who.schema('creator_draft_research').rpc('actor');assert.ok(helper.error);
}
assert.equal(sql("SELECT has_table_privilege('authenticated','creator_draft_research.revisions','SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege('anon','creator_draft_research.drafts','SELECT') OR has_table_privilege('service_role','creator_draft_research.revisions','SELECT')"),'f');
assert.equal(sql("SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='creator_draft_research' AND c.relkind='r' AND c.relrowsecurity"),'2');
assert.equal(sql("SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON p.pronamespace=n.oid WHERE n.nspname='public' AND p.proname LIKE 'creator_draft_research_%' AND p.prosecdef"),'0');
mark(12,'private tables no direct client grants, RLS enabled, public RPC wrappers are invokers');
const table='creator_draft_research.revisions';
rejects("UPDATE "+table+" SET content_digest='"+'0'.repeat(64)+"' WHERE draft_id="+id(spell.draftId),'55000');
rejects("DELETE FROM "+table+" WHERE draft_id="+id(spell.draftId),'55000');
rejects("TRUNCATE "+table,'55000');
mark(13,'immutable revision history rejects UPDATE, DELETE and TRUNCATE even in privileged fixture path');
const base=prepareSave(opts(randomUUID(),0,blank('spell')));
for(const contract of [{...base.p_contract,published:true},{...base.p_contract,draft:{...base.p_contract.draft,draftOnly:false}},
 {...base.p_contract,draft:{...base.p_contract.draft,owner_id:owner.id}},
 {...base.p_contract,draft:{...base.p_contract.draft,activation:JSON.parse('{"__proto__":{"x":1}}')}},
 {...base.p_contract,draft:{...base.p_contract.draft,blocks:[{sourceKey:'custom',operation:'damage',when:'hit',params:{},executable:true}]}},
 {...base.p_contract,draft:{...base.p_contract.draft,activation:{note:'x'.repeat(270000)}}}]){
 await deny(owner.who,'save',{...base,p_contract:contract},'22023');
}
let deep={};for(let i=0;i<45;i++)deep={nested:deep};
await deny(owner.who,'save',{...base,p_contract:{...base.p_contract,draft:{...base.p_contract.draft,activation:deep}}},'22023');
assert.equal(await loadStoredDraft(owner.who,{draftId:base.p_draft_id}),null);
mark(14,'direct RPC cannot store forged envelope/card authority, unsafe keys, deep JSON or oversized data; no partial draft');
const missing=opts(randomUUID(),1,blank('spell'));await deny(owner.who,'save',prepareSave(missing),'42501');
assert.equal((await listStoredDrafts(owner.who)).length,3);
assert.equal(sql("SELECT count(*) FROM "+table),"6");
assert.equal(sql("SELECT count(*) FROM "+table+" WHERE content_digest<>encode(sha256(convert_to(contract::text,'UTF8')),'hex') OR stored_bytes<>octet_length(contract::text)"),'0');
mark(15,'failed operations roll back without partial records; independent PG17 digest/byte recomputation matches');
const finalToken=owner.token;
sql('DELETE FROM auth.sessions WHERE id='+id(owner.session));
const blocked=await fetch(url+'/rest/v1/rpc/'+STORE_RPC.get,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+finalToken,'Content-Type':'application/json'},body:JSON.stringify({p_draft_id:spell.draftId,p_revision:null})});
assert.ok(!blocked.ok,'revoked signed session must not reopen');assert.equal((await blocked.json()).code,'42501');
assert.equal((await loadStoredDraft(second,{draftId:spell.draftId})).revision,4);
mark(16,'revoked session token cannot read; independent active owner session still works');
// Quota fixtures are seeded only through privileged local SQL; the tested
// boundary is the next genuine signed request, not the seed writer.
const qid=id(quota.id);
sql("INSERT INTO creator_draft_research.drafts(id,owner_id,kind,head_revision) SELECT gen_random_uuid(),"+qid+",'spell',0 FROM generate_series(1,100)");
await deny(quota.who,'save',prepareSave(opts(randomUUID(),0,blank('spell'))),'54000');
sql("DELETE FROM creator_draft_research.drafts WHERE owner_id="+qid);
const q=await saveStoredDraft(quota.who,opts(randomUUID(),0,blank('spell')));
sql("UPDATE creator_draft_research.drafts SET head_revision=100 WHERE id="+id(q.draftId));
await deny(quota.who,'save',prepareSave(opts(q.draftId,100,blank('spell'))),'54000');
sql("UPDATE creator_draft_research.drafts SET head_revision=1 WHERE id="+id(q.draftId));
mark(17,'signed account/draft-count and revision bounds fail closed');
const padded=structuredClone(q.view.contract);padded.draft.activation.pad='x'.repeat(195000);
sql("WITH payload AS (SELECT jsonb_set(contract,'{draft,activation,pad}',to_jsonb(repeat('x',251200)),true) AS c FROM "+table+" WHERE draft_id="+id(q.draftId)+" AND revision=1) INSERT INTO "+table+"(draft_id,revision,base_revision,request_id,contract,content_digest,stored_bytes) SELECT "+id(q.draftId)+",n,n-1,gen_random_uuid(),c,encode(sha256(convert_to(c::text,'UTF8')),'hex'),octet_length(c::text) FROM payload CROSS JOIN generate_series(2,67) n");
sql("UPDATE creator_draft_research.drafts SET head_revision=67 WHERE id="+id(q.draftId));
const total=Number(sql("SELECT sum(stored_bytes) FROM "+table+" WHERE draft_id="+id(q.draftId)));
assert.ok(total<16777216&&total+195000>16777216,'quota fixture must straddle limit');
await deny(quota.who,'save',prepareSave(opts(q.draftId,67,padded)),'54000');
assert.equal(sql("SELECT count(*) FROM "+table+" WHERE draft_id="+id(q.draftId)),'67');
mark(18,'account byte quota rejects next signed write atomically with consistent persisted sizes');
assert.equal(sql("SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('spells_catalog','spell_effects','items_catalog','inventory_items','recipes','characters')"),'0');
assert.equal(sql("SELECT count(*) FROM creator_draft_research.drafts WHERE head_revision=0"),'0');
mark(19,'no catalog, inventory, recipe or character table created; no draft left with null head');
console.log('PASS signed creator draft storage research; no publication or hosted use.');
