import { validateGameManagementProjection } from "./c34/t31GameManagerRoleProfileCandidate.mjs";
import { useCallback, useEffect, useRef, useState } from "react";
import { inventoryActorClient } from "./c33InventoryCommands.mjs";
import { supabase } from "./supabaseClient";
import { executeStockCommand, prepareStockCommand } from "./c33MerchantStockCommands.mjs";

const empty = { stock: [], gp: null, loading: true, err: "", canManageStock: false, completeShelf: false };
// Hold unknown or in-flight manual writes across Shop remounts in this JS context.
// This is not durable server-side idempotency or a cross-tab lock.
const stockHolds = new Map();

// The selected Profile keys this hook by actor and merchant. A separate
// session generation invalidates even a re-login by the same actor.
export function useC33MerchantCommerce(actorId, merchantId, stockWriter = false) {
  const stockKey = actorId + ":" + merchantId;
  const scope = useRef(null);
  const [view, setView] = useState(empty);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [stockBlocked, setStockBlocked] = useState(false);

  const load = useCallback(async (ticket, client, reconciliationHold) => {
    const requested = ++ticket.read;
    const current = () => scope.current === ticket && ticket.read === requested;
    try {
      const signed = client || await inventoryActorClient(supabase, actorId, current);
      const [stock, wallet, roles] = await Promise.allSettled([
        signed.from("character_stock").select("*", stockWriter ? { count: "exact" } : undefined).eq("character_id", merchantId).order("display_name"),
        signed.rpc("wallet_get", { p_user: null }),
        stockWriter ? signed.rpc("c34_game_manager_capabilities_research_v1") : Promise.resolve({ data: null }),
      ]);
      if (!current()) return;
      const failed = result => result.status === "rejected" || Boolean(result.value?.error);
      const stockFailed = failed(stock), walletFailed = failed(wallet);
      const role = failed(roles) ? null : validateGameManagementProjection(roles.value.data);
      const canManageStock = stockWriter && role?.canEditMerchantStock === true;
      const completeShelf = !stockFailed && Array.isArray(stock.value.data) && stock.value.count === stock.value.data.length;
      // An explicit, current signed read can settle an old confirmed receipt.
      // Never clear a different transaction or an ambiguous network outcome.
      if (reconciliationHold && stockHolds.get(stockKey) === reconciliationHold &&
          completeShelf && !walletFailed && Number.isFinite(wallet.value.data) && role?.role) {
        stockHolds.delete(stockKey);
      }
      setStockBlocked(Boolean(stockHolds.get(stockKey)) || ticket.stockConflict === true);
      setView(previous => ({
        stock: stockFailed ? previous.stock : stock.value.data || [],
        gp: walletFailed ? previous.gp : wallet.value.data,
        loading: false,
        canManageStock, completeShelf,
        err: stockFailed || walletFailed ? "Shop readback failed. Refresh shop before purchasing." : "",
      }));
    } catch {
      if (current()) setView(previous => ({ ...previous, loading: false, canManageStock: false, completeShelf: false, err: "Shop readback failed. Refresh shop before purchasing." }));
    }
  }, [actorId, merchantId, stockWriter, stockKey]);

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
      setStockBlocked(Boolean(stockHolds.get(stockKey)));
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
  }, [actorId, merchantId, load, stockKey]);

  function refresh() {
    const ticket = scope.current;
    if (!ticket || ticket.busy) return;
    ticket.stockConflict = false;
    if (stockWriter) setView(previous => ({ ...previous, loading: true, completeShelf: false }));
    const hold = stockHolds.get(stockKey);
    // Decide before any read begins. A late commit cannot authorize an older snapshot.
    void load(ticket, undefined, hold?.confirmed ? hold : undefined);
  }

  async function purchase(stockId) {
    const ticket = scope.current;
    if (!ticket || ticket.busy || ticket.uncertain || stockHolds.has(stockKey) || view.loading || view.err ||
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

  async function manageStock(intent) {
    const ticket = scope.current;
    if (!stockWriter || !ticket || ticket.busy || ticket.uncertain || ticket.stockConflict ||
        stockHolds.has(stockKey) || view.loading || view.err || !view.canManageStock ||
        !["delta", "set", "add", "remove", "dump"].includes(intent?.type)) return;
    // Use only the actual current signed full row, never normalized ItemCard data.
    if (["delta", "set", "remove"].includes(intent.type) &&
        !view.stock.some(row => row === intent.row)) return;
    if (intent.type === "dump" && (!view.completeShelf || intent.rows !== view.stock)) return;
    try { prepareStockCommand(merchantId, intent); }
    catch (error) { setNotice({ kind: "error", message: error.message }); return; }
    const current = () => scope.current === ticket;
    ticket.busy = true;
    setBusy(true);
    setNotice(null);
    const hold = {};
    stockHolds.set(stockKey, hold);
    let dispatched = false;
    let result;
    try {
      const signed = await inventoryActorClient(supabase, actorId, current);
      if (!current()) return;
      dispatched = true;
      result = await executeStockCommand(signed, merchantId, intent, current);
      if (!current()) {
        if (result.confirmed && stockHolds.get(stockKey) === hold) hold.confirmed = true;
        return;
      }
      if (result.state === "confirmed") {
        setNotice({ kind: "success", message: "Stock change completed." });
        await load(ticket, signed);
      } else if (result.state === "rejected") {
        if (result.code === "40001") {
          ticket.stockConflict = true;
          setStockBlocked(true);
          setNotice({ kind: "error", message: "Stock changed. Refresh shop before submitting a new stock change." });
        } else {
          setNotice({ kind: "error", message: "Stock change rejected (" + result.code + ")." });
          await load(ticket, signed);
        }
      } else {
        setStockBlocked(true);
        setNotice({ kind: "error", message: "Stock outcome is unknown. Reconcile the shelf before another transaction; automatic retry is blocked." });
      }
    } catch {
      if (current()) setNotice({ kind: "error", message: dispatched
        ? "Stock outcome is unknown. Reconcile the shelf before another transaction."
        : "The signed Shop session changed before stock submission." });
    } finally {
      if (!dispatched || result?.state === "confirmed" || result?.state === "rejected") {
        if (stockHolds.get(stockKey) === hold) stockHolds.delete(stockKey);
      }
      if (current()) {
        ticket.busy = false;
        setBusy(false);
        setStockBlocked(stockHolds.has(stockKey) || ticket.stockConflict === true);
      }
    }
  }

  return { ...view, notice, clearNotice: () => setNotice(null), busy, uncertain, refresh, purchase,
    manageStock, stockBlocked, transactionHeld: stockHolds.has(stockKey) };
}
