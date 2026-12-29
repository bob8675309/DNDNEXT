-- RESEARCH ONLY: current physical-material availability for immutable self-craft intent.
-- Uses the existing reduced signed browser inventory fixture, NOT the live inventory schema.
-- No consumption, reservation, base/slot eligibility, DC, recipe completeness or completion grant.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regclass('private.npc_profile_test_admins') IS NULL
 OR to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') IS NULL
 OR to_regclass('private.c33_attempt_receipt_research') IS NULL
 OR to_regprocedure('public.c33_get_craft_intent_research_v1(uuid,uuid,uuid)') IS NULL
 OR to_regclass('public.inventory_items') IS NULL
 OR to_regprocedure('public.c34_npc_narrative_save_research_v1(uuid,jsonb)') IS NULL
 OR NOT EXISTS(SELECT 1 FROM pg_policy WHERE polrelid='public.inventory_items'::regclass AND polname='tr10c_fixture_read')
 OR has_table_privilege('authenticated','public.inventory_items','UPDATE')
 OR EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid='public.inventory_items'::regclass AND attname='quantity' AND NOT attisdropped)
 OR md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure)) <> '97b5e6b059e6467e24c4283fe420c83e'
 THEN RAISE EXCEPTION 'C33 physical read requires exact reduced disposable inventory/attempt fixture'; END IF;
END $guard$;
-- Fixture-only quantity column matches the pinned original merchant inventory source shape.
-- Existing rows remain; not installing or weakening either original owner CHECK.
ALTER TABLE public.inventory_items ADD COLUMN quantity integer NOT NULL DEFAULT 1;
CREATE FUNCTION public.c33_get_craft_material_availability_research_v1(
 p_plan_id uuid,p_character_id uuid,p_request_id uuid
) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
WITH permitted AS MATERIALIZED (
 SELECT public.c33_get_craft_intent_research_v1(p_plan_id,p_character_id,p_request_id) AS intent
 WHERE private.can_access_character_v1(p_character_id,'inventory')
), input AS MATERIALIZED (
 SELECT intent FROM permitted WHERE intent IS NOT NULL
), entries AS MATERIALIZED (
 SELECT v
 FROM input CROSS JOIN LATERAL jsonb_array_elements(input.intent->'material_intent') AS j(v)
), parsed AS MATERIALIZED (
 SELECT CASE WHEN jsonb_typeof(v)='object'
  AND jsonb_typeof(v->'slot_key')='string' AND btrim(v->>'slot_key')<>''
  AND jsonb_typeof(v->'inventory_item_id')='string'
  AND v->>'inventory_item_id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND jsonb_typeof(v->'quantity_required')='number'
  AND v->>'quantity_required' ~ '^[1-9][0-9]{0,8}$'
  AND coalesce(v->'is_admin_virtual','false'::jsonb)='false'::jsonb
  AND coalesce(v->'existing_work','false'::jsonb)='false'::jsonb
  AND coalesce(v->'virtual_catalog_id','null'::jsonb)='null'::jsonb
 THEN true ELSE false END AS valid, v
 FROM entries
), typed AS MATERIALIZED (
 SELECT btrim(v->>'slot_key') AS slot_key,(v->>'inventory_item_id')::uuid AS item_id,
 (v->>'quantity_required')::bigint AS required
 FROM parsed WHERE valid
), totals AS MATERIALIZED (
 SELECT item_id,sum(required) AS required FROM typed GROUP BY item_id
), checked AS MATERIALIZED (
 SELECT input.intent, CASE
 WHEN input.intent->>'state'<>'current-revision-reference' THEN 'revision-review-held'
 WHEN NOT EXISTS(SELECT 1 FROM entries) THEN 'no-physical-intent'
 WHEN EXISTS(SELECT 1 FROM parsed WHERE NOT valid)
 OR (SELECT count(*) FROM typed)<>(SELECT count(DISTINCT slot_key) FROM typed) THEN 'invalid-physical-intent'
 WHEN EXISTS(SELECT 1 FROM totals WHERE item_id::text=input.intent->>'base_item_id') THEN 'base-catalyst-overlap'
 WHEN EXISTS(
  SELECT 1 FROM totals t LEFT JOIN public.inventory_items i
  ON i.id=t.item_id AND i.owner_type='character' AND i.owner_id=p_character_id::text
  AND i.user_id=auth.uid()
  WHERE i.id IS NULL OR i.quantity<t.required
 ) THEN 'physical-reference-unavailable'
 WHEN input.intent->>'base_item_id' IS NOT NULL AND NOT EXISTS(
  SELECT 1 FROM public.inventory_items i WHERE i.id::text=input.intent->>'base_item_id'
  AND i.owner_type='character' AND i.owner_id=p_character_id::text
  AND i.user_id=auth.uid() AND i.quantity>=1
 ) THEN 'physical-reference-unavailable'
 ELSE 'physical-reference-matched' END AS state
 FROM input
)
SELECT jsonb_build_object('actor_id',auth.uid(),'character_id',p_character_id,'request_id',p_request_id,
 'plan_id',p_plan_id,'intent_digest',intent->>'intent_digest','state',state,
 'physical_reference_matched',state='physical-reference-matched',
 'materials_validated',false,'slot_eligibility_validated',false,'base_eligibility_validated',false,
 'reserved',false,'catalog_closed',false,'can_submit',false,'can_attempt',false,'can_complete',false)
FROM checked;
$fn$;
REVOKE ALL ON FUNCTION public.c33_get_craft_material_availability_research_v1(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_get_craft_material_availability_research_v1(uuid,uuid,uuid) TO authenticated;
COMMIT;
