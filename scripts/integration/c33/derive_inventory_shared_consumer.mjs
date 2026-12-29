// Preserve the accepted shared composition; add only a bounded Inventory
// consumer mode. Existing fixture mode retains its original source behavior.
import assert from "node:assert/strict";
const npcEdits=[
  ["import CreatorBackstoryPanel from \"./CreatorBackstoryPanel\";","import CreatorBackstoryPanel from \"./CreatorBackstoryPanel\";\nimport { readC33Profile } from \"../utils/c33ManagerWrite\";\nimport { supabase as inventoryAuthClient } from \"../utils/supabaseClient\";"],
  ["const MerchantPanel = dynamic(() => import(\"./MerchantPanel\"), { ssr: false });","const MerchantPanel = dynamic(() => import(\"./MerchantPanel\"), { ssr: false });\n\n// Inventory preview only. Reuse the canonical signed narrative reader,\n// not the GM dossier or raw character/sheet narrative. The parent remounts\n// this subtree on selected character, account or scope-generation changes.\nfunction InventoryEditorNarrative({ scope }) {\n  const [rows, setRows] = useState(null);\n  useEffect(() => {\n    let active = true;\n    const current = () => active && scope.isCurrent() === true;\n    setRows(null);\n    void (async () => {\n      try {\n        const snapshot = await readC33Profile(inventoryAuthClient, scope.actorId, scope.profile.id, current);\n        if (!current() || !snapshot?.capabilities.canEdit || !snapshot.editorNarrative ||\n            snapshot.roleCapabilities.isGameManager || snapshot.dossier ||\n            snapshot.editorNarrative.id !== scope.profile.id ||\n            JSON.stringify(snapshot.sheet) !== JSON.stringify(scope.sheet)) return;\n        // Repeat the selected token-bound scope check after canonical read.\n        const fresh = await scope.recheck();\n        if (!current() || !fresh || fresh.isAdmin ||\n            fresh.profile?.id !== scope.profile.id || !fresh.sheet ||\n            JSON.stringify(fresh.sheet) !== JSON.stringify(scope.sheet)) return;\n        const allowed = [\"background\", \"motivation\", \"quirk\", \"mannerism\", \"voice\"];\n        setRows(allowed.flatMap(key => typeof snapshot.editorNarrative[key] === \"string\" &&\n          snapshot.editorNarrative[key] ? [[key, snapshot.editorNarrative[key]]] : []));\n      } catch { /* No private output on a failed or expired read. */ }\n    })();\n    return () => { active = false; };\n  }, [scope]);\n  if (!scope.isCurrent() || !rows?.length) return null;\n  return <section className=\"npc-card\" style={{ gridColumn: \"1 / -1\" }} aria-label=\"Editor narrative\">\n    <h3 className=\"h6\">Editor narrative</h3>\n    <dl className=\"mb-0\">{rows.map(([key, value]) => <div key={key}>\n      <dt className=\"text-capitalize\">{key}</dt><dd style={{ whiteSpace: \"pre-wrap\" }}>{value}</dd>\n    </div>)}</dl>\n  </section>;\n}"],
  ["          {renderLoreCard()}\n          <CreatorBackstoryPanel key={npcId} characterId={npcId} />","          {renderLoreCard()}\n          {inventoryPreview && !isAdmin && scope.sheet && <InventoryEditorNarrative scope={scope} />}\n          <CreatorBackstoryPanel key={npcId} characterId={npcId} />"],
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
// Subsequent Inventory-only editor print parity; preserve the earlier edits.
npcEdits.push(
  ["import { readC33Profile } from \"../utils/c33ManagerWrite\";","import { readC33Profile, CharacterSheetPrintRefusal } from \"../utils/c33ManagerWrite\";\nimport { PRINT_EXPIRED, PRINT_CHANGED, printFingerprint } from \"../utils/c33ScopedPrint.mjs\";"],
  ["// Inventory preview only. Reuse the canonical signed narrative reader,\n// not the GM dossier or raw character/sheet narrative. The parent remounts\n// this subtree on selected character, account or scope-generation changes.\nfunction InventoryEditorNarrative({ scope }) {\n  const [rows, setRows] = useState(null);\n  useEffect(() => {\n    let active = true;\n    const current = () => active && scope.isCurrent() === true;\n    setRows(null);\n    void (async () => {\n      try {\n        const snapshot = await readC33Profile(inventoryAuthClient, scope.actorId, scope.profile.id, current);\n        if (!current() || !snapshot?.capabilities.canEdit || !snapshot.editorNarrative ||\n            snapshot.roleCapabilities.isGameManager || snapshot.dossier ||\n            snapshot.editorNarrative.id !== scope.profile.id ||\n            JSON.stringify(snapshot.sheet) !== JSON.stringify(scope.sheet)) return;\n        // Repeat the selected token-bound scope check after canonical read.\n        const fresh = await scope.recheck();\n        if (!current() || !fresh || fresh.isAdmin ||\n            fresh.profile?.id !== scope.profile.id || !fresh.sheet ||\n            JSON.stringify(fresh.sheet) !== JSON.stringify(scope.sheet)) return;\n        const allowed = [\"background\", \"motivation\", \"quirk\", \"mannerism\", \"voice\"];\n        setRows(allowed.flatMap(key => typeof snapshot.editorNarrative[key] === \"string\" &&\n          snapshot.editorNarrative[key] ? [[key, snapshot.editorNarrative[key]]] : []));\n      } catch { /* No private output on a failed or expired read. */ }\n    })();\n    return () => { active = false; };\n  }, [scope]);\n  if (!scope.isCurrent() || !rows?.length) return null;\n  return <section className=\"npc-card\" style={{ gridColumn: \"1 / -1\" }} aria-label=\"Editor narrative\">\n    <h3 className=\"h6\">Editor narrative</h3>\n    <dl className=\"mb-0\">{rows.map(([key, value]) => <div key={key}>\n      <dt className=\"text-capitalize\">{key}</dt><dd style={{ whiteSpace: \"pre-wrap\" }}>{value}</dd>\n    </div>)}</dl>\n  </section>;\n}","// Inventory preview only. Use the same canonical signed reader for the\n// visible narrative and both print authorization checks. Neither a public\n// clue nor raw Sheet narrative can be promoted to the private editor data.\nasync function readInventoryEditorRows(scope, current) {\n  const snapshot = await readC33Profile(inventoryAuthClient, scope.actorId, scope.profile.id, current);\n  if (!current() || !snapshot?.capabilities.canEdit || !snapshot.editorNarrative ||\n      snapshot.roleCapabilities.isGameManager || snapshot.dossier ||\n      snapshot.editorNarrative.id !== scope.profile.id ||\n      JSON.stringify(snapshot.sheet) !== JSON.stringify(scope.sheet)) return null;\n  const fresh = await scope.recheck();\n  if (!current() || !fresh || fresh.isAdmin ||\n      fresh.profile?.id !== scope.profile.id || !fresh.sheet ||\n      JSON.stringify(fresh.sheet) !== JSON.stringify(scope.sheet)) return null;\n  const allowed = [\"background\", \"motivation\", \"quirk\", \"mannerism\", \"voice\"];\n  return allowed.flatMap(key => typeof snapshot.editorNarrative[key] === \"string\" &&\n    snapshot.editorNarrative[key] ? [[key, snapshot.editorNarrative[key]]] : []);\n}\n\n// The selected scope generation owns the read, including when Profile is\n// replaced by Sheet. A denied or pending read is not an empty authorization.\nfunction useInventoryEditorRows(scope, enabled) {\n  const [result, setResult] = useState(null);\n  useEffect(() => {\n    let active = true;\n    const current = () => active && scope.isCurrent() === true;\n    setResult(null);\n    if (enabled) void (async () => {\n      try {\n        const rows = await readInventoryEditorRows(scope, current);\n        if (current() && rows !== null) setResult({ scope, rows });\n      } catch { /* Fail closed on an expired or failed read. */ }\n    })();\n    return () => { active = false; };\n  }, [scope, enabled]);\n  return enabled && result?.scope === scope && scope.isCurrent() ? result.rows : null;\n}\n\nfunction InventoryEditorNarrative({ rows }) {\n  if (!rows?.length) return null;\n  return <section className=\"npc-card\" style={{ gridColumn: \"1 / -1\" }} aria-label=\"Editor narrative\">\n    <h3 className=\"h6\">Editor narrative</h3>\n    <dl className=\"mb-0\">{rows.map(([key, value]) => <div key={key}>\n      <dt className=\"text-capitalize\">{key}</dt><dd style={{ whiteSpace: \"pre-wrap\" }}>{value}</dd>\n    </div>)}</dl>\n  </section>;\n}"],
  ["  const npcId = npc?.id || null;","  const npcId = npc?.id || null;\n  const editorPreview = inventoryPreview && !isAdmin && !!scope.sheet;\n  const editorRows = useInventoryEditorRows(scope, editorPreview);"],
  ["  const printableProfile = {","  const editorPrintNarrative = editorRows === null ? null : Object.fromEntries(editorRows);\n  // The existing Sheet calls authorizePrint before rendering and before\n  // releasing bytes, in addition to its original scope/fingerprint checks.\n  const authorizeEditorPrint = async () => {\n    if (editorRows === null || !scope.isCurrent())\n      throw new CharacterSheetPrintRefusal(PRINT_EXPIRED);\n    let fresh;\n    try {\n      fresh = await readInventoryEditorRows(scope, () => scope.isCurrent() === true);\n    } catch {\n      throw new CharacterSheetPrintRefusal(PRINT_EXPIRED);\n    }\n    if (fresh === null || !scope.isCurrent())\n      throw new CharacterSheetPrintRefusal(PRINT_EXPIRED);\n    if (printFingerprint(fresh) !== printFingerprint(editorRows))\n      throw new CharacterSheetPrintRefusal(PRINT_CHANGED);\n  };\n  const printableProfile = {"],
  ["    portraitUrl: portrait.url || \"\",\n  };","    portraitUrl: portrait.url || \"\",\n    ...(editorPreview && editorPrintNarrative !== null ? {\n      backgroundNarrative: editorPrintNarrative.background,\n      motivation: editorPrintNarrative.motivation,\n      quirk: editorPrintNarrative.quirk,\n      mannerism: editorPrintNarrative.mannerism,\n      voice: editorPrintNarrative.voice,\n      secret: \"\",\n    } : {}),\n  };"],
  ["                  printProfile={printableProfile}\n                  printScope={scope}","                  printProfile={printableProfile}\n                  authorizePrint={editorPreview ? authorizeEditorPrint : null}\n                  printScope={scope}"],
  ["          {inventoryPreview && !isAdmin && scope.sheet && <InventoryEditorNarrative scope={scope} />}","          {editorPreview && <InventoryEditorNarrative rows={editorRows} />}"]
);
// Inventory-only canonical discovered-intel consumer; no full Class tab.
npcEdits.push(
  ["import CreatorBackstoryPanel from \"./CreatorBackstoryPanel\";","import CreatorBackstoryPanel from \"./CreatorBackstoryPanel\";\nimport DiscoveredProgressionIntel from \"./c34/DiscoveredProgressionIntel\";"],
  ["          {editorPreview && <InventoryEditorNarrative rows={editorRows} />}\n          <CreatorBackstoryPanel key={npcId} characterId={npcId} />","          {editorPreview && <InventoryEditorNarrative rows={editorRows} />}\n          <CreatorBackstoryPanel key={npcId} characterId={npcId} />\n          {inventoryPreview && <DiscoveredProgressionIntel key={\"discoveries:\" + scope.ticket}\n            client={inventoryAuthClient} characterId={npcId} />}"]
);
// Explicit combined equipment consumer only.
npcEdits.push(
  ["import DiscoveredProgressionIntel from \"./c34/DiscoveredProgressionIntel\";","import DiscoveredProgressionIntel from \"./c34/DiscoveredProgressionIntel\";\nimport { c33InventorySharedEquipmentCandidate } from \"../utils/c33InventorySharedProfileCandidate\";\nimport { readC33SharedEquipmentSnapshot, verifyC33SharedEquipmentSnapshot } from \"../utils/c33SharedEquipmentSnapshot.mjs\";"],
  ["  const editorRows = useInventoryEditorRows(scope, editorPreview);","  const editorRows = useInventoryEditorRows(scope, editorPreview);\n  const strictEquipment = inventoryPreview && c33InventorySharedEquipmentCandidate;\n  const [equipmentResult, setEquipmentResult] = useState(null);\n  useEffect(() => {\n    let active = true;\n    setEquipmentResult(null);\n    if (strictEquipment && scope.sheet) void readC33SharedEquipmentSnapshot(scope).then(value => {\n      if (active && scope.isCurrent() && value) setEquipmentResult({ scope, value });\n    });\n    return () => { active = false; };\n  }, [scope, strictEquipment]);\n  const equipmentSnapshot = strictEquipment && equipmentResult?.scope === scope && scope.isCurrent()\n    ? equipmentResult.value : null;"],
  ["            ) : sheet ? (\n              <>\n                <CharacterSheetRollResult","            ) : sheet && strictEquipment && !equipmentSnapshot ? (\n              <p role=\"status\">Character equipment effects are unavailable for this Sheet.</p>\n            ) : sheet ? (\n              <>\n                <CharacterSheetRollResult"],
  ["                  authorizePrint={editorPreview ? authorizeEditorPrint : null}","                  authorizePrint={editorPreview || strictEquipment ? async () => {\n                    if (editorPreview) await authorizeEditorPrint();\n                    if (strictEquipment) await verifyC33SharedEquipmentSnapshot(scope, equipmentSnapshot);\n                  } : null}"],
  ["                  itemBonuses={equippedEffects}\n                  equipmentOverride={inventoryEquipmentText}\n                  equipmentBreakdown={equippedBreakdown}","                  itemBonuses={strictEquipment ? null : equippedEffects}\n                  scopedEquipmentSnapshot={strictEquipment ? equipmentSnapshot : undefined}\n                  equipmentOverride={inventoryEquipmentText}\n                  equipmentBreakdown={strictEquipment ? null : equippedBreakdown}"]
);
// Keep export unavailable until all independently authorized sources are ready.
npcEdits.push(
  ["                  printScope={scope}\n                  printSourceProfile={view}","                  printAuthorityReady={(!editorPreview || editorRows !== null) &&\n                    (!strictEquipment || equipmentSnapshot !== null)}\n                  printScope={scope}\n                  printSourceProfile={view}"]
);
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
