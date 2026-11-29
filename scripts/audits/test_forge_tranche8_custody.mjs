import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadManifest, verifyCustody } from "./verify_forge_tranche8.mjs";

const source = loadManifest();
const validate = change => {
  const candidate = structuredClone(source);
  change(candidate);
  verifyCustody(candidate);
};
const find = (manifest, disposition) => manifest.contributions.find(row => row.disposition === disposition);

test("accepts all exact contributions and dependency graphs", () => verifyCustody(source));
test("rejects a missing or duplicated contribution", () => {
  assert.throws(() => validate(m => m.contributions.pop()), /138 contributions/);
  assert.throws(() => validate(m => { m.contributions[1] = m.contributions[0]; }), /duplicate/);
});
test("rejects an incorrect original source blob", () => {
  assert.throws(() => validate(m => { m.contributions[0].originalBlob = "0".repeat(40); }));
});
test("rejects a changed exact original, restored dossier, archive or successor", () => {
  for (const disposition of ["exact", "restored", "existing-archive", "variant"]) {
    const target = find(source, disposition).candidatePath;
    assert.throws(() => verifyCustody(source, path =>
      path === target ? Buffer.from("modified") : readFileSync(path)), /Source blob mismatch/);
  }
});
test("rejects a missing expected candidate file", () => {
  const target = find(source, "restored").candidatePath;
  assert.throws(() => verifyCustody(source, path =>
    path === target ? readFileSync("") : readFileSync(path)), { code: "ENOENT" });
});
test("rejects a variant disguised as an exact copy", () => {
  assert.throws(() => validate(m => { find(m, "variant").disposition = "exact"; }), /Incorrect disposition/);
});
test("rejects swapped exact and restored classifications even if totals match", () => {
  assert.throws(() => validate(m => {
    const exact = find(m, "exact");
    const restored = find(m, "restored");
    exact.disposition = "restored";
    exact.startingCandidateBlob = null;
    restored.disposition = "exact";
    restored.startingCandidateBlob = restored.originalBlob;
  }), /Starting candidate blob inventory/);
});
test("rejects an unrelated archive path or modified historical variant archive", () => {
  assert.throws(() => validate(m => { find(m, "existing-archive").candidatePath = "docs/unrelated.md"; }));
  const target = source.contributions.find(row => row.originalArchive).originalArchive;
  assert.throws(() => verifyCustody(source, path =>
    path === target ? Buffer.from("modified archive") : readFileSync(path)), /Source blob mismatch/);
});
test("rejects missing direct or transitive workflow dependencies", () => {
  assert.throws(() => validate(m => m.contributions.find(row => row.dependencies.length).dependencies.pop()),
    /Dependencies changed/);
  assert.throws(() => validate(m => m.historicalWorkflows[3].dependencies.pop()),
    /Incomplete workflow dependencies/);
});
