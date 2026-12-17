// Add only the opt-in Inventory Class branch to the accepted interaction derivation.
import assert from "node:assert/strict";
const edits=[
  [
    "import { CharacterInteractionContext } from \"./CharacterInteractionContext\";",
    "import { CharacterInteractionContext } from \"./CharacterInteractionContext\";\nimport { c33InventorySharedClassCandidate } from \"../../utils/c33InventorySharedProfileCandidate\";\nimport { readScopedInventoryClass, useInventoryClassCapability } from \"./C33InventoryClassMount\";\nimport C33ReadOnlyClassView from \"../C33ReadOnlyClassView\";"
  ],
  [
    "shellClassName = \"\", children = null })",
    "shellClassName = \"\", children = null, hideClose = false })"
  ],
  [
    "          React.createElement(\n            \"button\",\n            { type: \"button\", className: \"btn btn-sm btn-outline-light\", onClick: () => onClose?.(), \"aria-label\": \"Close\", title: \"Close\" },",
    "          hideClose ? null : React.createElement(\n            \"button\",\n            { type: \"button\", className: \"btn btn-sm btn-outline-light\", onClick: () => onClose?.(), \"aria-label\": \"Close\", title: \"Close\" },"
  ],
  [
    "  const hasAccountCapability = Boolean(accountContent);",
    "  const hasAccountCapability = Boolean(accountContent);\n  const classDisplay = useInventoryClassCapability(scope, inventoryPreview && c33InventorySharedClassCandidate);"
  ],
  [
    ".filter(view => !inventoryPreview || [\"profile\", \"sheet\", \"shop\"].includes(view)),\n    [hasAccountCapability, hasCraftCapability, hasShopCapability, inventoryPreview]",
    ".filter(view => !inventoryPreview || [\"profile\", \"sheet\", \"shop\"].includes(view) || (view === \"class\" && classDisplay)),\n    [hasAccountCapability, hasCraftCapability, hasShopCapability, inventoryPreview, classDisplay]"
  ],
  [
    "  const [interactionView, setInteractionView] = React.useState(() => safeInitialView);",
    "  const [interactionView, setInteractionView] = React.useState(() => safeInitialView);\n  const visibleView = inventoryPreview && !interactionTabs.includes(interactionView) ? \"profile\" : interactionView;"
  ],
  [
    "    activeView: interactionView,\n    onSelectView: setSafeInteractionView,\n  }), [interactionTabs, interactionView, setSafeInteractionView]);",
    "    activeView: visibleView,\n    onSelectView: setSafeInteractionView,\n  }), [interactionTabs, visibleView, setSafeInteractionView]);"
  ],
  [
    "  if (interactionView === \"class\") {",
    "  if (visibleView === \"class\" && inventoryPreview) {\n    // This branch never mounts the writable workspace, or uses its manager context.\n    return React.createElement(CharacterWidePanelShell, {\n      character: panelCharacter, renderTabs: renderInteractionTabs,\n      shellClassName: \"character-class-shell\", hideClose: true,\n    }, React.createElement(C33ReadOnlyClassView, {\n      client: supabase, actorId: scope.actorId, characterId: panelCharacterId,\n      scope, readScopedDisplay: readScopedInventoryClass,\n    }));\n  }\n  if (visibleView === \"class\") {"
  ],
  [
    "      activeView: interactionView,\n      renderTabs: renderInteractionTabs,",
    "      activeView: visibleView,\n      renderTabs: renderInteractionTabs,"
  ],
  [
    "    initialView: interactionView,\n    interactionView,",
    "    initialView: visibleView,\n    interactionView: visibleView,"
  ]
];
export function deriveInventoryClassMount(source) {
  return edits.reduce((s,[a,b])=>{
    assert.equal(s.split(a).length,2,"Inventory Class mount anchor drift: "+a);
    return s.replace(a,b);
  },source);
}
