// Read-only shadow. Positions, cover eligibility and effective save bonuses are supplied.
import assert from "node:assert/strict";
import { hexDistance, hexesToFeet } from "../../utils/encounterHex.js";
import { preflightSpellRecipe } from "../../utils/spellRecipes/preflightSpellRecipe.mjs";
import { controlledRolls, quantity2024 } from "./repeatShadow.mjs";

const MAX_OPERATIONS = 256;
function validHex(hex, mapRadius) {
  assert.ok(Number.isSafeInteger(hex?.q) && Number.isSafeInteger(hex?.r));
  assert.ok(hexDistance({q:0,r:0},hex) <= mapRadius);
}

export function sphereMembers(origin, feet, participants, mapRadius) {
  assert.ok(Number.isInteger(mapRadius) && mapRadius >= 0 && mapRadius <= 256);
  validHex(origin,mapRadius);
  assert.ok(Number.isInteger(feet) && feet > 0);
  assert.ok(Array.isArray(participants) && participants.length <= MAX_OPERATIONS);
  const ids = new Set();
  const members = [];
  for (const participant of participants) {
    const {id, eligible} = participant;
    assert.ok(typeof id === "string" && id.trim() && !ids.has(id));
    assert.equal(typeof eligible,"boolean");
    ids.add(id);
    validHex(participant,mapRadius);
    if (eligible && hexesToFeet(hexDistance(origin,participant)) <= feet) members.push(id);
  }
  return members.sort();
}

// The P1 graph manifest counts one each-affected visit, not dynamic fan-out.
// For point areas the recipe limit bounds affected targets. For a creature
// attack it bounds selected primary targets; P1 has no secondary-area field.
// Keep the secondary fan-out at a conservative research-only limit, not a
// gameplay rule or caller-supplied override. A future schema must encode it.
const MAX_IMPACT_MEMBERS = 20;

function compileSpherePlan(recipe) {
  const {ok,manifest} = preflightSpellRecipe(recipe);
  assert.ok(ok && !manifest.approved && !manifest.executable && manifest.requiresServerAuthorization);
  assert.equal(recipe.spell.ruleset,"2024");
  assert.ok(recipe.spell.key.endsWith("|XPHB"));
  const step = id => recipe.steps.find(node => node.id === id);
  const entry = step(recipe.entry);
  const impact = entry.op === "attack";
  let area = entry;
  if (impact) {
    assert.equal(recipe.targeting.mode,"creature");
    assert.equal(entry.target,"selected");
    area = step(entry.onMiss);
    const piercing = step(entry.onHit);
    assert.equal(piercing.op,"damage");
    assert.equal(piercing.next,area.id);
    assert.equal(area.center,"impact-hex");
  } else {
    assert.equal(recipe.targeting.mode,"point");
    assert.equal(area.center,"selected-point");
  }
  assert.equal(area.op,"area");
  assert.equal(area.geometry.shape,"sphere");
  const save = step(area.next);
  assert.equal(save.op,"save");
  assert.equal(save.target,"each-affected");
  const damageBranches = [save.onSuccess,save.onFailure].filter(id=>id !== "$end");
  for (const branch of damageBranches) {
    const damage = step(branch);
    assert.equal(damage.op,"damage");
    assert.equal(damage.next,"$end");
    assert.equal(damage.dice.rollScope,"once-per-cast");
    assert.ok(["full","half"].includes(damage.fraction));
  }

  // One area operation; on impact add one attack and at most one piercing
  // operation even though this shadow receives the primary outcome as input.
  // Each member costs its save and at most one damage operation. Count damage
  // per member even if the raw roll is shared. Validate the graph accounting
  // against the original immutable manifest, then expand the single member
  // cost by the bounded area fan-out without altering the P1 compiler.
  const prefix = impact ? 3 : 1;
  const perMember = 1 + Number(damageBranches.length > 0);
  assert.equal(manifest.worstCaseOperations,prefix + perMember,"unsupported area graph budget");
  const maxMembers = impact ? MAX_IMPACT_MEMBERS : recipe.targeting.maxTargets;
  const worstCaseOperations = manifest.worstCaseOperations + (maxMembers - 1) * perMember;
  assert.ok(worstCaseOperations <= MAX_OPERATIONS,"compiled area operation budget exceeds global cap");
  const budget = Object.freeze({graphOperations:manifest.worstCaseOperations,
    maxMembers, prefix, perMember, worstCaseOperations});
  return {entry,area,save,step,impact,budget};
}

// Inspect the synthetic expanded bound without accepting a caller budget.
export function sphereOperationBudget(recipe) {
  return compileSpherePlan(recipe).budget;
}

export function shadowSphere2024(recipe, input) {
  const {entry,area,save,step,impact,budget} = compileSpherePlan(recipe);
  assert.equal(input.targets,undefined,"Area membership is automatic");
  const {participants,mapRadius,caster,saveDC,saveFaces,saveBonuses} = input;
  assert.ok(Array.isArray(participants) && participants.length <= MAX_OPERATIONS);
  let origin = input.point;
  if (impact) {
    assert.ok(origin === undefined && typeof input.hit === "boolean");
    origin = participants.find(participant => participant.id === input.primary);
    assert.ok(origin?.eligible,"Invalid primary target");
  } else {
    assert.ok(input.primary === undefined && input.hit === undefined);
  }
  const members = sphereMembers(origin,area.geometry.radiusFeet,participants,mapRadius);
  validHex(caster,mapRadius);
  assert.ok(hexesToFeet(hexDistance(caster,origin)) <= recipe.targeting.rangeFeet);
  assert.ok(members.length <= budget.maxMembers,"area target cap exceeded");
  const prefix = budget.prefix - Number(impact && !input.hit);
  const operations = prefix + budget.perMember * members.length;
  assert.ok(operations <= budget.worstCaseOperations && operations <= MAX_OPERATIONS,
    "area operation budget exceeded");
  assert.ok(Number.isSafeInteger(saveDC) && saveDC > 0);
  assert.equal(saveFaces.size,members.length);
  assert.equal(saveBonuses.size,members.length);
  const damageByBranch = new Map();
  for (const branch of [save.onSuccess,save.onFailure]) {
    if (branch === "$end") continue;
    const damage = step(branch);
    const value = quantity2024(damage.dice.quantity,input,recipe.cost.resource.minimumLevel);
    damageByBranch.set(branch,{...damage,dice:{...damage.dice,quantity:{kind:"fixed",value}}});
  }

  const roll = controlledRolls(input.damageFaces);
  return {
    origin:{q:origin.q,r:origin.r},
    saves:members.map(id => {
      const face = saveFaces.get(id);
      const bonus = saveBonuses.get(id);
      assert.ok(Number.isInteger(face) && face >= 1 && face <= 20);
      assert.ok(Number.isSafeInteger(bonus));
      const success = face + bonus >= saveDC;
      const branch = damageByBranch.get(success ? save.onSuccess : save.onFailure);
      const total = branch ? roll(branch,{target:id}) : 0;
      return {id,face,success,damage:branch?.fraction === "half" ? Math.floor(total / 2) : total};
    }),
  };
}
