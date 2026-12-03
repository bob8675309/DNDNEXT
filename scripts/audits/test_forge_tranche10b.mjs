import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadCustody, verifyCustody, verifyReferences, verifyRuntimeIndex, verifyMarkers } from "./verify_forge_tranche10b.mjs";

test("all 94 records and actual preserved bytes reconcile", () => verifyCustody(loadCustody()));
test("missing contribution is rejected", () => {
 const m = loadCustody();
 m.contributions.pop();
 assert.throws(() => verifyCustody(m), /Missing original contribution/);
});
test("incorrect historical blob is rejected", () => {
 const m = loadCustody();
 m.contributions[0].originalBlob = "0".repeat(40);
 assert.throws(() => verifyCustody(m), /Original blob mismatch/);
});
test("modified archive is rejected", () => {
 const m = loadCustody();
 const changed = m.contributions[0].preservation.path;
 assert.throws(() => verifyCustody(m, path => path === changed ? Buffer.from("changed") : readFileSync(path)), /Preserved bytes/);
});
test("broken dependency identity is rejected against both source trees", () => {
 const m = loadCustody();
 const row = m.contributions.find(entry => entry.dependencies[0]?.originalBlob);
 const dep = row.dependencies[0];
 const originals = new Map(m.contributions.map(entry => [entry.originalPath, entry.originalBlob]));
 const held = new Map();
 for (const entry of m.contributions) {
  for (const source of entry.dependencies) {
   if (source.originalBlob) originals.set(source.path, source.originalBlob);
   if (source.heldBlob) held.set(source.path, source.heldBlob);
  }
  for (const successor of entry.heldSuccessors) held.set(successor.path, successor.blob);
 }
 dep.originalBlob = "0".repeat(40);
 assert.throws(() => verifyReferences(m, originals, held), /Original dependency/);
});
test("missing or reordered signed markers fail", () => {
 assert.throws(() => verifyMarkers("PASS TR10B-AUTHORITY:\nPASS TR10B-STORY-REPLAY:\n"));
});

test("protected application index permits only the four pinned Forge runtime successors", () => {
 const manifest = JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE6_SOURCE_2026-11-28.json", "utf8"));
 const paths = ["components/NpcForgeAbilityStep.js", "components/useNpcForgeController.js", "utils/characterCreation.js", "utils/characterCreationGuidance.js"];
 const approved = paths.map((path) => [...manifest.dependencies, ...manifest.supplementalDependencies]
  .find((dependency) => dependency.path === path));
 const style = "100644 " + "1".repeat(40) + " 0\tstyles/forge.css\0";
 const row = (dependency, blob) => `100644 ${blob} 0\t${dependency.path}\0`;
 const originals = approved.map((dependency) => row(dependency, dependency.candidate));
 const archives = [];
 const latestBlobs = approved.map((dependency) => {
  archives.push([dependency.priorCandidatePath, /Original runtime archive differs/]);
  let latest = dependency.candidateSuccessor;
  for (let successor = dependency.next; successor; successor = successor.next) {
   archives.push([successor.priorCandidatePath, /Runtime successor archive differs/]);
   latest = successor.candidateBlob;
  }
  return latest;
 });
 const updated = approved.map((dependency, i) => row(dependency, latestBlobs[i])).join("") + style;
 const baseline = createHash("sha256").update(originals.join("") + style).digest("hex");
 verifyRuntimeIndex(Buffer.from(updated), baseline, approved);
 for (const latest of latestBlobs) {
  assert.throws(() => verifyRuntimeIndex(Buffer.from(updated.replace(latest, "2".repeat(40))), baseline, approved),
   /Approved runtime successor is absent/);
 }
 assert.throws(() => verifyRuntimeIndex(Buffer.from(updated.replace(style, "")), baseline, approved),
  /Protected application index differs/);
 for (const [archive, message] of archives) {
  const read = (path) => path === archive ? Buffer.from("changed") : readFileSync(path);
  assert.throws(() => verifyRuntimeIndex(Buffer.from(updated), baseline, approved, read), message);
 }
});
