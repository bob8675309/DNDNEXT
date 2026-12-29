import { createClient } from "@supabase/supabase-js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const owns = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const safeText = value => typeof value === "string" ? value.trim().slice(0, 180) : "";
const integer = value => Number.isSafeInteger(value) && value >= 0;

function safeFeatures(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 30).map(feature => {
    if (typeof feature === "string") return safeText(feature.split("|")[0]);
    if (!feature || typeof feature !== "object" || Array.isArray(feature)) return "";
    return safeText(feature.name || feature.label || feature.title);
  }).filter(Boolean);
}

// The original reader returns much more data, including level-event details.
// The mounted surface deliberately retains only fields required for display.
export function sanitizeReadOnlyProgression(raw, requestedCharacterId) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) ||
      !UUID.test(String(requestedCharacterId || "")) ||
      String(raw.character?.id || "").toLowerCase() !== String(requestedCharacterId).toLowerCase()) return null;
  const characterName = safeText(raw.character.name) || "Character";
  if (raw.progression == null) return { characterName, progression: null };
  if (!raw.progression || typeof raw.progression !== "object" || Array.isArray(raw.progression) ||
      !raw.class || typeof raw.class !== "object" || Array.isArray(raw.class) ||
      !Number.isInteger(raw.progression.class_level) || raw.progression.class_level < 1 || raw.progression.class_level > 20 ||
      !Number.isInteger(raw.currentLevel?.class_level) || raw.currentLevel.class_level !== raw.progression.class_level ||
      !raw.xp || typeof raw.xp !== "object" || Array.isArray(raw.xp) ||
      !integer(raw.xp.current) || !integer(raw.xp.levelFloor) ||
      !(raw.xp.nextThreshold === null || integer(raw.xp.nextThreshold)) ||
      typeof raw.xp.percent !== "number" || !Number.isFinite(raw.xp.percent) || raw.xp.percent < 0 || raw.xp.percent > 100) return null;

  const level = raw.progression.class_level;
  const nextLevel = raw.nextLevel && typeof raw.nextLevel === "object" && !Array.isArray(raw.nextLevel) &&
    Number.isInteger(raw.nextLevel.class_level) && raw.nextLevel.class_level === level + 1
    ? { level: raw.nextLevel.class_level, features: safeFeatures(raw.nextLevel.features) }
    : null;
  const subclass = safeText(raw.progression.subclass_name);
  return {
    characterName,
    progression: {
      className: safeText(raw.class.class_name),
      source: safeText(raw.class.source),
      level,
      subclass,
      proficiencyBonus: Number.isInteger(raw.currentLevel.proficiency_bonus) ? raw.currentLevel.proficiency_bonus : null,
      currentFeatures: safeFeatures(raw.currentLevel.features),
      nextLevel,
      xp: {
        current: raw.xp.current,
        levelFloor: raw.xp.levelFloor,
        nextThreshold: raw.xp.nextThreshold,
        percent: raw.xp.percent,
      },
    },
  };
}

// Snapshot and pin the JWT for one request, then verify the same token and
// actor again before returning its result. A refreshed/re-authenticated same
// actor invalidates the old response just like an actor or character switch.
export async function readActorPinnedProgression(client, actorId, characterId, isCurrent, makeClient = createClient) {
  const current = () => typeof isCurrent === "function" && isCurrent();
  if (!current() || !UUID.test(String(actorId || "")) || !UUID.test(String(characterId || ""))) return null;
  const before = await client.auth.getSession();
  const session = before?.data?.session;
  if (before?.error || session?.user?.id !== actorId || !session?.access_token || !current()) return null;
  const verified = await client.auth.getUser(session.access_token);
  if (verified?.error || verified?.data?.user?.id !== actorId || !current()) return null;

  const pinned = makeClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    accessToken: async () => session.access_token,
  });
  const response = await pinned.rpc("get_character_progression_v1", { p_character_id: characterId });
  if (!current() || response?.error || !owns(response || {}, "data")) return null;
  const after = await client.auth.getSession();
  if (after?.error || after?.data?.session?.user?.id !== actorId ||
      after?.data?.session?.access_token !== session.access_token || !current()) return null;
  const reverified = await client.auth.getUser(session.access_token);
  if (reverified?.error || reverified?.data?.user?.id !== actorId || !current()) return null;
  return sanitizeReadOnlyProgression(response.data, characterId);
}
