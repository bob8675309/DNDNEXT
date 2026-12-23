import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  classifyTacticalSpellForReview as classify,
  XPHB_ATTACK_EXCEPTIONS as special,
  XPHB_NON_ATTACK_EXCEPTIONS as other,
} from "../utils/tacticalSpellMechanicsReview.mjs";

const historical = "scripts/validate_tactical_spell_mechanics_review.mjs";
const inventory = "scripts/data/spell_mechanics_coverage.json";
const combat = "pages/encounters/combat.js";
function pin(path, blob) {
  assert.equal(execFileSync("git", ["hash-object", path], {encoding:"utf8"}).trim(), blob, path);
}
pin(historical, "cbc3fef651fb4581ab4cd107693a0bc34602ceee");
pin("utils/tacticalSpellMechanicsReview.mjs", "dd4bf8c2b67fab7fcfbd19c0e8ea4bd733a8f2a9");
const read = path => readFileSync(path, "utf8");
const keys = JSON.parse("[" + read(combat).match(/const SUPPORTED_SPELL_KEYS = new Set\(\[([\s\S]*?)\]\);/)[1].trim().replace(/,$/, "") + "]");
assert.equal(keys.length, 19);
assert.equal(new Set(keys).size, 19);

function validate({mechanics, spells, executable}) {
  assert.equal(executable, false);
  const ids = mechanics.map(m => m.id);
  assert.deepEqual(ids, Array.from({length:31}, (_, i) => "M" + String(i+1).padStart(2,"0")));
  const names = spells.map(s => s.key);
  assert.equal(names.length, 39);
  assert.deepEqual(names, [...new Set(names)].sort());
  for (const spell of spells) {
    assert.match(spell.key, /^[a-z0-9-]+\|XPHB$/);
    assert.ok(spell.mechanics.length);
    assert.deepEqual(spell.mechanics, [...new Set(spell.mechanics)].sort());
    for (const id of spell.mechanics) assert.ok(ids.includes(id), id);
    assert.deepEqual(Object.keys(spell).sort(), ["evidence","key","mechanics"]);
  }
  const reviewed = spells.filter(s => /^R\b/.test(s.evidence)).map(s => s.key.toLowerCase());
  assert.deepEqual(reviewed, [...keys].sort());
}

const data = JSON.parse(read(inventory));
validate(data);
// Pins all mappings, gap notes and provenance, including valid-but-wrong ID substitutions.
pin(inventory, "f3a9396d303ad4fb17772c644b10fe793fa50567");
for (const mutate of [
  d => d.mechanics[1].id = "M01",
  d => d.mechanics[30].id = "M32",
  d => d.spells[1].key = d.spells[0].key,
  d => d.spells[0].mechanics = ["M99"],
  d => d.spells[0].mechanics = [],
  d => d.spells[0].mechanics.push("M15"),
  d => d.spells[0].key = "acid-splash|PHB",
  d => d.spells[0].approved = true,
  d => d.executable = true,
]) {
  const broken = structuredClone(data);
  mutate(broken);
  assert.throws(() => validate(broken), assert.AssertionError);
}

// Read the pinned historical attack table as data, without evaluating source.
const attacks = JSON.parse(read(historical).match(/const spellAttacks = (\[[\s\S]*?\]);/)[1].replace(/,\s*\]$/, "]"));
const types = new Map(attacks.map(([name,type]) => [name+"|XPHB",type]));
assert.equal(types.size,24);
assert.equal(Object.keys(special).length,22);
assert.equal(Object.keys(other).length,8);
for (const key of [...types.keys(), ...Object.keys(other)]) {
  assert.ok(data.spells.some(s => s.key === key), key);
}
for (const {key, mechanics} of data.spells) {
  const sample = {spell_key:key, source:"XPHB", attack_type:types.get(key)};
  const result = classify(sample);
  assert.equal(result.key,key);
  assert.equal(result.approved,false);
  assert.equal(classify(sample,keys).approved,keys.includes(key.toLowerCase()));
  const exception = special[key] ?? other[key];
  if (exception) assert.equal(result.family,exception[0]);
  else if (types.has(key)) assert.equal(result.family,"single-ranged-spell-attack-review");
  const legacy = key.replace("|XPHB","|PHB");
  assert.equal(classify({spell_key:legacy,source:"PHB"},keys).approved,false);
  assert.equal(classify({...sample,spell_key:legacy},keys).family,"invalid-catalog-identity");
  if (key === "acid-splash|XPHB") {
    assert.equal(result.family,"selected-target-area-save");
    assert.ok(mechanics.includes("M03"));
    assert.equal(data.mechanics[2].family,"Point sphere, all eligible targets");
  }
}
console.log("PASS 31 mechanics, 39 XPHB mappings, 19 adapters, 24 attacks, eight nonattack exceptions, Acid Splash conflict and nine mutation controls");

function replay(cwd) {
  return spawnSync(process.execPath, [resolve(historical)], {cwd, encoding:"utf8"});
}
const red = replay(".");
assert.equal(red.status,1);
assert.match(red.stderr,/AssertionError .*\n[\s\S]*assert\.ok\(combat\.includes\("Beam target preview available; automated casting remains disabled"\)\)/);
assert.match(red.stderr,/validate_tactical_spell_mechanics_review\.mjs:94:8/);
console.log("Expected RED on current combat input at #309 preview marker, line 94");
if (process.argv[2]) {
  pin(resolve(process.argv[2],combat),"477ac308ef2753188686b849f4b5a09518a5bd96");
  const original = replay(process.argv[2]);
  assert.equal(original.status,0,original.stderr);
  assert.match(original.stdout,/implicit casting enablement PASS/);
  console.log("PASS exact #309 combat input and original validator");
}
