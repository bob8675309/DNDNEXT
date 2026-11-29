import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE7_SOURCE_2026-11-29.json", "utf8"));
const rows = manifest.contributions;
const counts = { Exact: 0, Missing: 0, Variant: 0 };
const sha = /^[a-f0-9]{40}$/;

function assertBlob(path, expected) {
  const bytes = readFileSync(path);
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  assert.equal(blob, expected, path);
}

assert.equal(rows.length, 115);
assert.equal(new Set(rows.map(({ pr, originalPath }) => `${pr}:${originalPath}`)).size, rows.length);
assert.deepEqual([...new Set(rows.map(row => row.pr))], [324, 328, 329, 330, 331]);
let archives = 0;
for (const row of rows) {
  assert.ok(Object.hasOwn(counts, row.startingDisposition));
  counts[row.startingDisposition]++;
  assert.match(row.originalHead, sha);
  assert.match(row.immediateBase, sha);
  assert.match(row.originalBlob, sha);
  const successor = manifest.candidateSuccessors?.[row.candidatePath];
  if (successor) {
    assertBlob(successor.priorCandidatePath, row.candidateBlob);
    if (successor.next) {
      assertBlob(successor.next.priorCandidatePath, successor.candidateBlob);
      assertBlob(row.candidatePath, successor.next.candidateBlob);
    } else {
      assertBlob(row.candidatePath, successor.candidateBlob);
    }
  } else {
    assertBlob(row.candidatePath, row.candidateBlob);
  }
  if (row.startingDisposition === "Variant") {
    assert.equal(row.historicalRef, row.originalHead);
    assert.match(row.startingCandidateBlob, sha);
    assert.notEqual(row.startingCandidateBlob, row.originalBlob);
    if (row.archivePath) {
      assert.ok(row.archivePath.startsWith("docs/research/forge-tranche7-workflows/"));
      assertBlob(row.archivePath, row.originalBlob);
      archives++;
    }
  } else {
    assert.equal(row.candidateBlob, row.originalBlob);
    assert.equal(row.startingCandidateBlob, row.startingDisposition === "Exact" ? row.originalBlob : null);
  }
}
assert.deepEqual(counts, { Exact: 61, Missing: 20, Variant: 34 });
assert.equal(archives, 6);
console.log("::notice title=Forge tranche-seven custody::115 contribution rows checked, including 61 existing exact blobs, 20 restored original dossiers, 34 historical variants and six inert original workflow archives.");
