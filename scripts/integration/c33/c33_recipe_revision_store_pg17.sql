-- RESEARCH ONLY. Immutable PostgreSQL revision records over the disposable PC reference fixture.
-- Not a migration, source-authoritative full catalog, publish endpoint, or craft writer.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regclass('private.npc_profile_test_admins') IS NULL
 OR to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') IS NULL
 OR to_regclass('private.c33_pc_recipe_knowledge_research') IS NULL
 OR to_regprocedure('public.c33_get_pc_recipe_knowledge_research_v1(uuid,text,uuid)') IS NULL
 OR md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure)) <> '97b5e6b059e6467e24c4283fe420c83e'
 THEN RAISE EXCEPTION 'C33 revision store requires exact disposable PC knowledge fixture'; END IF;
END $guard$;
CREATE TABLE private.c33_recipe_revision_research(
 identity_id uuid NOT NULL REFERENCES private.c33_pc_recipe_identity_research(identity_id),
 revision_id uuid NOT NULL,
 definition jsonb NOT NULL CHECK(jsonb_typeof(definition)='object'),
 content_digest text NOT NULL CHECK(content_digest ~ '^[0-9a-f]{64}$'),
 PRIMARY KEY(identity_id,revision_id)
);
CREATE TABLE private.c33_recipe_active_revision_research(
 identity_id uuid PRIMARY KEY,
 revision_id uuid NOT NULL,
 FOREIGN KEY(identity_id,revision_id) REFERENCES private.c33_recipe_revision_research(identity_id,revision_id)
);
ALTER TABLE private.c33_recipe_revision_research ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.c33_recipe_active_revision_research ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.c33_recipe_revision_research,private.c33_recipe_active_revision_research FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.c33_recipe_revision_guard_research()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'pg_catalog','private'
AS $fn$
BEGIN
 IF TG_OP <> 'INSERT' THEN
  RAISE EXCEPTION 'Recipe revision is immutable' USING ERRCODE='55000';
 END IF;
 IF NOT EXISTS(
  SELECT 1 FROM private.c33_pc_recipe_identity_research i
  JOIN private.c33_recipe_reference_catalog r ON r.legacy_key=i.recipe_key AND r.profession=i.profession
  WHERE i.identity_id=NEW.identity_id AND r.canonical_key=i.recipe_key
  AND ((i.source_kind='db' AND i.source_id='public.recipes' AND r.classification='db-reference')
    OR (i.source_kind='generated' AND r.classification='generated-reference'))
 ) THEN RAISE EXCEPTION 'Unresolved recipe reference' USING ERRCODE='23514'; END IF;
 -- Explicit encoding contract: PostgreSQL17 jsonb text encoded UTF-8, NOT JS/JCS equivalence.
 NEW.content_digest := encode(sha256(convert_to(NEW.definition::text,'UTF8')),'hex');
 RETURN NEW;
END
$fn$;
REVOKE ALL ON FUNCTION private.c33_recipe_revision_guard_research() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER c33_recipe_revision_row_guard
 BEFORE INSERT OR UPDATE OR DELETE ON private.c33_recipe_revision_research
 FOR EACH ROW EXECUTE FUNCTION private.c33_recipe_revision_guard_research();
CREATE TRIGGER c33_recipe_revision_truncate_guard
 BEFORE TRUNCATE ON private.c33_recipe_revision_research
 FOR EACH STATEMENT EXECUTE FUNCTION private.c33_recipe_revision_guard_research();
-- Only a scoped reference is returned. Neither the client nor a signed GM can publish or write.
CREATE FUNCTION public.c33_get_recipe_revision_research_v1(
 p_character_id uuid,p_profession text,p_identity_id uuid,p_request_id uuid,
 p_revision_id uuid,p_content_digest text
) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
WITH knowledge AS MATERIALIZED (
 SELECT public.c33_get_pc_recipe_knowledge_research_v1(p_character_id,p_profession,p_request_id) AS receipt
), permitted AS MATERIALIZED (
 SELECT receipt FROM knowledge WHERE receipt IS NOT NULL
 AND EXISTS(SELECT 1 FROM jsonb_array_elements(receipt->'knowledge') AS j
            WHERE j->>'identity_id'=p_identity_id::text)
), candidate AS (
 SELECT a.revision_id AS active_id,r.revision_id,r.content_digest,r.definition
 FROM permitted p
 LEFT JOIN private.c33_recipe_active_revision_research a ON a.identity_id=p_identity_id
 LEFT JOIN private.c33_recipe_revision_research r ON r.identity_id=p_identity_id
  AND r.revision_id=coalesce(p_revision_id,a.revision_id)
), evaluated AS (
 SELECT *,CASE
  WHEN (p_revision_id IS NULL)<>(p_content_digest IS NULL) THEN 'incomplete-receipt'
  WHEN p_revision_id IS NOT NULL AND (revision_id IS NULL OR content_digest IS DISTINCT FROM p_content_digest) THEN 'revision-mismatch'
  WHEN active_id IS NULL THEN 'no-active-revision'
  WHEN revision_id<>active_id THEN 'prior-revision-review'
  ELSE 'current-revision-reference' END AS state
 FROM candidate
)
SELECT jsonb_build_object(
 'actor_id',auth.uid(),'character_id',p_character_id,'profession',p_profession,
 'identity_id',p_identity_id,'request_id',p_request_id,'state',state,
 'digest_encoding','pg17-jsonb-text-sha256-v1',
 'revision_id',CASE WHEN state IN ('current-revision-reference','prior-revision-review') THEN revision_id END,
 'content_digest',CASE WHEN state IN ('current-revision-reference','prior-revision-review') THEN content_digest END,
 'definition',CASE WHEN state IN ('current-revision-reference','prior-revision-review') THEN definition END,
 'catalog_closed',false,'can_submit',false,'can_complete',false
) FROM evaluated;
$fn$;
REVOKE ALL ON FUNCTION public.c33_get_recipe_revision_research_v1(uuid,text,uuid,uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_get_recipe_revision_research_v1(uuid,text,uuid,uuid,uuid,text) TO authenticated;
COMMIT;
