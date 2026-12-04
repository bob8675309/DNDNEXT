import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import C33NpcProfileHost, { useC33Actor } from "./C33NpcProfileHost";
import { supabase } from "../utils/supabaseClient";
import { NPC_UUID_RE } from "../utils/c34/readNonMapNpcProfileCandidate.mjs";
import { normalizeNpcSelectionKey } from "../utils/npcSelectionGuard";

export default function C33NpcManagerReader() {
  const actorId = useC33Actor();
  const router = useRouter();
  const focus = normalizeNpcSelectionKey(router.query.focus).replace(/^(npc|merchant):/, "");
  return (
    <main className="container py-3" aria-label="NPC manager Profile reader">
      <h1 className="h4">NPC profiles</h1>
      {actorId ? <SignedRoster key={actorId + ":" + focus} actorId={actorId} focus={focus} ready={router.isReady} /> : <p>Sign in to view character profiles.</p>}
    </main>
  );
}

function SignedRoster({ actorId, focus, ready }) {
  const [entries, setEntries] = useState([]);
  const [selected, setSelected] = useState(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadRoster() {
      const { data, error } = await supabase.from("characters")
        .select("id,name,kind").in("kind", ["npc", "merchant"]).order("name");
      const current = await supabase.auth.getUser();
      if (!active || current.error || current.data?.user?.id !== actorId) return;
      const rows = error ? [] : data || [];
      setEntries(rows);
      const focused = rows.find(row => row.id === focus);
      setSelected(focused?.id ?? null);
      setUnavailable(Boolean(focus && !focused));
    }
    if (ready) void loadRoster().catch(() => { if (active) setUnavailable(true); });
    return () => { active = false; };
  }, [actorId, focus, ready]);

  return (
    <>
      <label className="form-label">
        Selected NPC
        <select className="form-select" value={selected || ""} onChange={event => {
          const id = event.target.value;
          setSelected(NPC_UUID_RE.test(id) ? id : null);
          setUnavailable(false);
        }}>
          <option value="">Select a character</option>
          {entries.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select>
      </label>
      {unavailable && <p role="status">Requested character is unavailable.</p>}
      <C33NpcProfileHost actorId={actorId} characterId={selected} />
    </>
  );
}
