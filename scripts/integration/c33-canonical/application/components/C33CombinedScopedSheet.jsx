import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import CharacterSheet5e from "./CharacterSheet5e";
import CharacterSheetEnhancements from "./CharacterSheetEnhancements";
import CharacterAstralTrancePanel from "./CharacterAstralTrancePanel";
import CharacterPrimalCompanionPanel from "./CharacterPrimalCompanionPanel";
import CharacterSpeciesRestProficiencyPanel from "./CharacterSpeciesRestProficiencyPanel";
import { CharacterSheetPrintRefusal } from "../utils/c33ManagerWrite";
import { C33PrintRefusal, PRINT_EXPIRED, PRINT_CHANGED, printFingerprint, verifyC33ScopedPrint } from "../utils/c33ScopedPrint.mjs";
import { projectCharacterSheetRuntimeProficiencies } from "../utils/characterRuntimeProficiencies";
import { buildPrintableCharacterSheetModel } from "../utils/printableCharacterSheet";
import { buildOfficialCharacterSheetPdf, safeOfficialSheetFilename } from "../utils/officialCharacterSheetPdf";
import {
  authoritativeEffectsRevision,
  characterIdFromEffectsKey,
  loadAuthoritativeEquipmentEffects,
  mergeAuthoritativeEquipmentEffects,
} from "../utils/authoritativeEquipmentEffects";

function deepClone(obj) {
  try {
    return structuredClone(obj ?? {});
  } catch {
    return JSON.parse(JSON.stringify(obj ?? {}));
  }
}

/**
 * CharacterSheetPanel
 *
 * Supports both:
 *  - Uncontrolled draft/editMode (default)
 *  - Controlled draft/editMode (when a parent needs to render/edit parts of the sheet elsewhere)
 *
 * Numeric equipment effects are loaded from the shared server resolver when
 * effectsKey contains a character UUID. Existing locally parsed item effects
 * remain the graceful fallback and continue to supply presentation-only text,
 * reminders, warnings, and Advantage/Disadvantage hints.
 */
export default function C33CombinedScopedSheet({
  printScope,
  printSourceProfile,
  sheet,
  characterName,
  nameRight = null,
  metaLine = null,
  profileHref = null,
  profileText = "Profile",
  onOpenProfile = null,
  inventoryHref = null,
  storeHref = null,
  onOpenStore = null,
  storeText = "Store",
  inventoryText = "Inventory",
  editable = false,
  canSave = false,
  onSave,
  onRoll,

  // Optional hard-delete action (usually admin-only, and typically shown only in edit mode)
  onDelete = null,
  deleteDisabled = false,
  deleteTitle = "Delete this character",

  // Optional dirty flag (when parent edits non-sheet fields under the same edit toggle)
  extraDirty = false,

  // Optional controlled state
  draft: controlledDraft,
  setDraft: setControlledDraft,
  editMode: controlledEditMode,
  setEditMode: setControlledEditMode,

  // Display-only overlays (NOT saved into sheet JSON)
  itemBonuses = null,
  scopedEquipmentSnapshot = undefined,
  equipmentOverride = null,
  equipmentBreakdown = null,
  effectsKey = null,
  inventoryItems = null,
  spellActions = null,
  featureRows = null,
  actionsLoading = false,
  onActionCommand = null,
  actionBusyKey = "",

  // Optional print-only presentation data already authorized and loaded by the owner page.
  authorizePrint = null,
  printAuthorityReady = true,
  printProfile = null,
  printNotes = null,

  // Optional map + location listing controls (saved outside the sheet JSON)
  mapVisible = null,
  onToggleMapVisible = null,
  mapToggleDisabled = false,
  mapToggleTitle = null,

  // Display-only location label shown in the header. This is separate from any
  // legacy "List at Location" toggle and is intended to reflect the selected
  // location from the NPC page dropdown.
  locationLabel = null,

  // Optional editable location control (typically provided by the NPCs page).
  // When editMode is on, this is rendered as a dropdown. When editMode is off,
  // the read-only locationLabel is shown instead.
  locationValue = null,
  locationOptions = null, // array: { id, name }
  onChangeLocation = null,
  locationDisabled = false,

  locationListed = null,
  onToggleLocationListed = null,
  locationToggleDisabled = false,
  locationToggleTitle = null,
}) {
  const sheetRootRef = useRef(null);
  const draftIsControlled = typeof setControlledDraft === "function";
  const editIsControlled = typeof setControlledEditMode === "function";

  const [internalDraft, setInternalDraft] = useState(() => deepClone(sheet || {}));
  const [internalEditMode, setInternalEditMode] = useState(false);

  const draft = draftIsControlled ? controlledDraft ?? {} : internalDraft;
  const setDraft = draftIsControlled ? setControlledDraft : setInternalDraft;

  const editMode = editIsControlled ? !!controlledEditMode : internalEditMode;
  const setEditMode = editIsControlled ? setControlledEditMode : setInternalEditMode;

  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");
  const [printBusy, setPrintBusy] = useState(false);
  const [printErr, setPrintErr] = useState("");
  const [authoritativeEffects, setAuthoritativeEffects] = useState(null);
  const characterId = useMemo(() => characterIdFromEffectsKey(effectsKey), [effectsKey]);

  useEffect(() => {
    let cancelled = false;

    if (scopedEquipmentSnapshot !== undefined || !characterId) {
      setAuthoritativeEffects(null);
      return undefined;
    }

    setAuthoritativeEffects(null);
    loadAuthoritativeEquipmentEffects(printScope.client, characterId)
      .then((result) => {
        if (!cancelled && printScope.isCurrent()) setAuthoritativeEffects(result);
      })
      .catch((error) => {
        if (cancelled) return;
        setAuthoritativeEffects(null);
        const code = String(error?.code || "");
        if (code !== "42501" && code !== "PGRST202") {
          console.warn("Authoritative equipment effects unavailable; using local display effects.", error);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [characterId, effectsKey, printScope, scopedEquipmentSnapshot]);

  const resolvedItemBonuses = useMemo(
    () => scopedEquipmentSnapshot !== undefined
      ? mergeAuthoritativeEquipmentEffects(null, scopedEquipmentSnapshot)
      : mergeAuthoritativeEquipmentEffects(itemBonuses, authoritativeEffects),
    [itemBonuses, authoritativeEffects, scopedEquipmentSnapshot]
  );
  const resolvedEffectsKey = `${String(effectsKey || "")}|authority:${authoritativeEffectsRevision(scopedEquipmentSnapshot !== undefined ? scopedEquipmentSnapshot : authoritativeEffects)}`;

  // Keep draft in sync when selection changes / sheet reloads.
  useEffect(() => {
    const next = deepClone(sheet || {});

    if (draftIsControlled) setControlledDraft(next);
    else setInternalDraft(next);

    if (editIsControlled) setControlledEditMode(false);
    else setInternalEditMode(false);

    setSaveErr("");
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet]);

  const sheetDirty = useMemo(() => {
    try {
      return JSON.stringify(draft || {}) !== JSON.stringify(sheet || {});
    } catch {
      return true;
    }
  }, [draft, sheet]);

  const dirty = sheetDirty || !!extraDirty;
  const runtimeDisplayDraft = useMemo(
    () => editMode ? (draft || {}) : projectCharacterSheetRuntimeProficiencies(draft || {}),
    [draft, editMode]
  );

  const saveState = saving ? "Saving…" : dirty ? "Unsaved" : "Saved";

  // Keep the original model and official renderer. Capture the current render's
  // inputs and refuse stale attempts, including view unmounts during generation.
  const printInput = {
    sheet: runtimeDisplayDraft || {},
    profile: printProfile || {},
    itemBonuses: resolvedItemBonuses,
    inventoryItems: inventoryItems || [],
    spellActions: spellActions || [],
    featureRows: featureRows || [],
    notes: printNotes || [],
    locationLabel: locationLabel || "",
    equipmentBreakdown: equipmentBreakdown || [],
  };
  const inputFingerprint = printFingerprint([printInput, sheet, draft, printSourceProfile]);
  const currentInput = useRef(inputFingerprint);
  const mounted = useRef(false);
  const pendingPrint = useRef(null);
  useLayoutEffect(() => { currentInput.current = inputFingerprint; }, [inputFingerprint]);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const pending = pendingPrint.current;
      pendingPrint.current = null;
      try { pending?.close(); } catch {}
    };
  }, []);

  async function openOfficialPrintableSheet() {
    if (typeof window === "undefined" || pendingPrint.current || printBusy) return;
    setPrintErr("");
    if (!printAuthorityReady || !printScope?.isCurrent?.()) { setPrintErr(PRINT_EXPIRED); return; }
    const previewWindow = window.open("", "_blank");
    if (!previewWindow) {
      setPrintErr("The browser blocked the printable character sheet. Allow pop-ups for this site and try again.");
      return;
    }
    pendingPrint.current = previewWindow;
    setPrintBusy(true);
    const isCurrent = () => mounted.current && pendingPrint.current === previewWindow &&
      !previewWindow.closed && printScope.isCurrent();
    const authorize = async () => {
      if (authorizePrint) await authorizePrint();
      await verifyC33ScopedPrint(printScope, { profile: printSourceProfile, sheet, draft, isCurrent });
      if (!isCurrent()) throw new C33PrintRefusal(PRINT_EXPIRED);
      if (currentInput.current !== inputFingerprint) throw new C33PrintRefusal(PRINT_CHANGED);
    };
    try {
      previewWindow.document.write(`<!doctype html><html><head><title>Preparing character sheet…</title></head><body style="font-family:system-ui;background:#111;color:#eee;padding:24px"><h2 style="margin:0 0 8px">Preparing official character sheet…</h2><p style="margin:0;color:#bbb">DNDNext is placing the current character data into the three-page D&D character sheet.</p></body></html>`);
      previewWindow.document.close();
      await authorize();
      const model = buildPrintableCharacterSheetModel(printInput);
      const pdfBytes = await buildOfficialCharacterSheetPdf({ model });
      await authorize();
      if (!isCurrent() || currentInput.current !== inputFingerprint) throw new C33PrintRefusal(PRINT_EXPIRED);
      // No await between the final scope check and object URL creation.
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const objectUrl = URL.createObjectURL(blob);
      try {
        previewWindow.location.replace(objectUrl);
        previewWindow.document.title = safeOfficialSheetFilename(model.profile?.name);
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        throw error;
      }
      pendingPrint.current = null;
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5 * 60 * 1000);
    } catch (error) {
      if (!(error instanceof C33PrintRefusal) && !(error instanceof CharacterSheetPrintRefusal)) console.error("Printable official character sheet failed", error);
      try { previewWindow.close(); } catch {}
      if (mounted.current) setPrintErr(error?.message || "Could not generate the official printable character sheet.");
    } finally {
      if (pendingPrint.current === previewWindow) pendingPrint.current = null;
      if (mounted.current) setPrintBusy(false);
    }
  }

  async function toggleEditOrSave() {
    if (!editable) return;

    // entering edit mode
    if (!editMode) {
      setEditMode(true);
      return;
    }

    // leaving edit mode: save if dirty
    if (!canSave || !onSave) {
      setEditMode(false);
      return;
    }

    if (!dirty) {
      setEditMode(false);
      return;
    }

    setSaving(true);
    setSaveErr("");
    try {
      await onSave(draft || {});
      setEditMode(false);
    } catch (e) {
      setSaveErr(String(e?.message || e || "Failed to save sheet."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div ref={sheetRootRef} className={`csheet ${editMode ? "csheet--edit" : "csheet--view"}`}>
      <div className="csheet-head">
        <div className="csheet-title">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <div className="csheet-name">{characterName || "Character"}</div>
            {nameRight ? <div className="ms-auto">{nameRight}</div> : null}
          </div>
          {metaLine ? <div className="csheet-meta">{metaLine}</div> : null}
        </div>

        <div className="csheet-actions">
          {typeof onOpenStore === "function" ? (
            <button
              type="button"
              className="btn btn-sm me-2"
              onClick={onOpenStore}
              title="Open this character's storefront"
              style={{ backgroundColor: "#12c6ff", border: "0", color: "#001019" }}
            >
              {storeText}
            </button>
          ) : storeHref ? (
            <a
              className="btn btn-sm me-2"
              href={storeHref}
              target="_blank"
              rel="noreferrer"
              title="Open this character's storefront"
              style={{ backgroundColor: "#12c6ff", border: "0", color: "#001019" }}
            >
              {storeText}
            </a>
          ) : null}

          {inventoryHref ? (
            <a
              className="btn btn-sm btn-outline-light me-2"
              href={inventoryHref}
              target="_blank"
              rel="noreferrer"
              title="Open this character's inventory"
            >
              {inventoryText}
            </a>
          ) : null}

          {typeof onOpenProfile === "function" ? (
            <button
              type="button"
              className="btn btn-sm btn-outline-info me-2"
              onClick={onOpenProfile}
              title="Open this character profile"
            >
              {profileText}
            </button>
          ) : profileHref ? (
            <a
              className="btn btn-sm btn-outline-info me-2"
              href={profileHref}
              title="Open this character profile"
            >
              {profileText}
            </a>
          ) : null}

          {typeof onToggleMapVisible === "function" && mapVisible !== null ? (
            <button
              type="button"
              className={`btn btn-sm me-2 ${mapVisible ? "btn-outline-warning" : "btn-warning"}`}
              onClick={onToggleMapVisible}
              disabled={!!mapToggleDisabled || saving}
              title={mapToggleTitle || (mapVisible ? "Hide this character from the map" : "Show this character on the map")}
              style={mapVisible ? undefined : { color: "#1a1200" }}
            >
              {mapVisible ? "Hide from Map" : "Add to Map"}
            </button>
          ) : null}

          {locationLabel !== null ? (
            editMode && typeof onChangeLocation === "function" && Array.isArray(locationOptions) ? (
              <select
                className="form-select form-select-sm me-2"
                style={{ minWidth: 220, maxWidth: 260 }}
                value={locationValue || ""}
                disabled={!!locationDisabled || saving}
                onChange={(e) => onChangeLocation(e.target.value || null)}
                title="Set current location (characters listed at a location are off-map until you toggle On Map)"
              >
                <option value="">Not listed</option>
                {locationOptions.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            ) : (
              <div
                className="me-2 px-2 py-1 rounded"
                title="Current location listing"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  color: "rgba(255,255,255,0.90)",
                  fontSize: 12,
                  lineHeight: "18px",
                  maxWidth: 260,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {locationLabel}
              </div>
            )
          ) : null}

          {typeof onToggleLocationListed === "function" && locationListed !== null ? (
            <button
              type="button"
              className={`btn btn-sm me-2 ${locationListed ? "btn-outline-warning" : "btn-warning"}`}
              onClick={onToggleLocationListed}
              disabled={!!locationToggleDisabled || saving}
              title={locationToggleTitle || (locationListed ? "Remove this character from the location roster" : "List this character at their selected location")}
              style={locationListed ? undefined : { color: "#1a1200" }}
            >
              {locationListed ? "Not listed" : "List at Location"}
            </button>
          ) : null}

          <button
            type="button"
            className="btn btn-sm btn-outline-light me-2"
            onClick={openOfficialPrintableSheet}
            disabled={!printAuthorityReady || !!actionsLoading || printBusy}
            title={!printAuthorityReady ? "Waiting for authorized print data. Refresh the Profile if it remains unavailable." :
              actionsLoading ? "Loading character features and inventory…" : "Generate the official three-page character sheet for printing"}
          >
            {printBusy ? "Preparing…" : "Print Sheet"}
          </button>

          <span className={`csheet-save-pill ${dirty ? "dirty" : ""}`}>{saveState}</span>
          {editable ? (
            <button className="btn btn-sm btn-outline-light ms-2" onClick={toggleEditOrSave} disabled={saving}>
              {editMode ? "Done" : "Edit"}
            </button>
          ) : null}
          {editMode && typeof onDelete === "function" ? (
            <button
              type="button"
              className="btn btn-sm btn-outline-danger ms-2"
              onClick={onDelete}
              disabled={!!deleteDisabled || saving}
              title={deleteTitle}
            >
              Delete
            </button>
          ) : null}
        </div>
      </div>

      {saveErr ? <div className="alert alert-danger py-2 m-2">{saveErr}</div> : null}
      {printErr ? <div className="alert alert-danger py-2 m-2">{printErr}</div> : null}
      <CharacterAstralTrancePanel characterId={characterId} sheet={draft || {}} onSheetUpdated={(nextSheet) => nextSheet ? setDraft(deepClone(nextSheet)) : null} />
      <CharacterSpeciesRestProficiencyPanel characterId={characterId} sheet={draft || {}} onSheetUpdated={(nextSheet) => nextSheet ? setDraft(deepClone(nextSheet)) : null} />
      <CharacterPrimalCompanionPanel characterId={characterId} sheet={draft || {}} onSheetUpdated={(nextSheet) => nextSheet ? setDraft(deepClone(nextSheet)) : null} />

      <CharacterSheet5e
        sheet={runtimeDisplayDraft}
        onChange={setDraft}
        editable={editMode && editable}
        onRoll={onRoll}
        itemBonuses={resolvedItemBonuses}
        equipmentOverride={equipmentOverride}
        equipmentBreakdown={equipmentBreakdown}
        effectsKey={resolvedEffectsKey}
        inventoryItems={inventoryItems || []}
        spellActions={spellActions || []}
        featureRows={featureRows || []}
        actionsLoading={actionsLoading}
        onActionCommand={onActionCommand}
        actionBusyKey={actionBusyKey}
      />
      <CharacterSheetEnhancements rootRef={sheetRootRef} sheet={draft || {}} featureRows={featureRows || []} onSheetUpdated={(nextSheet) => nextSheet ? setDraft(deepClone(nextSheet)) : null} />

    </div>
  );
}
