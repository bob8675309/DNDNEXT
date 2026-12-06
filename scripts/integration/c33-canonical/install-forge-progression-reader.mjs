import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";

const [fixture] = process.argv.slice(2);
assert.ok(fixture && isAbsolute(fixture));
for (const [key, value] of Object.entries({
  CI: "true", GITHUB_ACTIONS: "true", PGHOST: "127.0.0.1", PGUSER: "postgres",
  PGDATABASE: "postgres", PGPORT: "55624",
  DNDNEXT_PROGRESS_READER_FIXTURE: "DISPOSABLE_SOURCE_COMPLETE_LOCAL_PG17_ONLY",
})) assert.equal(process.env[key], value, key);
assert.ok(process.env.PGPASSWORD);
assert.equal(process.env.PGSERVICE, undefined);
assert.equal(process.env.PGHOSTADDR, undefined);

function readPinned(path, hash, cwd = fixture) {
  assert.equal(execFileSync("git", ["hash-object", path], { cwd, encoding: "utf8" }).trim(), hash, path);
  return readFileSync(join(cwd, path), "utf8");
}
function replaceOnce(source, original, replacement) {
  assert.equal(source.split(original).length, 2, original);
  return source.replace(original, () => replacement);
}
function pg(input, args = []) {
  return execFileSync("psql", ["-XqAt", "-v", "ON_ERROR_STOP=1", ...args], {
    cwd: fixture, input, encoding: "utf8", timeout: 60000,
  }).trim();
}
function table(source, name) {
  const matches = [...source.matchAll(new RegExp(`create table (?:if not exists )?public\\.${name}\\s*\\([\\s\\S]*?\\);\n`, "gi"))];
  assert.equal(matches.length, 1, name);
  return matches[0][0];
}

const foundation = readPinned("sql/20260710_02_character_progression_foundation.sql",
  "b1b9781e06e9210a30c520b7f531bce7cbdbd82a", process.cwd());
let base = readPinned("scripts/fixtures/forge_creation_replay_local_auth_pg17.sql", "aa701c679712475cd4f04d4e0a01fedc4616bafa");
for (const name of ["class_catalog", "class_level_progression", "character_progression", "character_level_events"]) {
  base = replaceOnce(base, table(base, name), table(foundation, name));
}
pg(base, ["-v", "DNDNEXT_C33_PRIVACY_STAGE3_CREATOR=1"]);
for (const file of [
  "scripts/fixtures/c33_forge_privacy_original_policy_join_pg17.sql",
  "sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql",
  "sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql",
  "sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql",
  "sql/candidates/20261105_player_creation_immutable_intent_v1.sql",
  "sql/candidates/20261109_player_story_complete_intent_i1c_research.sql",
]) pg("", ["-f", file]);

const extension = readPinned("scripts/fixtures/forge_materializer_local_auth_extension_pg17.sql",
  "dad4f97a1a9ba8a2ed99b8ba8b6ac6cdd534103e");
const equipment = readPinned("scripts/fixtures/i1d_forge_story_inventory_setup_pg17.sql",
  "fff1f4e507ec7446ff760d3cde3eba80eace0153");
const review = readPinned("sql/20260710_04_character_xp_level_up_review.sql",
  "81bce9bec9c59b3b673aeaada913cd054e4b74c7", process.cwd());
const manager = foundation.match(/create or replace function private\.can_manage_character_progression_v1\([^]*?\$\$;/i);
assert.ok(manager, "Original review manager predicate missing");
// PostgreSQL validates the SQL-language public manager wrapper at creation.
// Install its original private dependency before loading the review source.
pg(manager[0]);
const equipmentWithOriginalTables = replaceOnce(equipment,
  "\\i scripts/fixtures/forge_materializer_local_auth_extension_pg17.sql",
  replaceOnce(extension, "ALTER TABLE public.class_catalog\n  ADD COLUMN raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb;\n", ""));
// Install the full July session table and its review authority in place of
// the reduced trigger-only fixture. The retained I1D trigger check still runs.
pg(replaceOnce(equipmentWithOriginalTables,
  "\\i scripts/fixtures/c33_forge_original_levelup_cancel_local_pg17.sql", review + "\n"));

const overlay = execFileSync(process.execPath, [
  "scripts/integration/c33-canonical/install-progression-reader-source-fixture.mjs", "--print-forge-reader-overlay",
], { encoding: "utf8" });
pg(overlay);
assert.equal(pg("SELECT md5(pg_get_functiondef('public.get_character_progression_v1(uuid)'::regprocedure))"),
  "8df340fa72ee78973e6c6616e32e1ba8");
pg(`
UPDATE public.class_level_progression SET features='["Fighting Style"]'
 WHERE class_id='00000000-0000-0000-0000-000000000001' AND class_level=1;
UPDATE public.class_level_progression SET features='["Spellcasting"]'
 WHERE class_id='00000000-0000-0000-0000-000000000002' AND class_level=1;
INSERT INTO public.class_level_progression(class_id,class_level,proficiency_bonus,xp_threshold,features)
VALUES
 ('00000000-0000-0000-0000-000000000001',2,2,public.xp_threshold_for_level_v1(2),'["Action Surge"]'),
 ('00000000-0000-0000-0000-000000000001',3,2,public.xp_threshold_for_level_v1(3),'["Martial Archetype"]'),
 ('00000000-0000-0000-0000-000000000002',2,2,public.xp_threshold_for_level_v1(2),'["Arcane Recovery"]');
NOTIFY pgrst,'reload schema';
`);
console.log("PASS C33-FORGE-CLASS-SOURCE original July progression table definitions and reader, retained Forge v2/v3, I1C Story and I1D equipment sources");
