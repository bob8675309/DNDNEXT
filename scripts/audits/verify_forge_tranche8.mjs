import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const originalHead = "69e741d7c7d8874c22467e2d30791e30c009ff6e";
const originalBase = "51c351a142d03378dff8e47e05182afe21a15622";
const candidateBase = "53d1f0f0b7a8510cae00307905af41600fed1163";
const evidenceDir = "docs/archive/p1_3_source_evidence_2026-11-07/";
const historyDir = "docs/research/p1-3-tranche8-history/";
const graphDoc = "P1_3_Global_Lock_Order_Research_2026-11-01.md";
const ownerDoc = "TACTICAL_ENCOUNTER_OWNER_DECISIONS.md";
const dossierPath = "docs/pr-integration/PR-317.md";
const dossierBlob = "491f7940781f473c133c676064295cfc771b8237";
const variants = [
  ".github/workflows/validate-p1-3-lock-graph.yml",
  "docs/ACTIVE_WORK.md",
  "docs/HANDOFF_LOG.md",
  "docs/P1_2_Command_Replay_Contract_2026-11-01.md",
  "docs/PHASED_DEVELOPMENT_CHECKLIST.md",
  "docs/START_HERE_ACTIVE_HANDOFF.md",
  "docs/SYSTEM_REGISTRY.json",
  "scripts/validate_p1_2_request_contract.mjs",
  "scripts/validate_p1_3_lock_graph.mjs",
];
const archives = [graphDoc, ownerDoc].map(name => `docs/${name}`);
const workflowRuns = [
  42095751295, 42095751104, 42095751215, 42095751085,
  42095751238, 42095751217, 42095751266, 42095751316,
];
const archivedVariants = variants.filter(path => path.startsWith("scripts/") ||
  path.startsWith(".github/") || path === "docs/P1_2_Command_Replay_Contract_2026-11-01.md");
const externalPaths = [
  ".github/workflows/validate-p1-2-request-contract.yml", "package-lock.json", "package.json",
  "scripts/fixtures/p1_2_request_contract_matrix.json",
];

export function loadManifest() {
  return JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE8_SOURCE_2026-11-29.json", "utf8"));
}

function assertBlob(read, path, expected) {
  const bytes = read(path);
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  assert.equal(blob, expected, `Source blob mismatch for ${path}`);
  return bytes;
}

export function verifyCustody(manifest, read = readFileSync) {
  assert.deepEqual(
    [manifest.pr, manifest.originalHead, manifest.originalBase, manifest.candidateBase],
    [317, originalHead, originalBase, candidateBase],
  );
  assert.deepEqual(manifest.sourceDossier, { path: dossierPath, blob: dossierBlob });
  const dossier = assertBlob(read, dossierPath, dossierBlob).toString("utf8");
  const original = new Map([...dossier.matchAll(/^\| `([^`]+)` \| \w+ \| \d+\/\d+ \| `([a-f0-9]{40})` \|$/gm)]
    .map(match => [match[1], match[2]]));
  const rows = new Map(manifest.contributions.map(row => [row.path, row]));
  assert.equal(original.size, 138);
  assert.equal(manifest.contributions.length, 138, "Expected all 138 contributions");
  assert.deepEqual([...rows.keys()].sort(), [...original.keys()].sort(), "Missing, duplicate or unexpected contribution path");

  // Independently pin the classifications from the starting candidate Git tree.
  const baseline = manifest.contributions.map(row => [row.path, row.startingCandidateBlob]);
  assert.equal(createHash("sha256").update(JSON.stringify(baseline)).digest("hex"),
    "a5d6fc195dabb7334d3b2877548604328517477b278e7dda9a248e688e0e853f", "Starting candidate blob inventory changed");

  const counts = { exact: 0, restored: 0, "existing-archive": 0, variant: 0 };
  for (const [path, originalBlob] of original) {
    const row = rows.get(path);
    assert.equal(row.originalBlob, originalBlob, path);
    const expected = variants.includes(path) ? "variant" :
      archives.includes(path) ? "existing-archive" : row.startingCandidateBlob === null ? "restored" : "exact";
    assert.equal(row.disposition, expected, `Incorrect disposition for ${path}`);
    counts[expected]++;
    assert.equal(row.candidatePath, expected === "existing-archive" ? evidenceDir + path.slice(5) : path);
    if (expected === "variant") {
      assert.equal(row.historicalRef, originalHead);
      assert.match(row.startingCandidateBlob, /^[a-f0-9]{40}$/);
      assert.notEqual(row.candidateBlob, originalBlob, path);
      assert.ok(row.reconciliation?.trim(), path);
    } else {
      assert.equal(row.candidateBlob, originalBlob, path);
      assert.equal(row.startingCandidateBlob, expected === "exact" ? originalBlob : null);
    }
    if (expected === "existing-archive") assert.equal(row.archiveCheckpoint, candidateBase);
    if (archivedVariants.includes(path)) {
      assert.equal(row.originalArchive, historyDir + "pr-317-" + path.split("/").at(-1));
      assertBlob(read, row.originalArchive, originalBlob);
    }
    let successor = manifest.candidateSuccessors?.[row.candidatePath];
    let candidateBlob = row.candidateBlob;
    while (successor) {
      assertBlob(read, successor.priorCandidatePath, candidateBlob);
      candidateBlob = successor.candidateBlob;
      successor = successor.next;
    }
    assertBlob(read, row.candidatePath, candidateBlob);
  }
  assert.deepEqual(counts, { exact: 98, restored: 29, "existing-archive": 2, variant: 9 });

  const external = new Map(manifest.additionalDependencies.map(row => [row.path, row.blob]));
  assert.deepEqual(manifest.additionalDependencies.map(row => row.path), externalPaths);
  for (const [path, blob] of external) assertBlob(read, path, blob);
  const knownPaths = new Set([...rows.keys(), ...externalPaths]);
  function sourceDependencies(path) {
    if (!/\.(?:mjs|js|sql|sh|yml)$/.test(path)) return [];
    const row = rows.get(path);
    const source = read(row?.originalArchive ?? row?.candidatePath ?? path).toString("utf8");
    const refs = source.match(/(?:docs|scripts|sql|utils|components|pages|\.github\/workflows)\/[\w./-]+\.(?:mjs|js|sql|md|json|sh|yml)\b/g) ?? [];
    return [...new Set(refs.filter(ref => knownPaths.has(ref) && ref !== path))].sort();
  }
  for (const row of rows.values()) {
    assert.deepEqual(row.dependencies, sourceDependencies(row.path), `Dependencies changed for ${row.path}`);
  }
  assert.deepEqual(manifest.historicalWorkflows.map(stage => stage.historicalRun), workflowRuns);
  for (const stage of manifest.historicalWorkflows) {
    const row = rows.get(stage.workflow);
    assert.equal(stage.originalBlob, row?.originalBlob ?? external.get(stage.workflow));
    assert.equal(stage.candidateBlob, row?.candidateBlob ?? external.get(stage.workflow));
    const pending = sourceDependencies(stage.workflow);
    const seen = new Set();
    while (pending.length) {
      const path = pending.pop();
      if (seen.has(path) || path === stage.workflow) continue;
      seen.add(path);
      pending.push(...sourceDependencies(path));
    }
    assert.deepEqual(stage.dependencies, [...seen].sort(), `Incomplete workflow dependencies for ${stage.workflow}`);
  }
  for (const row of rows.values()) {
    assert.deepEqual(row.historicalRuns, manifest.historicalWorkflows.filter(stage =>
      stage.workflow === row.path || stage.dependencies.includes(row.path)).map(stage => stage.historicalRun));
  }
}

function runHistoricalStaticValidators() {
  const scratch = mkdtempSync(join(tmpdir(), "tranche8-p1-3-"));
  try {
    for (const [source, target] of [
      [historyDir + "pr-317-P1_2_Command_Replay_Contract_2026-11-01.md", "docs/P1_2_Command_Replay_Contract_2026-11-01.md"],
      [evidenceDir + graphDoc, "docs/" + graphDoc],
      [evidenceDir + ownerDoc, "docs/" + ownerDoc],
      ...["p1_2_request_contract_matrix", "p1_3_lock_order_graph"].map(name => {
        const path = `scripts/fixtures/${name}.json`;
        return [path, path];
      }),
    ]) {
      const file = join(scratch, target);
      mkdirSync(dirname(file), { recursive: true });
      copyFileSync(source, file);
    }
    for (const validator of ["validate_p1_2_request_contract.mjs", "validate_p1_3_lock_graph.mjs"]) {
      execFileSync(process.execPath, [resolve(historyDir, "pr-317-" + validator)], {
        cwd: scratch, stdio: "inherit",
      });
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  verifyCustody(loadManifest());
  runHistoricalStaticValidators();
  console.log("::notice title=Tranche eight P1.3 custody::138/138 contributions verified, including 98 exact, 29 restores, two exact alternate archives and nine variants. Eight historical workflow dependency graphs and both original static validators passed.");
}
