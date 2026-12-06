import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

function verifyReviewSources(pg) {
  const source = readFileSync("sql/20260710_04_character_xp_level_up_review.sql", "utf8");
  const reviewed = [
    ["public.can_manage_character_progression_v1", "uuid", "s", "boolean"],
    ["public.get_character_level_up_review_v1", "uuid", "s", "jsonb"],
    ["public.begin_character_level_up_v1", "uuid", "v", "jsonb"],
    ["public.cancel_character_level_up_v1", "uuid", "v", "jsonb"],
    ["private.cancel_invalid_level_up_session_v1", "", "v", "trigger"],
  ];
  const fingerprints = {};
  for (const [name, args, volatility, result] of reviewed) {
    const original = source.match(new RegExp(`create or replace function ${name.replace(".", "\\.")}\\([^]*?as \\$\\$([^]*?)\\$\\$;`, "i"));
    assert.ok(original, `Original review source absent: ${name}`);
    const installed = JSON.parse(pg(`SELECT jsonb_build_object(
      'md5',md5(pg_get_functiondef(oid)), 'bodySha',encode(sha256(convert_to(prosrc,'UTF8')),'hex'),
      'args',pg_get_function_arguments(oid),'result',pg_get_function_result(oid),
      'volatility',provolatile,'securityDefiner',prosecdef,'config',proconfig,'acl',proacl,
      'anon',has_function_privilege('anon',oid,'EXECUTE'),
      'authenticated',has_function_privilege('authenticated',oid,'EXECUTE'))
      FROM pg_proc WHERE oid='${name}(${args})'::regprocedure`));
    assert.equal(installed.bodySha, createHash("sha256").update(original[1]).digest("hex"), name);
    assert.equal(installed.args, args ? "p_character_id uuid" : "");
    assert.equal(installed.result, result);
    assert.equal(installed.volatility, volatility);
    assert.equal(installed.securityDefiner, true);
    const publicRpc = name.startsWith("public.");
    assert.deepEqual(installed.config, [publicRpc ? "search_path=pg_catalog, public, private, auth" : "search_path=pg_catalog, public, private"]);
    if (publicRpc) {
      assert.equal(installed.anon, false);
      assert.equal(installed.authenticated, true);
      assert.ok(installed.acl.includes("authenticated=X/postgres"));
      assert.ok(!installed.acl.some(entry => entry.startsWith("=") || entry.startsWith("anon=")));
    }
    fingerprints[name] = installed.md5;
  }
  assert.equal(fingerprints["private.cancel_invalid_level_up_session_v1"], "f6dcf56f72091961d0e9958e86367dd1");
  const table = "'public.character_level_up_sessions'::regclass";
  assert.equal(pg(`SELECT relrowsecurity FROM pg_class WHERE oid=${table}`), "t");
  for (const role of ["anon", "authenticated"]) {
    for (const privilege of ["SELECT", "INSERT", "UPDATE", "DELETE"]) {
      assert.equal(pg(`SELECT has_table_privilege('${role}',${table},'${privilege}')`), "f");
    }
  }
  const constraints = JSON.parse(pg(`SELECT jsonb_object_agg(conname,pg_get_constraintdef(oid))
    FROM pg_constraint WHERE conrelid=${table} AND convalidated`));
  assert.deepEqual(Object.keys(constraints).sort(), [
    "character_level_up_sessions_character_id_fkey", "character_level_up_sessions_created_by_fkey",
    "character_level_up_sessions_from_level_check", "character_level_up_sessions_pkey",
    "character_level_up_sessions_status_check", "character_level_up_sessions_to_level_check",
  ]);
  assert.match(constraints.character_level_up_sessions_character_id_fkey, /ON DELETE CASCADE$/);
  assert.match(constraints.character_level_up_sessions_created_by_fkey, /ON DELETE SET NULL$/);
  assert.match(constraints.character_level_up_sessions_to_level_check, /to_level = \(from_level \+ 1\)/);
  const index = pg(`SELECT pg_get_indexdef(indexrelid) FROM pg_index
    WHERE indrelid=${table} AND indisunique AND indisvalid
      AND indexrelid='public.character_level_up_sessions_one_open_idx'::regclass`);
  assert.match(index, /\(character_id\) WHERE \(status = 'open'::text\)$/);
  const trigger = pg(`SELECT pg_get_triggerdef(oid) FROM pg_trigger
    WHERE tgrelid='public.character_progression'::regclass AND NOT tgisinternal AND tgenabled='O'
      AND tgname='cancel_invalid_level_up_session_v1'`);
  assert.match(trigger, /AFTER UPDATE OF class_level, pending_level_up ON public\.character_progression FOR EACH ROW EXECUTE FUNCTION private\.cancel_invalid_level_up_session_v1\(\)$/);
  console.log("SOURCE C33-FORGE-REVIEW " + JSON.stringify(fingerprints));
  console.log("PASS C33-FORGE-REVIEW-SOURCE original review and trigger bodies, security, ACL, RLS, constraints and one-open index");
}

export async function verifyForgeLevelUpReview({ pg, uuid, fighter, snapshot, owner, editor, admin, inventory, outsider, api }) {
  verifyReviewSources(pg);
  const args = { p_character_id: fighter.id };
  const review = "get_character_level_up_review_v1";
  const begin = "begin_character_level_up_v1";
  const cancel = "cancel_character_level_up_v1";
  async function rpc(actor, name, parameters = args) {
    const { data, error } = await actor.who.rpc(name, parameters);
    assert.ifError(error);
    return data;
  }
  const binding = `character_id=${uuid(fighter.id)}`;
  const rows = (table, where = "true") => JSON.parse(pg(
    `SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY id),'[]') FROM public.${table} t WHERE ${where}`));
  const sessions = () => rows("character_level_up_sessions");
  const events = () => rows("character_level_events", binding);
  const initial = snapshot();
  const initialEvents = events();
  const initialProgress = initial[6].find(row => row.character_id === fighter.id);
  const state = () => [snapshot(), sessions()];
  assert.deepEqual([initialProgress.class_level, initialProgress.experience_points, initialProgress.pending_level_up], [2, 23, false]);
  assert.deepEqual(sessions(), []);
  assert.equal(await rpc(owner, review), null);
  const beforeIneligible = state();
  const ineligible = await owner.who.rpc(begin, args);
  assert.equal(ineligible.data, null);
  assert.equal(ineligible.error?.code, "P0001");
  assert.match(ineligible.error?.message, /XP threshold/);
  assert.deepEqual(state(), beforeIneligible);
  console.log("PASS C33-FORGE-REVIEW-BELOW-THRESHOLD no open session and begin rejected at 23 XP");

  function newlyAdded(before) {
    const after = events();
    const known = new Set(before.map(event => event.id));
    assert.deepEqual(after.filter(event => known.has(event.id)), before);
    assert.equal(after.length, before.length + 1);
    return after.find(event => !known.has(event.id));
  }
  const award = async (amount, from, to, pending, reason) => {
    const oldEvents = events();
    const data = await rpc(admin, "add_character_xp_v1", {
      ...args, p_amount: amount, p_reason: reason,
    });
    assert.deepEqual([data.progression.class_level, data.xp.current, data.progression.pending_level_up], [2, to, pending]);
    const event = newlyAdded(oldEvents);
    assert.deepEqual([event.event_type, event.created_by, event.from_level, event.to_level,
      event.xp_before, event.xp_after, event.details],
    ["xp_changed", admin.id, 2, 2, from, to, { amount, reason }]);
  };
  await award(877, 23, 900, true, "Earned review fixture XP");
  assert.deepEqual(sessions(), []);
  const readyToReview = snapshot();

  const classLevel = JSON.parse(pg(`SELECT jsonb_build_object(
    'classKey',c.class_key,'className',c.class_name,'source',c.source,'ruleset',c.ruleset,'hitDie',c.hit_die,
    'features',l.features,'choices',l.choices,'proficiencyBonus',l.proficiency_bonus,
    'spellSlots',l.spell_slots,'cantripsKnown',l.cantrips_known,'spellsKnown',l.spells_known,
    'requiredXp',l.xp_threshold,'rawPayload',l.raw_payload)
    FROM public.class_catalog c JOIN public.class_level_progression l ON l.class_id=c.id
    WHERE c.id=${uuid(fighter.classId)} AND l.class_level=3`));
  const { hitDie, choices, rawPayload, ...catalogPreview } = classLevel;
  assert.equal(classLevel.source, "XPHB");
  assert.equal(classLevel.requiredXp, 900);
  assert.notEqual(rawPayload.source, "5etools_class_progression", "The synthetic fixture must retain its unreviewed provenance");
  const required = [
    { key: "hp_method", type: "single", label: "Hit Point Increase", options: ["fixed", "roll"], required: true, hitDie },
    ...choices,
  ];
  assert.equal(hitDie, 10);
  const expectedPreview = {
    ...catalogPreview, fromLevel: 2, toLevel: 3, xp: 900, choices: required, metadataReady: false,
  };
  async function beginReview() {
    const oldEvents = events();
    const response = await rpc(owner, begin);
    const session = response.session;
    assert.deepEqual([session.character_id, session.created_by, session.from_level, session.to_level,
      session.status, session.metadata_ready, session.completed_at], [fighter.id, owner.id, 2, 3, "open", false, null]);
    assert.deepEqual(session.selections, {});
    assert.deepEqual(session.required_choices, required);
    assert.deepEqual(session.preview, expectedPreview);
    assert.deepEqual(response.preview, expectedPreview);
    assert.equal(response.metadataReady, false);
    assert.equal(response.canComplete, false);
    assert.match(response.message, /reviewed 2024 class metadata/);
    assert.deepEqual(sessions().filter(row => row.status === "open"), [session]);
    const event = newlyAdded(oldEvents);
    assert.deepEqual([event.event_type, event.created_by, event.from_level, event.to_level,
      event.xp_before, event.xp_after, event.details],
    ["level_up_review_started", owner.id, 2, 3, 900, 900, { sessionId: session.id, source: "XPHB", metadataReady: false }]);
    return session;
  }
  const first = await beginReview();
  console.log("PASS C33-FORGE-REVIEW-BEGIN authorized owner opened level 2 to 3 at 900 XP with persisted preview");
  console.log("PASS C33-FORGE-REVIEW-METADATA unreviewed XPHB remains not ready; required hp_method fixed or roll with d10; canComplete false");

  const firstEvents = events();
  const reopened = await rpc(owner, begin);
  assert.equal(reopened.session.id, first.id);
  assert.deepEqual(events(), firstEvents);
  assert.deepEqual(sessions(), [reopened.session]);
  for (const actor of [owner, editor]) {
    assert.deepEqual(await rpc(actor, review), {
      session: reopened.session, preview: expectedPreview, metadataReady: false, canComplete: false,
    });
  }
  console.log("PASS C33-FORGE-REVIEW-REOPEN same session and event count; owner and editor read persisted preview");

  const beforeDenials = state();
  for (const actor of [inventory, outsider, { who: api() }]) {
    for (const endpoint of [review, begin, cancel]) {
      const result = await actor.who.rpc(endpoint, args);
      assert.equal(result.data, null);
      assert.equal(result.error?.code, "42501");
    }
  }
  assert.deepEqual(state(), beforeDenials);
  console.log("PASS C33-FORGE-REVIEW-ACL inventory-only, unrelated and anonymous callers denied by all three endpoints");

  const cancelled = await rpc(owner, cancel);
  const { updated_at, ...priorSession } = reopened.session;
  assert.deepEqual(cancelled, { ...priorSession, status: "cancelled", updated_at: cancelled.updated_at });
  assert.deepEqual(sessions(), [cancelled]);
  assert.equal(await rpc(owner, review), null);
  const cancelEvent = newlyAdded(firstEvents);
  assert.deepEqual([cancelEvent.event_type, cancelEvent.created_by, cancelEvent.from_level, cancelEvent.to_level,
    cancelEvent.xp_before, cancelEvent.xp_after, cancelEvent.details],
  ["level_up_review_cancelled", owner.id, 2, 3, null, null, { sessionId: first.id }]);
  assert.deepEqual(snapshot()[6], readyToReview[6]);
  console.log("PASS C33-FORGE-REVIEW-CANCEL explicit cancellation persisted and recorded one event without changing progression");

  const second = await beginReview();
  assert.notEqual(second.id, first.id);
  const beforeCorrection = sessions().find(row => row.id === second.id);
  await award(-1, 900, 899, false, "Correct review fixture XP");
  assert.equal(await rpc(owner, review), null);
  const { updated_at: secondTimestamp, ...priorSecond } = beforeCorrection;
  const allSessions = sessions();
  assert.equal(allSessions.length, 2);
  assert.deepEqual(allSessions.find(row => row.id === first.id), cancelled);
  const { updated_at: finalTimestamp, ...finalSecond } = allSessions.find(row => row.id === second.id);
  assert.deepEqual(finalSecond, { ...priorSecond, status: "cancelled" });
  assert.ok(finalTimestamp >= secondTimestamp);
  console.log("PASS C33-FORGE-REVIEW-AUTO-CANCEL a distinct second session cancelled after XP fell to 899; only the XP correction event added");

  const after = snapshot();
  const finalProgress = after[6].find(row => row.character_id === fighter.id);
  const { updated_at: finalProgressTime, ...finalProgressFields } = finalProgress;
  const { updated_at: initialProgressTime, ...initialProgressFields } = initialProgress;
  assert.deepEqual(finalProgressFields, { ...initialProgressFields, experience_points: 899 });
  assert.equal(events().length, initialEvents.length + 5);
  for (const records of [initial, after]) {
    records[6] = records[6].filter(row => row.character_id !== fighter.id);
  }
  const retainedEvents = new Set(initial[7].map(row => row.id));
  after[7] = after[7].filter(row => row.character_id !== fighter.id || retainedEvents.has(row.id));
  assert.deepEqual(after, initial);
  console.log("PASS C33-FORGE-REVIEW-PRESERVATION exactly two XP events, two starts and one explicit cancel; no permanent advancement or sibling drift");
}
