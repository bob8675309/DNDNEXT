import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pairedSql } from "../pr318/paired_sources.mjs";
import { guard } from "./sources.mjs";

export const db = input => execFileSync("psql",["-X","-qAt","-v","ON_ERROR_STOP=1"],{
  encoding:"utf8",input,timeout:45000,
}).trim();
export const lit = value => "'" + String(value).replaceAll("'", "''") + "'";
const commands = [
  ["scripts/integration/c34/fixtures/forge_creation_replay_local_auth_pr351_pg17.sql","-v","DNDNEXT_C33_PRIVACY_STAGE3_CREATOR=1"],
  ["scripts/fixtures/c33_forge_privacy_original_policy_join_pg17.sql"],
  ["sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql"],
  ["sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql"],
  ["sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql"],
  ["sql/candidates/20261105_player_creation_immutable_intent_v1.sql"],
  ["sql/candidates/20261109_player_story_complete_intent_i1c_research.sql"],
];
export function setup(root) {
  assert.ok(guard());
  assert.match(db("SHOW server_version;"),/^17\./);
  for (const [file,...args] of commands) {
    execFileSync("psql",["-X","-q","-v","ON_ERROR_STOP=1",...args,"-f",file],{cwd:root,timeout:60000,stdio:"inherit"});
  }
  const t31 = readFileSync(join(root,"scripts/integration/c34/t31_disposable_game_manager_role_unification_pg17.sql"),"utf8");
  const t36 = readFileSync(join(root,"scripts/integration/c34/t36_disposable_npc_narrative_save_pg17.sql"),"utf8");
  function extract(source,from,to) {
    const a=source.indexOf(from), b=source.indexOf(to,a);
    assert.ok(a>=0 && b>a);
    return source.slice(a,b);
  }
  // Reuse the original T31 local role helper and capability projection. The
  // unrelated T29 commerce fixture and T31 wallet/stock helpers are excluded.
  const localGuard = extract(t31,"CREATE OR REPLACE FUNCTION private.current_user_is_admin()", "-- Supersede T29");
  const capability = extract(t31,"CREATE OR REPLACE FUNCTION public.c34_game_manager_capabilities_research_v1()", "COMMIT;");
  const narrative = extract(t36,"CREATE OR REPLACE FUNCTION public.c34_npc_narrative_save_research_v1", "COMMIT;");
  const site = pairedSql();
  db(`
    DO $boundary$
    BEGIN
      IF has_column_privilege('authenticated','public.characters','background','SELECT')
      OR position('private.test_admins' in pg_get_functiondef('private.current_user_is_admin()'::regprocedure))=0
      THEN RAISE EXCEPTION 'Expected isolated Stage2 and original reduced C34 role helper'; END IF;
    END $boundary$;
    CREATE TABLE public.user_profiles(id uuid PRIMARY KEY REFERENCES auth.users(id), role text);
    REVOKE ALL ON public.user_profiles FROM PUBLIC,anon,authenticated;
    ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
    GRANT SELECT(id,role) ON public.user_profiles TO authenticated;
    ${localGuard}
    ${capability}
    ${narrative}
    CREATE POLICY tr10_profile_directory ON public.user_profiles FOR SELECT TO authenticated
      USING(id=auth.uid() OR (SELECT private.current_user_is_admin()));
    GRANT INSERT(character_id,user_id,can_edit,can_inventory,can_convert),
      UPDATE(can_edit,can_inventory,can_convert) ON public.character_permissions TO authenticated;
    CREATE POLICY tr10_manager_grant_insert ON public.character_permissions FOR INSERT TO authenticated
      WITH CHECK ((SELECT private.current_user_is_admin()));
    CREATE POLICY tr10_manager_grant_update ON public.character_permissions FOR UPDATE TO authenticated
      USING ((SELECT private.current_user_is_admin())) WITH CHECK ((SELECT private.current_user_is_admin()));
    REVOKE ALL ON public.character_level_events FROM PUBLIC,anon,authenticated;
    ALTER TABLE public.character_level_events ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.locations ADD COLUMN name text, ADD COLUMN x numeric, ADD COLUMN y numeric;
    CREATE TABLE public.map_icons(id uuid PRIMARY KEY,name text,url text,storage_path text);
    CREATE TABLE public.character_notes(id uuid PRIMARY KEY,character_id uuid,author_user_id uuid,body text,
      visibility text,created_at timestamptz DEFAULT now());
    REVOKE ALL ON public.character_notes FROM PUBLIC,anon,authenticated;
    GRANT SELECT(user_id,name) ON public.players TO authenticated;
    GRANT SELECT ON public.locations,public.map_icons TO authenticated;
    ${readFileSync("sql/candidates/20261104_admin_character_creation_notices_v1.sql","utf8")}
    ${readFileSync("sql/20260921_01_admin_site_activity_v1.sql","utf8")}
    ${site.recorder}
    ${site.candidate}
    NOTIFY pgrst, 'reload schema';
  `);
  assert.equal(db("SELECT has_table_privilege('authenticated','public.character_permissions','DELETE');"),"f");
}
