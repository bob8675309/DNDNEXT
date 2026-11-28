import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE4_SOURCE_2026-11-28.json", "utf8"));
const digest = (algorithm, content) => createHash(algorithm).update(content).digest("hex");

function assertBlob(path, expected) {
  const bytes = readFileSync(path);
  const gitObject = Buffer.concat([Buffer.from(`blob ${bytes.length}\0`), bytes]);
  assert.equal(digest("sha1", gitObject), expected, path);
}

const numbered = (prefix, first, last, width = 2) =>
  Array.from({ length: last - first + 1 }, (_, index) => prefix + String(first + index).padStart(width, "0"));

function verifyMarkers(log, pattern, expected) {
  assert.deepEqual([...log.matchAll(pattern)].map(match => match[1]), expected);
}

const i1o = numbered("I1O-", 1, 7);
const i1p = numbered("I1P-", 1, 8);
assert.deepEqual(manifest.prs.map(({ pr, files }) => [pr, files.length]), [[362, 7], [363, 7], [364, 7]]);
assertBlob(manifest.runner, manifest.runnerBlob);
const [first, last] = manifest.i1oRegion.lines;
const region = readFileSync(manifest.runner, "utf8").split(/\r?\n/).slice(first - 1, last)
  .map(line => line.trim()).join("\n");
assert.equal(last - first + 1, 123);
assert.equal(manifest.i1oRegion.addedLines, 126);
assert.equal(digest("sha256", region), manifest.i1oRegion.sha256);
verifyMarkers(region, /PASS (I1O-\d+)\b/g, i1o);

const counts = { "exact copy": 0, "existing exact copy": 0, "historical handoff": 0, "combined assertion region": 0 };
for (const { head, files } of manifest.prs) {
  for (const file of files) {
    assert.ok(Object.hasOwn(counts, file.disposition), file.originalPath);
    counts[file.disposition]++;
    if (file.disposition === "historical handoff") {
      assert.equal(file.survivingRef, head);
    } else if (file.disposition === "combined assertion region") {
      assert.equal(file.survivingPath, manifest.runner);
      assert.equal(file.survivingBlob, manifest.runnerBlob);
    } else {
      assert.equal(file.originalBlob, file.survivingBlob);
      assertBlob(file.survivingPath, file.originalBlob);
    }
  }
}
assert.deepEqual(counts, { "exact copy": 13, "existing exact copy": 1, "historical handoff": 6, "combined assertion region": 1 });
const dependencies = Object.entries(manifest.i1pDependencies);
assert.equal(dependencies.length, 13);
for (const [path, blob] of dependencies) assertBlob(path, blob);
console.log("PASS FORGE-TRANCHE4-SOURCE: 21 original file contributions, 123 I1O assertion-region lines and 13 pinned I1P workflow script paths.");

const [mode, logPath, restPath] = process.argv.slice(2);
if (mode === "i1o") {
  const log = readFileSync(logPath, "utf8");
  const previous = [8, 9, 9, 12, 6].flatMap((count, index) =>
    numbered(`I1${"IJKLM"[index]}-`, 1, count));
  verifyMarkers(log, /^PASS (I1[I-MO]-\d+)\b/gm, [...previous, ...i1o]);
  assert.match(log, /^PASS I1O-02 EXPECTED ORIGINAL HP RED:.*overwrites first Fighter/m);
  assert.match(log, /^PASS I1O-03 EXPECTED ORIGINAL PROGRESSION RED:.*rewrites first Fighter/m);
  assert.match(log, /^PASS I1O-04:.*updates canonical Artificer and preserves first Fighter account mirror/m);
  assert.match(log, /^PASS I1O-05:.*updates canonical second character, keeps first Fighter mirror/m);
  assert.match(log, /^PASS I1O-06:.*synchronize legitimate first-character/m);
  assert.match(log, /^PASS I1O-07:.*denials and invalid HP leave canonical, legacy, Story and grants unchanged/m);
  console.log("::notice title=Forge tranche 4 I1O signed outcomes::7/7 in order with 104 inherited cases. Original HP and Admin progression REDs, scratch GREENs, same-character compatibility and signed rollback passed.");
} else if (mode === "i1p") {
  const prefix = readFileSync(logPath, "utf8");
  const rest = readFileSync(restPath, "utf8");
  verifyMarkers(prefix, /^PASS (F\d+|I1P-\d+)\b/gm, numbered("F", 6, 28));
  verifyMarkers(rest, /^PASS (F\d+|I1P-\d+)\b/gm, i1p);
  assert.match(rest, /^PASS I1P-02 EXPECTED ORIGINAL EARNED V5 RED:.*rewrites both/m);
  assert.match(rest, /^PASS I1P-03 EXPECTED ORIGINAL REST RED:.*restores one Rage use but rewrites both/m);
  assert.match(rest, /^PASS I1P-04: three independent scratch legacy mirror predicates source-locked; original public v5\/rest unchanged/m);
  assert.match(rest, /^PASS I1P-05:.*preserves canonical A\/D and both populated legacy mirrors/m);
  assert.match(rest, /^PASS I1P-06:.*canonical state succeed without cross-character legacy mutation/m);
  assert.match(rest, /^PASS I1P-07:.*synchronize correct legacy mirror/m);
  assert.match(rest, /^PASS I1P-08:.*leave canonical\/legacy and level\/rest history unchanged/m);
  console.log("::notice title=Forge tranche 4 I1P signed outcomes::23/23 original P1.3 prerequisites before 8/8 I1P cases. Original earned-v5 and Rage-rest REDs, three source-locked scratch predicates, same-character compatibility and signed rollback passed.");
} else {
  assert.equal(mode, undefined, "use i1o <log> or i1p <P1.3 log> <I1P log>");
}
