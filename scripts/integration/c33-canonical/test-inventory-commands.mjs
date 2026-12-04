import assert from "node:assert/strict";
import test from "node:test";
import { safeSendTargets, sendInventoryIntent, setCanonicalEquipment } from "../../../utils/c33InventoryCommands.mjs";

const id = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const [owner, recipient, item, sibling, request] = [1, 2, 3, 4, 5].map(id);
const operation = { ownerId: owner, ownerType: "player", target: { type: "player", id: recipient }, requestId: request };
const receipt = (itemId, extra = {}) => ({
  request_id: request, item_id: itemId, target_type: "player", target_id: recipient,
  status: "accepted", auto_accepted: false, ...extra,
});

test("account target projection stays scoped to actor and excludes merchant, self and unsupported source combinations", () => {
  const context = { owner_type: "player", owner_id: owner, can_view: true, targets: [
    { kind: "player", id: owner, name: "Self" },
    { kind: "player", id: recipient, name: "Recipient" },
    { kind: "npc", id: item, name: "NPC" },
    { kind: "merchant", id: sibling, name: "Merchant" },
  ] };
  assert.deepEqual(safeSendTargets(context, owner, "player").map(target => target.id), [recipient, item]);
  assert.deepEqual(safeSendTargets(context, owner, "character").map(target => target.id), [item]);
  assert.deepEqual(safeSendTargets(context, recipient, "player"), []);
});

test("single and atomic dispatch retain exact intent and do not call a fallback", async () => {
  const calls = [];
  const client = { rpc: async (name, payload) => {
    calls.push([name, payload]);
    return { data: payload.p_item_id ? receipt(item) : { request_id: request, receipts: [receipt(item), receipt(sibling)] } };
  } };
  assert.deepEqual(await sendInventoryIntent(client, { ...operation, ids: [item] }),
    { requestId: request, status: "accepted", single: true });
  assert.deepEqual(await sendInventoryIntent(client, { ...operation, ids: [item, sibling] }),
    { requestId: request, status: "accepted", single: false });
  assert.deepEqual(calls.map(([name]) => name), [
    "c34_b14_p8_dispatch_item_intent_v1", "c34_b14_p14_dispatch_batch_intent_v1",
  ]);
  for (const [, args] of calls) {
    assert.equal(args.p_request_id, request);
    assert.equal(args.p_expected_owner_id, owner);
  }
});

test("unsupported targets, malformed receipts and server denials are surfaced", async () => {
  let attempts = 0;
  const invalid = { rpc: async () => {
    attempts++;
    return { data: receipt(item, { target_id: sibling }) };
  } };
  await assert.rejects(sendInventoryIntent(invalid, { ...operation, ids: [item], ownerType: "character" }), /supported/);
  await assert.rejects(sendInventoryIntent(invalid, { ...operation, ids: [item, item] }), /supported/);
  assert.equal(attempts, 0);
  await assert.rejects(sendInventoryIntent(invalid, { ...operation, ids: [item] }), /Invalid inventory transfer receipt/);
  assert.equal(attempts, 1);
  const denied = { rpc: async (name) => {
    attempts++;
    assert.equal(name, "c34_b14_p8_dispatch_item_intent_v1");
    return { error: { code: "42501", message: "Permission changed" } };
  } };
  await assert.rejects(sendInventoryIntent(denied, { ...operation, ids: [item] }), { code: "42501" });
  assert.equal(attempts, 2);
});

test("P7 equipment keeps expected state and the canonical NPC binding", async () => {
  const client = { rpc: async (name, args) => {
    assert.equal(name, "c34_b14_p7_set_npc_equipment_v1");
    assert.deepEqual(args, { p_npc_id: owner, p_item_id: item, p_is_equipped: false,
      p_equip_slot: null, p_expected_equipped: true });
    return { data: { ...args } };
  } };
  await setCanonicalEquipment(client, "npc", owner, { id: item, is_equipped: true }, null);
  await assert.rejects(setCanonicalEquipment(client, "character", owner, { id: item }, "weapon_1"), /unavailable/);
});
