import { useCallback, useEffect, useRef, useState } from "react";
import { inventoryActorClient } from "./c33InventoryCommands.mjs";
import { supabase } from "./supabaseClient";

const empty = { stock: [], gp: null, loading: true, err: "" };

// The selected Profile keys this hook by actor and merchant. A separate
// session generation invalidates even a re-login by the same actor.
export function useC33MerchantCommerce(actorId, merchantId) {
  const scope = useRef(null);
  const [view, setView] = useState(empty);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);

  const load = useCallback(async (ticket, client) => {
    const requested = ++ticket.read;
    const current = () => scope.current === ticket && ticket.read === requested;
    try {
      const signed = client || await inventoryActorClient(supabase, actorId, current);
      const [stock, wallet] = await Promise.allSettled([
        signed.from("character_stock").select("*").eq("character_id", merchantId).order("display_name"),
        signed.rpc("wallet_get", { p_user: null }),
      ]);
      if (!current()) return;
      const failed = result => result.status === "rejected" || Boolean(result.value?.error);
      const stockFailed = failed(stock), walletFailed = failed(wallet);
      setView(previous => ({
        stock: stockFailed ? previous.stock : stock.value.data || [],
        gp: walletFailed ? previous.gp : wallet.value.data,
        loading: false,
        err: stockFailed || walletFailed ? "Shop readback failed. Refresh shop before purchasing." : "",
      }));
    } catch {
      if (current()) setView(previous => ({ ...previous, loading: false, err: "Shop readback failed. Refresh shop before purchasing." }));
    }
  }, [actorId, merchantId]);

  useEffect(() => {
    if (!actorId || !merchantId) return;
    let token;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user?.id === actorId ? session.access_token : null;
      if (next === token) return;
      token = next;
      const ticket = next ? { read: 0, busy: false, uncertain: false } : null;
      scope.current = ticket;
      setView(empty);
      setNotice(null);
      setBusy(false);
      setUncertain(false);
      // Auth callbacks run under the SDK's session lock. Start signed reads
      // outside that callback and check that this ticket is still current.
      if (ticket) setTimeout(() => {
        if (scope.current === ticket) void load(ticket);
      }, 0);
    });
    return () => {
      scope.current = null;
      subscription.unsubscribe();
    };
  }, [actorId, merchantId, load]);

  function refresh() {
    if (scope.current) void load(scope.current);
  }

  async function purchase(stockId) {
    const ticket = scope.current;
    if (!ticket || ticket.busy || ticket.uncertain || view.loading || view.err ||
        !view.stock.some(row => row.id === stockId && row.qty > 0)) return;
    const current = () => scope.current === ticket;
    ticket.busy = true;
    setBusy(true);
    setNotice(null);
    let dispatched = false;
    const markUncertain = () => {
      ticket.uncertain = true;
      setUncertain(true);
      setNotice({ kind: "error", message: "Purchase outcome is unknown. Check your Inventory and wallet before making another purchase." });
    };
    try {
      const signed = await inventoryActorClient(supabase, actorId, current);
      if (!current()) return;
      dispatched = true;
      const result = await signed.rpc("buy_from_merchant", {
        p_merchant_id: merchantId, p_stock_uuid: stockId, p_qty: 1,
      });
      if (!current()) return;
      if (result.error) {
        if (result.status === 0 || result.status === 408 || (result.status >= 500 && !/^[0-9A-Z]{5}$/.test(result.error.code || ""))) {
          markUncertain();
        } else {
          setNotice({ kind: "error", message: result.error.code === "40001"
            ? "Shop stock changed. Refresh and try again if you still want the item." : result.error.message });
        }
      } else if (result.data === 1) {
        setNotice({ kind: "success", message: "Purchase completed. Check Inventory for your item or recipe journal for an unlock." });
      } else {
        markUncertain();
      }
      await load(ticket, signed);
    } catch {
      if (!current()) return;
      if (dispatched) markUncertain();
      else setNotice({ kind: "error", message: "The signed Shop session changed before purchase." });
    } finally {
      if (current()) {
        ticket.busy = false;
        setBusy(false);
      }
    }
  }

  return { ...view, notice, clearNotice: () => setNotice(null), busy, uncertain, refresh, purchase };
}
