-- Isolated PG fixture dependencies only; no real Auth, campaign or spell engine.
DO $$ BEGIN
 IF current_database() <> 'p13_tc2_bridge_sandbox'
 OR current_setting('tc2.bridge_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 bridge scratch DB required'; END IF;
END $$;
-- The original historical encounter schema has already been loaded.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE PUBLICATION supabase_realtime;
ALTER TABLE public.encounters ADD COLUMN name text DEFAULT 'Synthetic encounter';
CREATE TABLE public.class_catalog (
 id uuid PRIMARY KEY,class_key text,class_name text,source text,ruleset text,
 caster_progression text,spellcasting_ability text
);
CREATE TABLE public.character_progression (
 character_id uuid PRIMARY KEY REFERENCES public.characters(id),
 class_id uuid REFERENCES public.class_catalog(id),class_level integer
);
CREATE TABLE public.class_level_progression (
 class_id uuid REFERENCES public.class_catalog(id),class_level integer,spell_slots jsonb,
 PRIMARY KEY(class_id,class_level)
);
CREATE TABLE public.spells_catalog (id uuid PRIMARY KEY,name text,level integer);
CREATE TABLE public.character_spells (
 id uuid PRIMARY KEY,character_id uuid REFERENCES public.characters(id),spell_id uuid REFERENCES public.spells_catalog(id),
 uses_max integer,uses_remaining integer,recharge text,source_type text,source_label text,
 created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now()
);
CREATE TABLE public.character_sheets (character_id uuid PRIMARY KEY,sheet jsonb,updated_at timestamptz DEFAULT now());
CREATE TABLE public.players (user_id uuid PRIMARY KEY,sheet jsonb,updated_at timestamptz DEFAULT now());
CREATE TABLE public.character_permissions (user_id uuid,character_id uuid,can_edit boolean);
-- A deliberately reduced permission dependency; NOT a signed acceptance test.
CREATE FUNCTION private.can_manage_character_progression_v1(p_c uuid) RETURNS boolean
 LANGUAGE sql STABLE AS $$ SELECT EXISTS(SELECT 1 FROM public.characters WHERE id=p_c) $$;
CREATE FUNCTION public.can_manage_character_progression_v1(p_c uuid) RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT private.can_manage_character_progression_v1(p_c) $$;
CREATE FUNCTION public.encounter_can_control_participant_v1(p_p uuid) RETURNS boolean
 LANGUAGE sql STABLE AS $$ SELECT EXISTS(SELECT 1 FROM public.encounter_participants WHERE id=p_p) $$;
CREATE FUNCTION public.encounter_spellcasting_profile_v1(p_p uuid) RETURNS jsonb
 LANGUAGE sql STABLE AS $$ SELECT jsonb_build_object('fixtureParticipantId',p_p) $$;
INSERT INTO public.class_catalog VALUES
 (public.fixture_uuid(400),'fixture_wizard','Fixture Wizard','synthetic','synthetic','full','int'),
 (public.fixture_uuid(401),'fixture_warlock','Fixture Warlock','synthetic','synthetic','pact','cha');
INSERT INTO public.class_level_progression VALUES
 (public.fixture_uuid(400),3,'[3,2]'::jsonb),(public.fixture_uuid(401),3,'[0,2]'::jsonb);
INSERT INTO public.characters SELECT public.fixture_uuid(i),'Bridge fixture '||i FROM generate_series(40,49) i;
INSERT INTO public.character_progression SELECT public.fixture_uuid(i),
 public.fixture_uuid(CASE WHEN i=41 THEN 401 ELSE 400 END),3 FROM generate_series(40,49) i;
INSERT INTO public.spells_catalog VALUES(public.fixture_uuid(450),'Synthetic limited use',1);
INSERT INTO public.character_spells(id,character_id,spell_id,uses_max,uses_remaining,recharge,source_type,source_label)
 SELECT public.fixture_uuid(600+i),public.fixture_uuid(i),public.fixture_uuid(450),2,1,'short_rest','fixture','Fixture'
 FROM generate_series(40,49) i;
INSERT INTO public.encounters(id,map_id,status)
 SELECT public.fixture_uuid(i),public.fixture_uuid(1),'draft' FROM generate_series(601,608) i;
INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,initiative,q,r)
 SELECT public.fixture_uuid(p),public.fixture_uuid(e),public.fixture_uuid(c),'Bridge actor '||p,i,q,0
 FROM (VALUES (1601,601,40,30,0),(1701,601,41,20,1),(1602,602,40,10,0),
 (1603,603,42,30,0),(1703,603,43,20,1),(1604,604,42,10,0),
 (1605,605,44,10,0),(1606,606,44,10,0),(1607,607,45,10,0),(1608,608,45,10,0)) v(p,e,c,i,q);
