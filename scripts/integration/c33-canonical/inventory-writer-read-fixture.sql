-- Disposable Next shell read compatibility. Inventory policy and writer grants
-- come exclusively from the pinned 10D–10F sequence.
\set ON_ERROR_STOP on
BEGIN;
DO $guard$
BEGIN
 IF current_database() <> 'postgres'
   OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
   OR to_regprocedure('public.c34_b14_p14_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)') IS NULL
   OR (SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass) <> 4
 THEN RAISE EXCEPTION 'Requires the signed disposable 10F fixture'; END IF;
END $guard$;

ALTER TABLE public.locations ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
GRANT SELECT(id,name) ON public.locations TO authenticated;
CREATE POLICY canonical_inventory_location_names ON public.locations
 FOR SELECT TO authenticated USING (true);

GRANT SELECT(id,role) ON public.user_profiles TO authenticated;
CREATE POLICY canonical_inventory_own_role ON public.user_profiles
 FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));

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

REVOKE ALL ON FUNCTION public.c34_t46_get_progression_discoveries_v1(uuid)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c34_t46_get_progression_discoveries_v1(uuid) TO authenticated;

COMMIT;
NOTIFY pgrst, 'reload schema';
