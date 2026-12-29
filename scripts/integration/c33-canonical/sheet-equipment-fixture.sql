-- Disposable caller boundary around the original numeric resolver. It does
-- not copy the numeric rules or use legacy account inventory as character gear.
DO $guard$
BEGIN
 IF current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
    OR current_database() <> 'postgres'
    OR to_regprocedure('public.c34_b14_p7_set_npc_equipment_v1(uuid,uuid,boolean,text,boolean)') IS NULL
    OR to_regprocedure('private.character_equipment_effects_v1(uuid)') IS NOT NULL
    OR to_regclass('public.items_catalog') IS NULL
    OR (SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass) <> 4
 THEN RAISE EXCEPTION 'Canonical Sheet requires the disposable Stage 4/P7 fixture'; END IF;
END
$guard$;

CREATE FUNCTION public.c33_sheet_equipment_effects_research_v1(p_character_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'private', 'auth'
AS $body$
BEGIN
 IF auth.uid() IS NULL OR p_character_id IS NULL
    OR NOT coalesce(private.can_access_character_v1(p_character_id,'edit'),false)
 THEN RAISE EXCEPTION 'Character Sheet edit access required' USING ERRCODE='42501'; END IF;

 IF EXISTS (
   SELECT FROM public.inventory_items i
   JOIN public.character_permissions cp ON cp.user_id::text=i.owner_id
   WHERE cp.character_id=p_character_id AND cp.can_edit
     AND lower(coalesce(i.owner_type,''))='player' AND i.is_equipped
 ) THEN
   RAISE EXCEPTION 'Legacy account equipment cannot be projected as character equipment' USING ERRCODE='55000';
 END IF;

 RETURN private.character_equipment_effects_v1(p_character_id);
END
$body$;
REVOKE ALL ON FUNCTION public.c33_sheet_equipment_effects_research_v1(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.c33_sheet_equipment_effects_research_v1(uuid) TO authenticated;
