// TC2 preflight: source-only inventory, never a gameplay or authorization engine.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('scripts/fixtures/tc2_gameplay_surface_inventory.json', root), 'utf8'));

const literals = source => [...new Set(Array.from(
  source.matchAll(/"((?:admin_|encounter_|character_)[a-z0-9_]+_v\d+)"/g),
  match => match[1]
))].sort();

function verify(inventory, readSource) {
  assert.equal(inventory.schemaVersion, 1);
  assert.equal(new Set(inventory.surfaces.map(s => s.path)).size, inventory.surfaces.length, 'duplicate surface');
  const all = Object.values(inventory.groups).flat();
  assert.equal(new Set(all).size, all.length, 'duplicate classification');
  const found = new Set();
  for (const {path, names} of inventory.surfaces) {
    assert.deepEqual(names, [...new Set(names)].sort(), path + ': inventory names must be unique and sorted');
    assert.deepEqual(literals(readSource(path)), names, path + ': source-literal inventory drift');
    names.forEach(name => found.add(name));
  }
  assert.deepEqual([...found].sort(), [...all].sort(), 'missing or extra classified literals');
  return { surfaces: inventory.surfaces.length, names: found.size, groups: Object.keys(inventory.groups).length };
}

const sources = new Map(manifest.surfaces.map(({path}) => [
  path, readFileSync(fileURLToPath(new URL(path, root)), 'utf8')
]));
const read = path => sources.get(path);
const result = verify(manifest, read);
const mutate = fn => {
  const copy = structuredClone(manifest);
  fn(copy);
  assert.throws(() => verify(copy, read));
};
mutate(copy => copy.groups.coreAction.push(copy.groups.move[0]));
mutate(copy => copy.groups.coreAction.pop());
mutate(copy => copy.surfaces[0].names.pop());
mutate(copy => copy.surfaces.push(copy.surfaces[0]));
const combat = 'pages/encounters/combat.js';
assert.throws(() => verify(manifest, path => path === combat
  ? read(path).replaceAll('"encounter_use_core_action_v1"', '"encounter_use_core_action_v2"')
  : read(path)));
console.log('TC2-SURFACE-INVENTORY PASS', result);
console.log('TC2-SURFACE-INVENTORY 5 negative controls PASS');
