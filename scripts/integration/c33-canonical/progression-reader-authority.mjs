// Signed, disposable authority witness for the source-original progression
// reader and an unmounted one-guard candidate. Uses only local GoTrue/PG17.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const origin = process.env.DNDNEXT_I1G_LOCAL_URL;
assert.equal(origin, "http://127.0.0.1:54321");
const sourceCompleteMode = process.env.DNDNEXT_PROGRESS_READER_MODE === "SOURCE_COMPLETE";
for (const [key, value] of Object.entries({
  CI: "true", GITHUB_ACTIONS: "true", PGHOST: "127.0.0.1",
  PGUSER: "postgres", PGDATABASE: "postgres",
  DNDNEXT_I1G_LOCAL_CONFIRM: "DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY",
})) assert.equal(process.env[key], value, key);
assert.equal(Number(process.env.PGPORT), sourceCompleteMode ? 55624 : 55622, "expected the isolated PostgreSQL instance for this reader fixture mode");
assert.ok(process.env.DNDNEXT_I1G_LOCAL_ANON_KEY);
assert.ok(!process.env.PGSERVICE && !process.env.PGHOSTADDR);

const sql = input => execFileSync("psql", ["-XqAt", "-v", "ON_ERROR_STOP=1"], {
  input, encoding: "utf8", timeout: 60000,
}).trim();
const q = value => "'" + String(value).replaceAll("'", "''") + "'";
const ok = response => { assert.ifError(response.error); return response.data; };
const api = () => createClient(origin, process.env.DNDNEXT_I1G_LOCAL_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const migrationPath = "sql/20260710_02_character_progression_foundation.sql";
const migration = readFileSync(migrationPath, "utf8");
assert.equal(execFileSync("git", ["hash-object", migrationPath], { encoding: "utf8" }).trim(), "b1b9781e06e9210a30c520b7f531bce7cbdbd82a", "historical authority source pin changed");
const functionMatch = migration.match(/create or replace function public\.get_character_progression_v1\(p_character_id uuid\)[\s\S]*?as \$\$([\s\S]*?)\$\$;/i);
const managerMatch = migration.match(/create or replace function private\.can_manage_character_progression_v1\(p_character_id uuid\)[\s\S]*?as \$\$([\s\S]*?)\$\$;/i);
assert.ok(functionMatch && managerMatch, "pinned original progression reader and manager helper must exist");
const reviewMigration = readFileSync("sql/20260710_04_character_xp_level_up_review.sql", "utf8");
assert.equal(execFileSync("git", ["hash-object", "sql/20260710_04_character_xp_level_up_review.sql"], { encoding: "utf8" }).trim(), "81bce9bec9c59b3b673aeaada913cd054e4b74c7", "progression authority source pin changed");
const publicManagerMatch = reviewMigration.match(/create or replace function public\.can_manage_character_progression_v1\(p_character_id uuid\)[\s\S]*?as \$\$([\s\S]*?)\$\$;/i);
assert.ok(publicManagerMatch, "retained public progression manager projection must exist");
const reducedFixturePath = "scripts/fixtures/p1_3_levelup_v5_local_auth_pg17.sql";
const reducedFixture = readFileSync(reducedFixturePath, "utf8");
assert.equal(execFileSync("git", ["hash-object", reducedFixturePath], { encoding: "utf8" }).trim(), "6619cc35a9e927696868bf13d3c8942116c9c8c3", "known reduced P1.3 fixture pin changed");
const reducedReaderMatch = reducedFixture.match(/CREATE FUNCTION public\.get_character_progression_v1\(uuid\)[\s\S]*?AS \$f\$([\s\S]*?)\$f\$;/i);
assert.ok(reducedReaderMatch, "known P1.3 reduced reader fixture must be identifiable");
const originalDefinition = functionMatch[0];
const privateManagerDefinition = managerMatch[0];
const originalBody = functionMatch[1];
const oldGate = `  if auth.uid() is null and not private.current_user_is_admin() then
    raise exception 'Sign in is required to view character progression.' using errcode = '42501';
  end if;`;
const newGate = `  if auth.uid() is null or private.can_manage_character_progression_v1(p_character_id) is not true then
    raise exception 'You do not have permission to view character progression.' using errcode = '42501';
  end if;`;
assert.equal(originalBody.split(oldGate).length, 2, "source guard must appear exactly once");
const candidateBody = originalBody.replace(oldGate, newGate);
const candidatePath = "scripts/integration/c33-canonical/progression-reader-guard-candidate.sql";

const hexBody = signature => sql("SELECT encode(convert_to(prosrc,'UTF8'),'hex') FROM pg_proc WHERE oid=" + q(signature) + "::regprocedure");
const permissions = "public.can_manage_character_progression_v1(uuid)";
const legacy = "public.get_character_progression_v1(uuid)";
const fingerprint = name => sql("SELECT md5(pg_get_functiondef(" + q(name) + "::regprocedure))");
const functionProperties = signature => JSON.parse(sql(`SELECT jsonb_build_object(
 'securityDefiner',p.prosecdef,
 'volatility',p.provolatile::text,
 'config',coalesce(to_jsonb(p.proconfig),'[]'::jsonb),
 'arguments',coalesce(to_jsonb(p.proargnames),'[]'::jsonb),
 'acl',coalesce(to_jsonb(p.proacl),'[]'::jsonb)
)::text FROM pg_proc p WHERE p.oid='${signature}'::regprocedure`));
const readerProperties = () => functionProperties(legacy);
const noAccess = async (client, id) => {
  const result = await client.rpc("get_character_progression_v1", { p_character_id: id });
  assert.ok(result.error, "unauthorized progression reader unexpectedly returned data");
  assert.equal(result.error.code, "42501", result.error.message);
};

assert.match(sql("SHOW server_version"), /^17\./);
assert.equal(sql("SELECT current_database()"), "postgres");
const installedBodyHex = hexBody(legacy);
const installedBody = Buffer.from(installedBodyHex, "hex").toString("utf8");
const sourceOriginalInstalled = installedBodyHex === Buffer.from(originalBody, "utf8").toString("hex");
const reducedFixtureInstalled = installedBodyHex === Buffer.from(reducedReaderMatch[1], "utf8").toString("hex");
assert.ok(sourceOriginalInstalled || reducedFixtureInstalled, "current disposable reader must match either the retained original source or its pinned reduced P1.3 fixture");
if (sourceCompleteMode) {
  assert.equal(sourceOriginalInstalled, true, "source-complete lane must install the exact original July reader");
  assert.equal(reducedFixtureInstalled, false, "source-complete lane must never accept the reduced P1.3 reader");
}
assert.equal(sql("SELECT encode(convert_to(prosrc,'UTF8'),'hex') FROM pg_proc WHERE oid=" + q("private.can_manage_character_progression_v1(uuid)") + "::regprocedure"), Buffer.from(managerMatch[1], "utf8").toString("hex"), "current disposable manager helper must match its retained source body");
assert.equal(sql("SELECT to_regprocedure('public.c34_t46_get_progression_discoveries_v1(uuid)') IS NOT NULL"), "t");
assert.equal(sql("SELECT to_regclass('private.c34_t46_progression_discoveries') IS NOT NULL"), "t");
const originalFingerprint = fingerprint(legacy);
const originalBodyHex = hexBody(legacy);
const originalBodySha256 = createHash("sha256").update(Buffer.from(originalBodyHex, "hex")).digest("hex");
const originalReaderProperties = readerProperties();
if (sourceCompleteMode) {
  assert.equal(originalReaderProperties.securityDefiner, true);
  assert.equal(originalReaderProperties.volatility, "s");
  assert.deepEqual(originalReaderProperties.arguments, ["p_character_id"]);
  assert.ok(originalReaderProperties.config.includes("search_path=pg_catalog, public, private, auth"));
  assert.equal(sql("SELECT has_function_privilege('anon'," + q(legacy) + ",'EXECUTE')"), "f");
  assert.equal(sql("SELECT has_function_privilege('authenticated'," + q(legacy) + ",'EXECUTE')"), "t");
  console.log(`SOURCE C33-PROGRESSION-READER original pg_get_functiondef md5=${originalFingerprint}; prosrc sha256=${originalBodySha256}; attrs=${JSON.stringify(originalReaderProperties)}`);
}

const users = [];
let characterId = null;
let originalRestored = false;
let managerRestored = true;
let managerAuthorityMechanism = "";
async function actor(label, role = "player") {
  const client = api();
  const email = "c33-progression-reader-" + randomUUID() + "@example.invalid";
  const password = randomUUID() + "-R8!";
  const created = ok(await client.auth.signUp({ email, password }));
  assert.match(created.user.id, /^[0-9a-f-]{36}$/i);
  users.push({ id: created.user.id, label, client });
  const { user, session } = ok(await client.auth.signInWithPassword({ email, password }));
  assert.equal(ok(await client.auth.getUser(session.access_token)).user.id, user.id);
  sql("INSERT INTO public.user_profiles(id,role) VALUES (" + q(user.id) + "," + q(role) + ");" +
    "INSERT INTO public.players(user_id,name) VALUES (" + q(user.id) + "," + q(label) + ");");
  assert.equal(users.at(-1).id, user.id);
  return users.at(-1);
}
const snapshot = () => sql(`SELECT jsonb_build_object(
 'character',(SELECT to_jsonb(c) FROM public.characters c WHERE c.id=${q(characterId)}),
 'sheet',(SELECT to_jsonb(s) FROM public.character_sheets s WHERE s.character_id=${q(characterId)}),
 'progression',(SELECT to_jsonb(p) FROM public.character_progression p WHERE p.character_id=${q(characterId)}),
 'events',(SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.id),'[]') FROM public.character_level_events e WHERE e.character_id=${q(characterId)}),
 'permissions',(SELECT coalesce(jsonb_agg(to_jsonb(cp) ORDER BY cp.user_id),'[]') FROM public.character_permissions cp WHERE cp.character_id=${q(characterId)}),
 'discoveries',(SELECT coalesce(jsonb_agg(to_jsonb(d) ORDER BY d.viewer_user_id,d.field_key),'[]') FROM private.c34_t46_progression_discoveries d WHERE d.character_id=${q(characterId)})
)::text`);

if (reducedFixtureInstalled) {
  // The canonical-next integration currently starts with the intentionally
  // reduced P1.3 v5 fixture, not the historical July progression reader.
  // Exercise only that actual signed fixture, and do not call the candidate.
  const probe = await actor("Progression reader reduced-fixture probe");
  const character = sql("SELECT character_id::text FROM public.character_progression ORDER BY character_id LIMIT 1");
  assert.match(character, /^[0-9a-f-]{36}$/i, "retained signed Forge lifecycle must leave a synthetic progression row");
  const currentResponse = await probe.client.rpc("get_character_progression_v1", { p_character_id: character });
  if (currentResponse.error) {
    console.log("PASS C33-PROGRESSION-READER-CURRENT-FIXTURE signed PostgREST probe returned " + JSON.stringify({ code: currentResponse.error.code, message: String(currentResponse.error.message || "").slice(0,240) }) + "; reduced stub does not establish original-reader authorization behavior");
  } else {
    assert.deepEqual(Object.keys(currentResponse.data).sort(), ["characterId", "classLevel", "pending", "xp"]);
    assert.ok(!Object.hasOwn(currentResponse.data, "events"));
    console.log("PASS C33-PROGRESSION-READER-CURRENT-FIXTURE pinned reduced stub exposes only its four test fields; it contains no historical event projection");
  }
  assert.equal(sql("SELECT coalesce(proargnames[1]='p_character_id',false)::text FROM pg_proc WHERE oid=" + q(legacy) + "::regprocedure"), "false", "reduced fixture function has no source-compatible RPC argument name");
  assert.equal(sql("SELECT prosecdef::text FROM pg_proc WHERE oid=" + q(legacy) + "::regprocedure"), "false", "reduced fixture stub is SECURITY INVOKER, not the original SECURITY DEFINER reader");
  assert.equal(sql("SELECT to_regprocedure('public.can_manage_character_progression_v1(uuid)') IS NOT NULL"), "f", "P1.3 fixture is missing the original public manager projection from migration 04");
  sql("DELETE FROM public.user_profiles WHERE id=" + q(probe.id) + ";DELETE FROM public.players WHERE user_id=" + q(probe.id) + ";DELETE FROM auth.users WHERE id=" + q(probe.id) + ";");
  assert.equal(sql("SELECT count(*) FROM auth.users WHERE id=" + q(probe.id)), "0");
  console.log("PASS C33-PROGRESSION-READER-CLEANUP reduced-fixture probe actor removed; retained synthetic character untouched");
  console.log("BLOCKED C33-PROGRESSION-READER exact July 10 reader, execute ACL and July 10 04 public manager projection are not installed in canonical-next; no original-source RED or guarded GREEN is claimed");
  await new Promise(resolve => process.stdout.write("", resolve));
  process.exit(0);
}

assert.equal(sql("SELECT encode(convert_to(prosrc,'UTF8'),'hex') FROM pg_proc WHERE oid=" + q(permissions) + "::regprocedure"), Buffer.from(publicManagerMatch[1], "utf8").toString("hex"), "current disposable public manager projection must match its retained source body");
assert.equal(sql("SELECT has_function_privilege('anon'," + q(legacy) + ",'EXECUTE')"), "f");
assert.equal(sql("SELECT has_function_privilege('authenticated'," + q(legacy) + ",'EXECUTE')"), "t");

try {
  const owner = await actor("Progression reader owner");
  const editor = await actor("Progression reader editor");
  const inventory = await actor("Progression reader inventory delegate");
  const outsider = await actor("Progression reader unrelated player");
  const manager = await actor("Progression reader authorized GM", sourceCompleteMode ? "admin" : "gm");
  const discoverer = await actor("Progression reader discovered player");

  if (sourceCompleteMode) {
    // The reader test isolates read authority. This row is fixture-owned and is
    // not evidence for the application's separate character-creation writer.
    characterId = randomUUID();
    sql(`INSERT INTO public.characters(id,name,kind,is_hidden)
         VALUES (${q(characterId)},'Synthetic Progression Reader Character','player_character',false);
         INSERT INTO public.character_sheets(character_id,sheet)
         VALUES (${q(characterId)},'{}'::jsonb);
         INSERT INTO public.character_progression(character_id,class_id,subclass_name,subclass_source,
           class_level,experience_points,pending_level_up,created_by)
         VALUES (${q(characterId)},'00000000-0000-0000-0000-000000000071',NULL,NULL,2,300,false,${q(owner.id)});`);
  } else {
    characterId = ok(await owner.client.rpc("create_player_character_with_private_backstory_v1", {
      p_payload: {
        name: "Synthetic Progression Reader Character",
        creation_request_id: randomUUID(), secret: null,
        sheet: { classKey: "fighter", level: 1, startingEquipmentSelections: { mode: "package", classOption: "A", ruleset: "vanilla" } },
      },
      p_spell_choices: [], p_magic_selections: [],
      p_private_backstory: "Synthetic signed progression reader fixture.",
    }));
  }
  assert.match(characterId, /^[0-9a-f-]{36}$/i);
  assert.equal(sql("SELECT created_by::text FROM public.character_progression WHERE character_id=" + q(characterId)), owner.id, "synthetic progression must record the fixture owner");
  assert.equal(sql("SELECT count(*) FROM public.character_progression WHERE character_id=" + q(characterId)), "1", sourceCompleteMode
    ? "source-complete fixture must contain one progression row"
    : "Forge fixture must create progression through the signed application entry point");

  const adminDefinition = sql("SELECT pg_get_functiondef('private.current_user_is_admin()'::regprocedure)");
  if (adminDefinition.includes("private.test_admins") && sql("SELECT to_regclass('private.test_admins') IS NOT NULL") === "t") {
    sql("INSERT INTO private.test_admins(id) VALUES (" + q(manager.id) + ");");
    managerAuthorityMechanism = "source-original local test_admins admin identity";
  } else if (/up\.role\s*=\s*'admin'/i.test(adminDefinition)) {
    managerAuthorityMechanism = "retained source current_user_is_admin with test-only admin profile assignment";
  } else if (adminDefinition.includes("user_profiles") && /'admin'.*'gm'.*'dm'/s.test(adminDefinition)) {
    managerAuthorityMechanism = "retained role-backed current_user_is_admin helper";
  } else {
    throw new Error("The disposable fixture has no source-backed way to represent an authorized progression manager");
  }
  if (sourceCompleteMode) console.log("UNEXECUTED C33-PROGRESSION-READER-COMBAT-CONTROL combat-control-only access uses separate encounter-participant authority; the retained character permission schema has no combat-only grant, so no substitute identity is invented");

  // The existing discovery reader intentionally excludes hidden characters.
  // This test-only fixture is made roster-visible so only its explicit field
  // adjudication, rather than an unrelated visibility gate, is under test.
  sql("UPDATE public.characters SET is_hidden=false WHERE id=" + q(characterId) + ";");
  const ownerGrant = sourceCompleteMode ? `(${q(characterId)},${q(owner.id)},false,true,false),` : "";
  sql(`INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert)
       VALUES ${ownerGrant}
              (${q(characterId)},${q(editor.id)},false,true,false),
              (${q(characterId)},${q(inventory.id)},true,false,false)
       ON CONFLICT (character_id,user_id) DO UPDATE SET
         can_inventory=excluded.can_inventory,can_edit=excluded.can_edit,
         can_convert=excluded.can_convert;`);
  const canManage = async user => ok(await user.client.rpc("can_manage_character_progression_v1", { p_character_id: characterId }));
  assert.equal(await canManage(owner), true, sourceCompleteMode
    ? "source helper must resolve the explicit test-only owner can_edit fixture row"
    : "Forge owner must already hold the original manager permission; do not synthesize owner authority");

  const marker = "SYNTHETIC-PRIVATE-LEVEL-EVENT-" + randomUUID();
  sql(`UPDATE public.character_progression SET class_level=2,experience_points=300 WHERE character_id=${q(characterId)};
       INSERT INTO public.character_level_events(character_id,event_type,from_level,to_level,xp_before,xp_after,details,created_by)
       VALUES (${q(characterId)},'level_up_completed',1,2,0,300,jsonb_build_object('syntheticPrivateAcquisitionMarker',${q(marker)}),${q(owner.id)});`);
  // A player may receive a separately adjudicated, deliberately narrow field
  // disclosure. This stays on the original C34 projection and never widens.
  sql(`INSERT INTO private.c34_t46_progression_discoveries
       (character_id,viewer_user_id,field_key,revealed,discovery_source,adjudication_note,adjudicated_by)
       VALUES (${q(characterId)},${q(discoverer.id)},'level',true,'gm_direct','Synthetic reader authority witness',${q(manager.id)});`);
  const discovered = ok(await discoverer.client.rpc("c34_t46_get_progression_discoveries_v1", { p_character_id: characterId }));
  assert.equal(discovered.characterId, characterId);
  assert.equal(discovered.level, 2);
  assert.deepEqual(Object.keys(discovered).sort(), ["characterId", "level"]);
  assert.equal(ok(await outsider.client.rpc("c34_t46_get_progression_discoveries_v1", { p_character_id: characterId })), null);
  console.log("PASS C33-PROGRESSION-READER-DISCOVERY per-viewer explicit level discovery returns only the adjudicated field and does not expose XP or event details");
  // The preservation baseline follows all deliberate fixture setup and is
  // captured before either historical RED reads or guarded candidate reads.
  const stateBeforeCandidate = snapshot();

  const ownerProjection = ok(await owner.client.rpc("get_character_progression_v1", { p_character_id: characterId }));
  assert.equal(ownerProjection.progression.class_level, 2);
  assert.ok(JSON.stringify(ownerProjection.events).includes(marker), "fixture event marker must be present for owner");
  if (sourceCompleteMode) {
    const ownKeys = (value, expected) => assert.deepEqual(Object.keys(value).sort(), [...expected].sort());
    ownKeys(ownerProjection, ["character", "progression", "class", "currentLevel", "nextLevel", "xp", "events"]);
    ownKeys(ownerProjection.character, ["id", "name", "kind"]);
    ownKeys(ownerProjection.progression, ["character_id", "class_id", "subclass_name", "subclass_source", "class_level", "experience_points", "pending_level_up", "level_choices", "created_by", "created_at", "updated_at"]);
    ownKeys(ownerProjection.class, ["id", "class_key", "class_name", "source", "ruleset", "edition", "source_file", "hit_die", "primary_abilities", "saving_throws", "spellcasting_ability", "caster_progression", "prepared_spells_formula", "summary", "cantrip_progression", "spells_known_progression", "spells_known_progression_fixed", "spells_known_progression_fixed_by_level", "slot_progression", "unlock_levels", "class_features_by_level", "created_at", "updated_at"]);
    const levelKeys = ["class_id", "class_level", "proficiency_bonus", "xp_threshold", "cantrips_known", "spells_known", "spell_slots", "features", "choices", "created_at", "updated_at"];
    ownKeys(ownerProjection.currentLevel, levelKeys);
    ownKeys(ownerProjection.nextLevel, levelKeys);
    ownKeys(ownerProjection.events[0], ["id", "character_id", "event_type", "from_level", "to_level", "xp_before", "xp_after", "details", "created_by", "created_at"]);
    ownKeys(ownerProjection.xp, ["current", "levelFloor", "nextThreshold", "intoLevel", "neededForNext", "percent"]);
    assert.equal(ownerProjection.class.class_key, "fighter");
    assert.equal(ownerProjection.class.class_name, "Fighter");
    assert.equal(ownerProjection.currentLevel.class_level, 2);
    assert.equal(ownerProjection.nextLevel.class_level, 3);
    assert.equal(ownerProjection.currentLevel.proficiency_bonus, 2);
    assert.equal(ownerProjection.xp.current, 300);
    assert.equal(ownerProjection.xp.levelFloor, 300);
    assert.equal(ownerProjection.xp.nextThreshold, 900);
    assert.equal(ownerProjection.xp.intoLevel, 0);
    assert.equal(ownerProjection.xp.neededForNext, 600);
    assert.equal(ownerProjection.xp.percent, 0);
    console.log("PASS C33-PROGRESSION-READER-RED-OWNER owner receives the complete original reader projection and exact return shape");
  }

  const inventoryProjection = ok(await inventory.client.rpc("get_character_progression_v1", { p_character_id: characterId }));
  assert.deepEqual(inventoryProjection, ownerProjection, "inventory-only actor obtained the owner-equivalent progression and event payload");
  if (sourceCompleteMode) console.log("PASS C33-PROGRESSION-READER-RED-INVENTORY inventory-only actor received the same full projection and private event marker");
  const outsiderProjection = ok(await outsider.client.rpc("get_character_progression_v1", { p_character_id: characterId }));
  assert.equal(outsiderProjection.character.id, characterId);
  assert.deepEqual(outsiderProjection, ownerProjection, "unrelated signed actor obtained the same full progression and event payload");
  assert.ok(JSON.stringify(outsiderProjection).includes(marker), "unrelated signed actor obtained the synthetic private event marker");
  if (sourceCompleteMode) console.log("PASS C33-PROGRESSION-READER-RED-OUTSIDER unrelated authenticated actor receives the same private level-event marker");
  console.log("PASS C33-PROGRESSION-READER-RED source-original signed inventory-only and unrelated actors receive owner-equivalent progression and synthetic private level-event details");

  const anonymous = await api().rpc("get_character_progression_v1", { p_character_id: characterId });
  assert.ok(anonymous.error, "anonymous actor unexpectedly executed the authenticated-only reader");
  if (sourceCompleteMode) {
    assert.equal(anonymous.error.code, "42501");
    console.log("PASS C33-PROGRESSION-READER-RED-ANONYMOUS original execute ACL denies anonymous calls");
  }
  const expectedManager = new Map([[owner,true],[editor,true],[inventory,false],[outsider,false],[manager,true],[discoverer,false]]);
  for (const [user, expected] of expectedManager) assert.equal(await canManage(user), expected, "existing progression mutation/review authority: " + user.label);

  assert.equal(snapshot(), stateBeforeCandidate, "source-original read witness must leave all fixture state unchanged");
  if (sourceCompleteMode) console.log("PASS C33-PROGRESSION-READER-RED-PRESERVATION original reads preserve the complete post-setup character, Sheet, event, permission and discovery snapshot");

  assert.equal(fingerprint(legacy), originalFingerprint, "complete original function fingerprint changed before applying the candidate");
  assert.equal(hexBody(legacy), originalBodyHex, "original function body changed before applying the candidate");
  assert.deepEqual(readerProperties(), originalReaderProperties, "original function security attributes, arguments or ACL changed before the candidate");
  if (sourceCompleteMode) console.log("PASS C33-PROGRESSION-READER-ORIGINAL-FINGERPRINT full original pg_get_functiondef fingerprint, source body, security metadata and ACL verified immediately before replacement");

  // Replace only the sign-in check in the exact installed original body.
  // The candidate is never imported or mounted by application code.
  const candidateSql = "SET c33.progression_reader_original_definition_md5 = " + q(originalFingerprint) + ";\n" + readFileSync(candidatePath, "utf8");
  execFileSync("psql", ["-Xq", "-v", "ON_ERROR_STOP=1"], { input: candidateSql, encoding: "utf8", timeout: 60000 });
  assert.equal(hexBody(legacy), Buffer.from(candidateBody, "utf8").toString("hex"), "candidate body must equal the original source body with only its authorization guard replaced");
  assert.deepEqual(readerProperties(), originalReaderProperties, "guard candidate must preserve function security attributes, arguments and execute ACL");
  assert.equal(sql("SELECT has_function_privilege('anon'," + q(legacy) + ",'EXECUTE')"), "f");
  assert.equal(sql("SELECT has_function_privilege('authenticated'," + q(legacy) + ",'EXECUTE')"), "t");

  for (const user of [owner, editor, manager]) {
    const response = ok(await user.client.rpc("get_character_progression_v1", { p_character_id: characterId }));
    assert.deepEqual(response, ownerProjection, "authorized caller retains the full original projection");
    assert.ok(JSON.stringify(response).includes(marker));
  }
  if (sourceCompleteMode) console.log("PASS C33-PROGRESSION-READER-GREEN-AUTHORIZED owner, editor and authorized admin receive the unchanged full original projection");
  for (const user of [inventory, outsider, discoverer]) await noAccess(user.client, characterId);
  if (sourceCompleteMode) console.log("PASS C33-PROGRESSION-READER-GREEN-DENY inventory-only, unrelated and discovery-only actors receive 42501");
  if (sourceCompleteMode) {
    const privateManagerSignature = "private.can_manage_character_progression_v1(uuid)";
    const managerFingerprint = fingerprint(privateManagerSignature);
    const managerBodyHex = hexBody(privateManagerSignature);
    const managerProperties = functionProperties(privateManagerSignature);
    const nullHelper = `CREATE OR REPLACE FUNCTION private.can_manage_character_progression_v1(p_character_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$ SELECT NULL::boolean; $$;`;
    execFileSync("psql", ["-Xq", "-v", "ON_ERROR_STOP=1"], { input: nullHelper, encoding: "utf8", timeout: 60000 });
    managerRestored = false;
    await noAccess(owner.client, characterId);
    console.log("PASS C33-PROGRESSION-READER-GREEN-NULL-DENY candidate rejects a synthetic NULL permission-helper result");
    execFileSync("psql", ["-Xq", "-v", "ON_ERROR_STOP=1"], { input: privateManagerDefinition + "\n", encoding: "utf8", timeout: 60000 });
    managerRestored = true;
    assert.equal(hexBody(privateManagerSignature), managerBodyHex, "source manager helper must be restored after the NULL fail-closed probe");
    assert.equal(fingerprint(privateManagerSignature), managerFingerprint);
    assert.deepEqual(functionProperties(privateManagerSignature), managerProperties);

    const narrowAfterCandidate = ok(await discoverer.client.rpc("c34_t46_get_progression_discoveries_v1", { p_character_id: characterId }));
    assert.deepEqual(narrowAfterCandidate, discovered, "guarded reader must not alter explicit per-viewer discovery projection");
    assert.deepEqual(Object.keys(narrowAfterCandidate).sort(), ["characterId", "level"]);
    assert.equal(ok(await outsider.client.rpc("c34_t46_get_progression_discoveries_v1", { p_character_id: characterId })), null);
    sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id=" + q(characterId) + " AND user_id=" + q(editor.id) + ";");
    await noAccess(editor.client, characterId);
    assert.equal(await canManage(editor), false, "same editor token must lose read authority immediately after permission revocation");
    sql("UPDATE public.character_permissions SET can_edit=true WHERE character_id=" + q(characterId) + " AND user_id=" + q(editor.id) + ";");
    assert.equal(await canManage(editor), true, "editor permission fixture must restore after same-token revocation witness");
    assert.deepEqual(ok(await editor.client.rpc("get_character_progression_v1", { p_character_id: characterId })), ownerProjection);
    console.log("PASS C33-PROGRESSION-READER-GREEN-REVOCATION same editor token is denied immediately after can_edit revocation; restored grant works without reauthentication");
    console.log("PASS C33-PROGRESSION-READER-DISCOVERY-GREEN explicit per-viewer discovery remains narrow and byte-equivalent after guarded reader installation");
  }
  const anonymousCandidate = await api().rpc("get_character_progression_v1", { p_character_id: characterId });
  assert.ok(anonymousCandidate.error);
  if (sourceCompleteMode) {
    assert.equal(anonymousCandidate.error.code, "42501");
    console.log("PASS C33-PROGRESSION-READER-GREEN-ANONYMOUS anonymous remains denied after guarded reader replacement");
  }
  assert.equal(snapshot(), stateBeforeCandidate, "reader and denied calls must not mutate the character, Sheet, progression, events or grants");
  console.log("PASS C33-PROGRESSION-READER-GREEN source-compatible guard admits owner/editor/authorized manager (" + managerAuthorityMechanism + ") and denies inventory-only/unrelated/discovery-only actors");

  const originalSql = originalDefinition + "\n";
  execFileSync("psql", ["-Xq", "-v", "ON_ERROR_STOP=1"], { input: originalSql, encoding: "utf8", timeout: 60000 });
  originalRestored = true;
  assert.equal(sql("SELECT encode(convert_to(prosrc,'UTF8'),'hex') FROM pg_proc WHERE oid=" + q(legacy) + "::regprocedure"), Buffer.from(originalBody, "utf8").toString("hex"));
  assert.equal(fingerprint(legacy), originalFingerprint);
  assert.deepEqual(readerProperties(), originalReaderProperties);
  console.log("PASS C33-PROGRESSION-READER-RESTORE original public reader definition and ACL restored before later disposable workflow stages");
} finally {
  if (!originalRestored) {
    try { execFileSync("psql", ["-Xq", "-v", "ON_ERROR_STOP=1"], { input: originalDefinition + "\n", encoding: "utf8", timeout: 60000 }); }
    catch (error) { console.error("Failed to restore the original disposable progression reader:", error.message); throw error; }
  }
  if (!managerRestored) {
    try { execFileSync("psql", ["-Xq", "-v", "ON_ERROR_STOP=1"], { input: privateManagerDefinition + "\n", encoding: "utf8", timeout: 60000 }); }
    catch (error) { console.error("Failed to restore the original disposable progression manager helper:", error.message); throw error; }
  }
  if (users.length) {
    const ids = users.map(user => q(user.id)).join(",");
    if (characterId) {
      sql("DELETE FROM private.c34_t46_progression_discoveries WHERE character_id=" + q(characterId) + ";" +
        "DELETE FROM public.character_level_events WHERE character_id=" + q(characterId) + ";" +
        "DELETE FROM public.character_progression WHERE character_id=" + q(characterId) + ";" +
        "DELETE FROM public.character_sheets WHERE character_id=" + q(characterId) + ";" +
        "DELETE FROM public.character_permissions WHERE character_id=" + q(characterId) + ";" +
        "DELETE FROM public.characters WHERE id=" + q(characterId) + ";");
    }
    if (managerAuthorityMechanism === "source-original local test_admins admin identity")
      sql("DELETE FROM private.test_admins WHERE id IN (" + ids + ");");
    sql("DELETE FROM public.user_profiles WHERE id IN (" + ids + ");" +
        "DELETE FROM public.players WHERE user_id IN (" + ids + ");" +
        "DELETE FROM auth.users WHERE id IN (" + ids + ");");
    assert.equal(sql("SELECT count(*) FROM auth.users WHERE id IN (" + ids + ")"), "0", "synthetic GoTrue actors must be removed");
    assert.equal(sql("SELECT count(*) FROM public.user_profiles WHERE id IN (" + ids + ")"), "0", "synthetic profile roles must be removed");
    assert.equal(sql("SELECT count(*) FROM public.players WHERE user_id IN (" + ids + ")"), "0", "synthetic player rows must be removed");
    if (characterId) {
      for (const [table, column] of [
        ["public.characters", "id"],
        ["public.character_sheets", "character_id"],
        ["public.character_progression", "character_id"],
        ["public.character_level_events", "character_id"],
        ["public.character_permissions", "character_id"],
        ["private.c34_t46_progression_discoveries", "character_id"],
      ]) assert.equal(sql("SELECT count(*) FROM " + table + " WHERE " + column + "=" + q(characterId)), "0", "synthetic rows must be removed from " + table);
    }
  }
  console.log("PASS C33-PROGRESSION-READER-CLEANUP synthetic character, event, discovery and GoTrue actors removed");
}
