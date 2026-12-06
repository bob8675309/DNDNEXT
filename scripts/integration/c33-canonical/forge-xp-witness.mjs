import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export async function verifyForgeXp({ pg, uuid, q, fighter, snapshot, owner, editor, inventory, outsider, makeAccount, api }) {
  const signature = "'public.add_character_xp_v1(uuid,bigint,text)'::regprocedure";
  const source = readFileSync("sql/20260710_02_character_progression_foundation.sql", "utf8");
  const match = source.match(/create or replace function public\.add_character_xp_v1\([^]*?as \$\$([^]*?)\$\$;/i);
  assert.ok(match, "XP source body missing");
  const bodyHash = createHash("sha256").update(match[1]).digest("hex");
  const definition = JSON.parse(pg(`SELECT jsonb_build_object(
    'md5',md5(pg_get_functiondef(oid)), 'bodySha',encode(sha256(convert_to(prosrc,'UTF8')),'hex'),
    'securityDefiner',prosecdef, 'volatility',provolatile, 'config',proconfig,
    'args',pg_get_function_arguments(oid),'result',pg_get_function_result(oid),
    'acl',proacl, 'anon',has_function_privilege('anon',oid,'EXECUTE'),
    'authenticated',has_function_privilege('authenticated',oid,'EXECUTE'))
    FROM pg_proc WHERE oid=${signature}`));
  assert.equal(definition.md5, "5f0da6cff0c2ea57cf344edd83a63516");
  assert.equal(bodyHash, "27ca24e297996172bd69dc2f3cdcdc62c6e787a0d41c202b390384d17b8e610d");
  assert.equal(definition.bodySha, bodyHash);
  assert.equal(definition.securityDefiner, true);
  assert.equal(definition.volatility, "v");
  assert.deepEqual(definition.config, ["search_path=pg_catalog, public, private, auth"]);
  assert.match(definition.args, /^p_character_id uuid, p_amount bigint, p_reason text DEFAULT NULL/);
  assert.equal(definition.result, "jsonb");
  assert.equal(definition.anon, false);
  assert.equal(definition.authenticated, true);
  assert.ok(definition.acl.includes("authenticated=X/postgres"));
  assert.ok(!definition.acl.some(entry => entry.startsWith("anon=") || entry.startsWith("=")));
  console.log("SOURCE C33-FORGE-XP " + JSON.stringify(definition));

  const admin = await makeAccount("admin", "original lowercase admin");
  const gm = await makeAccount("gm", "GM");
  const dm = await makeAccount("dm", "DM");
  pg(`INSERT INTO public.user_profiles(id,role) VALUES ${[admin, gm, dm].map(actor =>
    `(${uuid(actor.id)},${q(actor.role)})`).join(",")}`);
  const binding = `character_id=${uuid(fighter.id)}`;
  const grant = `${binding} AND user_id=${uuid(editor.id)}`;
  const award = (actor, amount, reason) => actor.who.rpc("add_character_xp_v1", {
    p_character_id: fighter.id, p_amount: amount, p_reason: reason,
  });
  const denied = async (actor, amount) => {
    const before = snapshot();
    const response = await award(actor, amount, "Denied award");
    assert.equal(response.data, null);
    assert.equal(response.error?.code, "42501");
    assert.deepEqual(snapshot(), before);
  };

  // The retained Class witness has already revoked this grant. Check the
  // next ordinary transaction on that same session before restoring the fixture grant.
  const token = (await editor.who.auth.getSession()).data.session.access_token;
  await denied(editor, 1);
  assert.equal((await editor.who.auth.getSession()).data.session.access_token, token);
  for (const actor of [inventory, outsider, gm, dm, { who: api() }]) await denied(actor, 1);
  pg(`UPDATE public.character_permissions SET can_edit=true WHERE ${grant}`);
  await denied(editor, -1);
  await denied(owner, -1);
  console.log("PASS C33-FORGE-XP-DENIAL revoked editor on same token, inventory, unrelated, GM, DM and anonymous denied; editor and owner negative XP denied");

  const protectedData = () => snapshot().map((rows, index) => {
    if (index === 6) return rows.filter(row => row.character_id !== fighter.id);
    if (index === 7) return rows.filter(row => row.character_id !== fighter.id || row.event_type !== "xp_changed");
    return rows;
  });
  const baseline = protectedData();
  const progress = () => JSON.parse(pg(`SELECT to_jsonb(p) FROM public.character_progression p WHERE ${binding}`));
  const events = () => JSON.parse(pg(`SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY xp_before, id),'[]')
    FROM public.character_level_events e WHERE ${binding} AND event_type='xp_changed'`));
  const { experience_points, pending_level_up, updated_at, ...fixedProgress } = progress();
  assert.equal(experience_points, 300);
  assert.equal(pending_level_up, false);
  assert.deepEqual(events(), []);

  function checkState(expectedXp, pending) {
    const { experience_points: xp, pending_level_up: isPending, updated_at, ...fixed } = progress();
    assert.deepEqual([xp, isPending], [expectedXp, pending]);
    assert.deepEqual(fixed, fixedProgress);
    assert.deepEqual(protectedData(), baseline);
  }
  function checkEvent(event, actor, before, after, amount, reason) {
    assert.deepEqual([event.character_id, event.event_type, event.created_by, event.from_level, event.to_level,
      event.xp_before, event.xp_after, event.details],
    [fighter.id, "xp_changed", actor.id, 2, 2, before, after, { amount, reason }]);
  }
  async function checkedAward(actor, amount, reason, before, after, pending) {
    const ids = new Set(events().map(event => event.id));
    const response = await award(actor, amount, reason);
    assert.ifError(response.error);
    const added = events().filter(event => !ids.has(event.id));
    assert.equal(added.length, 1);
    assert.equal(events().length, ids.size + 1);
    checkEvent(added[0], actor, before, after, amount, reason.trim());
    assert.deepEqual(response.data.progression, progress());
    assert.equal(response.data.xp.current, after);
    assert.ok(response.data.events.some(event => event.id === added[0].id));
    checkState(after, pending);
  }

  await checkedAward(editor, 125, "  First award  ", 300, 425, false);
  console.log("PASS C33-FORGE-XP-EDITOR 300 to 425 with exactly one event and normalized reason");
  await checkedAward(editor, 475, "Threshold award", 425, 900, true);
  console.log("PASS C33-FORGE-XP-THRESHOLD XP reached 900, pending enabled, Fighter remained level 2");

  const parallel = [
    { actor: owner, amount: 11, reason: "Parallel owner award" },
    { actor: editor, amount: 19, reason: "Parallel editor award" },
  ];
  const results = await Promise.all(parallel.map(({ actor, amount, reason }) => award(actor, amount, reason)));
  results.forEach(response => assert.ifError(response.error));
  const chain = events().filter(event => event.xp_before >= 900);
  assert.equal(chain.length, 2);
  let prior = 900;
  for (const event of chain) {
    const index = parallel.findIndex(award => award.reason === event.details.reason);
    assert.ok(index >= 0);
    const { actor, amount, reason } = parallel[index];
    checkEvent(event, actor, prior, prior + amount, amount, reason);
    prior += amount;
    assert.equal(results[index].data.progression.experience_points, prior);
  }
  assert.equal(prior, 930);
  checkState(930, true);
  console.log("PASS C33-FORGE-XP-CONCURRENT both legitimate awards persisted with a contiguous event balance chain");

  await checkedAward(editor, 7, "Identical legitimate award", 930, 937, true);
  await checkedAward(editor, 7, "Identical legitimate award", 937, 944, true);
  console.log("PASS C33-FORGE-XP-REPEAT two deliberate identical awards each applied with a distinct event");

  await checkedAward(admin, -1000, "Admin correction", 944, 0, false);
  const { data, error } = await owner.who.rpc("get_character_progression_v1", { p_character_id: fighter.id });
  assert.ifError(error);
  assert.deepEqual(data.progression, progress());
  assert.equal(data.character.id, fighter.id);
  assert.equal(data.xp.current, 0);
  assert.equal(data.events.filter(event => event.event_type === "xp_changed").length, 7);
  assert.equal(data.events.find(event => event.event_type === "player_character_created").id, fighter.events[0].id);
  console.log("PASS C33-FORGE-XP-ADMIN lowercase admin floored XP to zero, cleared pending, preserved level and all protected data");
  return admin;
}
