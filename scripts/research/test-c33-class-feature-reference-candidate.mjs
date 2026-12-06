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


// The complete mechanical feature-reference projection (not full catalogue data)
// was compared from both immutable upstream blobs listed above.
const fullFighterProjection = () => ({
  "name": "Fighter",
  "source": "XPHB",
  "edition": "one",
  "hd": {
    "number": 1,
    "faces": 10
  },
  "proficiency": [
    "str",
    "con"
  ],
  "classFeatures": [
    "Fighting Style|Fighter|XPHB|1",
    "Second Wind|Fighter|XPHB|1",
    "Weapon Mastery|Fighter|XPHB|1",
    "Action Surge|Fighter|XPHB|2",
    "Tactical Mind|Fighter|XPHB|2",
    {
      "classFeature": "Fighter Subclass|Fighter|XPHB|3",
      "gainSubclassFeature": true
    },
    "Ability Score Improvement|Fighter|XPHB|4",
    "Extra Attack|Fighter|XPHB|5",
    "Tactical Shift|Fighter|XPHB|5",
    "Ability Score Improvement|Fighter|XPHB|6",
    {
      "classFeature": "Subclass Feature|Fighter|XPHB|7",
      "gainSubclassFeature": true
    },
    "Ability Score Improvement|Fighter|XPHB|8",
    "Indomitable|Fighter|XPHB|9",
    "Tactical Master|Fighter|XPHB|9",
    {
      "classFeature": "Subclass Feature|Fighter|XPHB|10",
      "gainSubclassFeature": true
    },
    "Two Extra Attacks|Fighter|XPHB|11",
    "Ability Score Improvement|Fighter|XPHB|12",
    "Indomitable|Fighter|XPHB|13",
    "Studied Attacks|Fighter|XPHB|13",
    "Ability Score Improvement|Fighter|XPHB|14",
    {
      "classFeature": "Subclass Feature|Fighter|XPHB|15",
      "gainSubclassFeature": true
    },
    "Ability Score Improvement|Fighter|XPHB|16",
    "Action Surge|Fighter|XPHB|17",
    "Indomitable|Fighter|XPHB|17",
    {
      "classFeature": "Subclass Feature|Fighter|XPHB|18",
      "gainSubclassFeature": true
    },
    "Epic Boon|Fighter|XPHB|19",
    "Three Extra Attacks|Fighter|XPHB|20"
  ]
});
const wrappedLevels = [3, 7, 10, 15, 18];
const expectedCounts = [3, 2, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1];

test("original normalizer drops all five wrapped Fighter subclass references across levels 1–20", () => {
  const original = normalizeClassProgression(fullFighterProjection(), filename);
  const groups = original.class_features_by_level;
  assert.equal(Object.values(groups).flat().length, 22);
  assert.deepEqual(Array.from({length:20}, (_, i) => i + 1).filter(level => !Object.hasOwn(groups, String(level))), wrappedLevels);
});

test("research candidate preserves all 27 Fighter references across 20 levels, in source order", () => {
  const raw = fullFighterProjection();
  const before = structuredClone(raw);
  const result = normalizeWrappedClassFeatureReferences(raw, filename);
  const groups = result.class_features_by_level;
  assert.deepEqual(raw, before);
  assert.deepEqual(Array.from({length:20}, (_, i) => groups[String(i + 1)]?.length ?? 0), expectedCounts);
  const ordered = Array.from({length:20}, (_, i) => groups[String(i + 1)]).flat();
  assert.deepEqual(ordered.map(feature => typeof feature === "string" ? feature : feature.classFeature),
    before.classFeatures.map(feature => typeof feature === "string" ? feature : feature.classFeature));
  for (const level of wrappedLevels) {
    const [feature] = groups[String(level)];
    assert.equal(feature.level, level);
    assert.equal(feature.gainSubclassFeature, true);
    assert.equal(feature.name, level === 3 ? "Fighter Subclass" : "Subclass Feature");
  }
  assert.equal(result.class_key, "fighter");
  assert.equal(result.source, "XPHB");
  assert.equal(result.hit_die, 10);
  // A source-reference projection is not an import or reviewed-row receipt.
  assert.equal(Object.hasOwn(result, "raw_payload"), false);
});

test("later historical review source retains its six direct authority dependencies and public source pins", async () => {
  const { readFileSync } = await import("node:fs");
  const sources = [
    ["sql/20260808_15_level_up_review_fail_closed_choice_deltas.sql", "aa71d3dc8cad6e679bdd95b32f857207621597cb"],
    ["sql/20260710_02_character_progression_foundation.sql", "b1b9781e06e9210a30c520b7f531bce7cbdbd82a"],
    ["sql/20260710_07_transactional_level_up_completion.sql", "4a39927c667fab9a2dd87ef1785aadb785e47d38"],
    ["sql/20260711_01_canonical_spell_class_and_character_option_catalogs.sql", "43e6261e4dd906d713e4a53150b37e0a5d1e6abc"],
    ["sql/20260808_19_source_aware_level_up_spell_access.sql", "ba4443302d37bb99532695e438bd1c0d0f1e4e5c"],
    ["sql/20260808_27_earned_subclass_choice_progression.sql", "291a72ea85a70854f1623b8a05d09b042bf63022"],
  ];
  const texts = sources.map(([path, sha]) => {
    assert.equal(execFileSync("git", ["hash-object", path], {encoding:"utf8"}).trim(), sha, path);
    return readFileSync(path, "utf8");
  });
  const review = texts[0].split("as $function$")[1].split("$function$;")[0];
  const refs = [...new Set([...review.matchAll(/(?:public|private)\.[a-z_0-9]+(?=\s*\()/gi)].map(m => m[0]))]
    .filter(name => !["public.character_level_up_sessions", "public.character_level_events"].includes(name)).sort();
  assert.deepEqual(refs, [
    "private.can_manage_character_progression_v1",
    "private.highest_spell_level_from_slots_v1",
    "private.level_has_feature_v1",
    "private.level_up_persistent_choice_gaps_v1",
    "private.unsupported_level_choice_features_v1",
    "public.is_preferred_class_version_v1",
  ]);
  assert.match(texts[3], /create or replace view public\.class_catalog_preferred/i);
  assert.match(texts[3], /public\.character_source_priority_v1\(c\.source\)/i);
  assert.match(texts[5], /create or replace function private\.level_up_persistent_choice_gaps_base_v1\(/i);
  // Deliberately source-only: no SQL composition, installation, or claim of
  // parity for the unresolved recovered choice-gap wrapper.
});
