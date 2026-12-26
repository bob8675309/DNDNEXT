-- DISPOSABLE PG16/17 RESEARCH ONLY; never install in DNDNext.
-- The historical public functions remain unchanged. The test role sees only
-- these explicitly allowlisted private wrappers. This is not a product ACL.
DO $$ BEGIN
 IF current_database() <> 'p13_tc1_admission_sandbox' OR
    current_setting('tc1.disposable', true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC1 fixture sandbox required'; END IF;
END $$;

CREATE TABLE private.tc1_fixture_admins (id uuid PRIMARY KEY);
INSERT INTO private.tc1_fixture_admins VALUES (public.fixture_uuid(900)), (public.fixture_uuid(901));
-- Mock claims only: SQL clients can set these GUCs. Not genuine JWT evidence.
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 SELECT nullif(current_setting('tc1.uid',true),'')::uuid
$$;
CREATE OR REPLACE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$
 SELECT coalesce(nullif(current_setting('tc1.role',true),''),'authenticated')
$$;
CREATE OR REPLACE FUNCTION public.is_admin(p_uid uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT EXISTS (SELECT 1 FROM private.tc1_fixture_admins WHERE id=p_uid)
$$;
CREATE ROLE tc1_fixture_caller NOLOGIN;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA public, private FROM PUBLIC, tc1_fixture_caller;
REVOKE EXECUTE ON FUNCTION public.admin_start_encounter_v1(uuid),
 public.admin_set_encounter_status_v1(uuid,text),
 public.admin_add_encounter_participant_v1(uuid,uuid,text,integer,integer,uuid,jsonb),
 public.admin_remove_encounter_participant_v1(uuid),
 public.admin_update_encounter_participant_staging_v1(uuid,integer,integer,text,uuid,numeric,numeric,boolean,jsonb)
 FROM PUBLIC, tc1_fixture_caller;

CREATE FUNCTION private.tc1_fixture_require_admin() RETURNS void
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
 IF current_setting('transaction_isolation') <> 'read committed' THEN
  RAISE EXCEPTION 'TC1_REQUIRES_READ_COMMITTED' USING ERRCODE='25001';
 END IF;
 IF auth.role() <> 'authenticated' OR auth.uid() IS NULL THEN
  RAISE EXCEPTION 'TC1_ADMIN_REQUIRED' USING ERRCODE='42501';
 END IF;
 PERFORM 1 FROM private.tc1_fixture_admins WHERE id=auth.uid() FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC1_ADMIN_REQUIRED' USING ERRCODE='42501'; END IF;
END $$;

-- Prefix for cooperating Start/Resume/status writers only. E -> sorted C -> P
-- (the original Start acquires P). Other combat/resource writers are NOT
-- converted; this is not evidence of a global lock order.
CREATE FUNCTION private.tc1_fixture_admission(p_e uuid, p_enter_active boolean)
RETURNS void LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
DECLARE c uuid;
BEGIN
 PERFORM private.tc1_fixture_require_admin();
 PERFORM 1 FROM public.encounters WHERE id=p_e FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC1_ENCOUNTER_NOT_FOUND' USING ERRCODE='P0002'; END IF;
 FOR c IN SELECT DISTINCT character_id FROM public.encounter_participants
          WHERE encounter_id=p_e AND character_id IS NOT NULL ORDER BY character_id LOOP
  PERFORM 1 FROM public.characters WHERE id=c FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TC1_MISSING_CHARACTER' USING ERRCODE='23503'; END IF;
 END LOOP;
 -- A separate statement after any C lock wait observes committed winners at RC.
 IF p_enter_active AND EXISTS (
    SELECT 1 FROM public.encounter_participants mine
    JOIN public.encounter_participants other_part ON other_part.character_id=mine.character_id
    JOIN public.encounters other_enc ON other_enc.id=other_part.encounter_id
    WHERE mine.encounter_id=p_e AND mine.character_id IS NOT NULL
      AND other_enc.id<>p_e AND other_enc.status='active'
 ) THEN RAISE EXCEPTION 'TC1_CONFLICT' USING ERRCODE='23505'; END IF;
END $$;

CREATE FUNCTION private.tc1_fixture_start(p_e uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM private.tc1_fixture_admission(p_e,true);
 RETURN public.admin_start_encounter_v1(p_e);
END $$;
CREATE FUNCTION private.tc1_fixture_status(p_e uuid,p_status text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM private.tc1_fixture_admission(p_e,p_status='active');
 PERFORM public.admin_set_encounter_status_v1(p_e,p_status);
END $$;

-- The original add/remove/staging functions forbid active roster edits.
-- Preserve that lifecycle rule, including NULL-id token semantics in admission.
-- Add already locks E. Remove/stage originally lock P before E; discover E,
-- lock it first, then verify membership still matches before invoking original.
CREATE FUNCTION private.tc1_fixture_add(p_e uuid,p_c uuid,p_q integer,p_r integer) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM private.tc1_fixture_require_admin();
 RETURN public.admin_add_encounter_participant_v1(p_e,p_c,'players',p_q,p_r,NULL,'{}'::jsonb);
END $$;
CREATE FUNCTION private.tc1_fixture_participant_prefix(p_p uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
DECLARE e uuid;
BEGIN
 PERFORM private.tc1_fixture_require_admin();
 SELECT encounter_id INTO e FROM public.encounter_participants WHERE id=p_p;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC1_PARTICIPANT_NOT_FOUND' USING ERRCODE='P0002'; END IF;
 PERFORM 1 FROM public.encounters WHERE id=e FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC1_ENCOUNTER_NOT_FOUND' USING ERRCODE='P0002'; END IF;
 PERFORM 1 FROM public.encounter_participants WHERE id=p_p AND encounter_id=e;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC1_STALE_PARTICIPANT' USING ERRCODE='P0002'; END IF;
END $$;
CREATE FUNCTION private.tc1_fixture_remove(p_p uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM private.tc1_fixture_participant_prefix(p_p);
 PERFORM public.admin_remove_encounter_participant_v1(p_p);
END $$;
CREATE FUNCTION private.tc1_fixture_stage(p_p uuid,p_q integer,p_r integer,p_init numeric) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM private.tc1_fixture_participant_prefix(p_p);
 PERFORM public.admin_update_encounter_participant_staging_v1(p_participant_id=>p_p,p_q=>p_q,p_r=>p_r,p_initiative=>p_init);
END $$;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC,tc1_fixture_caller;
GRANT USAGE ON SCHEMA private TO tc1_fixture_caller;
GRANT EXECUTE ON FUNCTION private.tc1_fixture_start(uuid),private.tc1_fixture_status(uuid,text),
 private.tc1_fixture_add(uuid,uuid,integer,integer),private.tc1_fixture_remove(uuid),
 private.tc1_fixture_stage(uuid,integer,integer,numeric) TO tc1_fixture_caller;
