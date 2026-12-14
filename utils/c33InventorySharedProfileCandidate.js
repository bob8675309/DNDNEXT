import { c33ProfileCandidate, c33SheetEquipmentCandidate, c33ProgressionReaderCandidate } from "./c33ProfileCandidate.js";
import { c33SharedProfileCandidate } from "./c33SharedProfileCandidate.js";

// Separate disposable opt-in. Preserve newer canonical hosts when their
// equipment or progression experiments are enabled.
export const c33InventorySharedProfileCandidate = (() => {
  try {
    return c33ProfileCandidate && c33SharedProfileCandidate &&
      !c33SheetEquipmentCandidate && !c33ProgressionReaderCandidate &&
      process.env.NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE === "disposable";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
})();
