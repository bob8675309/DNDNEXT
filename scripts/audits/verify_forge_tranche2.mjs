import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const manifest=JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE2_SOURCE_2026-11-28.json","utf8"));
const combined=readFileSync(manifest.combinedRunner,"utf8").split(/\r?\n/).map(line=>line.trim());
const digest=(algorithm,value)=>createHash(algorithm).update(value).digest("hex");

function assertBlob(path,expected) {
  const bytes=readFileSync(path);
  const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
  assert.equal(blob,expected,path);
}

assert.deepEqual(manifest.prs.map(({pr})=>pr),[350,351,352,353,354,355,356]);
for(const {pr,files,assertionRegions} of manifest.prs){
  for(const file of files){
    if(file.disposition==="exact_copy"){
      assert.equal(file.originalBlob,file.survivingBlob,file.originalPath);
      assertBlob(file.survivingPath,file.originalBlob);
    }else if(file.disposition==="behavioral_successor_verified"){
      assertBlob(file.survivingPath,file.survivingBlob);
    }else{
      assert.equal(file.disposition,"deferred_preserved");
      assert.match(file.survivingRef,/^[a-f0-9]{40}$/);
    }
  }
  for(const {anchor,lineCount,sha256,originalLines} of assertionRegions){
    const occurrences=combined.map((line,index)=>({line,index})).filter(({line,index})=>
      line===anchor[0] && anchor.every((value,offset)=>combined[index+offset]===value)
      && digest("sha256",combined.slice(index,index+lineCount).join("\n"))===sha256);
    assert.equal(occurrences.length,1,"PR "+pr+" original lines "+originalLines.join("–"));
  }
}
for(const [path,blob] of Object.entries(manifest.i1bDependencies)) assertBlob(path,blob);
console.log("PASS FORGE-TRANCHE2-SOURCE: original fixture/workflow/dossier pins and exact combined assertion regions for #351–356.");

const [mode,logPath]=process.argv.slice(2);
if(mode){
  const log=readFileSync(logPath,"utf8");
  if(mode==="i1b"){
    const pass=[...log.matchAll(/^PASS (I1B-\d\d):/gm)].map(match=>match[1]).sort();
    assert.deepEqual(pass,["I1B-01","I1B-02","I1B-04","I1B-05","I1B-06"]);
    assert.match(log,/^KNOWN INTEGRATION GAP I1B-03: same nonce \+ CHANGED-ONLY private Story was ACCEPTED as old character/m);
    console.log("::notice title=Historical signed I1B::I1B-01/02/04/05/06 passed. I1B-03 reproduced the historical RED acceptance of changed Story with the old nonce.");
  }else{
    assert.equal(mode,"combined");
    const expected=Object.entries({C:11,D:11,E:6,F:10,G:14,H:8}).flatMap(([letter,count])=>
      Array.from({length:count},(_,index)=>"I1"+letter+"-"+String(index+1).padStart(2,"0")));
    const pass=[...log.matchAll(/^PASS (I1[C-H]-\d\d)(?::| RED GATE:)/gm)].map(match=>match[1]).sort();
    assert.deepEqual(pass,expected);
    assert.match(log,/^PASS I1C-03: changed-only Story rejects 22023/m);
    assert.match(log,/^PASS I1G-14 RED GATE: source-owning acquisition trigger ABSENT/m);
    console.log("::notice title=Signed I1C through I1H::All 60 original I1C–I1H markers passed, including I1C-03 changed Story rejection (22023) and I1G-14 pre-acquisition RED rollback.");
  }
}
