-- Disposable read compatibility only. No Stage 4 writes or migration install.
\set ON_ERROR_STOP on
BEGIN;
DO $guard$
BEGIN
 IF current_database() <> 'postgres'
    OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
    OR to_regclass('private.npc_profile_test_admins') IS NULL
    OR to_regprocedure('public.c34_npc_narrative_save_research_v1(uuid,jsonb)') IS NULL
    OR to_regclass('public.character_stock') IS NULL
    OR has_table_privilege('authenticated','public.inventory_items','UPDATE')
 THEN RAISE EXCEPTION 'C3.3 inventory requires the signed read-only disposable fixture'; END IF;
END $guard$;

-- Isolated independent control flag from the #312 permission shape. None of
-- the Profile, Sheet or stock functions uses this fixture flag as authority.
ALTER TABLE public.character_permissions ADD COLUMN can_control boolean NOT NULL DEFAULT false;
ALTER TABLE public.inventory_items ALTER COLUMN owner_id TYPE text USING owner_id::text;
ALTER TABLE public.inventory_items ADD COLUMN owner_type text, ADD COLUMN user_id uuid,
 ADD COLUMN created_at timestamptz DEFAULT now(), ADD COLUMN is_equipped boolean DEFAULT false,
 ADD COLUMN equip_slot text, ADD COLUMN card_payload jsonb DEFAULT '{}'::jsonb;

CREATE TABLE public.players (user_id uuid PRIMARY KEY REFERENCES auth.users(id), name text NOT NULL);
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.players TO authenticated;
CREATE POLICY c33_inventory_player_names ON public.players FOR SELECT TO authenticated
 USING (user_id=auth.uid() OR private.current_user_is_admin());

CREATE TABLE public.player_wallets (user_id uuid PRIMARY KEY REFERENCES auth.users(id), gp numeric NOT NULL);
REVOKE ALL ON public.player_wallets FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.inventory_items TO authenticated;
-- Stage 4 SELECT body, copied from the original candidate without changing its
-- actor, inventory-grant or malformed-owner conditions.
CREATE POLICY inventory_items_select_owner_or_admin ON public.inventory_items FOR SELECT TO authenticated
 USING (
   (SELECT private.current_user_is_admin())
   OR (
     user_id = (SELECT auth.uid())
     AND CASE
       WHEN owner_type = 'character' THEN
         CASE
           WHEN owner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
             THEN private.can_access_character_v1(owner_id::uuid, 'inventory')
           ELSE false
         END
       ELSE true
     END
   )
 );
-- Accepted 10C delegated NPC read, scoped to the legacy NPC row key.
CREATE POLICY tr10c_fixture_read ON public.inventory_items FOR SELECT TO authenticated
 USING (CASE WHEN owner_type='npc' AND
   owner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
   THEN private.can_access_character_v1(owner_id::uuid,'inventory') ELSE false END);
COMMIT;
NOTIFY pgrst,'reload schema';
