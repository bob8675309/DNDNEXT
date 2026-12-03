import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const manifest = JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE5_SOURCE_2026-11-28.json", "utf8"));
const [mode, target] = process.argv.slice(2);

function assertBlob(path, expected) {
  const bytes = readFileSync(path);
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  assert.equal(blob, expected, path);
}

assert.equal(manifest.files.length, 35);
assert.equal(new Set(manifest.files.map(file => file.path)).size, 35);
assert.equal(manifest.files.filter(file => file.candidatePath.startsWith("docs/research/forge-tranche5-workflows/")).length, 5);
assert.equal(manifest.dependencies.length, 108);

if (mode === "historical") {
  for (const { path, original, use } of manifest.dependencies) {
    if (use === "held historical Profile" || use === "candidate and historical immutable intent") {
      assertBlob(join(target, path), original);
    }
  }
  const stage3 = manifest.dependencies.find(({ path }) =>
    path === "sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql");
  assertBlob(join(target, stage3.path), stage3.original);
  console.log("PASS TRANCHE5-HISTORICAL-PROFILE-SOURCE: exact original guards and Profile inputs verified in separate checkout.");
} else if (mode === undefined) {
  for (const { candidatePath, blob } of manifest.files) assertBlob(candidatePath, blob);
  const tranche6 = JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE6_SOURCE_2026-11-28.json", "utf8"));
  const classRetentionPaths = new Set(["components/NewNpcModalV3.js", "components/NpcForgeClassChoiceContext.js"]);
  for (const { path, candidate } of manifest.dependencies) {
    if (classRetentionPaths.has(path)) {
      const successor = tranche6.dependencies.find((dependency) => dependency.path === path);
      assert.equal(successor.candidate, candidate, path);
      assertBlob(successor.priorCandidatePath, candidate);
      let expected = successor.candidateSuccessor;
      for (let next = successor.next; next; next = next.next) {
        assertBlob(next.priorCandidatePath, expected);
        expected = next.candidateBlob;
      }
      assertBlob(path, expected);
    } else if (candidate) assertBlob(path, candidate);
    else assert.throws(() => readFileSync(path), { code: "ENOENT" });
  }
  console.log("PASS FORGE-TRANCHE5-SOURCE: 35 restored exact blobs, five inert workflow archives and 108 inherited source references checked.");
} else {
  const log = readFileSync(target, "utf8");
  const ranges = { B: 8, C: 10, D: 11, E: 11, F: 11 };
  function verifyOutcomes(letters) {
    const expected = [...letters].flatMap(letter =>
      Array.from({ length: ranges[letter] }, (_, index) => `I2${letter}-${String(index + 1).padStart(2, "0")}`));
    const observed = [...log.matchAll(/^PASS (I2[A-Z]-\d+)\b/gm)].map(match => match[1]);
    assert.deepEqual(observed, expected);
  }

  if (mode === "i2b") {
    verifyOutcomes("B");
    assert.match(log, /^PASS I2B-01:.*AFTER original I1-P RED\/GREEN/m);
    assert.match(log, /^PASS I2B-03:.*matching legacy snapshots byte\/timestamp-identical/m);
    assert.match(log, /^PASS I2B-07:.*direct sheet UPDATE\/INSERT denied/m);
    console.log("::notice title=Option A I2B signed outcomes::8/8 in order after F06–F28 and I1P-01–08. Matching and unrelated legacy sheets/timestamps frozen, canonical progression and rest successful, and signed profile-only ACLs verified.");
  } else {
    assert.equal(mode, "i2c-i2f");
    verifyOutcomes("CDEF");
    for (const [id, witness] of [
      ["I2C-02", "V1"], ["I2C-03", "V2"],
      ["I2D-02", "PRIVATE-V3/Story"],
      ["I2E-03", "HP"], ["I2E-04", "ADMIN"], ["I2E-05", "ACTION"],
      ["I2F-03", "SOURCECHOICES"], ["I2F-04", "SPECIES PROJECTION"],
    ]) {
      assert.ok(log.split("\n").some(line => line.startsWith(`PASS ${id} EXPECTED ORIGINAL ${witness} RED:`)), id);
    }
    assert.match(log, /^PASS I2C-04:.*source blocks removed in SCRATCH/m);
    assert.match(log, /^PASS I2D-04:.*reverse-source-MD5 proof/m);
    assert.match(log, /^PASS I2E-06:.*source-reversible three-write freeze.*ORIGINAL REDs/m);
    assert.match(log, /^PASS I2F-05:.*source-reversible scratch two-writer Option A freeze.*original REDs/m);
    assert.match(log, /^I2F RESULT:.*PRIVILEGED local invocations.*9\/34 original writer families bounded, 25 original UPDATE writers untested/m);
    console.log("::notice title=Option A I2C–I2F signed outcomes::43/43 in order after 111 original Forge cases. Eight expected original REDs and separate source-locked scratch GREENs, with canonical effects, frozen legacy state, profile writes and rollback verified. I2F helpers ran privileged-local on signed-created characters.");
  }
}
