import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { normalizeClassProgression } from "../lib/5etoolsSpellMetadata.mjs";
import { normalizeWrappedClassFeatureReferences } from "./c33-class-feature-reference-candidate.mjs";

// Bounded projection of the identical XPHB Fighter level 1–3 entries in:
// 5etools-mirror-3/5etools-src v2.10.1 (ac1c045bb5bf3eb7cf1cfb85fcbee71b5d455fc4),
// data/class/class-fighter.json blob 9ae216570467c382f5b9c785b3a0fb16137b1fda;
// v2.23.0 (b68167fa6d9df05ca2c5bbc6e7b523e662cab1f7), blob adc38fcf2bdd4db9045c1e6fb849fca392591f68.
// This projection is not a full import batch, historic database row or readiness receipt.
const fixture = () => ({
  name: "Fighter", source: "XPHB", edition: "one", hd: { number: 1, faces: 10 },
  proficiency: ["str", "con"],
  classFeatures: [
    "Fighting Style|Fighter|XPHB|1", "Second Wind|Fighter|XPHB|1", "Weapon Mastery|Fighter|XPHB|1",
    "Action Surge|Fighter|XPHB|2", "Tactical Mind|Fighter|XPHB|2",
    { classFeature: "Fighter Subclass|Fighter|XPHB|3", gainSubclassFeature: true },
  ],
});
const filename = "class-fighter.json";

test("the original normalizer remains pinned and omits the wrapped level-three reference", () => {
  const file = fileURLToPath(new URL("../lib/5etoolsSpellMetadata.mjs", import.meta.url));
  assert.equal(execFileSync("git", ["hash-object", file], { encoding: "utf8" }).trim(), "ef06e891d02bc1e9c4c1d53d19d7b5feb22708da");
  const original = normalizeClassProgression(fixture(), filename);
  assert.equal(original.class_key, "fighter");
  assert.equal(original.source, "XPHB");
  assert.equal(original.hit_die, 10);
  assert.equal(original.class_features_by_level["1"].length, 3);
  assert.equal(original.class_features_by_level["2"].length, 2);
  assert.equal(original.class_features_by_level["3"], undefined);
});

test("research candidate retains subclass reference and leaves all other normalized fields unchanged", () => {
  const raw = fixture();
  const before = structuredClone(raw);
  const original = normalizeClassProgression(raw, filename);
  const corrected = normalizeWrappedClassFeatureReferences(raw, filename);
  assert.deepEqual(raw, before);
  assert.deepEqual(corrected, {
    ...original, class_features_by_level: {
      ...original.class_features_by_level,
      "3": [{ ...before.classFeatures[5], name: "Fighter Subclass", level: 3 }],
    },
  });
  assert.deepEqual(normalizeWrappedClassFeatureReferences({ ...raw, classFeatures: raw.classFeatures.slice(0, 5) }, filename), original);
  assert.equal(Object.hasOwn(corrected, "raw_payload"), false);
});

for (const [label, patch] of [
  ["wrong class", { classFeature: "Fighter Subclass|Wizard|XPHB|3" }],
  ["wrong source", { classFeature: "Fighter Subclass|Fighter|PHB|3" }],
  ["missing level", { classFeature: "Fighter Subclass|Fighter|XPHB" }],
  ["out-of-range level", { classFeature: "Fighter Subclass|Fighter|XPHB|21" }],
  ["unsupported extra segment", { classFeature: "Fighter Subclass|Fighter|XPHB|3|PHB" }],
  ["non-string reference", { classFeature: null }],
  ["conflicting level", { level: 7 }],
  ["conflicting classLevel", { classLevel: 7 }],
  ["conflicting name", { name: "Other Feature" }],
]) {
  test(`candidate rejects ${label}`, () => {
    const raw = fixture();
    Object.assign(raw.classFeatures[5], patch);
    assert.throws(() => normalizeWrappedClassFeatureReferences(raw, filename));
  });
}
