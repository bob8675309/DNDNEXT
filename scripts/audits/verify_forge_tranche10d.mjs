import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const manifestPath = "docs/research/I2J_FORGE_TRANCHE10D_SOURCE_2026-11-30.json";
export const source = JSON.parse(readFileSync(manifestPath, "utf8"));
export const archivePrefix = "docs/research/pr345-original/";
export const outcomeNames = [
  "LEGACY", "ATOMIC-RED", "ATOMIC-COMMIT", "SIGNED-ROLLBACK", "FORGE",
  "REPLAY", "SCOPED-READ", "DIRECT-DML", "MANAGERS", "PRESERVATION",
];

export function verifySource(manifest, heldRoot, read = readFileSync) {
  assert.deepEqual(manifest.outcomes, outcomeNames);
  assert.equal(Object.keys(manifest.stages).length, 4);
  assert.equal(Object.keys(manifest.archives).length, 3);
  assert.equal(Object.keys(manifest.held).length, 8);
  assert.equal(Object.keys(manifest.candidate).length, 4);
  const files = new Map();
  for (const [entries, root] of [
    [manifest.stages, "."], [manifest.archives, "."],
    [manifest.held, heldRoot], [manifest.candidate, "."],
  ]) {
    for (const [path, expected] of Object.entries(entries)) {
      assert.match(path, /^(?:sql|scripts|docs)\/[\w./-]+$/);
      assert.ok(!path.split("/").includes(".."), path);
      const input = read(join(root, path));
      const actual = createHash("sha1").update(`blob ${input.length}\0`).update(input).digest("hex");
      assert.equal(actual, expected, `Source drift at ${path}`);
      assert.ok(!files.has(path), `Duplicate source reference ${path}`);
      files.set(path, input);
    }
  }
  return files;
}

export function pinnedFiles(heldRoot) {
  assert.equal(execFileSync("git", ["-C", heldRoot, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    source.c34Commit, "Expected exact pinned C34 checkout");
  return verifySource(source, heldRoot);
}

export function verifyMarkers(log) {
  const observed = log.split(/\r?\n/).flatMap(line => {
    const match = /^PASS TR10D-([A-Z-]+): (.+)$/.exec(line);
    return match ? [match[1]] : [];
  });
  assert.deepEqual(observed, outcomeNames, "Expected every coordinated outcome in order, once");
  return observed;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode, path] = process.argv.slice(2);
  assert.ok(path && ["sources", "markers"].includes(mode), "Specify sources <C34 checkout> or markers <log>");
  if (mode === "sources") {
    console.log(`Verified ${pinnedFiles(path).size} Stage 4 source and evidence blobs`);
  } else {
    const outcomes = verifyMarkers(readFileSync(path, "utf8"));
    console.log(`::notice title=Tranche 10D signed outcomes::${outcomes.join(", ")} (10/10)`);
  }
}
