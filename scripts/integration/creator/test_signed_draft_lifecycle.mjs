// Genuine signed successor witnesses, after the original 19 CDSTORE witnesses.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
import {plans} from '../../creator/spellPlans.mjs';
import {analyze,fork} from '../../creator/spellDrafts.mjs';
import {createCreatorDraft,editCreatorDraft} from '../../../utils/spellRecipes/creatorDraftEdit.mjs';
import {prepareSave,STORE_RPC} from './draftStoreClient.mjs';
import {prepareLifecycleSave,saveLifecycleDraft,loadLifecycleDraft,listLifecycleDrafts,listLifecycleHistory,setLifecycleArchived,purgeLifecycleDraft,LIFECYCLE_RPC} from './draftLifecycleClient.mjs';
const env=process.env;
for(const [k,v] of Object.entries({CI:'true',GITHUB_ACTIONS:'true',PGHOST:'127.0.0.1',PGPORT:'54322',PGDATABASE:'postgres',PGUSER:'postgres',
 DNDNEXT_CREATOR_STORE_LOCAL_CONFIRM:'DISPOSABLE_CREATOR_DRAFT_STORE_ONLY',DNDNEXT_CREATOR_STORE_LOCAL_URL:'http://127.0.0.1:54321'}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,'1');assert.ok(env.DNDNEXT_CREATOR_STORE_LOCAL_ANON_KEY);
const url=env.DNDNEXT_CREATOR_STORE_LOCAL_URL,key=env.DNDNEXT_CREATOR_STORE_LOCAL_ANON_KEY;
const sql=q=>execFileSync('psql',['-X','-v','ON_ERROR_STOP=1','-qAt'],{input:q,encoding:'utf8',timeout:60000}).trim();
const rejects=(q,code)=>{const p=spawnSync('psql',['-X','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose','-qAt'],{input:q,encoding:'utf8',timeout:30000});assert.ok(p.status===1||p.status===3,p.stderr);assert.match(p.stderr,new RegExp('ERROR: +'+code+':'));};
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const id=x=>{assert.match(x,/^[0-9a-f-]{36}$/);return lit(x)+'::uuid'};
const mark=(n,msg)=>console.log('PASS CDLIFE-'+String(n).padStart(2,'0')+': '+msg);
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email='creator-life-'+randomUUID()+'@example.invalid',password='Disposable-'+randomUUID()+'!';
 assert.ifError((await who.auth.signUp({email,password})).error);
 const s=await who.auth.signInWithPassword({email,password});assert.ifError(s.error);
 const c=await who.auth.getClaims();assert.ifError(c.error);
 assert.equal(c.data.claims.role,'authenticated');assert.equal(c.data.claims.is_anonymous,false);
 return {who,id:c.data.claims.sub,email,password,session:c.data.claims.session_id,token:s.data.session.access_token};
}
const [owner,other,quota]=await Promise.all([account(),account(),account()]);
const second=client();assert.ifError((await second.auth.signInWithPassword({email:owner.email,password:owner.password})).error);
const anon=client();assert.ifError((await anon.auth.signInAnonymously()).error);assert.equal((await anon.auth.getClaims()).data.claims.is_anonymous,true);
const out=client();
const blank=k=>createCreatorDraft(k).contract;
const named=(contract,name)=>editCreatorDraft(JSON.stringify(contract),JSON.stringify({type:'header',changes:{name}})).contract;
const opt=(draftId,expectedRevision,generation,contract,extra={})=>({draftId,expectedRevision,generation,requestId:randomUUID(),draftText:JSON.stringify(contract),...extra});
const trans=(x,extra={})=>({draftId:x.draftId,expectedRevision:x.headRevision,generation:x.generation,requestId:randomUUID(),...extra});
const raw=async(who,op,args)=>who.rpc(LIFECYCLE_RPC[op],args);
const deny=async(who,op,args,code)=>{const r=await raw(who,op,args);assert.ok(r.error,'unexpected success '+op);if(code)assert.ok(r.error.code===code||(who===out&&code==='42501'&&r.error.code==='PGRST202'),JSON.stringify(r.error));};
const targs=x=>({p_draft_id:x.draftId,p_expected_revision:x.expectedRevision,p_generation:x.generation,p_request_id:x.requestId});
const schema='creator_draft_research.',drafts=schema+'drafts',revisions=schema+'revisions';
assert.match(sql('SHOW server_version'),/^17\./);
assert.ok(Number(sql('SELECT count(*) FROM auth.users'))>0);
// Create an actual legacy revision through the old signed API, not direct SQL.
const legacyId=randomUUID(),legacy=prepareSave(opt(legacyId,0,0,blank('spell')));
legacy.p_contract.draft.blocks=[{sourceKey:'custom',operation:'damage',when:'hit',params:{},index:0}];
assert.ifError((await owner.who.rpc(STORE_RPC.save,legacy)).error);
execFileSync('psql',['-X','-v','ON_ERROR_STOP=1','-c',"SET dndnext.creator_fixture='DISPOSABLE_CREATOR_DRAFT_LIFECYCLE_ONLY'",'-f','scripts/integration/creator/creator_draft_lifecycle_pg17.sql'],{stdio:'inherit',timeout:30000});
for(let i=0;;i++){
 const r=await raw(owner.who,'list',{p_kind:null,p_archived:false});
 if(!r.error)break;
 assert.equal(r.error.code,'PGRST202');assert.ok(i<40);await new Promise(r=>setTimeout(r,200));
}
for(const [op,args] of Object.entries({save:legacy,get:{p_draft_id:legacyId,p_revision:null},list:{p_kind:null},history:{p_draft_id:legacyId}})){
 const r=await owner.who.rpc(STORE_RPC[op],args);assert.ok(r.error,'v1 still accessible '+op);
}
assert.equal(sql("SELECT has_function_privilege('authenticated','creator_draft_research.save_draft(uuid,integer,uuid,jsonb,integer)','EXECUTE')"),'f');
mark(1,'successor disables all original signed RPCs and direct old save helper');
const qlegacy=await loadLifecycleDraft(owner.who,{draftId:legacyId});
assert.equal(qlegacy.quarantined,true);assert.equal(qlegacy.view,null);
assert.equal((await listLifecycleDrafts(owner.who))[0].name,'Quarantined draft');
const moved=await setLifecycleArchived(owner.who,trans(qlegacy,{archived:true}));
const reopened=await setLifecycleArchived(owner.who,trans(moved,{archived:false}));
const repaired=await saveLifecycleDraft(owner.who,opt(legacyId,1,reopened.generation,blank('spell')));
assert.equal(repaired.revision,2);
assert.equal((await loadLifecycleDraft(owner.who,{draftId:legacyId,requestedRevision:1})).quarantined,true);
assert.equal((await loadLifecycleDraft(owner.who,{draftId:legacyId})).quarantined,false);
mark(2,'invalid historical card quarantined without payload; owner can archive, reopen and append a clean revision');
const saved=[],initial=[];
for(const k of ['spell','item','potion']){
 const o=opt(randomUUID(),0,0,blank(k));initial.push(o);const s=await saveLifecycleDraft(owner.who,o);saved.push(s);
 assert.equal(s.kind,k);assert.equal(s.view.executable,false);assert.equal(s.generation,0);
}
const [spell,item,potion]=saved;
assert.equal((await listLifecycleDrafts(owner.who)).length,4);
assert.equal((await listLifecycleDrafts(owner.who,{kind:'potion'}))[0].draftId,potion.draftId);
assert.equal((await listLifecycleDrafts(other.who)).length,0);
assert.equal((await loadLifecycleDraft(second,{draftId:spell.draftId})).digest,spell.digest);
mark(3,'signed identity and kind parity across all three private draft types');
const update=await saveLifecycleDraft(second,opt(spell.draftId,1,0,named(spell.view.contract,'Second revision')));
const restore=await saveLifecycleDraft(owner.who,opt(spell.draftId,2,0,spell.view.contract,{restoreRevision:1}));
assert.equal(restore.restoredFrom,1);
const ar=trans(restore,{archived:true});
const archived=await setLifecycleArchived(owner.who,ar);
assert.equal(archived.generation,1);
assert.equal((await setLifecycleArchived(second,ar)).replayed,true);
assert.equal((await listLifecycleHistory(second,spell.draftId)).length,3);
assert.equal((await loadLifecycleDraft(second,{draftId:spell.draftId})).archived,true);
assert.equal((await listLifecycleDrafts(owner.who,{archived:true}))[0].draftId,spell.draftId);
assert.ok(!(await listLifecycleDrafts(owner.who)).some(x=>x.draftId===spell.draftId));
await assert.rejects(()=>setLifecycleArchived(second,{...ar,archived:false}),{code:'40001'});
await assert.rejects(()=>saveLifecycleDraft(second,opt(spell.draftId,3,0,blank('spell'))),{code:'40001'});
await assert.rejects(()=>saveLifecycleDraft(second,opt(spell.draftId,3,1,blank('spell'))),{code:'40001'});
mark(4,'archive preserves immutable history and exact replay; active listing excludes archived, all writes blocked');
const unarchived=await setLifecycleArchived(second,trans(archived,{archived:false}));
assert.equal(unarchived.generation,2);
await assert.rejects(()=>saveLifecycleDraft(second,opt(spell.draftId,3,0,blank('spell'))),{code:'40001'});
await assert.rejects(()=>saveLifecycleDraft(second,{...initial[0],generation:2}),{code:'40001'});
const fresh=await saveLifecycleDraft(second,opt(spell.draftId,3,2,named(update.view.contract,'Fresh lifecycle')));
assert.equal(fresh.revision,4);
mark(5,'unarchive restores edits only on current generation; old request ID cannot be recycled');
const race=await Promise.allSettled([setLifecycleArchived(owner.who,trans(item,{archived:true})),saveLifecycleDraft(second,opt(item.draftId,1,0,named(item.view.contract,'Race')))]);
assert.equal(race.filter(x=>x.status==='fulfilled').length,1);assert.equal(race.find(x=>x.status==='rejected').reason.code,'40001');
const raceHead=await loadLifecycleDraft(owner.who,{draftId:item.draftId});
assert.ok((raceHead.archived&&raceHead.revision===1)||(!raceHead.archived&&raceHead.revision===2));
mark(6,'concurrent signed save vs archive permits exactly one current-token winner');
const target=await setLifecycleArchived(owner.who,trans(fresh,{archived:true}));
const purge=trans(target,{confirm:true});
await deny(owner.who,'purge',{...targs(purge),p_confirm:false},'22023');
await deny(owner.who,'purge',{...targs(purge),p_generation:2,p_confirm:true},'40001');
await deny(owner.who,'purge',{...targs(purge),p_expected_revision:3,p_confirm:true},'40001');
await deny(other.who,'purge',{...targs(purge),p_confirm:true},'42501');
await deny(other.who,'archive',{...targs(ar),p_archived:false},'42501');
assert.equal(await loadLifecycleDraft(other.who,{draftId:spell.draftId}),null);
assert.deepEqual(await listLifecycleHistory(other.who,spell.draftId),[]);
for(const who of [out,anon]){
 await deny(who,'get',{p_draft_id:spell.draftId,p_revision:null},'42501');
 await deny(who,'list',{p_kind:null,p_archived:null},'42501');
 await deny(who,'history',{p_draft_id:spell.draftId},'42501');
 await deny(who,'archive',{...targs(ar),p_archived:true},'42501');
 await deny(who,'purge',{...targs(purge),p_confirm:true},'42501');
 await deny(who,'save',prepareLifecycleSave(opt(randomUUID(),0,0,blank('spell'))),'42501');
}
mark(7,'explicit confirmation, current head and generation, owner-only and all signed-out/anonymous boundaries');
const bytes=Number(sql("SELECT sum(stored_bytes) FROM "+revisions+" WHERE draft_id="+id(spell.draftId)));assert.ok(bytes>0);
const removed=await purgeLifecycleDraft(owner.who,purge);assert.equal(removed.purged,true);
assert.equal((await purgeLifecycleDraft(second,purge)).replayed,true);
await assert.rejects(()=>purgeLifecycleDraft(second,{...purge,requestId:randomUUID()}),{code:'40001'});
await deny(other.who,'purge',{...targs(purge),p_confirm:true},'42501');
assert.equal(await loadLifecycleDraft(owner.who,{draftId:spell.draftId}),null);
assert.deepEqual(await listLifecycleHistory(owner.who,spell.draftId),[]);
assert.equal(sql("SELECT count(*) FROM "+revisions+" WHERE draft_id="+id(spell.draftId)),'0');
assert.equal(sql("SELECT count(*) FROM "+drafts+" WHERE id="+id(spell.draftId)),'0');
assert.equal(sql("SELECT count(*) FROM "+schema+"purge_permits"),'0');
const tomb=JSON.parse(sql("SELECT to_jsonb(t) FROM "+schema+"purged_drafts t WHERE draft_id="+id(spell.draftId)));
assert.deepEqual(Object.keys(tomb).sort(),['draft_id','generation','head_revision','owner_id','purged_at','request_id']);
await deny(owner.who,'save',prepareLifecycleSave(initial[0]),'42501');
await deny(other.who,'save',prepareLifecycleSave(initial[0]),'42501');
mark(8,'purge removes head and all four revisions including restore links; content-free retired UUID blocks recreation');
const pub=randomUUID();
sql("INSERT INTO "+schema+"published_fixture SELECT "+id(pub)+",draft_id,revision,contract FROM "+revisions+" WHERE draft_id="+id(potion.draftId)+" AND revision=1");
const protectedDraft=await setLifecycleArchived(owner.who,trans(potion,{archived:true}));
await assert.rejects(()=>purgeLifecycleDraft(owner.who,trans(protectedDraft,{confirm:true})),{code:'55000'});
assert.equal((await loadLifecycleDraft(owner.who,{draftId:potion.draftId})).digest,potion.digest);
assert.equal(sql("SELECT count(*) FROM "+schema+"published_fixture WHERE publication_id="+id(pub)),'1');
rejects("DELETE FROM "+schema+"published_fixture WHERE publication_id="+id(pub),'55000');
rejects("UPDATE "+schema+"published_fixture SET immutable_definition='{}'::jsonb",'55000');
rejects("TRUNCATE "+schema+"published_fixture",'55000');
rejects("SET dndnext.creator_purge='yes'; DELETE FROM "+revisions+" WHERE draft_id="+id(potion.draftId),'55000');
rejects("DELETE FROM "+drafts+" WHERE id="+id(potion.draftId),'55000');
rejects("TRUNCATE "+drafts+" CASCADE",'55000');
mark(9,'published reference refuses purge atomically; direct revision/draft/snapshot mutation and spoofed permit denied');
await deny(owner.who,'purge',{...targs(trans(reopened)),p_confirm:true},'40001');
const base=prepareLifecycleSave(opt(randomUUID(),0,0,blank('spell')));
for(const bad of [
 {...base.p_contract.draft,review:[42]},
 {...base.p_contract.draft,name:'\u00a0\t'},
 {...base.p_contract.draft,name:'😀'.repeat(151)},
 {...base.p_contract.draft,activation:{a:Array(1001).fill(0)}},
 ...[{sourceKey:'custom',index:0},{sourceKey:'custom',previousSource:['custom',0,[]]},{sourceKey:'fake|ABC',index:2,requires:[2],path:null},
 {sourceKey:'fake|ABC',index:2,path:null},{sourceKey:'fake|ABC',field:'description',start:2,end:1,topics:[]},
 {sourceKey:'custom',assignment:{actor:1}},{sourceKey:'custom',extraCosts:[{cost:7}]}].map(b=>({...base.p_contract.draft,blocks:[{operation:'damage',when:'hit',params:{},...b}]}))
])await deny(owner.who,'save',{...base,p_contract:{...base.p_contract,draft:bad}},'22023');
assert.equal(await loadLifecycleDraft(owner.who,{draftId:base.p_draft_id}),null);
mark(10,'direct v2 structural validation rejects malformed legacy fields, Unicode limits, card mappings and oversized nested arrays');
const entries=analyze(Object.keys(plans).map(spell_key=>{const [slug,source]=spell_key.split('|');return {spell_key,slug,source,name:slug,description:'Synthetic persistence fixture.'};}));
const all=[];
for(const row of entries)for(const kind of ['spell','item','potion'])all.push(prepareSave(opt(randomUUID(),0,0,fork(row,kind))).p_contract);
assert.equal(all.length,3111);
for(let i=0;i<all.length;i+=50){
 const batch=all.slice(i,i+50);
 const count=sql("SELECT count(*) FROM jsonb_array_elements("+lit(JSON.stringify(batch))+"::jsonb) e WHERE "+schema+"valid_contract_v2(e.value,e.value->'draft'->>'kind')");
 assert.equal(Number(count),batch.length,'SQL parity at batch '+i);
}
mark(11,'PG17 structural validation accepts all 3,111 canonical spell/item/potion synthetic drafts');
const q=await saveLifecycleDraft(quota.who,opt(randomUUID(),0,0,blank('spell')));
sql("WITH ds AS (INSERT INTO "+drafts+"(id,owner_id,kind,head_revision) SELECT gen_random_uuid(),"+id(quota.id)+",'spell',1 FROM generate_series(1,99) RETURNING id) INSERT INTO "+revisions+"(draft_id,revision,base_revision,request_id,contract,content_digest,stored_bytes) SELECT ds.id,1,0,gen_random_uuid(),r.contract,r.content_digest,r.stored_bytes FROM ds CROSS JOIN "+revisions+" r WHERE r.draft_id="+id(q.draftId)+" AND r.revision=1");
await deny(quota.who,'save',prepareLifecycleSave(opt(randomUUID(),0,0,blank('spell'))),'54000');
const qa=await setLifecycleArchived(quota.who,trans(q,{archived:true}));
await deny(quota.who,'save',prepareLifecycleSave(opt(randomUUID(),0,0,blank('spell'))),'54000');
await purgeLifecycleDraft(quota.who,trans(qa,{confirm:true}));
const replacement=await saveLifecycleDraft(quota.who,opt(randomUUID(),0,0,blank('spell')));
assert.equal(replacement.revision,1);assert.equal(sql("SELECT count(*) FROM "+drafts+" WHERE owner_id="+id(quota.id)),'100');
mark(12,'archival does not bypass 100-draft quota; actual permanent purge releases one slot');
sql('DELETE FROM auth.sessions WHERE id='+id(owner.session));
const blocked=await fetch(url+'/rest/v1/rpc/'+LIFECYCLE_RPC.purge,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+owner.token,'Content-Type':'application/json'},body:JSON.stringify({...targs(purge),p_confirm:true})});
assert.ok(!blocked.ok);assert.equal((await blocked.json()).code,'42501');
assert.equal((await purgeLifecycleDraft(second,purge)).replayed,true);
mark(13,'revoked session cannot even replay prior purge; independent active signed session can');
assert.equal(sql("SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='creator_draft_research' AND c.relkind='r' AND c.relrowsecurity"),'5');
assert.equal(sql("SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='creator_draft_research' AND c.relkind='r' AND (has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE'))"),'0');
assert.equal(sql("SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname LIKE 'creator_draft_research_%' AND p.prosecdef"),'0');
assert.equal(sql("SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('spells_catalog','spell_effects','items_catalog','inventory_items','recipes','characters')"),'0');
assert.equal(sql("SELECT count(*) FROM "+schema+"purge_permits"),'0');
mark(14,'five private RLS tables, no direct client grants or public definers; no game tables or dangling purge permits');
console.log('PASS signed creator draft lifecycle research; no production migration or publication writer.');
