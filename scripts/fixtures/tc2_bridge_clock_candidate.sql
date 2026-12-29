-- Disposable source-backed lifecycle research only; never hosted SQL.
DO $$ BEGIN
 IF current_database()<>'p13_tc2_bridge_sandbox'
 OR current_setting('tc2.bridge_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 bridge clock scratch DB required'; END IF;
END $$;
-- Signed reconcile reads the pending-window relation. In this reduced bridge
-- database the existing synthetic reaction marker is the sole source.
CREATE VIEW public.encounter_reaction_windows AS
 SELECT id AS encounter_id,'pending'::text AS status
 FROM public.encounters WHERE tc2_reaction_pending;

-- Compose the established bridge lock (E -> sorted C) with P and T.
-- Only cooperating scratch paths: not a complete writer or lock graph.
CREATE FUNCTION private.tc2_bridge_clock_lock(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 PERFORM private.tc2_lock(p_e);
 PERFORM id FROM public.encounter_participants WHERE encounter_id=p_e ORDER BY id FOR UPDATE;
 PERFORM encounter_id FROM private.tc2_turn_research WHERE encounter_id=p_e FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 bridge clock scope required'; END IF;
END $$;

CREATE FUNCTION private.tc2_bridge_clock_start(p_e uuid,p_seconds integer) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 IF p_seconds IS NOT NULL AND p_seconds<=0 THEN RAISE EXCEPTION 'TC2 bridge clock invalid duration'; END IF;
 PERFORM private.tc2_lock(p_e);
 PERFORM id FROM public.encounter_participants WHERE encounter_id=p_e ORDER BY id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM private.tc2_turn_research WHERE encounter_id=p_e)
 THEN RAISE EXCEPTION 'TC2 bridge clock already initialized'; END IF;
 PERFORM private.tc2_bridge_start(p_e);
 INSERT INTO private.tc2_turn_research(encounter_id,duration_seconds,deadline)
 VALUES(p_e,p_seconds,CASE WHEN p_seconds IS NULL THEN NULL ELSE clock_timestamp()+make_interval(secs=>p_seconds) END);
END $$;

CREATE FUNCTION private.tc2_bridge_clock_pause(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 PERFORM private.tc2_bridge_clock_lock(p_e);
 PERFORM private.tc2_pause(p_e);
 PERFORM private.tc2_clock_reconcile_research(p_e);
END $$;

-- The earlier bridge blocked every pending-reaction resume. In this scratch
-- composition only, allow an unchanged valid current actor to resume ACTIVE
-- while W is pending; the exact signed clock remains held. Deferred cursor
-- and no-eligible checks, reservation and pool parity remain intact.
DO $patch$
DECLARE src text:=pg_get_functiondef('private.tc2_bridge_resume(uuid)'::regprocedure);
 anchor text:='OR e.tc2_resolution OR e.tc2_reaction_pending';
BEGIN
 IF position(anchor IN src)=0 THEN RAISE EXCEPTION 'TC2 bridge resume anchor drift'; END IF;
 EXECUTE replace(src,anchor,'OR e.tc2_resolution OR (e.tc2_reaction_pending AND (e.tc2_next_id IS NOT NULL OR e.active_participant_id IS NULL))');
END $patch$;
CREATE FUNCTION private.tc2_bridge_clock_resume(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 PERFORM private.tc2_bridge_clock_lock(p_e);
 PERFORM private.tc2_bridge_resume(p_e);
 PERFORM private.tc2_clock_reconcile_research(p_e);
END $$;

CREATE FUNCTION private.tc2_bridge_clock_remove(p_e uuid,p_p uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE before_e public.encounters%rowtype; after_e public.encounters%rowtype;
BEGIN
 PERFORM private.tc2_bridge_clock_lock(p_e);
 SELECT * INTO before_e FROM public.encounters WHERE id=p_e;
 PERFORM private.tc2_remove(p_e,p_p);
 SELECT * INTO after_e FROM public.encounters WHERE id=p_e;
 -- A removed current/deferred actor's budget cannot transfer to successor.
 -- Non-current removal preserves epoch, receipt flag and remaining time.
 IF coalesce(before_e.tc2_next_id,before_e.active_participant_id)=p_p
 OR (after_e.tc2_resolution AND NOT before_e.tc2_resolution) THEN
  UPDATE private.tc2_turn_research SET epoch=epoch+1,acted=false,deadline=NULL,
   held_remaining_ms=CASE WHEN duration_seconds IS NULL OR after_e.tc2_resolution THEN NULL
    ELSE duration_seconds::bigint*1000 END WHERE encounter_id=p_e;
 END IF;
END $$;

CREATE FUNCTION private.tc2_bridge_clock_finish(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 PERFORM private.tc2_bridge_clock_lock(p_e);
 PERFORM private.tc2_finish(p_e);
 UPDATE private.tc2_turn_research SET epoch=epoch+1,acted=false,deadline=NULL,held_remaining_ms=NULL
 WHERE encounter_id=p_e;
END $$;
REVOKE ALL ON FUNCTION private.tc2_bridge_clock_lock(uuid),private.tc2_bridge_clock_start(uuid,integer),
 private.tc2_bridge_clock_pause(uuid),private.tc2_bridge_clock_resume(uuid),
 private.tc2_bridge_clock_remove(uuid,uuid),private.tc2_bridge_clock_finish(uuid)
 FROM PUBLIC,anon,authenticated;
