// Read-only mechanic projections. All policies and state are trusted research
// inputs, never an executable recipe or an authorization decision.
import assert from "node:assert/strict";
import {hexDistance,hexesToFeet} from "../../utils/encounterHex.js";

const TYPES = new Set(["acid","bludgeoning","cold","fire","force","lightning","necrotic","piercing","poison","psychic","radiant","slashing","thunder"]);
const SIDES = new Set([4,6,8,10,12,20]);
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const validId=x=>typeof x==="string"&&x.trim().length>0;
const die=(n,sides)=>{assert.ok(SIDES.has(sides)&&integer(n,1,sides));return n;};
function exactFaces(faces,count,sides){
  assert.ok(Array.isArray(faces)&&faces.length===count);
  return Array.from(faces,n=>die(n,sides));
}
function keys(object,expected){
  assert.ok(object&&typeof object==="object"&&!Array.isArray(object));
  assert.deepEqual(Object.keys(object).sort(),[...expected].sort());
}
function hpState(target){
  keys(target,["currentHp","maxHp"]);
  assert.ok(integer(target.maxHp,1,1000000)&&integer(target.currentHp,1,target.maxHp),
    "non-defeated canonical HP required");
  return target.currentHp<target.maxHp;
}

// Historical source uses class-level tiers; not a resolution of total-level
// scaling for 2024 multiclass characters. Only a closed wounded predicate.
export function projectHpConditionalSave(policy, input){
  keys(policy,["predicate","fullSides","woundedSides","damageType"]);
  assert.equal(policy.predicate,"missing-hp");
  assert.ok(SIDES.has(policy.fullSides)&&SIDES.has(policy.woundedSides));
  assert.ok(TYPES.has(policy.damageType));
  const wounded=hpState(input.target);
  assert.ok(integer(input.classLevel,1,20)&&integer(input.saveFace,1,20));
  assert.ok(integer(input.saveBonus,-100,100)&&integer(input.saveDC,1,100));
  const count=1+Number(input.classLevel>=5)+Number(input.classLevel>=11)+Number(input.classLevel>=17);
  const sides=wounded?policy.woundedSides:policy.fullSides;
  const success=input.saveFace+input.saveBonus>=input.saveDC;
  const faces=exactFaces(input.damageFaces,success?0:count,sides);
  return {wounded,success,count,sides,damageType:policy.damageType,rawDamage:faces.reduce((a,b)=>a+b,0)};
}

// A trusted source list is closed, distinct and canonical. It is not a
// catalogue mapping for an unreviewed spell or a client-supplied ability.
export function selectDamageType(allowed, requested){
  assert.ok(Array.isArray(allowed)&&allowed.length>0&&allowed.length<=TYPES.size);
  assert.ok(Array.from(allowed).every(t=>TYPES.has(t))&&new Set(allowed).size===allowed.length);
  assert.ok(allowed.includes(requested),"damage type outside source policy");
  return requested;
}

// One extra die per maximum result (including extra dice), with a hard
// research cap. The supplied trace must be exact: no discarded RNG values.
export function projectBoundedExtraDice(policy,input){
  keys(policy,["sides","baseCount","maxExtra","trigger"]);
  assert.equal(policy.trigger,"maximum-face");
  assert.ok(SIDES.has(policy.sides)&&integer(policy.baseCount,1,32)&&integer(policy.maxExtra,0,32));
  assert.ok(policy.baseCount+policy.maxExtra<=64);
  const damageType=selectDamageType(input.allowedDamageTypes,input.requestedDamageType);
  const base=exactFaces(input.baseFaces,policy.baseCount,policy.sides);
  assert.ok(Array.isArray(input.extraFaces)&&input.extraFaces.length<=policy.maxExtra);
  let pending=base.filter(n=>n===policy.sides).length;
  const extra=[];
  while(pending>0&&extra.length<policy.maxExtra){
    const face=die(input.extraFaces[extra.length],policy.sides);
    extra.push(face);pending--;
    if(face===policy.sides)pending++;
  }
  assert.equal(input.extraFaces.length,extra.length,"unused or missing extra face");
  return {damageType,base,extra,capReached:pending>0,rawDamage:[...base,...extra].reduce((a,b)=>a+b,0)};
}

// Rebound projection: match at least two dice after a successful hit, then
// optional distinct-target continuation relative to the last impact. This is
// a synthetic, explicit policy, not a source-qualified Chromatic Orb recipe.
// Hit visibility/LOS and the hit outcome are trusted external facts.
export function projectBoundedRebound(policy,input){
  keys(policy,["trigger","sides","diceCount","maxRebounds","rangeFeet"]);
  assert.equal(policy.trigger,"matching-faces-on-hit");
  assert.ok(SIDES.has(policy.sides)&&integer(policy.diceCount,2,16));
  assert.ok(integer(policy.maxRebounds,0,16)&&integer(policy.rangeFeet,5,120));
  assert.ok(Array.isArray(input.participants)&&input.participants.length>=1&&input.participants.length<=256);
  const participants=new Map();
  for(const p of input.participants){
    keys(p,["id","q","r","eligible"]);
    assert.ok(validId(p.id)&&!participants.has(p.id)&&integer(p.q,-256,256)&&integer(p.r,-256,256));
    assert.equal(typeof p.eligible,"boolean");
    participants.set(p.id,p);
  }
  assert.ok(Array.isArray(input.strikes)&&input.strikes.length>=1&&input.strikes.length<=1+policy.maxRebounds);
  const damageType=selectDamageType(input.allowedDamageTypes,input.requestedDamageType);
  const seen=new Set(), rows=[];
  let prior,canContinue=false;
  for(const strike of input.strikes){
    keys(strike,["target","hit","faces"]);
    const target=participants.get(strike.target);
    assert.ok(target?.eligible&&!seen.has(strike.target),"invalid or repeated target");
    if(prior){
      assert.ok(canContinue,"chain cannot continue after miss or non-trigger");
      assert.ok(hexesToFeet(hexDistance(prior,target))<=policy.rangeFeet,"rebound outside range");
    }else assert.equal(strike.target,input.initialTarget);
    assert.equal(typeof strike.hit,"boolean");
    const faces=exactFaces(strike.faces,strike.hit?policy.diceCount:0,policy.sides);
    canContinue=strike.hit&&new Set(faces).size<faces.length;
    seen.add(strike.target);
    rows.push({target:strike.target,hit:strike.hit,rawDamage:faces.reduce((a,b)=>a+b,0),matched:canContinue});
    prior=target;
  }
  const nextEligible=canContinue&&rows.length<1+policy.maxRebounds&&[...participants.values()].some(p=>
    p.eligible&&!seen.has(p.id)&&hexesToFeet(hexDistance(prior,p))<=policy.rangeFeet);
  // Caller supplies explicit stop only when a continuation remains possible.
  assert.equal(input.stop,Boolean(nextEligible),"explicit optional-stop decision required only with available continuation");
  return {damageType,rows,stopReason:!canContinue?"no-trigger":rows.length===1+policy.maxRebounds?"cap":nextEligible?"chosen-stop":"no-eligible-target"};
}
