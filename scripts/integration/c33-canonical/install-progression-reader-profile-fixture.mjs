// Adds only the retained C33 non-map Profile read dependencies to the separate
// source-complete progression fixture. It never applies the deliberately
// reduced P1.3 fixture or replaces its reader.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

for (const [key, value] of Object.entries({
  CI: "true", GITHUB_ACTIONS: "true", PGHOST: "127.0.0.1", PGUSER: "postgres",
  PGDATABASE: "postgres", PGPORT: "55624",
  DNDNEXT_PROGRESS_READER_PROFILE_FIXTURE: "DISPOSABLE_SOURCE_COMPLETE_LOCAL_PG17_ONLY",
})) assert.equal(process.env[key], value, key);
assert.ok(process.env.PGPASSWORD);
assert.equal(process.env.PGSERVICE, undefined);
assert.equal(process.env.PGHOSTADDR, undefined);

const files = {
  originalProfileHelpers: "scripts/fixtures/p1_3_npc_visible_sheet_original_functions_pg17.sql",
  stage1: "sql/20260721_01_character_data_rls_phase_1.sql",
  stage1Profile: "sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql",
  stage2: "sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql",
  stage3: "sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql",
  t31: "scripts/integration/c33-canonical/profile-role-fixture.sql",
};
const pins = {
  [files.originalProfileHelpers]: "9c479d3f044268f73da3a5515d229096ce03f94a",
  [files.stage1]: "5d9a53590a030ac15a45be654016dbbe00651fff",
  [files.stage1Profile]: "9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3",
  [files.stage2]: "afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac",
  [files.stage3]: "01e48823ac3a46aa5880e98200e97c2595501ce7",
  [files.t31]: "de08c69ee8c0f84aa3051900ec6dbb126f63ddc3",
};
const source = {};
for (const [file, hash] of Object.entries(pins)) {
  source[file] = readFileSync(file, "utf8");
  assert.equal(execFileSync("git", ["hash-object", file], { encoding: "utf8" }).trim(), hash, `${file} source pin changed`);
}
const extractFunction = (text, name, terminator) => {
  const start = text.search(new RegExp(`create or replace function ${name.replaceAll(".", "\\.")}\\s*\\(`, "i"));
  assert.notEqual(start, -1, `Retained source function ${name} is missing`);
  const end = text.indexOf(terminator, start);
  assert.notEqual(end, -1, `Retained source terminator for ${name} is missing`);
  return text.slice(start, end + terminator.length);
};
const extractTable = (text, name) => {
  const match = text.match(new RegExp(`create table ${name.replaceAll(".", "\\.")}\\s*\\([\\s\\S]*?\\);`, "i"));
  assert.ok(match, `Retained source table ${name} is missing`);
  return match[0];
};
const extractStatement = (text, pattern, label) => {
  const match = text.match(pattern);
  assert.ok(match, `Retained source statement ${label} is missing`);
  return match[0];
};
const psql = sql => execFileSync("psql", ["-Xq", "-v", "ON_ERROR_STOP=1"], { input: sql, encoding: "utf8", timeout: 60000 });
const query = sql => execFileSync("psql", ["-XqAt", "-v", "ON_ERROR_STOP=1"], { input: sql, encoding: "utf8", timeout: 60000 }).trim();

const originalHelpers = source[files.originalProfileHelpers];
const stage1 = source[files.stage1];
const profileRpcSource = source[files.stage1Profile];
const stage2 = source[files.stage2];
const stage3 = source[files.stage3];
const t31 = source[files.t31];
const statements = [
  extractFunction(originalHelpers, "private.can_access_character_v1", "$function$;"),
  extractTable(stage3, "private.character_creator_attribution"),
  "REVOKE ALL ON private.character_creator_attribution FROM PUBLIC,anon,authenticated;",
  extractTable(stage3, "public.character_public_secret_revelations"),
  extractTable(stage3, "public.character_backstory_secrets"),
  extractFunction(stage3, "public.get_npc_profile_visible_v1", "$fn$;"),
  extractFunction(stage2, "public.get_character_editor_narrative_v1", "$fn$;"),
  extractFunction(stage3, "private.can_access_creator_backstory_v1", "$access$;"),
  extractFunction(stage3, "public.can_edit_creator_backstory_v1", "$can$;"),
  extractFunction(t31, "public.c34_game_manager_capabilities_research_v1", "$t31_role$;"),
  extractStatement(t31, /REVOKE ALL ON FUNCTION public\.c34_game_manager_capabilities_research_v1\(\)[\s\S]*?GRANT EXECUTE ON FUNCTION public\.c34_game_manager_capabilities_research_v1\(\)\s+TO authenticated;/i, "T31 capability projection ACL"),
  extractStatement(profileRpcSource, /REVOKE ALL ON FUNCTION public\.get_npc_profile_visible_v1\(uuid\)[\s\S]*?GRANT EXECUTE ON FUNCTION public\.get_npc_profile_visible_v1\(uuid\)\s+TO authenticated;/i, "safe Profile reader ACL"),
  extractStatement(stage2, /REVOKE ALL ON FUNCTION public\.get_character_editor_narrative_v1\(uuid\)[\s\S]*?GRANT EXECUTE ON FUNCTION public\.get_character_editor_narrative_v1\(uuid\)\s+TO authenticated;/i, "editor narrative ACL"),
  extractStatement(stage3, /REVOKE ALL ON FUNCTION private\.can_access_creator_backstory_v1\(uuid\)[\s\S]*?GRANT EXECUTE ON FUNCTION private\.can_access_creator_backstory_v1\(uuid\)\s+TO authenticated;/i, "creator backstory helper ACL"),
  extractStatement(stage3, /REVOKE ALL ON FUNCTION public\.can_edit_creator_backstory_v1\(uuid\)[\s\S]*?GRANT EXECUTE ON FUNCTION public\.can_edit_creator_backstory_v1\(uuid\)\s+TO authenticated;/i, "creator backstory status ACL"),
  extractStatement(stage3, /ALTER TABLE public\.character_backstory_secrets ENABLE ROW LEVEL SECURITY;[\s\S]*?CREATE POLICY character_backstory_secrets_update_editor[\s\S]*?\);/i, "private Story RLS and policies"),
  extractStatement(stage3, /ALTER TABLE public\.character_public_secret_revelations ENABLE ROW LEVEL SECURITY;[\s\S]*?CREATE POLICY character_public_secret_revelations_gm_only[\s\S]*?\);/i, "published clue RLS and policy"),
  extractStatement(stage1, /CREATE POLICY characters_select_visible_or_assigned[\s\S]*?\);/i, "visible character row policy"),
  extractStatement(stage1, /CREATE POLICY character_sheets_select_visible_or_assigned[\s\S]*?\);/i, "Sheet visibility RLS policy"),
  `ALTER TABLE public.character_sheets ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
   REVOKE ALL ON public.characters FROM PUBLIC,anon,authenticated;
   GRANT SELECT(id) ON public.characters TO authenticated;
   REVOKE ALL ON public.character_sheets FROM PUBLIC,anon,authenticated;
   GRANT SELECT(sheet) ON public.character_sheets TO authenticated;
   GRANT USAGE ON SCHEMA private TO authenticated;
   REVOKE ALL ON FUNCTION private.can_access_character_v1(uuid,text) FROM PUBLIC,anon;
   GRANT EXECUTE ON FUNCTION private.can_access_character_v1(uuid,text) TO authenticated;
   REVOKE ALL ON FUNCTION public.get_npc_profile_visible_v1(uuid) FROM PUBLIC,anon;
   GRANT EXECUTE ON FUNCTION public.get_npc_profile_visible_v1(uuid) TO authenticated;`,
];
const sql = [
  "BEGIN;",
  "DO $guard$ BEGIN IF to_regclass('public.character_backstory_secrets') IS NOT NULL OR to_regclass('private.character_creator_attribution') IS NOT NULL OR to_regprocedure('public.get_npc_profile_visible_v1(uuid)') IS NOT NULL THEN RAISE EXCEPTION 'Canonical Profile reader composition requires its blank isolated read-side'; END IF; END $guard$;",
  ...statements,
  "COMMIT;",
  "NOTIFY pgrst,'reload schema';",
].join("\n\n");
if (process.argv.includes("--print-fixture-sql")) {
  process.stdout.write(sql + "\n");
  process.exit(0);
}
assert.equal(query("SELECT current_database()='postgres' AND current_setting('server_version_num')::int BETWEEN 170000 AND 179999"), "t");
assert.equal(query("SELECT to_regprocedure('public.get_character_progression_v1(uuid)') IS NOT NULL AND to_regclass('public.user_profiles') IS NOT NULL"), "t");
const adminBefore = query("SELECT md5(pg_get_functiondef('private.current_user_is_admin()'::regprocedure))");
const originalReader = query("SELECT md5(pg_get_functiondef('public.get_character_progression_v1(uuid)'::regprocedure))");
assert.equal(query("SELECT position('up.role = ''admin''' in pg_get_functiondef('private.current_user_is_admin()'::regprocedure))>0"), "t");
psql(sql);
assert.equal(query("SELECT md5(pg_get_functiondef('public.get_character_progression_v1(uuid)'::regprocedure))"), originalReader, "Profile composition must retain the source-complete progression reader");
assert.equal(query("SELECT md5(pg_get_functiondef('private.current_user_is_admin()'::regprocedure))"), adminBefore, "T31 role projection must not replace the original lowercase-admin helper");
assert.equal(query("SELECT md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure))"), "97b5e6b059e6467e24c4283fe420c83e", "Stage 1 access helper source drift");
assert.equal(query("SELECT has_function_privilege('anon','public.get_npc_profile_visible_v1(uuid)','EXECUTE')"), "f");
assert.equal(query("SELECT has_function_privilege('authenticated','public.get_npc_profile_visible_v1(uuid)','EXECUTE')"), "t");
console.log(`PASS C33-PROGRESSION-PROFILE-SOURCE exact Stage 1–3 Profile readers composed; original progression reader ${originalReader} and lowercase-admin helper ${adminBefore} unchanged`);
