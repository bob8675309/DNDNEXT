-- Compatible reduced dependencies added AFTER prior real-JWT tests.
-- Scratch-only local PG17. The resource migrations themselves stay exact.
DO $$ BEGIN
 IF current_database()<>'postgres' OR current_setting('server_version_num')::int<170000
 OR current_setting('tc2.signed_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 signed bridge scratch only'; END IF;
END $$;
ALTER TABLE public.encounters ADD COLUMN name text DEFAULT 'Joined research encounter',
 ADD COLUMN phase text DEFAULT 'staging',ADD COLUMN started_at timestamptz,ADD COLUMN resolved_at timestamptz;
ALTER TABLE public.encounter_maps ADD COLUMN is_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.character_sheets ADD COLUMN updated_at timestamptz DEFAULT now();
ALTER TABLE public.players ADD COLUMN sheet jsonb DEFAULT '{}'::jsonb,
 ADD COLUMN updated_at timestamptz DEFAULT now();
ALTER TABLE public.character_spells ADD COLUMN uses_max integer,ADD COLUMN uses_remaining integer,
 ADD COLUMN recharge text,ADD COLUMN created_at timestamptz DEFAULT now(),ADD COLUMN updated_at timestamptz DEFAULT now();
CREATE TABLE public.class_catalog(id uuid PRIMARY KEY,class_key text,class_name text,source text,ruleset text,
 caster_progression text,spellcasting_ability text);
CREATE TABLE public.character_progression(character_id uuid PRIMARY KEY REFERENCES public.characters(id),
 class_id uuid REFERENCES public.class_catalog(id),class_level integer);
CREATE TABLE public.class_level_progression(class_id uuid REFERENCES public.class_catalog(id),class_level integer,
 spell_slots jsonb,PRIMARY KEY(class_id,class_level));
ALTER TABLE public.encounter_spell_slots ALTER COLUMN id SET DEFAULT gen_random_uuid(),
 ADD COLUMN source_class_id uuid,ADD COLUMN source_class_key text,ADD COLUMN source_book text,
 ADD COLUMN source_ruleset text,ADD COLUMN source_class_level integer;
CREATE UNIQUE INDEX tc2_joined_slot_identity ON public.encounter_spell_slots(participant_id,pool_key,slot_level);
-- Actual private permission body is inserted from the pinned foundation
-- source immediately after this setup. Reduced public forwarding function.
CREATE FUNCTION public.can_manage_character_progression_v1(p_character_id uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
BEGIN RETURN private.can_manage_character_progression_v1(p_character_id); END $$;
REVOKE ALL ON FUNCTION public.can_manage_character_progression_v1(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_manage_character_progression_v1(uuid) TO authenticated;
