import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { c34, guard } from "../integration/tranche10a/sources.mjs";
import { gitBlob } from "../integration/pr318/paired_sources.mjs";

const dossier = "docs/pr-integration/PR-345.md";
const digest = "a62645b963a5693f9caa0d10b80c836978cdcda1b25f90b2e000ab2dba300989";
export const loadManifest = () => JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE10A_SOURCE_2026-11-29.json","utf8"));
const runtime = {
 "pages/npcs.js":"7fc00b9b3ace6233d1648a3d017f8a05e072d722",
 "pages/admin/activity.js":"47fe5943e6e0f7f0759016125c6100f671a0c732",
 "package-lock.json":"5eebe9b6be13f233a7d8c6311ed6e55aec57fa7a",
};
export function verifySources(m,read=readFileSync) {
 assert.deepEqual([m.originalHead,m.immediateBase,m.candidateBase,m.c34],[
  "4f5f8ff7587aff1a68f21581ad68a4752789f54a","9437b9d0a2bedc3ba78110c612543f6033674a72",
  "129f63787915c06d4d4bb35508a6f4dd1c22bc38",c34,
 ]);
 assert.equal(m.dossier.path,dossier);
 const input=read(dossier);
 assert.equal(gitBlob(input),"c18e21caacad8a59075041c117f979eba2d54187");
 const expected=new Map([...input.toString().matchAll(/^\| `([^`]+)` \| \w+ \| \d+\/\d+ \| `([a-f0-9]{40})` \|$/gm)].map(x=>[x[1],x[2]]));
 assert.equal(m.contributions.length,94);
 assert.deepEqual([...new Set(m.contributions.map(x=>x.path))].sort(),[...expected.keys()].sort(),"Missing or duplicate original path");
 const counts={exact:0,absent:0,variant:0};
 for(const row of m.contributions){
  assert.equal(row.originalBlob,expected.get(row.path));
  const kind=row.startingCandidateBlob===null?"absent":row.startingCandidateBlob===row.originalBlob?"exact":"variant";
  assert.equal(row.startingDisposition,kind,"Incorrect disposition");
  counts[kind]++;
  assert.ok(row.disposition.trim());
  for(const file of row.exactArchives) assert.equal(gitBlob(read(file)),row.originalBlob,file);
 }
 assert.deepEqual(counts,{exact:10,absent:55,variant:29});
 assert.equal(createHash("sha256").update(JSON.stringify(m.contributions.map(row=>[row.path,row.startingCandidateBlob]))).digest("hex"),digest,"Candidate baseline changed");
 assert.equal(m.c34Sources.length,32);
 assert.equal(new Set(m.c34Sources.map(row=>row.path)).size,32);
 for(const [path,blob] of Object.entries(runtime)) assert.equal(gitBlob(read(path)),blob,path);
}
function verifyHeld(manifest,path){
 const git=(...args)=>execFileSync("git",["-C",path,...args],{encoding:"utf8"}).trim();
 assert.equal(git("rev-parse","HEAD"),c34);
 for(const {path:source,blob} of manifest.c34Sources) assert.equal(gitBlob(readFileSync(resolve(path,source))),blob,source);
 assert.equal(git("status","--porcelain"),"");
}
export function verifyMarkers(log) {
 assert.deepEqual([...log.matchAll(/^PASS TR10-([A-Z-]+):/gm)].map(x=>x[1]),["FORGE","DESTINATION","EDITOR","LATE-LOAD","LATE-SAVE","DENIAL"]);
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [mode,arg]=process.argv.slice(2);
 if(mode==="markers"){
  verifyMarkers(readFileSync(arg,"utf8"));
  console.log("::notice title=Tranche 10A signed outcomes::6/6 ordered signed and Chromium cases. Genuine Forge event and replay, canonical hidden destination, original editor and stale/denial controls passed.");
 }else{
  const manifest=loadManifest();
  verifySources(manifest);
  assert.equal(guard({}),false);
  if(mode==="held") verifyHeld(manifest,arg);
  console.log("::notice title=Tranche 10A source custody::94 #345 rows verified, including 10 exact, 55 absent, 29 variants. 32 C34 dependency pins recorded.");
 }
}
