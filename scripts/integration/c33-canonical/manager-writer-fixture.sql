-- Local only. Exact T36 narrative writer and P4 stock read policy, with the
-- reduced role and Sheet fixture used for browser lifecycle acceptance.
\set ON_ERROR_STOP on
BEGIN;
DO $guard$
BEGIN
 IF current_database() <> 'postgres'
    OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
    OR to_regclass('private.npc_profile_test_admins') IS NULL
    OR to_regprocedure('public.c34_game_manager_capabilities_research_v1()') IS NULL
    OR to_regprocedure('public.can_edit_creator_backstory_v1(uuid)') IS NULL
    OR has_column_privilege('authenticated','public.characters','background','SELECT')
 THEN RAISE EXCEPTION 'C3.3 writer requires disposable signed Stage 2 and 3'; END IF;
END $guard$;

-- PostgREST's upsert includes the unchanged conflict key in its SET list.
-- This reduced fixture keeps the same editor RLS as the joined 10B fixture.
GRANT INSERT(character_id,sheet,updated_at), UPDATE(character_id,sheet,updated_at)
 ON public.character_sheets TO authenticated;
CREATE POLICY c33_fixture_sheet_insert ON public.character_sheets FOR INSERT TO authenticated
 WITH CHECK (private.can_access_character_v1(character_id,'edit'));
CREATE POLICY c33_fixture_sheet_update ON public.character_sheets FOR UPDATE TO authenticated
 USING (private.can_access_character_v1(character_id,'edit'))
 WITH CHECK (private.can_access_character_v1(character_id,'edit'));

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT(id,role) ON public.user_profiles TO authenticated;
CREATE POLICY tr10_profile_directory ON public.user_profiles FOR SELECT TO authenticated
 USING (id=auth.uid() OR (SELECT private.current_user_is_admin()));
GRANT INSERT(character_id,user_id,can_edit,can_inventory,can_convert),
 UPDATE(can_edit,can_inventory,can_convert) ON public.character_permissions TO authenticated;
CREATE POLICY tr10_manager_grant_insert ON public.character_permissions FOR INSERT TO authenticated
 WITH CHECK ((SELECT private.current_user_is_admin()));
CREATE POLICY tr10_manager_grant_update ON public.character_permissions FOR UPDATE TO authenticated
 USING ((SELECT private.current_user_is_admin())) WITH CHECK ((SELECT private.current_user_is_admin()));
CREATE OR REPLACE FUNCTION public.c34_npc_narrative_save_research_v1(
 p_character_id uuid, p_patch jsonb
)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $t36_guarded$
DECLARE v_id uuid;
BEGIN
 IF auth.uid() IS NULL OR p_character_id IS NULL
    OR NOT private.can_access_character_v1(p_character_id,'edit') THEN
   RAISE EXCEPTION 'NPC narrative editor permission required' USING errcode='42501';
 END IF;
 IF p_patch IS NULL OR jsonb_typeof(p_patch)<>'object' OR p_patch='{}'::jsonb THEN
   RAISE EXCEPTION 'Expected nonempty narrative patch object' USING errcode='22023';
 END IF;
 IF EXISTS(
   SELECT 1 FROM jsonb_each(p_patch) AS fields(key,value)
   WHERE fields.key NOT IN (
    'role','affiliation','description','background','motivation',
    'quirk','mannerism','voice'
   ) OR jsonb_typeof(fields.value) NOT IN ('string','null')
 ) THEN
   RAISE EXCEPTION 'Only narrative text columns may be edited' USING errcode='22023';
 END IF;
 -- Original /npcs onSave controls all eight keys and its original text/null
 -- semantics. This does NOT change secret, creator attribution, tags, kind,
 -- location, trade, world travel, inventory, wallet or sheet permissions.
 UPDATE public.characters AS c
 SET role=CASE WHEN p_patch ? 'role'
      THEN nullif(btrim(p_patch->>'role'),'') ELSE c.role END,
     affiliation=CASE WHEN p_patch ? 'affiliation'
      THEN nullif(btrim(p_patch->>'affiliation'),'') ELSE c.affiliation END,
     description=CASE WHEN p_patch ? 'description'
      THEN nullif(btrim(p_patch->>'description'),'') ELSE c.description END,
     background=CASE WHEN p_patch ? 'background'
      THEN nullif(btrim(p_patch->>'background'),'') ELSE c.background END,
     motivation=CASE WHEN p_patch ? 'motivation'
      THEN nullif(btrim(p_patch->>'motivation'),'') ELSE c.motivation END,
     quirk=CASE WHEN p_patch ? 'quirk'
      THEN nullif(btrim(p_patch->>'quirk'),'') ELSE c.quirk END,
     mannerism=CASE WHEN p_patch ? 'mannerism'
      THEN nullif(btrim(p_patch->>'mannerism'),'') ELSE c.mannerism END,
     voice=CASE WHEN p_patch ? 'voice'
      THEN nullif(btrim(p_patch->>'voice'),'') ELSE c.voice END,
     updated_at=timezone('utc',now())
 WHERE c.id=p_character_id
   AND c.kind IN ('npc','merchant')
   AND private.can_access_character_v1(c.id,'edit')
 RETURNING c.id INTO v_id;
 IF v_id IS NULL THEN
   RAISE EXCEPTION 'NPC narrative editor permission required' USING errcode='42501';
 END IF;
 RETURN true;
END;
$t36_guarded$;

REVOKE ALL ON FUNCTION public.c34_npc_narrative_save_research_v1(uuid,jsonb)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c34_npc_narrative_save_research_v1(uuid,jsonb)
 TO authenticated;
CREATE TABLE public.character_stock(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id uuid NOT NULL REFERENCES public.characters(id),
  display_name text NOT NULL,
  qty integer NOT NULL,
  price_gp numeric NOT NULL,
  card_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  image_url text,
  item_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.character_stock ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.character_stock FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.character_stock TO authenticated;
CREATE POLICY c34_c2_signed_visible_merchant_stock
ON public.character_stock FOR SELECT TO authenticated
USING (
  auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.characters c
    WHERE c.id=character_id AND c.kind='merchant' AND c.storefront_enabled=true
  )
);
-- Read-only navigation witness. The original commerce writers are held.
CREATE TABLE public.inventory_items(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL, item_name text NOT NULL
);
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.inventory_items FROM PUBLIC,anon,authenticated;
COMMIT;
NOTIFY pgrst,'reload schema';
