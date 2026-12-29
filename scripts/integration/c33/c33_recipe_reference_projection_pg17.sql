-- T0/T2 RESEARCH ONLY: source-backed generated references and synthetic DB aliases.
-- Installed only after the exact original signed Profile fixture and retained candidate.
-- This does NOT establish an authoritative full catalog, PC entitlement, or write authority.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regclass('private.npc_profile_test_admins') IS NULL
 OR to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') IS NULL
 OR to_regprocedure('public.c33_get_selected_presentation_research_v1(uuid)') IS NULL
 OR to_regclass('public.npc_known_recipes') IS NULL
 OR md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure)) <> '97b5e6b059e6467e24c4283fe420c83e'
 THEN RAISE EXCEPTION 'C33 recipe projection requires exact disposable fixture'; END IF;
END $guard$;
CREATE TABLE private.c33_recipe_reference_catalog(
 legacy_key text NOT NULL,
 profession text NOT NULL CHECK(profession IN ('alchemy','smithing','enchanting')),
 canonical_key text NOT NULL,
 db_id uuid,
 classification text NOT NULL CHECK(classification IN ('generated-reference','legacy-collision-held','db-reference')),
 PRIMARY KEY(legacy_key,profession),
 CHECK((classification='db-reference')=(db_id IS NOT NULL))
);
ALTER TABLE private.c33_recipe_reference_catalog ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.c33_recipe_reference_catalog FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.c33_get_recipe_references_research_v1(
 p_provider_id uuid,p_profession text,p_request_id uuid
) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
WITH authority AS MATERIALIZED (
 SELECT c.id,public.c33_get_selected_presentation_research_v1(c.id) AS metadata
 FROM public.characters c
 WHERE c.id=p_provider_id AND c.kind IN ('npc','merchant')
   AND NOT ('player-character'=ANY(coalesce(c.tags,'{}'::text[])))
   AND auth.uid() IS NOT NULL
   AND coalesce(auth.jwt()->>'is_anonymous','false') <> 'true'
   AND p_profession IN ('alchemy','smithing','enchanting')
   AND p_request_id IS NOT NULL
), permitted AS MATERIALIZED (
 SELECT id FROM authority WHERE metadata IS NOT NULL
 AND (metadata->'craft_professions') ? p_profession
), scoped AS MATERIALIZED (
 SELECT g.recipe_key,g.recipe_id
 FROM public.npc_known_recipes g JOIN permitted p ON p.id=g.character_id
), refs AS (
 SELECT DISTINCT r.canonical_key,r.db_id,r.classification
 FROM scoped g JOIN private.c33_recipe_reference_catalog r
 ON r.legacy_key=lower(btrim(g.recipe_key)) AND r.profession=p_profession
 WHERE g.recipe_id IS NULL OR g.recipe_id=r.db_id
)
SELECT jsonb_build_object(
 'actor_id',auth.uid(),'provider_id',p.id,'profession',p_profession,'request_id',p_request_id,
 'state',CASE WHEN EXISTS(SELECT 1 FROM scoped) THEN 'reference-only' ELSE 'configuration-undetermined' END,
 'catalog_closed',false,'can_submit',false,'can_complete',false,
 'references',coalesce((SELECT jsonb_agg(jsonb_build_object(
 'recipe_key',r.canonical_key,'recipe_id',r.db_id,'classification',r.classification
 ) ORDER BY r.canonical_key) FROM refs r),'[]'::jsonb)
) FROM permitted p;
$fn$;
REVOKE ALL ON FUNCTION public.c33_get_recipe_references_research_v1(uuid,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_get_recipe_references_research_v1(uuid,text,uuid) TO authenticated;
COMMIT;
