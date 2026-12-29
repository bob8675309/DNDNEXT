// Unmounted C33 research adapter. Uses only the existing signed Sheet boundary.
import { C33PrintRefusal, printFingerprint } from "./c33ScopedPrint.mjs";

const RPC = "c33_sheet_equipment_effects_research_v1";
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const abilities = ["str", "dex", "con", "int", "wis", "cha"];
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const numeric = value => typeof value === "number" && Number.isFinite(value);
const numericFields = (value, keys) => record(value) && keys.every(key => numeric(value[key]));
const numericMap = value => record(value) && Object.values(value).every(numeric);
const optionalText = value => value === null || typeof value === "string";
const validId = value => typeof value === "string" && ID.test(value);

export const EQUIPMENT_UNAVAILABLE = "Character equipment changed or is unavailable. Refresh before printing.";

// The original resolver's full numeric v1 projection, not local inference.
export function isC33EquipmentSnapshot(value) {
  if (!record(value) || value.schemaVersion !== 1 ||
      !Array.isArray(value.equippedItemIds) || !value.equippedItemIds.every(validId) ||
      new Set(value.equippedItemIds).size !== value.equippedItemIds.length ||
      !record(value.abilities) || !abilities.every(key => numericFields(value.abilities[key],
        ["base", "scoreBonus", "effectiveScore", "modBonus", "effectiveMod"])) ||
      !numericFields(value.ac, ["total", "base", "dexApplied", "shieldBonus", "otherBonus"]) ||
      !numericFields(value, ["savesAll", "skillsAll", "initiative"]) ||
      !numericMap(value.saves) || !numericMap(value.skills)) return false;
  const ac = value.ac;
  if (![ac.armorCategory, ac.armorName, ac.shieldName].every(optionalText) ||
      !(ac.armorBase === null || numeric(ac.armorBase))) return false;
  return [ac.armorItemId, ac.shieldItemId].every(id =>
    id === null || (validId(id) && value.equippedItemIds.includes(id)));
}

function matches(scope, fresh) {
  return fresh?.canManageCharacter === true && fresh.isAdmin === scope.isAdmin &&
    fresh.profile?.id === scope.profile.id && record(fresh.sheet) &&
    printFingerprint(fresh.sheet) === printFingerprint(scope.sheet) &&
    printFingerprint(fresh.inventoryAccess) === printFingerprint(scope.inventoryAccess);
}

// The selected interaction already owns a token-bound client and generation.
// Recheck before AND after the RPC. A failed read never becomes zero bonuses.
export async function readC33SharedEquipmentSnapshot(scope) {
  const current = () => scope?.isCurrent?.() === true;
  try {
    if (!current() || scope.canManageCharacter !== true || !validId(scope.actorId) ||
        !validId(scope.profile?.id) || !record(scope.sheet)) return null;
    const before = await scope.recheck();
    if (!current() || !matches(scope, before)) return null;
    const result = await scope.client.rpc(RPC, { p_character_id: scope.profile.id });
    if (!current() || result?.error || !isC33EquipmentSnapshot(result?.data)) return null;
    const after = await scope.recheck();
    if (!current() || !matches(scope, after)) return null;
    return result.data;
  } catch {
    return null;
  }
}

// For both existing export authorization checkpoints. Compare all values,
// not only equipped IDs; same-item effects may change while IDs stay stable.
export async function verifyC33SharedEquipmentSnapshot(scope, displayed) {
  if (!isC33EquipmentSnapshot(displayed)) throw new C33PrintRefusal(EQUIPMENT_UNAVAILABLE);
  const fresh = await readC33SharedEquipmentSnapshot(scope);
  if (!fresh || scope.isCurrent() !== true || printFingerprint(fresh) !== printFingerprint(displayed)) {
    throw new C33PrintRefusal(EQUIPMENT_UNAVAILABLE);
  }
}
