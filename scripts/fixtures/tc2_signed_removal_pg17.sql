DO $$ BEGIN IF current_database()<>'postgres' OR current_setting('server_version_num')::int<170000 OR current_setting('tc2.signed_disposable',true) IS DISTINCT FROM 'yes' THEN RAISE EXCEPTION 'scratch only'; END IF; END $$;
-- Final disposable signed stage. Preserve original End Turn and derive a scoped copy.
CREATE TABLE private.tc2_removal_audit(
 encounter_id uuid, participant_id uuid, gm uuid NOT NULL, epoch bigint NOT NULL,
 removed_at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(encounter_id,participant_id));
REVOKE ALL ON private.tc2_removal_audit FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.tc2_signed_remove_v1(p_e uuid,p_p uuid,p_epoch bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS NULL OR public.is_admin(auth.uid()) IS NOT TRUE
 THEN RAISE EXCEPTION 'TC2 GM required'; END IF;
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=p_e)
 THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 PERFORM private.tc2_bridge_clock_lock(p_e);
 IF NOT EXISTS(SELECT FROM private.tc2_turn_research WHERE encounter_id=p_e AND epoch=p_epoch)
 THEN RAISE EXCEPTION 'TC2 stale removal'; END IF;
 IF EXISTS(SELECT FROM public.encounter_reaction_windows WHERE encounter_id=p_e AND status='pending')
 THEN RAISE EXCEPTION 'TC2 reaction pending'; END IF;
 PERFORM private.tc2_bridge_clock_remove(p_e,p_p);
 INSERT INTO private.tc2_removal_audit(encounter_id,participant_id,gm,epoch) VALUES(p_e,p_p,auth.uid(),p_epoch);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION private.tc2_remove(uuid,uuid),private.tc2_bridge_clock_remove(uuid,uuid),
 public.tc2_signed_remove_v1(uuid,uuid,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_remove_v1(uuid,uuid,bigint) TO authenticated;
DO $patch$
DECLARE src text; k text:='p.encounter_id=v_e.id and not p.is_defeated';
BEGIN
 src:=pg_get_functiondef('public.encounter_end_turn_v1(uuid,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,k))<>3 THEN RAISE EXCEPTION 'initiative source drift'; END IF;
 EXECUTE replace(replace(src,'FUNCTION public.encounter_end_turn_v1(','FUNCTION private.tc2_roster_end_v1('),k,k||' and not p.tc2_removed');
 src:=pg_get_functiondef('public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid)'::regprocedure);
 IF position('public.encounter_end_turn_v1(p_actor,p_request)' IN src)=0 THEN RAISE EXCEPTION 'finish drift'; END IF;
 EXECUTE replace(src,'public.encounter_end_turn_v1(p_actor,p_request)','private.tc2_roster_end_v1(p_actor,p_request)');
END $patch$;
REVOKE ALL ON FUNCTION private.tc2_roster_end_v1(uuid,uuid) FROM PUBLIC,anon,authenticated;
NOTIFY pgrst,'reload schema';

-- Final scratch stage only. Keep the original movement source intact.
DO $roster$
DECLARE src text; k text:='p.id<>v_participant.id and not p.is_defeated';
BEGIN
 src:=pg_get_functiondef('public.encounter_move_active_participant_v1(uuid,jsonb,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,k))<>3 THEN RAISE EXCEPTION 'movement source drift'; END IF;
 EXECUTE replace(replace(src,'FUNCTION public.encounter_move_active_participant_v1(','FUNCTION private.tc2_roster_move_v1('),k,k||' and not p.tc2_removed');
 src:=pg_get_functiondef('public.tc2_clock_move_research_v1(uuid,bigint,jsonb,uuid)'::regprocedure);
 k:='public.encounter_move_active_participant_v1(';
 IF position(k IN src)=0 THEN RAISE EXCEPTION 'move wrapper drift'; END IF;
 EXECUTE replace(src,k,'private.tc2_roster_move_v1(');
 src:=pg_get_functiondef('private.p13_guard_enter_v1(uuid,uuid,uuid,text,jsonb)'::regprocedure);
 IF position('IF v_actor.encounter_id IS DISTINCT' IN src)=0 OR position('IF NOT FOUND OR v_target.encounter_id IS DISTINCT' IN src)=0
 THEN RAISE EXCEPTION 'guard drift'; END IF;
 EXECUTE replace(replace(src,'IF v_actor.encounter_id IS DISTINCT','IF v_actor.tc2_removed OR v_actor.encounter_id IS DISTINCT'),
 'IF NOT FOUND OR v_target.encounter_id IS DISTINCT','IF NOT FOUND OR v_target.tc2_removed OR v_target.encounter_id IS DISTINCT');
 src:=pg_get_functiondef('private.tc2_clock_scope_research(uuid)'::regprocedure);
 k:='IF NOT FOUND OR (NOT public.is_admin(auth.uid())';
 IF position(k IN src)=0 THEN RAISE EXCEPTION 'scope drift'; END IF;
 EXECUTE replace(src,k,'IF NOT FOUND OR p.tc2_removed OR (NOT public.is_admin(auth.uid())');
 src:=pg_get_functiondef('private.tc2_clock_project_move_research(uuid,jsonb)'::regprocedure);
 k:='AND p.encounter_id=p_e';
 IF position(k IN src)=0 THEN RAISE EXCEPTION 'projection drift'; END IF;
 EXECUTE replace(src,k,k||' AND NOT p.tc2_removed');
END $roster$;
REVOKE ALL ON FUNCTION private.tc2_roster_move_v1(uuid,jsonb,uuid) FROM PUBLIC,anon,authenticated;

-- A deferred successor starts a new turn only on successful GM resume.
CREATE OR REPLACE FUNCTION private.tc2_bridge_clock_resume(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE successor uuid;
BEGIN
 PERFORM private.tc2_bridge_clock_lock(p_e);
 SELECT tc2_next_id INTO successor FROM public.encounters WHERE id=p_e;
 PERFORM private.tc2_bridge_resume(p_e);
 IF successor IS NOT NULL THEN
  UPDATE public.encounter_participants SET movement_spent_ft=0,movement_bonus_ft=0,
   action_available=true,bonus_action_available=true,reaction_available=true,
   disengaged=false,dodging=false,
   speed_ft=greatest(0,public.encounter_canonical_speed_ft_v1(character_id)-private.encounter_timed_speed_penalty_ft_v1(id)),
   turn_started_at=timezone('utc',now()),updated_at=timezone('utc',now())
  WHERE id=successor AND encounter_id=p_e AND NOT tc2_removed AND NOT is_defeated;
  IF NOT FOUND THEN RAISE EXCEPTION 'TC2 invalid successor'; END IF;
 END IF;
 PERFORM private.tc2_clock_reconcile_research(p_e);
 IF EXISTS(SELECT FROM public.encounters e JOIN private.tc2_misses_research m
 ON m.participant_id=e.active_participant_id WHERE e.id=p_e AND m.takeover_pending)
 THEN UPDATE private.tc2_turn_research SET deadline=NULL,held_remaining_ms=NULL WHERE encounter_id=p_e;
 END IF;
END $$;

CREATE TABLE private.tc2_defeat_delay(encounter_id uuid PRIMARY KEY, epoch bigint, mover uuid, successor uuid, due_at timestamptz, held boolean DEFAULT false);
REVOKE ALL ON private.tc2_defeat_delay FROM PUBLIC,anon,authenticated;
-- Disposable defeat review. Preserve the mover and its reservation.
CREATE FUNCTION private.tc2_defeat_hold(p_e uuid,p_m uuid,p_request uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog,public,private AS $$
DECLARE enc public.encounters%rowtype; nxt uuid; wraps boolean; idx integer;
BEGIN
 SELECT * INTO enc FROM public.encounters WHERE id=p_e FOR UPDATE;
 IF enc.status IS DISTINCT FROM 'active' OR enc.active_participant_id IS DISTINCT FROM p_m
 OR NOT EXISTS(SELECT FROM public.encounter_participants WHERE id=p_m AND encounter_id=p_e AND is_defeated AND NOT tc2_removed)
 OR EXISTS(SELECT FROM public.encounter_reaction_windows WHERE encounter_id=p_e AND status='pending')
 THEN RAISE EXCEPTION 'TC2 defeat requires a resolved active mover'; END IF;
 WITH roster AS (
 SELECT id,is_defeated,row_number() OVER(ORDER BY initiative DESC,initiative_tiebreaker DESC NULLS LAST,created_at,id) rn
 FROM public.encounter_participants WHERE encounter_id=p_e AND NOT tc2_removed AND initiative IS NOT NULL
 ), eligible AS (
 SELECT id,rn,(rn<(SELECT rn FROM roster WHERE id=p_m)) rolled,
 row_number() OVER(ORDER BY rn)-1 pos FROM roster WHERE NOT is_defeated
 )
 SELECT id,rolled,pos INTO nxt,wraps,idx FROM eligible ORDER BY rolled,rn LIMIT 1;
 UPDATE public.encounters SET status='paused',phase='paused',active_participant_id=NULL,
 tc2_next_id=nxt,tc2_next_index=idx,tc2_next_round=CASE WHEN nxt IS NOT NULL THEN enc.round+CASE WHEN wraps THEN 1 ELSE 0 END END,
 tc2_resolution=(nxt IS NULL),version=version+1,updated_at=now() WHERE id=p_e;
 UPDATE private.tc2_turn_research SET epoch=epoch+1,acted=false,deadline=NULL,
 held_remaining_ms=CASE WHEN nxt IS NOT NULL THEN duration_seconds::bigint*1000 END WHERE encounter_id=p_e;
 INSERT INTO public.encounter_combat_log(encounter_id,round,turn_index,actor_participant_id,event_type,summary,detail)
 VALUES(p_e,enc.round,enc.turn_index,p_m,'fixture_defeat_hold','Paused for GM review',jsonb_build_object('requestId',p_request));
 IF nxt IS NOT NULL THEN
  INSERT INTO private.tc2_defeat_delay(encounter_id,epoch,mover,successor,due_at)
  SELECT p_e,epoch,p_m,nxt,clock_timestamp()+interval '3 seconds' FROM private.tc2_turn_research WHERE encounter_id=p_e
  ON CONFLICT(encounter_id) DO UPDATE SET epoch=excluded.epoch,mover=excluded.mover,successor=excluded.successor,due_at=excluded.due_at,held=false;
 END IF;
END $$;
REVOKE ALL ON FUNCTION private.tc2_defeat_hold(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
DO $patch$
DECLARE src text:=pg_get_functiondef('public.tc2_signed_reaction_receipt_v1(uuid,uuid,bigint,uuid)'::regprocedure);
 k text:='RAISE EXCEPTION ''TC2 defeated mover not supported in this research slice'';';
BEGIN
 IF position(k IN src)=0 THEN RAISE EXCEPTION 'defeat anchor drift'; END IF;
 EXECUTE replace(src,k,'PERFORM private.tc2_defeat_hold(e,m,p_request);');
END $patch$;

-- Disposable worker entry only. No public scheduler or user-supplied timestamps.
CREATE FUNCTION private.tc2_defeat_tick(p_e uuid,p_epoch bigint) RETURNS boolean
LANGUAGE plpgsql SET search_path=pg_catalog,public,private AS $$
DECLARE successor uuid; p record;
BEGIN
 PERFORM private.tc2_bridge_clock_lock(p_e);
 SELECT d.successor INTO successor FROM private.tc2_defeat_delay d
 JOIN public.encounters e ON e.id=d.encounter_id
 JOIN private.tc2_turn_research t ON t.encounter_id=e.id
 JOIN public.encounter_participants m ON m.id=d.mover AND m.encounter_id=e.id
 JOIN public.encounter_participants n ON n.id=d.successor AND n.encounter_id=e.id
 WHERE e.id=p_e AND d.epoch=p_epoch AND t.epoch=d.epoch AND NOT d.held AND d.due_at<=clock_timestamp()
 AND e.status='paused' AND e.active_participant_id IS NULL AND e.tc2_next_id=d.successor AND NOT e.tc2_resolution
 AND m.is_defeated AND NOT m.tc2_removed AND NOT n.is_defeated AND NOT n.tc2_removed AND n.initiative IS NOT NULL
 AND NOT EXISTS(SELECT FROM public.encounter_reaction_windows WHERE encounter_id=p_e AND status='pending')
 AND NOT EXISTS(SELECT FROM private.tc2_misses_research WHERE participant_id=n.id AND takeover_pending);
 IF NOT FOUND THEN RETURN false; END IF;
 PERFORM private.tc2_bridge_check_conflict(p_e);
 FOR p IN SELECT id,character_id FROM public.encounter_participants WHERE encounter_id=p_e
 AND NOT tc2_removed AND character_id IS NOT NULL ORDER BY id LOOP
  PERFORM private.tc2_bridge_assert_parity(p.id,p.character_id);
 END LOOP;
  UPDATE public.encounter_participants SET movement_spent_ft=0,movement_bonus_ft=0,
   action_available=true,bonus_action_available=true,reaction_available=true,
   disengaged=false,dodging=false,
   speed_ft=greatest(0,public.encounter_canonical_speed_ft_v1(character_id)-private.encounter_timed_speed_penalty_ft_v1(id)),
   turn_started_at=timezone('utc',now()),updated_at=timezone('utc',now())
  WHERE id=successor AND encounter_id=p_e AND NOT tc2_removed AND NOT is_defeated;
  IF NOT FOUND THEN RAISE EXCEPTION 'TC2 invalid successor'; END IF;

 UPDATE public.encounters SET status='active',phase='turns',active_participant_id=successor,
 round=tc2_next_round,turn_index=tc2_next_index,tc2_next_id=NULL,tc2_next_round=NULL,tc2_next_index=NULL,
 version=version+1,updated_at=now() WHERE id=p_e;
 DELETE FROM private.tc2_defeat_delay WHERE encounter_id=p_e;
 PERFORM private.tc2_clock_reconcile_research(p_e);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION private.tc2_defeat_tick(uuid,bigint) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.tc2_hold_defeat_v1(p_e uuid,p_epoch bigint) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR public.is_admin(auth.uid()) IS NOT TRUE THEN RAISE EXCEPTION 'TC2 GM required'; END IF;
 PERFORM private.tc2_bridge_clock_lock(p_e);
 UPDATE private.tc2_defeat_delay d SET held=true WHERE d.encounter_id=p_e AND d.epoch=p_epoch AND NOT d.held
 AND EXISTS(SELECT FROM public.encounters e JOIN private.tc2_turn_research t ON t.encounter_id=e.id
 WHERE e.id=p_e AND e.status='paused' AND t.epoch=p_epoch AND e.tc2_next_id=d.successor);
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO public.encounter_combat_log(encounter_id,round,turn_index,event_type,summary,detail)
 SELECT id,round,turn_index,'fixture_manual_hold','GM extended pause',jsonb_build_object('gm',auth.uid()) FROM public.encounters WHERE id=p_e;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.tc2_hold_defeat_v1(uuid,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_hold_defeat_v1(uuid,bigint) TO authenticated;
NOTIFY pgrst,'reload schema';
