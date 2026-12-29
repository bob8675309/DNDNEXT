import { useEffect, useRef, useState } from "react";
import DiscoveredProgressionIntel from "./c34/DiscoveredProgressionIntel";
import MerchantPanel from "./MerchantPanel";
import CharacterSheetPanel from "./CharacterSheetPanel";
import C33ReadOnlyClassView from "./C33ReadOnlyClassView";
import CreatorBackstoryPanel from "./CreatorBackstoryPanel";
import { c33CommerceCandidate, c33ProgressionReaderCandidate, c33SheetEquipmentCandidate, c33StockWriterCandidate } from "../utils/c33ProfileCandidate";
import { inventoryActorClient } from "../utils/c33InventoryCommands.mjs";
import { mergeAuthoritativeEquipmentEffects } from "../utils/authoritativeEquipmentEffects";
import { supabase } from "../utils/supabaseClient";
import { CharacterSheetPrintRefusal, c33PrintProfile, readC33Profile, verifyC33Print } from "../utils/c33ManagerWrite";

export function useC33Actor(enabled = true) {
  const [actorId, setActorId] = useState(null);
  useEffect(() => {
    if (!enabled) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setActorId(session?.user?.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, [enabled]);
  return actorId;
}

// Selection and actor changes unmount the entire protected surface, including
// the Story editor and any print command bound to the old selection.
export default function C33NpcProfileHost({ actorId, characterId, onClose, revision, readOnlyShop }) {
  if (!actorId || !characterId) return null;
  return <SelectedProfile key={actorId + ":" + characterId} {...{ actorId, characterId, onClose, revision, readOnlyShop }} />;
}

function Narrative({ title, rows }) {
  const fields = Object.entries(rows || {}).filter(([, value]) => typeof value === "string" && value);
  if (!fields.length) return null;
  return (
    <section className="npc-card mb-2" aria-label={title}>
      <h3 className="h6">{title}</h3>
      <dl className="mb-0">
        {fields.map(([field, value]) => (
          <div key={field}><dt className="text-capitalize">{field}</dt><dd>{value}</dd></div>
        ))}
      </dl>
    </section>
  );
}

async function readEquipment(actorId, characterId, isCurrent) {
  const client = await inventoryActorClient(supabase, actorId, isCurrent);
  const { data, error } = await client.rpc("c33_sheet_equipment_effects_research_v1", {
    p_character_id: characterId,
  });
  return !error && data?.schemaVersion === 1 && Array.isArray(data.equippedItemIds) ? data : null;
}

function SelectedProfile({ actorId, characterId, onClose, revision, readOnlyShop }) {
  const generation = useRef(0);
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("profile");

  useEffect(() => {
    async function load() {
      const request = ++generation.current;
      const isCurrent = () => generation.current === request;
      setSnapshot(null);
      setLoading(true);
      try {
        const next = await readC33Profile(supabase, actorId, characterId, isCurrent);
        if (!isCurrent() || !next) return;
        let equipmentEffects = null;
        if (c33SheetEquipmentCandidate && next.sheet) {
          equipmentEffects = await readEquipment(actorId, characterId, isCurrent).catch(() => null);
          if (!isCurrent()) return;
          const current = await readC33Profile(supabase, actorId, characterId, isCurrent);
          if (!isCurrent() || !current) return;
          if (JSON.stringify(current.sheet) !== JSON.stringify(next.sheet)) equipmentEffects = null;
          setSnapshot({ ...current, equipmentEffects, request });
        } else {
          setSnapshot({ ...next, request });
        }
      } finally {
        if (isCurrent()) setLoading(false);
      }
    }
    function refresh() {
      if (document.visibilityState === "visible") void load().catch(() => {});
    }
    void load().catch(() => {});
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      generation.current++;
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [actorId, characterId, revision]);

  if (loading) return <p role="status">Loading character profile…</p>;
  if (!snapshot) return <p role="status">Requested character is unavailable.</p>;

  const { profile, dossier, sheet, editorNarrative, roleCapabilities, request } = snapshot;
  const { background, motivation, quirk, mannerism, voice, secret } = dossier || {};
  const editorFields = editorNarrative && Object.fromEntries(
    Object.entries(editorNarrative).filter(([field]) => field !== "id"),
  );
  const printProfile = c33PrintProfile(snapshot);

  const authorizePrint = async () => {
    const isCurrent = () => generation.current === request;
    if (c33SheetEquipmentCandidate) {
      if (!isCurrent()) throw new CharacterSheetPrintRefusal("Character Sheet print authorization expired.");
      const current = await readEquipment(actorId, characterId, isCurrent);
      if (!current || JSON.stringify(current) !== JSON.stringify(snapshot.equipmentEffects)) {
        throw new CharacterSheetPrintRefusal("Character equipment changed or is unavailable. Refresh before printing.");
      }
    }
    await verifyC33Print(supabase, { actorId, characterId, snapshot, isCurrent });
  };
  const hasShop = profile.kind === "merchant" && profile.storefront_enabled === true;

  return (
    <section className="npc-card p-3" aria-label="Canonical character profile">
      <header className="d-flex align-items-center justify-content-between gap-2">
        <h2 className="h5">{profile.name}</h2>
        {onClose && <button type="button" className="btn btn-sm btn-outline-light" onClick={onClose}>Close</button>}
      </header>
      <nav className="d-flex gap-2 mb-3" aria-label="Character views">
        <button type="button" className="btn btn-sm btn-outline-light" aria-pressed={view === "profile"} onClick={() => setView("profile")}>Profile</button>
        <button type="button" className="btn btn-sm btn-outline-light" aria-pressed={view === "sheet"} onClick={() => setView("sheet")}>Sheet &amp; Rolls</button>
        {c33ProgressionReaderCandidate ? <button type="button" className="btn btn-sm btn-outline-light"
          aria-pressed={view === "class"} onClick={() => setView("class")}>Class</button> : null}
      </nav>
      {view === "class" && c33ProgressionReaderCandidate ? (
        <C33ReadOnlyClassView key={`class:${request}`} client={supabase} actorId={actorId}
          characterId={characterId} revision={request} />
      ) : view === "shop" && hasShop ? (
        <MerchantPanel merchant={profile} isAdmin={!c33CommerceCandidate && !readOnlyShop && roleCapabilities.canManageCharacterInventory}
          readOnly={c33CommerceCandidate || readOnlyShop}
          commerceActor={c33CommerceCandidate ? actorId : null}
          commerceStockWriter={c33StockWriterCandidate}
          presentation="profile" onBackToProfile={() => setView("profile")} onClose={() => setView("profile")} />
      ) : view === "profile" || view === "shop" ? <>
        {hasShop && <button type="button" className="btn btn-sm btn-outline-light mb-2"
          onClick={() => setView("shop")}>Let me browse your wares.</button>}
        {profile.description && <p>{profile.description}</p>}
        <Narrative title="Known Lore" rows={profile.lore} />
        {dossier && <Narrative title="GM dossier" rows={{ background, motivation, quirk, mannerism, voice, secret }} />}
        {editorFields && <Narrative title="Editor narrative" rows={editorFields} />}
        <CreatorBackstoryPanel key={"story:" + request} characterId={characterId} />
        <DiscoveredProgressionIntel key={"discoveries:" + request} client={supabase} characterId={characterId} />
      </> : sheet ? (
        c33SheetEquipmentCandidate && !snapshot.equipmentEffects
          ? <p role="status">Character equipment effects are unavailable for this Sheet.</p>
          : <CharacterSheetPanel characterName={profile.name} sheet={sheet}
              itemBonuses={snapshot.equipmentEffects ? mergeAuthoritativeEquipmentEffects(null, snapshot.equipmentEffects) : null}
              printProfile={printProfile} authorizePrint={authorizePrint} />
      ) : <p role="status">No character sheet is available to this account.</p>}
    </section>
  );
}
