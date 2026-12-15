import { c33ProfileCandidate, c33SheetEquipmentCandidate, c33ProgressionReaderCandidate, c33ForgeEquipmentCandidate } from "./c33ProfileCandidate.js";
import { c33SharedProfileCandidate } from "./c33SharedProfileCandidate.js";

// Separate combined opt-in. The prior disposable mode and the existing
// standalone equipment, Forge and progression hosts keep their boundaries.
export const c33InventorySharedEquipmentCandidate = (() => {
  try {
    return c33ProfileCandidate && c33SharedProfileCandidate &&
      c33SheetEquipmentCandidate && !c33ProgressionReaderCandidate &&
      !c33ForgeEquipmentCandidate &&
      process.env.NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE === "equipment-disposable";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
})();
export const c33InventorySharedProfileCandidate = (() => {
  try {
    return c33InventorySharedEquipmentCandidate ||
      (c33ProfileCandidate && c33SharedProfileCandidate &&
      !c33SheetEquipmentCandidate && !c33ProgressionReaderCandidate &&
      process.env.NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE === "disposable");
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
})();
