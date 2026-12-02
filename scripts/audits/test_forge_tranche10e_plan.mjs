import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { verifyPlan } from "./verify_forge_tranche10e_plan.mjs";
const manifest=JSON.parse(readFileSync(new URL("../../docs/research/I2J_FORGE_TRANCHE10E_SOURCE_2026-12-02.json",import.meta.url),"utf8"));
const map=new Map(Object.values(manifest.sources).map(s=>[s.commit+":"+s.path,s.blob]));
const lookup=(c,p)=>map.get(c+":"+p);
test("complete public-source plan stays unsigned",()=>assert.deepEqual(verifyPlan(manifest,lookup),{sources:22,phases:5,signedAcceptance:false}));
const cases=[
  ["signed promotion",m=>m.signedAcceptance=true,/cannot claim signed acceptance/],
  ["P6 before P4",m=>[m.phases[2],m.phases[3]]=[m.phases[3],m.phases[2]],/Wrong phase order/],
  ["missing P3",m=>delete m.sources.p3,/Missing or extra source/],
  ["missing P7 prerequisite",m=>m.phases[4].after=[],/Missing phase prerequisite/],
  ["blob drift",m=>m.sources.p4.blob="0".repeat(40),/Source identity mismatch/],
  ["wrong commit",m=>m.sources.p6.commit=m.candidateBase,/Wrong source commit/],
  ["trade hold removed",m=>m.deferred=m.deferred.filter(x=>x!=="original-trade-signed-acceptance"),/Required hold removed/],
  ["path escape",m=>m.sources.p4.path="sql/../secret",/Unsafe source path/]
];
for(const [label,mutate,expected] of cases)test(label,()=>{const m=structuredClone(manifest);mutate(m);assert.throws(()=>verifyPlan(m,lookup),expected);});
test("missing Git object fails closed",()=>assert.throws(()=>verifyPlan(manifest,()=>undefined),/Source identity mismatch/));
