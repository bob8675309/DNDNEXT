import assert from "node:assert/strict";
import test from "node:test";
import { acknowledgeC33ForgeCreation } from "../../../utils/c33ForgeAcknowledgement.mjs";
const id = "12345678-1234-4123-8123-123456789abc";
const args = () => ({p_payload:{creation_request_id:id,sheet:{choice:"original"}},p_spell_choices:[],p_magic_selections:[],p_private_backstory:"synthetic"});
const success = {data:id,error:null,status:200};
function fixture() {
  let handler, current={user:{id:"actor-a"},access_token:"token-a"}, unsubscribed=false;
  return {
    auth:{getSession:async()=>({data:{session:current},error:null}),onAuthStateChange:fn=>{handler=fn;return {data:{subscription:{unsubscribe:()=>{unsubscribed=true;}}}}}},
    switchTo(session,event="SIGNED_IN"){current=session;handler?.(event,session);},
    get unsubscribed(){return unsubscribed;},
  };
}
test("normal server success sends once, signed original token, disposes listener",async()=>{
  const f=fixture();let count=0;
  const result=await acknowledgeC33ForgeCreation({auth:f.auth,args:args(),send:async(a,token,signal)=>{count++;assert.equal(token,"token-a");assert.equal(signal.aborted,false);assert.deepEqual(a,args());return success;}});
  assert.equal(result,success);assert.equal(count,1);assert.equal(f.unsubscribed,true);
});
test("timeout replays exact original wire intent once, despite mutable input",async()=>{
  const f=fixture(), input=args(), sent=[];let firstSignal;
  const result=await acknowledgeC33ForgeCreation({auth:f.auth,args:input,timeoutMs:20,send:(a,token,signal)=>{
    sent.push(JSON.stringify(a));assert.equal(token,"token-a");
    if(sent.length===1){firstSignal=signal;input.p_payload.sheet.choice="modified";return new Promise(()=>{});}
    assert.equal(firstSignal.aborted,true);return Promise.resolve(success);
  }});
  assert.equal(result,success);assert.equal(sent.length,2);assert.equal(sent[0],sent[1]);assert.equal(f.unsubscribed,true);
});
test("definitive server rejection is preserved, no replay",async()=>{
  for(const code of ["22023","42501"]){const f=fixture();let count=0;const error={data:null,error:{code,message:"original rejection"},status:400};
    const result=await acknowledgeC33ForgeCreation({auth:f.auth,args:args(),send:async()=>{count++;return error;}});
    assert.equal(result,error);assert.equal(count,1);}
});
test("ambiguous transport failure replays only once and preserves rejection",async()=>{
  const f=fixture();let count=0;const denied={data:null,error:{code:"22023",message:"changed intent"},status:400};
  assert.equal(await acknowledgeC33ForgeCreation({auth:f.auth,args:args(),send:async()=>++count===1?{status:0,error:{message:"network"}}:denied}),denied);
  assert.equal(count,2);
});
test("two ambiguous responses remain unconfirmed, no third send",async()=>{
  const f=fixture();let count=0;
  const result=await acknowledgeC33ForgeCreation({auth:f.auth,args:args(),send:async()=>{count++;return {status:0,error:{message:"network"}};}});
  assert.equal(count,2);assert.equal(result.data,null);assert.match(result.error.message,/could not be confirmed/);
});
test("account switch aborts active request and prevents replay or stale success",async()=>{
  const f=fixture();let count=0, active;
  const result=await acknowledgeC33ForgeCreation({auth:f.auth,args:args(),send:async(a,token,signal)=>{
    count++;active=signal;f.switchTo({user:{id:"actor-b"},access_token:"token-b"});return success;
  }});
  assert.equal(count,1);assert.equal(active.aborted,true);assert.equal(result.error.code,"42501");assert.equal(result.data,null);assert.equal(f.unsubscribed,true);
});
test("logout followed by same-account login is still an invalidated operation",async()=>{
  const f=fixture();let count=0;
  const result=await acknowledgeC33ForgeCreation({auth:f.auth,args:args(),send:async()=>{
    count++;f.switchTo(null,"SIGNED_OUT");f.switchTo({user:{id:"actor-a"},access_token:"token-a2"});return success;
  }});
  assert.equal(count,1);assert.equal(result.error.code,"42501");
});
test("missing nonce fails before auth or send; malformed acknowledgement never succeeds",async()=>{
  const f=fixture();const input=args();delete input.p_payload.creation_request_id;
  assert.equal((await acknowledgeC33ForgeCreation({auth:f.auth,args:input,send:()=>assert.fail()})).error.code,"22023");
  const result=await acknowledgeC33ForgeCreation({auth:f.auth,args:args(),send:async()=>({data:null,error:null,status:200})});
  assert.equal(result.data,null);assert.match(result.error.message,/could not be confirmed/);
});
