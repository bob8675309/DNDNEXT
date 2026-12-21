import { useEffect, useRef, useState } from "react";
import DiscoveredProgressionIntel from "./c34/DiscoveredProgressionIntel";
import CharacterSheetPanel from "./CharacterSheetPanel";
import CreatorBackstoryPanel from "./CreatorBackstoryPanel";
import { supabase } from "../utils/supabaseClient";
import { readTownGameManagerNpcProfileCandidate } from "../utils/c34/t31GameManagerRoleProfileCandidate.mjs";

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
export default function C33NpcProfileHost({ actorId, characterId, onClose }) {
  if (!actorId || !characterId) return null;
  return <SelectedProfile key={actorId + ":" + characterId} {...{ actorId, characterId, onClose }} />;
}

async function readForActor(actorId, characterId, isCurrent) {
  const result = await readTownGameManagerNpcProfileCandidate(supabase, characterId, {
    isCurrent, withDossier: true, withSheet: true,
  });
  const auth = await supabase.auth.getUser();
  if (!isCurrent() || auth.error || auth.data?.user?.id !== actorId) return null;
  return result.status === "ok" ? result : null;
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

function SelectedProfile({ actorId, characterId, onClose }) {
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
        const next = await readForActor(actorId, characterId, isCurrent);
        if (isCurrent()) setSnapshot(next ? { ...next, request } : null);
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
  }, [actorId, characterId]);

  if (loading) return <p role="status">Loading character profile…</p>;
  if (!snapshot) return <p role="status">Requested character is unavailable.</p>;

  const { profile, dossier, sheet, editorNarrative, roleCapabilities, request } = snapshot;
  const { background, motivation, quirk, mannerism, voice, secret } = dossier || {};
  const editorFields = editorNarrative && Object.fromEntries(
    Object.entries(editorNarrative).filter(([field]) => field !== "id"),
  );
  const printProfile = {
    ...profile,
    backgroundNarrative: dossier ? background : editorNarrative?.background,
    motivation: dossier ? motivation : editorNarrative?.motivation,
    quirk: dossier ? quirk : editorNarrative?.quirk,
    mannerism: dossier ? mannerism : editorNarrative?.mannerism,
    voice: dossier ? voice : editorNarrative?.voice,
    secret: dossier ? secret : "",
  };

  async function authorizePrint() {
    const fresh = await readForActor(actorId, characterId, () => generation.current === request);
    if (!fresh?.capabilities.canPrint || !fresh.sheet ||
        fresh.roleCapabilities.role !== roleCapabilities.role ||
        Boolean(fresh.dossier) !== Boolean(dossier)) {
      throw new Error("Character Sheet print authorization expired.");
    }
  }

  return (
    <section className="npc-card p-3" aria-label="Canonical character profile">
      <header className="d-flex align-items-center justify-content-between gap-2">
        <h2 className="h5">{profile.name}</h2>
        {onClose && <button type="button" className="btn btn-sm btn-outline-light" onClick={onClose}>Close</button>}
      </header>
      <nav className="d-flex gap-2 mb-3" aria-label="Character views">
        <button type="button" className="btn btn-sm btn-outline-light" aria-pressed={view === "profile"} onClick={() => setView("profile")}>Profile</button>
        <button type="button" className="btn btn-sm btn-outline-light" aria-pressed={view === "sheet"} onClick={() => setView("sheet")}>Sheet &amp; Rolls</button>
      </nav>
      {view === "profile" ? <>
        {profile.description && <p>{profile.description}</p>}
        <Narrative title="Known Lore" rows={profile.lore} />
        {dossier && <Narrative title="GM dossier" rows={{ background, motivation, quirk, mannerism, voice, secret }} />}
        {editorFields && <Narrative title="Editor narrative" rows={editorFields} />}
        <CreatorBackstoryPanel key={"story:" + request} characterId={characterId} />
        <DiscoveredProgressionIntel key={"discoveries:" + request} client={supabase} characterId={characterId} />
      </> : sheet ? (
        <CharacterSheetPanel characterName={profile.name} sheet={sheet}
          printProfile={printProfile} authorizePrint={authorizePrint} />
      ) : <p role="status">No character sheet is available to this account.</p>}
    </section>
  );
}
