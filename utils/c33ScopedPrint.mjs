// C33 scoped Print: preserve the original server-authorized narrative and
// canonical Sheet, but recheck signed authority and source freshness twice.
// Research-only; no server schema or default application changes.
export class C33PrintRefusal extends Error {}
export const PRINT_EXPIRED = "Character Sheet print authorization expired.";
export const PRINT_CHANGED = "Character Sheet print data changed. Refresh before printing.";

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}
export const printFingerprint = value => JSON.stringify(canonical(value));

const fields = [
  "id","name","kind","race","role","affiliation","status","description",
  "background","motivation","quirk","mannerism","voice","secret","lore",
  "portrait_url","portrait_storage_path","portrait_thumb_url","portrait_shop_url",
  "portrait_source","image_url","portrait_library_id","visual_asset_id",
];
function printableSource(row) {
  return Object.fromEntries(fields.filter(key => Object.hasOwn(row || {}, key)).map(key => [key,row[key]]));
}

export async function verifyC33ScopedPrint(scope, { profile, sheet, draft, isCurrent }) {
  const current = () => scope?.isCurrent?.() === true && isCurrent() === true;
  if (!current() || scope.canManageCharacter !== true || !sheet) throw new C33PrintRefusal(PRINT_EXPIRED);
  let fresh;
  try {
    fresh = await scope.recheck();
  } catch {
    throw new C33PrintRefusal(PRINT_EXPIRED);
  }
  if (!current() || !fresh?.sheet || fresh.canManageCharacter !== true ||
      fresh.isAdmin !== scope.isAdmin || fresh.profile?.id !== scope.profile?.id ||
      printFingerprint(fresh.inventoryAccess) !== printFingerprint(scope.inventoryAccess)) {
    throw new C33PrintRefusal(PRINT_EXPIRED);
  }
  if (printFingerprint(fresh.sheet) !== printFingerprint(sheet) ||
      printFingerprint(sheet) !== printFingerprint(draft) ||
      printFingerprint(printableSource(fresh.profile)) !== printFingerprint(printableSource(profile))) {
    throw new C33PrintRefusal(PRINT_CHANGED);
  }
}
