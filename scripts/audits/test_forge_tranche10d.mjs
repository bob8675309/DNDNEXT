import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { outcomeNames, source, verifyMarkers, verifySource } from "./verify_forge_tranche10d.mjs";

const goodLog = outcomeNames.map(name => `PASS TR10D-${name}: verified`).join("\n");

test("accepts exactly the complete ordered signed results", () => {
  assert.deepEqual(verifyMarkers(goodLog), outcomeNames);
});

test("rejects missing, duplicate and out-of-order results", () => {
  const records = goodLog.split("\n");
  for (const log of [
    records.slice(1),
    [records[0], ...records],
    [records[1], records[0], ...records.slice(2)],
  ]) assert.throws(() => verifyMarkers(log.join("\n")), /ordered|in order/);
});

test("rejects altered bytes before using any later input", () => {
  assert.throws(() => verifySource(source, ".", path => {
    const original = readFileSync(path);
    return Buffer.concat([original, Buffer.from("\n")]);
  }), /Source drift at .*npc_player_safe_profile/);
});

test("rejects an incomplete four-stage manifest", () => {
  const incomplete = structuredClone(source);
  delete incomplete.stages[Object.keys(incomplete.stages)[3]];
  assert.throws(() => verifySource(incomplete, ".", () => assert.fail("Source read with incomplete manifest")));
});
