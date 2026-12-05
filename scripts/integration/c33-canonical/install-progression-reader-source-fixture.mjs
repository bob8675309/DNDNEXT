// Compose a source-complete, disposable PG17 reader fixture from retained
// original definitions plus explicitly test-only character/identity schemas.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const expected = {
  CI: "true",
  GITHUB_ACTIONS: "true",
  PGHOST: "127.0.0.1",
  PGUSER: "postgres",
  PGDATABASE: "postgres",
  PGPORT: "55624",
  DNDNEXT_PROGRESS_READER_FIXTURE: "DISPOSABLE_SOURCE_COMPLETE_LOCAL_PG17_ONLY",
};
for (const [key, value] of Object.entries(expected)) assert.equal(process.env[key], value, key);
assert.ok(process.env.PGPASSWORD);
assert.equal(process.env.PGSERVICE, undefined);
assert.equal(process.env.PGHOSTADDR, undefined);

const paths = {
  foundation: "sql/20260710_02_character_progression_foundation.sql",
  grants: "sql/20260710_03_character_progression_rpc_grants.sql",
  review: "sql/20260710_04_character_xp_level_up_review.sql",
  admin: "sql/20260612_90_patch0_crafting_authorization_hardening.sql",
  characterFixture: "scripts/fixtures/forge_creation_replay_local_auth_pg17.sql",
  discoveryFixture: "scripts/integration/c33-canonical/profile-role-fixture.sql",
};
const hashes = {
  [paths.foundation]: "b1b9781e06e9210a30c520b7f531bce7cbdbd82a",
  [paths.grants]: "946a105d5894ddadf12fb2aa0e6d42980974d985",
  [paths.review]: "81bce9bec9c59b3b673aeaada913cd054e4b74c7",
  [paths.characterFixture]: "3da82b85babbb37d4aee1744e22ec24716082997",
  [paths.discoveryFixture]: "de08c69ee8c0f84aa3051900ec6dbb126f63ddc3",
};
const sources = {};
for (const [path, hash] of Object.entries(hashes)) {
  sources[path] = readFileSync(path, "utf8");
  assert.equal(execFileSync("git", ["hash-object", path], { encoding: "utf8" }).trim(), hash, `${path} source pin changed`);
}
const extractTable = (source, name) => {
  const match = source.match(new RegExp(`create table(?: if not exists)? ${name.replaceAll(".", "\\.")}\\s*\\([\\s\\S]*?\\);`, "i"));
  assert.ok(match, `retained disposable prerequisite table ${name} is absent`);
  return match[0];
};
const extractFunction = (source, name, terminator) => {
  const start = source.search(new RegExp(`create or replace function ${name.replaceAll(".", "\\.")}\\s*\\(`, "i"));
  assert.notEqual(start, -1, `retained function ${name} is absent`);
  const end = source.indexOf(terminator, start);
  assert.notEqual(end, -1, `retained function ${name} terminator is absent`);
  return source.slice(start, end + terminator.length);
};
const extractStatement = (source, expression, label) => {
  const match = source.match(expression);
  assert.ok(match, `retained ACL statement ${label} is absent`);
  return match[0];
};

const foundation = sources[paths.foundation];
const grants = sources[paths.grants];
const review = sources[paths.review];
const admin = readFileSync(paths.admin, "utf8");
assert.equal(execFileSync("git", ["hash-object", paths.admin], { encoding: "utf8" }).trim(), "d60b0ded3f94cd9f7db9aa687e72ee0fc589c416", "admin helper source pin changed");
const characterFixture = sources[paths.characterFixture];
const discoveryFixture = sources[paths.discoveryFixture];

const statements = [
  extractTable(characterFixture, "public.characters"),
  extractTable(characterFixture, "public.character_sheets"),
  extractTable(characterFixture, "public.character_permissions"),
  extractTable(characterFixture, "public.players"),
  extractTable(discoveryFixture, "public.user_profiles"),
  extractTable(foundation, "public.class_catalog"),
  extractTable(foundation, "public.class_level_progression"),
  extractTable(foundation, "public.character_progression"),
  extractTable(foundation, "public.character_level_events"),
  extractFunction(foundation, "public.xp_threshold_for_level_v1", "$$;"),
  extractFunction(admin, "private.current_user_is_admin", "$function$;"),
  extractFunction(foundation, "private.can_manage_character_progression_v1", "$$;"),
  extractFunction(foundation, "public.get_character_progression_v1", "$$;"),
  extractFunction(review, "public.can_manage_character_progression_v1", "$$;"),
  extractTable(discoveryFixture, "private.c34_t46_progression_discoveries"),
  extractFunction(discoveryFixture, "public.c34_t46_get_progression_discoveries_v1", "$fn$;"),
  extractStatement(discoveryFixture, /ALTER TABLE private\.c34_t46_progression_discoveries ENABLE ROW LEVEL SECURITY;/i, "discovery table RLS"),
  extractStatement(discoveryFixture, /REVOKE ALL ON private\.c34_t46_progression_discoveries FROM PUBLIC,anon,authenticated;/i, "discovery table revoke"),
  extractStatement(grants, /revoke execute on function public\.get_character_progression_v1\(uuid\) from public, anon;/i, "reader revoke"),
  extractStatement(grants, /grant execute on function public\.get_character_progression_v1\(uuid\) to authenticated;/i, "reader grant"),
  extractStatement(review, /revoke all on function public\.can_manage_character_progression_v1\(uuid\) from public, anon;/i, "manager projection revoke"),
  extractStatement(review, /grant execute on function public\.can_manage_character_progression_v1\(uuid\) to authenticated;/i, "manager projection grant"),
  extractStatement(admin, /revoke all on function private\.current_user_is_admin\(\) from public, anon;/i, "admin helper revoke"),
  extractStatement(admin, /grant execute on function private\.current_user_is_admin\(\) to authenticated, service_role;/i, "admin helper grant"),
  extractStatement(foundation, /grant select on public\.class_catalog, public\.class_level_progression to anon, authenticated;/i, "catalog read grant"),
  extractStatement(foundation, /revoke all on public\.character_progression, public\.character_level_events from anon, authenticated;/i, "progression table revoke"),
  extractStatement(foundation, /grant execute on function public\.xp_threshold_for_level_v1\(integer\) to anon, authenticated;/i, "XP helper grant"),
  extractStatement(discoveryFixture, /REVOKE ALL ON FUNCTION public\.c34_t46_get_progression_discoveries_v1\(uuid\)\s+FROM PUBLIC,anon,authenticated;/i, "discovery revoke"),
  extractStatement(discoveryFixture, /GRANT EXECUTE ON FUNCTION public\.c34_t46_get_progression_discoveries_v1\(uuid\) TO authenticated;/i, "discovery grant"),
];
const tablePolicies = [
  /alter table public\.class_catalog enable row level security;/i,
  /alter table public\.class_level_progression enable row level security;/i,
  /alter table public\.character_progression enable row level security;/i,
  /alter table public\.character_level_events enable row level security;/i,
  /drop policy if exists class_catalog_read_v1 on public\.class_catalog;/i,
  /create policy class_catalog_read_v1 on public\.class_catalog for select using \(true\);/i,
  /drop policy if exists class_level_progression_read_v1 on public\.class_level_progression;/i,
  /create policy class_level_progression_read_v1 on public\.class_level_progression for select using \(true\);/i,
].map((pattern, index) => extractStatement(foundation, pattern, `original table RLS/policy ${index + 1}`));
const privateSchema = `
DO $guard$
BEGIN
 IF current_database() <> 'postgres'
    OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
    OR to_regclass('auth.users') IS NULL
    OR to_regclass('public.characters') IS NOT NULL
    OR to_regprocedure('public.get_character_progression_v1(uuid)') IS NOT NULL
 THEN RAISE EXCEPTION 'Source-complete progression fixture requires a blank disposable Supabase PG17 database'; END IF;
END
$guard$;
CREATE SCHEMA IF NOT EXISTS private;
`;
const privateSchemaAcl = [
  extractStatement(admin, /REVOKE ALL ON SCHEMA private FROM PUBLIC;/i, "private schema public revoke"),
  extractStatement(admin, /REVOKE ALL ON SCHEMA private FROM anon;/i, "private schema anonymous revoke"),
  extractStatement(admin, /GRANT USAGE ON SCHEMA private TO authenticated, service_role;/i, "private schema usage grant"),
].join("\n") + "\n";
const seed = `
INSERT INTO public.class_catalog(id,class_key,class_name,source,ruleset,edition,hit_die)
VALUES ('00000000-0000-0000-0000-000000000071','fighter','Fighter','XPHB','2024','revised',10);
INSERT INTO public.class_level_progression(class_id,class_level,proficiency_bonus,xp_threshold,features,choices)
SELECT '00000000-0000-0000-0000-000000000071',level,2,public.xp_threshold_for_level_v1(level),'[]'::jsonb,'[]'::jsonb
FROM generate_series(1,3) AS levels(level);
`;
const fixtureSql = [privateSchema, ...statements.slice(0, 16), privateSchemaAcl,
  ...statements.slice(16), ...tablePolicies, seed, "NOTIFY pgrst, 'reload schema';", "SELECT pg_sleep(1);"].join("\n\n") + "\n";
if (process.argv.includes("--print-forge-reader-overlay")) {
  // The Forge composer installs the exact July tables before any seeds or
  // functions are installed. The first four statements are its base tables.
  const profileCapabilities = extractFunction(discoveryFixture,
    "public.c34_game_manager_capabilities_research_v1", "$t31_role$;");
  const profileCapabilitiesAcl = extractStatement(discoveryFixture,
    /REVOKE ALL ON FUNCTION public\.c34_game_manager_capabilities_research_v1\(\)[\s\S]*?GRANT EXECUTE ON FUNCTION public\.c34_game_manager_capabilities_research_v1\(\)\s+TO authenticated;/i,
    "T31 capability projection ACL");
  const xpWriter = extractFunction(foundation, "public.add_character_xp_v1", "$$;");
  const xpWriterAcl = [
    extractStatement(grants, /revoke execute on function public\.add_character_xp_v1\(uuid,bigint,text\) from public, anon;/i, "XP writer revoke"),
    extractStatement(grants, /grant execute on function public\.add_character_xp_v1\(uuid,bigint,text\) to authenticated;/i, "XP writer grant"),
  ];
  process.stdout.write([
    ...statements.slice(4, 5), ...statements.slice(9, 16), privateSchemaAcl,
    ...statements.slice(16), ...tablePolicies, profileCapabilities, profileCapabilitiesAcl,
    xpWriter, ...xpWriterAcl,
    "NOTIFY pgrst, 'reload schema';",
  ].join("\n\n") + "\n");
  process.exit(0);
}
if (process.argv.includes("--print-fixture-sql")) {
  process.stdout.write(fixtureSql);
  process.exit(0);
}
execFileSync("psql", ["-Xq", "-v", "ON_ERROR_STOP=1"], { input: fixtureSql, encoding: "utf8", timeout: 60000 });

const sql = input => execFileSync("psql", ["-XqAt", "-v", "ON_ERROR_STOP=1"], { input, encoding: "utf8", timeout: 60000 }).trim();
assert.match(sql("SHOW server_version"), /^17\./);
assert.equal(sql("SELECT encode(convert_to(prosrc,'UTF8'),'hex') FROM pg_proc WHERE oid='public.get_character_progression_v1(uuid)'::regprocedure"), Buffer.from(extractFunction(foundation, "public.get_character_progression_v1", "$$;").match(/as \$\$([\s\S]*?)\$\$;/i)[1], "utf8").toString("hex"));
assert.equal(sql("SELECT has_function_privilege('anon','public.get_character_progression_v1(uuid)','EXECUTE')"), "f");
assert.equal(sql("SELECT has_function_privilege('authenticated','public.get_character_progression_v1(uuid)','EXECUTE')"), "t");
assert.equal(sql("SELECT has_function_privilege('anon','public.can_manage_character_progression_v1(uuid)','EXECUTE')"), "f");
assert.equal(sql("SELECT has_function_privilege('authenticated','public.can_manage_character_progression_v1(uuid)','EXECUTE')"), "t");
assert.equal(sql("SELECT prosecdef::text FROM pg_proc WHERE oid='public.get_character_progression_v1(uuid)'::regprocedure"), "true");
assert.equal(sql("SELECT provolatile='s' FROM pg_proc WHERE oid='public.get_character_progression_v1(uuid)'::regprocedure"), "t");
console.log("PASS C33-PROGRESSION-SOURCE-FIXTURE original July tables/functions/manager projection and RPC ACL installed from pinned source; character and discovery schemas are isolated retained test fixtures");
