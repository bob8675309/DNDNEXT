-- Reduced C3.3 fixture only. The two function blocks are exact T31 source
-- from ce2e0cee3b33fa2c665db96b24189debe0d1947b. Commerce is outside this fixture.
\set ON_ERROR_STOP on
BEGIN;
DO $guard$
BEGIN
 IF current_database() <> 'postgres'
    OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
    OR to_regclass('private.npc_profile_test_admins') IS NULL
    OR to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') IS NULL
    OR to_regprocedure('public.can_edit_creator_backstory_v1(uuid)') IS NULL
 THEN RAISE EXCEPTION 'C3.3 profile role fixture requires the disposable signed matrix'; END IF;
END $guard$;
CREATE TABLE public.user_profiles (id uuid PRIMARY KEY REFERENCES auth.users(id), role text NOT NULL);
REVOKE ALL ON public.user_profiles FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION private.current_user_is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth'
AS $t31$
 SELECT auth.uid() IS NOT NULL AND EXISTS (
  SELECT 1 FROM public.user_profiles p WHERE p.id=auth.uid()
  AND p.role IN ('admin','gm','dm')
 );
$t31$;
REVOKE ALL ON FUNCTION private.current_user_is_admin()
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION private.current_user_is_admin()
 TO authenticated;
CREATE OR REPLACE FUNCTION public.c34_game_manager_capabilities_research_v1()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth'
AS $t31_role$
DECLARE v_role text; v_manager boolean;
BEGIN
 IF auth.uid() IS NULL THEN
  RAISE EXCEPTION 'Signed actor required' USING errcode='42501';
 END IF;
 SELECT role INTO v_role FROM public.user_profiles WHERE id=auth.uid();
 v_role := coalesce(v_role,'');
 v_manager := v_role IN ('admin','gm','dm');
 RETURN jsonb_build_object(
  'role',v_role,
  'canEditMerchantStock',v_manager,
  'canSetPlayerGold',v_manager,
  'canEditWorldTravel',v_manager,
  'canReadNpcDossier',v_manager,
  'canEditCharacterPrivacy',v_manager,
  'canManageNpcPlayers',v_manager,
  'canManageCharacterInventory',v_manager
 );
END;
$t31_role$;
REVOKE ALL ON FUNCTION public.c34_game_manager_capabilities_research_v1()
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c34_game_manager_capabilities_research_v1()
 TO authenticated;


-- Minimal disposable read-side tables for the exact T46 discovery functions.
CREATE TABLE public.class_catalog (id uuid PRIMARY KEY, class_name text NOT NULL, source text NOT NULL);
CREATE TABLE public.character_progression (
 character_id uuid PRIMARY KEY REFERENCES public.characters(id),
 class_id uuid NOT NULL REFERENCES public.class_catalog(id),
 class_level integer NOT NULL,
 experience_points integer NOT NULL
);
REVOKE ALL ON public.class_catalog, public.character_progression FROM PUBLIC, anon, authenticated;
CREATE TABLE private.c34_t46_progression_discoveries (
 character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
 viewer_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 field_key text NOT NULL CHECK (field_key IN ('class','level','xp')),
 revealed boolean NOT NULL DEFAULT true,
 discovery_source text NOT NULL CHECK (discovery_source IN ('gm_direct','dialogue','ability_check')),
 adjudication_note text NOT NULL DEFAULT '' CHECK (length(adjudication_note) <= 500),
 adjudicated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (character_id,viewer_user_id,field_key)
);
ALTER TABLE private.c34_t46_progression_discoveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.c34_t46_progression_discoveries FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.c34_t46_set_progression_discovery_v1(
 p_character_id uuid, p_viewer_user_id uuid, p_field_key text,
 p_revealed boolean, p_source text DEFAULT 'gm_direct',
 p_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
BEGIN
 IF auth.uid() IS NULL OR NOT private.current_user_is_admin() THEN
  RAISE EXCEPTION 'Game Master permission required to adjudicate discovery.'
   USING errcode='42501';
 END IF;
 IF p_character_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.characters WHERE id=p_character_id)
 THEN RAISE EXCEPTION 'Character not found' USING errcode='P0002'; END IF;
 IF p_viewer_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id=p_viewer_user_id)
 THEN RAISE EXCEPTION 'Viewer not found' USING errcode='P0002'; END IF;
 IF p_field_key NOT IN ('class','level','xp') OR p_field_key IS NULL
 THEN RAISE EXCEPTION 'Unsupported discovery field' USING errcode='22023'; END IF;
 IF p_source NOT IN ('gm_direct','dialogue','ability_check') OR p_source IS NULL
 THEN RAISE EXCEPTION 'Unsupported discovery evidence' USING errcode='22023'; END IF;
 IF p_revealed IS NULL OR length(coalesce(p_note,'')) > 500
 THEN RAISE EXCEPTION 'Invalid discovery decision' USING errcode='22023'; END IF;

 INSERT INTO private.c34_t46_progression_discoveries
 (character_id,viewer_user_id,field_key,revealed,discovery_source,adjudication_note,adjudicated_by,updated_at)
 VALUES (p_character_id,p_viewer_user_id,p_field_key,p_revealed,p_source,coalesce(p_note,''),auth.uid(),now())
 ON CONFLICT (character_id,viewer_user_id,field_key)
 DO UPDATE SET revealed=excluded.revealed,discovery_source=excluded.discovery_source,
 adjudication_note=excluded.adjudication_note,adjudicated_by=excluded.adjudicated_by,
 updated_at=now();

 RETURN jsonb_build_object('characterId',p_character_id,'viewerId',p_viewer_user_id,
  'fieldKey',p_field_key,'revealed',p_revealed);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.c34_t46_get_progression_discoveries_v1(p_character_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
DECLARE v_result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN
  RAISE EXCEPTION 'Sign in required for discovered character details.' USING errcode='42501';
 END IF;
 SELECT jsonb_strip_nulls(jsonb_build_object(
  'characterId',c.id,
  'class',CASE WHEN EXISTS (
   SELECT 1 FROM private.c34_t46_progression_discoveries d
   WHERE d.character_id=c.id AND d.viewer_user_id=auth.uid()
    AND d.field_key='class' AND d.revealed
   ) THEN jsonb_build_object('name',cc.class_name,'source',cc.source) END,
  'level',CASE WHEN EXISTS (
   SELECT 1 FROM private.c34_t46_progression_discoveries d
   WHERE d.character_id=c.id AND d.viewer_user_id=auth.uid()
    AND d.field_key='level' AND d.revealed
   ) THEN cp.class_level END,
  'xp',CASE WHEN EXISTS (
   SELECT 1 FROM private.c34_t46_progression_discoveries d
   WHERE d.character_id=c.id AND d.viewer_user_id=auth.uid()
    AND d.field_key='xp' AND d.revealed
   ) THEN cp.experience_points END
 ))
 INTO v_result
 FROM public.characters c
 JOIN public.character_progression cp ON cp.character_id=c.id
 JOIN public.class_catalog cc ON cc.id=cp.class_id
 WHERE c.id=p_character_id AND NOT coalesce(c.is_hidden,false)
 AND EXISTS (
  SELECT 1 FROM private.c34_t46_progression_discoveries d
  WHERE d.character_id=c.id AND d.viewer_user_id=auth.uid() AND d.revealed
 );
 RETURN v_result;
END;
$fn$;

-- No direct visibility of the private record even to can_edit or players.
REVOKE ALL ON FUNCTION public.c34_t46_set_progression_discovery_v1(uuid,uuid,text,boolean,text,text)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c34_t46_set_progression_discovery_v1(uuid,uuid,text,boolean,text,text)
 TO authenticated;
REVOKE ALL ON FUNCTION public.c34_t46_get_progression_discoveries_v1(uuid)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c34_t46_get_progression_discoveries_v1(uuid) TO authenticated;

COMMIT;
NOTIFY pgrst, 'reload schema';
