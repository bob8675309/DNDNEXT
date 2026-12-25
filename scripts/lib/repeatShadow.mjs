// Pure research helpers. Callers supply eligible synthetic targets and controlled faces.
import assert from "node:assert/strict";
import { preflightSpellRecipe } from "../../utils/spellRecipes/preflightSpellRecipe.mjs";

export function allocate(count, targets, eligible, distinct) {
  assert.ok(Number.isInteger(count) && count > 0 && count <= 32);
  assert.ok(Array.isArray(targets) && targets.length === count);
  const rows = [];
  for (const target of targets) {
    assert.ok(typeof target === "string" && target.trim() && eligible.has(target));
    rows.push({ target, index: rows.length });
  }
  if (distinct) assert.equal(new Set(targets).size, count);
  return rows;
}

// Construct one cache per shadow cast. Repeated targets retain separate attack indices.
export function controlledRolls(faces) {
  const cache = new Map();
  return (step, row, multiplier = 1) => {
    const { sides, quantity, rollScope } = step.dice;
    assert.equal(quantity.kind, "fixed");
    assert.ok(Number.isInteger(quantity.value) && quantity.value >= 1 && quantity.value <= 32);
    assert.ok(multiplier === 1 || multiplier === 2);
    assert.ok(Number.isInteger(sides) && sides >= 2 && sides <= 100);
    assert.ok(typeof step.rollGroup === "string" && step.rollGroup.length > 0);
    const partition = { "once-per-attack": row.index, "once-per-target": row.target,
      "once-per-cast": "cast" }[rollScope];
    assert.ok(rollScope === "once-per-attack" ? Number.isInteger(partition) && partition >= 0
      : typeof partition === "string" && partition.length > 0);
    const key = JSON.stringify([step.rollGroup, rollScope, partition]);
    const shape = [quantity.value, sides, multiplier];
    const previous = cache.get(key);
    if (previous) {
      assert.deepEqual(shape, previous.shape, "Incompatible dice for cached roll");
      return previous.total;
    }
    {
      assert.ok(cache.size < 256);
      const dice = faces[cache.size];
      assert.equal(dice?.length, quantity.value * multiplier);
      let total = 0;
      for (const face of dice) {
        assert.ok(Number.isInteger(face) && face >= 1 && face <= sides);
        total += face;
      }
      cache.set(key, { shape, total });
      return total;
    }
  };
}

// D&D 2024 policy for the P1 repeat -> selected attack -> fixed damage subset.
export function quantity2024(q, {characterLevel, slotLevel}, minimum) {
  if (q.kind === "fixed") return q.value;
  if (q.kind === "character-level-tiers") {
    assert.ok(Number.isInteger(characterLevel) && characterLevel >= 1 && characterLevel <= 20);
    return q.tiers.findLast(t => characterLevel >= t.minLevel).value;
  }
  assert.equal(q.kind, "slot-level");
  assert.equal(q.atSlotLevel, minimum);
  assert.ok(Number.isInteger(slotLevel) && slotLevel >= minimum && slotLevel <= 9);
  return Math.min(q.maximum, q.base + (slotLevel - minimum) * q.perSlotLevel);
}

export function shadowRepeat2024(recipe, input) {
  const {ok, manifest} = preflightSpellRecipe(recipe);
  assert.ok(ok && !manifest.executable && !manifest.approved && manifest.requiresServerAuthorization);
  assert.equal(recipe.spell.ruleset, "2024");
  assert.ok(recipe.spell.key.endsWith("|XPHB"));
  const step = id => recipe.steps.find(s => s.id === id);
  const loop = step(recipe.entry);
  assert.equal(loop.op, "repeat");
  const attack = step(loop.body);
  assert.equal(attack.op, "attack");
  assert.equal(attack.target, "selected");
  const damage = step(attack.onHit);
  assert.equal(damage.op, "damage");
  assert.equal(damage.fraction, "full");
  assert.equal(damage.dice.rollScope, "once-per-attack");
  assert.deepEqual([loop.after, attack.onMiss, damage.next], ["$end","$end","$end"]);
  const count = quantity2024(loop.count, input, recipe.cost.resource.minimumLevel);
  assert.ok(count <= recipe.targeting.maxTargets && 1 + 2 * count <= manifest.worstCaseOperations);
  const rows = allocate(count, input.targets, input.eligible,
    loop.targetPolicy === "distinct" || !recipe.targeting.allowRepeatedTargets);
  assert.equal(input.d20.length, count);
  assert.ok(Number.isInteger(input.bonus));
  const roll = controlledRolls(input.damageFaces);
  const attacks = rows.map(row => {
    const face = input.d20[row.index];
    const ac = input.eligible.get(row.target);
    assert.ok(Number.isInteger(ac) && Number.isInteger(face) && face >= 1 && face <= 20);
    const hit = face === 20 || (face !== 1 && face + input.bonus >= ac);
    return {...row, face, hit, damage: hit ? roll(damage, row, face === 20 ? 2 : 1) : 0};
  });
  return {manifest, attacks};
}
