-- RESEARCH ONLY: immutable self-craft intent receipts in disposable PG17.
-- No plan/attempt writer, no inventory/material validation, no production migration.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regclass('private.npc_profile_test_admins') IS NULL
 OR to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') IS NULL
 OR to_regclass('private.c33_generated_source_archive_research') IS NULL
 OR to_regprocedure('public.c33_get_recipe_revision_research_v1(uuid,text,uuid,uuid,uuid,text)') IS NULL
 OR md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure)) <> '97b5e6b059e6467e24c4283fe420c83e'
 THEN RAISE EXCEPTION 'C33 intent store requires exact disposable archive fixture'; END IF;
END $guard$;
CREATE TABLE private.c33_craft_intent_research(
 plan_id uuid PRIMARY KEY,
 actor_id uuid NOT NULL REFERENCES auth.users(id),
 request_id uuid NOT NULL,
 crafter_id uuid NOT NULL REFERENCES public.characters(id),
 recipient_id uuid NOT NULL REFERENCES public.characters(id),
 profession text NOT NULL CHECK(profession IN ('alchemy','smithing','enchanting')),
 identity_id uuid NOT NULL,
 revision_id uuid NOT NULL,
 material_intent jsonb NOT NULL CHECK(jsonb_typeof(material_intent)='array'),
 base_item_id uuid,
 intent_digest text NOT NULL CHECK(intent_digest ~ '^[0-9a-f]{64}$'),
 UNIQUE(actor_id,request_id),
 FOREIGN KEY(identity_id,revision_id) REFERENCES private.c33_recipe_revision_research(identity_id,revision_id),
 -- Self-craft specimen only. NPC-assisted and cross-character delivery need separate research.
 CHECK(crafter_id=recipient_id)
);
ALTER TABLE private.c33_craft_intent_research ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.c33_craft_intent_research FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.c33_craft_intent_guard_research()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'pg_catalog','private'
AS $fn$
DECLARE revision_digest text;
BEGIN
 IF TG_OP <> 'INSERT' THEN
  RAISE EXCEPTION 'Craft intent is immutable' USING ERRCODE='55000';
 END IF;
 SELECT v.content_digest INTO revision_digest
 FROM private.c33_recipe_revision_research v
 JOIN private.c33_pc_recipe_identity_research i ON i.identity_id=v.identity_id
 WHERE v.identity_id=NEW.identity_id AND v.revision_id=NEW.revision_id
 AND i.profession=NEW.profession;
 IF NOT FOUND THEN RAISE EXCEPTION 'Wrong recipe identity, revision or profession' USING ERRCODE='23514'; END IF;
 -- PG17 JSONB text UTF-8 digest; a commitment to intent, not authorization or a result.
 NEW.intent_digest:=encode(sha256(convert_to(jsonb_build_object(
  'version',1,'plan_id',NEW.plan_id,'actor_id',NEW.actor_id,'request_id',NEW.request_id,
  'crafter_id',NEW.crafter_id,'recipient_id',NEW.recipient_id,'profession',NEW.profession,
  'identity_id',NEW.identity_id,'revision_id',NEW.revision_id,'revision_digest',revision_digest,
  'material_intent',NEW.material_intent,'base_item_id',NEW.base_item_id
 )::text,'UTF8')),'hex');
 RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION private.c33_craft_intent_guard_research() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER c33_craft_intent_row_guard BEFORE INSERT OR UPDATE OR DELETE ON private.c33_craft_intent_research
 FOR EACH ROW EXECUTE FUNCTION private.c33_craft_intent_guard_research();
CREATE TRIGGER c33_craft_intent_truncate_guard BEFORE TRUNCATE ON private.c33_craft_intent_research
 FOR EACH STATEMENT EXECUTE FUNCTION private.c33_craft_intent_guard_research();
-- Read only: recheck selected character, requester, current permission and explicit knowledge.
-- GM/coeditor receipt access is not invented here; even they cannot read another actor's intent.
CREATE FUNCTION public.c33_get_craft_intent_research_v1(p_plan_id uuid,p_character_id uuid,p_request_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
WITH owned AS MATERIALIZED (
 SELECT p.*,r.content_digest
 FROM private.c33_craft_intent_research p
 JOIN private.c33_recipe_revision_research r USING(identity_id,revision_id)
 WHERE p.plan_id=p_plan_id AND p.crafter_id=p_character_id
 AND p.actor_id=auth.uid() AND auth.uid() IS NOT NULL
 AND coalesce(auth.jwt()->>'is_anonymous','false')<>'true'
 AND p_request_id IS NOT NULL
), checked AS MATERIALIZED (
 SELECT p.*,public.c33_get_recipe_revision_research_v1(
  p.crafter_id,p.profession,p.identity_id,p_request_id,p.revision_id,p.content_digest
 ) AS reference
 FROM owned p
)
SELECT jsonb_build_object(
 'plan_id',plan_id,'actor_id',actor_id,'original_request_id',request_id,'request_id',p_request_id,
 'crafter_id',crafter_id,'recipient_id',recipient_id,'profession',profession,
 'identity_id',identity_id,'revision_id',revision_id,'content_digest',content_digest,
 'intent_digest',intent_digest,'digest_encoding','pg17-jsonb-text-sha256-v1',
 'material_intent',material_intent,'base_item_id',base_item_id,'state',reference->>'state',
 'catalog_closed',false,'materials_validated',false,'can_submit',false,'can_attempt',false,'can_complete',false
) FROM checked WHERE reference IS NOT NULL;
$fn$;
REVOKE ALL ON FUNCTION public.c33_get_craft_intent_research_v1(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_get_craft_intent_research_v1(uuid,uuid,uuid) TO authenticated;
COMMIT;
