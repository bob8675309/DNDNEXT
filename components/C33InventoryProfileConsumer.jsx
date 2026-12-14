import { useState } from "react";
import C33NpcProfileHost from "./C33NpcProfileHost";
import C33SharedProfileHost from "./character/C33SharedProfileHost";
import { c33InventorySharedProfileCandidate } from "../utils/c33InventorySharedProfileCandidate";

// Canonical remains the default and is always recoverable. One surface at
// a time; the existing outer modal owns close/focus/route lifetime.
export default function C33InventoryProfileConsumer({ actorId, characterId }) {
  const [preview, setPreview] = useState(false);
  const shared = c33InventorySharedProfileCandidate && preview;
  return <>
    {c33InventorySharedProfileCandidate && <div className="p-2 border-bottom">
      <button type="button" className="btn btn-sm btn-outline-light" onClick={() => setPreview(value => !value)}>
        {shared ? "Return to canonical Profile" : "Open shared Profile preview"}
      </button>
      {shared && <span className="small text-muted ms-2">Local research: other character controls remain on the canonical surface.</span>}
    </div>}
    {shared ? <div data-testid="c33-inventory-shared-preview">
      <C33SharedProfileHost npc={{ id: characterId }} inventoryPreview expectedActorId={actorId} />
    </div> : <C33NpcProfileHost actorId={actorId} characterId={characterId} readOnlyShop />}
  </>;
}
