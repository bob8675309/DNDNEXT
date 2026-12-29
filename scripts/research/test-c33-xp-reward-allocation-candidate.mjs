import assert from "node:assert/strict";
import { test } from "node:test";
import { planXpReward } from "./c33-xp-reward-allocation-candidate.mjs";

const ids = Array.from({length: 4}, (_, i) => "00000000-0000-0000-0000-" + String(i+1).padStart(12,"0"));
const input = (overrides={}) => ({operation:"award",distribution:"each",amount:"500",recipientIds:[...ids],...overrides});
const deltas = result => result.allocations.map(row=>row.requestedDelta);
const sum = result => result.allocations.reduce((n,row)=>n+BigInt(row.requestedDelta),0n);

test("individual XP award and deduction share exact signed amount accounting",()=>{
  assert.deepEqual(deltas(planXpReward(input({recipientIds:[ids[0]]}))),["500"]);
  assert.deepEqual(deltas(planXpReward(input({recipientIds:[ids[0]],operation:"remove"}))),["-500"]);
});
test("equal party award applies amount to every explicit recipient",()=>{
  const result=planXpReward(input());
  assert.deepEqual(deltas(result),["500","500","500","500"]);
  assert.equal(result.requestedTotalDelta,"2000");
  assert.equal(sum(result),2000n);
});
test("divided pool conserves all XP including remainder",()=>{
  const result=planXpReward(input({distribution:"split",amount:"1001"}));
  assert.deepEqual(deltas(result),["251","250","250","250"]);
  assert.equal(sum(result),1001n);
  assert.equal(result.requestedTotalDelta,"1001");
});
test("split deduction conserves requested negative total, without claiming actual floor-adjusted amounts",()=>{
  const result=planXpReward(input({distribution:"split",operation:"remove",amount:"1003"}));
  assert.deepEqual(deltas(result),["-251","-251","-251","-250"]);
  assert.equal(sum(result),-1003n);
  assert.equal(result.requestedTotalDelta,"-1003");
});
test("recipient ordering is explicit, stable, and non-mutating",()=>{
  const recipients=[ids[2],ids[0],ids[1]];
  const before=[...recipients];
  const args=input({recipientIds:recipients,distribution:"split",amount:"5"});
  const result=planXpReward(args);
  assert.deepEqual(result.allocations.map(r=>r.characterId),before);
  assert.deepEqual(deltas(result),["2","2","1"]);
  assert.deepEqual(recipients,before);
  assert.deepEqual(planXpReward(args),result);
});
test("split conservation holds across small pool sizes and both signs",()=>{
  for(let count=1;count<=4;count++)for(let amount=count;amount<=100;amount++)for(const operation of ["award","remove"]){
    const result=planXpReward(input({recipientIds:ids.slice(0,count),amount:String(amount),distribution:"split",operation}));
    assert.equal(sum(result),BigInt(amount)*(operation==="award"?1n:-1n));
    const values=result.allocations.map(r=>Number(r.requestedDelta));
    assert.ok(Math.max(...values)-Math.min(...values)<=1);
  }
});
test("full bigint precision survives JSON and single-recipient allocation",()=>{
  const result=planXpReward(input({recipientIds:[ids[0]],amount:"9223372036854775807"}));
  assert.equal(result.requestedTotalDelta,"9223372036854775807");
  assert.deepEqual(JSON.parse(JSON.stringify(result)),result);
});
test("case-normalized duplicate UUIDs are rejected",()=>{
  const id="aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
  assert.throws(()=>planXpReward(input({recipientIds:[id,id.toUpperCase()]})),/Duplicate/);
});
for(const [label,overrides] of [
  ["zero",{amount:"0"}],["negative magnitude",{amount:"-5"}],["numeric amount",{amount:500}],
  ["unsafe decimal",{amount:"1.5"}],["noncanonical",{amount:"005"}],["exponent",{amount:"1e3"}],
  ["bigint overflow",{amount:"9223372036854775808"}],["aggregate overflow",{amount:"9223372036854775807"}],
  ["empty recipients",{recipientIds:[]}],["duplicate recipients",{recipientIds:[ids[0],ids[0]]}],
  ["invalid character",{recipientIds:["not-a-uuid"]}],["sparse recipient array",{recipientIds:new Array(2)}],
  ["oversized batch",{recipientIds:Array(101).fill(ids[0])}],["unallocated split",{distribution:"split",amount:"3"}],
  ["invalid operation",{operation:"milestone"}],["invalid distribution",{distribution:"random"}],
]){
  test("rejects "+label,()=>assert.throws(()=>planXpReward(input(overrides))));
}
