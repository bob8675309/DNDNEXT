import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const manifest=JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE3_SOURCE_2026-11-28.json","utf8"));
const digest=(algorithm,content)=>createHash(algorithm).update(content).digest("hex");

function assertBlob(path,expected) {
  const bytes=readFileSync(path);
  const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
  assert.equal(blob,expected,path);
}

assert.deepEqual(manifest.prs.map(({pr})=>pr),[357,358,359,360,361]);
assertBlob(manifest.runner,manifest.runnerBlob);
const runner=readFileSync(manifest.runner,"utf8").split(/\r?\n/).map(line=>line.trim());
const counts={"exact copy":0,"historical handoff":0,"combined assertion region":0};
let lines=0;
for(const {pr,head,files,region,markers} of manifest.prs){
  const [first,last]=region.lines;
  const section=runner.slice(first-1,last).join("\n");
  assert.equal(digest("sha256",section),region.sha256,"PR "+pr+" assertion region");
  assert.deepEqual([...section.matchAll(/PASS (I1[I-M]-\d\d)\b/g)].map(match=>match[1]),markers);
  for(const file of files){
    assert.ok(Object.hasOwn(counts,file.disposition),file.originalPath);
    counts[file.disposition]++;
    if(file.disposition==="exact copy"){
      assert.equal(file.originalBlob,file.survivingBlob,file.originalPath);
      assertBlob(file.survivingPath,file.originalBlob);
    }else if(file.disposition==="historical handoff"){
      assert.equal(file.survivingRef,head);
    }else{
      assert.equal(file.survivingPath,manifest.runner);
      assert.equal(file.survivingBlob,manifest.runnerBlob);
    }
  }
  lines+=last-first+1;
}
assert.deepEqual(counts,{"exact copy":17,"historical handoff":10,"combined assertion region":5});
assert.equal(lines,688);
console.log("PASS FORGE-TRANCHE3-SOURCE: 17 exact source copies, 10 pinned handoff refs, 688 original assertion-region lines.");

const [logPath]=process.argv.slice(2);
if(logPath){
  const log=readFileSync(logPath,"utf8");
  const counts={I:8,J:9,K:9,L:12,M:6};
  const expected=Object.entries(counts).flatMap(([letter,count])=>
    Array.from({length:count},(_,index)=>"I1"+letter+"-"+String(index+1).padStart(2,"0")));
  assert.deepEqual(manifest.prs.flatMap(({markers})=>markers),expected);
  const observed=[...log.matchAll(/^PASS (I1[I-M]-\d\d)\b/gm)].map(match=>match[1]);
  assert.deepEqual(observed,expected);
  assert.match(log,/^PASS I1L-02 SOURCE RED:.*FAILS to project absent classFeatureChoices/m);
  assert.match(log,/^PASS I1L-03:.*normalized sheet\/player projection/m);
  assert.match(log,/^PASS I1M-02 EXPECTED SOURCE RED:.*older character legacy snapshot is replaced/m);
  assert.match(log,/^PASS I1M-03:.*original legacy Fighter sheet all preserved/m);
  assert.doesNotMatch(log,/^PASS I1O-/m);
  console.log("::notice title=Forge tranche 3 signed outcomes::44/44 exactly once: I1I 8, I1J 9, I1K 9, I1L 12, I1M 6. Original I1L-02 and I1M-02 REDs observed, separate I1L-03 and I1M-03 scratch GREENs passed.");
}
