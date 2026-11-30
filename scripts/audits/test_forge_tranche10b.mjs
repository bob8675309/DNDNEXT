import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadCustody, verifyCustody, verifyReferences, verifyMarkers } from "./verify_forge_tranche10b.mjs";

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
