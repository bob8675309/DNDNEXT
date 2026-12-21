// Private authored backstory remains separate from GM Secrets and public lore.
// Adapted from original #345 blob 23b0e86aab7a80b7243365ba107c1d37a5ec5812.
// Unmounted research candidate until the coordinated server/client release.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { supabase } from "../utils/supabaseClient";

// Auth session is a request identity boundary, NOT a permission grant.
// Pin each read/write operation to the initiating JWT rather than permitting
// a shared client's asynchronous token lookup to adopt another account.
export default function CreatorBackstoryPanel({ characterId }) {
  const scopeRef = useRef(null);
  const tokenRef = useRef(null);
  const sequenceRef = useRef(0);
  const [scope, setScope] = useState(null);

  useEffect(() => {
    let subscribed = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!subscribed) return;
      // No awaited Auth/DB calls inside this callback.
      const actorId = event === "SIGNED_OUT" ? null : session?.user?.id || null;
      const token = actorId ? session?.access_token || null : null;
      tokenRef.current = token;
      const nextActor = token ? actorId : null;
      if (scopeRef.current?.actorId === nextActor) return;
      const next = nextActor ? { actorId: nextActor, epoch: ++sequenceRef.current } : null;
      scopeRef.current = next;
      setScope(next);
    });
    return () => {
      subscribed = false;
      scopeRef.current = null;
      tokenRef.current = null;
      subscription.unsubscribe();
    };
  }, []);

  const clientForScope = useCallback(() => {
    if (!scope || scopeRef.current !== scope || !tokenRef.current) return null;
    const token = tokenRef.current;
    return createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { accessToken: async () => token }
    );
  }, [scope]);
  const isActorCurrent = useCallback(() => Boolean(scope && scopeRef.current === scope), [scope]);

  if (!scope || !characterId) return null;
  return <ScopedCreatorBackstoryPanel
    key={scope.epoch + ":" + String(characterId)}
    characterId={characterId}
    clientForScope={clientForScope}
    isActorCurrent={isActorCurrent}
  />;
}

function ScopedCreatorBackstoryPanel({ characterId, clientForScope, isActorCurrent }) {
  // The manager and unified Profile can mount the same character simultaneously.
  const fieldId = useId();
  const [authorized, setAuthorized] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const mounted = useRef(false);
  const savingRef = useRef(false);

  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const isCurrent = useCallback(() => mounted.current && isActorCurrent(), [isActorCurrent]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const client = clientForScope();
        if (!client || !isCurrent()) return;
        const { data: permitted, error: checkError } = await client.rpc(
          "can_edit_creator_backstory_v1", { p_character_id: characterId }
        );
        if (!active || !isCurrent() || checkError || permitted !== true) return;
        const { data, error: fetchError } = await client
          .from("character_backstory_secrets")
          .select("secret_text")
          .eq("character_id", characterId)
          .maybeSingle();
        if (!active || !isCurrent() || fetchError) return;
        // A missing row can be legitimate for a creator, or a revoked RLS
        // read. Recheck current authority before rendering an empty editor.
        const recheck = await client.rpc("can_edit_creator_backstory_v1", { p_character_id: characterId });
        if (!active || !isCurrent() || recheck.error || recheck.data !== true) return;
        setDraft(String(data?.secret_text || ""));
        setAuthorized(true);
      } catch {
        // Missing candidate RPC, expired session or failed request: fail closed.
      }
    }
    load();
    return () => { active = false; };
  }, [characterId, clientForScope, isCurrent]);

  async function save() {
    if (!authorized || savingRef.current || !isCurrent()) return;
    const client = clientForScope();
    if (!client) return;
    savingRef.current = true;
    setSaving(true);
    setSaved(false);
    try {
      const recheck = await client.rpc("can_edit_creator_backstory_v1", { p_character_id: characterId });
      if (!isCurrent()) return;
      if (recheck.error || recheck.data !== true) {
        setAuthorized(false);
        setDraft("");
        return;
      }
      const { error: saveError } = await client
        .from("character_backstory_secrets")
        .upsert({
          character_id: characterId,
          secret_text: draft,
          updated_at: new Date().toISOString()
        }, { onConflict: "character_id" })
        .select("character_id").single();
      if (!isCurrent()) return;
      if (saveError) {
        // Do not keep a private editor visible after a server denial.
        setAuthorized(false);
        setDraft("");
        return;
      }
      setSaved(true);
    } catch {
      if (isCurrent()) {
        setAuthorized(false);
        setDraft("");
      }
    } finally {
      savingRef.current = false;
      if (isCurrent()) setSaving(false);
    }
  }

  if (!authorized || !isActorCurrent()) return null;

  return (
    <section className="npc-card" style={{ gridColumn: "1 / -1" }}
      aria-label="Private character backstory">
      <div className="npc-card-title mb-1">Private Backstory</div>
      <div className="small text-muted mb-2">
        Only the original creator (while permitted to edit) and the GM can read or change this.
        This is not a GM Secret, and it is not a published discovery.
      </div>
      <label htmlFor={fieldId} className="form-label small">
        Personal history or private motivations
      </label>
      <textarea
        id={fieldId}
        className="form-control bg-dark text-light"
        rows={4}
        maxLength={16000}
        value={draft}
        onChange={(event) => { setDraft(event.target.value); setSaved(false); }}
      />
      <div className="d-flex align-items-center gap-2 mt-2">
        <button type="button" className="btn btn-sm btn-primary" onClick={save}
          disabled={saving}>{saving ? "Saving…" : "Save private backstory"}</button>
        <span className="small" role="status" aria-live="polite">
          {saved ? "Saved" : null}
        </span>
      </div>
    </section>
  );
}
