import assert from "node:assert/strict";

class DisposableResponseLost extends Error {}

export async function verifyForgeXpLostResponse({ pg, uuid, snapshot, fighter, editor, owner }) {
  const binding = `character_id=${uuid(fighter.id)}`;
  const readProgression = () => JSON.parse(pg(
    `SELECT to_jsonb(p) FROM public.character_progression p WHERE ${binding}`));
  const readEvents = () => JSON.parse(pg(
    `SELECT jsonb_agg(to_jsonb(e) ORDER BY id) FROM public.character_level_events e WHERE ${binding}`));

  const before = readProgression();
  const priorEvents = readEvents();
  const protectedBefore = snapshot();
  assert.equal(before.experience_points, 0);
  assert.equal(before.pending_level_up, false);
  assert.equal(priorEvents.filter(event => event.event_type === "xp_changed").length, 7);

  const { data: { session }, error } = await editor.who.auth.getSession();
  assert.ifError(error);
  assert.equal(session?.user.id, editor.id);
  const amount = 23;
  const reason = "  Disposable award with lost acknowledgement  ";
  let posts = 0;

  // The transport receives headers from the real RPC and discards the
  // successful response before the caller can consume it. The caller makes
  // a fresh read to reconcile the ambiguous outcome.
  async function sendOnce() {
    assert.equal(++posts, 1);
    const response = await fetch("http://127.0.0.1:54321/rest/v1/rpc/add_character_xp_v1", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: {
        apikey: process.env.DNDNEXT_PROGRESS_READER_LOCAL_ANON_KEY,
        Authorization: `Bearer ${session.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_character_id: fighter.id, p_amount: amount, p_reason: reason }),
    });
    assert.ok(response.ok, `Disposal requires a successful RPC response, received ${response.status}`);
    await response.body.cancel();
    throw new DisposableResponseLost("Disposable test dropped the award acknowledgement");
  }
  await assert.rejects(sendOnce, DisposableResponseLost);
  assert.equal(posts, 1);

  const persisted = readProgression();
  const { updated_at, ...stable } = persisted;
  const { updated_at: previousTimestamp, ...priorStable } = before;
  assert.deepEqual(stable, { ...priorStable, experience_points: amount });

  const events = readEvents();
  const priorIds = new Set(priorEvents.map(event => event.id));
  assert.equal(events.length, priorEvents.length + 1);
  const [added] = events.filter(event => !priorIds.has(event.id));
  assert.deepEqual(events.filter(event => priorIds.has(event.id)), priorEvents);
  assert.deepEqual({
    characterId: added.character_id, actor: added.created_by, type: added.event_type,
    xp: [added.xp_before, added.xp_after], levels: [added.from_level, added.to_level], details: added.details,
  }, {
    characterId: fighter.id, actor: editor.id, type: "xp_changed",
    xp: [0, amount], levels: [2, 2], details: { amount, reason: reason.trim() },
  });

  const read = await owner.who.rpc("get_character_progression_v1", { p_character_id: fighter.id });
  assert.ifError(read.error);
  assert.equal(read.data.character.id, fighter.id);
  assert.equal(read.data.xp.current, amount);
  assert.deepEqual(read.data.progression, persisted);
  assert.deepEqual(read.data.events.find(event => event.id === added.id), added);

  // The Fighter progression row and new event were checked in full above.
  const protectedAfter = snapshot();
  for (const state of [protectedBefore, protectedAfter]) {
    state[6] = state[6].filter(row => row.character_id !== fighter.id);
  }
  protectedAfter[7] = protectedAfter[7].filter(row => row.id !== added.id);
  assert.deepEqual(protectedAfter, protectedBefore);
  console.log("PASS C33-FORGE-XP-LOST-RESPONSE single signed editor award reconciled by guarded read; Fighter 0 to 23 XP, level 2, pending false, one new event, protected state unchanged");
}
