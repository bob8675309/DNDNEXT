// Disposable candidate: separate display authority from management authority.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  return value;
}
const fingerprint = value => JSON.stringify(canonical(value));
export async function readInventoryClassDisplay(scope, authClient, readDisplay) {
  try {
    const actorId = scope?.actorId, characterId = scope?.profile?.id;
    if (!UUID.test(actorId || '') || !UUID.test(characterId || '') || typeof readDisplay !== 'function') return null;
    const manager = scope.isAdmin, access = fingerprint(scope.inventoryAccess);
    const current = () => scope.isCurrent() === true && scope.actorId === actorId && scope.profile?.id === characterId && scope.isAdmin === manager && fingerprint(scope.inventoryAccess) === access;
    const session = async () => {
      const r = await authClient.auth.getSession();
      return !r?.error && r?.data?.session?.user?.id === actorId ? r.data.session.access_token : null;
    };
    if (!current()) return null;
    const token = await session();
    if (typeof token !== 'string' || !token || !current()) return null;
    const authorized = async () => {
      if (!current()) return false;
      const fresh = await scope.recheck();
      if (!current() || fresh?.profile?.id !== characterId || fresh.isAdmin !== manager || fingerprint(fresh.inventoryAccess) !== access) return false;
      const r = await scope.client.rpc('c33_can_read_progression_research_v1', { p_character_id: characterId });
      return current() && !r?.error && r?.data === true && await session() === token && current();
    };
    if (!await authorized()) return null;
    // readDisplay must use the independently verified, JWT-pinned minimal RPC,
    // validate selected identity, and return only the sanitized display shape.
    const projection = await readDisplay(authClient, actorId, characterId, current);
    if (!projection || !current() || !await authorized()) return null;
    return projection;
  } catch { return null; }
}

// Explicit display RPC, never the original full-reader endpoint. Dependencies
// are supplied by the eventual mount so this module can be tested in isolation.
export async function readActorPinnedClassDisplay(client, actorId, characterId, isCurrent, makeClient, sanitize) {
  try {
    const current = () => isCurrent() === true;
    if (!current() || !UUID.test(actorId || '') || !UUID.test(characterId || '')) return null;
    const before = await client.auth.getSession();
    const session = before?.data?.session;
    if (before?.error || session?.user?.id !== actorId || typeof session.access_token !== 'string' || !session.access_token || !current()) return null;
    const verified = await client.auth.getUser(session.access_token);
    if (verified?.error || verified?.data?.user?.id !== actorId || !current()) return null;
    const pinned = makeClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      accessToken: async () => session.access_token,
    });
    const response = await pinned.rpc('c33_get_class_display_research_v1', { p_character_id: characterId });
    if (!current() || response?.error || !Object.hasOwn(response || {}, 'data') || response.data?.character?.id !== characterId) return null;
    const after = await client.auth.getSession();
    if (after?.error || after?.data?.session?.user?.id !== actorId || after?.data?.session?.access_token !== session.access_token || !current()) return null;
    const reverified = await client.auth.getUser(session.access_token);
    if (reverified?.error || reverified?.data?.user?.id !== actorId || !current()) return null;
    return sanitize(response.data, characterId);
  } catch { return null; }
}
