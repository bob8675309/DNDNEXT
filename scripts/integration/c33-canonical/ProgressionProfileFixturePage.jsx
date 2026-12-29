// Temporary signed browser route. It mounts the checked-in Profile host; CI
// installs this file only in its disposable Next workspace and always removes it.
import { useEffect, useState } from "react";
import C33NpcProfileHost, { useC33Actor } from "../components/C33NpcProfileHost";
import { c33ProgressionReaderCandidate } from "../utils/c33ProfileCandidate";
import { supabase } from "../utils/supabaseClient";
import C33ReadOnlyClassView from "../components/C33ReadOnlyClassView";
import { readC33Profile } from "../utils/c33ManagerWrite";
import { inventoryActorClient } from "../utils/c33InventoryCommands.mjs";

// Class-only source-complete fixture. Real signed Profile and progression
// manager checks, without inventing Inventory metadata or authority.
function ScopedClassFixture({ actorId, characterId, revision }) {
  const [scope, setScope] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const current = () => active;
    setScope(null); setLoading(true);
    async function recheck() {
      if (!current()) return null;
      const client = await inventoryActorClient(supabase, actorId, current);
      const profile = await readC33Profile(supabase, actorId, characterId, current);
      if (!current() || profile?.profile?.id !== characterId) return null;
      const manager = await client.rpc("can_manage_character_progression_v1", { p_character_id: characterId });
      if (!current() || manager.error || typeof manager.data !== "boolean") return null;
      return { actorId, profile: { id: characterId, name: profile.profile.name },
        isAdmin: profile.roleCapabilities.isGameManager, canManageCharacter: manager.data };
    }
    void recheck().then(next => {
      if (current() && next) setScope({ ...next, isCurrent: current, recheck });
    }).catch(() => {}).finally(() => { if (current()) setLoading(false); });
    return () => { active = false; };
  }, [actorId, characterId, revision]);
  return <section aria-label="Scoped Class preview">
    {loading ? <p role="status" aria-label="Class progression loading">Loading class scope…</p>
      : !scope ? <p role="status" aria-label="Class progression unavailable">Class scope unavailable.</p>
      : <>
        <h2>{scope.profile.name}</h2>
        <C33ReadOnlyClassView client={supabase} actorId={actorId} characterId={characterId}
          revision={revision} scope={scope} />
      </>}
  </section>;
}

export async function getServerSideProps() {
  return c33ProgressionReaderCandidate ? { props: {} } : { notFound: true };
}

export default function ProgressionProfileFixturePage() {
  const actorId = useC33Actor();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [characterId, setCharacterId] = useState(null);
  const [revision, setRevision] = useState(0);
  const [scopedClass, setScopedClass] = useState(false);
  useEffect(() => {
    window.c33ProgressionFixture = {
      async login(nextEmail, nextPassword) {
        const { data, error } = await supabase.auth.signInWithPassword({ email: nextEmail, password: nextPassword });
        if (error) throw error;
        setEmail(nextEmail);
        setPassword(nextPassword);
        return data.user.id;
      },
      async reauthenticate() {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return data.user.id;
      },
      signOut() { return supabase.auth.signOut(); },
      openCharacter(id) { setCharacterId(id); },
      refreshProfile() { setRevision(value => value + 1); },
      showScopedClass(value) { setScopedClass(value === true); },
    };
    return () => { delete window.c33ProgressionFixture; };
  }, [email, password]);

  return <main className="container py-3">
    <div className="npc-card p-3 mb-3">
      <div data-testid="signed-actor">{actorId || "anonymous"}</div>
      <label className="form-label" htmlFor="fixture-email">Fixture email</label>
      <input id="fixture-email" className="form-control mb-2" value={email} onChange={event => setEmail(event.target.value)} />
      <label className="form-label" htmlFor="fixture-password">Fixture password</label>
      <input id="fixture-password" className="form-control mb-2" type="password" value={password} onChange={event => setPassword(event.target.value)} />
      <button type="button" className="btn btn-sm btn-outline-light" onClick={() => window.c33ProgressionFixture.login(email, password)}>Start fixture session</button>
    </div>
    {characterId && scopedClass ? (actorId ? <ScopedClassFixture
      key={actorId + ":" + characterId + ":" + revision} actorId={actorId} characterId={characterId} revision={revision} /> : null)
      : characterId ? <C33NpcProfileHost key={actorId + ":" + characterId} actorId={actorId}
        characterId={characterId} revision={revision} readOnlyShop /> : <p>Select a synthetic character.</p>}
  </main>;
}
