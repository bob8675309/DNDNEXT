import assert from "node:assert/strict";
import test from "node:test";
import {
  ABILITY_KEYS, abilityModifierForScore, applyBackgroundAbilityBoosts, buildCharacterSheetFromDraft, maximumHitPoints,
  normalizeAbilityScores, roll4d6DropLowest, rollAbilitySet, standardAbilityScores,
} from "../utils/characterCreation.js";
import {
  abilityScoresFromRollAllocation, defaultRollAllocation, flexibleAbilityBoosts,
  rollAbilityPool, rollFourDropLowest,
} from "../utils/characterCreationGuidance.js";
import {
  canSetPointBuyScore, emptyPointBuyScores, pointBuyCost, pointBuyRemaining,
  rollAbilityPoolForMethod, rollAbilityTotal,
} from "../utils/playerForgeRules.js";

function diceStream(dice) {
  let index = 0;
  return {
    random() {
      assert.ok(index < dice.length, "The roller consumed an extra die");
      return (dice[index++] - 0.5) / 6;
    },
    complete() { assert.equal(index, dice.length, "The roller skipped a die"); },
  };
}

test("Standard 3d6 counts every die and can produce 3 or 18", () => {
  const groups = [[1, 1, 1], [1, 2, 3], [1, 3, 5], [2, 4, 6], [4, 5, 6], [6, 6, 6]];
  const stream = diceStream(groups.flat());
  const rolls = rollAbilityPoolForMethod("3d6", stream.random);
  stream.complete();
  assert.deepEqual(rolls.map(({ dice }) => dice), groups);
  assert.deepEqual(rolls.map(({ total }) => total), [3, 6, 9, 12, 15, 18]);
  assert.ok(rolls.every(({ method, droppedIndex }) => method === "3d6" && droppedIndex === -1));
  assert.equal(new Set(rolls.map(({ id }) => id)).size, 6);
});

test("4d6 drops exactly one lowest die, including tied lowest and all equal", () => {
  const cases = [
    { dice: [6, 1, 4, 1], droppedIndex: 1, total: 11 },
    { dice: [6, 5, 4, 2], droppedIndex: 3, total: 15 },
    { dice: [1, 1, 1, 1], droppedIndex: 0, total: 3 },
    { dice: [6, 6, 6, 6], droppedIndex: 0, total: 18 },
  ];
  for (const expected of cases) {
    const { dice, droppedIndex, total } = expected;
    for (const roll of [random => rollAbilityTotal("4d6", random), rollFourDropLowest]) {
      const stream = diceStream(dice);
      const actual = roll(stream.random);
      stream.complete();
      assert.deepEqual([actual.dice, actual.droppedIndex, actual.total], [dice, droppedIndex, total]);
    }
    const stream = diceStream(dice);
    assert.equal(roll4d6DropLowest(stream.random), total);
    stream.complete();
  }
});

test("Both six-result 4d6 utilities agree with the Forge pool", () => {
  const groups = [[6, 1, 4, 1], [6, 5, 4, 2], [1, 1, 1, 1], [6, 6, 6, 6], [2, 2, 3, 2], [2, 4, 4, 4]];
  const expected = [11, 15, 3, 18, 7, 12];
  for (const generate of [rollAbilityPool, random => rollAbilityPoolForMethod("4d6", random)]) {
    const stream = diceStream(groups.flat());
    const rolls = generate(stream.random);
    stream.complete();
    assert.deepEqual(rolls.map(({ total }) => total), expected);
    assert.deepEqual(defaultRollAllocation(rolls), {});
    assert.deepEqual(abilityScoresFromRollAllocation(rolls, { str: rolls[3].id, dex: rolls[0].id, con: "stale" }),
      { str: 18, dex: 11, con: 10, int: 10, wis: 10, cha: 10 });
  }
  const stream = diceStream(groups.flat());
  assert.deepEqual(Object.values(rollAbilitySet(stream.random)), expected);
  stream.complete();
});

test("A known roll contributes to only one score in canonical ability order", () => {
  const pool = [{ id: "mira-one", total: 15 }, { id: "mira-two", total: 12 }, { total: 18 }];
  const allocation = { cha: "mira-one", con: "obsolete", dex: "mira-two", str: "mira-one", wis: "" };
  assert.deepEqual(abilityScoresFromRollAllocation(pool, allocation),
    { str: 15, dex: 12, con: 10, int: 10, wis: 10, cha: 10 });
});

test("Different roll IDs with the same total contribute independent scores", () => {
  const pool = [{ id: "mira-one", total: 14 }, { id: "mira-two", total: 14 }];
  assert.deepEqual(abilityScoresFromRollAllocation(pool, { str: "mira-one", dex: "mira-two" }),
    { str: 14, dex: 14, con: 10, int: 10, wis: 10, cha: 10 });
});

test("Point Buy uses the nonlinear prices and permits exactly 27 points", () => {
  const starting = emptyPointBuyScores();
  assert.deepEqual(starting, { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 });
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => pointBuyCost({ str: i + 8 })), [0, 1, 2, 3, 4, 5, 7, 9]);
  const spent = { ...starting, str: 15, dex: 14, con: 13, int: 12, wis: 10 };
  assert.equal(pointBuyRemaining(spent), 0);
  assert.equal(pointBuyRemaining({ ...spent, cha: 9 }), -1);
  assert.equal(canSetPointBuyScore(spent, "cha", 9), false);
  assert.equal(canSetPointBuyScore(spent, "dex", 13), true);
  assert.equal(canSetPointBuyScore({ ...spent, dex: 13 }, "cha", 10), true);
  for (const invalid of [7, 16, 9.5, NaN, Infinity, ""]) {
    assert.equal(canSetPointBuyScore(starting, "str", invalid), false);
  }
  assert.equal(canSetPointBuyScore(starting, "bogus", 12), false);
});

test("Standard Class Array has known placements and returns a fresh per-character copy", () => {
  const wizard = { str: 8, dex: 12, con: 13, int: 15, wis: 14, cha: 10 };
  assert.deepEqual(standardAbilityScores("wizard"), wizard);
  assert.deepEqual(standardAbilityScores("fighter"), { str: 15, dex: 14, con: 13, int: 8, wis: 10, cha: 12 });
  assert.deepEqual(Object.keys(wizard), ABILITY_KEYS);
  standardAbilityScores("wizard").int = 8;
  assert.deepEqual(standardAbilityScores("wizard"), wizard);
  assert.deepEqual(Object.values(standardAbilityScores("missing-class")), [10, 10, 10, 10, 10, 10]);
});

test("Scores normalize at generic sheet boundaries and yield the expected modifiers", () => {
  assert.deepEqual(normalizeAbilityScores({ str: -2, dex: { score: 31 }, con: 12.6, int: "13", wis: "unknown" }),
    { str: 1, dex: 30, con: 13, int: 13, wis: 10, cha: 10 });
  for (const [score, expected] of [[1, -5], [3, -4], [8, -1], [9, -1], [10, 0], [11, 0], [12, 1], [19, 4], [20, 5], [30, 10]]) {
    assert.equal(abilityModifierForScore(score), expected, "score " + score);
  }
  assert.equal(maximumHitPoints({ classKey: "wizard", level: 3, constitutionScore: 14 }), 20);
  assert.equal(maximumHitPoints({ classKey: "wizard", level: 3, constitutionScore: 1 }), 3);
});

test("Existing +2/+1 and three-distinct-+1 bonuses cap boosts and avoid stacking", () => {
  const base = Object.freeze({ str: 19, dex: 13, con: 13, int: 15, wis: 20, cha: 8 });
  assert.deepEqual(flexibleAbilityBoosts(base, { mode: "twoOne", plusTwo: "str", plusOne: "con" }),
    { ...base, str: 20, con: 14 });
  assert.deepEqual(flexibleAbilityBoosts(base, { mode: "twoOne", plusTwo: "str", plusOne: "str" }),
    { ...base, str: 20 });
  assert.deepEqual(flexibleAbilityBoosts(base, { mode: "three", plusOnes: ["wis", "dex", "dex", "invalid", "con", "int"] }),
    { ...base, dex: 14, con: 14 });
  assert.deepEqual(applyBackgroundAbilityBoosts(base, "soldier", { mode: "twoOne", plusTwo: "int", plusOne: "con" }),
    { ...base, con: 14 });
});


test("Ordinary ability boosts cap at 20 and preserve a higher custom base", () => {
  const plusTwo = { mode: "twoOne", plusTwo: "int", plusOne: "con" };
  for (const [base, expected] of [[18, 20], [19, 20], [20, 20], [24, 24], [30, 30]]) {
    assert.equal(flexibleAbilityBoosts({ int: base }, plusTwo).int, expected);
    assert.equal(applyBackgroundAbilityBoosts({ int: base }, "custom", plusTwo).int, expected);
  }
  const bases = { str: 18, dex: "19", con: 24, int: 30, wis: 20, cha: 24 };
  assert.deepEqual(flexibleAbilityBoosts(bases), { ...bases, dex: 19 });
  assert.deepEqual(flexibleAbilityBoosts(bases, { mode: "three", plusOnes: ["dex", "con", "int"] }),
    { ...bases, dex: 20 });
  assert.equal(abilityModifierForScore(30), 10);
});

test("Generic character sheet uses high ability scores for HP and spellcasting", () => {
  const sheet = buildCharacterSheetFromDraft({
    classKey: "wizard", level: 3, abilityMethod: "manual", baseAbilities: { con: 24, int: 30 },
    backgroundBoosts: { mode: "twoOne", plusTwo: "int", plusOne: "con" },
  });
  assert.deepEqual([sheet.abilities.con.score, sheet.abilities.int.score], [24, 30]);
  assert.deepEqual([sheet.hp, sheet.maxHp], [35, 35]);
  assert.deepEqual([sheet.spellcasting.spellSaveDc, sheet.spellcasting.spellAttackBonus], [20, 12]);
});
