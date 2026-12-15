import assert from "node:assert/strict";
import test from "node:test";
import { C33PrintRefusal } from "../../../utils/c33ScopedPrint.mjs";
import { EQUIPMENT_UNAVAILABLE, isC33EquipmentSnapshot, readC33SharedEquipmentSnapshot, verifyC33SharedEquipmentSnapshot } from "../../../utils/c33SharedEquipmentSnapshot.mjs";

const id = "00000000-0000-4000-8000-000000000001";
const actor = "00000000-0000-4000-8000-000000000002";
const item = "00000000-0000-4000-8000-000000000003";
const values = () => ({
  schemaVersion: 1,
  abilities: Object.fromEntries(["str", "dex", "con", "int", "wis", "cha"].map(key => [key,
    { base: 10, scoreBonus: 0, effectiveScore: 10, modBonus: 0, effectiveMod: 0 }])),
  ac: { total: 20, base: 18, dexApplied: 0, armorCategory: "heavy", armorBase: 18,
    armorItemId: item, armorName: "Synthetic mail", shieldBonus: 0, shieldItemId: null,
    shieldName: null, otherBonus: 2 },
  savesAll: 0, saves: {}, skillsAll: 0, skills: {}, initiative: 0, equippedItemIds: [item],
});
function setup() {
  const state = { current: true, calls: [], checks: 0, data: values(), error: null };
  const scope = { actorId: actor, profile: { id }, sheet: { ac: 12 },
    isAdmin: false, canManageCharacter: true, inventoryAccess: { checked: true, canView: true, canEdit: true } };
  scope.isCurrent = () => state.current;
  scope.recheck = async () => { state.checks++; return { ...scope }; };
  scope.client = { rpc: async (name, args) => { state.calls.push([name, args]); return { data: state.data, error: state.error }; } };
  return { scope, state };
}

test("one signed numeric boundary, selected identity and two scope checks", async () => {
  const { scope, state } = setup();
  assert.deepEqual(await readC33SharedEquipmentSnapshot(scope), state.data);
  assert.equal(state.checks, 2);
  assert.deepEqual(state.calls, [["c33_sheet_equipment_effects_research_v1", { p_character_id: id }]]);
});
test("no request if selection, current actor, authority or canonical Sheet is missing", async () => {
  for (const patch of [{ actorId: null }, { profile: { id: "bad" } }, { canManageCharacter: false }, { sheet: null }, { isCurrent: () => false }]) {
    const { scope, state } = setup(); Object.assign(scope, patch);
    assert.equal(await readC33SharedEquipmentSnapshot(scope), null);
    assert.equal(state.calls.length, 0);
  }
});
test("real boundary errors must not cause local fallback or another RPC", async () => {
  for (const code of ["42501", "55000", "PGRST202"]) {
    const { scope, state } = setup(); state.error = { code };
    assert.equal(await readC33SharedEquipmentSnapshot(scope), null);
    assert.equal(state.calls.length, 1);
  }
});
test("malformed projection rejected including missing numeric fields and foreign item ID", () => {
  for (const patch of [{ schemaVersion: 2 }, { equippedItemIds: [] }, { equippedItemIds: [item, item] },
    { ac: { ...values().ac, total: "20" } }, { abilities: {} }, { saves: { str: null } }, { skills: [] }]) {
    assert.equal(isC33EquipmentSnapshot({ ...values(), ...patch }), false);
  }
  assert.equal(isC33EquipmentSnapshot(values()), true);
});
test("revocation or different selection before request prevents any read", async () => {
  for (const patch of [{ canManageCharacter: false }, { profile: { id: item } }, { isAdmin: true }, { sheet: { ac: 15 } }, { inventoryAccess: {} }]) {
    const { scope, state } = setup(); scope.recheck = async () => ({ ...scope, ...patch });
    assert.equal(await readC33SharedEquipmentSnapshot(scope), null);
    assert.equal(state.calls.length, 0);
  }
});
test("late old-scope response and post-read revocation are rejected", async () => {
  const { scope, state } = setup();
  const original = scope.client.rpc;
  scope.client.rpc = async (...args) => { const result = await original(...args); state.current = false; return result; };
  assert.equal(await readC33SharedEquipmentSnapshot(scope), null);
  const second = setup();
  second.scope.recheck = async () => ({ ...second.scope, canManageCharacter: ++second.state.checks === 1 });
  assert.equal(await readC33SharedEquipmentSnapshot(second.scope), null);
});
test("fresh full fingerprint accepts key order changes, rejects same-item numeric change", async () => {
  const { scope, state } = setup(), displayed = values();
  state.data = Object.fromEntries(Object.entries(values()).reverse());
  await verifyC33SharedEquipmentSnapshot(scope, displayed);
  state.data.ac.total = 21; state.data.ac.otherBonus = 3;
  await assert.rejects(() => verifyC33SharedEquipmentSnapshot(scope, displayed), error => error instanceof C33PrintRefusal && error.message === EQUIPMENT_UNAVAILABLE);
});
test("missing snapshot, boundary failure and thrown network error fail closed for print", async () => {
  const { scope, state } = setup();
  await assert.rejects(() => verifyC33SharedEquipmentSnapshot(scope, null), { message: EQUIPMENT_UNAVAILABLE });
  state.error = { code: "55000" };
  await assert.rejects(() => verifyC33SharedEquipmentSnapshot(scope, values()), { message: EQUIPMENT_UNAVAILABLE });
  scope.client.rpc = async () => { throw Error("network"); };
  assert.equal(await readC33SharedEquipmentSnapshot(scope), null);
});
