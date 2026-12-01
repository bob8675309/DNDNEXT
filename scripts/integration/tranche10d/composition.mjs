import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { archivePrefix, pinnedFiles, source } from "../../audits/verify_forge_tranche10d.mjs";

const composer = "scripts/release/c33_compose_disposable_joint_sql.mjs";
const composerTest = "scripts/release/test_c33_compose_disposable_joint_sql.mjs";
const prePrivacy = "scripts/fixtures/c33_atomic_preprivacy_inventory_pg17.sql";
const baseline = "scripts/integration/c34/fixtures/forge_creation_replay_local_auth_pr351_pg17.sql";
const t31Path = "scripts/integration/c34/t31_disposable_game_manager_role_unification_pg17.sql";
const options = ["-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose"];

export function requireDisposable() {
  for (const [key, value] of Object.entries({
    DNDNEXT_TRANCHE10D_CONFIRM: "DISPOSABLE_10D_PG17_ONLY",
    DNDNEXT_TRANCHE10D_URL: "http://127.0.0.1:54321",
    PGHOST: "127.0.0.1", PGPORT: "54322", PGUSER: "postgres", PGDATABASE: "postgres",
  })) assert.equal(process.env[key], value, `Refusing non-disposable ${key}`);
  assert.ok(!process.env.PGSERVICE && !process.env.PGHOSTADDR, "Unexpected PostgreSQL connection override");
}

export function db(input) {
  requireDisposable();
  return execFileSync("psql", options, { input, encoding: "utf8", timeout: 60000 }).trim();
}

export const lit = value => "'" + String(value).replaceAll("'", "''") + "'";

export async function withSources(heldRoot, run) {
  const files = pinnedFiles(heldRoot);
  const scratch = mkdtempSync(join(process.env.RUNNER_TEMP || tmpdir(), "tranche10d-sources-"));
  try {
    for (const [path, content] of files) {
      const relative = path.startsWith(archivePrefix) ? path.slice(archivePrefix.length, -4) : path;
      const dest = join(scratch, relative);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, content, { flag: "wx" });
    }
    execFileSync(process.execPath, [join(scratch, composerTest)], { cwd: scratch, stdio: "inherit", timeout: 30000 });
    const { compose } = await import(pathToFileURL(join(scratch, composer)));
    const bundle = compose();
    assert.deepEqual(bundle.stages, Object.entries(source.stages).map(([file, sha]) => ({ file, sha })));
    return await run({ scratch, bundle: bundle.sql, t31: files.get(t31Path).toString("utf8") });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function file(scratch, path, variables = []) {
  requireDisposable();
  execFileSync("psql", [...options, ...variables, "-f", path], {
    cwd: scratch, stdio: "inherit", timeout: 60000,
  });
}

export function prepare({ scratch, t31 }) {
  assert.match(db("SHOW server_version;"), /^17\./);
  assert.equal(db("SELECT to_regclass('auth.users') IS NOT NULL AND to_regclass('public.characters') IS NULL;"), "t");
  file(scratch, baseline, ["-v", "DNDNEXT_C33_PRIVACY_STAGE3_CREATOR=1"]);
  file(scratch, "scripts/fixtures/c33_forge_privacy_original_policy_join_pg17.sql");
  file(scratch, prePrivacy);
  const start = t31.indexOf("CREATE OR REPLACE FUNCTION private.current_user_is_admin()");
  const end = t31.indexOf("-- Supersede T29", start);
  assert.ok(start >= 0 && end > start);
  db(`
    CREATE TABLE public.user_profiles(id uuid PRIMARY KEY REFERENCES auth.users(id), role text);
    REVOKE ALL ON public.user_profiles FROM PUBLIC,anon,authenticated;
    ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
    ${t31.slice(start, end)}
    NOTIFY pgrst,'reload schema';
  `);
}

export function install({ scratch, bundle }, state, milestone) {
  const original = state();
  assert.match(bundle, /\nCOMMIT;\n$/);
  const failure = bundle.replace(/\nCOMMIT;\n$/,
    "\nDO $abort$ BEGIN RAISE EXCEPTION USING ERRCODE='P0001', MESSAGE='TR10D injected precommit failure'; END $abort$;\nCOMMIT;\n");
  const result = spawnSync("psql", options, { input: failure, encoding: "utf8", timeout: 150000 });
  assert.ifError(result.error);
  assert.equal(result.status, 3);
  assert.match(result.stderr, /P0001: TR10D injected precommit failure/);
  assert.equal(state(), original, "Atomic failure left catalog or data changes");
  milestone("ATOMIC-RED", "All four stages reached postflight, then P0001 aborted the transaction and restored DDL, ACL and data");

  const path = "atomic-four-stage.sql";
  writeFileSync(join(scratch, path), bundle, { flag: "wx" });
  file(scratch, path);
  assert.equal(db(`SELECT count(*) FROM pg_constraint WHERE conrelid='public.inventory_items'::regclass
    AND conname IN ('inventory_items_owner_type_check','inventory_items_owner_type_chk');`), "1");
  assert.equal(db(`SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass;`), "4");
  milestone("ATOMIC-COMMIT", "Unchanged C3.3 four-stage bundle committed once with four policies and its protected-table postflight");

  // The historical inventory fixture created this empty, one-column ordering
  // guard. Install the real immutable reservation schema before any signed
  // Story-aware calls. RESTRICT makes an unexpected consumer a hard failure.
  db(`
    DO $guard$ BEGIN
      IF EXISTS (SELECT FROM private.player_creation_intent_reservations_v1)
      OR (SELECT array_agg(attname::text ORDER BY attnum) FROM pg_attribute
          WHERE attrelid='private.player_creation_intent_reservations_v1'::regclass
            AND attnum>0 AND NOT attisdropped) IS DISTINCT FROM ARRAY['request_id']
      THEN RAISE EXCEPTION 'Expected empty original materializer nonce guard'; END IF;
    END $guard$;
    DROP TABLE private.player_creation_intent_reservations_v1 RESTRICT;
  `);
  file(scratch, "sql/candidates/20261105_player_creation_immutable_intent_v1.sql");
  file(scratch, "sql/candidates/20261109_player_story_complete_intent_i1c_research.sql");
  db("NOTIFY pgrst,'reload schema';");
}
