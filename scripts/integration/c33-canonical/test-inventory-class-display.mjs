import test from 'node:test';
import assert from 'node:assert/strict';
import {readInventoryClassDisplay,readActorPinnedClassDisplay} from '../../../utils/c33InventoryClassDisplay.mjs';
const actor='00000000-0000-0000-0000-000000000001', id='00000000-0000-0000-0000-000000000002';
function fixture({allow=true,manage=false}={}) {
 const state={allow,live:true,token:'token1',reads:0,caps:0,actor,id,role:false,access:{checked:true,canEdit:true}};
 const auth={auth:{getSession:async()=>({data:{session:{user:{id:state.actor},access_token:state.token}}})}};
 const scope={actorId:actor,profile:{id},isAdmin:false,inventoryAccess:{...state.access},canManageCharacter:manage,isCurrent:()=>state.live,recheck:async()=>({profile:{id:state.id},isAdmin:state.role,inventoryAccess:state.access}),client:{rpc:async(name,args)=>{assert.equal(name,'c33_can_read_progression_research_v1');assert.deepEqual(args,{p_character_id:id});state.caps++;return {data:state.allow,error:null};}}};
 const projection={characterName:'Specimen',progression:{level:2}};
 const read=async(...args)=>{state.reads++;assert.equal(args[0],auth);assert.equal(args[1],actor);assert.equal(args[2],id);assert.equal(args[3](),true);return projection;};
 return {state,scope,auth,projection,read};
}
const run=f=>readInventoryClassDisplay(f.scope,f.auth,f.read);
test('independent read permission, even without management',async()=>{const f=fixture();assert.deepEqual(await run(f),f.projection);assert.equal(f.state.caps,2);assert.equal(f.state.reads,1);});
test('management alone does not grant read',async()=>{const f=fixture({allow:false,manage:true});assert.equal(await run(f),null);assert.equal(f.state.reads,0);});
test('same JWT capability revoke during read',async()=>{const f=fixture();const original=f.read;f.read=async(...a)=>{const p=await original(...a);f.state.allow=false;return p;};assert.equal(await run(f),null);assert.equal(f.state.caps,2);});
test('same actor token replacement during read',async()=>{const f=fixture();const original=f.read;f.read=async(...a)=>{const p=await original(...a);f.state.token='token2';return p;};assert.equal(await run(f),null);});
test('selected identity change during read',async()=>{const f=fixture();const original=f.read;f.read=async(...a)=>{const p=await original(...a);f.state.id=actor;return p;};assert.equal(await run(f),null);});
test('role change during read',async()=>{const f=fixture();const original=f.read;f.read=async(...a)=>{const p=await original(...a);f.state.role=true;return p;};assert.equal(await run(f),null);});
test('scope invalidation during read',async()=>{const f=fixture();const original=f.read;f.read=async(...a)=>{const p=await original(...a);f.state.live=false;return p;};assert.equal(await run(f),null);});
test('malformed capability response denied',async()=>{const f=fixture();f.scope.client.rpc=async()=>({data:'true'});assert.equal(await run(f),null);assert.equal(f.state.reads,0);});
test('RPC failure denied',async()=>{const f=fixture();f.scope.client.rpc=async()=>({data:true,error:{message:'failure'}});assert.equal(await run(f),null);assert.equal(f.state.reads,0);});
test('wrong actor denied before capability',async()=>{const f=fixture();f.state.actor=id;assert.equal(await run(f),null);assert.equal(f.state.caps,0);});
test('scope access changes during read',async()=>{const f=fixture();const original=f.read;f.read=async(...a)=>{const p=await original(...a);f.state.access.canEdit=false;return p;};assert.equal(await run(f),null);});
test('read error fails closed',async()=>{const f=fixture();f.read=async()=>{throw Error('failed');};assert.equal(await run(f),null);});

function pinnedFixture(){
 const state={token:'jwt',actor,live:true,verified:0,rpcs:0,sanitized:0};
 const raw={character:{id},progression:{class_level:2}};
 const client={auth:{getSession:async()=>({data:{session:{user:{id:state.actor},access_token:state.token}}}),getUser:async token=>{assert.equal(token,'jwt');state.verified++;return {data:{user:{id:state.actor}}};}}};
 const makeClient=(url,key,options)=>({rpc:async(name,args)=>{assert.equal(name,'c33_get_class_display_research_v1');assert.deepEqual(args,{p_character_id:id});assert.equal(await options.accessToken(),'jwt');assert.deepEqual(options.auth,{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false});state.rpcs++;return {data:raw};}});
 const sanitize=(value,selected)=>{assert.equal(value,raw);assert.equal(selected,id);state.sanitized++;return {level:2};};
 return {state,raw,client,makeClient,sanitize};
}
const pinnedRun=f=>readActorPinnedClassDisplay(f.client,actor,id,()=>f.state.live,f.makeClient,f.sanitize);
test('pinned display calls only minimal RPC and verifies actor twice',async()=>{const f=pinnedFixture();assert.deepEqual(await pinnedRun(f),{level:2});assert.equal(f.state.verified,2);assert.equal(f.state.rpcs,1);assert.equal(f.state.sanitized,1);});
test('pinned display refuses wrong returned character',async()=>{const f=pinnedFixture();f.raw.character.id=actor;assert.equal(await pinnedRun(f),null);assert.equal(f.state.sanitized,0);});
test('pinned display refuses changed token',async()=>{const f=pinnedFixture(),make=f.makeClient;f.makeClient=(...a)=>{const c=make(...a);return {rpc:async(...args)=>{const r=await c.rpc(...args);f.state.token='new';return r;}};};assert.equal(await pinnedRun(f),null);assert.equal(f.state.sanitized,0);});
test('pinned display refuses expired generation',async()=>{const f=pinnedFixture(),make=f.makeClient;f.makeClient=(...a)=>{const c=make(...a);return {rpc:async(...args)=>{const r=await c.rpc(...args);f.state.live=false;return r;}};};assert.equal(await pinnedRun(f),null);});
test('pinned display does not call RPC for wrong actor',async()=>{const f=pinnedFixture();f.state.actor=id;assert.equal(await pinnedRun(f),null);assert.equal(f.state.rpcs,0);});
test('pinned display refuses server error',async()=>{const f=pinnedFixture();f.makeClient=()=>({rpc:async()=>({error:{code:'42501'},data:f.raw})});assert.equal(await pinnedRun(f),null);assert.equal(f.state.sanitized,0);});
test('pinned display refuses failed second auth verification',async()=>{const f=pinnedFixture(),get=f.client.auth.getUser;f.client.auth.getUser=async t=>f.state.verified?{error:{message:'expired'}}:get(t);assert.equal(await pinnedRun(f),null);assert.equal(f.state.sanitized,0);});
