// Unified inventory page supporting inventories for players, NPCs and merchants.
// The inventory owner is specified via query parameters `ownerType` and `ownerId`.
// Owner types: 'player' (default), 'npc', 'merchant'.  w  
//   
// Access control:
// - players can view/manage their own inventory
// - admins can view/manage any
// - players with entries in `npc_permissions` may view/manage NPC inventories (inventory permissions)
// - merchants are admin-only unless you extend permissions.

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useC33Actor } from "@/components/C33NpcProfileHost";
import { c33ForgeEquipmentCandidate, c33InventoryWriterCandidate, c33ProfileCandidate } from "@/utils/c33ProfileCandidate";
import { executeForgeEquipment, prepareForgeEquipment } from "@/utils/c33ForgeEquipmentCommands.mjs";
import { openNpcProfile } from "@/utils/npcProfileOverlay";
import { readTownGameManagerCapabilitiesCandidate } from "@/utils/c34/t31GameManagerRoleProfileCandidate.mjs";
import { NPC_UUID_RE } from "@/utils/c34/readNonMapNpcProfileCandidate.mjs";
import { useRouter } from "next/router";
import { supabase } from "@/utils/supabaseClient";
import ItemCard from "@/components/ItemCard";
import EquipmentDiagram, { EQUIPMENT_SLOTS, inferEquipmentSlot } from "@/components/EquipmentDiagram";
import OfferTradeButton from "@/components/OfferTradeButton";
import TradeRequestsPanel from "@/components/TradeRequestsPanel";
import useWallet from "@/utils/useWallet";
import {
  deleteCanonicalInventoryItem, inventoryActorClient, inventoryRpc, safeSendTargets, sendInventoryIntent,
  setCanonicalEquipment,
} from "@/utils/c33InventoryCommands.mjs";


const OWNER_TYPES = ["player", "npc", "merchant"];
// Same-document holds only; not durable or cross-tab idempotency.
const forgeEquipmentHolds = new Map();

export default function InventoryPage() {
  const router = useRouter();
  const actorId = useC33Actor(c33ProfileCandidate);
  const authEpoch = useRef(0);
  const lastToken = useRef(undefined);
  const [epoch, setEpoch] = useState(0);
  useEffect(() => {
    if (!c33ForgeEquipmentCandidate) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const token = session?.access_token ?? null;
      if (token !== lastToken.current) {
        lastToken.current = token;
        setEpoch(++authEpoch.current);
      }
    });
    return () => subscription.unsubscribe();
  }, []);
  const key = c33ProfileCandidate ? JSON.stringify([actorId, router.query.ownerType, router.query.ownerId, epoch]) : "legacy";
  return <InventoryView key={key} actorId={actorId} authEpoch={authEpoch} epoch={epoch} />;
}

function InventoryView({ actorId, authEpoch, epoch }) {
  const router = useRouter();
  const { isReady, query } = router;

  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(s || ""));
  // Legacy ID mapping removed: ownerId for NPCs/Merchants is characters.id going forward.
  const resolveCharacterId = useCallback(async (_type, id) => {
    if (!id) return null;
    return String(id);
  }, []);


  const [ownerType, setOwnerType] = useState("player");
  const [ownerId, setOwnerId] = useState(null);
  const [focusId, setFocusId] = useState(null);

  const [ownerMeta, setOwnerMeta] = useState(null);
  const [ownerResolved, setOwnerResolved] = useState(false);
  const [authorityRevision, setAuthorityRevision] = useState(0);

  const [canView, setCanView] = useState(false);
  const [canManage, setCanManage] = useState(false);

  const [rows, setRows] = useState([]);
  const [loadingInv, setLoadingInv] = useState(true);

  // Lists used for admin browser + transfer targets
  const [players, setPlayers] = useState([]);
  const [npcs, setNpcs] = useState([]);
  const [merchants, setMerchants] = useState([]);

  const [errorMsg, setErrorMsg] = useState("");
  const [writerContext, setWriterContext] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [offers, setOffers] = useState([]);
  const [writing, setWriting] = useState(false);
  const writer = useRef({ current: false, busy: false, intents: new Map() });
  useEffect(() => {
    writer.current.current = true;
    return () => { writer.current.current = false; };
  }, []);
  const isWriterCurrent = useCallback(() => writer.current.current &&
    (!c33ForgeEquipmentCandidate || authEpoch.current === epoch), [authEpoch, epoch]);
  const forgeScope = c33ForgeEquipmentCandidate && ownerType === "character";
  const forgeKey = actorId + ":" + ownerId;
  const [forgeBlocked, setForgeBlocked] = useState(false);
  const [forgeNotice, setForgeNotice] = useState("");
  const readGeneration = useRef(0);
  const forgeCapability = useCallback(async (client) => {
    const data = await inventoryRpc(client, "c33_forge_equipment_capability_research_v1", { p_character_id: ownerId });
    if (data?.character_id !== ownerId || typeof data.can_equip !== "boolean") throw Error("Invalid equipment capability.");
    return data.can_equip;
  }, [ownerId]);

  // Bulk selection / move (admin OR npc-managers, for non-player inventories)
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkTargetKey, setBulkTargetKey] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);

  const walletUserId = ownerType === "player" ? ownerId : null;
  const {
    label: walletLabel,
    gp: walletGp,
    loading: walletLoading,
    err: walletErr,
    set: walletSet,
    refresh: walletRefresh,
  } = useWallet(walletUserId, { enabled: !c33ProfileCandidate });

  // Admin-only wallet editing controls (for Player inventories)
  const [walletEdit, setWalletEdit] = useState("");
  const [walletBusy, setWalletBusy] = useState(false);

  const isOwnInventory = useMemo(() => {
    return ownerType === "player" && session && ownerId === session.user.id;
  }, [ownerType, ownerId, session]);

  const canWriteInventory = !c33ProfileCandidate && (isOwnInventory || canManage);
  const canEquip = canWriteInventory || (c33InventoryWriterCandidate && (
    isOwnInventory || writerContext?.canEquip === true));
  const equipmentDisabled = writing || (forgeScope && (forgeBlocked || forgeEquipmentHolds.has(forgeKey) || loadingInv));
  const canDelete = canWriteInventory || (c33InventoryWriterCandidate && (isOwnInventory || isAdmin));
  const sendTargets = c33InventoryWriterCandidate ? writerContext?.targets || [] : [];
  const InventoryList = c33InventoryWriterCandidate ? "section" : Fragment;
  const showTradePanel = !c33ProfileCandidate && isOwnInventory;

  const canTransferOut = useMemo(() => {
    // Admin can transfer from any non-player inventory.
    // Players with NPC inventory permissions can transfer from NPC inventories.
    return !c33ProfileCandidate && (isAdmin || (ownerType === "npc" && canManage)) && ownerType !== "player";
  }, [isAdmin, ownerType, canManage]);

  const canBulkMove = useMemo(() => {
    return canTransferOut || sendTargets.length > 0;
  }, [canTransferOut, sendTargets.length]);

  const allRowIds = useMemo(() => rows.map((r) => r.id), [rows]);

  function toggleSelected(id) {
    setSelectedIds((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return Array.from(s);
    });
  }

  function selectAll() {
    setSelectedIds(allRowIds);
  }

  function clearSelection() {
    setSelectedIds([]);
    setBulkTargetKey("");
  }

  function pushOwner(nextType, nextId) {
    if (!OWNER_TYPES.includes(nextType)) return;
    if (!nextId) return;

    router.push(
      {
        pathname: "/inventory",
        query: { ownerType: nextType, ownerId: nextId },
      },
      undefined,
      { shallow: true }
    );
  }

  // Load session + admin flag + lists
  useEffect(() => {
    let mounted = true;

    (async () => {
      const { data } = await supabase.auth.getSession();
      const sess = data?.session;

      if (!mounted) return;
      if (!sess) {
        router.replace("/login");
        return;
      }
      setSession(sess);

      let admin = false;
      if (c33ProfileCandidate) {
        const role = await readTownGameManagerCapabilitiesCandidate(supabase, { isCurrent: () => mounted });
        if (!mounted || role.actorId !== sess.user.id || role.status !== "ok") return;
        admin = role.capabilities.canManageCharacterInventory;
      } else {
        // Prefer SECURITY DEFINER RPC (works even if user_profiles is RLS-restricted).
        try {
          const { data: isAdmin, error: isAdminErr } = await supabase.rpc("is_admin", { uid: sess.user.id });
          if (isAdminErr) throw isAdminErr;
          admin = !!isAdmin;
        } catch (e) {
          const { data: prof, error: profErr } = await supabase
            .from("user_profiles")
            .select("role")
            .eq("id", sess.user.id)
            .maybeSingle();
          if (profErr) {
            console.warn("Failed to resolve admin role; defaulting to non-admin", profErr);
          }
          admin = (prof?.role || "player") !== "player";
        }
      }
      if (!mounted) return;
      setIsAdmin(admin);

      // Players/NPCs/Merchants lists are needed for transfer targets.
      // Note: Some deployments keep these tables behind RLS; in that case we fall back to an optional
      // SECURITY DEFINER RPC (list_transfer_targets) if you have it installed.
      let pRows = [];
      let cRows = [];
      let pErr = null;
      let cErr = null;

      try {
        const { data, error } = await supabase.from("players").select("user_id,name").order("name");
        if (error) throw error;
        pRows = data || [];
      } catch (e) {
        pErr = e;
        pRows = [];
      }

      try {
        const { data, error } = await supabase
          .from("characters")
          .select("id,name,kind,storefront_enabled")
          .in("kind", ["npc", "merchant"])
          .order("name");
        if (error) throw error;
        cRows = data || [];
      } catch (e) {
        cErr = e;
        cRows = [];
      }

      // Apply what we have from direct SELECTs. Admins keep the full browser lists.
      setPlayers(pRows);
      setNpcs(cRows.filter((r) => r.kind === "npc"));
      setMerchants(cRows.filter((r) => r.kind === "merchant"));

      // Normal players can only SELECT their own players row through RLS, so use a
      // SECURITY DEFINER target-list RPC for item sending. This keeps the admin
      // inventory browser unchanged while giving players legal send targets.
      if (!c33ProfileCandidate && !admin) {
        try {
          const { data: sendRows, error: sendErr } = await supabase.rpc("list_item_send_targets_v1");
          if (sendErr) throw sendErr;
          const all = sendRows || [];
          setPlayers(all.filter((r) => r.kind === "player").map((r) => ({ user_id: r.id, name: r.name })));
          setNpcs(all.filter((r) => r.kind === "npc").map((r) => ({ id: r.id, name: r.name, kind: "npc" })));
          setMerchants([]);
        } catch (e) {
          console.warn("RPC list_item_send_targets_v1 unavailable; using direct target lists.", e);
        }
      }

      // If the dropdowns end up empty because of RLS, try an optional RPC fallback.
      if (!c33ProfileCandidate && (pErr || cErr) && (pRows.length === 0 || cRows.length === 0)) {
        console.warn("Inventory target list query failed; attempting RPC fallback.", { pErr, cErr });
        try {
          const { data: rows, error: rpcErr } = await supabase.rpc("list_transfer_targets");
          if (rpcErr) throw rpcErr;
          const all = rows || [];
          setPlayers(all.filter((r) => r.kind === "player").map((r) => ({ user_id: r.id, name: r.name })));
          setNpcs(all.filter((r) => r.kind === "npc").map((r) => ({ id: r.id, name: r.name, kind: "npc" })));
          setMerchants(all.filter((r) => r.kind === "merchant").map((r) => ({ id: r.id, name: r.name, kind: "merchant" })));
        } catch (e) {
          // If the RPC doesn't exist, keep the empty lists and surface the error in the console.
          console.warn("RPC fallback list_transfer_targets unavailable.", e);
        }
      }
    })();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Parse query params
  useEffect(() => {
    if (!isReady) return;

    const { ownerType: oType, ownerId: oId, focus } = query;

    const typeRaw = typeof oType === "string" ? oType : "player";
    const type = OWNER_TYPES.includes(typeRaw) || (c33ProfileCandidate && typeRaw === "character") ? typeRaw : "player";
    setOwnerType(type);

    const id = typeof oId === "string" ? oId : null;
    setOwnerId(id);

    setFocusId(typeof focus === "string" ? focus : null);
  }, [isReady, query]);

  // Default to own inventory if /inventory has no params
  useEffect(() => {
    if (!session) return;
    if (!isReady) return;

    if ((ownerType === "player" || !ownerType) && !ownerId) {
      setOwnerType("player");
      setOwnerId(session.user.id);
    }
  }, [session, isReady, ownerType, ownerId]);

  // Reset selection when inventory owner changes
  useEffect(() => {
    clearSelection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerType, ownerId]);

  // Admin-only: seed wallet edit field when viewing a Player inventory
  useEffect(() => {
    if (ownerType !== "player") return;
    setWalletEdit("");
  }, [ownerType, ownerId]);

  useEffect(() => {
    if (!isAdmin) return;
    if (ownerType !== "player") return;
    if (walletEdit !== "") return;
    if (walletGp == null) return;
    setWalletEdit(String(walletGp));
  }, [isAdmin, ownerType, walletGp, walletEdit]);

  useEffect(() => {
    if (!c33ProfileCandidate) return;
    function refreshOwnerAuthority() {
      if (document.visibilityState === "visible") setAuthorityRevision(value => value + 1);
    }
    window.addEventListener("focus", refreshOwnerAuthority);
    document.addEventListener("visibilitychange", refreshOwnerAuthority);
    return () => {
      window.removeEventListener("focus", refreshOwnerAuthority);
      document.removeEventListener("visibilitychange", refreshOwnerAuthority);
    };
  }, []);

  // Load owner meta + permissions
  useEffect(() => {
    if (!session || !ownerType || ownerId == null) return;

    let cancelled = false;

    async function loadOwnerAndPermissions() {
      if (c33ProfileCandidate) {
        const selected = await readStagedInventoryOwner({ actorId: session.user.id, ownerType, ownerId,
          isCurrent: () => !cancelled });
        if (!cancelled) {
          setOwnerMeta(selected.meta);
          setIsAdmin(selected.admin);
          setCanView(selected.canView);
          setCanManage(false);
          setOwnerResolved(true);
        }
        return;
      }
      setOwnerMeta(null);
      setCanView(false);
      setCanManage(false);
      setErrorMsg("");

      let view = false;
      let manage = false;
      let meta = { name: "", subtitle: "", imageUrl: "", backHref: null };

      try {
        if (ownerType === "player") {
          if (ownerId === session.user.id) {
            view = true;
            manage = true;
            meta.name = session.user.user_metadata?.character_name || "Character";
            meta.subtitle = session.user.email || "";
            meta.imageUrl = session.user.user_metadata?.character_image_url || "/placeholder.png";
          } else if (isAdmin) {
            view = true;
            manage = true;
            const { data: player } = await supabase.from("players").select("name").eq("user_id", ownerId).maybeSingle();
            meta.name = player?.name || ownerId;
            meta.subtitle = "Player";
            meta.imageUrl = "/placeholder.png";
          }
        } else if (ownerType === "npc") {
          const charId = await resolveCharacterId("npc", ownerId);

          const { data: npc } = await supabase
            .from("characters")
            .select("id,name,kind,race,role,affiliation,location_id")
            .eq("id", charId)
            .maybeSingle();

          if (npc && String(npc.kind || "") === "npc") {
            meta.name = npc.name || String(charId);
            const extras = [];
            if (npc.race) extras.push(npc.race);
            if (npc.role) extras.push(npc.role);
            if (npc.affiliation) extras.push(npc.affiliation);

            if (npc.location_id) {
              const { data: loc } = await supabase.from("locations").select("name").eq("id", npc.location_id).maybeSingle();
              if (loc?.name) extras.push(loc.name);
            }

            meta.subtitle = extras.join(" • ");
            meta.imageUrl = "/placeholder.png";
            meta.backHref = `/npcs?focus=${encodeURIComponent(`npc:${charId}`)}`;
          }

          if (isAdmin) {
            view = true;
            manage = true;
          } else {
            const { data: perm } = await supabase
              .from("character_permissions")
              .select("can_inventory,can_edit")
              .eq("character_id", charId)
              .eq("user_id", session.user.id)
              .maybeSingle();

            const canInv = perm?.can_inventory || false;
            const canEdit = perm?.can_edit || false;

            view = canInv || canEdit;
            manage = canInv || canEdit;
          }
        } else if (ownerType === "merchant") {
          const charId = await resolveCharacterId("merchant", ownerId);

          const { data: mer } = await supabase
            .from("characters")
            .select("id,name,kind,location_id,state")
            .eq("id", charId)
            .maybeSingle();

          if (mer && String(mer.kind || "") === "merchant") {
            meta.name = mer.name || String(charId);
            const extras = [];
            if (mer.state) extras.push(mer.state);

            if (mer.location_id) {
              const { data: loc } = await supabase.from("locations").select("name").eq("id", mer.location_id).maybeSingle();
              if (loc?.name) extras.push(loc.name);
            }

            meta.subtitle = extras.join(" • ");
            meta.imageUrl = "/placeholder.png";
            meta.backHref = `/npcs?focus=${encodeURIComponent(`merchant:${charId}`)}`;
          }

          if (isAdmin) {
            view = true;
            manage = true;
          } else {
            view = false;
            manage = false;
          }
        }
      } catch (err) {
        setErrorMsg(err?.message || "Error loading inventory");
      }

      if (!cancelled) {
        setOwnerMeta(meta);
        setCanView(view);
        setCanManage(manage);
      }
    }

    void loadOwnerAndPermissions().catch(() => {
      if (cancelled) return;
      setOwnerMeta(null);
      setCanView(false);
      setCanManage(false);
      if (c33ProfileCandidate) setOwnerResolved(true);
    });

    return () => {
      cancelled = true;
    };
  }, [session, ownerType, ownerId, isAdmin, authorityRevision]);

  const fetchInventory = useCallback(async (pinnedClient = null) => {
    if (!canView || !ownerType || ownerId == null) {
      setRows([]);
      setLoadingInv(false);
      return;
    }

    setLoadingInv(true);

    const request = ++readGeneration.current;
    const current = () => isWriterCurrent() && readGeneration.current === request;
    let client = supabase;
    try {
      if (forgeScope) client = pinnedClient || await inventoryActorClient(supabase, actorId, current);
    } catch (error) {
      if (current()) { setRows([]); setLoadingInv(false); setErrorMsg(error.message); }
      return false;
    }
    let q = client.from("inventory_items").select("*", forgeScope ? { count: "exact" } : undefined).order("created_at", { ascending: false });

    // Player inventory ownership is keyed by the authenticated user UUID.
    // NPC and merchant inventories remain keyed by characters.id.
    if (ownerType === "player") {
      q = q.eq("user_id", ownerId).or("owner_type.is.null,owner_type.eq.player");
    } else {
      q = q.eq("owner_type", ownerType).eq("owner_id", ownerId);
    }

    const { data, error, count } = await q;
    if (forgeScope && !current()) return false;
    if (forgeScope && (!Array.isArray(data) || count !== data.length)) {
      setRows([]); setLoadingInv(false); setErrorMsg(error?.message || "Incomplete character inventory read.");
      return false;
    }

    if (error) {
      setErrorMsg(error.message || "Error loading inventory");
      setRows([]);
    } else {
      setErrorMsg("");
      setRows(data || []);
    }

    setLoadingInv(false);
    return !error;
  }, [actorId, canView, ownerType, ownerId, forgeScope, isWriterCurrent]);

  useEffect(() => {
    if (!c33InventoryWriterCandidate || !actorId || !canView || !ownerId) return;
    let active = true;
    const isCurrent = () => active && isWriterCurrent();
    setWriterContext(null);
    setOffers([]);
    async function readCommands() {
      const client = await inventoryActorClient(supabase, actorId, isCurrent);
      if (ownerType === "npc") {
        const context = await inventoryRpc(client, "c34_b14_p6_npc_capability_context_v1", { p_npc_id: ownerId });
        if (!isCurrent()) return;
        setWriterContext({ canEquip: context?.npc_id === ownerId && context.can_manage_equipment === true });
        if (isAdmin) {
          const next = await inventoryRpc(client, "c34_b14_p8_gm_pending_offers_v1", { p_npc_id: ownerId });
          if (isCurrent()) setOffers(next);
        }
      } else if (isOwnInventory || ownerType === "character") {
        const context = await inventoryRpc(client, "c34_b14_p3_inventory_context_v1", {
          p_owner_type: "player", p_owner_id: actorId,
        });
        const canEquip = forgeScope ? await forgeCapability(client) : false;
        if (isCurrent()) {
          setWriterContext({ targets: safeSendTargets(context, actorId, ownerType), canEquip });
          if (forgeScope) setForgeBlocked(forgeEquipmentHolds.has(forgeKey));
        }
      }
    }
    void readCommands().catch(error => {
      if (isCurrent()) setErrorMsg(error.message);
    });
    return () => { active = false; };
  }, [actorId, authorityRevision, canView, isAdmin, isOwnInventory, isWriterCurrent, ownerId, ownerType, forgeScope, forgeKey, forgeCapability]);

  async function runWriter(operation) {
    if (!c33InventoryWriterCandidate || writer.current.busy || !actorId || !canView) return false;
    if (forgeScope && forgeEquipmentHolds.has(forgeKey)) { setForgeNotice("Reconcile equipment before another inventory change."); return false; }
    writer.current.busy = true;
    setWriting(true);
    setErrorMsg("");
    try {
      const client = await inventoryActorClient(supabase, actorId, isWriterCurrent);
      const update = await operation(client);
      if (!isWriterCurrent()) return false;
      await fetchInventory();
      if (!isWriterCurrent()) return false;
      if (typeof update === "function") update();
      return true;
    } catch (error) {
      if (isWriterCurrent()) setErrorMsg(error.message || "Inventory operation failed.");
      return false;
    } finally {
      writer.current.busy = false;
      if (isWriterCurrent()) setWriting(false);
    }
  }

  async function dispatchInventory(ids, target) {
    if (!target || !sendTargets.some(row => row.id === target.id && row.kind === target.type) ||
        !ids.every(id => rows.some(row => row.id === id))) return false;
    const key = JSON.stringify([target.type, target.id, [...ids].sort()]);
    const intents = writer.current.intents;
    return runWriter(async client => {
      const requestId = intents.get(key) || crypto.randomUUID();
      intents.set(key, requestId);
      const next = await sendInventoryIntent(client, { requestId, ids, ownerType, ownerId, target });
      intents.delete(key);
      return () => setReceipt(next);
    });
  }

  async function refreshReceipt(cancel = false) {
    if (!receipt) return;
    await runWriter(async client => {
      const args = { p_request_id: receipt.requestId };
      if (cancel) await inventoryRpc(client, "c34_b14_p6_cancel_item_offer_v1", args);
      const next = await inventoryRpc(client, "c34_b14_p14_my_intent_status_v1", args);
      if (next?.request_id !== receipt.requestId ||
          !["pending", "accepted", "declined", "cancelled", "mixed"].includes(next.status)) {
        throw Error("Invalid inventory request status.");
      }
      return () => setReceipt({ ...receipt, status: next.status });
    });
  }

  async function decideOffer(requestId, accept) {
    if (!isAdmin || ownerType !== "npc" || !offers.some(offer => offer.request_id === requestId)) return;
    await runWriter(async client => {
      await inventoryRpc(client, "c34_b14_p8_gm_decide_item_offer_v1", { p_request_id: requestId, p_accept: accept });
      const next = await inventoryRpc(client, "c34_b14_p8_gm_pending_offers_v1", { p_npc_id: ownerId });
      return () => setOffers(next);
    });
  }

  // Load inventory and keep it synchronized with the ownership column used
  // by that owner type. Realtime supports one server-side filter reliably.
  useEffect(() => {
    if (!canView || !ownerType || ownerId == null) {
      setRows([]);
      setLoadingInv(false);
      return;
    }

    fetchInventory();

    const ownerColumn = ownerType === "player" ? "user_id" : "owner_id";
    const channel = supabase
      .channel(`inventory-changes-${ownerType}-${ownerId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inventory_items", filter: `${ownerColumn}=eq.${ownerId}` },
        (payload) => {
          if (ownerType === "player") {
            fetchInventory();
            return;
          }

          const tNew = payload?.new?.owner_type;
          const tOld = payload?.old?.owner_type;
          if (tNew === ownerType || tOld === ownerType) fetchInventory();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [canView, ownerType, ownerId, fetchInventory]);

  async function reconcileForge(client, eligibleHold) {
    const reading = fetchInventory(client);
    const generation = readGeneration.current;
    const read = await reading;
    if (!isWriterCurrent() || readGeneration.current !== generation) return false;
    const allowed = await forgeCapability(client);
    if (!isWriterCurrent() || readGeneration.current !== generation) return false;
    setWriterContext(previous => ({ ...previous, canEquip: allowed }));
    if (eligibleHold && allowed && read && forgeEquipmentHolds.get(forgeKey) === eligibleHold) {
      forgeEquipmentHolds.delete(forgeKey);
    }
    setForgeBlocked(forgeEquipmentHolds.has(forgeKey));
    return allowed && read;
  }
  async function refreshForge() {
    if (!forgeScope || !actorId || !canView || writer.current.busy || !isWriterCurrent()) return;
    writer.current.busy = true;
    setWriting(true);
    setForgeNotice("");
    const hold = forgeEquipmentHolds.get(forgeKey);
    // Eligibility is fixed before token verification and any server read.
    const eligibleHold = hold?.state === "confirmed" || hold?.state === "rejected" ? hold : undefined;
    try {
      const client = await inventoryActorClient(supabase, actorId, isWriterCurrent);
      if (!await reconcileForge(client, eligibleHold)) throw Error("Equipment readback or authorization unavailable.");
      if (isWriterCurrent()) setForgeNotice(forgeEquipmentHolds.has(forgeKey)
        ? "Equipment outcome is unknown or pending. No automatic retry." : "Equipment refreshed.");
    } catch (error) {
      if (isWriterCurrent()) setForgeNotice(error.message);
    } finally {
      writer.current.busy = false;
      if (isWriterCurrent()) setWriting(false);
    }
  }
  async function runForgeEquipment(row, slot) {
    if (!forgeScope || !canEquip || equipmentDisabled || writer.current.busy ||
        !isWriterCurrent() || !rows.includes(row) || forgeEquipmentHolds.has(forgeKey)) return;
    try { prepareForgeEquipment(ownerId, row, slot); }
    catch (error) { setForgeNotice(error.message); return; }
    const hold = { state: "pending" };
    forgeEquipmentHolds.set(forgeKey, hold);
    writer.current.busy = true;
    setWriting(true); setForgeBlocked(true); setForgeNotice("");
    let dispatched = false;
    try {
      const client = await inventoryActorClient(supabase, actorId, isWriterCurrent);
      if (!isWriterCurrent()) return;
      dispatched = true;
      const result = await executeForgeEquipment(client, ownerId, row, slot, isWriterCurrent);
      hold.state = result.state === "obsolete" ? result.outcome || "uncertain" : result.state;
      if (!isWriterCurrent()) return;
      if (result.state === "confirmed") {
        setForgeNotice("Equipment change completed.");
        try {
          if (!await reconcileForge(client, hold)) throw Error("Readback unavailable");
        } catch { if (isWriterCurrent()) setForgeNotice("Equipment change completed; refresh equipment to reconcile readback."); }
      } else if (result.state === "rejected") {
        setForgeNotice("Equipment change rejected (" + result.code + "). Refresh equipment.");
        if (result.code === "42501") setWriterContext(previous => ({ ...previous, canEquip: false }));
      } else setForgeNotice("Equipment outcome is unknown. No automatic retry.");
    } catch {
      if (dispatched && hold.state === "pending") hold.state = "uncertain";
      if (isWriterCurrent()) setForgeNotice(dispatched ? "Equipment outcome is unknown. No automatic retry." : "Equipment session changed before submission.");
    } finally {
      if (!dispatched && forgeEquipmentHolds.get(forgeKey) === hold) forgeEquipmentHolds.delete(forgeKey);
      writer.current.busy = false;
      if (isWriterCurrent()) { setWriting(false); setForgeBlocked(forgeEquipmentHolds.has(forgeKey)); }
    }
  }

  async function toggleEquipped(rowId, nextVal) {
    if (!canEquip) return;

    const row = rows.find((r) => r.id === rowId);
    if (!row) return;
    const patch = {
      is_equipped: nextVal,
      equip_slot: nextVal ? (row?.equip_slot || inferEquipmentSlot(row, new Set(rows.filter((r) => r.is_equipped && r.id !== rowId).map((r) => r.equip_slot).filter(Boolean)))) : null,
      updated_at: new Date().toISOString(),
    };

    if (c33InventoryWriterCandidate) {
      if (forgeScope) await runForgeEquipment(row, patch.equip_slot);
      else await runWriter(client => setCanonicalEquipment(client, ownerType, ownerId, row, patch.equip_slot).then(() => undefined));
      return;
    }
    const { error } = await supabase.from("inventory_items").update(patch).eq("id", rowId);
    if (error) console.error("toggleEquipped", error);
    else await fetchInventory();
  }

  async function assignEquipSlot(rowId, nextSlot) {
    if (!canEquip) return;
    if (!EQUIPMENT_SLOTS.some((slot) => slot.key === nextSlot)) return;

    if (c33InventoryWriterCandidate) {
      const row = rows.find(item => item.id === rowId);
      if (row && forgeScope) await runForgeEquipment(row, nextSlot);
      else if (row) await runWriter(client => setCanonicalEquipment(client, ownerType, ownerId, row, nextSlot).then(() => undefined));
      return;
    }

    const { error } = await supabase
      .from("inventory_items")
      .update({ is_equipped: true, equip_slot: nextSlot, updated_at: new Date().toISOString() })
      .eq("id", rowId);

    if (error) console.error("assignEquipSlot", error);
    else await fetchInventory();
  }
  function parseTargetKey(key) {
    const s = String(key || "");
    const idx = s.indexOf(":");
    if (idx <= 0) return null;
    const type = s.slice(0, idx);
    const id = s.slice(idx + 1);
    if (!id) return null;
    return { type, id };
  }

  async function transferToTarget(rowId, targetKey, options = {}) {
    const target = parseTargetKey(targetKey);
    if (c33InventoryWriterCandidate) {
      const sent = await dispatchInventory([rowId], target);
      if (!sent && options.rethrow) throw Error("Inventory transfer did not complete.");
      return;
    }
    if (c33ProfileCandidate) return;
    if (!target) return;

    setErrorMsg(null);

    try {
      const { error } = await supabase.rpc("transfer_inventory_item_v1", {
        p_item_id: rowId,
        p_target_type: target.type,
        p_target_id: target.id,
      });

      if (error) {
        // Backward-compatible fallback for admin/non-player moves if the RPC has
        // not been installed in a local/dev database yet.
        if (!canTransferOut) throw error;
        const patch = {
          owner_type: target.type,
          owner_id: target.id,
          updated_at: new Date().toISOString(),
          user_id: target.type === "player" ? target.id : null,
          is_equipped: false,
          equip_slot: null,
        };
        const fallback = await supabase.from("inventory_items").update(patch).eq("id", rowId);
        if (fallback.error) throw fallback.error;
      }

      await fetchInventory();
    } catch (e) {
      console.error(e);
      setErrorMsg(e.message || "Move failed");
      if (options.rethrow) throw e;
    }
  }

  async function transferSelectedToTarget() {
    const target = parseTargetKey(bulkTargetKey);
    if (c33InventoryWriterCandidate) {
      if (await dispatchInventory(selectedIds, target)) clearSelection();
      return;
    }
    if (c33ProfileCandidate) return;
    if (!target) return;
    if (selectedIds.length === 0) return;

    setBulkBusy(true);
    setErrorMsg(null);

    try {
      const patch = {
        owner_type: target.type,
        owner_id: target.id,
        updated_at: new Date().toISOString(),
        user_id: target.type === "player" ? target.id : null,
      };

      const { error } = await supabase.from("inventory_items").update(patch).in("id", selectedIds);

      if (error) throw error;

      clearSelection();
      await fetchInventory();
    } catch (e) {
      console.error(e);
      setErrorMsg(e.message || "Bulk move failed");
    } finally {
      setBulkBusy(false);
    }
  }

  async function deleteItem(rowId) {
    if (!canDelete) return;
    if (!confirm("Delete this item?")) return;
    if (c33InventoryWriterCandidate) {
      const row = rows.find(item => item.id === rowId);
      if (row) await runWriter(client => deleteCanonicalInventoryItem(client, row));
      return;
    }

    const { error } = await supabase.from("inventory_items").delete().eq("id", rowId);
    if (error) console.error("deleteItem", error);
  }

  return (
    <div className="container my-4">
      {/* Admin inventory browser */}
      {isAdmin ? (
        <div className="card mb-4">
          <div className="card-body">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <div className="fw-semibold">Inventory Browser</div>
                <div className="text-muted small">Jump to any Player, NPC, or Merchant inventory.</div>
              </div>
            </div>

            <div className="row g-2 mt-2">
              <div className="col-12 col-md-4">
                <select
                  className="form-select form-select-sm"
                  value={ownerType === "player" ? ownerId || "" : ""}
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id) pushOwner("player", id);
                  }}
                >
                  <option value="">Players…</option>
                  {players.map((p) => (
                    <option key={p.user_id} value={p.user_id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-4">
                <select
                  className="form-select form-select-sm"
                  aria-label="NPC inventory owner"
                  value={ownerType === "npc" ? ownerId || "" : ""}
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id) pushOwner("npc", id);
                  }}
                >
                  <option value="">NPCs…</option>
                  {npcs.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-4">
                <select
                  className="form-select form-select-sm"
                  value={ownerType === "merchant" ? ownerId || "" : ""}
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id) pushOwner("merchant", id);
                  }}
                >
                  <option value="">Merchants…</option>
                  {merchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {ownerMeta && (
        <div className="card mb-4">
          <div className="card-body d-flex align-items-center gap-3 flex-wrap">
            <div className="rounded-circle overflow-hidden" style={{ width: 64, height: 64 }}>
              <img src={ownerMeta.imageUrl || "/placeholder.png"} alt="Avatar" className="img-fluid object-fit-cover" />
            </div>

            <div className="flex-grow-1">
              <div className="d-flex align-items-center gap-2">
                <h1 className="h5 m-0">{ownerMeta.name || "Inventory"}</h1>
                {!c33ProfileCandidate && ownerType === "player" && (isOwnInventory || isAdmin) ? (
                  <span className="badge bg-secondary">{walletLabel}</span>
                ) : null}
              </div>
              {ownerMeta.subtitle && <div className="text-muted small">{ownerMeta.subtitle}</div>}

              {!c33ProfileCandidate && isAdmin && ownerType === "player" && ownerId ? (
                <div className="mt-2 d-flex align-items-center flex-wrap gap-2">
                  <span className="small text-muted">Wallet GP</span>

                  <input
                    className="form-control form-control-sm"
                    style={{ width: 140 }}
                    value={walletEdit}
                    onChange={(e) => setWalletEdit(e.target.value)}
                    placeholder={walletLoading ? "Loading…" : "0"}
                    inputMode="decimal"
                    disabled={walletBusy || walletLoading}
                    title="Set to -1 for infinite"
                  />

                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={walletBusy || walletLoading}
                    onClick={async () => {
                      const n = Number(walletEdit);
                      if (!Number.isFinite(n)) {
                        setErrorMsg("Wallet value must be a number (use -1 for infinite).");
                        return;
                      }
                      if (n < 0 && n !== -1) {
                        setErrorMsg("Wallet cannot be negative (except -1 for infinite).");
                        return;
                      }

                      setWalletBusy(true);
                      setErrorMsg("");
                      try {
                        const res = await walletSet(n);
                        if (res?.error) throw res.error;
                        await walletRefresh();
                      } catch (e) {
                        console.error(e);
                        setErrorMsg(String(e?.message || e || "Failed to set wallet."));
                      } finally {
                        setWalletBusy(false);
                      }
                    }}
                    title="Set the player's GP balance"
                  >
                    Set
                  </button>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline-light"
                    disabled={walletBusy || walletLoading}
                    onClick={async () => {
                      setWalletBusy(true);
                      setErrorMsg("");
                      try {
                        setWalletEdit("-1");
                        const res = await walletSet(-1);
                        if (res?.error) throw res.error;
                        await walletRefresh();
                      } catch (e) {
                        console.error(e);
                        setErrorMsg(String(e?.message || e || "Failed to set wallet."));
                      } finally {
                        setWalletBusy(false);
                      }
                    }}
                    title="Set to infinite (-1)"
                  >
                    ∞
                  </button>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline-light"
                    disabled={walletBusy || walletLoading}
                    onClick={async () => {
                      setWalletBusy(true);
                      setErrorMsg("");
                      try {
                        await walletRefresh();
                        setWalletEdit(String(walletGp ?? ""));
                      } catch (e) {
                        console.error(e);
                        setErrorMsg(String(e?.message || e || "Failed to refresh wallet."));
                      } finally {
                        setWalletBusy(false);
                      }
                    }}
                    title="Reload wallet balance"
                  >
                    Refresh
                  </button>

                  {walletErr ? <span className="small text-danger">{walletErr}</span> : null}
                </div>
              ) : null}
            </div>

            {c33ProfileCandidate && ownerMeta.profileCharacterId && (
              <button type="button" className="btn btn-sm btn-outline-light ms-auto"
                onClick={() => openNpcProfile(ownerMeta.profileCharacterId)}>Open Profile</button>
            )}
            {c33ProfileCandidate && ownerMeta.linkedProfiles?.length > 1 && (
              <div role="group" aria-label="Linked character profiles" className="d-flex flex-wrap gap-2 ms-auto">
                {ownerMeta.linkedProfiles.map(({ id, name }) => (
                  <button key={id} type="button" className="btn btn-sm btn-outline-light"
                    onClick={() => openNpcProfile(id)}>Open Profile for {name}</button>
                ))}
              </div>
            )}
            {ownerMeta.backHref && (c33ProfileCandidate ? (
              <Link className="btn btn-sm btn-outline-light" href={ownerMeta.backHref}>Manage in NPC page</Link>
            ) : (
              <a className="btn btn-sm btn-outline-light ms-auto" href={ownerMeta.backHref}>
                &larr; Back
              </a>
            ))}
          </div>
        </div>
      )}

      {!canView && (c33ProfileCandidate && !ownerResolved
        ? <p role="status">Loading inventory access…</p>
        : <div className="alert alert-warning">You do not have permission to view this inventory.</div>)}

      {showTradePanel && (
        <>
          <h2 className="h6 mb-3">Trade Requests</h2>
          <div className="mb-4">
            <TradeRequestsPanel />
          </div>
        </>
      )}

      {canView && (
        <>
          <EquipmentDiagram
            rows={rows}
            ownerName={ownerMeta?.name || "Character"}
            canManage={canEquip && !equipmentDisabled}
            canTransfer={!writing && (c33InventoryWriterCandidate ? sendTargets.length > 0 : canWriteInventory || canTransferOut)}
            transferTargets={c33InventoryWriterCandidate ? sendTargets.map(target => ({
              key: target.kind + ":" + target.id, label: target.name, group: target.kind === "npc" ? "NPCs" : "Players",
            })) : [
              ...players
                .filter((p) => p.user_id && !(ownerType === "player" && p.user_id === ownerId))
                .map((p) => ({ key: `player:${p.user_id}`, label: p.name || "Player", group: "Players" })),
              ...npcs
                .filter((n) => n.id && !(ownerType === "npc" && String(n.id) === String(ownerId)))
                .map((n) => ({ key: `npc:${n.id}`, label: n.name || "NPC", group: "NPCs" })),
              ...(isAdmin
                ? merchants
                    .filter((m) => m.id && !(ownerType === "merchant" && String(m.id) === String(ownerId)))
                    .map((m) => ({ key: `merchant:${m.id}`, label: m.name || "Merchant", group: "Merchants" }))
                : []),
            ]}
            onTransferItem={(rowId, targetKey) => transferToTarget(rowId, targetKey, { rethrow: true })}
            onUnequip={(rowId) => toggleEquipped(rowId, false)}
            onToggleEquip={toggleEquipped}
            onAssignEquipSlot={assignEquipSlot}
          />

          {forgeScope && (
            <section aria-label="Forge equipment status" className="mb-3">
              <button type="button" className="btn btn-sm btn-outline-light" disabled={writing} onClick={refreshForge}>Refresh equipment</button>
              {forgeBlocked && <p role="status">Equipment changes blocked until reconciliation.</p>}
              {forgeNotice && <p role="status">{forgeNotice}</p>}
            </section>
          )}
          {c33InventoryWriterCandidate && receipt && (
            <section className="card p-3 mb-3" aria-label="Transfer request">
              <p role="status">Transfer {receipt.status}</p>
              <div className="d-flex gap-2">
                <button className="btn btn-sm btn-outline-light" disabled={writing}
                  onClick={() => refreshReceipt()}>Refresh transfer status</button>
                {receipt.single && receipt.status === "pending" && (
                  <button className="btn btn-sm btn-outline-warning" disabled={writing}
                    onClick={() => refreshReceipt(true)}>Cancel offer</button>
                )}
              </div>
            </section>
          )}
          {c33InventoryWriterCandidate && offers.length > 0 && (
            <section className="card p-3 mb-3" aria-label="Pending item offers">
              {offers.map(offer => (
                <div key={offer.request_id} className="d-flex gap-2 align-items-center">
                  <span>{offer.item_name}</span>
                  <button className="btn btn-sm btn-outline-success" disabled={writing}
                    onClick={() => decideOffer(offer.request_id, true)}>Accept offer</button>
                  <button className="btn btn-sm btn-outline-warning" disabled={writing}
                    onClick={() => decideOffer(offer.request_id, false)}>Decline offer</button>
                </div>
              ))}
            </section>
          )}
          <InventoryList>
          <h2 className="h6 mb-3">Inventory List</h2>

          {canBulkMove && rows.length > 0 && (
            <div className="card mb-3">
              <div className="card-body d-flex align-items-center gap-2 flex-wrap">
                <div className="small text-muted">Selected: {selectedIds.length}</div>

                <button type="button" className="btn btn-sm btn-outline-light" onClick={selectAll}>
                  Select all
                </button>
                <button type="button" className="btn btn-sm btn-outline-light" onClick={clearSelection}>
                  Clear
                </button>

                <div className="ms-auto d-flex align-items-center gap-2 flex-wrap">
                  <select
                    className="form-select form-select-sm"
                    style={{ minWidth: 220 }}
                    value={bulkTargetKey}
                    onChange={(e) => setBulkTargetKey(e.target.value)}
                  >
                    <option value="">Move selected to…</option>

                    {c33InventoryWriterCandidate ? sendTargets.map(target => (
                        <option key={target.kind + ":" + target.id} value={target.kind + ":" + target.id}>{target.name}</option>
                      )) : <><optgroup label="Players">
                      {players.map((p) => (
                        <option key={p.user_id} value={`player:${p.user_id}`}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>

                    <optgroup label="NPCs">
                      {npcs.map((n) => (
                        <option key={n.id} value={`npc:${n.id}`}>
                          {n.name}
                        </option>
                      ))}
                    </optgroup>

                    <optgroup label="Merchants">
                      {merchants.map((m) => (
                        <option key={m.id} value={`merchant:${m.id}`}>
                          {m.name}
                        </option>
                      ))}
                    </optgroup></>}
                  </select>

                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={writing || bulkBusy || !bulkTargetKey || selectedIds.length === 0}
                    onClick={transferSelectedToTarget}
                    title="Moves selected gear items to the chosen target (removes from this inventory)"
                  >
                    {bulkBusy ? "Moving…" : "Move"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {loadingInv ? (
            <div className="text-muted">Loading…</div>
          ) : rows.length === 0 ? (
            <div className="text-muted fst-italic">No items yet.</div>
          ) : (
            <div className="row g-3">
              {rows.map((row) => {
                const isFocus = focusId && row.id === focusId;
                const payload = row.card_payload || {};
                const isSelected = selectedIds.includes(row.id);

                return (
                  <div
                    key={row.id}
                    className="col-6 col-md-4 col-lg-3 d-flex"
                    style={
                      isFocus
                        ? {
                            outline: "2px solid rgba(255,255,255,0.65)",
                            boxShadow: "0 0 0 3px rgba(120,70,200,0.35)",
                            borderRadius: "12px",
                          }
                        : {}
                    }
                  >
                    <div className="w-100 d-flex flex-column">
                      <div className="d-flex align-items-center justify-content-between mb-1">
                        {canBulkMove ? (
                          <label className="small text-muted d-flex align-items-center gap-2" style={{ cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              className="form-check-input m-0"
                              checked={isSelected}
                              onChange={() => toggleSelected(row.id)}
                            />
                            Select
                          </label>
                        ) : (
                          <span />
                        )}

                        {row.is_equipped ? <span className="badge bg-success">Equipped</span> : null}
                      </div>

                      <div className="card-compact">
                        <ItemCard item={{ ...payload, card_payload: payload, _invRow: row }} />
                      </div>

                      <div className="mt-2 d-flex flex-wrap gap-1">
                        {canEquip && (
                          <>
                            <button
                              className={`btn btn-sm ${row.is_equipped ? "btn-success" : "btn-outline-light"}`}
                              disabled={equipmentDisabled}
                              onClick={() => toggleEquipped(row.id, !row.is_equipped)}
                            >
                              {row.is_equipped ? "Equipped" : "Equip"}
                            </button>

                            {row.is_equipped ? (
                              <select
                                className="form-select form-select-sm equipment-slot-picker"
                                disabled={equipmentDisabled}
                                value={row.equip_slot || inferEquipmentSlot(row)}
                                onChange={(e) => assignEquipSlot(row.id, e.target.value)}
                                title="Choose where this item is equipped on the diagram"
                              >
                                {EQUIPMENT_SLOTS.map((slot) => (
                                  <option key={slot.key} value={slot.key}>
                                    {slot.label}
                                  </option>
                                ))}
                              </select>
                            ) : null}
                          </>
                        )}

                        {canWriteInventory && isOwnInventory && <OfferTradeButton row={row} />}

                        {canDelete && (
                          <button className="btn btn-sm btn-outline-danger" disabled={writing} onClick={() => deleteItem(row.id)}>
                            Delete
                          </button>
                        )}

                        {c33InventoryWriterCandidate && sendTargets.length > 0 && (
                          <select aria-label={"Send " + row.item_name} className="form-select form-select-sm"
                            disabled={writing} value="" onChange={event => transferToTarget(row.id, event.target.value)}>
                            <option value="">Send…</option>
                            {sendTargets.map(target => <option key={target.kind + ":" + target.id}
                              value={target.kind + ":" + target.id}>{target.name}</option>)}
                          </select>
                        )}
                        {canTransferOut ? (
                          <select
                            className="form-select form-select-sm"
                            style={{ minWidth: 170 }}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val) transferToTarget(row.id, val);
                            }}
                            defaultValue=""
                          >
                            <option value="">Move…</option>
                            <optgroup label="Players">
                              {players.map((p) => (
                                <option key={p.user_id} value={`player:${p.user_id}`}>
                                  {p.name}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="NPCs">
                              {npcs.map((c) => (
                                <option key={c.id} value={`npc:${c.id}`}>
                                  {c.name}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Merchants">
                              {merchants.map((c) => (
                                <option key={c.id} value={`merchant:${c.id}`}>
                                  {c.name}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </InventoryList>
        </>
      )}

      {errorMsg && <div className="alert alert-danger mt-3">{errorMsg}</div>}
    </div>
  );
}

// Keep ownership semantics on the existing read path. Stage 4 character
// rows remain filtered by PostgREST RLS, even when a Profile is visible.
async function readStagedInventoryOwner({ actorId, ownerType, ownerId, isCurrent }) {
  const blank = { meta: null, admin: false, canView: false };
  if (!NPC_UUID_RE.test(ownerId)) return blank;
  const role = await readTownGameManagerCapabilitiesCandidate(supabase, { isCurrent });
  if (role.status !== "ok" || role.actorId !== actorId) return blank;
  const admin = role.capabilities.canManageCharacterInventory;
  async function stillSigned() {
    if (!isCurrent()) return false;
    const user = await supabase.auth.getUser();
    return isCurrent() && !user.error && user.data?.user?.id === actorId;
  }

  if (ownerType === "player") {
    const own = ownerId === actorId;
    if (!own && !admin) return blank;
    const [player, linked] = await Promise.all([
      supabase.from("players").select("name").eq("user_id", ownerId).maybeSingle(),
      own ? inventoryActorClient(supabase, actorId, isCurrent)
        .then(signed => signed.rpc("get_my_player_characters_v2")).catch(() => null) : null,
    ]);
    if (!await stillSigned()) return blank;
    // This RPC lists eligible links, including delegated access. Only keep
    // navigation metadata. The selected Profile independently authorizes Sheet and Story.
    const linkedProfiles = !linked?.error && Array.isArray(linked?.data)
      ? linked.data.filter(row => NPC_UUID_RE.test(row?.id) && typeof row?.name === "string")
        .map(({ id, name }) => ({ id, name }))
      : [];
    const character = linkedProfiles.length === 1 ? linkedProfiles[0] : null;
    return { admin, canView: true, meta: {
      name: player.data?.name || character?.name || "Player inventory",
      profileCharacterId: character?.id, linkedProfiles,
    } };
  }

  const args = { p_character_id: ownerId };
  const [profile, permission] = await Promise.all([
    supabase.rpc("get_npc_profile_visible_v1", args),
    supabase.from("character_permissions").select("can_inventory,can_edit")
      .eq("character_id", ownerId).eq("user_id", actorId).maybeSingle(),
  ]);
  if (!await stillSigned()) return blank;
  const row = profile.data;
  if (profile.error || row?.id !== ownerId || (ownerType !== "character" && row.kind !== ownerType)) {
    return { ...blank, admin };
  }
  const permitted = !permission.error && (permission.data?.can_inventory || permission.data?.can_edit);
  return { admin, canView: admin || (ownerType !== "merchant" && Boolean(permitted)), meta: {
    name: row.name,
    subtitle: [row.race, row.role, row.affiliation, row.status].filter(Boolean).join(" • "),
    profileCharacterId: row.id,
    backHref: "/npcs?focus=" + encodeURIComponent(row.kind + ":" + row.id),
  } };
}
