// Temporary signed browser route. It mounts the checked-in Profile host; CI
// installs this file only in its disposable Next workspace and always removes it.
import { useEffect, useState } from "react";
import C33NpcProfileHost, { useC33Actor } from "../components/C33NpcProfileHost";
import { c33ProgressionReaderCandidate } from "../utils/c33ProfileCandidate";
import { supabase } from "../utils/supabaseClient";

export async function getServerSideProps() {
  return c33ProgressionReaderCandidate ? { props: {} } : { notFound: true };
}

export default function ProgressionProfileFixturePage() {
  const actorId = useC33Actor();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [characterId, setCharacterId] = useState(null);
  const [revision, setRevision] = useState(0);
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
    {characterId ? <C33NpcProfileHost key={actorId + ":" + characterId} actorId={actorId}
      characterId={characterId} revision={revision} readOnlyShop /> : <p>Select a synthetic character.</p>}
  </main>;
}
