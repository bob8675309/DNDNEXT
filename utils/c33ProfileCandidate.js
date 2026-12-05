// Next inlines these public variables. Standalone Forge browser bundles may
// have no process global and should retain the default production path.
function disposableProfileEnabled() {
  try {
    return process.env.NEXT_PUBLIC_C33_PROFILE_CANDIDATE === "disposable" &&
      process.env.NEXT_PUBLIC_SUPABASE_URL === "http://127.0.0.1:54321";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}

export const c33ProfileCandidate = disposableProfileEnabled();

function disposableProgressionReaderEnabled() {
  try {
    return c33ProfileCandidate &&
      process.env.NEXT_PUBLIC_C33_PROGRESSION_READER === "disposable";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}

export const c33ProgressionReaderCandidate = disposableProgressionReaderEnabled();

function disposableInventoryWriterEnabled() {
  try {
    return c33ProfileCandidate && process.env.NEXT_PUBLIC_C33_INVENTORY_WRITER === "disposable";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}

export const c33InventoryWriterCandidate = disposableInventoryWriterEnabled();

function disposableCommerceEnabled() {
  try {
    return c33InventoryWriterCandidate && process.env.NEXT_PUBLIC_C33_COMMERCE === "disposable";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}

export const c33CommerceCandidate = disposableCommerceEnabled();

function disposableStockEnabled() {
  try {
    return c33CommerceCandidate && process.env.NEXT_PUBLIC_C33_STOCK_WRITER === "disposable";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}

export const c33StockWriterCandidate = disposableStockEnabled();

function disposableSheetEquipmentEnabled() {
  try {
    return c33InventoryWriterCandidate && process.env.NEXT_PUBLIC_C33_SHEET_EQUIPMENT === "disposable";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}

export const c33SheetEquipmentCandidate = disposableSheetEquipmentEnabled();

function disposableForgeEquipmentEnabled() {
  try {
    return c33SheetEquipmentCandidate && process.env.NEXT_PUBLIC_C33_FORGE_EQUIPMENT === "disposable";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}
export const c33ForgeEquipmentCandidate = disposableForgeEquipmentEnabled();
