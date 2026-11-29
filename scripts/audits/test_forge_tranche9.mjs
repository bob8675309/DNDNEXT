import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadManifest, verifyCustody, verifyMarkers } from "./verify_forge_tranche9.mjs";

const manifest = loadManifest();
const changed = change => {
  const input = structuredClone(manifest);
  change(input);
  verifyCustody(input);
};
test("accepts 11 exact sources and the active dependencies", () => verifyCustody(manifest));
test("rejects missing or duplicate contributions", () => {
  assert.throws(() => changed(input => input.contributions.pop()),/Missing contribution/);
  assert.throws(() => changed(input => {input.contributions[1]=input.contributions[0];}),/duplicated/);
});
test("rejects modified original SQL, archived client and active runtime page", () => {
  const targets = ["sql/candidates/20261104_admin_character_creation_notices_v1.sql","pages/npcs.js",
    manifest.contributions.find(row => row.path === "pages/admin/activity.js").archiveOrCandidate];
  for (const target of targets) assert.throws(() => verifyCustody(manifest,
    path => path === target ? Buffer.from("modified") : readFileSync(path)),/Source drift/);
});
test("rejects incorrect source classification", () => {
  assert.throws(() => changed(input => {input.contributions[0].disposition="exact restoration";}),/Incorrect source classification/);
});
test("rejects missing original workflow or paired dependency", () => {
  assert.throws(() => changed(input => input.contributions[0].dependencies.pop()),/dependency changed/);
  assert.throws(() => changed(input => input.dependencies.pop()),/Required paired dependency missing/);
});
test("rejects a missing, out-of-order or duplicated signed outcome", () => {
  const original = manifest.historical.markers.map(id => `PASS ${id}: signed`).join("\n");
  const outcomes = ["SQL","MOUNT","STALE-ACTIVITY","STALE-NOTICE","STALE-BOTH","REVIEW","REVOKE","MISSING","ROLLBACK"];
  const paired = outcomes.map(id => `PASS PR318-PAIR-${id}: signed`).join("\n");
  verifyMarkers(original,paired);
  assert.throws(() => verifyMarkers(original.replace(/^PASS N03.*\n/m,""),paired));
  assert.throws(() => verifyMarkers(original,paired+"\nPASS PR318-PAIR-SQL: duplicate"));
  assert.throws(() => verifyMarkers(original,paired.split("\n").reverse().join("\n")));
});
