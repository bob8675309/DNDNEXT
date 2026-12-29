import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { supabase } from "../../utils/supabaseClient";
import { sanitizeReadOnlyProgression } from "../../utils/c33ProgressionReader.mjs";
import { readInventoryClassDisplay, readActorPinnedClassDisplay } from "../../utils/c33InventoryClassDisplay.mjs";

const readDisplay = (client, actorId, characterId, current) =>
  readActorPinnedClassDisplay(client, actorId, characterId, current, createClient, sanitizeReadOnlyProgression);

export function readScopedInventoryClass(scope, client) {
  return readInventoryClassDisplay(scope, client, readDisplay);
}

// Use a successful narrow signed projection only to advertise the tab.
// The renderer performs a fresh guarded read when selected; this hook
// retains no progression data or broad management authority.
export function useInventoryClassCapability(scope, enabled) {
  const sequence = useRef(0);
  const [epoch, setEpoch] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!enabled) return undefined;
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (!["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "TOKEN_REFRESHED", "USER_UPDATED"].includes(event)) return;
      sequence.current += 1;
      setResult(null);
      setEpoch(value => value + 1);
    });
    return () => { sequence.current += 1; data?.subscription?.unsubscribe(); };
  }, [enabled]);
  useEffect(() => {
    const ticket = ++sequence.current;
    const current = () => sequence.current === ticket && scope.isCurrent() === true;
    setResult(null);
    if (enabled) void readScopedInventoryClass({ ...scope, isCurrent: current }, supabase)
      .then(value => { if (current() && value) setResult({ scope, ticket }); });
    return () => { sequence.current += 1; };
  }, [scope, enabled, epoch]);
  return !!(enabled && result?.scope === scope && result.ticket === sequence.current && scope.isCurrent());
}
