import assert from "node:assert/strict";
import test from "node:test";
import { readScopedClassProjection } from "../../../utils/c33ScopedClassProjection.mjs";
const actorId = "00000000-0000-4000-8000-000000000001";
const characterId = "00000000-0000-4000-8000-000000000002";
const anotherId = "00000000-0000-4000-8000-000000000003";
function setup() {
  const state = { live: true, checks: 0, reads: 0, output: { characterName: "Synthetic", progression: { level: 2 } } };
  const scope = { actorId, profile: { id: characterId }, isAdmin: false,
    canManageCharacter: true, inventoryAccess: { checked: true, canEdit: true, canView: true } };
  scope.isCurrent = () => state.live;
  scope.recheck = async () => { state.checks++; return { ...scope }; };
  const client = {};
  const read = async (actual, actor, id, current) => {
    state.reads++; assert.equal(actual, client); assert.equal(actor, actorId);
    assert.equal(id, characterId); assert.equal(current(), true); return state.output;
  };
  const run = () => readScopedClassProjection(scope, client, read);
  return { state, scope, client, read, run };
}
test("calls the canonical reader once with selected actor and character, checks scope twice", async () => {
  const { state, run } = setup(); assert.deepEqual(await run(), state.output);
  assert.equal(state.reads, 1); assert.equal(state.checks, 2);
});
test("deny absent authority, invalid identity, or expired generation before reader", async () => {
  for (const patch of [{ canManageCharacter: false }, { actorId: null }, { profile: { id: "bad" } }, { isCurrent: () => false }]) {
    const { state, scope, run } = setup(); Object.assign(scope, patch);
    assert.equal(await run(), null); assert.equal(state.reads, 0);
  }
});
test("fresh precheck denies role, permission, selection and scope mismatch", async () => {
  for (const patch of [{ canManageCharacter: false }, { profile: { id: anotherId } }, { isAdmin: true }, { inventoryAccess: { canEdit: false } }]) {
    const { scope, state, run } = setup(); scope.recheck = async () => ({ ...scope, ...patch });
    assert.equal(await run(), null); assert.equal(state.reads, 0);
  }
});
test("same-JWT revocation during reader response prevents publication", async () => {
  const { state, scope, run } = setup();
  scope.recheck = async () => ({ ...scope, canManageCharacter: ++state.checks === 1 });
  assert.equal(await run(), null); assert.equal(state.reads, 1);
});
test("changed selection or actor in a pending request prevents publication", async () => {
  for (const change of [scope => { scope.profile = { id: anotherId }; }, scope => { scope.actorId = anotherId; }]) {
    const { scope, client, read } = setup();
    assert.equal(await readScopedClassProjection(scope, client, async (...args) => { const result = await read(...args); change(scope); return result; }), null);
  }
});
test("old generation is discarded after delayed response", async () => {
  const { scope, state, client, read } = setup();
  let release; const pending = new Promise(resolve => { release = resolve; });
  const requested = readScopedClassProjection(scope, client, async (...args) => { const result = await read(...args); await pending; return result; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state.reads, 1); state.live = false; release();
  assert.equal(await requested, null);
});
test("canonical unavailable/throw and failed recheck fail closed", async () => {
  const { scope, client, state, run } = setup(); state.output = null;
  assert.equal(await run(), null);
  assert.equal(await readScopedClassProjection(scope, client, async () => { throw Error("network"); }), null);
  scope.recheck = async () => { throw Error("scope"); };
  assert.equal(await run(), null);
});
test("valid uninitialized progression remains distinct from denial; key order is not drift", async () => {
  const { state, scope, run } = setup(); state.output = { characterName: "Synthetic", progression: null };
  scope.recheck = async () => ({ ...scope, inventoryAccess: { canView: true, canEdit: true, checked: true } });
  assert.deepEqual(await run(), state.output);
});
