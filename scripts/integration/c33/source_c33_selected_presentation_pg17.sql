-- C33 selected-character presentation / crafting-service projection.
-- RESEARCH ONLY: original Stage1-3, local fixture, no production migration.
-- Returns public display fields and a bounded discipline list, not raw Sheet/tags.
BEGIN;
DO $guard$
BEGIN
 IF current_database() <> 'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regclass('private.test_admins') IS NULL
 OR to_regprocedure('public.get_npc_profile_visible_v1(uuid)') IS NULL
 OR to_regprocedure('private.current_user_is_admin()') IS NULL
 THEN RAISE EXCEPTION 'C33 selected presentation requires disposable Stage1-3 fixture'; END IF;
END $guard$;

CREATE OR REPLACE FUNCTION public.c33_get_selected_presentation_research_v1(p_character_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
WITH permitted AS MATERIALIZED (
 SELECT c.id,c.kind,c.storefront_enabled,c.last_known_location_id,
        c.storefront_title,c.storefront_tagline,c.storefront_bg_url,
        c.storefront_bg_video_url,c.storefront_bg_image_url,c.tags,
        cs.sheet->'professions' AS professions,
        private.current_user_is_admin() AS manager
 FROM public.characters c
 LEFT JOIN public.character_sheets cs ON cs.character_id=c.id
 WHERE c.id=p_character_id
   AND auth.uid() IS NOT NULL
   AND coalesce(auth.jwt()->>'is_anonymous','false') <> 'true'
   AND (private.current_user_is_admin()
     OR public.get_npc_profile_visible_v1(c.id) IS NOT NULL)
), entries AS (
 SELECT p.id,k.key,k.priority,p.professions->k.key AS entry
 FROM permitted p
 CROSS JOIN (VALUES ('alchemy',1),('smithing',2),('scribe',3),('enchanting',4)) k(key,priority)
), flags AS (
 SELECT id,key,priority,
   coalesce(jsonb_typeof(entry)='object' AND entry ?| ARRAY[
     'offersService','offers_service','workshopService','workshop_service','provider','offers'
   ],false) AS has_flag,
   coalesce(nullif(entry->'rank','null'::jsonb),nullif(entry->'proficiency_rank','null'::jsonb),
     nullif(entry->'tier','null'::jsonb),nullif(entry->'proficient','null'::jsonb)) AS rank_value,
   coalesce(nullif(entry->'offersService','null'::jsonb),nullif(entry->'offers_service','null'::jsonb),
     nullif(entry->'workshopService','null'::jsonb),nullif(entry->'workshop_service','null'::jsonb),
     nullif(entry->'provider','null'::jsonb),nullif(entry->'offers','null'::jsonb)) AS service_value
 FROM entries
), normalized AS (
 SELECT *,
   btrim(regexp_replace(regexp_replace(lower(coalesce(rank_value#>>'{}','')),
     '[’'']','','g'),'[^a-z0-9]+',' ','g')) AS rank_token,
   btrim(regexp_replace(regexp_replace(lower(coalesce(service_value#>>'{}','')),
     '[’'']','','g'),'[^a-z0-9]+',' ','g')) AS service_token,
   btrim(coalesce(rank_value#>>'{}','')) AS rank_text
 FROM flags
), eligible AS (
 SELECT id,key,priority,has_flag,
   (CASE
     WHEN rank_value='true'::jsonb THEN true
     WHEN rank_token IN ('expertise','expert','master','proficient','trained','apprentice') THEN true
     WHEN jsonb_typeof(rank_value)='number' THEN (rank_value#>>'{}')::numeric >= 0.5
     WHEN jsonb_typeof(rank_value)='string' AND length(rank_text)<=32
       AND rank_text ~ '^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)([eE][+-]?[0-9]{1,2})?$'
       THEN rank_text::numeric >= 0.5
     ELSE false END)
   AND (CASE
     WHEN jsonb_typeof(service_value)='number' THEN (service_value#>>'{}')::numeric <> 0
     WHEN jsonb_typeof(service_value) IN ('string','boolean') THEN
       service_token IN ('true','yes','y','1','on','enabled','service','provider','offers service')
     ELSE false END) AS enabled
 FROM normalized
), projected AS (
 SELECT p.*,
   btrim(regexp_replace(regexp_replace(lower(coalesce(array_to_string(p.tags,' | '),'')),
     '[’'']','','g'),'[^a-z0-9]+',' ','g')) AS legacy_tags
 FROM permitted p
)
SELECT jsonb_strip_nulls(jsonb_build_object(
 'id',p.id,
 'last_known_location_id',CASE WHEN p.manager OR EXISTS(
   SELECT 1 FROM public.locations l WHERE l.id=p.last_known_location_id AND NOT coalesce(l.is_hidden,false)
 ) THEN p.last_known_location_id END,
 'storefront_enabled',coalesce(p.storefront_enabled,false),
 'storefront_title',CASE WHEN p.kind='merchant' AND p.storefront_enabled THEN p.storefront_title END,
 'storefront_tagline',CASE WHEN p.kind='merchant' AND p.storefront_enabled THEN p.storefront_tagline END,
 'storefront_bg_url',CASE WHEN p.kind='merchant' AND p.storefront_enabled THEN p.storefront_bg_url END,
 'storefront_bg_video_url',CASE WHEN p.kind='merchant' AND p.storefront_enabled THEN p.storefront_bg_video_url END,
 'storefront_bg_image_url',CASE WHEN p.kind='merchant' AND p.storefront_enabled THEN p.storefront_bg_image_url END,
 'craft_professions',CASE WHEN p.kind IN ('npc','merchant') THEN coalesce((
   SELECT jsonb_agg(e.key ORDER BY e.priority) FROM eligible e
   WHERE e.id=p.id AND e.key <> 'scribe'
   AND CASE WHEN EXISTS(SELECT 1 FROM eligible f WHERE f.id=p.id AND f.has_flag)
     THEN e.enabled
     ELSE CASE e.key
       WHEN 'alchemy' THEN p.legacy_tags ~ '\m(alchemist|alchemy)\M'
       WHEN 'smithing' THEN p.legacy_tags ~ '\m(blacksmith|smithing)\M'
       WHEN 'enchanting' THEN p.legacy_tags ~ '\m(enchanter|enchanting)\M'
       ELSE false END
   END
 ),'[]'::jsonb) ELSE '[]'::jsonb END
))
FROM projected p;
$fn$;
REVOKE ALL ON FUNCTION public.c33_get_selected_presentation_research_v1(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_get_selected_presentation_research_v1(uuid) TO authenticated;
COMMIT;
