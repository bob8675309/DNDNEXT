// /utils/useWallet.js
import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";

/**
 * useWallet()
 * - Player: reads own gp via RPC wallet_get(p_user := null)
 * - Admin with a selected userId: reads that user’s gp via wallet_get(p_user := <uuid>)
 * - Admin wallet editing uses wallet_set, which enforces its own server-side admin check.
 * - Purchases, trades, and rewards must use their purpose-specific transactional RPCs.
 * - Supports -1 (infinite) semantics everywhere.
 */
export default function useWallet(userId, { enabled = true } = {}) {
  const [uid, setUid] = useState(null);
  const [gp, setGp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const label = useMemo(() => {
    if (gp == null) return "GP: …";
    if (Number(gp) === -1) return "GP: ∞";
    const n = Number(gp);
    if (!Number.isFinite(n)) return "GP: 0";
    const s = String(n);
    return `GP: ${s.endsWith(".0") ? s.slice(0, -2) : s}`;
  }, [gp]);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    (async () => {
      setErr("");
      setLoading(true);
      const { data: sess } = await supabase.auth.getSession();
      const me = sess?.session?.user?.id || null;
      if (alive) setUid(me);

      const { data, error } = await supabase.rpc("wallet_get", {
        p_user: userId || null,
      });

      if (alive) {
        if (error) setErr(error.message || "Failed to load wallet.");
        setGp(Number.isFinite(data) ? Number(data) : 0);
        setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [enabled, userId]);

  async function refresh() {
    if (!enabled) return null;
    const { data, error } = await supabase.rpc("wallet_get", {
      p_user: userId || null,
    });
    if (error) throw error;
    setGp(Number.isFinite(data) ? Number(data) : 0);
    return data;
  }

  async function set(amount) {
    if (!enabled) return { data: null, error: new Error("Wallet editing is unavailable in this view.") };
    const { data, error } = await supabase.rpc("wallet_set", {
      p_user: userId || null,
      p_amount: Number(amount),
    });
    if (!error) setGp(Number.isFinite(data) ? Number(data) : gp);
    return { data, error };
  }

  return {
    uid,
    gp,
    loading,
    err,
    label,
    refresh,
    set,
  };
}
