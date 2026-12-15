// Research-only bridge for the existing actor-pinned, sanitized progression
// reader. This is not a replacement for its server authorization guard.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}
const fingerprint = value => JSON.stringify(canonical(value));

// readProjection is the existing readActorPinnedProgression function. Its
// contract includes actual JWT/actor verification and the selected-ID check.
// The parent owns the current generation and its token-bound scope recheck.
export async function readScopedClassProjection(scope, authClient, readProjection) {
  const current = () => scope?.isCurrent?.() === true;
  try {
    if (!current() || scope.canManageCharacter !== true ||
        !UUID.test(scope.actorId || "") || !UUID.test(scope.profile?.id || "") ||
        typeof readProjection !== "function" || !authClient) return null;
    const actorId = scope.actorId, characterId = scope.profile.id;
    const manager = scope.isAdmin, access = fingerprint(scope.inventoryAccess);
    const matches = fresh => current() && scope.actorId === actorId &&
      scope.profile?.id === characterId && scope.canManageCharacter === true &&
      scope.isAdmin === manager && fingerprint(scope.inventoryAccess) === access &&
      fresh?.profile?.id === characterId && fresh.canManageCharacter === true &&
      fresh.isAdmin === manager && fingerprint(fresh.inventoryAccess) === access;
    if (!matches(await scope.recheck())) return null;
    const projection = await readProjection(authClient, actorId, characterId, current);
    if (!current() || !projection) return null;
    // A same-JWT edit or role revoke may happen while the reader is pending.
    // Do not publish just because the pinned token still belongs to the actor.
    if (!matches(await scope.recheck())) return null;
    return projection;
  } catch {
    return null;
  }
}
