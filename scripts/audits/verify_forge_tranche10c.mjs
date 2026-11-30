import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gitBlob } from "../integration/pr318/paired_sources.mjs";
import { loadCustody, verifyCustody } from "./verify_forge_tranche10b.mjs";

const manifestPath = "docs/research/I2J_FORGE_TRANCHE10C_SOURCE_2026-11-29.json";
const ordered = ["GLOBAL", "INVENTORY", "PRINT", "MERCHANT", "LIFECYCLE"];
export const loadSource = () => JSON.parse(readFileSync(manifestPath, "utf8"));
export function verifySource(m, heldRoot, read = readFileSync) {
 assert.deepEqual([m.base, m.originalHead, m.held, m.observedHeld], [
  "f2aa87d536bef7e7e57378093f56c5ed47118642", "4f5f8ff7587aff1a68f21581ad68a4752789f54a",
  "ce2e0cee3b33fa2c665db96b24189debe0d1947b", "49ff5108c8a81030614e9c8db3005d900b1251b1",
 ]);
 assert.equal(m.custody10b.path, "docs/research/I2J_FORGE_TRANCHE10B_SOURCE_2026-11-29.json");
 assert.equal(m.custody10b.blob, "87981d4f23aece0a5e790c4d8ad1066739e1ac77");
 assert.equal(gitBlob(read(m.custody10b.path)), m.custody10b.blob, "Inherited #345 manifest drift");
 const prior = loadCustody();
 verifyCustody(prior);
 assert.deepEqual(m.original.map(row => row.path), [
  "components/GlobalNpcProfileOverlay.js", "components/NpcPanel.js", "components/CreatorBackstoryPanel.js",
  "pages/inventory.js", "pages/_app.js", "utils/npcProfileOverlay.js", "styles/npc-profile-centered.css",
  "utils/officialCharacterSheetPdf.js", "docs/C3_3_NPC_READER_COMPATIBILITY_MATRIX_2026-11-07.md",
 ]);
 for (const row of m.original) {
  const archived = prior.contributions.find(source => source.originalPath === row.path);
  assert.equal(row.archive, archived.preservation.path);
  assert.equal(row.blob, archived.originalBlob);
  assert.equal(gitBlob(read(row.archive)), row.blob, "Original archive drift: " + row.path);
  assert.ok(row.scope.trim());
 }
 assert.equal(m.dependencies.length, 22, "Held dependency inventory incomplete");
 assert.equal(new Set(m.dependencies.map(dep => dep.path)).size, 22, "Held dependency duplicate");
 const pinDigest = "f6caf747e4241c70ab3bd61d92592756cc543f6c";
 assert.equal(gitBlob(Buffer.from(JSON.stringify(m.dependencies.map(({path, blob}) => [path, blob])))), pinDigest, "Held dependency pin drift");
 if (heldRoot) for (const dep of m.dependencies) {
  assert.equal(gitBlob(read(join(heldRoot, dep.path))), dep.blob, "Held dependency bytes: " + dep.path);
 }
 assert.deepEqual(m.historical, {
  p4a: "44796089920/job/136495875700", g2: "44850129939/job/136679255806",
  inventoryP10: "44971006230/job/137050546958", inventoryP1: "44928308535/job/136919170836",
  originalInventory: "42447779245",
 });
}
export function verifyMarkers(log) {
 assert.deepEqual([...log.matchAll(/^PASS TR10C-([A-Z-]+):/gm)].map(m => m[1]), ordered);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 const [mode, arg] = process.argv.slice(2);
 if (mode === "markers") {
  verifyMarkers(readFileSync(arg, "utf8"));
  console.log("::notice title=Tranche 10C signed outcomes::5/5 ordered signed browser outcomes: original global overlay, actual inventory entry, fresh print with revoked and demoted actors, merchant Profile-Shop-Profile, and actor/selection/navigation lifecycle.");
 } else {
  const m = loadSource();
  verifySource(m, mode === "held" ? arg : undefined);
  if (mode === "held") assert.equal(execFileSync("git", ["-C", arg, "rev-parse", "HEAD"], {encoding:"utf8"}).trim(), m.held);
  console.log("::notice title=Tranche 10C source custody::9 exact original references and 22 pinned C34 sources; the 94-row #345 custody manifest and archives remain intact.");
 }
}
