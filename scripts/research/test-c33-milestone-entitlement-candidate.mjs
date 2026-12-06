import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { projectAdvancement, planMilestoneGrant, xpFloors } from "./c33-milestone-entitlement-candidate.mjs";
const id=i=>"00000000-0000-0000-0000-"+String(i).padStart(12,"0");
const record=(i,sequence=i)=>({id:id(i),sequence});
const state=(overrides={})=>({mode:"milestone",level:2,xp:"650",pendingMilestones:[],...overrides});
test("XP thresholds exactly match the pinned July foundation schedule",()=>{
  const path="sql/20260710_02_character_progression_foundation.sql";
  assert.equal(execFileSync("git",["hash-object",path],{encoding:"utf8"}).trim(),"b1b9781e06e9210a30c520b7f531bce7cbdbd82a");
  const source=readFileSync(path,"utf8");
  const match=source.match(/select \(array\[\s*0::bigint,([0-9,\s]+)\]\)\[greatest/i);
  assert.ok(match);
  assert.deepEqual(xpFloors,[0,...match[1].split(",").map(x=>Number(x.trim()))]);
});
test("XP mode eligibility follows threshold, not a dormant milestone queue",()=>{
  assert.equal(projectAdvancement(state({mode:"xp",xp:"899",pendingMilestones:[record(1)]})).eligible,false);
  const result=projectAdvancement(state({mode:"xp",xp:"900",pendingMilestones:[record(1)]}));
  assert.equal(result.eligible,true);
  assert.equal(result.nextEntitlementId,null);
  assert.equal(result.pendingMilestoneCount,1);
});
test("milestone mode eligibility follows entitlements, not accumulated XP",()=>{
  assert.equal(projectAdvancement(state({xp:"355000"})).eligible,false);
  const result=projectAdvancement(state({xp:"0",pendingMilestones:[record(1)]}));
  assert.equal(result.eligible,true);
  assert.equal(result.nextEntitlementId,id(1));
  assert.equal(result.xp,"0");
});
test("multiple milestone grants preserve XP and level",()=>{
  assert.deepEqual(planMilestoneGrant(state({pendingMilestones:[record(1)]}),2),{
    requestedCount:2,pendingBefore:1,pendingAfter:3,levelBefore:2,levelAfter:2,xpBefore:"650",xpAfter:"650",eligibleAfter:true,
  });
});
test("next review binds the earliest durable sequence rather than array or timestamp order",()=>{
  const queue=[record(1,30),record(2,10),record(3,20)];
  const snapshot=state({pendingMilestones:queue});
  const before=structuredClone(snapshot);
  const first=projectAdvancement(snapshot);
  assert.deepEqual([first.nextEntitlementId,first.nextEntitlementSequence,first.nextLevel],[id(2),10,3]);
  assert.deepEqual(projectAdvancement(snapshot),first);
  assert.deepEqual(snapshot,before);
  assert.equal(projectAdvancement(state({level:3,pendingMilestones:[queue[0],queue[2]]})).nextEntitlementId,id(3));
});
test("review projection never consumes a queued milestone",()=>{
  const snapshot=state({pendingMilestones:[record(1),record(2)]});
  const before=structuredClone(snapshot);
  for(let i=0;i<5;i++)assert.equal(projectAdvancement(snapshot).pendingMilestoneCount,2);
  assert.deepEqual(snapshot,before);
});
test("maximum level is fail-closed in either mode",()=>{
  for(const mode of ["xp","milestone"]){
    const result=projectAdvancement(state({mode,level:20,xp:"9223372036854775807"}));
    assert.deepEqual([result.eligible,result.nextLevel,result.nextXpThreshold,result.milestoneCapacity],[false,null,null,0]);
  }
  assert.throws(()=>planMilestoneGrant(state({level:20}),1),/remaining levels/);
});
test("queue capacity includes all already-pending entitlements",()=>{
  const snapshot=state({level:17,pendingMilestones:[record(1),record(2)]});
  assert.equal(projectAdvancement(snapshot).milestoneCapacity,1);
  assert.equal(planMilestoneGrant(snapshot,1).pendingAfter,3);
  assert.throws(()=>planMilestoneGrant(snapshot,2),/remaining levels/);
});
test("all XP thresholds have exact boundary behavior",()=>{
  for(let level=1;level<20;level++){
    const n=xpFloors[level];
    assert.equal(projectAdvancement(state({mode:"xp",level,xp:String(n-1)})).eligible,false);
    assert.equal(projectAdvancement(state({mode:"xp",level,xp:String(n)})).eligible,true);
  }
});
test("XP bigint precision is preserved even in milestone mode",()=>{
  const xp="9223372036854775807";
  assert.equal(planMilestoneGrant(state({xp}),1).xpAfter,xp);
});
test("milestone grant rejected in XP mode",()=>{
  assert.throws(()=>planMilestoneGrant(state({mode:"xp"}),1),/milestone mode/);
});
for(const [label,overrides] of [
  ["unknown mode",{mode:"both"}],["level zero",{level:0}],["level 21",{level:21}],["fractional level",{level:2.5}],
  ["negative XP",{xp:"-1"}],["numeric XP",{xp:900}],["noncanonical XP",{xp:"000"}],["XP overflow",{xp:"9223372036854775808"}],
  ["duplicate IDs",{pendingMilestones:[record(1),record(1,2)]}],
  ["case duplicate IDs",{pendingMilestones:[{id:"aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",sequence:1},{id:"AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE",sequence:2}]}],
  ["duplicate sequence",{pendingMilestones:[record(1),record(2,1)]}],
  ["bad sequence",{pendingMilestones:[record(1,0)]}],["bad ID",{pendingMilestones:[{id:"bad",sequence:1}]}],
  ["sparse queue",{pendingMilestones:new Array(1)}],["missing queue",{pendingMilestones:null}],
]){
  test("rejects "+label,()=>assert.throws(()=>projectAdvancement(state(overrides))));
}
for(const count of [0,-1,1.5,"1",Infinity]){
  test("rejects invalid grant count "+String(count),()=>assert.throws(()=>planMilestoneGrant(state(),count)));
}

// Owner decision supersedes the old surplus-snapshot denial. Capacity for
// new grants remains bounded; persisted entitlements must never disappear.
test("surplus milestones remain visible in either mode and do not create new grant capacity",()=>{
  const queue=[record(1),record(2),record(3),record(4),record(5)];
  const original=structuredClone(queue);
  for(const mode of ["xp","milestone"]){
    const result=projectAdvancement(state({mode,level:18,xp:"0",pendingMilestones:queue}));
    assert.deepEqual([result.pendingMilestoneCount,result.surplusMilestoneCount,result.milestoneCapacity],[5,3,0]);
    assert.equal(result.eligible,mode==="milestone");
    assert.equal(result.nextEntitlementId,mode==="milestone"?id(1):null);
  }
  assert.deepEqual(queue,original);
  assert.throws(()=>planMilestoneGrant(state({level:18,pendingMilestones:queue}),1),/remaining levels/);
});
test("level 20 retains unused milestones without an eligible next level or consumption binding",()=>{
  for(const mode of ["xp","milestone"]){
    const result=projectAdvancement(state({mode,level:20,xp:"355000",pendingMilestones:[record(3),record(2)]}));
    assert.deepEqual([result.pendingMilestoneCount,result.surplusMilestoneCount,result.milestoneCapacity,result.eligible,result.nextLevel,result.nextEntitlementId,result.nextEntitlementSequence],[2,2,0,false,null,null,null]);
  }
});
test("surplus drops only when the provided snapshot changes; repeated projections preserve grant records",()=>{
  const queue=[record(3),record(1),record(2)];
  const snapshot=state({level:19,pendingMilestones:queue});
  const before=structuredClone(snapshot);
  for(let i=0;i<3;i++){
    const result=projectAdvancement(snapshot);
    assert.equal(result.pendingMilestoneCount,3);
    assert.equal(result.surplusMilestoneCount,2);
    assert.equal(result.nextEntitlementId,id(1));
  }
  assert.deepEqual(snapshot,before);
  const corrected=projectAdvancement(state({level:19,pendingMilestones:[record(2)]}));
  assert.equal(corrected.pendingMilestoneCount,1);
  assert.equal(corrected.surplusMilestoneCount,0);
  assert.equal(corrected.milestoneCapacity,0);
});
