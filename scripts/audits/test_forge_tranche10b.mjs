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

test("protected application index permits only the two pinned Forge runtime successors", () => {
 const manifest = JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE6_SOURCE_2026-11-28.json", "utf8"));
 const controller = manifest.dependencies.find(({ path }) => path === "components/useNpcForgeController.js");
 const [guidance] = manifest.supplementalDependencies;
 const approved = [controller, guidance];
 const style = "100644 " + "1".repeat(40) + " 0\tstyles/forge.css\0";
 const row = (dependency, blob) => `100644 ${blob} 0\t${dependency.path}\0`;
 const original = row(controller, controller.candidate) + style + row(guidance, guidance.candidate);
 const updated = row(controller, controller.next.candidateBlob) + style + row(guidance, guidance.candidateSuccessor);
 const baseline = createHash("sha256").update(original).digest("hex");
 verifyRuntimeIndex(Buffer.from(updated), baseline, approved);
 for (const dependency of approved) {
  const latest = dependency.next?.candidateBlob ?? dependency.candidateSuccessor;
  assert.throws(() => verifyRuntimeIndex(Buffer.from(updated.replace(latest, "2".repeat(40))), baseline, approved),
   /Approved runtime successor is absent/);
 }
 assert.throws(() => verifyRuntimeIndex(Buffer.from(updated.replace(style, "")), baseline, approved),
  /Protected application index differs/);
 for (const [archive, message] of [
  [controller.priorCandidatePath, /Original runtime archive differs/],
  [controller.next.priorCandidatePath, /Runtime successor archive differs/],
  [guidance.priorCandidatePath, /Original runtime archive differs/],
 ]) {
  const read = (path) => path === archive ? Buffer.from("changed") : readFileSync(path);
  assert.throws(() => verifyRuntimeIndex(Buffer.from(updated), baseline, approved, read), message);
 }
});
