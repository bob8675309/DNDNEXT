import assert from "node:assert/strict";
import test from "node:test";
import { buildCharacterSheetFromDraft, clampCharacterLevel, proficiencyBonusForLevel } from "../utils/characterCreation.js";
import { buildClassFeatureChoiceGroups } from "../utils/classFeatureChoices.js";
import { normalizeSourceChoiceState, serializeSourceChoiceState, sourceChoiceStateComplete } from "../components/NpcForgeSourceChoiceContext.js";
import { eligibleRows } from "../utils/classFeatureChoiceParsing.js";
import { buildAdvancementSourceChoiceGroups } from "../utils/playerForgeAdvancement.js";
import { resolveSubclassCatalog, guideSubclassFeatures } from "../utils/classes/subclassCompatibility.js";
import {
  eligibleSubclassOptions, selectedSubclassOption, classStepChoiceStateComplete, classChoiceSelectionSummary,
  forgeProficientSkillKeys, normalizedClassFeatureChoiceState, projectClassFeatureChoices, serializeClassChoiceState, trainingClassChoiceStateComplete,
} from "../components/NpcForgeClassChoiceContext.js";

const fighter = { id: "rowan-fighter", class_key: "fighter", class_name: "Fighter", source: "XPHB" };
const feature = (name, level, extra = {}) => ({
  id: name + level, name, level, source: "XPHB", class_source: "XPHB", class_name: "Fighter", feature_type: "class", ...extra,
});
const champion = (name, level) => feature(name, level, {
  feature_type: "subclass", subclass_name: "Champion", subclass_short_name: "Champion", description: "Fixture rules.",
});

test("Rowan's Fighter uses the five proficiency bands and correct hit dice and HP at levels 1–20", () => {
  const expected = [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6];
  for (const [index, bonus] of expected.entries()) {
    const level = index + 1;
    const sheet = buildCharacterSheetFromDraft({
      name: "Rowan Flint", classKey: "fighter", level, baseAbilities: { con: 14 }, backgroundBoosts: {},
    });
    assert.equal(proficiencyBonusForLevel(level), bonus);
    assert.equal(sheet.proficiencyBonus, bonus);
    assert.equal(sheet.hitDice, level + "d10");
    assert.equal(sheet.maxHp, 12 + index * 8);
    assert.equal(sheet.hp, sheet.maxHp);
  }
  const frail = buildCharacterSheetFromDraft({ name: "Mira Lantern", classKey: "wizard", level: 20,
    baseAbilities: { con: 1 }, backgroundBoosts: {} });
  assert.equal(frail.hitDice, "20d6");
  assert.equal(frail.maxHp, 20);
});

test("Catalog feature selection follows acquisition level, subclass and class source", () => {
  const rows = [
    feature("Second Wind", 1), feature("Action Surge", 2), champion("Improved Critical", 3),
    feature("Extra Attack", 5), champion("Heroic Warrior", 10), feature("Four Attacks", 20),
    feature("Historical feature", 1, { class_source: "PHB" }),
    champion("Other path", 3),
  ];
  rows.at(-1).subclass_name = rows.at(-1).subclass_short_name = "Battle Master";
  const options = resolveSubclassCatalog(rows, "XPHB");
  const chosen = options.find(({ name }) => name === "Champion");
  assert.equal(chosen.firstLevel, 3);
  assert.deepEqual(guideSubclassFeatures(chosen).map(({ level }) => level), [3, 10]);
  for (const [level, names] of [
    [1, ["Second Wind"]], [2, ["Second Wind", "Action Surge"]],
    [3, ["Second Wind", "Action Surge", "Improved Critical"]],
    [5, ["Second Wind", "Action Surge", "Improved Critical", "Extra Attack"]],
    [10, ["Second Wind", "Action Surge", "Improved Critical", "Extra Attack", "Heroic Warrior"]],
    [20, ["Second Wind", "Action Surge", "Improved Critical", "Extra Attack", "Heroic Warrior", "Four Attacks"]],
  ]) {
    const state = { options, level, catalogReady: true, featureCatalogReady: true };
    assert.equal(eligibleSubclassOptions(state).length, level >= 3 ? 2 : 0);
    assert.equal(classStepChoiceStateComplete(state), level < 3);
    assert.equal(classStepChoiceStateComplete({ ...state, selectedKey: chosen.key }), true);
    assert.deepEqual(eligibleRows(rows, fighter, level >= 3 ? chosen : null, level).map(({ name }) => name), names);
  }
  assert.deepEqual(eligibleRows(rows, fighter, null, 20).map(({ name }) => name),
    ["Second Wind", "Action Surge", "Extra Attack", "Four Attacks"]);
});

test("Fighter feat slots follow the source rows and keep Epic Boons out of ordinary ASI slots", () => {
  const asi = [4, 6, 8, 12, 14, 16].map((level) => feature("Ability Score Improvement", level));
  const rows = [...asi, feature("Epic Boon", 19), feature("Ability Score Improvement", 5, { class_source: "PHB" })];
  const options = [
    { id: "asi", name: "Ability Score Improvement", option_type: "feat", category: "G" },
    { id: "general", name: "Actor", option_type: "feat", category: "G" },
    { id: "origin", name: "Lucky", option_type: "feat", category: "O" },
    { id: "boon", name: "Boon of Speed", option_type: "boon", category: "EB" },
  ];
  for (const level of [1, 3, 4, 5, 6, 8, 12, 14, 16, 18, 19, 20]) {
    const groups = buildAdvancementSourceChoiceGroups({ selectedClass: fighter, classFeatureRows: rows, featOptions: options, level });
    assert.deepEqual(groups.map((group) => group.level), [4, 6, 8, 12, 14, 16, 19].filter((slot) => slot <= level));
    for (const group of groups) {
      assert.deepEqual(group.fields[0].options.map(({ key }) => key).sort(),
        group.level === 19 ? ["asi", "boon", "general"] : ["asi", "general"]);
    }
  }
});

test("Class choice normalization retains eligible prior choices and removes options from an unavailable group", () => {
  const retained = { id: "style", label: "Fighting Style", level: 1, count: 1, kind: "fighting-style", options: [
    { key: "defense", name: "Defense", source: "XPHB" },
  ] };
  const future = { id: "later", label: "Later", level: 10, count: 1, options: [{ key: "later-option", name: "Later feature" }] };
  const saved = { style: ["removed", "defense"], later: ["later-option"] };
  const featureSelections = normalizedClassFeatureChoiceState([retained], saved);
  assert.deepEqual(featureSelections, { style: ["defense"] });
  const state = { featureGroups: [retained, future], featureSelections };
  assert.deepEqual(classChoiceSelectionSummary(state).map(({ name }) => name), ["Defense"]);
  assert.deepEqual(serializeClassChoiceState(state).style.selections.map(({ name }) => name), ["Defense"]);
  assert.deepEqual(serializeClassChoiceState(state).later.selections, []);
});


test("Starting-level normalization preserves rounding, bounds and sheet metadata", () => {
  for (const [entered, level] of [
    ["4.49", 4], ["4.5", 5], [2.5, 3], ["", 1], [null, 1], [undefined, 1],
    [NaN, 1], [Infinity, 1], [-Infinity, 1], ["Infinity", 1], ["invalid", 1],
    [-7, 1], [0, 1], [21, 20], ["25", 20], [1, 1], ["9", 9], [20, 20],
  ]) {
    assert.equal(clampCharacterLevel(entered), level, String(entered));
    const sheet = buildCharacterSheetFromDraft({
      name: "Rowan Flint", classKey: "fighter", level: entered, baseAbilities: { con: 14 },
    });
    assert.equal(sheet.level, level);
    assert.equal(sheet.meta.level, level);
    assert.equal(sheet.proficiencyBonus, 2 + Math.floor((level - 1) / 4));
    assert.equal(sheet.hitDice, level + "d10");
    assert.equal(sheet.maxHp, 12 + (level - 1) * 8);
  }
});

test("A retained subclass cannot satisfy selection or enter the sheet below its source entry level", () => {
  const early = { key: "early|XPHB", name: "Early Path", source: "XPHB", firstLevel: 3 };
  const late = { key: "late|XPHB", name: "Late Path", source: "XPHB", firstLevel: 5 };
  const state = { options: [early, late], selectedKey: late.key, level: 4, catalogReady: true, featureCatalogReady: true };
  assert.equal(selectedSubclassOption(state), null);
  assert.equal(classStepChoiceStateComplete(state), false);
  assert.equal(selectedSubclassOption({ ...state, level: 5 }), late);
});

test("Choice projection leaves level-gated and prerequisite-gated options out of the sheet", () => {
  const groups = [
    { id: "invocations", level: 2, label: "Invocations", count: 3, required: true, options: [
      { key: "blade", name: "Pact of the Blade" },
      { key: "smite", name: "Eldritch Smite", minLevel: 5, requires: "Pact of the Blade" },
      { key: "lessons", name: "Lessons of the First Ones" },
    ] },
    { id: "lesson", level: 2, label: "Lesson", count: 1, required: true,
      activeWhen: { optionNames: ["Lessons of the First Ones"] }, options: [{ key: "lucky", name: "Lucky" }] },
  ];
  const draft = { level: 5, featureCatalogReady: true,
    featureSelections: { invocations: ["blade", "smite", "lessons"], lesson: ["lucky"] } };
  const atFive = projectClassFeatureChoices(draft, groups);
  assert.deepEqual(classChoiceSelectionSummary(atFive).map(({ key }) => key), ["blade", "smite", "lessons", "lucky"]);
  const atFour = projectClassFeatureChoices({ ...atFive, level: 4 }, groups);
  assert.deepEqual(serializeClassChoiceState(atFour).invocations.selections.map(({ key }) => key), ["blade", "lessons"]);
  assert.equal(trainingClassChoiceStateComplete(atFour), false);
  const changedParent = projectClassFeatureChoices({ ...atFive,
    retainedFeatureSelections: { invocations: ["smite"], lesson: ["lucky"] } }, groups);
  assert.deepEqual(classChoiceSelectionSummary(changedParent), []);
  assert.equal(Object.hasOwn(serializeClassChoiceState(changedParent), "lesson"), false);
  assert.deepEqual(changedParent.retainedFeatureSelections.lesson, ["lucky"]);
});

test("Rogue Expertise contracts to the first two picks and restores all four when earned again", () => {
  const selectedClass = { id: "rowan-rogue", class_key: "rogue", class_name: "Rogue", source: "XPHB" };
  const catalogRows = ["Arcana", "History", "Investigation", "Stealth"].map((name) =>
    ({ option_type: "skill", name, source: "XPHB" }));
  const forLevel = (level) => buildClassFeatureChoiceGroups({ selectedClass, catalogRows, level });
  const [expertise] = forLevel(6);
  assert.equal(expertise.count, 4);
  const keys = expertise.options.map(({ key }) => key);
  const atSix = projectClassFeatureChoices({ level: 6, featureCatalogReady: true, featureSelections: { [expertise.id]: keys } }, forLevel(6));
  const atFive = projectClassFeatureChoices({ ...atSix, level: 5 }, forLevel(5));
  assert.deepEqual(classChoiceSelectionSummary(atFive).map(({ key }) => key), keys.slice(0, 2));
  assert.equal(trainingClassChoiceStateComplete(atFive), true);
  const raised = projectClassFeatureChoices({ ...atFive, level: 6 }, forLevel(6));
  assert.deepEqual(serializeClassChoiceState(raised)[expertise.id].selections.map(({ key }) => key), keys);
  const newlyEarned = projectClassFeatureChoices({ ...atFive, level: 6,
    retainedFeatureSelections: atFive.featureSelections }, forLevel(6));
  assert.equal(trainingClassChoiceStateComplete(newlyEarned), false);
});

test("An ASI slot stays dormant below its earned level and reactivates only for its owning class row", () => {
  const classFeatureRows = [feature("Ability Score Improvement", 4)];
  const featOptions = [{ id: "actor", name: "Actor", option_type: "feat", category: "G" }];
  const register = (state, level, selectedClass = fighter) => normalizeSourceChoiceState(
    buildAdvancementSourceChoiceGroups({ selectedClass, classFeatureRows, featOptions, level }), true, state, "advancement");
  const high = register(undefined, 4);
  const [slot] = high.groups;
  assert.equal(sourceChoiceStateComplete(high, { placement: "training" }), false);
  const filled = register({ ...high, selections: { [slot.id]: { feat: ["actor"] } } }, 4);
  assert.equal(sourceChoiceStateComplete(filled, { placement: "training" }), true);
  const low = register(filled, 3);
  assert.deepEqual(low.selections[slot.id].feat, ["actor"]);
  assert.deepEqual(serializeSourceChoiceState(low), {});
  const other = register(low, 4, { ...fighter, id: "other-fighter-source-row" });
  assert.equal(sourceChoiceStateComplete(other, { placement: "training" }), false);
  assert.deepEqual(serializeSourceChoiceState(register(low, 4)), serializeSourceChoiceState(filled));
});

test("Expertise stays saved but only qualifies while an independent proficiency source remains", () => {
  const group = { id: "rogue-expertise", label: "Expertise", kind: "expertise", level: 1, count: 2,
    required: true, placement: "training", options: [
      { key: "arcana|XPHB", name: "Arcana" }, { key: "stealth|XPHB", name: "Stealth" }, { key: "history|XPHB", name: "History" },
    ] };
  const saved = { level: 1, featureCatalogReady: true,
    featureSelections: { [group.id]: ["arcana|XPHB", "stealth|XPHB"] } };
  const qualified = projectClassFeatureChoices({ ...saved, expertiseSkillKeys: ["arcana", "stealth"] }, [group]);
  assert.equal(trainingClassChoiceStateComplete(qualified), true);
  const removed = projectClassFeatureChoices({ ...qualified, expertiseSkillKeys: ["stealth"] }, [group]);
  assert.deepEqual(classChoiceSelectionSummary(removed).map(({ name }) => name), ["Stealth"]);
  assert.equal(trainingClassChoiceStateComplete(removed), false);
  assert.deepEqual(removed.retainedFeatureSelections, saved.featureSelections);
  const restored = projectClassFeatureChoices({ ...removed, expertiseSkillKeys: ["arcana", "stealth"] }, [group]);
  assert.deepEqual(serializeClassChoiceState(restored), serializeClassChoiceState(qualified));
});

test("A source-owned skill grant qualifies Expertise while a tool or Expertise pick alone does not", () => {
  const source = (kind) => ({ groups: [{ id: "benefit", fields: [{
    id: "grant", kind: "skill-or-tool", options: [{ key: "arcana", value: "Arcana", kind }],
  }] }], selections: { benefit: { grant: ["arcana"] } } });
  assert.deepEqual(forgeProficientSkillKeys({}, undefined, source("skill")), ["arcana"]);
  assert.deepEqual(forgeProficientSkillKeys({ arcana: { proficient: true } }, undefined, source("skill")), ["arcana"]);
  assert.deepEqual(forgeProficientSkillKeys({ arcana: { expertise: true } }, undefined, source("tool")), []);
  assert.deepEqual(forgeProficientSkillKeys({}, undefined, source("expertise")), []);
});
