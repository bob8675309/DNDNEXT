import { saveCharacterSecret } from "./characterSecrets";
import { readTownGameManagerNpcProfileCandidate } from "./c34/t31GameManagerRoleProfileCandidate.mjs";

const narrativeKeys = ["role", "affiliation", "description", "background", "motivation", "quirk", "mannerism", "voice"];
const text = value => String(value ?? "").trim() || null;

export async function readC33Profile(client, actorId, characterId, isCurrent) {
  if (!isCurrent()) return null;
  const result = await readTownGameManagerNpcProfileCandidate(client, characterId, {
    isCurrent, withDossier: true, withSheet: true,
  });
  const auth = await client.auth.getUser();
  if (!isCurrent() || auth.error || auth.data?.user?.id !== actorId) return null;
  return result.status === "ok" ? result : null;
}

export function c33Narrative(snapshot) {
  const { profile, editorNarrative, dossier } = snapshot;
  const fields = Object.fromEntries(narrativeKeys.map(key => [
    key, text((key === "role" || key === "affiliation" || key === "description" ? profile : editorNarrative)?.[key]),
  ]));
  return { ...fields, secret: text(dossier?.secret) };
}

export async function saveC33Manager(client, { actorId, characterId, isCurrent, snapshot, base, draft, sheet }) {
  const denied = () => new Error("Character edit authorization expired. Reopen the current character before saving.");
  const patch = Object.fromEntries(narrativeKeys.filter(key => text(base?.[key]) !== text(draft?.[key]))
    .map(key => [key, text(draft[key])]));
  const secretChanged = text(base?.secret) !== text(draft?.secret);
  async function check() {
    const current = await readC33Profile(client, actorId, characterId, isCurrent);
    if (!current?.capabilities.canEdit || current.roleCapabilities.role !== snapshot.roleCapabilities.role ||
        (secretChanged && !current.dossier)) throw denied();
  }
  await check();
  if (Object.keys(patch).length) {
    const narrative = await client.rpc("c34_npc_narrative_save_research_v1", { p_character_id: characterId, p_patch: patch });
    if (narrative.error || narrative.data !== true) throw denied();
    await check();
  }
  if (secretChanged) {
    await saveCharacterSecret(client, characterId, draft.secret);
    await check();
  }
  const result = await client.from("character_sheets").upsert({
    character_id: characterId, sheet, updated_at: new Date().toISOString(),
  }, { onConflict: "character_id" });
  if (result.error) throw result.error;
}

export function c33PrintProfile({ profile, dossier, editorNarrative }) {
  const narrative = dossier || editorNarrative;
  return {
    ...profile,
    backgroundNarrative: narrative?.background,
    motivation: narrative?.motivation,
    quirk: narrative?.quirk,
    mannerism: narrative?.mannerism,
    voice: narrative?.voice,
    secret: dossier?.secret || "",
  };
}

export function c33PrintFingerprint(snapshot) {
  return JSON.stringify([c33PrintProfile(snapshot), snapshot.sheet, snapshot.editorNarrative]);
}

export class CharacterSheetPrintRefusal extends Error {}

export async function verifyC33Print(client, { actorId, characterId, isCurrent, snapshot }) {
  const fresh = await readC33Profile(client, actorId, characterId, isCurrent);
  if (!fresh?.capabilities.canPrint || fresh.roleCapabilities.role !== snapshot.roleCapabilities.role ||
      Boolean(fresh.dossier) !== Boolean(snapshot.dossier)) {
    throw new CharacterSheetPrintRefusal("Character Sheet print authorization expired.");
  }
  // Recheck the export source before rendering and before handing off bytes.
  // Keep already-generated stale content inside this failed print attempt.
  if (c33PrintFingerprint(fresh) !== c33PrintFingerprint(snapshot)) {
    throw new CharacterSheetPrintRefusal("Character Sheet print data changed. Refresh before printing.");
  }
}
