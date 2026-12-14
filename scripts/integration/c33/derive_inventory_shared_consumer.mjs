// Preserve the accepted shared composition; add only a bounded Inventory
// consumer mode. Existing fixture mode retains its original source behavior.
import assert from "node:assert/strict";
const npcEdits=[
  [
    "({ scope, npc, isAdmin = false,",
    "({ scope, npc, inventoryPreview = false, isAdmin = false,"
  ],
  [
    "    setActiveView(normalizePanelView(initialView));\n  }, [npcId, initialView]);",
    "    const next = normalizePanelView(initialView);\n    setActiveView(inventoryPreview && ![\"profile\", \"sheet\", \"shop\"].includes(next) ? \"profile\" : next);\n  }, [npcId, initialView, inventoryPreview]);"
  ],
  [
    "    const normalized = normalizePanelView(nextView);\n    setActiveView(normalized);",
    "    const requested = normalizePanelView(nextView);\n    const normalized = inventoryPreview && ![\"profile\", \"sheet\", \"shop\"].includes(requested) ? \"profile\" : requested;\n    setActiveView(normalized);"
  ],
  [
    "  }, [setInteractionView]);",
    "  }, [setInteractionView, inventoryPreview]);"
  ],
  [
    "async function loadTransferTargets() {\n      if (!inventoryAccess.checked)",
    "async function loadTransferTargets() {\n      if (inventoryPreview || !inventoryAccess.checked)"
  ],
  [
    "  }, [inventoryAccess.checked]);",
    "  }, [inventoryAccess.checked, inventoryPreview]);"
  ],
  [
    "const canChangePortrait = !!isAdmin || !!inventoryAccess.canEdit;",
    "const canChangePortrait = !inventoryPreview && (!!isAdmin || !!inventoryAccess.canEdit);"
  ],
  [
    "if (!scope.isCurrent() || !patch || typeof patch !== \"object\")",
    "if (inventoryPreview || !scope.isCurrent() || !patch || typeof patch !== \"object\")"
  ],
  [
    "if (!scope.isCurrent() || !isAdmin || !sheet || !npcId || !key || key === \"secret\")",
    "if (inventoryPreview || !scope.isCurrent() || !isAdmin || !sheet || !npcId || !key || key === \"secret\")"
  ],
  [
    "async function toggleEquipped(rowId, nextVal) {\n    if (!scope.isCurrent()",
    "async function toggleEquipped(rowId, nextVal) {\n    if (inventoryPreview || !scope.isCurrent()"
  ],
  [
    "async function assignEquipSlot(rowId, nextSlot) {\n    if (!scope.isCurrent()",
    "async function assignEquipSlot(rowId, nextSlot) {\n    if (inventoryPreview || !scope.isCurrent()"
  ],
  [
    "if (!scope.isCurrent() || !npcId || action?.kind !== \"feature-toggle\"",
    "if (inventoryPreview || !scope.isCurrent() || !npcId || action?.kind !== \"feature-toggle\""
  ],
  [
    "  }, [npcId]);\n\n  function parseTargetKey",
    "  }, [npcId, inventoryPreview]);\n\n  function parseTargetKey"
  ],
  [
    "async function transferInventoryItem(rowId, targetKey) {\n    if (!scope.isCurrent()",
    "async function transferInventoryItem(rowId, targetKey) {\n    if (inventoryPreview || !scope.isCurrent()"
  ],
  [
    "disabled={!sheet || revealBusyKey === entry.key}",
    "disabled={inventoryPreview || !sheet || revealBusyKey === entry.key}"
  ],
  [
    "canManage={inventoryAccess.canManage}",
    "canManage={!inventoryPreview && inventoryAccess.canManage}"
  ],
  [
    "canTransfer={inventoryAccess.canManage || isAdmin}",
    "canTransfer={!inventoryPreview && (inventoryAccess.canManage || isAdmin)}"
  ],
  [
    "onActionCommand={isAdmin || inventoryAccess.canEdit ? handleSheetActionCommand : null}",
    "onActionCommand={!inventoryPreview && (isAdmin || inventoryAccess.canEdit) ? handleSheetActionCommand : null}"
  ],
  [
    "            <button type=\"button\" className=\"btn btn-sm btn-outline-light\" onClick={() => onClose?.()} aria-label=\"Close\" title=\"Close\">✕</button>",
    "            {!inventoryPreview && <button type=\"button\" className=\"btn btn-sm btn-outline-light\" onClick={() => onClose?.()} aria-label=\"Close\" title=\"Close\">✕</button>}"
  ],
  [
    "      <PortraitPickerModal\n",
    "      {!inventoryPreview && <PortraitPickerModal\n"
  ],
  [
    "        onSelected={handlePortraitSelected}\n      />",
    "        onSelected={handlePortraitSelected}\n      />}"
  ]
];
const interactionEdits=[
  [
    "function ScopedInteractionPanel({ scope, initialView",
    "function ScopedInteractionPanel({ scope, inventoryPreview = false, initialView"
  ],
  [
    "    () => buildCharacterInteractionTabs({ hasCraftCapability, hasShopCapability, hasAccountCapability }),\n    [hasAccountCapability, hasCraftCapability, hasShopCapability]",
    "    () => buildCharacterInteractionTabs({ hasCraftCapability, hasShopCapability, hasAccountCapability })\n      .filter(view => !inventoryPreview || [\"profile\", \"sheet\", \"shop\"].includes(view)),\n    [hasAccountCapability, hasCraftCapability, hasShopCapability, inventoryPreview]"
  ],
  [
    "    ...props,\n    scope,\n    isAdmin: effectiveIsAdmin,",
    "    ...props,\n    scope,\n    inventoryPreview,\n    isAdmin: effectiveIsAdmin,"
  ],
  [
    "export default function C33CharacterInteractionCandidate({character=null,npc=null,...props})",
    "export default function C33CharacterInteractionCandidate({character=null,npc=null,inventoryPreview=false,expectedActorId=null,...props})"
  ],
  [
    "  if(!actor||!id)return null;\n  return React.createElement(SelectedInteraction,{...props,key:actor.epoch+\":\"+id,actor,id,actorRef,tokenRef});",
    "  if(!actor||!id||(inventoryPreview&&actor.id!==expectedActorId))return null;\n  return React.createElement(SelectedInteraction,{...props,inventoryPreview,key:actor.epoch+\":\"+id,actor,id,actorRef,tokenRef});"
  ],
  [
    "    React.createElement(\"button\",{type:\"button\",onClick:props.onClose},\"Close\"));",
    "    props.inventoryPreview?null:React.createElement(\"button\",{type:\"button\",onClick:props.onClose},\"Close\"));"
  ]
];
function apply(source,edits){return edits.reduce((s,[a,b])=>{assert.equal(s.split(a).length,2,"Inventory preview anchor drift: "+a);return s.replace(a,b);},source);}
export function deriveInventorySharedConsumer(npc,interaction){return [apply(npc,npcEdits),apply(interaction,interactionEdits)];}
