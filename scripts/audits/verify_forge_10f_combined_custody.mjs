import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const ancestor = "863529543fe16c896c3786df610ef05db15cc3d9";
const forge = "d99cee13317b0c3669bf7d911b8424eccbc9d38b";
const assignment = "25553b88e9e9175d314b1ff6a9c36c951f3ecba6";
const conflicts = [
  "docs/ACTIVE_WORK.md",
  "docs/HANDOFF_LOG.md",
  "docs/research/I2J_FORGE_TRANCHE7_SOURCE_2026-11-29.json",
  "docs/research/I2J_FORGE_TRANCHE8_SOURCE_2026-11-29.json"
];
const additions = [
  "docs/research/forge-10f-combined-prior-sources/d99cee13-ACTIVE_WORK.md",
  "docs/research/forge-10f-combined-prior-sources/25553b88-ACTIVE_WORK.md",
  "docs/research/forge-10f-combined-prior-sources/d99cee13-HANDOFF_LOG.md",
  "docs/research/forge-10f-combined-prior-sources/25553b88-HANDOFF_LOG.md",
  "docs/research/forge-10f-combined-prior-sources/d99cee13-I2J_FORGE_TRANCHE7_SOURCE_2026-11-29.json",
  "docs/research/forge-10f-combined-prior-sources/25553b88-I2J_FORGE_TRANCHE7_SOURCE_2026-11-29.json",
  "docs/research/forge-10f-combined-prior-sources/d99cee13-I2J_FORGE_TRANCHE8_SOURCE_2026-11-29.json",
  "docs/research/forge-10f-combined-prior-sources/25553b88-I2J_FORGE_TRANCHE8_SOURCE_2026-11-29.json",
  ".github/workflows/validate-forge-10f-combined.yml",
  "scripts/audits/verify_forge_10f_combined_custody.mjs",
  "docs/research/I2J_FORGE_10F_COMBINED_RECONCILIATION_2026-12-03.md"
];
const archive = (path, ref) => "docs/research/forge-10f-combined-prior-sources/" + ref.slice(0,8) + "-" + path.split("/").at(-1);
const git = (...args) => execFileSync("git", args, {encoding:"utf8",maxBuffer:16*1024*1024});
function tree(ref) {
 const result = new Map();
 for (const entry of git("ls-tree","-rz","--full-tree",ref).split("\0").filter(Boolean)) {
  const index = entry.indexOf("\t");
  assert.ok(index > 0);
  const path = entry.slice(index+1);
  assert.ok(!result.has(path),"Duplicate tree path");
  result.set(path,entry.slice(0,index));
 }
 return result;
}
const parents = git("cat-file","-p","HEAD").split("\n\n")[0].split("\n")
 .filter(line => line.startsWith("parent ")).map(line => line.slice(7));
assert.deepEqual(parents,[forge,assignment],"Combined commit must retain both exact parents");
const original = tree(ancestor), left = tree(forge), right = tree(assignment), actual = tree("HEAD");
const all = [...new Set([...original.keys(),...left.keys(),...right.keys()])];
const lchange = all.filter(path => original.get(path)!==left.get(path));
const rchange = all.filter(path => original.get(path)!==right.get(path));
const overlap = rchange.filter(path => lchange.includes(path));
assert.equal(lchange.length,55);
assert.equal(rchange.length,19);
assert.deepEqual(overlap.sort(),[...conflicts].sort());
const independentOnly = rchange.filter(path => !lchange.includes(path));
assert.equal(independentOnly.length,15);
const expected = new Map(left);
for (const path of independentOnly) {
 assert.ok(!left.has(path) && right.has(path),"Expected independent addition "+path);
 expected.set(path,right.get(path));
}
function verifyUnion(candidate) {
 const extras = [...candidate.keys()].filter(path => !expected.has(path)).sort();
 assert.deepEqual(extras,[...additions].sort(),"Unexpected extra paths");
 for (const [path,value] of expected) {
  if (conflicts.includes(path)) {
   assert.match(candidate.get(path) ?? "",/^100644 blob [a-f0-9]{40}$/,"Missing reconciled document "+path);
  } else assert.equal(candidate.get(path),value,"Parent source or mode drift: "+path);
 }
 for (const path of conflicts) for (const [ref,source] of [[forge,left],[assignment,right]]) {
  assert.equal(candidate.get(archive(path,ref)),source.get(path),"Parent preimage drift: "+path);
 }
}
verifyUnion(actual);
// Mutation controls exercise the same verifier against the real input trees.
const first=independentOnly[0], protectedPath="components/AssignItemButton.js";
for(const mutate of [
 t=>t.delete(first),
 t=>t.set(protectedPath,"100755 blob "+"0".repeat(40)),
 t=>t.set("unexpected-file","100644 blob "+"0".repeat(40)),
 t=>t.set(archive(conflicts[0],assignment),"100644 blob "+"0".repeat(40)),
]) {
 const modified=new Map(actual);mutate(modified);
 assert.throws(()=>verifyUnion(modified),assert.AssertionError);
}
console.log("PASS COMBINED-SOURCE-UNION: two exact parents, 15 unchanged independent additions, four reconciled documents, eight exact preimages, no other source or mode changes; four negative controls passed.");
