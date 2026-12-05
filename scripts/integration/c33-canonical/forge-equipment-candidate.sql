-- New research-only command; not an original function or hosted migration.
-- Preserve P7, Stage 4 and historical account writer unchanged.
-- Explicit current editor grant only; manager-without-grant compatibility held.
BEGIN;
DO $guard$
BEGIN
 IF current_database() <> 'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regprocedure('public.c34_b14_p7_set_npc_equipment_v1(uuid,uuid,boolean,text,boolean)') IS NULL
 OR to_regprocedure('public.c33_sheet_equipment_effects_research_v1(uuid)') IS NULL
 OR to_regprocedure('private.can_access_character_v1(uuid,text)') IS NULL
 OR (SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass) <> 4
 OR to_regprocedure('public.c33_set_forge_equipment_research_v1(uuid,uuid,boolean,text,boolean,text,timestamptz)') IS NOT NULL
 THEN RAISE EXCEPTION 'Requires fresh disposable canonical P7/Sheet fixture'; END IF;
END;
$guard$;

CREATE FUNCTION public.c33_set_forge_equipment_research_v1(
 p_character_id uuid, p_item_id uuid, p_is_equipped boolean, p_equip_slot text,
 p_expected_equipped boolean, p_expected_slot text, p_expected_updated_at timestamptz
) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=pg_catalog,public,private,auth
AS $body$
DECLARE
 v_uid uuid:=auth.uid();
 v_item public.inventory_items%ROWTYPE;
 v_slot text:=lower(nullif(btrim(coalesce(p_equip_slot,'')),''));
 v_grant boolean;
 v_kind text; v_tags text[];
 v_allowed_slots constant text[]:=ARRAY[
 'face','throat','body','waist','hands','feet','head','shoulders','arms',
 'ring_1','ring_2','misc_1','misc_2','weapon_1','weapon_2','weapon_3'];
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign-in required' USING ERRCODE='42501'; END IF;
 IF p_character_id IS NULL OR p_item_id IS NULL OR p_is_equipped IS NULL
 OR p_expected_equipped IS NULL OR p_expected_updated_at IS NULL
 OR (p_is_equipped AND (v_slot IS NULL OR NOT(v_slot=ANY(v_allowed_slots))))
 OR (NOT p_is_equipped AND p_equip_slot IS NOT NULL)
 THEN RAISE EXCEPTION 'Invalid equipment intent or revision' USING ERRCODE='22023'; END IF;

 IF NOT coalesce(private.can_access_character_v1(p_character_id,'edit'),false)
 OR NOT EXISTS(SELECT 1 FROM public.character_permissions cp
 WHERE cp.character_id=p_character_id AND cp.user_id=v_uid AND cp.can_edit)
 THEN RAISE EXCEPTION 'Current character edit grant required' USING ERRCODE='42501'; END IF;

 -- P7's ITEM -> CHARACTER order for this bounded candidate, not a claim
 -- that all legacy/admin/progression/transfer paths already share it.
 SELECT * INTO v_item FROM public.inventory_items i
 WHERE i.id=p_item_id AND i.owner_type='character' AND i.owner_id=p_character_id::text
 FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Character equipment unavailable' USING ERRCODE='42501'; END IF;

 SELECT c.kind,c.tags INTO v_kind,v_tags FROM public.characters c WHERE c.id=p_character_id FOR UPDATE;
 IF NOT FOUND OR v_kind IS DISTINCT FROM 'npc'
 OR NOT ('player-character'=ANY(coalesce(v_tags,'{}'::text[])))
 OR NOT EXISTS(SELECT 1 FROM public.character_progression p WHERE p.character_id=p_character_id)
 THEN RAISE EXCEPTION 'Forge character equipment unavailable' USING ERRCODE='42501'; END IF;

 SELECT cp.can_edit INTO v_grant FROM public.character_permissions cp
 WHERE cp.character_id=p_character_id AND cp.user_id=v_uid FOR SHARE;
 IF NOT coalesce(v_grant,false) OR NOT coalesce(private.can_access_character_v1(p_character_id,'edit'),false)
 THEN RAISE EXCEPTION 'Character edit grant changed' USING ERRCODE='42501'; END IF;

 IF coalesce(v_item.is_equipped,false) IS DISTINCT FROM p_expected_equipped
 OR v_item.equip_slot IS DISTINCT FROM p_expected_slot
 OR v_item.updated_at IS DISTINCT FROM p_expected_updated_at
 THEN RAISE EXCEPTION 'Equipment changed; refresh' USING ERRCODE='40001'; END IF;

 -- Serializes cooperating commands only; no implicit item displacement.
 IF p_is_equipped AND EXISTS(SELECT 1 FROM public.inventory_items i
 WHERE i.owner_type='character' AND i.owner_id=p_character_id::text
 AND i.is_equipped IS TRUE AND lower(i.equip_slot)=v_slot AND i.id<>p_item_id)
 THEN RAISE EXCEPTION 'Equipment slot occupied' USING ERRCODE='23505'; END IF;

 UPDATE public.inventory_items SET is_equipped=p_is_equipped,
 equip_slot=CASE WHEN p_is_equipped THEN v_slot ELSE NULL END,
 updated_at=greatest(clock_timestamp(),v_item.updated_at + interval '1 microsecond')
 WHERE id=p_item_id RETURNING * INTO v_item;
 RETURN jsonb_build_object('id',v_item.id,'character_id',p_character_id,
 'is_equipped',v_item.is_equipped,'equip_slot',v_item.equip_slot,'updated_at',v_item.updated_at);
END;
$body$;
REVOKE ALL ON FUNCTION public.c33_set_forge_equipment_research_v1(uuid,uuid,boolean,text,boolean,text,timestamptz) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_set_forge_equipment_research_v1(uuid,uuid,boolean,text,boolean,text,timestamptz) TO authenticated;
-- Read-only self capability; inventory visibility does not imply edit.
CREATE FUNCTION public.c33_forge_equipment_capability_research_v1(p_character_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public,private,auth
AS $cap$
 SELECT jsonb_build_object('character_id',p_character_id,'can_equip',
  auth.uid() IS NOT NULL AND p_character_id IS NOT NULL
  AND coalesce(private.can_access_character_v1(p_character_id,'edit'),false)
  AND EXISTS(SELECT 1 FROM public.character_permissions cp WHERE cp.character_id=p_character_id AND cp.user_id=auth.uid() AND cp.can_edit)
  AND EXISTS(SELECT 1 FROM public.characters c JOIN public.character_progression p ON p.character_id=c.id
     WHERE c.id=p_character_id AND c.kind='npc' AND 'player-character'=ANY(coalesce(c.tags,'{}'::text[]))));
$cap$;
REVOKE ALL ON FUNCTION public.c33_forge_equipment_capability_research_v1(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_forge_equipment_capability_research_v1(uuid) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
