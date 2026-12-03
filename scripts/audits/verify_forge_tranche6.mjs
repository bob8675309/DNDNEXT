import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const manifest = JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE6_SOURCE_2026-11-28.json", "utf8"));
const [mode, arg] = process.argv.slice(2);
const stages = {
  i2g: {
    count: 9,
    validator: "validate_i2g_levelup_v1_scope.mjs",
    red: /^PASS I2G-03 EXPECTED SOURCE RED:.*clobbers BOTH unrelated editable account snapshots/m,
    green: /^PASS I2G-06 .*canonical level-up and event\/session\/HP unchanged.*snapshots and timestamps frozen/m,
    summary: "Expected original v1 overwrite RED and scratch GREEN. Canonical level, HP and history, replay and signed denials verified.",
  },
  i2h: {
    count: 10,
    validator: "validate_i2h_tough_option_a_scope.mjs",
    red: /^PASS I2H-04 ORIGINAL TOUGH RED:.*overwrites TWO unrelated editor legacy account sheets/m,
    green: /^PASS I2H-06 .*gets \+2, canonical HP\/level\/session\/event persist.*snapshots and timestamps frozen/m,
    summary: "Expected original Tough overwrite RED and scratch GREEN. +2 HP, acquisition timing and rollback verified on synthetic Tough specimens.",
  },
  i2i: {
    count: 11,
    validator: "validate_i2i_admin_feature_scope.mjs",
    red: /^PASS I2I-03 ORIGINAL RED:.*clobbers TWO unrelated editable legacy account sheets/m,
    green: /^PASS I2I-05 SCRATCH GREEN:.*canonical Lucky and G provenance.*account sheet\/timestamp frozen/m,
    summary: "Expected original Admin overwrite RED and scratch GREEN. Canonical feat and boon, grant provenance, idempotence and signed rollback verified. I2I-11 remains local and rolled back.",
  },
};

function assertBlob(path, expected) {
  const bytes = readFileSync(path);
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  assert.equal(blob, expected, path);
}

const restored = manifest.files.filter(file => file.candidatePath);
const archives = restored.filter(file => file.path.startsWith(".github/workflows/"));
assert.equal(manifest.files.length, 24);
assert.equal(new Set(manifest.files.map(file => file.path)).size, 24);
assert.equal(restored.length, 22);
assert.equal(archives.length, 3);
assert.equal(manifest.dependencies.length, 173);
assert.deepEqual(manifest.supplementalDependencies.map(({ path }) => path), ["utils/characterCreation.js", "utils/characterCreationGuidance.js", "components/NpcForgeClassGuide.js"]);

if (mode === undefined) {
  for (const file of manifest.files) {
    if (file.candidatePath) assertBlob(file.candidatePath, file.blob);
    else assert.equal(file.historicalRef, manifest.source);
  }
  for (const { path, candidate, priorCandidatePath, candidateSuccessor, next } of [...manifest.dependencies, ...manifest.supplementalDependencies]) {
    if (priorCandidatePath) {
      assertBlob(priorCandidatePath, candidate);
      let expected = candidateSuccessor;
      for (let successor = next; successor; successor = successor.next) {
        assertBlob(successor.priorCandidatePath, expected);
        expected = successor.candidateBlob;
      }
      assertBlob(path, expected);
    } else if (candidate) assertBlob(path, candidate);
    else assert.throws(() => readFileSync(path), { code: "ENOENT" });
  }
  console.log("PASS FORGE-TRANCHE6-SOURCE: 22 restored exact blobs, two pinned historical handoffs, three inert archives, 173 inherited references and three supplemental Forge sources.");
} else if (mode === "scope") {
  assert.ok(Object.hasOwn(stages, arg), arg);
  // Keep the original validator and its workflow paths intact in a temporary source layout.
  const scratch = mkdtempSync(join(tmpdir(), "forge-tranche6-scope-"));
  try {
    mkdirSync(join(scratch, ".github/workflows"), { recursive: true });
    for (const dir of ["docs", "scripts"]) symlinkSync(resolve(dir), join(scratch, dir), "dir");
    for (const file of archives) {
      assertBlob(file.candidatePath, file.blob);
      symlinkSync(resolve(file.candidatePath), join(scratch, file.path), "file");
    }
    execFileSync(process.execPath, [resolve("scripts", stages[arg].validator)], { cwd: scratch, stdio: "inherit" });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
} else {
  assert.ok(Object.hasOwn(stages, mode), mode);
  const { count, red, green, summary } = stages[mode];
  const log = readFileSync(arg, "utf8");
  const prefix = mode.toUpperCase();
  const expected = Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1).padStart(2, "0")}`);
  const observed = [...log.matchAll(/^PASS (I2[A-Z]-\d+)\b/gm)].map(match => match[1]);
  assert.deepEqual(observed, expected);
  assert.match(log, red);
  assert.match(log, green);
  assert.ok(log.search(red) < log.search(green));
  if (mode === "i2i") assert.match(log, /^PASS I2I-11 separate LOCAL SQL .*rolled-back scratch/m);
  console.log(`::notice title=Option A ${prefix} signed outcomes::${count}/${count} exactly once in order. ${summary}`);
}
