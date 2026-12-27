-- Disposable signed clock composition, loaded AFTER the prior TC2 signed test.
DO $$ BEGIN
 IF current_database()<>'postgres' OR current_setting('server_version_num')::int<170000
 OR current_setting('tc2.signed_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 signed scratch only'; END IF;
END $$;
ALTER TABLE private.tc2_turn_research ADD COLUMN held_remaining_ms bigint CHECK(held_remaining_ms>=0);

-- E -> P -> T; only cooperating fixture commands invoke this clock.
-- Capture remaining time at the first hold, keep it through nested holds.
CREATE FUNCTION private.tc2_clock_reconcile_research(p_e uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog,public,private AS $$
DECLARE e public.encounters%rowtype; t private.tc2_turn_research%rowtype; v_hold boolean; v_now timestamptz;
BEGIN
 SELECT * INTO e FROM public.encounters WHERE id=p_e FOR UPDATE;
 SELECT * INTO t FROM private.tc2_turn_research WHERE encounter_id=p_e FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 clock scope required'; END IF;
 v_now:=clock_timestamp();
 v_hold:=e.status='paused' OR EXISTS(SELECT 1 FROM public.encounter_reaction_windows
  WHERE encounter_id=p_e AND status='pending');
 IF t.duration_seconds IS NULL THEN RETURN; END IF;
 IF v_hold AND t.deadline IS NOT NULL THEN
  UPDATE private.tc2_turn_research SET
   held_remaining_ms=greatest(0,floor(extract(epoch FROM (t.deadline-v_now))*1000)::bigint),
   deadline=NULL WHERE encounter_id=p_e;
 ELSIF NOT v_hold AND t.held_remaining_ms IS NOT NULL THEN
  UPDATE private.tc2_turn_research SET
   deadline=v_now+make_interval(secs=>t.held_remaining_ms::double precision/1000),
   held_remaining_ms=NULL WHERE encounter_id=p_e;
 END IF;
END $$;

CREATE FUNCTION private.tc2_clock_scope_research(p_actor uuid) RETURNS uuid
LANGUAGE plpgsql SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; p public.encounter_participants%rowtype;
BEGIN
 IF auth.role()<>'authenticated' OR auth.uid() IS NULL THEN RAISE EXCEPTION 'TC2 controller required'; END IF;
 SELECT encounter_id INTO e FROM public.encounter_participants WHERE id=p_actor;
 PERFORM id FROM public.encounters WHERE id=e FOR UPDATE;
 PERFORM id FROM public.encounter_participants WHERE encounter_id=e ORDER BY id FOR UPDATE;
 SELECT * INTO p FROM public.encounter_participants WHERE id=p_actor AND encounter_id=e;
 IF NOT FOUND OR (NOT public.is_admin(auth.uid()) AND p.controller_user_id IS DISTINCT FROM auth.uid())
 THEN RAISE EXCEPTION 'TC2 controller required' USING ERRCODE='42501'; END IF;
 PERFORM encounter_id FROM private.tc2_turn_research WHERE encounter_id=e FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 clock scope required'; END IF;
 RETURN e;
END $$;
CREATE FUNCTION private.tc2_clock_ready_research(p_e uuid,p_actor uuid,p_epoch bigint) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog,public,private AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.encounters e JOIN private.tc2_turn_research t ON t.encounter_id=e.id
 WHERE e.id=p_e AND e.active_participant_id=p_actor AND e.status='active' AND t.epoch=p_epoch
 AND t.held_remaining_ms IS NULL AND (t.duration_seconds IS NULL OR t.deadline>clock_timestamp()))
 OR EXISTS(SELECT 1 FROM public.encounter_reaction_windows WHERE encounter_id=p_e AND status='pending')
 OR EXISTS(SELECT 1 FROM private.tc2_misses_research WHERE participant_id=p_actor AND takeover_pending)
 THEN RAISE EXCEPTION 'TC2 clock held, expired, or stale'; END IF;
END $$;

CREATE FUNCTION public.tc2_clock_core_research_v1(p_actor uuid,p_epoch bigint,p_action text,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; g jsonb; v_result jsonb;
BEGIN
 IF p_epoch IS NULL OR p_request IS NULL OR p_action IS NULL OR p_action NOT IN ('dash','disengage','dodge')
 THEN RAISE EXCEPTION 'TC2 invalid action'; END IF;
 e:=private.tc2_clock_scope_research(p_actor);
 g:=private.p13_guard_enter_v1(p_request,p_actor,NULL,'core_action',
 jsonb_build_object('family','core_action','version','tc2-clock-v1','turnEpoch',p_epoch,'action',p_action));
 IF g->>'kind'='replay' THEN RETURN g->'result'; END IF;
 PERFORM private.tc2_clock_ready_research(e,p_actor,p_epoch);
 v_result:=public.encounter_use_core_action_v1(p_actor,p_action,p_request);
 -- Only an accepted original command that actually consumed the action.
 IF v_result->>'actionAvailable' IS DISTINCT FROM 'false' THEN RAISE EXCEPTION 'TC2 action receipt invalid'; END IF;
 UPDATE private.tc2_turn_research SET acted=true WHERE encounter_id=e;
 UPDATE private.p13_guarded_commands SET result=v_result WHERE request_id=p_request;
 RETURN v_result;
END $$;

-- Preserve the existing P1.3 viewer projection, including on authorized replay.
-- Missing or moved-away reactor rows cannot establish current visibility.
CREATE FUNCTION private.tc2_clock_project_move_research(p_e uuid,p_result jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path=pg_catalog,public,private,auth AS $$
BEGIN
 IF coalesce((p_result->>'reactionRequired')::boolean,false) AND NOT EXISTS(
   SELECT 1 FROM public.encounter_participants p
   WHERE p.id=nullif(p_result->>'reactorParticipantId','')::uuid AND p.encounter_id=p_e)
 THEN RETURN jsonb_build_object('requestId',p_result->>'requestId','notice','Unknown Events'); END IF;
 RETURN private.p13_project_hidden_activity_v1('move',p_result);
END $$;

CREATE FUNCTION public.tc2_clock_move_research_v1(p_actor uuid,p_epoch bigint,p_path jsonb,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; g jsonb; v_result jsonb; step jsonb; before_ft integer; after_ft integer;
BEGIN
 IF p_epoch IS NULL OR p_request IS NULL OR p_path IS NULL OR jsonb_typeof(p_path)<>'array'
 OR jsonb_array_length(p_path)<1 OR jsonb_array_length(p_path)>30
 THEN RAISE EXCEPTION 'TC2 invalid path'; END IF;
 FOR step IN SELECT value FROM jsonb_array_elements(p_path) LOOP
  IF jsonb_typeof(step)<>'object' OR NOT (step ?& array['q','r'])
  OR (SELECT count(*) FROM jsonb_object_keys(step))<>2
  OR jsonb_typeof(step->'q')<>'number' OR jsonb_typeof(step->'r')<>'number'
  THEN RAISE EXCEPTION 'TC2 invalid path'; END IF;
  IF abs((step->>'q')::numeric)>100000 OR abs((step->>'r')::numeric)>100000
  OR (step->>'q')::numeric<>trunc((step->>'q')::numeric)
  OR (step->>'r')::numeric<>trunc((step->>'r')::numeric)
  THEN RAISE EXCEPTION 'TC2 invalid path'; END IF;
 END LOOP;
 e:=private.tc2_clock_scope_research(p_actor);
 g:=private.p13_guard_enter_v1(p_request,p_actor,NULL,'move',
 jsonb_build_object('family','move','version','tc2-clock-v1','turnEpoch',p_epoch,'path',p_path));
 IF g->>'kind'='replay' THEN RETURN private.tc2_clock_project_move_research(e,g->'result'); END IF;
 PERFORM private.tc2_clock_ready_research(e,p_actor,p_epoch);
 SELECT movement_spent_ft INTO before_ft FROM public.encounter_participants WHERE id=p_actor;
 v_result:=public.encounter_move_active_participant_v1(p_actor,p_path,p_request);
 SELECT movement_spent_ft INTO after_ft FROM public.encounter_participants WHERE id=p_actor;
 IF after_ft>before_ft THEN UPDATE private.tc2_turn_research SET acted=true WHERE encounter_id=e; END IF;
 PERFORM private.tc2_clock_reconcile_research(e);
 UPDATE private.p13_guarded_commands SET result=v_result WHERE request_id=p_request;
 RETURN private.tc2_clock_project_move_research(e,v_result);
END $$;

-- Use the already-signed P1.3 Pass path and actual reaction window authority.
-- Only current-epoch pass is in scope; no attack adapter or new grants.
CREATE FUNCTION public.tc2_clock_pass_research_v1(p_window uuid,p_epoch bigint,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE w public.encounter_reaction_windows%rowtype; e uuid; v_result jsonb;
BEGIN
 SELECT * INTO w FROM public.encounter_reaction_windows WHERE id=p_window;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 window missing'; END IF;
 e:=private.tc2_clock_scope_research(w.reactor_participant_id);
 SELECT * INTO w FROM public.encounter_reaction_windows WHERE id=p_window;
 IF NOT EXISTS(SELECT 1 FROM public.encounters a JOIN private.tc2_turn_research t ON t.encounter_id=a.id
 WHERE a.id=e AND a.status='active' AND t.epoch=p_epoch AND a.round=w.round
 AND a.turn_index=w.turn_index AND a.active_participant_id=w.mover_participant_id)
 THEN RAISE EXCEPTION 'TC2 stale or paused reaction'; END IF;
 v_result:=public.p13_candidate_reaction_v1(p_window,'pass',NULL,p_request);
 PERFORM private.tc2_clock_reconcile_research(e);
 RETURN v_result;
END $$;

-- Reduced fixture status transition only: real lifecycle/resource parity
-- remains a separate source-backed candidate, not installed in this DB.
CREATE FUNCTION public.tc2_clock_pause_research_v1(p_e uuid,p_epoch bigint,p_pause boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e public.encounters%rowtype;
BEGIN
 IF auth.role()<>'authenticated' OR auth.uid() IS NULL OR NOT public.is_admin(auth.uid())
 THEN RAISE EXCEPTION 'TC2 GM required'; END IF;
 SELECT * INTO e FROM public.encounters WHERE id=p_e FOR UPDATE;
 IF p_pause IS NULL OR NOT EXISTS(SELECT 1 FROM private.tc2_turn_research WHERE encounter_id=p_e AND epoch=p_epoch)
 OR NOT ((p_pause AND e.status='active') OR (NOT p_pause AND e.status='paused'))
 THEN RAISE EXCEPTION 'TC2 invalid pause transition'; END IF;
 UPDATE public.encounters SET status=CASE WHEN p_pause THEN 'paused' ELSE 'active' END,version=version+1 WHERE id=p_e;
 PERFORM private.tc2_clock_reconcile_research(p_e);
 RETURN true;
END $$;
-- Keep prior End Turn source and guard; add only fixture clock hold check
-- after the authenticated replay and pending-reaction checks.
DO $patch$
DECLARE src text:=pg_get_functiondef('public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid)'::regprocedure);
 anchor text:=' IF p_reason=''timeout'' AND (t.duration_seconds';
BEGIN
 IF position(anchor IN src)=0 THEN RAISE EXCEPTION 'TC2 finish anchor changed'; END IF;
 EXECUTE replace(src,anchor,' IF t.held_remaining_ms IS NOT NULL THEN RAISE EXCEPTION ''TC2 clock held''; END IF;'||chr(10)||anchor);
END $patch$;
REVOKE ALL ON FUNCTION private.tc2_clock_reconcile_research(uuid),private.tc2_clock_scope_research(uuid),
 private.tc2_clock_ready_research(uuid,uuid,bigint),private.tc2_clock_project_move_research(uuid,jsonb)
 FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.tc2_clock_core_research_v1(uuid,bigint,text,uuid),
 public.tc2_clock_move_research_v1(uuid,bigint,jsonb,uuid),public.tc2_clock_pass_research_v1(uuid,bigint,uuid),
 public.tc2_clock_pause_research_v1(uuid,bigint,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_clock_core_research_v1(uuid,bigint,text,uuid),
 public.tc2_clock_move_research_v1(uuid,bigint,jsonb,uuid),public.tc2_clock_pass_research_v1(uuid,bigint,uuid),
 public.tc2_clock_pause_research_v1(uuid,bigint,boolean) TO authenticated;
NOTIFY pgrst,'reload schema';
