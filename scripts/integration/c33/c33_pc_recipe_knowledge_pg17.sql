-- RESEARCH ONLY: character-scoped knowledge records, not a migration or craft authority.
-- Exact signed reference fixture must already be installed. No account fallback.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regclass('private.npc_profile_test_admins') IS NULL
 OR to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') IS NULL
 OR to_regclass('private.c33_legacy_purchase_probe') IS NULL
 OR to_regclass('private.c33_recipe_reference_catalog') IS NULL
 OR to_regprocedure('public.c33_get_recipe_references_research_v1(uuid,text,uuid)') IS NULL
 OR md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure)) <> '97b5e6b059e6467e24c4283fe420c83e'
 THEN RAISE EXCEPTION 'C33 PC knowledge requires exact disposable recipe reference fixture'; END IF;
END $guard$;
CREATE TABLE private.c33_pc_recipe_identity_research(
 identity_id uuid PRIMARY KEY,
 source_kind text NOT NULL CHECK(source_kind IN ('db','generated')),
 source_id text NOT NULL CHECK(btrim(source_id)<>''),
 profession text NOT NULL CHECK(profession IN ('alchemy','smithing','enchanting')),
 recipe_key text NOT NULL CHECK(btrim(recipe_key)<>''),
 UNIQUE(source_kind,source_id,profession,recipe_key),
 FOREIGN KEY(recipe_key,profession) REFERENCES private.c33_recipe_reference_catalog(legacy_key,profession)
);
CREATE TABLE private.c33_pc_recipe_knowledge_research(
 character_id uuid NOT NULL REFERENCES public.characters(id),
 identity_id uuid NOT NULL REFERENCES private.c33_pc_recipe_identity_research(identity_id),
 provenance text NOT NULL CHECK(provenance='synthetic-explicit-character-grant'),
 PRIMARY KEY(character_id,identity_id)
);
ALTER TABLE private.c33_pc_recipe_identity_research ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.c33_pc_recipe_knowledge_research ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.c33_pc_recipe_identity_research,private.c33_pc_recipe_knowledge_research FROM PUBLIC,anon,authenticated;
-- The read gate models current canonical sheet-edit authority, not a new owner policy.
-- Knowledge survives loss of profession proficiency; craft capability remains separately held.
CREATE FUNCTION public.c33_get_pc_recipe_knowledge_research_v1(
 p_character_id uuid,p_profession text,p_request_id uuid
) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
WITH permitted AS MATERIALIZED (
 SELECT c.id FROM public.characters c
 WHERE c.id=p_character_id
 AND 'player-character'=ANY(coalesce(c.tags,'{}'::text[]))
 AND auth.uid() IS NOT NULL
 AND coalesce(auth.jwt()->>'is_anonymous','false') <> 'true'
 AND private.can_access_character_v1(c.id,'edit')
 AND p_profession IN ('alchemy','smithing','enchanting')
 AND p_request_id IS NOT NULL
), refs AS MATERIALIZED (
 SELECT i.identity_id,i.source_kind,i.source_id,i.recipe_key
 FROM permitted p
 JOIN private.c33_pc_recipe_knowledge_research k ON k.character_id=p.id
 JOIN private.c33_pc_recipe_identity_research i ON i.identity_id=k.identity_id
 JOIN private.c33_recipe_reference_catalog r
   ON r.legacy_key=i.recipe_key AND r.profession=i.profession
 WHERE i.profession=p_profession
 AND r.canonical_key=i.recipe_key
 AND ((i.source_kind='db' AND i.source_id='public.recipes' AND r.classification='db-reference')
 OR (i.source_kind='generated' AND r.classification='generated-reference'))
)
SELECT jsonb_build_object(
 'actor_id',auth.uid(),'character_id',p.id,'profession',p_profession,'request_id',p_request_id,
 'state','explicit-records-only','catalog_closed',false,'can_submit',false,'can_complete',false,
 'knowledge',coalesce((SELECT jsonb_agg(jsonb_build_object(
 'identity_id',r.identity_id,'source_kind',r.source_kind,'source_id',r.source_id,'recipe_key',r.recipe_key
 ) ORDER BY r.identity_id) FROM refs r),'[]'::jsonb)
) FROM permitted p;
$fn$;
REVOKE ALL ON FUNCTION public.c33_get_pc_recipe_knowledge_research_v1(uuid,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_get_pc_recipe_knowledge_research_v1(uuid,text,uuid) TO authenticated;
COMMIT;
