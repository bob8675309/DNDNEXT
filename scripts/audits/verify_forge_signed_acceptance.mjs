import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import {
  compileScenario, compileSuite, loadManifest, ORIGINAL_SUBCLASS_HANDLER_MD5,
} from "../agents/forge_seeded_scenarios.mjs";

const grouped = "PASS SEEDED S001-S003 signed-in XPHB Fighter/Champion v2/v3 creation, distinct-seed identity, identical replay, changed-intent rejection and source handler rollback; sanitized JSON report saved. Full production permissions and browser UNVERIFIED.";
const numbered = Array.from({ length: 169 }, (_, n) => `J${String(n).padStart(2, "0")}`);
const witnesses = new Map([
  ["J00", /EXPECTED UNSAFE original v3: same nonce \+ changed valid magic modifies existing spell rows/],
  ["J05", /failed original creation atomically rolls back request reservation/],
  ["J79", /23514 at deferred materialization COMMIT.*rolled back/],
  ["J79B", /23514 at deferred COMMIT.*all writes rolled back/],
  ["J156", /rejects malformed startingMagicSelections in original deferred handler, no .*nonce leak/],
  ["J157", /rejected by ORIGINAL EARLIER class-list guard, BEFORE deferred starting-spell handler; atomic .*rollback/],
  ["J159", /3 legal cantrips \+ 6 book spells \+ 4 prepared.*changed prepared selection nonce rejected 22023/],
  ["J160", /3 \(not 4\) prepared spells rejected by ORIGINAL deferred handler;.*rolled back/],
  ["J163", /invalid activeWhen .*denied by ORIGINAL deferred nested handler; complete .*rollback/],
  ["J166", /omitted legacy classFeatureChoices child was denied by ORIGINAL nested completed-child handler, atomic full rollback/],
]);

function verifyMarkers(log) {
  const expected = [...numbered];
  // The existing supplemental v3 rollback control is outside the 169 numeric cases.
  expected.splice(expected.indexOf("J80"), 0, "J79B");
  expected.splice(expected.indexOf("J154"), 0, "seeded");
  let next = 0;
  for (const line of log.split(/\r?\n/)) {
    if (/^PASS SEEDED\b/.test(line)) {
      assert.ok(line === grouped && expected[next] === "seeded", "Missing, duplicated or misplaced grouped seeded outcome");
      next++;
      continue;
    }
    const marker = /^PASS (J\d+\S*)(?:\s+|$)(.*)$/.exec(line);
    if (!marker) continue;
    const [, id, message] = marker;
    if (/^J\d+-J\d+:?$/.test(id) || /^STATIC\b/i.test(message)) continue;
    assert.ok(id === expected[next] && message.trim(), `Unexpected, duplicate or out-of-order outcome at ${expected[next] ?? "end of suite"}`);
    const witness = witnesses.get(id);
    if (witness) assert.ok(witness.test(message), `Missing original signed evidence for ${id}`);
    next++;
  }
  assert.equal(next, expected.length, `Missing signed outcome beginning at ${expected[next] ?? "end of suite"}`);
}

function requireEqual(value, expected, label) {
  // Never print receipt contents in failure diagnostics.
  assert.ok(isDeepStrictEqual(value, expected), label);
}

function verifySeeded(report) {
  assert.ok(report && typeof report === "object" && !Array.isArray(report), "Seeded receipt must be an object");
  const { cases, limitations, ...metadata } = report;
  const manifest = loadManifest();
  const compiled = compileSuite(manifest);
  requireEqual(metadata, {
    schemaVersion: compiled.schemaVersion,
    suite: compiled.suite,
    fixture: "disposable-pg17-real-local-gotrue-postgrest",
    originalSubclassHandlerMd5: ORIGINAL_SUBCLASS_HANDLER_MD5,
    baseline: "existing-J00-J153-passed-in-same-process",
  }, "Seeded receipt identity or metadata mismatch");
  requireEqual(limitations, [
    "reduced local source catalog and editor RLS; not full production parity",
    "no browser acceptance, live Supabase SQL or deployed creation candidate",
    "global CP/CS/G/GI/I/C lock-order and missing original triggers remain open",
  ], "Seeded receipt limitations mismatch");
  // S001 and S002 share the v2 scenario ID and differ by the source-defined offset.
  const plans = [compiled.cases[0], compileScenario(manifest.scenarios[0], 1), compiled.cases[1]];
  assert.ok(Array.isArray(cases) && cases.length === plans.length, "Seeded receipt must contain three scenario outcomes");
  plans.forEach((plan, index) => {
    requireEqual(cases[index], {
      scenarioId: plan.scenarioId,
      seed: plan.seed,
      rpc: plan.rpc,
      source: plan.source,
      expectedCounts: plan.expectedCounts,
      observedCounts: plan.expectedCounts,
      checks: {
        sourceHandlerHashVerified: true,
        realAuthenticatedCreation: true,
        unchangedReplayInert: true,
        changedSourceRejectedSqlstate: plan.negative.changedIntentSqlstate,
        invalidNewSubclassRolledBack: true,
        originalCreatorIdentityVerified: true,
      },
    }, `Seeded identity or outcome mismatch for S00${index + 1}`);
  });
}

export function verifyForgeSignedAcceptance(log, receiptJson) {
  verifyMarkers(log);
  let report;
  try {
    report = JSON.parse(receiptJson);
  } catch {
    throw new Error("Missing or malformed seeded JSON receipt");
  }
  verifySeeded(report);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [logPath, receiptPath] = process.argv.slice(2);
  assert.equal(process.argv.length, 4, "Expected signed log and sanitized seeded receipt paths");
  verifyForgeSignedAcceptance(readFileSync(logPath, "utf8"), readFileSync(receiptPath, "utf8"));
  console.log("::notice title=Strict signed Forge acceptance::169/169 ordered unique J00–J168, original J79B rollback, one grouped S001–S003 marker and 3/3 structured outcomes. Distinct J156 deferred, J157 earlier class-list and J166 nested child rollback evidence verified.");
}
