import { createClient } from "@supabase/supabase-js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Capture a verified token for this operation. A shared client's session may
// change before its asynchronous PostgREST fetch obtains an access token.
export async function inventoryActorClient(client, actorId, isCurrent) {
  const { data, error } = await client.auth.getSession();
  const session = data?.session;
  if (error || session?.user?.id !== actorId || !isCurrent()) throw Error("Inventory session changed.");
  const verified = await client.auth.getUser(session.access_token);
  if (verified.error || verified.data?.user?.id !== actorId || !isCurrent()) throw Error("Inventory session changed.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    accessToken: async () => session.access_token,
  });
}

export async function inventoryRpc(client, name, args) {
  const { data, error } = await client.rpc(name, args);
  if (error) throw error;
  return data;
}

export function safeSendTargets(context, actorId, sourceType) {
  if (context?.owner_type !== "player" || context.owner_id !== actorId || context.can_view !== true ||
      !Array.isArray(context.targets)) return [];
  return context.targets.filter(({ kind, id, name }) =>
    UUID.test(id) && typeof name === "string" && id !== actorId &&
    (kind === "npc" || (kind === "player" && sourceType === "player")));
}

export async function sendInventoryIntent(client, { requestId, ids, ownerType, ownerId, target }) {
  if (!["player", "character"].includes(ownerType) ||
      !(target.type === "npc" || (target.type === "player" && ownerType === "player")) ||
      ![requestId, ownerId, target.id, ...ids].every(value => UUID.test(value)) ||
      !ids.length || ids.length > 50 || new Set(ids).size !== ids.length) {
    throw Error("Choose a supported inventory transfer.");
  }
  const args = {
    p_request_id: requestId, p_expected_owner_type: ownerType, p_expected_owner_id: ownerId,
    p_target_type: target.type, p_target_id: target.id,
  };
  const single = ids.length === 1;
  const result = await inventoryRpc(client, single ? "c34_b14_p8_dispatch_item_intent_v1" :
    "c34_b14_p14_dispatch_batch_intent_v1", {
    ...args, ...(single ? { p_item_id: ids[0] } : { p_item_ids: ids }),
  });
  const receipts = single ? [result] : result?.receipts;
  if (result?.request_id !== requestId || !Array.isArray(receipts) || receipts.length !== ids.length ||
      new Set(receipts.map(row => row?.item_id)).size !== ids.length ||
      receipts.some(row => !ids.includes(row?.item_id) || row.request_id !== requestId ||
        row.target_type !== target.type || row.target_id !== target.id ||
        typeof row.auto_accepted !== "boolean" ||
        (target.type === "player" && (row.status !== "accepted" || row.auto_accepted)) ||
        (row.status === "pending" && row.auto_accepted) ||
        !["pending", "accepted"].includes(row.status) || row.status !== receipts[0]?.status)) {
    throw Error("Invalid inventory transfer receipt.");
  }
  return { requestId, status: receipts[0].status, single };
}

function expectValue(query, field, value) {
  return value == null ? query.is(field, null) : query.eq(field, value);
}

function exactRow(query, row) {
  return ["owner_type", "owner_id", "user_id"].reduce(
    (match, field) => expectValue(match, field, row[field]), query.eq("id", row.id));
}

async function confirmMutation(query) {
  const { data, error } = await query.select("id").maybeSingle();
  if (error) throw error;
  if (!data?.id) throw Error("Item ownership or permission changed. Refresh Inventory.");
}

export async function setCanonicalEquipment(client, ownerType, ownerId, row, slot) {
  if (ownerType === "npc") {
    return inventoryRpc(client, "c34_b14_p7_set_npc_equipment_v1", {
      p_npc_id: ownerId, p_item_id: row.id, p_is_equipped: Boolean(slot),
      p_equip_slot: slot, p_expected_equipped: Boolean(row.is_equipped),
    });
  }
  if (ownerType !== "player") throw Error("Equipment changes are unavailable for this inventory.");
  const write = exactRow(client.from("inventory_items").update({
    is_equipped: Boolean(slot), equip_slot: slot, updated_at: new Date().toISOString(),
  }), row);
  return confirmMutation(expectValue(expectValue(write, "is_equipped", row.is_equipped), "equip_slot", row.equip_slot));
}

export function deleteCanonicalInventoryItem(client, row) {
  return confirmMutation(exactRow(client.from("inventory_items").delete(), row));
}
