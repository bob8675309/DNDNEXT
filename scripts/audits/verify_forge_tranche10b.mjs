import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gitBlob } from "../integration/pr318/paired_sources.mjs";
import { loadManifest as previousManifest, verifySources as verifyPrevious } from "./verify_forge_tranche10a.mjs";

const manifestPath = "docs/research/I2J_FORGE_TRANCHE10B_SOURCE_2026-11-29.json";
export const loadCustody = () => JSON.parse(readFileSync(manifestPath, "utf8"));
const previous = previousManifest();
const start = "4f9c014f47d96b16076335a52d28741c8fb937c4";
const heldObserved = "a19ca6fae2bfd693c0b65ae7a18d2853b71cdfa2";
const retainedByRef = new Set([
 "components/MapPageClient.js", "components/town/TownCrafterInteractionPanel.js",
 "pages/town/[id].js", "scripts/release/c33_capture_sensitive_db_backup_windows.ps1",
]);
const roots = ["pages", "components", "utils", "styles", "public", "package.json", "package-lock.json"];

export function verifyCustody(m, read = readFileSync) {
 assert.deepEqual([m.originalHead, m.immediateBase, m.candidateBase, m.c34, m.c34Observed],
  [previous.originalHead, previous.immediateBase, start, previous.c34, heldObserved]);
 assert.deepEqual(m.runtimeRoots, roots);
 assert.equal(m.contributions.length, 94, "Missing original contribution");
 const inventory = new Map(m.contributions.map(row => [row.originalPath, row]));
 assert.equal(inventory.size, 94, "Duplicate original contribution");
 const counts = { "exact-existing": 0, "exact-inert-archive": 0, "immutable-reference": 0 };
 for (const prior of previous.contributions) {
  const row = inventory.get(prior.path);
  assert.equal(row?.originalBlob, prior.originalBlob, "Original blob mismatch: " + prior.path);
  const path = prior.path;
  const mode = retainedByRef.has(path) ? "immutable-reference" :
   prior.startingDisposition === "exact" ? "exact-existing" : "exact-inert-archive";
  const preserve = mode === "exact-inert-archive" ? "docs/research/pr345-original/" + path + ".txt" : path;
  assert.deepEqual(row.preservation, { mode, path: preserve, blob: row.originalBlob });
  assert.deepEqual(row.historicalReference, { commit: m.originalHead, path, blob: row.originalBlob });
  assert.equal(row.startingCandidatePath, row.startingCandidateBlob ? path : null);
  if (!["docs/ACTIVE_WORK.md", "docs/HANDOFF_LOG.md"].includes(path)) {
   assert.equal(row.startingCandidateBlob, prior.startingCandidateBlob, "Starting candidate: " + path);
  }
  assert.deepEqual(row.historicalArchives, prior.exactArchives);
  assert.equal(row.runtimeIntegrationHeld, true);
  assert.equal(row.protectedDependency, prior.protectedDependency);
  assert.ok(row.behavioralDisposition.trim() && row.historicalEvidence.trim() && row.acceptance.trim());
  if (mode !== "immutable-reference") assert.equal(gitBlob(read(preserve)), row.originalBlob, "Preserved bytes: " + preserve);
  assert.deepEqual(row.dependencies.map(dep => dep.path), prior.dependencies, "Dependency paths: " + path);
  for (const dep of row.dependencies) {
   assert.ok(dep.originalBlob || dep.heldBlob, "Broken dependency reference: " + dep.path);
   for (const blob of [dep.originalBlob, dep.heldBlob].filter(Boolean)) assert.match(blob, /^[a-f0-9]{40}$/);
  }
  if (prior.c34Blob) assert.equal(row.heldSuccessors.find(dep => dep.path === path)?.blob, prior.c34Blob);
  counts[mode]++;
 }
 assert.deepEqual(counts, { "exact-existing": 10, "exact-inert-archive": 80, "immutable-reference": 4 });
 assert.equal(new Set(m.additionalHeldSources.map(dep => dep.path)).size, 16);
}

function git(dir, ...args) {
 return execFileSync("git", ["-C", dir, ...args], { maxBuffer: 16 * 1024 * 1024 });
}

function tree(dir, ref) {
 return new Map(git(dir, "ls-tree", "-r", "-z", ref).toString().split("\0").filter(Boolean).map(line => {
  const i = line.indexOf("\t");
  return [line.slice(i + 1), line.slice(0, i).split(" ")[2]];
 }));
}

export function verifyReferences(m, originals, held, baseline) {
 for (const row of m.contributions) {
  assert.equal(originals.get(row.originalPath), row.originalBlob, row.originalPath);
  if (baseline) assert.equal(baseline.get(row.originalPath) ?? null, row.startingCandidateBlob, "Starting blob: " + row.originalPath);
  for (const dep of row.dependencies) {
   assert.equal(originals.get(dep.path) ?? null, dep.originalBlob, "Original dependency: " + dep.path);
   assert.equal(held.get(dep.path) ?? null, dep.heldBlob, "Held dependency: " + dep.path);
  }
  for (const dep of row.heldSuccessors) assert.equal(held.get(dep.path), dep.blob, "Held successor: " + dep.path);
 }
 for (const dep of [...previous.c34Sources, ...m.additionalHeldSources]) {
  assert.equal(held.get(dep.path), dep.blob, "Execution dependency: " + dep.path);
 }
}

export function verifyRuntimeIndex(index, expected, approved, read = readFileSync) {
 const entries = index.toString().split("\0");
 for (const { path, candidate, candidateSuccessor, priorCandidatePath, next } of approved) {
  assert.equal(gitBlob(read(priorCandidatePath)), candidate, "Original runtime archive differs: " + path);
  let approvedBlob = candidateSuccessor;
  for (let successor = next; successor; successor = successor.next) {
   assert.equal(gitBlob(read(successor.priorCandidatePath)), approvedBlob, "Runtime successor archive differs: " + path);
   approvedBlob = successor.candidateBlob;
  }
  const position = entries.indexOf(`100644 ${approvedBlob} 0\t${path}`);
  assert.notEqual(position, -1, "Approved runtime successor is absent from the index: " + path);
  // Recover the original protected digest using the verified historical row.
  entries[position] = `100644 ${candidate} 0\t${path}`;
 }
 assert.equal(createHash("sha256").update(entries.join("\0")).digest("hex"), expected,
  "Protected application index differs");
}

export function verifyMarkers(log) {
 assert.deepEqual([...log.matchAll(/^PASS TR10B-([A-Z-]+):/gm)].map(match => match[1]),
  ["AUTHORITY", "PROFILE-PRINT", "STORY-REPLAY", "SHEET-EDIT", "LIFECYCLE"]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 const [mode, originalDir = ".", heldDir = "."] = process.argv.slice(2);
 if (mode === "markers") {
  verifyMarkers(readFileSync(originalDir, "utf8"));
  console.log("::notice title=Tranche 10B signed outcomes::5/5 ordered signed outcomes: authority matrix, mounted Profile and real PDF, Story edit and immutable Forge replay, Sheet and narrative writes, and actor/selection/revocation.");
 } else {
  const m = loadCustody();
  verifyPrevious(previous);
  verifyCustody(m);
  const tranche6 = JSON.parse(readFileSync("docs/research/I2J_FORGE_TRANCHE6_SOURCE_2026-11-28.json", "utf8"));
  const dependencies = [...tranche6.dependencies, ...tranche6.supplementalDependencies];
  const approved = [
   "components/NpcForgeAbilityStep.js", "components/useNpcForgeController.js", "utils/characterCreation.js", "utils/characterCreationGuidance.js",
   "components/NewNpcModalV3.js", "components/NpcForgeClassChoiceContext.js", "components/NpcForgeClassGuide.js", "components/NpcForgeClassGuideModel.js",
   "components/NpcForgeTrainingStepPlayer.js", "components/NpcForgeReviewPanel.js",
  ].map(
   (path) => dependencies.find((dependency) => dependency.path === path));
  verifyRuntimeIndex(git(".", "ls-files", "--stage", "-z", "--", ...roots), m.runtimeIndexSha256, approved);
  git(".", "diff", "--exit-code", "--", ...roots);
  if (mode === "sources") {
   const baseline = originalDir === "." && heldDir === "." ? tree(".", start) : null;
   if (!baseline) {
    assert.equal(git(originalDir, "rev-parse", "HEAD").toString().trim(), m.originalHead);
    assert.equal(git(heldDir, "rev-parse", "HEAD").toString().trim(), m.c34);
    assert.equal(git(originalDir, "status", "--porcelain").toString(), "");
    assert.equal(git(heldDir, "status", "--porcelain").toString(), "");
   }
   verifyReferences(m, tree(originalDir, m.originalHead), tree(heldDir, m.c34), baseline);
  }
  console.log("::notice title=Tranche 10B source custody::94 original contributions verified, 10 exact existing, 80 inert archives, 4 immutable references. Active application index preserved.");
 }
}
