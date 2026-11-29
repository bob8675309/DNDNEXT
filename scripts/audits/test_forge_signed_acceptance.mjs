import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { verifyForgeSignedAcceptance } from "./verify_forge_signed_acceptance.mjs";

// Offline inputs from source literals and the documented receipt shape. The signed
// job exercises the same validator on the actual stdout and generated JSON.
const runner = readFileSync(new URL("../test_forge_immutable_creation_replay_local_auth.mjs", import.meta.url), "utf8");
const log = [...runner.matchAll(/^\s*console\.log\("(PASS (?:J\d+|SEEDED |LOCAL REAL )[^"\n]+)"/gm)]
  .map(match => match[1]).join("\n");
const source = { classKey: "fighter", classSource: "XPHB", level: 3, subclassName: "Champion", subclassSource: "XPHB" };
const counts = { characters: 1, sheets: 1, progression: 1, events: 1, grants: 1, instances: 1, items: 1, currency: 1 };
const checks = {
  sourceHandlerHashVerified: true, realAuthenticatedCreation: true, unchangedReplayInert: true,
  changedSourceRejectedSqlstate: "22023", invalidNewSubclassRolledBack: true, originalCreatorIdentityVerified: true,
};
const report = {
  schemaVersion: 1, suite: "forge-player-source-seeded-v1",
  fixture: "disposable-pg17-real-local-gotrue-postgrest",
  originalSubclassHandlerMd5: "273be29420a7274d997642e302604cb7",
  baseline: "existing-J00-J153-passed-in-same-process",
  cases: [
    ["champion-xphb-v2", 61021, "create_player_character_v2"],
    ["champion-xphb-v2", 61022, "create_player_character_v2"],
    ["champion-xphb-v3", 61022, "create_player_character_v3"],
  ].map(([scenarioId, seed, rpc]) => ({
    scenarioId, seed, rpc, source, expectedCounts: counts, observedCounts: counts, checks,
  })),
  limitations: [
    "reduced local source catalog and editor RLS; not full production parity",
    "no browser acceptance, live Supabase SQL or deployed creation candidate",
    "global CP/CS/G/GI/I/C lock-order and missing original triggers remain open",
  ],
};
const verify = (input = log, json = JSON.stringify(report)) => verifyForgeSignedAcceptance(input, json);
const move = (input, marker) => input.replace(marker, "") + input.match(marker)[0];
const edit = (change) => {
  const copy = structuredClone(report);
  change(copy);
  return JSON.stringify(copy);
};
test("accepts exact numbers, original control and source-defined scenarios", () => verify());
test("rejects missing numbered marker", () => {
  assert.throws(() => verify(log.replace(/^PASS J81 .*\n/m, "")), /out-of-order/);
});
test("rejects duplicate numbered marker", () => {
  assert.throws(() => verify(log.replace(/^(PASS J81 .*)$/m, "$1\n$1")), /duplicate/);
});
test("rejects reordered numbered markers", () => {
  assert.throws(() => verify(move(log, /^PASS J81 .*\n/m)), /out-of-order/);
});
test("rejects unexpected numbered marker", () => {
  assert.throws(() => verify(log + "\nPASS J169 browser outcome in signed log"), /Unexpected/);
});
test("summary ranges and STATIC outcomes cannot supply signed coverage", () => {
  assert.throws(() => verify("PASS J00-J168 summary\nPASS STATIC J00 through J168"), /Missing signed/);
  assert.throws(() => verify(log.replace(/^PASS J81 .*$/m, "PASS J81 STATIC fixture passed")), /out-of-order/);
});
test("rejects missing, duplicate, malformed and misplaced grouped marker", () => {
  const marker = /^PASS SEEDED .*\n/m;
  for (const input of [
    log.replace(marker, ""),
    log.replace(marker, "$&$&"),
    log.replace("PASS SEEDED S001-S003", "PASS SEEDED S001-S002"),
    move(log, marker),
  ]) assert.throws(() => verify(input));
});
test("rejects missing or malformed structured receipt", () => {
  for (const json of ["", "{", "null", "[]"]) assert.throws(() => verify(log, json), /receipt/);
});
test("rejects missing, duplicate, reordered and unexpected scenario identities", () => {
  for (const change of [
    (r) => r.cases.pop(), (r) => { r.cases[1] = r.cases[0]; },
    (r) => r.cases.reverse(), (r) => { r.cases[2].scenarioId = "unknown"; },
  ]) assert.throws(() => verify(log, edit(change)), /Seeded/);
});
test("rejects incorrect receipt outcomes, source facts and counts", () => {
  for (const change of [
    (r) => { r.cases[0].checks.invalidNewSubclassRolledBack = false; },
    (r) => { r.cases[2].source.subclassSource = "PHB"; },
    (r) => { r.cases[1].observedCounts.spells = 7; },
  ]) assert.throws(() => verify(log, edit(change)), /identity or outcome/);
});
test("rejects missing or conflated RED and rollback evidence", () => {
  assert.throws(() => verify(log.replace(/^PASS J79B .*\n/m, "")), /out-of-order/);
  assert.throws(() => verify(log.replace(/^(PASS J157) .*$/m, "$1 reached deferred handler")), /evidence for J157/);
  assert.throws(() => verify(log.replace(/^(PASS J166) .*$/m, "$1 child denied")), /evidence for J166/);
});
