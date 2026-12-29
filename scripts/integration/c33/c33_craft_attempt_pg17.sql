-- RESEARCH ONLY: persisted attempt outcome parity against exact original client calculation.
-- Synthetic trusted-input specimen, NOT roll issuance, DC/material validation or a craft writer.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR to_regclass('private.npc_profile_test_admins') IS NULL
 OR to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') IS NULL
 OR to_regclass('private.c33_craft_intent_research') IS NULL
 OR to_regprocedure('public.c33_get_craft_intent_research_v1(uuid,uuid,uuid)') IS NULL
 OR md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure)) <> '97b5e6b059e6467e24c4283fe420c83e'
 THEN RAISE EXCEPTION 'C33 attempt research requires exact disposable intent fixture'; END IF;
END $guard$;
-- Integer-domain transcription of original CraftingWorkspace.resolveCraftAttemptBand.
-- Deliberately no coercion of null/blank input, no change to the original source.
CREATE FUNCTION private.c33_attempt_band_research(p_roll integer,p_dc integer)
RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path TO 'pg_catalog'
AS $fn$
 SELECT CASE WHEN p_roll<=1 THEN 'mishap'
 WHEN p_roll::bigint-p_dc::bigint>=10 THEN 'critical_success'
 WHEN p_roll::bigint-p_dc::bigint>=0 THEN 'success'
 WHEN p_roll::bigint-p_dc::bigint>=-4 THEN 'partial_success'
 ELSE 'failure' END;
$fn$;
REVOKE ALL ON FUNCTION private.c33_attempt_band_research(integer,integer) FROM PUBLIC,anon,authenticated;
-- Fixture inputs stand for independently validated roll/DC evidence, whose real sources are unresolved.
-- They are NOT provided by a signed request, client snapshot or an assumed GM policy.
CREATE TABLE private.c33_attempt_input_research(
 evidence_id uuid PRIMARY KEY,
 plan_id uuid NOT NULL REFERENCES private.c33_craft_intent_research(plan_id),
 intent_digest text NOT NULL CHECK(intent_digest ~ '^[0-9a-f]{64}$'),
 roll_total integer NOT NULL,
 dc integer NOT NULL,
 provenance text NOT NULL CHECK(provenance='synthetic-fixture-input')
);
CREATE TABLE private.c33_attempt_receipt_research(
 attempt_id uuid PRIMARY KEY,
 plan_id uuid NOT NULL REFERENCES private.c33_craft_intent_research(plan_id),
 evidence_id uuid NOT NULL UNIQUE REFERENCES private.c33_attempt_input_research(evidence_id),
 intent_digest text NOT NULL CHECK(intent_digest ~ '^[0-9a-f]{64}$'),
 roll_total integer NOT NULL,
 dc integer NOT NULL,
 result_tier text NOT NULL,
 receipt_digest text NOT NULL CHECK(receipt_digest ~ '^[0-9a-f]{64}$')
);
ALTER TABLE private.c33_attempt_input_research ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.c33_attempt_receipt_research ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.c33_attempt_input_research,private.c33_attempt_receipt_research FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.c33_attempt_guard_research()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'pg_catalog','private'
AS $fn$
DECLARE original_digest text; input private.c33_attempt_input_research%ROWTYPE;
BEGIN
 IF TG_OP<>'INSERT' THEN RAISE EXCEPTION 'Attempt research evidence and receipt immutable' USING ERRCODE='55000'; END IF;
 SELECT p.intent_digest INTO original_digest
 FROM private.c33_craft_intent_research p
 WHERE p.plan_id=NEW.plan_id;
 IF NOT FOUND OR original_digest IS DISTINCT FROM NEW.intent_digest THEN
  RAISE EXCEPTION 'Attempt intent mismatch' USING ERRCODE='23514';
 END IF;
 IF TG_TABLE_NAME='c33_attempt_input_research' THEN RETURN NEW; END IF;
 SELECT * INTO input FROM private.c33_attempt_input_research e WHERE e.evidence_id=NEW.evidence_id;
 IF NOT FOUND OR input.plan_id IS DISTINCT FROM NEW.plan_id OR input.intent_digest IS DISTINCT FROM original_digest THEN
  RAISE EXCEPTION 'Attempt evidence mismatch' USING ERRCODE='23514';
 END IF;
 -- Only fixture evidence supplies these inputs; caller fields are overwritten.
 NEW.roll_total:=input.roll_total;
 NEW.dc:=input.dc;
 NEW.result_tier:=private.c33_attempt_band_research(input.roll_total,input.dc);
 NEW.receipt_digest:=encode(sha256(convert_to(jsonb_build_object(
  'version',1,'attempt_id',NEW.attempt_id,'plan_id',NEW.plan_id,'evidence_id',NEW.evidence_id,
  'intent_digest',original_digest,'roll_total',NEW.roll_total,'dc',NEW.dc,'result_tier',NEW.result_tier,
  'provenance',input.provenance)::text,'UTF8')),'hex');
 RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION private.c33_attempt_guard_research() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER c33_attempt_input_rows BEFORE INSERT OR UPDATE OR DELETE ON private.c33_attempt_input_research
 FOR EACH ROW EXECUTE FUNCTION private.c33_attempt_guard_research();
CREATE TRIGGER c33_attempt_input_truncate BEFORE TRUNCATE ON private.c33_attempt_input_research
 FOR EACH STATEMENT EXECUTE FUNCTION private.c33_attempt_guard_research();
CREATE TRIGGER c33_attempt_receipt_rows BEFORE INSERT OR UPDATE OR DELETE ON private.c33_attempt_receipt_research
 FOR EACH ROW EXECUTE FUNCTION private.c33_attempt_guard_research();
CREATE TRIGGER c33_attempt_receipt_truncate BEFORE TRUNCATE ON private.c33_attempt_receipt_research
 FOR EACH STATEMENT EXECUTE FUNCTION private.c33_attempt_guard_research();
-- Exact attempt ID required. No latest-attempt fallback, no completion grant.
CREATE FUNCTION public.c33_get_craft_attempt_research_v1(
 p_plan_id uuid,p_attempt_id uuid,p_character_id uuid,p_request_id uuid
) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','private','auth'
AS $fn$
WITH permitted AS MATERIALIZED (
 SELECT public.c33_get_craft_intent_research_v1(p_plan_id,p_character_id,p_request_id) AS intent
)
SELECT jsonb_build_object(
 'actor_id',auth.uid(),'request_id',p_request_id,'character_id',p_character_id,
 'plan_id',a.plan_id,'attempt_id',a.attempt_id,'evidence_id',a.evidence_id,
 'identity_id',p.intent->'identity_id','revision_id',p.intent->'revision_id',
 'intent_digest',a.intent_digest,'receipt_digest',a.receipt_digest,
 'roll_total',a.roll_total,'dc',a.dc,'result_tier',a.result_tier,
 'state',p.intent->>'state','provenance','synthetic-fixture-input',
 'source_roll_validated',false,'source_dc_validated',false,'materials_validated',false,
 'catalog_closed',false,'can_submit',false,'can_attempt',false,'can_complete',false
) FROM permitted p JOIN private.c33_attempt_receipt_research a ON a.plan_id=p_plan_id
 AND a.attempt_id=p_attempt_id AND a.intent_digest=p.intent->>'intent_digest'
 WHERE p.intent IS NOT NULL;
$fn$;
REVOKE ALL ON FUNCTION public.c33_get_craft_attempt_research_v1(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.c33_get_craft_attempt_research_v1(uuid,uuid,uuid,uuid) TO authenticated;
COMMIT;
