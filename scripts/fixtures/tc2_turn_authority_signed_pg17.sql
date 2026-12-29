-- Disposable P1.3 signed lineage only; NOT a production migration.
DO $$ BEGIN
 IF current_database()<>'postgres' OR current_setting('server_version_num')::int<170000
 OR current_setting('tc2.signed_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 signed scratch only'; END IF;
END $$;
CREATE TABLE private.tc2_turn_research(
 encounter_id uuid PRIMARY KEY, epoch bigint NOT NULL DEFAULT 1,
 duration_seconds integer CHECK(duration_seconds>0),
 deadline timestamptz, acted boolean NOT NULL DEFAULT false
);
CREATE TABLE private.tc2_misses_research(
 participant_id uuid PRIMARY KEY, misses integer NOT NULL DEFAULT 0,
 takeover_pending boolean NOT NULL DEFAULT false
);
CREATE TABLE private.tc2_eligible_research(encounter_id uuid,user_id uuid,PRIMARY KEY(encounter_id,user_id));
CREATE TABLE private.tc2_intervention_research(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), encounter_id uuid NOT NULL,
 participant_id uuid NOT NULL, gm_id uuid NOT NULL, old_controller uuid, new_controller uuid NOT NULL,
 at timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- No client-supplied clock or acted flag. Scope to fixture-listed encounters.
-- Actual meaningful-action receipt integration is still an explicit gate.
CREATE FUNCTION public.tc2_finish_turn_research_v1(p_actor uuid,p_epoch bigint,p_reason text,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e public.encounters%rowtype; p public.encounter_participants%rowtype;
 t private.tc2_turn_research%rowtype; v_eid uuid; g jsonb; v_result jsonb; actual jsonb;
 missed boolean; next_id uuid; next_pending boolean; n integer;
BEGIN
 IF auth.role()<>'authenticated' OR auth.uid() IS NULL OR p_request IS NULL OR p_epoch IS NULL
 OR p_reason IS NULL OR p_reason NOT IN ('manual','timeout') THEN RAISE EXCEPTION 'TC2 invalid turn request'; END IF;
 SELECT encounter_id INTO v_eid FROM public.encounter_participants WHERE id=p_actor;
 SELECT * INTO e FROM public.encounters WHERE id=v_eid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 encounter missing'; END IF;
 PERFORM id FROM public.encounter_participants WHERE encounter_id=v_eid ORDER BY id FOR UPDATE;
 SELECT * INTO p FROM public.encounter_participants WHERE id=p_actor AND encounter_id=v_eid;
 SELECT * INTO t FROM private.tc2_turn_research WHERE encounter_id=v_eid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 timer scope required'; END IF;
 IF NOT public.is_admin(auth.uid()) AND (p_reason='timeout' OR p.controller_user_id IS DISTINCT FROM auth.uid())
 THEN RAISE EXCEPTION 'TC2 controller or GM required' USING ERRCODE='42501'; END IF;
 g:=private.p13_guard_enter_v1(p_request,p_actor,NULL,'end_turn',
   jsonb_build_object('family','end_turn','version','tc2-research-v1','turnEpoch',p_epoch,'reason',p_reason));
 IF g->>'kind'='replay' THEN RETURN g->'result'; END IF;
 IF t.epoch<>p_epoch OR e.status<>'active' OR e.active_participant_id IS DISTINCT FROM p_actor
 THEN RAISE EXCEPTION 'TC2 stale or inactive turn'; END IF;
 IF EXISTS(SELECT 1 FROM private.tc2_misses_research WHERE participant_id=p_actor AND takeover_pending)
 THEN RAISE EXCEPTION 'TC2 GM decision pending'; END IF;
 IF EXISTS(SELECT 1 FROM public.encounter_reaction_windows WHERE encounter_id=e.id AND status='pending')
 THEN RAISE EXCEPTION 'TC2 reaction pending'; END IF;
 IF p_reason='timeout' AND (t.duration_seconds IS NULL OR t.deadline IS NULL OR t.deadline>clock_timestamp())
 THEN RAISE EXCEPTION 'TC2 deadline not elapsed'; END IF;
 IF p_reason='manual' AND t.deadline IS NOT NULL AND t.deadline<=clock_timestamp()
 THEN RAISE EXCEPTION 'TC2 turn expired'; END IF;
 missed:=p_reason='timeout' AND NOT t.acted AND p.controller_user_id IS NOT NULL
   AND NOT public.is_admin(p.controller_user_id);
 INSERT INTO private.tc2_misses_research(participant_id,misses,takeover_pending)
 VALUES(p_actor,CASE WHEN missed THEN 1 ELSE 0 END,false)
 ON CONFLICT(participant_id) DO UPDATE SET
 misses=CASE WHEN missed THEN private.tc2_misses_research.misses+1 ELSE 0 END,
 takeover_pending=(missed AND private.tc2_misses_research.misses+1>=2)
 RETURNING misses INTO n;
 -- One source-exact End Turn, including duration/effect processing.
 actual:=public.encounter_end_turn_v1(p_actor,p_request);
 next_id:=(actual->>'nextParticipantId')::uuid;
 IF next_id IS NULL THEN RAISE EXCEPTION 'TC2 original turn continuation missing'; END IF;
 next_pending:=EXISTS(SELECT 1 FROM private.tc2_misses_research WHERE participant_id=next_id AND takeover_pending);
 UPDATE private.tc2_turn_research SET epoch=t.epoch+1,acted=false,
 deadline=CASE WHEN t.duration_seconds IS NULL OR next_pending THEN NULL
 ELSE clock_timestamp()+make_interval(secs=>t.duration_seconds) END WHERE encounter_id=e.id;
 -- Safe narrow response: do not return another hidden participant ID.
 v_result:=jsonb_build_object('epoch',t.epoch+1,'round',(actual->>'round')::integer,
 'turnIndex',(actual->>'turnIndex')::integer,'missed',missed,'misses',n);
 UPDATE private.p13_guarded_commands SET result=v_result WHERE request_id=p_request;
 RETURN v_result;
END $$;
-- Explicit GM-only choice; encounter eligibility is a fixture-specific list.
-- Changes only encounter controller, never permanent character permissions.
CREATE FUNCTION public.tc2_intervene_research_v1(p_actor uuid,p_controller uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e public.encounters%rowtype; p public.encounter_participants%rowtype; v_eid uuid;
BEGIN
 IF auth.role()<>'authenticated' OR auth.uid() IS NULL OR NOT public.is_admin(auth.uid())
 THEN RAISE EXCEPTION 'TC2 GM required' USING ERRCODE='42501'; END IF;
 SELECT encounter_id INTO v_eid FROM public.encounter_participants WHERE id=p_actor;
 SELECT * INTO e FROM public.encounters WHERE id=v_eid FOR UPDATE;
 SELECT * INTO p FROM public.encounter_participants WHERE id=p_actor AND encounter_id=v_eid FOR UPDATE;
 IF e.status<>'active' OR NOT EXISTS(SELECT 1 FROM private.tc2_turn_research WHERE encounter_id=v_eid)
 OR NOT EXISTS(SELECT 1 FROM private.tc2_misses_research WHERE participant_id=p_actor AND takeover_pending)
 OR p_controller IS NULL OR NOT (p_controller=auth.uid() OR EXISTS(SELECT 1 FROM private.tc2_eligible_research
 WHERE encounter_id=v_eid AND user_id=p_controller))
 THEN RAISE EXCEPTION 'TC2 invalid intervention'; END IF;
 UPDATE public.encounter_participants SET controller_user_id=p_controller WHERE id=p_actor;
 UPDATE private.tc2_misses_research SET misses=0,takeover_pending=false WHERE participant_id=p_actor;
 INSERT INTO private.tc2_intervention_research(encounter_id,participant_id,gm_id,old_controller,new_controller)
 VALUES(v_eid,p_actor,auth.uid(),p.controller_user_id,p_controller);
 IF e.active_participant_id=p_actor THEN UPDATE private.tc2_turn_research
 SET deadline=CASE WHEN duration_seconds IS NULL THEN NULL ELSE clock_timestamp()+make_interval(secs=>duration_seconds) END
 WHERE encounter_id=v_eid; END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid),
 public.tc2_intervene_research_v1(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid),
 public.tc2_intervene_research_v1(uuid,uuid) TO authenticated;
NOTIFY pgrst,'reload schema';
