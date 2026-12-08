-- RESEARCH ONLY: exact generated source archive and inactive historical revisions.
-- No full DB catalogue, publishing, knowledge migration or craft authority.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regclass('private.npc_profile_test_admins') IS NULL
 OR to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') IS NULL
 OR to_regclass('private.c33_recipe_revision_research') IS NULL
 OR to_regprocedure('public.c33_get_recipe_revision_research_v1(uuid,text,uuid,uuid,uuid,text)') IS NULL
 OR md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure)) <> '97b5e6b059e6467e24c4283fe420c83e'
 THEN RAISE EXCEPTION 'C33 source archive requires exact disposable revision fixture'; END IF;
END $guard$;
CREATE TABLE private.c33_generated_source_archive_research(
 source_id text NOT NULL CHECK(btrim(source_id)<>''),
 source_path text NOT NULL CHECK(btrim(source_path)<>''),
 source_blob text NOT NULL CHECK(source_blob ~ '^[0-9a-f]{40}$'),
 ordinal integer NOT NULL CHECK(ordinal>=0),
 recipe_key text NOT NULL,
 profession text NOT NULL CHECK(profession IN ('alchemy','smithing','enchanting')),
 disposition text NOT NULL CHECK(disposition IN ('legacy-collision-held','unique-source-reference')),
 display_collision boolean NOT NULL,
 definition jsonb NOT NULL CHECK(jsonb_typeof(definition)='object'),
 PRIMARY KEY(source_id,recipe_key),
 UNIQUE(source_id,ordinal),
 FOREIGN KEY(recipe_key,profession) REFERENCES private.c33_recipe_reference_catalog(legacy_key,profession),
 CHECK((definition->>'source_id'=source_id AND definition->>'recipe_key'=recipe_key
   AND definition->>'discipline'=profession AND definition->>'source_kind'='generated'
   AND jsonb_typeof(definition->'raw_source')='object'
   AND jsonb_typeof(definition->'original_projection')='object') IS TRUE)
);
ALTER TABLE private.c33_generated_source_archive_research ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.c33_generated_source_archive_research FROM PUBLIC,anon,authenticated;
COMMIT;
