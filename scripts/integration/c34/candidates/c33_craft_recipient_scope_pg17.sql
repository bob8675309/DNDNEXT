-- RESEARCH ONLY. Canonical recipient candidates for selected NPC workshop.
-- Not a craft writer/delivery authorization; no legacy-account fallback.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regclass('private.test_admins') IS NULL
 OR to_regprocedure('public.c33_get_selected_presentation_research_v1(uuid)') IS NULL
 OR md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure)) <> '97b5e6b059e6467e24c4283fe420c83e'
 THEN RAISE EXCEPTION 'C33 craft recipient requires exact disposable selected/authority fixture'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION public.c33_get_craft_recipients_research_v1(p_provider_id uuid,p_profession text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
WITH authority AS MATERIALIZED (
 SELECT public.c33_get_selected_presentation_research_v1(p_provider_id) AS provider
 WHERE auth.uid() IS NOT NULL
   AND coalesce(auth.jwt()->>'is_anonymous','false') <> 'true'
   AND p_profession IN ('alchemy','smithing','enchanting')
), permitted AS MATERIALIZED (
 SELECT provider FROM authority
 WHERE provider IS NOT NULL AND (provider->'craft_professions') ? p_profession
)
SELECT jsonb_build_object(
 'provider_id',p_provider_id,'profession',p_profession,
 'recipients',coalesce((
 SELECT jsonb_agg(jsonb_build_object(
  'id',c.id,'name',c.name,'target_type',
  CASE WHEN 'player-character'=ANY(coalesce(c.tags,'{}'::text[])) THEN 'character'
       WHEN c.kind='merchant' THEN 'merchant' ELSE 'npc' END
 ) ORDER BY c.name,c.id)
 FROM public.characters c
 WHERE c.kind IN ('npc','merchant')
   AND private.can_access_character_v1(c.id,'inventory')
 ),'[]'::jsonb)
)
FROM permitted;
$fn$;
REVOKE ALL ON FUNCTION public.c33_get_craft_recipients_research_v1(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_get_craft_recipients_research_v1(uuid,text) TO authenticated;
COMMIT;
