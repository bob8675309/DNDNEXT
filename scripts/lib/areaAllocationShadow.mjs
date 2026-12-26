// Pure research projection. Never accepts client claims as runtime authority.
import assert from "node:assert/strict";
import { hexDistance, hexesToFeet, hexKey, makeHexCone15, makeHexLine100 } from "../../utils/encounterHex.js";
import { preflightSpellRecipe } from "../../utils/spellRecipes/preflightSpellRecipe.mjs";
import { sphereMembers } from "./areaSaveShadow.mjs";
import { allocate, quantity2024 } from "./repeatShadow.mjs";

const CAP = 256;
const idOk = id => typeof id === "string" && id.trim().length > 0;
function snapshot({participants,mapRadius,caster}) {
  assert.ok(Number.isInteger(mapRadius) && mapRadius >= 0 && mapRadius <= CAP);
  assert.ok(Array.isArray(participants) && participants.length <= CAP);
  const ids = new Map();
  for (const p of participants) {
    assert.ok(idOk(p.id) && !ids.has(p.id));
    assert.ok(Number.isSafeInteger(p.q) && Number.isSafeInteger(p.r));
    assert.ok(hexDistance({q:0,r:0},p) <= mapRadius);
    for (const key of ["los","reveal","defeated","conditioned","hiddenSaveModifier"]) assert.equal(typeof p[key],"boolean");
    assert.ok([0,2,5].includes(p.coverBonus));
    ids.set(p.id,p);
  }
  const origin = ids.get(caster);
  assert.ok(origin?.reveal && !origin.defeated && !origin.conditioned,"caster outside supported slice");
  return {ids,origin};
}
function compile(recipe) {
  const {ok,manifest} = preflightSpellRecipe(recipe);
  assert.ok(ok && !manifest.approved && !manifest.executable && manifest.requiresServerAuthorization);
  assert.equal(recipe.spell.ruleset,"2024");
  assert.ok(recipe.spell.key.endsWith("|XPHB"));
  assert.equal(recipe.targeting.lineOfSight,"required");
  assert.equal(recipe.cost.action,"action");
  const step = id => recipe.steps.find(n=>n.id===id);
  return {manifest,step,entry:step(recipe.entry),minimum:recipe.cost.resource.minimumLevel};
}
function roll(faces,count,sides) {
  assert.ok(Number.isInteger(count) && count >= 1 && count <= 32);
  assert.ok(Array.isArray(faces) && faces.length===count);
  let sum=0;
  for (const face of faces) {
    assert.ok(Number.isInteger(face) && face>=1 && face<=sides);
    sum+=face;
  }
  return sum;
}
function exactMap(map, members) {
  assert.ok(map instanceof Map && map.size===members.length && members.every(id=>map.has(id)));
}
function legalRange(origin,p,feet) {
  return p.reveal && (p.id===origin.id || p.los) && !p.defeated &&
    hexesToFeet(hexDistance(origin,p))<=feet;
}

// Geometry/selection primitives, not spell-name dispatch. Adjusted fixture
// quantities and chosen-target semantics are research contracts, not P1 edits.
export function shadowDirectionalOrChosenArea(recipe,input) {
  const {manifest,step,entry:area,minimum}=compile(recipe);
  const {ids,origin}=snapshot(input);
  assert.deepEqual([area.op,area.center,recipe.targeting.mode,recipe.targeting.origin],["area","caster","self","caster"]);
  assert.deepEqual(area.geometry,recipe.targeting.geometry);
  assert.equal(recipe.targeting.rangeFeet,0);
  assert.equal(recipe.targeting.allowRepeatedTargets,false);
  const geometry=area.geometry, chosen=geometry.shape==="emanation";
  assert.ok(chosen ? geometry.radiusFeet===5 :
    geometry.shape==="cone" ? geometry.lengthFeet===15 :
      geometry.shape==="line" && geometry.lengthFeet===100 && geometry.widthFeet===5);
  const save=step(area.next), full=step(save.onFailure);
  assert.deepEqual([save.op,save.target,save.ability],["save","each-affected",chosen?"con":"dex"]);
  assert.deepEqual([full.op,full.fraction,full.next,full.dice.rollScope,full.dice.sides],
    ["damage","full","$end","once-per-cast",6]);
  assert.equal(full.flatBonus??0,0);
  if(chosen) {
    assert.equal(save.onSuccess,"$end");
    assert.equal(recipe.steps.length,3);
  } else {
    const half=step(save.onSuccess);
    assert.equal(recipe.steps.length,4);
    assert.deepEqual(half,{...full,id:half.id,fraction:"half"});
  }
  const max=recipe.targeting.maxTargets;
  assert.ok(Number.isInteger(max) && max>0 && max<=20);
  assert.equal(manifest.worstCaseOperations,3);
  assert.ok(1+2*max<=CAP);
  let members;
  if(chosen) {
    assert.equal(input.direction,undefined);
    assert.ok(Array.isArray(input.selectedIds) && input.selectedIds.length>0);
    assert.equal(new Set(input.selectedIds).size,input.selectedIds.length);
    const eligible=new Set(sphereMembers(origin,geometry.radiusFeet,[...ids.values()].map(p=>({
      ...p,eligible:legalRange(origin,p,geometry.radiusFeet) && !p.conditioned && !p.hiddenSaveModifier
    })),input.mapRadius));
    assert.ok(input.selectedIds.every(id=>eligible.has(id)),"invalid chosen target");
    members=[...input.selectedIds];
  } else {
    assert.equal(input.selectedIds,undefined,"directional membership is automatic");
    assert.ok(Number.isInteger(input.direction) && input.direction>=0 && input.direction<=5);
    assert.ok([...ids.values()].every(p=>!p.defeated && !p.conditioned && !p.hiddenSaveModifier),
      "encounter requires GM-assisted resolution");
    const footprint=new Set((geometry.shape==="cone"?makeHexCone15:makeHexLine100)(origin,input.direction)
      .map(p=>hexKey(p.q,p.r)));
    members=[...ids.values()].filter(p=>p.id!==origin.id && p.los && footprint.has(hexKey(p.q,p.r))).map(p=>p.id);
  }
  assert.ok(members.length<=max);
  assert.ok(Number.isSafeInteger(input.saveDC) && input.saveDC>0);
  exactMap(input.saveFaces,members);
  exactMap(input.saveBonuses,members);
  // The historical Word of Radiance adapter reads classLevel, not total character level.
  // Keep that discrepancy explicit; the P1 tier shape itself stays immutable.
  const count=quantity2024(full.dice.quantity,chosen ? {characterLevel:input.classLevel} : input,minimum);
  const raw=roll(input.damageFaces,count,full.dice.sides);
  const internal=members.map(id=>{
    const p=ids.get(id), face=input.saveFaces.get(id), bonus=input.saveBonuses.get(id);
    assert.ok(Number.isInteger(face)&&face>=1&&face<=20&&Number.isSafeInteger(bonus));
    const total=face+bonus+(chosen?0:p.coverBonus);
    assert.ok(Number.isSafeInteger(total));
    const success=total>=input.saveDC;
    return {id,success,rawDamage:success?(chosen?0:Math.floor(raw/2)):raw};
  });
  // Internal rows deliberately stay separate; neither output is an authorization decision.
  return {internal,visible:internal.filter(row=>ids.get(row.id).reveal).map(row=>({...row}))};
}

// An external trusted reaction decision is required even for automatic hits.
// No resource use, reaction execution, continuation, HP or database settlement.
export function shadowAutoHitAllocation(recipe,input) {
  assert.equal(input.reactionDisposition,"clear","unresolved or interrupted reaction: stop");
  assert.equal(input.d20,undefined,"auto-hit does not roll an attack");
  const {manifest,step,entry:loop,minimum}=compile(recipe);
  const {ids,origin}=snapshot(input);
  const hit=step(loop.body), damage=step(hit.next);
  assert.deepEqual([loop.op,loop.targetPolicy,loop.after,hit.op,hit.target,damage.op,damage.fraction,damage.next],
    ["repeat","may-repeat","$end","auto-hit","selected","damage","full","$end"]);
  assert.equal(recipe.steps.length,3);
  assert.deepEqual([recipe.targeting.mode,recipe.targeting.origin,recipe.targeting.geometry.shape,recipe.targeting.allowRepeatedTargets],
    ["creature","caster","single",true]);
  assert.equal(recipe.targeting.rangeFeet,120);
  assert.deepEqual([damage.dice.rollScope,damage.dice.quantity.kind,damage.dice.quantity.value,damage.dice.sides,damage.flatBonus],
    ["once-per-projectile","fixed",1,4,1]);
  const count=quantity2024(loop.count,input,minimum);
  assert.ok(count<=recipe.targeting.maxTargets && count<=11 && 1+2*count<=manifest.worstCaseOperations);
  assert.ok(Array.isArray(input.allocations) && input.allocations.length>0 && input.allocations.length<=count);
  const targets=[], unique=new Set();
  const eligible=new Set([...ids.values()].filter(p=>p.los && legalRange(origin,p,120)).map(p=>p.id));
  for(const {id,quantity} of input.allocations) {
    assert.ok(idOk(id) && !unique.has(id) && Number.isInteger(quantity) && quantity>0 && quantity<=count);
    unique.add(id);
    for(let i=0;i<quantity;i++) targets.push(id);
    assert.ok(targets.length<=count);
  }
  const rows=allocate(count,targets,eligible,false);
  assert.ok(Array.isArray(input.damageFaces)&&input.damageFaces.length===count);
  return rows.map(row=>({...row,rawDamage:roll(input.damageFaces[row.index],1,4)+damage.flatBonus}));
}
