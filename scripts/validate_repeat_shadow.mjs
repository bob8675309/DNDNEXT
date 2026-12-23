import assert from "node:assert/strict";
import { P1_SYNTHETIC_RECIPES } from "./fixtures/spell_recipe_p1_examples.mjs";
import { preflightSpellRecipe } from "../utils/spellRecipes/preflightSpellRecipe.mjs";
import { allocate, controlledRolls, shadowRepeat2024 } from "./lib/repeatShadow.mjs";

const example = key => P1_SYNTHETIC_RECIPES.find(r => r.spell.key === key + "|XPHB");
const beam = example("eldritch-blast");
const ray = example("scorching-ray");
const eligible = new Map([["A",15],["B",18]]);
function sample(n) {
  return {eligible, bonus:5, targets:Array(n).fill("A"), d20:Array(n).fill(1), damageFaces:[]};
}
for (let level = 1; level <= 20; level++) {
  const n = 1 + Number(level >= 5) + Number(level >= 11) + Number(level >= 17);
  const input = {...sample(n), characterLevel:level, classLevel:1};
  assert.equal(shadowRepeat2024(beam,input).attacks.length,n);
}
for (let slot = 2; slot <= 9; slot++) {
  assert.equal(shadowRepeat2024(ray,{...sample(slot+1),slotLevel:slot}).attacks.length,slot+1);
}
const input = {...sample(3), characterLevel:11, slotLevel:2, targets:["A","B","A"],
  d20:[10,12,20], damageFaces:[[3],[4,5]]};
for (const [recipe, damageFaces, expected] of [
  [beam,input.damageFaces,[3,0,9]], [ray,[[3,4],[1,2,3,4]],[7,0,10]]
]) {
  const trial = {...input,damageFaces};
  const trace = shadowRepeat2024(recipe,trial);
  assert.deepEqual(trace,shadowRepeat2024(recipe,trial));
  assert.deepEqual(trace.attacks.map(a => a.damage),expected);
  assert.deepEqual(trace.attacks.map(a => a.target),input.targets);
  assert.deepEqual(trace.attacks.map(a => a.face),input.d20);
  for (const edit of [{targets:["A"]},{targets:["A","B","A","B"]},{targets:["A","C","B"]},
    {d20:[12,12]},{d20:[0,12,20]},{damageFaces:[]},{damageFaces:[[99]]}]) {
    assert.throws(() => shadowRepeat2024(recipe,{...trial,...edit}));
  }
}
for (const value of [0,21,1.5,undefined]) {
  assert.throws(() => shadowRepeat2024(beam,{...sample(1),characterLevel:value}));
}
for (const value of [1,10,2.5,undefined]) {
  assert.throws(() => shadowRepeat2024(ray,{...sample(3),slotLevel:value}));
}
const legacy = structuredClone(beam);
legacy.spell.key = "eldritch-blast|PHB";
assert.throws(() => shadowRepeat2024(legacy,input));
const oversized = structuredClone(ray);
oversized.steps[0].count.maximum = 999;
assert.throws(() => shadowRepeat2024(oversized,input));

// Steel Wind Strike allocation only. Eligibility is supplied by the fixture.
assert.equal(allocate(2,["A","B"],eligible,true).length,2);
assert.throws(() => allocate(2,["A","A"],eligible,true));
assert.throws(() => allocate(33,Array(33).fill("A"),eligible,false));

// Both Ice Knife paths converge at impact. Use preselected affected targets.
const knife = example("ice-knife");
assert.ok(preflightSpellRecipe(knife).ok);
const step = id => knife.steps.find(s => s.id === id);
const attack = step(knife.entry);
const area = step(attack.onMiss);
assert.equal(step(attack.onHit).next,area.id);
assert.equal(area.center,"impact-hex");
const cold = step(step(area.next).onFailure);
assert.equal(cold.dice.rollScope,"once-per-cast");
const shared = controlledRolls([[2,5]]);
assert.deepEqual(allocate(2,["A","B"],eligible,true).map(row => shared(cold,row)),[7,7]);
const perTarget = {...cold,dice:{...cold.dice,rollScope:"once-per-target"}};
const separate = controlledRolls([[2,5],[1,3]]);
assert.deepEqual(allocate(3,input.targets,eligible,false).map(row => separate(perTarget,row)),[7,4,7]);
console.log("PASS repeat shadow: 20 levels, 8 slots, independent attacks, repeat/distinct allocation, critical, miss, cast/target scopes, Ice Knife convergence and rejection controls");

// Count underlying draws independently of the returned totals.
const drawIndices = [];
const watched = new Proxy([[2],[2],[3,4]], {
  get(faces,key) {
    if (/^\d+$/.test(String(key))) drawIndices.push(Number(key));
    return Reflect.get(faces,key);
  },
});
const diceStep = beam.steps.find(step => step.op === "damage");
const rolls = controlledRolls(watched);
const first = {target:"A",index:0};
assert.equal(rolls(diceStep,first),2);
assert.equal(rolls(diceStep,first),2);
assert.equal(rolls(diceStep,{target:"A",index:1}),2);
assert.deepEqual(drawIndices,[0,1]);
for (const dice of [{...diceStep.dice,sides:8},
  {...diceStep.dice,quantity:{kind:"fixed",value:2}}]) {
  assert.throws(() => rolls({...diceStep,dice},first),/Incompatible dice/);
}
assert.throws(() => rolls(diceStep,first,2),/Incompatible dice/);
assert.equal(rolls(diceStep,{target:"A",index:2},2),7);
assert.deepEqual(drawIndices,[0,1,2]);
assert.equal(controlledRolls([[9]])(diceStep,first),9);
assert.equal(rolls(diceStep,first),2);
console.log("PASS independent draw counts, cast cache isolation and incompatible dice rejection");
