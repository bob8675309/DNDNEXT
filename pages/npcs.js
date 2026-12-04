// pages\npcs.js
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../utils/supabaseClient";
import C33NpcProfileHost, { useC33Actor } from "../components/C33NpcProfileHost";
import AdminCharacterPermissionsPanel from "../components/character/AdminCharacterPermissionsPanel";
import { c33Narrative, readC33Profile, saveC33Manager, verifyC33Print } from "../utils/c33ManagerWrite";
import { readTownGameManagerCapabilitiesCandidate } from "../utils/c34/t31GameManagerRoleProfileCandidate.mjs";
import { c33ProfileCandidate } from "../utils/c33ProfileCandidate";
import CharacterSheetPanel from "../components/CharacterSheetPanel";
import CharacterSheetRollResult from "../components/CharacterSheetRollResult";
import useNpcSheetActionData from "../hooks/useNpcSheetActionData";
import { deriveEquippedItemEffects, hashEquippedRowsForKey } from "../utils/equipmentEffects";
import MapIconPicker from "../components/MapIconPicker";
import SpritePickerModal from "../components/SpritePickerModal";
import KindPicker from "../components/KindPicker";
import NewNpcModal from "../components/NewNpcModal";
import PortraitPickerModal from "../components/PortraitPickerModal";
import NpcPanel from "../components/character/CharacterInteractionPanel";
import { MAP_ICONS_BUCKET, LOCAL_FALLBACK_ICON, mapIconDisplay } from "../utils/mapIcons";
import { resolveCharacterPortrait } from "../utils/characterPortraits";
import { loadCharacterSecrets, saveCharacterSecret } from "../utils/characterSecrets";
import { isCurrentNpcSelectionRequest, normalizeNpcSelectionKey } from "../utils/npcSelectionGuard";
import { settleWithDeadline } from "../utils/settleWithDeadline";

const glassPanelStyle = {
  background: "rgba(8, 10, 16, 0.88)",
  border: "1px solid rgba(255,255,255,0.12)",
  boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
};

const MUTED = "rgba(255,255,255,0.72)";
const DIM = "rgba(255,255,255,0.60)";
const BORDER = "rgba(255,255,255,0.12)";

const NPC_SPRITE_BUCKET = "map-icons";

function publicNpcSpriteUrl(spritePath) {
  const clean = safeStr(spritePath);
  if (!clean) return LOCAL_FALLBACK_ICON;
  try {
    return supabase.storage.from(NPC_SPRITE_BUCKET).getPublicUrl(clean).data?.publicUrl || LOCAL_FALLBACK_ICON;
  } catch {
    return LOCAL_FALLBACK_ICON;
  }
}

function safeStr(v) {
  return String(v ?? "").trim();
}

function isSupabaseMissingTable(err) {
  const msg = String(err?.message || "");
  return msg.includes("relation") && msg.includes("does not exist");
}

function deepClone(obj) {
  try {
    return structuredClone(obj ?? {});
  } catch {
    return JSON.parse(JSON.stringify(obj ?? {}));
  }
}

function jsonEqual(a, b) {
  try {
    return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  } catch {
    return false;
  }
}

//  roster key helpers
const keyOf = (type, id) => `${type}:${String(id)}`;
const parseKey = (k) => {
  const [type, ...rest] = String(k || "").split(":");
  return { type, id: rest.join(":") };
};

function buildMetaLine({ selected, role, affiliation, sheetDraft }) {
  const parts = [];

  const race = safeStr(selected?.race);
  if (race) parts.push(race);

  const r = safeStr(role);
  if (r) parts.push(r);

  const aff = safeStr(affiliation);
  if (aff) parts.push(aff);

  const s = sheetDraft || {};
  const meta = s && typeof s === "object" && s.meta && typeof s.meta === "object" ? s.meta : {};

  const alignment = safeStr(s.alignment ?? meta.alignment);
  if (alignment) parts.push(alignment);

  const className = safeStr(s.className ?? s.class ?? meta.className ?? meta.class);
  const level = Number.isFinite(Number(s.level ?? meta.level)) ? Number(s.level ?? meta.level) : null;
  if (className && level != null) parts.push(`${className} Lvl ${level}`);
  else if (className) parts.push(className);

  const xp = Number.isFinite(Number(s.xp ?? meta.xp)) ? Number(s.xp ?? meta.xp) : null;
  const xpNext = Number.isFinite(Number(s.xpNext ?? s.xpToNext ?? meta.xpNext ?? meta.xpToNext))
    ? Number(s.xpNext ?? s.xpToNext ?? meta.xpNext ?? meta.xpToNext)
    : null;

  if (xp != null && xpNext != null) parts.push(`XP ${xp}/${xpNext}`);
  else if (xp != null) parts.push(`XP ${xp}`);

  return parts.filter(Boolean).join(" • ");
}

function pickNameFromRow(row) {
  const payload = row?.card_payload || {};
  return safeStr(payload.item_name || payload.name || row?.item_name || row?.name || "");
}

function aggregateItemBonuses(rows) {
  const bonuses = { ac: 0, savesAll: 0, saves: {}, skillsAll: 0, skills: {} };

  for (const row of rows || []) {
    const p = row?.card_payload || {};

    // tolerate a few possible shapes
    const bonusAc = Number(p.bonusAc ?? p.acBonus ?? p.bonus_ac ?? 0) || 0;
    const bonusSavingThrow = Number(p.bonusSavingThrow ?? p.saveBonus ?? p.bonus_saving_throw ?? 0) || 0;

    bonuses.ac += bonusAc;
    bonuses.savesAll += bonusSavingThrow;

    const mods = p.modifiers || {};

    if (mods.saves && typeof mods.saves === "object") {
      for (const k of Object.keys(mods.saves)) {
        const val = Number(mods.saves[k]) || 0;
        if (k === "all") bonuses.savesAll += val;
        else bonuses.saves[k] = (Number(bonuses.saves[k]) || 0) + val;
      }
    }

    if (mods.checks && typeof mods.checks === "object") {
      for (const k of Object.keys(mods.checks)) {
        const val = Number(mods.checks[k]) || 0;
        if (k === "all") bonuses.skillsAll += val;
        else bonuses.skills[k] = (Number(bonuses.skills[k]) || 0) + val;
      }
    }
  }

  return bonuses;
}

function buildEquipmentBreakdown(rows) {
  const out = [];

  for (const row of rows || []) {
    const name = pickNameFromRow(row) || "Unnamed item";
    const p = row?.card_payload || {};
    const parts = [];

    const bonusAc = Number(p.bonusAc ?? p.acBonus ?? p.bonus_ac ?? 0) || 0;
    const bonusSavingThrow = Number(p.bonusSavingThrow ?? p.saveBonus ?? p.bonus_saving_throw ?? 0) || 0;

    if (bonusAc) parts.push(`${bonusAc >= 0 ? "+" : ""}${bonusAc} AC`);
    if (bonusSavingThrow) parts.push(`${bonusSavingThrow >= 0 ? "+" : ""}${bonusSavingThrow} all saves`);

    const mods = p.modifiers || {};

    if (mods.saves && typeof mods.saves === "object") {
      for (const k of Object.keys(mods.saves)) {
        const val = Number(mods.saves[k]) || 0;
        if (!val) continue;
        if (k === "all") parts.push(`${val >= 0 ? "+" : ""}${val} all saves`);
        else parts.push(`${val >= 0 ? "+" : ""}${val} ${k.toUpperCase()} saves`);
      }
    }

    if (mods.checks && typeof mods.checks === "object") {
      for (const k of Object.keys(mods.checks)) {
        const val = Number(mods.checks[k]) || 0;
        if (!val) continue;
        if (k === "all") parts.push(`${val >= 0 ? "+" : ""}${val} all checks`);
        else parts.push(`${val >= 0 ? "+" : ""}${val} ${k} checks`);
      }
    }

    if (parts.length) out.push(`${name}: ${parts.join(", ")}`);
  }

  return out;
}

export default function NpcsPage() {
  const actorId = useC33Actor(c33ProfileCandidate);
  if (c33ProfileCandidate && !actorId) {
    return <main className="npcs-page-root container py-3"><h1>NPCs</h1><p>Sign in to view character profiles.</p></main>;
  }
  return <NpcManager key={actorId ?? "default"} actorId={actorId} />;
}

const candidateRosterColumns = "id,name,kind,race,role,affiliation,status,location_id,tags,description,portrait_url,portrait_storage_path,portrait_thumb_url,portrait_shop_url,portrait_source,image_url,storefront_enabled";

function NpcManager({ actorId }) {
  const [profileRevision, setProfileRevision] = useState(0);
  const [managerSnapshot, setManagerSnapshot] = useState(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [userId, setUserId] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [players, setPlayers] = useState([]);
  const [locations, setLocations] = useState([]);

  const [npcs, setNpcs] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [merchantProfiles, setMerchantProfiles] = useState(new Map());
  const [mapIcons, setMapIcons] = useState([]);
  const [charPerm, setCharPerm] = useState(null);
 // merchant_id -> profile row

  const [selectedKey, setSelectedKey] = useState(null); // "npc:id" or "merchant:uuid"
  const selectedKeyRef = useRef("");
  const selectionEpochRef = useRef(0);
  const sheetRequestRef = useRef(0);
  const equipmentRequestRef = useRef(0);
  const notesRequestRef = useRef(0);
  const sheetCacheRef = useRef(new Map());
  const [sheetCacheReady, setSheetCacheReady] = useState(false);

  // selected sheet + notes
  const [sheet, setSheet] = useState(null);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetLoadError, setSheetLoadError] = useState("");
  const [sheetReloadToken, setSheetReloadToken] = useState(0);

  // Controlled draft/edit mode
  const [sheetDraft, setSheetDraft] = useState({});
  const [sheetEditMode, setSheetEditMode] = useState(false);

  // narrative/profile fields stored outside the sheet JSON
  const [detailsBase, setDetailsBase] = useState(null);
  const [detailsDraft, setDetailsDraft] = useState(null);

  const [notes, setNotes] = useState([]);
  const [notesEnabled, setNotesEnabled] = useState(true);

  // filters
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // new note
  const [noteScope, setNoteScope] = useState("private"); // private/shared
  const [noteAllPlayers, setNoteAllPlayers] = useState(true);
  const [noteVisibleTo, setNoteVisibleTo] = useState([]);
  const [noteBody, setNoteBody] = useState("");

  const [lastRoll, setLastRoll] = useState(null);

  // Control visibility of the new NPC creation modal
  const [showNewNpcModal, setShowNewNpcModal] = useState(false);
  const [profilePanelOpen, setProfilePanelOpen] = useState(false);
  const closeCandidateProfile = () => setProfilePanelOpen(false);
  const [profilePanelInitialView, setProfilePanelInitialView] = useState("profile");
  const [spritePickerOpen, setSpritePickerOpen] = useState(false);
  const [portraitPickerOpen, setPortraitPickerOpen] = useState(false);

  // Equipped items for selected NPC or merchant (display-only overlays)
  const [equippedRows, setEquippedRows] = useState([]);

  const retrySelectedSheet = useCallback(() => {
    const normalized = normalizeNpcSelectionKey(selectedKeyRef.current);
    if (!normalized) return;
    const id = parseKey(normalized)?.id;
    if (id) sheetCacheRef.current.delete(String(id));
    sheetRequestRef.current += 1;
    setSheetLoadError("");
    setSheetLoading(true);
    setSheetReloadToken((value) => value + 1);
  }, []);

  const selectCharacterKey = useCallback((nextKey) => {
    const normalized = normalizeNpcSelectionKey(nextKey);
    if (selectedKeyRef.current === normalized) return;

    selectedKeyRef.current = normalized;
    selectionEpochRef.current += 1;
    sheetRequestRef.current += 1;
    equipmentRequestRef.current += 1;
    notesRequestRef.current += 1;

    // Clear every identity-bound surface in the same React batch as the
    // selection change. The next character must never inherit the prior
    // character's draft, armor, equipment, notes, or roll result.
    const selectedId = parseKey(normalized)?.id;
    const hasCachedSheet = !c33ProfileCandidate && Boolean(selectedId) && sheetCacheRef.current.has(String(selectedId));
    const cachedSheet = hasCachedSheet ? deepClone(sheetCacheRef.current.get(String(selectedId)) || {}) : null;

    if (c33ProfileCandidate) {
      setManagerSnapshot(null);
      setDetailsBase(null);
      setDetailsDraft(null);
      setCharPerm(null);
      setProfilePanelOpen(false);
    }
    setSheet(cachedSheet);
    setSheetDraft(cachedSheet ? deepClone(cachedSheet) : {});
    setSheetEditMode(false);
    setEquippedRows([]);
    setNotes([]);
    setLastRoll(null);
    setSheetLoadError("");
    setSheetLoading(Boolean(normalized) && !hasCachedSheet);
    setSelectedKey(normalized || null);
  }, []);

  const ownerInfo = parseKey(selectedKey);
  const inventoryHref =
    ownerInfo?.type && ownerInfo?.id
      ? `/inventory?ownerType=${encodeURIComponent(ownerInfo.type)}&ownerId=${encodeURIComponent(ownerInfo.id)}`
      : "";

  useEffect(() => {
    if (c33ProfileCandidate) {
      setSheetCacheReady(true);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("character_sheets")
        .select("character_id,sheet");
      if (cancelled) return;
      if (error) {
        console.error(error);
        setSheetCacheReady(true);
        return;
      }
      const cache = new Map();
      for (const row of data || []) {
        if (row?.character_id && row?.sheet && typeof row.sheet === "object") {
          cache.set(String(row.character_id), deepClone(row.sheet));
        }
      }
      sheetCacheRef.current = cache;
      setSheetCacheReady(true);

      const activeKey = normalizeNpcSelectionKey(selectedKeyRef.current);
      const activeId = parseKey(activeKey)?.id;
      if (activeKey && activeId && cache.has(String(activeId))) {
        const snapshot = deepClone(cache.get(String(activeId)) || {});
        setSheet(snapshot);
        setSheetDraft(deepClone(snapshot));
        setSheetEditMode(false);
        setSheetLoadError("");
        setSheetLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Keep the editable draft in sync only when a validated sheet response is
  // accepted. Selection changes clear the draft through selectCharacterKey;
  // they must not copy the previous character's sheet into the new identity.
  useEffect(() => {
    setSheetDraft(deepClone(sheet || {}));
    setSheetEditMode(false);
    const activeId = parseKey(selectedKeyRef.current)?.id;
    if (activeId && sheet && typeof sheet === "object") {
      sheetCacheRef.current.set(String(activeId), deepClone(sheet));
    }
  }, [sheet]);

  const locationNameById = useMemo(() => {
    const m = new Map();
    for (const l of locations || []) m.set(String(l.id), l.name);
    return m;
  }, [locations]);

  /* ------------------- load auth/admin ------------------- */
  const loadAuth = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth?.user || null;
    setUserId(user?.id || null);

    if (!user) {
      setIsAdmin(false);
      return;
    }

    if (c33ProfileCandidate) {
      const result = await readTownGameManagerCapabilitiesCandidate(supabase);
      if (alive.current && result.actorId === actorId) setIsAdmin(result.capabilities.isGameManager);
      return;
    }

    // Prefer SECURITY DEFINER RPC (works even if user_profiles is RLS-restricted).
    const { data: adminVal, error: adminErr } = await supabase.rpc("is_admin", { uid: user.id });
    if (!adminErr) {
      setIsAdmin(!!adminVal);
      return;
    }

    // Fallback to user_profiles for older DB installs.
    const { data: prof, error: profErr } = await supabase.from("user_profiles").select("role").eq("id", user.id).maybeSingle();
    if (profErr) return setIsAdmin(false);
    setIsAdmin(prof?.role === "admin");
  }, [actorId]);

  /* ------------------- load basics ------------------- */
  const loadPlayers = useCallback(async () => {
    const res = await supabase.from("players").select("user_id,name").order("name", { ascending: true });
    if (!res.error) setPlayers(res.data || []);
  }, []);

  const loadLocations = useCallback(async () => {
    // Include x/y so NPCs/merchants can be placed at a location immediately when toggled onto the map.
    // Include npcs so assignment updates do not accidentally overwrite the location roster JSON with a one-person list.
    const res = await supabase.from("locations").select("id,name,x,y,npcs").order("id");
    if (!res.error) setLocations(res.data || []);
  }, []);

  const loadMapIcons = useCallback(async () => {
    // Prefer the expanded shape (Option 2) but gracefully fall back if columns are missing.
    let res = await supabase
      .from("map_icons")
      .select("id,name,is_active,sort_order,category,storage_path,metadata")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (res.error && (res.error.code === "42703" || String(res.error.message || "").includes("metadata"))) {
      res = await supabase
        .from("map_icons")
        .select("id,name,is_active,sort_order,category,storage_path")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });
    }

    const { data, error } = res;

    if (error) {
      if (!isSupabaseMissingTable(error)) console.error(error);
      setMapIcons([]);
      return;
    }

    setMapIcons(data || []);
  }, []);


  const loadNpcs = useCallback(async () => {
    if (c33ProfileCandidate) {
      const { data, error } = await supabase.from("characters").select(candidateRosterColumns)
        .eq("kind", "npc").order("name");
      if (alive.current) setNpcs(error ? [] : data || []);
      return;
    }
    const res = await supabase
      .from("characters")
      .select(
        [
          "id",
          "name",
          "kind",
          "race",
          "role",
          "affiliation",
          "status",
          "location_id",
          "tags",
          "description",
          "background",
          "motivation",
          "quirk",
          "mannerism",
          "voice",
          "map_icon_id",
          "portrait_url",
          "portrait_storage_path",
          "portrait_thumb_url",
          "portrait_shop_url",
          "portrait_source",
          "image_url",
          "sprite_path",
          "sprite_scale",
          "camp_sprite_path",
          "updated_at",
          "is_hidden",
          "x",
          "y",
          "roaming_speed",
          "last_known_location_id",
          "projected_destination_id",
          "portrait_url",
          "portrait_storage_path",
          "portrait_thumb_url",
          "portrait_shop_url",
          "portrait_source",
          "image_url",
          "sprite_path",
          "sprite_scale",
          "camp_sprite_path",
        ].join(",")
      )
      .eq("kind", "npc")
      .order("name", { ascending: true });

    const { data, error } = res;

    if (error) {
      console.error(error);
      setNpcs([]);
      return;
    }

    let secretById = new Map();
    try {
      secretById = await loadCharacterSecrets(supabase, (data || []).map((row) => row.id));
    } catch (secretError) {
      console.warn("Could not load protected NPC secrets", secretError);
    }
    const rows = (data || []).map((r) => ({
      ...r,
      secret: secretById.get(String(r.id)) || "",
      status: r.is_hidden ? "hidden" : r.status || "alive",
    }));

    setNpcs(rows);
  }, []);

  const loadMerchants = useCallback(async () => {
    if (c33ProfileCandidate) {
      const { data, error } = await supabase.from("characters").select(candidateRosterColumns)
        .eq("kind", "merchant").order("name");
      if (alive.current) setMerchants(error ? [] : data || []);
      return;
    }
    const res = await supabase
      .from("characters")
      .select(
        [
          "id",
          "name",
          "kind",
          "location_id",
          "last_known_location_id",
          "projected_destination_id",
          "portrait_url",
          "portrait_storage_path",
          "portrait_thumb_url",
          "portrait_shop_url",
          "portrait_source",
          "image_url",
          "sprite_path",
          "sprite_scale",
          "camp_sprite_path",
          "x",
          "y",
          "roaming_speed",
          "state",
          "route_mode",
          "status",
          "storefront_enabled",
          "map_icon_id",
          "portrait_url",
          "portrait_storage_path",
          "portrait_thumb_url",
          "portrait_shop_url",
          "portrait_source",
          "image_url",
          "sprite_path",
          "sprite_scale",
          "camp_sprite_path",
          "is_hidden",
          "updated_at",
        ].join(",")
      )
      .eq("kind", "merchant")
      .order("updated_at", { ascending: false });

    const { data, error } = res;

    if (error) {
      console.error(error);
      setMerchants([]);
      return;
    }

    const rows = (data || []).map((r) => ({
      ...r,
      status: r.is_hidden ? "hidden" : r.status || "alive",
    }));

    setMerchants(rows);
  }, []);

  const loadMerchantProfiles = useCallback(async () => {
    if (c33ProfileCandidate) return;
    const res = await supabase
      .from("characters")
      .select(
        [
          "id",
          "race",
          "role",
          "affiliation",
          "description",
          "background",
          "motivation",
          "quirk",
          "mannerism",
          "voice",
          "tags",
          "status",
          "portrait_url",
          "portrait_storage_path",
          "portrait_thumb_url",
          "portrait_shop_url",
          "portrait_source",
          "image_url",
          "updated_at",
        ].join(",")
      )
      .eq("kind", "merchant");

    const { data, error } = res;

    if (error) {
      console.error(error);
      setMerchantProfiles(new Map());
      return;
    }

    let secretById = new Map();
    try {
      secretById = await loadCharacterSecrets(supabase, (data || []).map((row) => row.id));
    } catch (secretError) {
      console.warn("Could not load protected merchant secrets", secretError);
    }
    const m = new Map();
    for (const row of data || []) {
      row.secret = secretById.get(String(row.id)) || "";
      m.set(String(row.id), row);
    }
    setMerchantProfiles(m);
  }, []);

  /* ------------------- roster merge ------------------- */
  const roster = useMemo(() => {
    const list = [];

    for (const n of npcs || []) {
      list.push({
        type: "npc",
        id: String(n.id),
        name: n.name,
        kind: n.kind || "npc",
        race: n.race,
        role: n.role,
        affiliation: n.affiliation,
        status: n.status || "alive",
        location_id: n.location_id ?? null,
        last_known_location_id: n.last_known_location_id ?? null,
        projected_destination_id: n.projected_destination_id ?? null,
        map_icon_id: n.map_icon_id ?? null,
        portrait_url: n.portrait_url || null,
        portrait_storage_path: n.portrait_storage_path || null,
        portrait_thumb_url: n.portrait_thumb_url || null,
        portrait_shop_url: n.portrait_shop_url || null,
        portrait_source: n.portrait_source || null,
        image_url: n.image_url || null,
        sprite_path: n.sprite_path || null,
        sprite_scale: n.sprite_scale ?? null,
        camp_sprite_path: n.camp_sprite_path || null,
        is_hidden: !!n.is_hidden,
        x: typeof n.x === "number" ? n.x : Number(n.x) || 0,
        y: typeof n.y === "number" ? n.y : Number(n.y) || 0,
        roaming_speed: typeof n.roaming_speed === "number" ? n.roaming_speed : Number(n.roaming_speed) || 0,
        description: n.description,
        background: n.background,
        motivation: n.motivation,
        quirk: n.quirk,
        mannerism: n.mannerism,
        voice: n.voice,
        secret: n.secret,
        tags: n.tags,
        updated_at: n.updated_at,
      });
    }

    for (const m of merchants || []) {
      const prof = merchantProfiles.get(String(m.id)) || {};
      list.push({
        type: "merchant",
        id: String(m.id),
        name: m.name,
        kind: m.kind || "merchant",
        race: prof.race || null,
        role: prof.role || "Merchant",
        affiliation: prof.affiliation || null,
        status: prof.status || (m.is_hidden ? "hidden" : "alive"),
        location_id: m.location_id ?? m.last_known_location_id ?? null,
        last_known_location_id: m.last_known_location_id ?? null,
        projected_destination_id: m.projected_destination_id ?? null,
        map_icon_id: m.map_icon_id ?? null,
        portrait_url: m.portrait_url || prof.portrait_url || null,
        portrait_storage_path: m.portrait_storage_path || prof.portrait_storage_path || null,
        portrait_thumb_url: m.portrait_thumb_url || prof.portrait_thumb_url || null,
        portrait_shop_url: m.portrait_shop_url || prof.portrait_shop_url || null,
        portrait_source: m.portrait_source || prof.portrait_source || null,
        image_url: m.image_url || prof.image_url || null,
        sprite_path: m.sprite_path || null,
        sprite_scale: m.sprite_scale ?? null,
        camp_sprite_path: m.camp_sprite_path || null,
        merchant_state: m.state || null,
        merchant_route_mode: m.route_mode || null,
        storefront_enabled: !!m.storefront_enabled,
        is_hidden: !!m.is_hidden,
        x: typeof m.x === "number" ? m.x : Number(m.x) || 0,
        y: typeof m.y === "number" ? m.y : Number(m.y) || 0,
        roaming_speed: typeof m.roaming_speed === "number" ? m.roaming_speed : Number(m.roaming_speed) || 0,
        description: prof.description || null,
        background: prof.background || null,
        motivation: prof.motivation || null,
        quirk: prof.quirk || null,
        mannerism: prof.mannerism || null,
        voice: prof.voice || null,
        secret: prof.secret || null,
        tags: prof.tags || [],
        updated_at: prof.updated_at || null,
      });
    }

    // filtering
    const query = safeStr(q).toLowerCase();
    const filtered = list.filter((e) => {
      if (roleFilter && String(e.role || "") !== roleFilter) return false;
      if (statusFilter && String(e.status || "") !== statusFilter) return false;

      if (!query) return true;
      const hay = [e.name, e.race, e.role, e.affiliation, e.description, (e.tags || []).join(" ")]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(query);
    });

    filtered.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    return filtered;
  }, [npcs, merchants, merchantProfiles, q, roleFilter, statusFilter]);

  const uniqueRoles = useMemo(() => {
    const set = new Set(roster.map((r) => String(r.role || "").trim()).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [roster]);

  const uniqueStatuses = useMemo(() => {
    const set = new Set(roster.map((r) => String(r.status || "alive")));
    const list = Array.from(set);
    list.sort((a, b) => (a === "alive" ? -1 : b === "alive" ? 1 : a.localeCompare(b)));
    return list;
  }, [roster]);

  const selected = useMemo(() => {
    if (!selectedKey) return null;
    const { type, id } = parseKey(selectedKey);
    return roster.find((r) => r.type === type && String(r.id) === String(id)) || null;
  }, [selectedKey, roster]);

  // Resolve the selected character's map icon record (for showing next to the name).
  const selectedMapIcon = useMemo(() => {
    if (!selected?.map_icon_id) return null;
    return (mapIcons || []).find((mi) => String(mi.id) === String(selected.map_icon_id)) || null;
  }, [selected?.map_icon_id, mapIcons]);

  const selectedLocation = useMemo(() => {
    if (!selected?.location_id) return null;
    return (locations || []).find((l) => String(l.id) === String(selected.location_id)) || null;
  }, [selected?.location_id, locations]);

  const selectedPortrait = useMemo(() => {
    if (!selected) return { url: "", source: "none", storagePath: "" };
    return resolveCharacterPortrait(selected, supabase, { includeDefault: false });
  }, [selected]);

  const isListedAtLocation = useMemo(() => {
    if (!selectedLocation || !selected?.id) return false;
    const arr = Array.isArray(selectedLocation.npcs) ? selectedLocation.npcs : [];
    return arr.some((x) => String(x && typeof x === "object" ? x.id : x) === String(selected.id));
  }, [selectedLocation, selected?.id]);


  // Load character-level permissions for non-admins (enables store toggle, editing, conversions)
  useEffect(() => {
    let cancelled = false;

    (async () => {
      setCharPerm(null);
      if (!userId || !selected?.id) return;
      if (isAdmin) {
        if (!cancelled) setCharPerm({ can_inventory: true, can_edit: true, can_convert: true });
        return;
      }

      const { data, error } = await supabase
        .from("character_permissions")
        .select("can_inventory,can_edit,can_convert")
        .eq("character_id", selected.id)
        .eq("user_id", userId)
        .maybeSingle();

      if (cancelled) return;
      if (error) {
        console.error(error);
        setCharPerm(null);
        return;
      }
      setCharPerm(data || null);
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, isAdmin, selected?.id]);

  /* ------------------- sheet + notes loaders ------------------- */
  const loadSelectedSheet = useCallback(async (key, { force = false } = {}) => {
    const requestedKey = normalizeNpcSelectionKey(key);
    if (!requestedKey) {
      setSheetLoadError("");
      setSheetLoading(false);
      return null;
    }

    const id = parseKey(requestedKey)?.id || null;
    if (!id) {
      setSheetLoadError("The selected character does not have a valid sheet identity.");
      setSheetLoading(false);
      return null;
    }

    const cacheKey = String(id);
    const requestId = ++sheetRequestRef.current;
    const isCurrentRequest = () => isCurrentNpcSelectionRequest({
      activeKey: selectedKeyRef.current, requestedKey,
      activeRequestId: sheetRequestRef.current, requestId,
    });

    if (!c33ProfileCandidate && !force && sheetCacheRef.current.has(cacheKey)) {
      const cached = deepClone(sheetCacheRef.current.get(cacheKey) || {});
      if (isCurrentRequest()) {
        setSheetLoadError("");
        setSheet(cached);
        setSheetDraft(deepClone(cached));
        setSheetEditMode(false);
        setSheetLoading(false);
      }
      return cached;
    }

    try {
      if (c33ProfileCandidate) {
        const snapshot = await readC33Profile(supabase, actorId, id, () => alive.current && isCurrentRequest());
        if (!alive.current || !isCurrentRequest()) return null;
        setManagerSnapshot(snapshot);
        if (snapshot) setIsAdmin(snapshot.roleCapabilities.isGameManager);
        const narrative = snapshot ? c33Narrative(snapshot) : null;
        setDetailsBase(narrative);
        setDetailsDraft(narrative);
        setSheet(snapshot?.sheet ?? null);
        setSheetLoadError(snapshot?.sheet ? "" : "No character sheet is available to this account.");
        return snapshot?.sheet ?? null;
      }
      const { data, error } = await supabase
        .from("character_sheets")
        .select("sheet")
        .eq("character_id", id)
        .maybeSingle();

      if (!isCurrentRequest()) return null;
      if (error) {
        if (!isSupabaseMissingTable(error)) console.error(error);
        setSheetLoadError(error.message || "The selected character sheet could not be loaded.");
        return null;
      }
      if (!data || !data.sheet || typeof data.sheet !== "object") {
        setSheetLoadError("No character sheet record was returned for the selected character.");
        return null;
      }

      const next = deepClone(data.sheet);
      sheetCacheRef.current.set(cacheKey, deepClone(next));
      setSheetLoadError("");
      setSheet(next);
      setSheetDraft(deepClone(next));
      setSheetEditMode(false);
      return next;
    } catch (error) {
      if (!isCurrentRequest()) return null;
      console.error(error);
      setSheetLoadError(error?.message || "The selected character sheet could not be loaded.");
      return null;
    } finally {
      if (isCurrentRequest()) setSheetLoading(false);
    }
  }, [actorId]);

  useEffect(() => {
    if (!c33ProfileCandidate) return;
    function refresh() {
      if (document.visibilityState !== "visible") return;
      const key = selectedKeyRef.current;
      if (!key) return;
      setManagerSnapshot(null);
      setDetailsBase(null);
      setDetailsDraft(null);
      setSheet(null);
      setSheetLoading(true);
      void loadAuth();
      void loadSelectedSheet(key, { force: true });
    }
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadAuth, loadSelectedSheet]);

  // Load equipped items for NPC/merchant when selection changes. Clear the
  // previous owner's equipment immediately and reject any late response.
  useEffect(() => {
    let cancelled = false;
    const requestedKey = normalizeNpcSelectionKey(selectedKey);
    const requestId = ++equipmentRequestRef.current;
    setEquippedRows([]);

    async function loadEquipped() {
      if (!requestedKey) return;

      const { type, id } = parseKey(requestedKey);
      if (!type || !id) return;
      const ownerId = String(id);

      const { data, error } = await supabase
        .from("inventory_items")
        .select("*")
        .eq("owner_type", type)
        .eq("owner_id", ownerId)
        .eq("is_equipped", true)
        .order("created_at", { ascending: false });

      if (cancelled || !isCurrentNpcSelectionRequest({
        activeKey: selectedKeyRef.current,
        requestedKey,
        activeRequestId: equipmentRequestRef.current,
        requestId,
      })) return;

      if (!error) setEquippedRows(data || []);
      else setEquippedRows([]);
    }

    void loadEquipped();
    return () => {
      cancelled = true;
    };
  }, [selectedKey]);

  const equippedEquipmentText = useMemo(() => {
    return (equippedRows || [])
      .map((row) => pickNameFromRow(row))
      .filter(Boolean)
      .join("\n");
  }, [equippedRows]);

  const { effects: equippedEffects, breakdown: equippedBreakdown } = useMemo(() => deriveEquippedItemEffects(equippedRows), [equippedRows]);

  const effectsKey = useMemo(() => {
    return `${selectedKey || ""}|${hashEquippedRowsForKey(equippedRows)}`;
  }, [selectedKey, equippedRows]);

  const npcSheetActions = useNpcSheetActionData({
    characterId: selected?.id || "",
    sheet,
    enabled: !!selected?.id && (!!isAdmin || !!charPerm?.can_inventory || !!charPerm?.can_edit),
    canCommand: !!isAdmin || !!charPerm?.can_edit,
    onSheetUpdated: setSheet,
    onResult: setLastRoll,
  });

  const canSeeNote = useCallback(
    (note) => {
      if (isAdmin) return true;
      if (!userId) return false;

      if (note.scope === "private") return String(note.author_user_id) === String(userId);

      const arr = note.visible_to_user_ids;
      if (!arr || !Array.isArray(arr) || arr.length === 0) return true; // null/empty => all players
      return arr.some((id) => String(id) === String(userId));
    },
    [isAdmin, userId]
  );

  const loadSelectedNotes = useCallback(
    async (key) => {
      const requestedKey = normalizeNpcSelectionKey(key);
      const requestId = ++notesRequestRef.current;

      if (!requestedKey) {
        setNotes([]);
        return [];
      }
      if (!notesEnabled) return [];

      const parsed = parseKey(requestedKey);
      const id = parsed?.id || null;

      if (!id) {
        setNotes([]);
        return [];
      }

      const res = await supabase
        .from("character_notes")
        .select("id,character_id,author_user_id,scope,visible_to_user_ids,body,created_at")
        .eq("character_id", id)
        .order("updated_at", { ascending: false });

      if (!isCurrentNpcSelectionRequest({
        activeKey: selectedKeyRef.current,
        requestedKey,
        activeRequestId: notesRequestRef.current,
        requestId,
      })) return [];

      if (res.error) {
        if (isSupabaseMissingTable(res.error)) {
          setNotesEnabled(false);
          setNotes([]);
          return [];
        }
        console.error(res.error);
        setNotes([]);
        return [];
      }

      setNotes(res.data || []);
      return res.data || [];
    },
    [notesEnabled]
  );

  /* ------------------- narrative base/draft sync ------------------- */
  const buildDetailsBase = useCallback(
    (sel) => {
      if (!sel) return null;

      if (sel.type === "npc") {
        const row = (npcs || []).find((n) => String(n.id) === String(sel.id)) || sel;
        return {
          role: safeStr(row.role),
          affiliation: safeStr(row.affiliation),
          description: safeStr(row.description),
          background: safeStr(row.background),
          motivation: safeStr(row.motivation),
          quirk: safeStr(row.quirk),
          mannerism: safeStr(row.mannerism),
          voice: safeStr(row.voice),
          secret: safeStr(row.secret),
        };
      }

      if (sel.type === "merchant") {
        const prof = merchantProfiles.get(String(sel.id)) || {};
        return {
          role: safeStr(prof.role || sel.role),
          affiliation: safeStr(prof.affiliation || sel.affiliation),
          description: safeStr(prof.description || sel.description),
          background: safeStr(prof.background || sel.background),
          motivation: safeStr(prof.motivation || sel.motivation),
          quirk: safeStr(prof.quirk || sel.quirk),
          mannerism: safeStr(prof.mannerism || sel.mannerism),
          voice: safeStr(prof.voice || sel.voice),
          secret: safeStr(prof.secret || sel.secret),
        };
      }

      return null;
    },
    [npcs, merchantProfiles]
  );

  useEffect(() => {
    if (c33ProfileCandidate) return;
    if (!selected) {
      setDetailsBase(null);
      setDetailsDraft(null);
      return;
    }

    const base = buildDetailsBase(selected);
    setDetailsBase(base);
    setDetailsDraft(deepClone(base || {}));
  }, [selectedKey, selected, buildDetailsBase]);

  /* ------------------- initial load ------------------- */
  useEffect(() => {
    let active = true;

    const runWithTimeout = async (label, fn, ms = 9000) => {
      let timeoutId = null;
      const timeout = new Promise((resolve) => {
        timeoutId = setTimeout(() => resolve({ ok: false, label, timeout: true }), ms);
      });
      const task = Promise.resolve()
        .then(() => fn())
        .then(
          () => ({ ok: true, label }),
          (error) => ({ ok: false, label, error })
        );
      const result = await Promise.race([task, timeout]);
      if (timeoutId) clearTimeout(timeoutId);
      return result;
    };

    (async () => {
      setLoading(true);
      setErr("");

      const criticalResults = await Promise.all([
        runWithTimeout("auth", loadAuth, 5000),
        runWithTimeout("npcs", loadNpcs, 7000),
        runWithTimeout("merchants", loadMerchants, 7000),
      ]);
      if (!active) return;

      const failedCritical = criticalResults.filter((entry) => !entry?.ok);
      if (failedCritical.length) {
        console.warn(
          "NPC page critical load completed with partial data",
          failedCritical.map((entry) => entry.label)
        );
      }
      setLoading(false);

      const secondaryResults = await Promise.all([
        runWithTimeout("players", loadPlayers, 10000),
        runWithTimeout("locations", loadLocations, 10000),
        runWithTimeout("map icons", loadMapIcons, 10000),
        runWithTimeout("merchant profiles", loadMerchantProfiles, 10000),
      ]);
      if (!active) return;

      const failedSecondary = secondaryResults.filter((entry) => !entry?.ok);
      if (failedSecondary.length) {
        console.warn(
          "NPC page secondary load completed with partial data",
          failedSecondary.map((entry) => entry.label)
        );
      }
    })().catch((error) => {
      if (!active) return;
      console.error("NPC page initial load failed", error);
      setErr(error?.message || "NPC page loaded partially. Refresh if data is missing.");
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [loadAuth, loadPlayers, loadLocations, loadMapIcons, loadNpcs, loadMerchants, loadMerchantProfiles]);

  /* pick default selection once roster exists */
  useEffect(() => {
    if (selectedKey) return;
    if (!roster.length) return;

    try {
      const sp = new URLSearchParams(window.location.search);
      const focusRaw = sp.get("focus");

      if (focusRaw) {
        // accept both: "npc:<id>" / "merchant:<id>" / "<npcId>"
        const focusKey = focusRaw.includes(":") ? focusRaw : `npc:${focusRaw}`;
        const { type, id } = parseKey(focusKey);

        const exists = roster.find((r) => r.type === type && String(r.id) === String(id));
        if (exists || c33ProfileCandidate) {
          selectCharacterKey(keyOf(type, id));
          return;
        }
      }
    } catch {}

    if (!c33ProfileCandidate) selectCharacterKey(keyOf(roster[0].type, roster[0].id));
  }, [roster, selectedKey, selectCharacterKey]);

  // Reload NPC list when a new NPC has been created via the builder
  async function handleNewNpcCreated() {
    await loadNpcs();
    setShowNewNpcModal(false);
  }

  // Delete a character and dependent rows (schema has no ON DELETE CASCADE)
  async function handleDeleteNpc(characterId) {
    if (!characterId) return;
    if (!(isAdmin || charPerm?.can_edit)) return;

    const target = roster.find((entry) => String(entry.id) === String(characterId)) || selected;
    const name = target?.name || "this character";

    if (typeof window !== "undefined") {
      const ok = window.confirm(`Delete ${name}? This cannot be undone.`);
      if (!ok) return;
    }

    const { error } = await supabase.rpc("delete_character_v1", { p_character_id: characterId });
    if (error) {
      console.error("Delete NPC error", error);
      alert(error.message || "Failed to delete character");
      return;
    }

    selectCharacterKey(null);
    setSheet(null);
    setDetailsBase(null);
    setDetailsDraft(null);
    setNotes([]);
    setEquippedRows([]);

    await Promise.all([loadNpcs(), loadMerchants(), loadMerchantProfiles(), loadLocations()]);
  }



  /* Reload the selected sheet independently from notes. Notes availability
     must never restart or supersede the active sheet request. */
  useEffect(() => {
    const requestedKey = normalizeNpcSelectionKey(selectedKey);
    if (!requestedKey) {
      setSheetLoadError("");
      setSheetLoading(false);
      return;
    }
    if (!sheetCacheReady) return;

    void loadSelectedSheet(requestedKey, { force: sheetReloadToken > 0 });
  }, [selectedKey, sheetReloadToken, sheetCacheReady, loadSelectedSheet]);

  useEffect(() => {
    const requestedKey = normalizeNpcSelectionKey(selectedKey);
    if (!requestedKey) return;
    void loadSelectedNotes(requestedKey);
  }, [selectedKey, loadSelectedNotes]);

  /* ------------------- notes ------------------- */
  async function addNote() {
    if (!selected || !noteBody.trim()) return;

    const updated_at = new Date().toISOString();

    const payload = {
      character_id: selected.id,
      author_user_id: userId || null,
      scope: noteScope,
      visible_to_user_ids: noteScope === "shared" ? (noteAllPlayers ? null : noteVisibleTo) : null,
      body: noteBody.trim(),
      created_at: updated_at,
      updated_at,
    };

    const res = await supabase.from("character_notes").insert(payload);

    if (res.error) {
      if (isSupabaseMissingTable(res.error)) {
        setNotesEnabled(false);
        return;
      }
      console.error(res.error);
      alert(res.error.message || "Failed to add note");
      return;
    }

    setNoteBody("");
    setNoteVisibleTo([]);
    setNoteAllPlayers(true);

    await loadSelectedNotes(selectedKey);
  }


  const panelHeight = { height: "calc(100vh - 170px)" };

  const canEditCharacter = c33ProfileCandidate ? managerSnapshot?.capabilities.canEdit === true : !!isAdmin || !!charPerm?.can_edit;
  const canStoreToggle = !!isAdmin || !!charPerm?.can_inventory || (!c33ProfileCandidate && !!charPerm?.can_edit);
  const canConvertKind = !!isAdmin || !!charPerm?.can_convert;
  const canEditNarrative = canEditCharacter && !!sheetEditMode;

  async function applySpritePatchToSelected(nextSpritePath) {
    if (!selected?.id) return;
    const previous = selected?.sprite_path || null;
    const idStr = String(selected.id);
    const patchLocal = (value) => {
      setNpcs((rows) => (rows || []).map((row) => String(row.id) === idStr ? { ...row, sprite_path: value } : row));
      setMerchants((rows) => (rows || []).map((row) => String(row.id) === idStr ? { ...row, sprite_path: value } : row));
    };

    patchLocal(nextSpritePath || null);
    const upd = await supabase
      .from("characters")
      .update({ sprite_path: nextSpritePath || null, updated_at: new Date().toISOString() })
      .eq("id", selected.id);

    if (upd.error) {
      console.error(upd.error);
      patchLocal(previous);
      alert(upd.error.message || "Failed to save NPC sprite");
      return;
    }

    await Promise.all([loadNpcs(), loadMerchants(), loadMerchantProfiles()]);
  }

  function applyPortraitPatchToSelected(patch) {
    if (!selected?.id || !patch) return;
    const idStr = String(selected.id);
    const apply = (row) => (String(row.id) === idStr ? { ...row, ...patch } : row);
    if (selected.type === "merchant") {
      setMerchants((rows) => (rows || []).map(apply));
      setMerchantProfiles((prev) => {
        const next = new Map(prev || []);
        next.set(idStr, { ...(next.get(idStr) || {}), id: selected.id, ...patch });
        return next;
      });
    } else {
      setNpcs((rows) => (rows || []).map(apply));
    }
    setSheet((prev) => {
      const next = deepClone(prev || {});
      next.portrait = {
        ...(next.portrait || {}),
        url: patch.portrait_url || "",
        storagePath: patch.portrait_storage_path || "",
        thumbUrl: patch.portrait_thumb_url || "",
        shopUrl: patch.portrait_shop_url || "",
        source: patch.portrait_source || "library",
        recommendedMasterSize: "1536x2048",
        aspectRatio: "3:4",
      };
      setSheetDraft(deepClone(next));
      return next;
    });
  }


  // Location assignment lives in the sheet header (next to the map toggle).
  // This keeps "list at location" semantics unified for both NPCs and merchants.
  const setCharacterLocation = useCallback(
    async (nextLocIdRaw) => {
      if (!selected?.id) return;
      if (!canEditCharacter) return;

      const nextLocId = nextLocIdRaw ? String(nextLocIdRaw) : null;
      const prevLocId = selected?.location_id ? String(selected.location_id) : null;

      if (nextLocId === prevLocId) return;

      const idStr = String(selected.id);

      // Helper: normalize an entry (string | {id,type} | {id}) to string id
      const entryId = (x) => String(x && typeof x === "object" ? x.id : x);
      const makeEntry = () => ({ id: idStr, type: selected.type || "npc" });

      // Optimistic local update for the character.
      const applyCharLocal = (locId, extra = null) => {
        const upd = (arr) => (arr || []).map((c) => (String(c.id) === idStr ? { ...c, location_id: locId, is_hidden: true, ...(extra || {}) } : c));
        if (selected.type === "merchant") setMerchants(upd);
        else setNpcs(upd);
      };

      // Optimistic local update for locations.npcs arrays.
      const applyLocLocal = (locId, fn) => {
        if (!locId) return;
        setLocations((prev) => (prev || []).map((l) => (String(l.id) === String(locId) ? { ...l, npcs: fn(Array.isArray(l.npcs) ? l.npcs : []) } : l)));
      };

      // Compute next location rosters (so we can persist without relying on async state updates).
      const prevLoc = prevLocId ? (locations || []).find((l) => String(l.id) === String(prevLocId)) || null : null;
      const nextLoc = nextLocId ? (locations || []).find((l) => String(l.id) === String(nextLocId)) || null : null;

      const prevArr = Array.isArray(prevLoc?.npcs) ? prevLoc.npcs : [];
      const nextArr = Array.isArray(nextLoc?.npcs) ? nextLoc.npcs : [];

      const nextPrevArr = prevLocId ? prevArr.filter((x) => entryId(x) !== idStr) : null;
      const nextNextArr = nextLocId ? (nextArr.some((x) => entryId(x) === idStr) ? nextArr : [...nextArr, makeEntry()]) : null;

      // Optimistic local location updates.
      if (prevLocId) applyLocLocal(prevLocId, () => nextPrevArr);
      if (nextLocId) applyLocLocal(nextLocId, () => nextNextArr);

      // If the pin hasn't been positioned yet, snap it to the location when a location is selected.
      // Snap pins to the new location if they haven't been placed yet.
      const xNum = Number(selected?.x);
      const yNum = Number(selected?.y);
      const hasPos = Number.isFinite(xNum) && Number.isFinite(yNum) && !(xNum === 0 && yNum === 0);

      const patch = {
        location_id: nextLocId,
        last_known_location_id: nextLocId,
        is_hidden: true,
      };

      if (!hasPos && nextLoc && Number.isFinite(Number(nextLoc.x)) && Number.isFinite(Number(nextLoc.y))) {
        patch.x = Number(nextLoc.x);
        patch.y = Number(nextLoc.y);
        applyCharLocal(nextLocId, { x: patch.x, y: patch.y });
      } else {
        applyCharLocal(nextLocId, null);
      }

      // Persist character.
      const updChar = await supabase.from("characters").update(patch).eq("id", selected.id);
      if (updChar.error) {
        console.error(updChar.error);
        alert(updChar.error.message || "Failed to update location");
        // Best-effort reload to restore consistent state.
        await Promise.all([loadLocations(), loadNpcs(), loadMerchants(), loadMerchantProfiles()]);
        return;
      }

      // Persist locations list changes (best effort, sequential to avoid overwriting).
      try {
        if (prevLocId) {
          const resPrev = await supabase.from("locations").update({ npcs: nextPrevArr }).eq("id", prevLocId);
          if (resPrev.error) throw resPrev.error;
        }
        if (nextLocId) {
          const resNext = await supabase.from("locations").update({ npcs: nextNextArr }).eq("id", nextLocId);
          if (resNext.error) throw resNext.error;
        }
      } catch (e) {
        console.error(e);
        alert(e?.message || "Location list updated, but saving the location roster failed. Reloading to recover.");
        await loadLocations();
      }
    },
    [selected, canEditCharacter, locations]
  );

  const toggleMapVisibility = useCallback(async () => {
    if (!selected?.id) return;
    if (!canEditCharacter) return;

    const nextHidden = !Boolean(selected.is_hidden);

    // When placing a character on the map for the first time, default the pin to the character's current location.
    const patch = { is_hidden: nextHidden };
    if (!nextHidden) {
      const xNum = Number(selected.x);
      const yNum = Number(selected.y);
      const hasPos = Number.isFinite(xNum) && Number.isFinite(yNum) && !(xNum === 0 && yNum === 0);

      if (!hasPos && selectedLocation && Number.isFinite(Number(selectedLocation.x)) && Number.isFinite(Number(selectedLocation.y))) {
        patch.x = Number(selectedLocation.x);
        patch.y = Number(selectedLocation.y);
      }
    }

    // Optimistic local update
    const applyLocal = (valHidden, patchPos) => {
      const upd = (arr) =>
        (arr || []).map((c) => (String(c.id) === String(selected.id) ? { ...c, is_hidden: valHidden, ...(patchPos || {}) } : c));
      if (selected.type === "merchant") setMerchants(upd);
      else setNpcs(upd);
    };

    applyLocal(nextHidden, { x: patch.x, y: patch.y });

    const { error } = await supabase.from("characters").update(patch).eq("id", selected.id);
    if (error) {
      alert(error.message);
      // revert
      applyLocal(!nextHidden, null);
    }
  }, [selected, selectedLocation, canEditCharacter]);

  const toggleLocationListing = useCallback(async () => {
    if (!selected?.id) return;
    if (!canEditCharacter) return;
    if (!selectedLocation?.id) {
      alert("Set a location first (or pick a location in edit mode).");
      return;
    }

    const arr = Array.isArray(selectedLocation.npcs) ? selectedLocation.npcs : [];
    const already = arr.some((x) => String(x && typeof x === "object" ? x.id : x) === String(selected.id));
    const next = already
      ? arr.filter((x) => String(x && typeof x === "object" ? x.id : x) !== String(selected.id))
      : [...arr, String(selected.id)];

    // optimistic
    setLocations((prev) => (prev || []).map((l) => (String(l.id) === String(selectedLocation.id) ? { ...l, npcs: next } : l)));

    const { error } = await supabase.from("locations").update({ npcs: next }).eq("id", selectedLocation.id);
    if (error) {
      alert(error.message);
      // revert
      setLocations((prev) => (prev || []).map((l) => (String(l.id) === String(selectedLocation.id) ? { ...l, npcs: arr } : l)));
    }
  }, [selected, selectedLocation, canEditCharacter]);

/* ------------------- render guards ------------------- */
  const isInitialNpcLoad = loading && !roster.length;

  if (err && !roster.length) {
    return (
      <div className="container-fluid my-3 npcs-page">
        <div className="alert alert-danger">{err}</div>
      </div>
    );
  }

  if (!roster.length && !loading) {
    return (
      <div className="container-fluid my-3 npcs-page">
        <div style={{ color: MUTED }}>No NPCs or merchants found.</div>
      </div>
    );
  }

const details = detailsDraft || {};
  const detailsDirty = !jsonEqual(detailsDraft, detailsBase);

  const roleText = canEditNarrative ? details.role : safeStr(selected?.role);
  const affiliationText = canEditNarrative ? details.affiliation : safeStr(selected?.affiliation);

  const backgroundText = canEditNarrative ? details.background : safeStr(selected?.background || sheetDraft?.background || "");
  const descriptionText = canEditNarrative ? details.description : safeStr(selected?.description || "");

  const personality = sheetDraft && typeof sheetDraft === "object" && sheetDraft.personality ? sheetDraft.personality : {};
  const traitsText = safeStr(sheetDraft?.traits ?? personality?.traits);
  const idealsText = safeStr(sheetDraft?.ideals ?? personality?.ideals);
  const bondsText = safeStr(sheetDraft?.bonds ?? personality?.bonds);
  const flawsText = safeStr(sheetDraft?.flaws ?? personality?.flaws);

  const setPersonalityField = (field, value) => {
    setSheetDraft((prev) => {
      const next = deepClone(prev || {});
      next.personality = { ...(next.personality || {}) };
      next.personality[field] = value;
      // mirror to legacy top-level keys for backwards compatibility
      next[field] = value;
      return next;
    });
  };

  const setDetailsField = (field, value) => {
    setDetailsDraft((prev) => ({
      ...(prev || {}),
      [field]: value,
    }));
  };

  const metaLine = buildMetaLine({
    selected,
    role: roleText,
    affiliation: affiliationText,
    sheetDraft,
  });

  const printableProfile = {
    name: safeStr(selected?.name) || "Character",
    kind: safeStr(selected?.type || selected?.kind),
    race: safeStr(selected?.race),
    role: roleText,
    affiliation: affiliationText,
    status: safeStr(selected?.status),
    location: selected?.location_id
      ? (locationNameById.get(String(selected.location_id)) || "Unknown location")
      : "Not listed",
    description: descriptionText,
    background: backgroundText,
    motivation: safeStr(details?.motivation || selected?.motivation),
    quirk: safeStr(details?.quirk || selected?.quirk),
    mannerism: safeStr(details?.mannerism || selected?.mannerism),
    voice: safeStr(details?.voice || selected?.voice),
    secret: safeStr(details?.secret || selected?.secret),
    tags: Array.isArray(selected?.tags) ? selected.tags : [],
    portraitUrl: selectedPortrait?.url || "",
  };
  const selectedEpoch = selectionEpochRef.current;
  const isCurrentSelectedActor = () => alive.current && selectionEpochRef.current === selectedEpoch &&
    selectedKeyRef.current === selectedKey;

  // NOTE: Use a single root element instead of a top-level Fragment.
  // This avoids a class of build failures where a stale/partially-synced file
  // (or build cache) can manifest as a misleading "Expression expected" at a
  // closing fragment token.
  return (
    <div className="npcs-page-root">
      <div className="container-fluid my-3 npcs-page">
      <div className="d-flex align-items-center mb-2">
        <h1 className="h4 mb-0">NPCs</h1>
        <div className="ms-auto small" style={{ color: DIM }}>
          {isInitialNpcLoad ? "Loading NPC data…" : isAdmin ? "Admin view" : "Player view"}
        </div>
      </div>

      {c33ProfileCandidate && <label className="form-label">Selected NPC
        <select className="form-select" value={selected?.id || ""} onChange={event => {
          const entry = roster.find(row => row.id === event.target.value);
          selectCharacterKey(entry ? keyOf(entry.type, entry.id) : "");
        }}>
          <option value="">Select a character</option>
          {roster.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select>
      </label>}
      <div className="row g-3">
        {/* LEFT: roster */}
        <div className="col-12 col-lg-4">
          <div className="p-2 rounded-3 d-flex flex-column npc-panel" style={{ ...glassPanelStyle, ...panelHeight }}>
            {/* Search bar and create button */}
            <div className="d-flex mb-2 align-items-center" style={{ gap: '0.5rem' }}>
              <input
                className="form-control form-control-sm flex-grow-1"
                placeholder="Search NPCs & merchants…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              {isAdmin && (
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  onClick={() => setShowNewNpcModal(true)}
                  title="Create new NPC"
                >
                  New NPC
                </button>
              )}
            </div>

            <div className="d-flex gap-2 mb-2">
              <select className="form-select form-select-sm" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                <option value="">All roles</option>
                {uniqueRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select className="form-select form-select-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                {uniqueStatuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="list-group flex-grow-1 overflow-auto npc-roster-list">
              {roster.map((r) => {
                const active = String(selectedKey) === keyOf(r.type, r.id);
                // Roster badge rule:
                // - If the character is NOT assigned to a location AND is NOT on the map, show "hidden".
                // - Otherwise show "alive".
                // "On Map" is represented by is_hidden === false.
                const isOnMap = r.is_hidden === false;
                const hasLocation = !!r.location_id;
                const status = !hasLocation && !isOnMap ? "hidden" : "alive";

                const badgeClass = status === "alive" ? "text-bg-success" : "text-bg-dark";

                return (
                  <button
                    key={keyOf(r.type, r.id)}
                    type="button"
                    className={`list-group-item list-group-item-action ${active ? "active" : ""}`}
                    style={{
                      background: active ? "rgba(255,255,255,0.08)" : "transparent",
                      color: "rgba(255,255,255,0.95)",
                      borderColor: "rgba(255,255,255,0.08)",
                    }}
                    onClick={() => {
                      if (active && (sheetLoading || sheetLoadError)) retrySelectedSheet();
                      else selectCharacterKey(keyOf(r.type, r.id));
                    }}
                  >
                    <div className="d-flex align-items-center">
                      <div className="fw-semibold">
                        {r.name}{" "}
                        {r.type === "merchant" && r.storefront_enabled && (
                          <span className="badge ms-2 text-bg-info" style={{ fontSize: 11 }}>
                            Store
                          </span>
                        )}
                      </div>
                      <span className={`badge ms-auto ${badgeClass}`}>{status}</span>
                    </div>

                    <div className="small npc-muted">
                      {[
                        r.type === "npc" ? r.race : null,
                        r.role,
                        r.affiliation,
                        r.type === "merchant" && r.merchant_state ? `(${r.merchant_state})` : null,
                      ]
                        .filter(Boolean)
                        .join(" • ") || "—"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: details */}
        <div className="col-12 col-lg-8">
          <div className="p-3 rounded-3 npc-panel npc-panel-scroll" style={{ ...glassPanelStyle, ...panelHeight, overflowY: "auto" }}>
            {!selected ? (
              <div style={{ color: MUTED }}>{c33ProfileCandidate && selectedKey ? "Requested character is unavailable." : "Select an NPC…"}</div>
            ) : (
              <>
                <div className="d-flex align-items-start gap-3">
                  <div style={{ minWidth: 0 }}>
                    <div className="h5 mb-1">{selected.name}</div>
                    <div className="small npc-muted" style={{ minWidth: 0 }}>
                      {[selected.type === "npc" ? selected.race : null, roleText, affiliationText].filter(Boolean).join(" • ") || "—"}
                      {selected.location_id ? (
                        <>
                          {" "}
                          •{" "}
                          <span style={{ color: "rgba(255,255,255,0.88)" }}>
                            {locationNameById.get(String(selected.location_id)) || "Unknown location"}
                          </span>
                        </>
                      ) : null}
                    </div>

                    {canEditNarrative ? (
                      <div className="d-flex gap-2 mt-2 flex-wrap">
                        <div style={{ minWidth: 160 }}>
                          <div className="small" style={{ color: MUTED }}>
                            Role
                          </div>
                          <input className="form-control form-control-sm" value={details.role || ""} onChange={(e) => setDetailsField("role", e.target.value)} />
                        </div>

                        <div style={{ minWidth: 220, flex: 1 }}>
                          <div className="small" style={{ color: MUTED }}>
                            Affiliation
                          </div>
                          <input
                            className="form-control form-control-sm"
                            value={details.affiliation || ""}
                            onChange={(e) => setDetailsField("affiliation", e.target.value)}
                          />


                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                <hr style={{ borderColor: BORDER }} />
                {c33ProfileCandidate && (
                  <>
                    {!profilePanelOpen && <C33NpcProfileHost actorId={actorId} characterId={selected.id} revision={profileRevision} />}
                    {managerSnapshot?.roleCapabilities.isGameManager && (
                      <AdminCharacterPermissionsPanel key={actorId + ":" + selected.id} characterId={selected.id} isAdmin players={players} />
                    )}
                  </>
                )}

                <div className="row g-3">
                  {/* Left */}
                  <div className="col-12 col-xl-5">
                    <div className="npc-page-description-card">
                      <div className="fw-semibold mb-1">Description</div>
                      <div className="npc-page-description-with-portrait">
                        <button
                          type="button"
                          className={`npc-page-description-thumb ${canEditCharacter ? "npc-page-profile-thumb--editable" : ""}`}
                          disabled={!canEditCharacter}
                          onDoubleClick={() => canEditCharacter ? setPortraitPickerOpen(true) : null}
                          title={canEditCharacter ? "Double-click to change this profile portrait" : "Profile portrait"}
                        >
                          {selectedPortrait.url ? <img src={selectedPortrait.url} alt="" /> : <span>Portrait</span>}
                        </button>
                        {canEditNarrative ? (
                          <textarea
                            className="form-control form-control-sm"
                            style={{
                              background: "rgba(255,255,255,0.04)",
                              border: `1px solid ${BORDER}`,
                              color: "rgba(255,255,255,0.92)",
                            }}
                            rows={3}
                            value={details.description || ""}
                            onChange={(e) => setDetailsField("description", e.target.value)}
                          />
                        ) : (
                          <div className="npc-page-description-text" style={{ color: "rgba(255,255,255,0.92)", whiteSpace: "pre-wrap" }}>
                            {descriptionText || <span className="npc-muted">—</span>}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 fw-semibold mb-1">Background</div>
                    <div className="small mb-2 npc-muted">Where they come from; ties; history; why they matter.</div>
                    {canEditNarrative ? (
                      <textarea
                        className="form-control form-control-sm"
                        style={{
                          background: "rgba(255,255,255,0.04)",
                          border: `1px solid ${BORDER}`,
                          color: "rgba(255,255,255,0.92)",
                        }}
                        rows={3}
                        value={details.background || ""}
                        onChange={(e) => setDetailsField("background", e.target.value)}
                      />
                    ) : (
                      <div style={{ color: "rgba(255,255,255,0.92)", whiteSpace: "pre-wrap" }}>
                        {backgroundText ? backgroundText : <span className="npc-muted">—</span>}
                      </div>
                    )}

                    <div className="mt-3 fw-semibold mb-2">Personality</div>

                    <div className="mb-2">
                      <div className="small" style={{ color: MUTED }}>
                        Traits
                      </div>
                      {canEditNarrative ? (
                        <textarea
                          className="form-control form-control-sm"
                          style={{
                            background: "rgba(255,255,255,0.04)",
                            border: `1px solid ${BORDER}`,
                            color: "rgba(255,255,255,0.92)",
                          }}
                          rows={2}
                          value={traitsText}
                          onChange={(e) => setPersonalityField("traits", e.target.value)}
                        />
                      ) : (
                        <div style={{ color: "rgba(255,255,255,0.92)", whiteSpace: "pre-wrap" }}>
                          {traitsText || <span className="npc-muted">—</span>}
                        </div>
                      )}
                    </div>

                    <div className="mb-2">
                      <div className="small" style={{ color: MUTED }}>
                        Ideals
                      </div>
                      {canEditNarrative ? (
                        <textarea
                          className="form-control form-control-sm"
                          style={{
                            background: "rgba(255,255,255,0.04)",
                            border: `1px solid ${BORDER}`,
                            color: "rgba(255,255,255,0.92)",
                          }}
                          rows={2}
                          value={idealsText}
                          onChange={(e) => setPersonalityField("ideals", e.target.value)}
                        />
                      ) : (
                        <div style={{ color: "rgba(255,255,255,0.92)", whiteSpace: "pre-wrap" }}>
                          {idealsText || <span className="npc-muted">—</span>}
                        </div>
                      )}
                    </div>

                    <div className="mb-2">
                      <div className="small" style={{ color: MUTED }}>
                        Bonds
                      </div>
                      {canEditNarrative ? (
                        <textarea
                          className="form-control form-control-sm"
                          style={{
                            background: "rgba(255,255,255,0.04)",
                            border: `1px solid ${BORDER}`,
                            color: "rgba(255,255,255,0.92)",
                          }}
                          rows={2}
                          value={bondsText}
                          onChange={(e) => setPersonalityField("bonds", e.target.value)}
                        />
                      ) : (
                        <div style={{ color: "rgba(255,255,255,0.92)", whiteSpace: "pre-wrap" }}>
                          {bondsText || <span className="npc-muted">—</span>}
                        </div>
                      )}
                    </div>

                    <div className="mb-2">
                      <div className="small" style={{ color: MUTED }}>
                        Flaws
                      </div>
                      {canEditNarrative ? (
                        <textarea
                          className="form-control form-control-sm"
                          style={{
                            background: "rgba(255,255,255,0.04)",
                            border: `1px solid ${BORDER}`,
                            color: "rgba(255,255,255,0.92)",
                          }}
                          rows={2}
                          value={flawsText}
                          onChange={(e) => setPersonalityField("flaws", e.target.value)}
                        />
                      ) : (
                        <div style={{ color: "rgba(255,255,255,0.92)", whiteSpace: "pre-wrap" }}>
                          {flawsText || <span className="npc-muted">—</span>}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 fw-semibold mb-2">Quick hooks</div>

                    {canEditNarrative ? (
                      <div className="row g-2">
                        <div className="col-12">
                          <div className="small" style={{ color: MUTED }}>
                            Motivation / Want
                          </div>
                          <input className="form-control form-control-sm" value={details.motivation || ""} onChange={(e) => setDetailsField("motivation", e.target.value)} />
                        </div>
                        <div className="col-12">
                          <div className="small" style={{ color: MUTED }}>
                            Personality / Quirk
                          </div>
                          <input className="form-control form-control-sm" value={details.quirk || ""} onChange={(e) => setDetailsField("quirk", e.target.value)} />
                        </div>
                        <div className="col-12">
                          <div className="small" style={{ color: MUTED }}>
                            Mannerism
                          </div>
                          <input
                            className="form-control form-control-sm"
                            value={details.mannerism || ""}
                            onChange={(e) => setDetailsField("mannerism", e.target.value)}
                          />
                        </div>
                        <div className="col-12">
                          <div className="small" style={{ color: MUTED }}>
                            Voice
                          </div>
                          <input className="form-control form-control-sm" value={details.voice || ""} onChange={(e) => setDetailsField("voice", e.target.value)} />
                        </div>
                        {(!c33ProfileCandidate || managerSnapshot?.dossier) && <div className="col-12">
                          <div className="small" style={{ color: MUTED }}>
                            Secret (optional)
                          </div>
                          <input className="form-control form-control-sm" value={details.secret || ""} onChange={(e) => setDetailsField("secret", e.target.value)} />
                        </div>}
                      </div>
                    ) : (
                      <>
                        <div className="mb-2">
                          <div className="small" style={{ color: MUTED }}>
                            Motivation / Want
                          </div>
                          <div style={{ color: "rgba(255,255,255,0.92)" }}>{selected.motivation || <span className="npc-muted">—</span>}</div>
                        </div>

                        <div className="mb-2">
                          <div className="small" style={{ color: MUTED }}>
                            Personality / Quirk
                          </div>
                          <div style={{ color: "rgba(255,255,255,0.92)" }}>{selected.quirk || <span className="npc-muted">—</span>}</div>
                        </div>

                        <div className="mb-2">
                          <div className="small" style={{ color: MUTED }}>
                            Mannerism / Voice
                          </div>
                          <div style={{ color: "rgba(255,255,255,0.92)" }}>
                            {[selected.mannerism, selected.voice].filter(Boolean).join(" • ") || <span className="npc-muted">—</span>}
                          </div>
                        </div>

                        <div className="mb-2">
                          <div className="small" style={{ color: MUTED }}>
                            Secret (optional)
                          </div>
                          <div style={{ color: "rgba(255,255,255,0.92)" }}>{(c33ProfileCandidate ? managerSnapshot?.dossier?.secret : selected.secret) || <span className="npc-muted">—</span>}</div>
                        </div>
                      </>
                    )}

                    <hr className="my-3" style={{ borderColor: BORDER }} />

                    {/* Notes */}
                    <div className="fw-semibold mb-2">Notes</div>

                    {!userId ? (
                      <div style={{ color: MUTED }}>Log in to add/view notes.</div>
                    ) : (
                      <>
                        <div className="row g-2 align-items-end mb-2">
                          <div className="col-12 col-md-4">
                            <label className="form-label form-label-sm" style={{ color: MUTED }}>
                              Scope
                            </label>
                            <select className="form-select form-select-sm" value={noteScope} onChange={(e) => setNoteScope(e.target.value)}>
                              <option value="private">Private (only me)</option>
                              <option value="shared">Shared</option>
                            </select>
                          </div>

                          {noteScope === "shared" && (
                            <div className="col-12 col-md-8">
                              <div className="d-flex align-items-center gap-3 flex-wrap">
                                <label className="form-check mb-0">
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    checked={noteAllPlayers}
                                    onChange={(e) => setNoteAllPlayers(e.target.checked)}
                                  />
                                  <span className="form-check-label" style={{ color: "rgba(255,255,255,0.92)" }}>
                                    Visible to all players
                                  </span>
                                </label>

                                {!noteAllPlayers && (
                                  <div className="d-flex flex-wrap gap-2">
                                    {(players || []).map((p) => (
                                      <label key={p.user_id} className="form-check mb-0">
                                        <input
                                          className="form-check-input"
                                          type="checkbox"
                                          checked={noteVisibleTo.some((id) => String(id) === String(p.user_id))}
                                          onChange={(e) => {
                                            setNoteVisibleTo((prev) => {
                                              const has = prev.some((id) => String(id) === String(p.user_id));
                                              if (e.target.checked && !has) return [...prev, p.user_id];
                                              if (!e.target.checked && has) return prev.filter((id) => String(id) !== String(p.user_id));
                                              return prev;
                                            });
                                          }}
                                        />
                                        <span className="form-check-label" style={{ color: "rgba(255,255,255,0.92)" }}>
                                          {p.name}
                                        </span>
                                      </label>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="col-12">
                            <textarea
                              className="form-control"
                              rows={2}
                              placeholder="Add a note (damage taken, buffs, rumors, reminders)…"
                              value={noteBody}
                              onChange={(e) => setNoteBody(e.target.value)}
                            />
                          </div>

                          <div className="col-12 d-flex">
                            <button className="btn btn-sm btn-success ms-auto" onClick={addNote}>
                              Add Note
                            </button>
                          </div>
                        </div>

                        <div className="d-flex flex-column gap-2">
                          {(notes || []).filter(canSeeNote).map((n) => (
                            <div
                              key={n.id}
                              className="p-2 rounded"
                              style={{
                                background: "rgba(255,255,255,0.04)",
                                border: "1px solid rgba(255,255,255,0.10)",
                                color: "rgba(255,255,255,0.92)",
                              }}
                            >
                              <div className="d-flex align-items-center mb-1">
                                <span className="badge text-bg-dark">{n.scope === "private" ? "Private" : "Shared"}</span>
                                <span className="ms-auto small" style={{ color: DIM }}>
                                  {n.created_at ? new Date(n.created_at).toLocaleString() : ""}
                                </span>
                              </div>
                              <div style={{ whiteSpace: "pre-wrap" }}>{n.body}</div>
                            </div>
                          ))}
                          {(notes || []).filter(canSeeNote).length === 0 && <div style={{ color: MUTED }}>No visible notes yet.</div>}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Right: Character sheet */}
                  <div className="col-12 col-xl-7">
                    <CharacterSheetRollResult roll={lastRoll} className="mb-2" />

                    {sheetLoading ? (
                      <div className="p-3 text-muted" role="status">Loading the selected character sheet…</div>
                    ) : sheetLoadError ? (
                      <div className="p-3" role="alert">
                        <div className="text-warning mb-2">{sheetLoadError}</div>
                        <button type="button" className="btn btn-sm btn-outline-light" onClick={retrySelectedSheet}>
                          Retry sheet
                        </button>
                      </div>
                    ) : (
                    <CharacterSheetPanel
                      key={selectedKey || "no-selection"}
                      sheet={sheet || {}}
                      draft={sheetDraft}
                      setDraft={setSheetDraft}
                      editMode={sheetEditMode}
                      setEditMode={setSheetEditMode}
                      onDelete={() => handleDeleteNpc(selected?.id)}
                      characterName={
                        <span className="d-inline-flex align-items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            className={`npc-sheet-sprite-thumb ${canEditCharacter ? "npc-sheet-sprite-thumb--editable" : ""}`}
                            disabled={!canEditCharacter}
                            onDoubleClick={() => canEditCharacter ? setSpritePickerOpen(true) : null}
                            title={selected?.sprite_path ? "NPC sprite. Double-click to change." : "No NPC sprite selected. Double-click to choose one."}
                          >
                            <img
                              src={publicNpcSpriteUrl(selected?.sprite_path)}
                              alt=""
                              width={24}
                              height={24}
                              onError={(event) => {
                                if (event?.currentTarget && event.currentTarget.src !== LOCAL_FALLBACK_ICON) {
                                  event.currentTarget.src = LOCAL_FALLBACK_ICON;
                                }
                              }}
                            />
                          </button>
                          <span>{selected.name}</span>
                        </span>
                      }
                      nameRight={sheetEditMode ? (
                        <div className="d-flex align-items-center gap-2 flex-wrap">

                          {/* On Map / Off Map toggle (admin/editor only). */}
                          {canEditCharacter && selected?.id ? (
                            <button
                              type="button"
                              className={`btn btn-sm ${selected?.is_hidden ? "btn-secondary" : "btn-success"}`}
                              onClick={toggleMapVisibility}
                              title={selected?.is_hidden ? "Show on map" : "Hide from map"}
                            >
                              {selected?.is_hidden ? "Off Map" : "On Map"}
                            </button>
                          ) : null}
                          
                          <MapIconPicker
                            icons={mapIcons}
                            value={selected?.map_icon_id || null}
                            disabled={!canEditCharacter}
                            onChange={async (next) => {
                              const prev = selected?.map_icon_id || null;

                              // Optimistic UI update so the selection doesn't snap back while the
                              // network call and roster reload complete.
                              const patchLocal = (val) => {
                                setNpcs((arr) =>
                                  (arr || []).map((c) =>
                                    String(c.id) === String(selected.id) ? { ...c, map_icon_id: val } : c
                                  )
                                );
                                setMerchants((arr) =>
                                  (arr || []).map((c) =>
                                    String(c.id) === String(selected.id) ? { ...c, map_icon_id: val } : c
                                  )
                                );
                              };
                              patchLocal(next);

                              const upd = await supabase
                                .from("characters")
                                .update({ map_icon_id: next, updated_at: new Date().toISOString() })
                                .eq("id", selected.id);
                              if (upd.error) {
                                console.error(upd.error);
                                patchLocal(prev);
                                alert(upd.error.message || "Failed to save icon");
                                return;
                              }
                              await Promise.all([loadNpcs(), loadMerchants(), loadMerchantProfiles()]);
                            }}
                          />


                          {selected?.type === "merchant" ? (
                            <div className="form-check form-switch m-0" title="Storefront enabled">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                checked={!!selected?.storefront_enabled}
                                disabled={!canStoreToggle}
                                onChange={async (e) => {
                                  const next = !!e.target.checked;
                                  const upd = await supabase
                                    .from("characters")
                                    .update({ storefront_enabled: next, updated_at: new Date().toISOString() })
                                    .eq("id", selected.id);
                                  if (upd.error) {
                                    console.error(upd.error);
                                    alert(upd.error.message || "Failed to update storefront");
                                    return;
                                  }
                                  await Promise.all([loadNpcs(), loadMerchants(), loadMerchantProfiles()]);
                                }}
                              />
                              <label className="form-check-label" style={{ color: "rgba(255,255,255,0.85)" }}>
                                Store
                              </label>
                            </div>
                          ) : null}

                          {canConvertKind ? (
                            <KindPicker
                              value={selected?.type || "npc"}
                              disabled={!canConvertKind}
                              onChange={async (target) => {
                                if (!selected?.id) return;
                                if (target !== "npc" && target !== "merchant") return;
                                if (target === selected?.type) return;

                                const idStr = String(selected.id);
                                const nowISO = new Date().toISOString();

                                // --- optimistic local move so the UI updates immediately ---
                                if (target === "merchant") {
                                  setNpcs((arr) => (arr || []).filter((c) => String(c.id) !== idStr));
                                  setMerchants((arr) => {
                                    const without = (arr || []).filter((c) => String(c.id) !== idStr);
                                    return [
                                      ...without,
                                      {
                                        id: selected.id,
                                        name: selected.name,
                                        kind: "merchant",
                                        location_id: selected.location_id ?? null,
                                        last_known_location_id: selected.last_known_location_id ?? selected.location_id ?? null,
                                        projected_destination_id: selected.projected_destination_id ?? null,
                                        x: selected.x ?? 0,
                                        y: selected.y ?? 0,
                                        roaming_speed: selected.roaming_speed ?? 0,
                                        state: selected.merchant_state ?? null,
                                        route_mode: selected.merchant_route_mode ?? null,
                                        status: selected.status ?? "alive",
                                        storefront_enabled: true,
                                        map_icon_id: selected.map_icon_id ?? null,
                                        is_hidden: !!selected.is_hidden,
                                        updated_at: nowISO,
                                      },
                                    ];
                                  });
                                  setMerchantProfiles((prev) => {
                                    const next = new Map(prev || []);
                                    next.set(idStr, {
                                      id: selected.id,
                                      race: selected.race || null,
                                      role: selected.role || null,
                                      affiliation: selected.affiliation || null,
                                      description: selected.description || null,
                                      background: selected.background || null,
                                      motivation: selected.motivation || null,
                                      quirk: selected.quirk || null,
                                      mannerism: selected.mannerism || null,
                                      voice: selected.voice || null,
                                      secret: selected.secret || null,
                                      tags: Array.isArray(selected.tags) ? selected.tags : [],
                                      status: selected.status || "alive",
                                      updated_at: nowISO,
                                    });
                                    return next;
                                  });
                                } else {
                                  // target === "npc"
                                  setMerchants((arr) => (arr || []).filter((c) => String(c.id) !== idStr));
                                  setNpcs((arr) => {
                                    const without = (arr || []).filter((c) => String(c.id) !== idStr);
                                    return [
                                      ...without,
                                      {
                                        id: selected.id,
                                        name: selected.name,
                                        kind: "npc",
                                        race: selected.race || null,
                                        role: selected.role || null,
                                        affiliation: selected.affiliation || null,
                                        status: selected.status || "alive",
                                        location_id: selected.location_id ?? null,
                                        last_known_location_id: selected.last_known_location_id ?? null,
                                        projected_destination_id: selected.projected_destination_id ?? null,
                                        map_icon_id: selected.map_icon_id ?? null,
                                        is_hidden: !!selected.is_hidden,
                                        x: selected.x ?? 0,
                                        y: selected.y ?? 0,
                                        roaming_speed: selected.roaming_speed ?? 0,
                                        tags: Array.isArray(selected.tags) ? selected.tags : [],
                                        description: selected.description || null,
                                        background: selected.background || null,
                                        motivation: selected.motivation || null,
                                        quirk: selected.quirk || null,
                                        mannerism: selected.mannerism || null,
                                        voice: selected.voice || null,
                                        secret: selected.secret || null,
                                        updated_at: nowISO,
                                      },
                                    ];
                                  });
                                  setMerchantProfiles((prev) => {
                                    const next = new Map(prev || []);
                                    next.delete(idStr);
                                    return next;
                                  });
                                }

                                // Update the focused entity immediately.
                                selectCharacterKey(`${target}:${selected.id}`);

                                // --- server-side conversion ---
                                let rpcErr = null;
                                try {
                                  const r = await supabase.rpc("set_character_kind", {
                                    p_character_id: selected.id,
                                    p_target: target,
                                  });
                                  if (r.error) rpcErr = r.error;
                                } catch (e2) {
                                  rpcErr = e2;
                                }

                                if (rpcErr) {
                                  // fallback: basic kind update
                                  const upd = await supabase
                                    .from("characters")
                                    .update({
                                      kind: target,
                                      storefront_enabled: target === "merchant" ? true : false,
                                      updated_at: nowISO,
                                    })
                                    .eq("id", selected.id);

                                  if (upd.error) {
                                    console.error(upd.error);
                                    alert(upd.error.message || "Conversion failed");
                                    await Promise.all([loadNpcs(), loadMerchants(), loadMerchantProfiles()]);
                                    return;
                                  }
                                }

                                // Reconcile with the DB.
                                await Promise.all([loadNpcs(), loadMerchants(), loadMerchantProfiles()]);
                              }}
                            />
                          ) : null}
                        </div>
                      ) : null}
                      metaLine={metaLine}
                      editable={canEditCharacter}
                      canSave={canEditCharacter}
                      extraDirty={detailsDirty}
                      profileHref={selected?.id ? `/map?npc=${encodeURIComponent(selected.id)}` : null}
                       profileText="Profile"
                       onOpenProfile={() => { setProfilePanelInitialView("profile"); setProfilePanelOpen(true); }}
                       inventoryHref={inventoryHref || null}
                      inventoryText="Inventory"
                      // Merchants have storefronts. (NPCs without a merchant record do not.)
                      storeHref={selected?.type === "merchant" && selected?.id && selected?.storefront_enabled ? `/map?merchant=${selected.id}` : null}
                       onOpenStore={selected?.type === "merchant" && selected?.id && selected?.storefront_enabled ? () => { setProfilePanelInitialView(c33ProfileCandidate ? "profile" : "shop"); setProfilePanelOpen(true); } : null}
                      itemBonuses={equippedEffects}
                      // Always render equipment from equipped inventory rows.
                      // NOTE: empty string is intentional (prevents falling back to legacy sheet.equipment).
                      equipmentOverride={equippedEquipmentText}
                      equipmentBreakdown={equippedBreakdown}
                      locationLabel={
                        selected?.location_id
                          ? (locationNameById.get(String(selected.location_id)) || "Unknown location")
                          : "Not listed"
                      }
                      locationValue={selected?.location_id ? String(selected.location_id) : ""}
                      locationOptions={(locations || []).map((l) => ({ id: String(l.id), name: l.name }))}
                      onChangeLocation={setCharacterLocation}
                      locationDisabled={!canEditCharacter}
                      effectsKey={effectsKey}
                      inventoryItems={npcSheetActions.inventoryRows}
                      spellActions={npcSheetActions.spellActions}
                      featureRows={npcSheetActions.featureRows}
                      actionsLoading={npcSheetActions.loading}
                      onActionCommand={npcSheetActions.canCommand ? npcSheetActions.handleActionCommand : null}
                      actionBusyKey={npcSheetActions.busyKey}
                      authorizePrint={c33ProfileCandidate ? () => verifyC33Print(supabase, {
                        actorId, characterId: selected.id, snapshot: managerSnapshot,
                        isCurrent: isCurrentSelectedActor,
                      }) : undefined}
                      printProfile={printableProfile}
                      printNotes={notes}
                      onSave={async (nextSheet) => {
                        if (!selected) return;

                        if (c33ProfileCandidate) {
                          await saveC33Manager(supabase, {
                            actorId, characterId: selected.id, isCurrent: isCurrentSelectedActor, snapshot: managerSnapshot,
                            base: detailsBase, draft: detailsDraft, sheet: nextSheet || {},
                          });
                          if (!isCurrentSelectedActor()) return;
                          await loadSelectedSheet(selectedKey, { force: true });
                          if (isCurrentSelectedActor()) setProfileRevision(value => value + 1);
                          return;
                        }

                        const updated_at = new Date().toISOString();

                        // Save narrative fields
                        if (canEditCharacter && detailsDraft) {
                          const patch = {
                            role: safeStr(detailsDraft.role) || null,
                            affiliation: safeStr(detailsDraft.affiliation) || null,
                            description: safeStr(detailsDraft.description) || null,
                            background: safeStr(detailsDraft.background) || null,
                            motivation: safeStr(detailsDraft.motivation) || null,
                            quirk: safeStr(detailsDraft.quirk) || null,
                            mannerism: safeStr(detailsDraft.mannerism) || null,
                            voice: safeStr(detailsDraft.voice) || null,
                            updated_at,
                          };

                          const upd = await supabase.from("characters").update(patch).eq("id", selected.id);
                          if (upd.error) throw upd.error;
                          await saveCharacterSecret(supabase, selected.id, detailsDraft.secret);
                        }

                        // Save sheet overlay
                        const up = await supabase
                          .from("character_sheets")
                          .upsert({ character_id: selected.id, sheet: nextSheet || {}, updated_at }, { onConflict: "character_id" });

                        if (up.error && !isSupabaseMissingTable(up.error)) throw up.error;

                        setDetailsBase(deepClone(detailsDraft || {}));

                        await Promise.all([loadNpcs(), loadMerchants(), loadMerchantProfiles(), loadSelectedSheet(selectedKey)]);
                      }}
                      onRoll={(r) => setLastRoll(r)}
                    />
                    )}

                    {!sheetLoading && !sheetLoadError ? (
                      <details className="mt-2">
                        <summary className="small" style={{ color: DIM, cursor: "pointer" }}>
                          View raw sheet JSON
                        </summary>
                        <pre
                          className="mt-2 p-2 rounded"
                          style={{
                            background: "rgba(255,255,255,0.04)",
                            border: `1px solid ${BORDER}`,
                            color: "rgba(255,255,255,0.88)",
                          }}
                        >
                          {JSON.stringify(sheetDraft || {}, null, 2)}
                        </pre>
                      </details>
                    ) : null}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
    {portraitPickerOpen && selected ? (
      <PortraitPickerModal
        show={portraitPickerOpen}
        characterId={selected.id}
        characterName={selected.name || "Character"}
        canEdit={canEditCharacter}
        currentStoragePath={selected.portrait_storage_path || selectedPortrait.storagePath || ""}
        currentUrl={selectedPortrait.url || ""}
        preferredUseCase={selected.storefront_enabled || selected.kind === "merchant" ? "merchant" : selected.kind || ""}
        onClose={() => setPortraitPickerOpen(false)}
        onSelected={applyPortraitPatchToSelected}
      />
    ) : null}
    {spritePickerOpen && selected ? (
      <SpritePickerModal
        show={spritePickerOpen}
        value={selected.sprite_path || null}
        characterName={selected.name || "Character"}
        disabled={!canEditCharacter}
        onClose={() => setSpritePickerOpen(false)}
        onChange={applySpritePatchToSelected}
      />
    ) : null}
    {profilePanelOpen && selected ? (
      <div className="npc-page-profile-panel-backdrop" onMouseDown={(event) => event.target === event.currentTarget ? setProfilePanelOpen(false) : null}>
        <div className="npc-page-profile-panel-shell">
          {c33ProfileCandidate ? (
            <C33NpcProfileHost actorId={actorId} characterId={selected.id} revision={profileRevision}
              onClose={closeCandidateProfile} />
          ) : <NpcPanel
            npc={selected}
            isAdmin={isAdmin || canEditCharacter}
            locations={locations}
            initialView={profilePanelInitialView}
            onClose={() => setProfilePanelOpen(false)}
            onOpenDrawer={() => {}}
            onBrowseWares={() => {}}
          />}
        </div>
      </div>
    ) : null}

    <NewNpcModal
        show={showNewNpcModal}
        onClose={() => setShowNewNpcModal(false)}
        onCreated={handleNewNpcCreated}
      />
    </div>
  );
}
