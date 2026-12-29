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

-- Disposable, explicitly enrolled recovery fixtures only.
CREATE TABLE private.tc2_recovery(
 participant uuid PRIMARY KEY, baseline text NOT NULL CHECK(baseline IN ('death-saves','defeated','dm-review','summoning-rules')),
 decision text CHECK(decision IN ('death-saves','defeated')), revision integer NOT NULL DEFAULT 0,
 successes integer NOT NULL DEFAULT 0 CHECK(successes BETWEEN 0 AND 2),
 failures integer NOT NULL DEFAULT 0 CHECK(failures BETWEEN 0 AND 2),
 outcome text CHECK(outcome IN ('stable','dead')));
CREATE TABLE private.tc2_recovery_events(
 participant uuid, epoch bigint, face integer CHECK(face BETWEEN 1 AND 20), outcome text,
 PRIMARY KEY(participant,epoch));
CREATE TABLE private.tc2_policy_history(
 participant uuid, revision integer, gm uuid NOT NULL, prior text, decision text, reason text, changed_at timestamptz DEFAULT clock_timestamp(),
 PRIMARY KEY(participant,revision));
REVOKE ALL ON private.tc2_recovery,private.tc2_recovery_events,private.tc2_policy_history FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tc2_recovery_policy_v1(p_actor uuid,p_revision integer,p_choice text,p_reason text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; r private.tc2_recovery%rowtype;
BEGIN
 IF auth.uid() IS NULL OR auth.role() IS DISTINCT FROM 'authenticated' OR public.is_admin(auth.uid()) IS NOT TRUE
 THEN RAISE EXCEPTION 'TC2 GM required'; END IF;
 IF p_choice IS NULL OR p_choice NOT IN ('death-saves','defeated','default') OR coalesce(length(trim(p_reason)),0) NOT BETWEEN 1 AND 240
 THEN RAISE EXCEPTION 'TC2 invalid policy'; END IF;
 SELECT encounter_id INTO e FROM public.encounter_participants WHERE id=p_actor;
 PERFORM private.tc2_bridge_clock_lock(e);
 SELECT x.* INTO r FROM private.tc2_recovery x JOIN public.encounter_participants p ON p.id=x.participant
 JOIN public.encounters a ON a.id=p.encounter_id JOIN private.tc2_signed_bridge_scope s ON s.encounter_id=a.id
 WHERE a.id=e AND a.status IN ('active','paused') AND p.id=p_actor AND NOT p.tc2_removed FOR UPDATE OF x;
 IF NOT FOUND OR r.revision IS DISTINCT FROM p_revision OR r.outcome IS NOT NULL THEN RAISE EXCEPTION 'TC2 policy unavailable'; END IF;
 INSERT INTO private.tc2_policy_history(participant,revision,gm,prior,decision,reason)
 VALUES(p_actor,r.revision+1,auth.uid(),r.decision,nullif(p_choice,'default'),trim(p_reason));
 UPDATE private.tc2_recovery SET revision=revision+1,decision=nullif(p_choice,'default') WHERE participant=p_actor;
 RETURN r.revision+1;
END $$;
REVOKE ALL ON FUNCTION public.tc2_recovery_policy_v1(uuid,integer,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_recovery_policy_v1(uuid,integer,text,text) TO authenticated;

-- Only the database supplies faces. Fixed faces for dedicated synthetic IDs.
CREATE FUNCTION private.tc2_save_face(p uuid,n bigint) RETURNS integer LANGUAGE sql VOLATILE AS $$
 SELECT CASE p
 WHEN '00000000-0000-0000-0000-000000840002'::uuid THEN 10
 WHEN '00000000-0000-0000-0000-000000840003'::uuid THEN CASE WHEN n=1 THEN 1 ELSE 9 END
 WHEN '00000000-0000-0000-0000-000000840004'::uuid THEN CASE WHEN n=3 THEN 20 ELSE 8 END
 ELSE floor(random()*20)::integer+1 END
$$;

CREATE FUNCTION private.tc2_scan_saves(e uuid,a uuid) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,public,private AS $$
DECLARE p record; r private.tc2_recovery%rowtype; n bigint; d integer; result text;
BEGIN
 SELECT epoch INTO n FROM private.tc2_turn_research WHERE encounter_id=e FOR UPDATE;
 FOR p IN WITH roster AS (
 SELECT id,is_defeated,current_hp,row_number() OVER(ORDER BY initiative DESC NULLS LAST,initiative_tiebreaker DESC NULLS LAST,created_at,id) pos
 FROM public.encounter_participants WHERE encounter_id=e AND NOT tc2_removed)
 SELECT * FROM roster ORDER BY (pos <= (SELECT pos FROM roster WHERE id=a)),pos LOOP
  EXIT WHEN NOT p.is_defeated OR p.id=a;
  IF p.current_hp<>0 THEN CONTINUE; END IF;
  SELECT * INTO r FROM private.tc2_recovery WHERE participant=p.id FOR UPDATE;
  IF NOT FOUND OR r.outcome IS NOT NULL OR coalesce(r.decision,r.baseline)='defeated' THEN CONTINUE; END IF;
  IF coalesce(r.decision,r.baseline)<>'death-saves' THEN RAISE EXCEPTION 'TC2 recovery adjudication required'; END IF;
  d:=private.tc2_save_face(p.id,n); result:='dying';
  IF d=20 THEN
   IF EXISTS(SELECT FROM public.encounter_timed_effects WHERE participant_id=p.id)
   THEN RAISE EXCEPTION 'TC2 healing review required'; END IF;
   PERFORM public.encounter_apply_healing_internal_v1(p.id,1);
   UPDATE public.encounter_participants SET is_defeated=false WHERE id=p.id AND current_hp=1;
   IF NOT FOUND THEN RAISE EXCEPTION 'TC2 healing not confirmed'; END IF;
   result:='recovered';
  ELSIF d>=10 THEN r.successes:=r.successes+1;
  ELSE r.failures:=r.failures+CASE WHEN d=1 THEN 2 ELSE 1 END; END IF;
  IF r.successes>=3 THEN result:='stable'; ELSIF r.failures>=3 THEN result:='dead'; END IF;
  UPDATE private.tc2_recovery SET successes=CASE WHEN result='dying' THEN r.successes ELSE 0 END,
   failures=CASE WHEN result='dying' THEN r.failures ELSE 0 END,
   outcome=CASE WHEN result IN ('stable','dead') THEN result END WHERE participant=p.id;
  INSERT INTO private.tc2_recovery_events VALUES(p.id,n,d,result);
  EXIT WHEN result='recovered';
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION private.tc2_save_face(uuid,bigint),private.tc2_scan_saves(uuid,uuid) FROM PUBLIC,anon,authenticated;
DO $patch$
DECLARE src text:=pg_get_functiondef('private.tc2_roster_end_v1(uuid,uuid)'::regprocedure);
 k text:='with ordered as (';
BEGIN
 IF cardinality(string_to_array(src,k))<>3 THEN RAISE EXCEPTION 'save scan anchor drift'; END IF;
 EXECUTE overlay(src placing 'PERFORM private.tc2_scan_saves(v_e.id,v_p.id); ' from position(k IN src) for 0);
END $patch$;
NOTIFY pgrst,'reload schema';

-- Recovery-aware scratch adapter. The pinned original healing body is loaded
-- under a private name by the harness before this stage.
ALTER TABLE public.encounter_timed_effects ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE OR REPLACE FUNCTION public.encounter_apply_healing_internal_v1(p_target uuid,p_requested integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private AS $$
DECLARE prior_hp integer; final_hp integer; response jsonb; status_before text;
BEGIN
 SELECT current_hp INTO prior_hp FROM public.encounter_participants WHERE id=p_target AND NOT tc2_removed FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 unavailable healing target'; END IF;
 SELECT outcome INTO status_before FROM private.tc2_recovery WHERE participant=p_target FOR UPDATE;
 IF status_before='dead' THEN RAISE EXCEPTION 'TC2 resurrection required'; END IF;
 response:=private.tc2_original_heal(p_target,p_requested);
 SELECT current_hp INTO final_hp FROM public.encounter_participants WHERE id=p_target;
 IF prior_hp=0 AND final_hp>0 THEN
  UPDATE private.tc2_recovery SET successes=0,failures=0,outcome=NULL WHERE participant=p_target;
 ELSIF final_hp=0 THEN
  UPDATE public.encounter_participants SET is_defeated=true WHERE id=p_target;
  response:=response||jsonb_build_object('targetDefeated',true);
 END IF;
 -- Keep source identifiers out of the returned spell receipt.
 RETURN response-'preventionSourceId'-'preventionEffectId';
END $$;

-- Critical status is trusted fixture input only. No browser grant.
CREATE FUNCTION private.tc2_zero_damage(p uuid,amount integer,kind text,critical boolean)
RETURNS jsonb LANGUAGE plpgsql SET search_path=pg_catalog,public,private AS $$
DECLARE r private.tc2_recovery%rowtype; v jsonb; maximum integer; loss integer; n integer;
BEGIN
 IF critical IS NULL OR amount IS NULL OR amount<0 THEN RAISE EXCEPTION 'invalid damage'; END IF;
 SELECT max_hp INTO maximum FROM public.encounter_participants WHERE id=p AND current_hp=0 AND is_defeated AND NOT tc2_removed FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'expected downed participant'; END IF;
 SELECT * INTO r FROM private.tc2_recovery WHERE participant=p FOR UPDATE;
 IF NOT FOUND OR r.outcome='dead' OR coalesce(r.decision,r.baseline)<>'death-saves' THEN RAISE EXCEPTION 'invalid recovery scope'; END IF;
 v:=public.encounter_apply_damage_internal_v1(p,amount,kind);
 loss:=(v->>'damage')::integer;
 IF loss IS NULL THEN RAISE EXCEPTION 'damage receipt missing'; END IF;
 IF loss>0 THEN
  n:=r.failures+CASE WHEN critical THEN 2 ELSE 1 END;
  IF n>=3 OR loss>=maximum THEN
   UPDATE private.tc2_recovery SET outcome='dead',successes=0,failures=0 WHERE participant=p;
  ELSE
   UPDATE private.tc2_recovery SET outcome=NULL,failures=n WHERE participant=p;
  END IF;
 END IF;
 RETURN v;
END $$;
REVOKE ALL ON FUNCTION private.tc2_zero_damage(uuid,integer,text,boolean),private.tc2_original_heal(uuid,integer),
 public.encounter_apply_healing_internal_v1(uuid,integer) FROM PUBLIC,anon,authenticated;

-- Disposable, fixed server plans only. Never refresh the general action.
CREATE TABLE private.tc2_attack_plan(
 actor uuid PRIMARY KEY REFERENCES public.encounter_participants(id),
 strikes integer NOT NULL CHECK(strikes BETWEEN 2 AND 4),
 -- NULL means Extra Attack. Multiattack must have a complete ordered list.
 weapons uuid[] CHECK(weapons IS NULL OR
 (array_ndims(weapons)=1 AND array_lower(weapons,1)=1 AND cardinality(weapons)=strikes
 AND array_position(weapons,NULL) IS NULL))
);
CREATE TABLE private.tc2_strike(
 actor uuid REFERENCES private.tc2_attack_plan(actor), epoch bigint, ordinal integer,
 request uuid NOT NULL UNIQUE, PRIMARY KEY(actor,epoch,ordinal)
);
REVOKE ALL ON private.tc2_attack_plan,private.tc2_strike FROM PUBLIC,anon,authenticated;

-- Caller holds the encounter lock and has already handled authorized replay.
CREATE FUNCTION private.tc2_claim_strike(a uuid,t bigint,i uuid,r uuid,available boolean)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE plan private.tc2_attack_plan%rowtype; n integer;
BEGIN
 SELECT * INTO plan FROM private.tc2_attack_plan WHERE actor=a FOR UPDATE;
 IF NOT FOUND THEN
  IF available IS NOT TRUE THEN RAISE EXCEPTION 'Action already spent'; END IF;
  RETURN;
 END IF;
 SELECT count(*) INTO n FROM private.tc2_strike WHERE actor=a AND epoch=t;
 IF available IS DISTINCT FROM (n=0) OR n>=plan.strikes THEN RAISE EXCEPTION 'Action already spent'; END IF;
 IF plan.weapons IS NOT NULL AND plan.weapons[n+1] IS DISTINCT FROM i THEN
  RAISE EXCEPTION 'Wrong Multiattack step';
 END IF;
 INSERT INTO private.tc2_strike VALUES(a,t,n+1,r);
END $$;
REVOKE ALL ON FUNCTION private.tc2_claim_strike(uuid,bigint,uuid,uuid,boolean) FROM PUBLIC,anon,authenticated;

DO $sequence$
DECLARE
 src text:=pg_get_functiondef('public.encounter_weapon_attack_v1(uuid,uuid,uuid,uuid)'::regprocedure);
 wrapper text:=pg_get_functiondef('public.tc2_signed_weapon_receipt_v1(uuid,uuid,uuid,bigint,uuid)'::regprocedure);
 original text:='public.encounter_weapon_attack_v1(';
 internal text:='private.tc2_sequence_attack(';
 budget text:='if not v_a.action_available then raise exception ''Action already spent''; end if;';
 guard text:='IF NOT available THEN RAISE EXCEPTION ''Action already spent''; END IF;';
BEGIN
 IF cardinality(string_to_array(src,budget))<>2 OR cardinality(string_to_array(wrapper,guard))<>2
 OR cardinality(string_to_array(src,original))<>2 OR cardinality(string_to_array(wrapper,original))<>2
 THEN RAISE EXCEPTION 'TC2 sequence anchor drift'; END IF;
 EXECUTE replace(replace(src,original,internal),budget,'');
 REVOKE ALL ON FUNCTION private.tc2_sequence_attack(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
 EXECUTE replace(replace(wrapper,original,internal),guard,
 'PERFORM private.tc2_claim_strike(p_actor,p_epoch,p_item,p_request,available);');
END $sequence$;

-- Synthetic XPHB class-level snapshots for disposable enrollment only.
-- No sheet metadata, subclass grants, item actions or monster steps here.
CREATE TABLE private.tc2_class_snapshot(
 character_id uuid NOT NULL,
 class_key text NOT NULL CHECK(class_key IN ('fighter','barbarian','monk','paladin','ranger',
 'bard','cleric','druid','rogue','sorcerer','warlock','wizard')),
 class_level integer NOT NULL CHECK(class_level BETWEEN 1 AND 20),
 PRIMARY KEY(character_id,class_key)
);
REVOKE ALL ON private.tc2_class_snapshot FROM PUBLIC,anon,authenticated;

CREATE FUNCTION private.tc2_class_limit(class_key text,class_level integer) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
 SELECT CASE
  WHEN class_key='fighter' AND class_level=20 THEN 4
  WHEN class_key='fighter' AND class_level>=11 THEN 3
  WHEN class_key IN ('fighter','barbarian','monk','paladin','ranger') AND class_level>=5 THEN 2
  ELSE 1 END
$$;
REVOKE ALL ON FUNCTION private.tc2_class_limit(text,integer) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION private.tc2_attack_count(c uuid) RETURNS integer
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT CASE WHEN sum(class_level) BETWEEN 1 AND 20 THEN max(private.tc2_class_limit(class_key,class_level)) ELSE 1 END
 FROM private.tc2_class_snapshot WHERE character_id=c
$$;
REVOKE ALL ON FUNCTION private.tc2_attack_count(uuid) FROM PUBLIC,anon,authenticated;

-- Single-class enrollment. Capture even a one-strike decision so that an
-- intervening level change cannot add a plan during the same encounter.
CREATE TABLE private.tc2_enrolled(
 actor uuid PRIMARY KEY REFERENCES public.encounter_participants(id),
 strikes integer NOT NULL CHECK(strikes BETWEEN 1 AND 4)
);
REVOKE ALL ON private.tc2_enrolled,private.tc2_progression,private.tc2_catalog FROM PUBLIC,anon,authenticated;

CREATE FUNCTION private.tc2_enroll(a uuid) RETURNS integer
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE c uuid; n integer;
BEGIN
 SELECT p.character_id INTO STRICT c FROM public.encounter_participants p
 JOIN public.encounters e ON e.id=p.encounter_id
 JOIN private.tc2_signed_bridge_scope b ON b.encounter_id=e.id
 WHERE p.id=a AND e.status='draft' FOR UPDATE OF e;
 SELECT strikes INTO n FROM private.tc2_enrolled WHERE actor=a;
 IF FOUND THEN RETURN n; END IF;
 IF EXISTS(SELECT FROM private.tc2_attack_plan WHERE actor=a) THEN
  RAISE EXCEPTION 'Conflicting attack plan';
 END IF;
 SELECT private.tc2_class_limit(k.class_key,r.class_level) INTO n
 FROM private.tc2_progression r JOIN private.tc2_catalog k ON k.id=r.class_id
 WHERE r.character_id=c AND k.source='XPHB' AND k.ruleset='2024';
 n:=coalesce(n,1);
 INSERT INTO private.tc2_enrolled VALUES(a,n);
 IF n>1 THEN INSERT INTO private.tc2_attack_plan VALUES(a,n,NULL); END IF;
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION private.tc2_enroll(uuid) FROM PUBLIC,anon,authenticated;

-- Opt-in disposable scope only. Existing clock start has locked E, C and P.
CREATE TABLE private.tc2_auto_scope(encounter_id uuid PRIMARY KEY REFERENCES public.encounters(id));
REVOKE ALL ON private.tc2_auto_scope FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.tc2_start_snapshots(e uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT FROM private.tc2_auto_scope WHERE encounter_id=e) THEN RETURN; END IF;
 -- Wait for existing progression writers in character order. Capture all
 -- new decisions in one statement, including absent progression rows.
 PERFORM r.character_id FROM private.tc2_progression r
 JOIN public.encounter_participants p ON p.character_id=r.character_id
 WHERE p.encounter_id=e AND NOT p.tc2_removed ORDER BY r.character_id FOR SHARE OF r;
 WITH captured AS (
  INSERT INTO private.tc2_enrolled(actor,strikes)
  SELECT p.id,CASE WHEN k.id IS NULL THEN 1 ELSE private.tc2_class_limit(k.class_key,r.class_level) END
  FROM public.encounter_participants p
  LEFT JOIN private.tc2_progression r ON r.character_id=p.character_id
  LEFT JOIN private.tc2_catalog k ON k.id=r.class_id AND k.source='XPHB' AND k.ruleset='2024'
  WHERE p.encounter_id=e AND NOT p.tc2_removed AND p.character_id IS NOT NULL
  AND NOT EXISTS(SELECT FROM private.tc2_enrolled x WHERE x.actor=p.id)
  AND NOT EXISTS(SELECT FROM private.tc2_attack_plan m WHERE m.actor=p.id)
  RETURNING actor,strikes
 )
 INSERT INTO private.tc2_attack_plan(actor,strikes) SELECT actor,strikes FROM captured WHERE strikes>1;
END $$;
REVOKE ALL ON FUNCTION private.tc2_start_snapshots(uuid) FROM PUBLIC,anon,authenticated;
DO $auto$
DECLARE src text:=pg_get_functiondef('public.tc2_signed_bridge_lifecycle_v1(uuid,text,bigint,integer)'::regprocedure);
 anchor text:='PERFORM private.tc2_bridge_clock_start(p_e,p_seconds);';
BEGIN
 IF cardinality(string_to_array(src,anchor))<>2 THEN RAISE EXCEPTION 'start anchor drift'; END IF;
 EXECUTE replace(src,anchor,anchor||' PERFORM private.tc2_start_snapshots(p_e);');
END $auto$;

-- Private synthetic grants. Attack-only, independent of the normal action.
CREATE TABLE private.tc2_grant_pool(
 actor uuid PRIMARY KEY REFERENCES private.tc2_enrolled(actor),
 surges integer NOT NULL CHECK(surges BETWEEN 0 AND 2),
 haste_through bigint
);
CREATE TABLE private.tc2_grant_use(
 actor uuid REFERENCES private.tc2_grant_pool(actor), epoch bigint,
 source text CHECK(source IN ('surge','haste')), ordinal integer CHECK(ordinal BETWEEN 1 AND 4),
 request uuid NOT NULL UNIQUE, PRIMARY KEY(actor,epoch,source,ordinal)
);
REVOKE ALL ON private.tc2_grant_pool,private.tc2_grant_use FROM PUBLIC,anon,authenticated;

CREATE FUNCTION private.tc2_claim_extra(a uuid,t bigint,r uuid,s text,available boolean)
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE pool private.tc2_grant_pool%rowtype; n integer; allowance integer;
BEGIN
 IF available IS NULL OR s IS NULL OR s NOT IN ('haste','surge')
 THEN RAISE EXCEPTION 'TC2 unsupported additional action'; END IF;
 SELECT * INTO pool FROM private.tc2_grant_pool WHERE actor=a FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 grant missing'; END IF;
 SELECT count(*) INTO n FROM private.tc2_grant_use WHERE actor=a AND epoch=t AND source=s;
 IF s='haste' THEN
  IF pool.haste_through IS NULL OR t>pool.haste_through THEN RAISE EXCEPTION 'TC2 haste inactive'; END IF;
  allowance:=1;
 ELSE
  SELECT strikes INTO STRICT allowance FROM private.tc2_enrolled WHERE actor=a;
  IF n=0 THEN
   UPDATE private.tc2_grant_pool SET surges=surges-1 WHERE actor=a AND surges>0;
   IF NOT FOUND THEN RAISE EXCEPTION 'TC2 surge depleted'; END IF;
  END IF;
 END IF;
 IF n>=allowance THEN RAISE EXCEPTION 'TC2 additional attack spent'; END IF;
 INSERT INTO private.tc2_grant_use VALUES(a,t,s,n+1,r);
END $$;
REVOKE ALL ON FUNCTION private.tc2_claim_extra(uuid,bigint,uuid,text,boolean) FROM PUBLIC,anon,authenticated;

-- Retain the signed command's existing authorization, clock, equipment and receipt checks.
DO $extra$
DECLARE
 weapon text:=pg_get_functiondef('private.tc2_sequence_attack(uuid,uuid,uuid,uuid)'::regprocedure);
 normal text:='private.tc2_sequence_attack(';
 granted text:='private.tc2_granted_weapon(';
 spend text:='action_available=false,updated_at=';
 check_budget text:='IF (SELECT action_available FROM public.encounter_participants WHERE id=p_actor)';
 src text:=pg_get_functiondef('public.tc2_signed_weapon_receipt_v1(uuid,uuid,uuid,bigint,uuid)'::regprocedure);
 signature text:='public.tc2_signed_weapon_receipt_v1(';
 intent text:='''weaponInstanceId'',p_item';
 claim text:='PERFORM private.tc2_claim_strike(p_actor,p_epoch,p_item,p_request,available);';
BEGIN
 IF cardinality(string_to_array(src,signature))<>2 OR cardinality(string_to_array(src,intent))<>2
 OR cardinality(string_to_array(src,claim))<>2 THEN RAISE EXCEPTION 'additional action source drift'; END IF;
 -- Leave the ordinary action untouched throughout the transaction.
 IF cardinality(string_to_array(weapon,normal))<>2 OR cardinality(string_to_array(weapon,spend))<>2
 OR cardinality(string_to_array(src,normal))<>2 OR cardinality(string_to_array(src,check_budget))<>2
 THEN RAISE EXCEPTION 'granted weapon source drift'; END IF;
 EXECUTE replace(replace(weapon,normal,granted),spend,'updated_at=');
 REVOKE ALL ON FUNCTION private.tc2_granted_weapon(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
 src:=replace(replace(src,normal,granted),check_budget,check_budget||' IS DISTINCT FROM available');
 src:=replace(src,signature,'public.tc2_signed_extra_attack_v1(p_source text, ');
 src:=replace(src,intent,intent||',''additionalSource'',p_source');
 EXECUTE replace(src,claim,'PERFORM private.tc2_claim_extra(p_actor,p_epoch,p_request,p_source,available);');
END $extra$;
REVOKE ALL ON FUNCTION public.tc2_signed_extra_attack_v1(text,uuid,uuid,uuid,bigint,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_extra_attack_v1(text,uuid,uuid,uuid,bigint,uuid) TO authenticated;
NOTIFY pgrst,'reload schema';

-- Synthetic effect instance and trusted termination event. No public issuer.
CREATE TABLE private.tc2_haste_instance(
 actor uuid PRIMARY KEY REFERENCES private.tc2_grant_pool(actor), cast_id uuid NOT NULL UNIQUE,
 ended_epoch bigint, ended_reason text, recovered_epoch bigint
);
REVOKE ALL ON private.tc2_haste_instance FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.tc2_end_haste(a uuid,p_cast uuid,p_reason text) RETURNS boolean
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE e uuid; t bigint;
BEGIN
 IF p_reason IS NULL OR p_reason NOT IN ('expired','dispelled','concentration-lost','dismissed','gm-removed')
 THEN RAISE EXCEPTION 'TC2 invalid effect termination'; END IF;
 SELECT encounter_id INTO STRICT e FROM public.encounter_participants WHERE id=a;
 PERFORM private.tc2_lock(e);
 SELECT epoch INTO STRICT t FROM private.tc2_turn_research WHERE encounter_id=e FOR UPDATE;
 UPDATE private.tc2_haste_instance SET ended_epoch=t,ended_reason=p_reason
 WHERE actor=a AND cast_id=p_cast AND ended_epoch IS NULL;
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE private.tc2_grant_pool SET haste_through=NULL WHERE actor=a;
 RETURN true;
END $$;
CREATE FUNCTION private.tc2_lethargic(a uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT FROM private.tc2_haste_instance WHERE actor=a AND ended_epoch IS NOT NULL AND recovered_epoch IS NULL)
$$;
REVOKE ALL ON FUNCTION private.tc2_end_haste(uuid,uuid,text),private.tc2_lethargic(uuid) FROM PUBLIC,anon,authenticated;

DO $lethargy$
DECLARE src text;
 anchor text:='THEN RAISE EXCEPTION ''TC2 clock held, expired, or stale''; END IF;';
 finish_anchor text:='actual:=private.tc2_roster_end_v1(p_actor,p_request);';
 miss_anchor text:='missed:=p_reason=''timeout'' AND NOT t.acted';
BEGIN
 src:=pg_get_functiondef('private.tc2_clock_ready_research(uuid,uuid,bigint)'::regprocedure);
 IF cardinality(string_to_array(src,anchor))<>2 THEN RAISE EXCEPTION 'clock guard drift'; END IF;
 EXECUTE replace(src,anchor,anchor||' IF private.tc2_lethargic(p_actor) THEN RAISE EXCEPTION ''TC2 haste lethargy''; END IF;');
 src:=pg_get_functiondef('public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,finish_anchor))<>2 OR cardinality(string_to_array(src,miss_anchor))<>2
 THEN RAISE EXCEPTION 'finish anchor drift'; END IF;
 src:=replace(src,miss_anchor,miss_anchor||' AND NOT private.tc2_lethargic(p_actor)');
 EXECUTE replace(src,finish_anchor,finish_anchor||
 ' UPDATE private.tc2_haste_instance SET recovered_epoch=p_epoch WHERE actor=p_actor AND ended_epoch<p_epoch AND recovered_epoch IS NULL;');
END $lethargy$;

-- Explicit synthetic turn-bound expiry (not a wall-clock duration scheduler).
ALTER TABLE private.tc2_haste_instance ADD COLUMN expires_after_epoch bigint CHECK(expires_after_epoch>0);
CREATE FUNCTION private.tc2_expire_haste(e uuid,t bigint) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE h record;
BEGIN
 FOR h IN SELECT x.actor,x.cast_id FROM private.tc2_haste_instance x
 JOIN public.encounter_participants p ON p.id=x.actor
 WHERE p.encounter_id=e AND x.ended_epoch IS NULL AND x.expires_after_epoch<=t ORDER BY x.actor
 LOOP
  PERFORM private.tc2_end_haste(h.actor,h.cast_id,'expired');
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION private.tc2_expire_haste(uuid,bigint) FROM PUBLIC,anon,authenticated;

DO $duration$
DECLARE src text;
 anchor text:='UPDATE private.tc2_turn_research SET epoch=t.epoch+1';
 threat text:='and p.reaction_available and public.encounter_are_hostile_internal_v1';
 pending text:='IF w.status<>''pending'' THEN RAISE EXCEPTION ''TC2 reaction already resolved''; END IF;';
BEGIN
 src:=pg_get_functiondef('public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,anchor))<>2 THEN RAISE EXCEPTION 'expiry anchor drift'; END IF;
 -- Expire after the source End Turn, before moving the epoch forward.
 EXECUTE replace(src,anchor,'PERFORM private.tc2_expire_haste(e.id,p_epoch); '||anchor);
 src:=pg_get_functiondef('private.tc2_roster_move_v1(uuid,jsonb,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,threat))<>2 THEN RAISE EXCEPTION 'threat predicate drift'; END IF;
 EXECUTE replace(src,threat,'and p.reaction_available and not private.tc2_lethargic(p.id) and public.encounter_are_hostile_internal_v1');
 src:=pg_get_functiondef('public.tc2_signed_reaction_receipt_v1(uuid,uuid,bigint,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,pending))<>2 THEN RAISE EXCEPTION 'reaction receipt drift'; END IF;
 EXECUTE replace(src,pending,pending||' IF private.tc2_lethargic(a) THEN RAISE EXCEPTION ''TC2 haste lethargy''; END IF;');
END $duration$;

-- Derive modifiers at command time. Do not overwrite base AC or canonical speed.
CREATE FUNCTION private.tc2_haste_active(a uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT FROM private.tc2_haste_instance WHERE actor=a AND ended_epoch IS NULL)
$$;
CREATE FUNCTION private.tc2_haste_ac(a uuid) RETURNS integer LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT CASE WHEN private.tc2_haste_active(a) THEN 2 ELSE 0 END
$$;
CREATE FUNCTION private.tc2_effective_speed(a uuid,c uuid) RETURNS integer LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT CASE WHEN private.tc2_lethargic(a) THEN 0 ELSE
 greatest(0,public.encounter_canonical_speed_ft_v1(c)-private.encounter_timed_speed_penalty_ft_v1(a))
 * CASE WHEN private.tc2_haste_active(a) THEN 2 ELSE 1 END END
$$;
REVOKE ALL ON FUNCTION private.tc2_haste_active(uuid),private.tc2_haste_ac(uuid),private.tc2_effective_speed(uuid,uuid) FROM PUBLIC,anon,authenticated;
DO $modifiers$
DECLARE src text; fn text;
 ac text:='coalesce(v_t.armor_class,10)+';
 move_speed text:='greatest(0,public.encounter_canonical_speed_ft_v1(v_participant.character_id)-private.encounter_timed_speed_penalty_ft_v1(v_participant.id))';
 next_speed text:='greatest(0,public.encounter_canonical_speed_ft_v1(character_id)-private.encounter_timed_speed_penalty_ft_v1(id))';
 dash text:='movement_bonus_ft+speed_ft';
 core text:='public.encounter_use_core_action_v1(';
 reaction text:='public.encounter_opportunity_attack_internal_v1(';
 resolve text:='public.encounter_resolve_opportunity_reaction_v1(';
BEGIN
 FOREACH fn IN ARRAY ARRAY['private.tc2_sequence_attack(uuid,uuid,uuid,uuid)','private.tc2_granted_weapon(uuid,uuid,uuid,uuid)'] LOOP
  src:=pg_get_functiondef(fn::regprocedure);
  IF cardinality(string_to_array(src,ac))<>2 THEN RAISE EXCEPTION 'AC anchor drift'; END IF;
  EXECUTE replace(src,ac,ac||'private.tc2_haste_ac(v_t.id)+');
 END LOOP;
 src:=pg_get_functiondef('private.tc2_roster_move_v1(uuid,jsonb,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,move_speed))<>2 THEN RAISE EXCEPTION 'move speed drift'; END IF;
 EXECUTE replace(src,move_speed,'private.tc2_effective_speed(v_participant.id,v_participant.character_id)');
 src:=pg_get_functiondef('private.tc2_roster_end_v1(uuid,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,next_speed))<>2 THEN RAISE EXCEPTION 'next speed drift'; END IF;
 EXECUTE replace(src,next_speed,'private.tc2_effective_speed(id,character_id)');
 src:=pg_get_functiondef('public.encounter_use_core_action_v1(uuid,text,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,core))<>2 OR cardinality(string_to_array(src,dash))<>2 THEN RAISE EXCEPTION 'Dash drift'; END IF;
 EXECUTE replace(replace(src,core,'private.tc2_modifier_core('),dash,
 'movement_bonus_ft+CASE WHEN EXISTS(SELECT FROM private.tc2_haste_instance WHERE actor=v_p.id) THEN private.tc2_effective_speed(v_p.id,v_p.character_id) ELSE speed_ft END');
 src:=pg_get_functiondef('public.tc2_clock_core_research_v1(uuid,bigint,text,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,core))<>2 THEN RAISE EXCEPTION 'core wrapper drift'; END IF;
 EXECUTE replace(src,core,'private.tc2_modifier_core(');
 src:=pg_get_functiondef('public.encounter_opportunity_attack_internal_v1(uuid,uuid,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,reaction))<>2 OR cardinality(string_to_array(src,'coalesce(v_m.armor_class,10)+'))<>2 THEN RAISE EXCEPTION 'reaction AC drift'; END IF;
 EXECUTE replace(replace(src,reaction,'private.tc2_modifier_opportunity('),'coalesce(v_m.armor_class,10)+','coalesce(v_m.armor_class,10)+private.tc2_haste_ac(v_m.id)+');
 src:=pg_get_functiondef('public.encounter_resolve_opportunity_reaction_v1(uuid,text,uuid,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,resolve))<>2 OR cardinality(string_to_array(src,reaction))<>2 THEN RAISE EXCEPTION 'resolve drift'; END IF;
 EXECUTE replace(replace(src,resolve,'private.tc2_modifier_resolve('),reaction,'private.tc2_modifier_opportunity(');
 src:=pg_get_functiondef('public.tc2_signed_reaction_receipt_v1(uuid,uuid,bigint,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,resolve))<>2 THEN RAISE EXCEPTION 'signed reaction drift'; END IF;
 EXECUTE replace(src,resolve,'private.tc2_modifier_resolve(');
END $modifiers$;
REVOKE ALL ON FUNCTION private.tc2_modifier_core(uuid,text,uuid),private.tc2_modifier_opportunity(uuid,uuid,uuid),private.tc2_modifier_resolve(uuid,text,uuid,uuid) FROM PUBLIC,anon,authenticated;

-- Scoped test event issuance. The caller supplies only an opaque event ID.
-- Dice and save modifiers are controlled synthetic inputs, never RPC operands.
ALTER TABLE private.tc2_haste_instance ADD COLUMN concentration_caster uuid REFERENCES public.encounter_participants(id);
CREATE TABLE private.tc2_save_event(
 id uuid PRIMARY KEY, actor uuid NOT NULL REFERENCES public.encounter_participants(id),
 epoch bigint NOT NULL, ability text CHECK(ability IN ('str','dex','con','int','wis','cha')),
 dc integer CHECK(dc BETWEEN 1 AND 40),
 damage integer CHECK(damage>=0), cast_id uuid,
 bonus integer NOT NULL CHECK(bonus BETWEEN -100 AND 100),
 adv boolean NOT NULL DEFAULT false, disadv boolean NOT NULL DEFAULT false,
 die1 integer NOT NULL CHECK(die1 BETWEEN 1 AND 20), die2 integer NOT NULL CHECK(die2 BETWEEN 1 AND 20),
 result jsonb,
 CHECK((ability IS NOT NULL AND damage IS NULL AND dc IS NOT NULL AND cast_id IS NULL)
 OR (ability IS NOT NULL AND damage IS NOT NULL AND dc IS NULL AND cast_id IS NOT NULL AND ability='con')
 OR (ability IS NULL AND damage IS NULL AND dc IS NULL AND cast_id IS NULL AND bonus=0 AND NOT adv AND NOT disadv))
);
REVOKE ALL ON private.tc2_save_event FROM PUBLIC,anon,authenticated;

CREATE FUNCTION private.tc2_save_dice(r uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT jsonb_build_object('mode',CASE WHEN a=disadv THEN 'normal' WHEN a THEN 'advantage' ELSE 'disadvantage' END,
 'first',die1,'second',CASE WHEN a<>disadv THEN die2 END,
 'kept',CASE WHEN a=disadv THEN die1 WHEN a THEN greatest(die1,die2) ELSE least(die1,die2) END)
 FROM (SELECT *, (adv OR (ability='dex' AND (private.tc2_haste_active(actor) OR
 coalesce((SELECT dodging FROM public.encounter_participants WHERE id=actor),false)))) AS a
 FROM private.tc2_save_event WHERE id=r) d
$$;
REVOKE ALL ON FUNCTION private.tc2_save_dice(uuid) FROM PUBLIC,anon,authenticated;

DO $save$
DECLARE src text:=pg_get_functiondef('private.tc2_original_save(uuid,text,integer,uuid,uuid)'::regprocedure);
 roll text:='v_roll:=floor(random()*20)::integer+1;';
 profile text:='v_profile:=public.encounter_saving_throw_profile_internal_v1(v_p.id,p_ability);';
 outcome text:='''roll'',v_roll';
BEGIN
 IF cardinality(string_to_array(src,roll))<>2 OR cardinality(string_to_array(src,profile))<>2
 OR cardinality(string_to_array(src,outcome))<>2 THEN RAISE EXCEPTION 'save source drift'; END IF;
 -- Profile stub in this CI is not authoritative. Bind the synthetic event bonus.
 src:=replace(src,profile,'SELECT jsonb_build_object(''saveBonus'',bonus,''ability'',ability) INTO STRICT v_profile FROM private.tc2_save_event WHERE id=p_request_id;');
 src:=replace(src,roll,'v_roll:=(private.tc2_save_dice(p_request_id)->>''kept'')::integer;');
 EXECUTE replace(src,outcome,outcome||',''dice'',private.tc2_save_dice(p_request_id)');
END $save$;
REVOKE ALL ON FUNCTION private.tc2_original_save(uuid,text,integer,uuid,uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tc2_signed_save_event_v1(p_event uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE ev private.tc2_save_event%rowtype; h private.tc2_haste_instance%rowtype; e uuid; a uuid; dc integer; v jsonb;
BEGIN
 SELECT actor INTO a FROM private.tc2_save_event WHERE id=p_event;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 save event unavailable'; END IF;
 e:=private.tc2_clock_scope_research(a);
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=e) THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 SELECT * INTO STRICT ev FROM private.tc2_save_event WHERE id=p_event FOR UPDATE;
 IF ev.actor IS DISTINCT FROM a THEN RAISE EXCEPTION 'TC2 save actor changed'; END IF;
 IF ev.result IS NOT NULL THEN RETURN ev.result; END IF;
 IF NOT EXISTS(SELECT FROM public.encounters n JOIN private.tc2_turn_research t ON t.encounter_id=n.id
 WHERE n.id=e AND n.status='active' AND t.epoch=ev.epoch)
 THEN RAISE EXCEPTION 'TC2 stale save event'; END IF;
 IF EXISTS(SELECT FROM private.p13_guarded_commands WHERE request_id=p_event)
 OR EXISTS(SELECT FROM public.encounter_command_requests WHERE request_id=p_event)
 THEN RAISE EXCEPTION 'TC2 save request conflict'; END IF;
 dc:=ev.dc;
 IF ev.damage IS NOT NULL THEN
  SELECT x.* INTO h FROM private.tc2_haste_instance x JOIN public.encounter_participants p ON p.id=x.actor
  WHERE x.cast_id=ev.cast_id AND x.concentration_caster=a AND p.encounter_id=e AND x.ended_epoch IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'TC2 stale concentration event'; END IF;
  dc:=least(30,greatest(10,ev.damage/2));
 END IF;
 IF ev.damage=0 THEN
  v:=jsonb_build_object('requestId',p_event,'noCheck',true);
 ELSE
  v:=private.tc2_original_save(a,ev.ability,dc,p_event,NULL);
  IF ev.damage IS NOT NULL AND NOT (v->>'success')::boolean THEN
   IF NOT private.tc2_end_haste(h.actor,h.cast_id,'concentration-lost') THEN RAISE EXCEPTION 'TC2 concentration termination failed'; END IF;
  END IF;
 END IF;
 UPDATE private.tc2_save_event SET result=v WHERE id=p_event;
 RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_save_event_v1(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_save_event_v1(uuid) TO authenticated;
NOTIFY pgrst,'reload schema';


-- Opt-in damage receipt binding for living concentrating targets.
CREATE TABLE private.tc2_damage_check_config(
 caster uuid PRIMARY KEY REFERENCES public.encounter_participants(id),
 bonus integer NOT NULL CHECK(bonus BETWEEN -100 AND 100),
 die1 integer NOT NULL CHECK(die1 BETWEEN 1 AND 20),die2 integer NOT NULL CHECK(die2 BETWEEN 1 AND 20)
);
CREATE TABLE private.tc2_damage_check_link(
 request uuid NOT NULL, event uuid NOT NULL UNIQUE REFERENCES private.tc2_save_event(id),
 encounter_id uuid NOT NULL REFERENCES public.encounters(id), cast_id uuid NOT NULL,
 PRIMARY KEY(request,cast_id)
);
REVOKE ALL ON private.tc2_damage_check_config,private.tc2_damage_check_link FROM PUBLIC,anon,authenticated;
-- Common mandatory response envelope; the existing damage link remains
-- the source-specific concentration evidence. No client writes the envelope.
ALTER TABLE private.tc2_save_event ADD UNIQUE(id,actor,epoch);
CREATE TABLE private.tc2_mandatory_response(
 event uuid PRIMARY KEY,
 encounter_id uuid NOT NULL REFERENCES public.encounters(id),
 actor uuid NOT NULL REFERENCES public.encounter_participants(id),
 epoch bigint NOT NULL,
 kind text NOT NULL CHECK(kind IN ('concentration','ability','death')),
 source_request uuid NOT NULL,
 cast_id uuid,
 FOREIGN KEY(event,actor,epoch) REFERENCES private.tc2_save_event(id,actor,epoch),
 CHECK((kind='concentration')=(cast_id IS NOT NULL))
);
CREATE UNIQUE INDEX tc2_ability_response_source_actor ON private.tc2_mandatory_response(source_request,actor) WHERE kind='ability';
CREATE INDEX tc2_mandatory_response_encounter ON private.tc2_mandatory_response(encounter_id,event);
REVOKE ALL ON private.tc2_mandatory_response FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION private.tc2_register_damage_response() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE s private.tc2_save_event%rowtype;
BEGIN
 SELECT * INTO STRICT s FROM private.tc2_save_event WHERE id=NEW.event;
 IF s.damage IS NULL OR s.cast_id IS DISTINCT FROM NEW.cast_id
 OR NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.id=s.actor AND p.encounter_id=NEW.encounter_id)
 THEN RAISE EXCEPTION 'TC2 concentration envelope mismatch'; END IF;
 INSERT INTO private.tc2_mandatory_response(event,encounter_id,actor,epoch,kind,source_request,cast_id)
 VALUES(NEW.event,NEW.encounter_id,s.actor,s.epoch,'concentration',NEW.request,NEW.cast_id);
 RETURN NEW;
END $$;
CREATE TRIGGER tc2_register_damage_response AFTER INSERT ON private.tc2_damage_check_link
 FOR EACH ROW EXECUTE FUNCTION private.tc2_register_damage_response();
REVOKE ALL ON FUNCTION private.tc2_register_damage_response() FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION private.tc2_pending_save(e uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT FROM private.tc2_mandatory_response l JOIN private.tc2_save_event s ON s.id=l.event
 WHERE l.encounter_id=e AND s.result IS NULL)
$$;
CREATE FUNCTION private.tc2_issue_damage_check(e uuid,t bigint,a uuid,r uuid,v jsonb) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE h private.tc2_haste_instance%rowtype; cfg private.tc2_damage_check_config%rowtype; n integer; event uuid;
BEGIN
 SELECT * INTO cfg FROM private.tc2_damage_check_config WHERE caster=a;
 IF NOT FOUND THEN RETURN; END IF;
 IF v->>'requestId' IS DISTINCT FROM r::text OR v->>'targetId' IS DISTINCT FROM a::text
 OR jsonb_typeof(v->'damage') IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'TC2 damage receipt mismatch'; END IF;
 n:=(v->>'damage')::integer;
 IF n<0 THEN RAISE EXCEPTION 'TC2 invalid damage receipt'; END IF;
 IF n=0 OR (v->>'hit')::boolean IS DISTINCT FROM true THEN RETURN; END IF;
 SELECT x.* INTO h FROM private.tc2_haste_instance x JOIN public.encounter_participants p ON p.id=x.actor
 WHERE x.concentration_caster=a AND x.ended_epoch IS NULL AND p.encounter_id=e;
 IF NOT FOUND THEN RETURN; END IF;
 IF (v->>'defeated')::boolean THEN
  PERFORM private.tc2_end_haste(h.actor,h.cast_id,'concentration-lost');
  RETURN;
 END IF;
 event:=gen_random_uuid();
 INSERT INTO private.tc2_save_event(id,actor,epoch,ability,damage,cast_id,bonus,die1,die2)
 VALUES(event,a,t,'con',n,h.cast_id,cfg.bonus,cfg.die1,cfg.die2);
 INSERT INTO private.tc2_damage_check_link VALUES(r,event,e,h.cast_id);
 PERFORM private.tc2_clock_reconcile_research(e);
END $$;
REVOKE ALL ON FUNCTION private.tc2_pending_save(uuid),private.tc2_issue_damage_check(uuid,bigint,uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated;

DO $bind$
DECLARE src text; fn text;
 receipt text:='UPDATE private.p13_guarded_commands SET result=v_result WHERE request_id=p_request;';
 hold text:='v_hold:=e.status=''paused'' OR EXISTS';
 ready text:='THEN RAISE EXCEPTION ''TC2 clock held, expired, or stale''; END IF;';
 finish text:='IF p_reason=''timeout'' AND (t.duration_seconds';
 save text:='UPDATE private.tc2_save_event SET result=v WHERE id=p_event;';
BEGIN
 src:=pg_get_functiondef('private.tc2_clock_reconcile_research(uuid)'::regprocedure);
 IF cardinality(string_to_array(src,hold))<>2 THEN RAISE EXCEPTION 'save clock hold drift'; END IF;
 EXECUTE replace(src,hold,'v_hold:=private.tc2_pending_save(p_e) OR e.status=''paused'' OR EXISTS');
 src:=pg_get_functiondef('private.tc2_clock_ready_research(uuid,uuid,bigint)'::regprocedure);
 IF cardinality(string_to_array(src,ready))<>2 THEN RAISE EXCEPTION 'save clock ready drift'; END IF;
 EXECUTE replace(src,ready,ready||' IF private.tc2_pending_save(p_e) THEN RAISE EXCEPTION ''TC2 mandatory save pending''; END IF;');
 src:=pg_get_functiondef('public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,finish))<>2 THEN RAISE EXCEPTION 'save end turn drift'; END IF;
 EXECUTE replace(src,finish,'IF private.tc2_pending_save(e.id) THEN RAISE EXCEPTION ''TC2 mandatory save pending''; END IF; '||finish);
 FOREACH fn IN ARRAY ARRAY['public.tc2_signed_weapon_receipt_v1(uuid,uuid,uuid,bigint,uuid)','public.tc2_signed_extra_attack_v1(text,uuid,uuid,uuid,bigint,uuid)'] LOOP
  src:=pg_get_functiondef(fn::regprocedure);
  IF cardinality(string_to_array(src,receipt))<>2 THEN RAISE EXCEPTION 'damage check receipt drift'; END IF;
  EXECUTE replace(src,receipt,'PERFORM private.tc2_issue_damage_check(e,p_epoch,p_target,p_request,v_result); '||receipt);
 END LOOP;
 src:=pg_get_functiondef('public.tc2_signed_save_event_v1(uuid)'::regprocedure);
 IF cardinality(string_to_array(src,save))<>2 THEN RAISE EXCEPTION 'save resolution drift'; END IF;
 EXECUTE replace(src,save,save||' IF EXISTS(SELECT FROM private.tc2_mandatory_response WHERE event=p_event) THEN PERFORM private.tc2_clock_reconcile_research(e); END IF;');
END $bind$;

-- The signed opportunity receipt has a nested original damage result.
-- Bind it before the defeat handoff changes the active epoch.
CREATE FUNCTION private.tc2_reaction_damage_check(e uuid,t bigint,m uuid,r uuid,v jsonb) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE d jsonb:=v#>'{attack,damage}';
BEGIN
 IF NOT EXISTS(SELECT FROM private.tc2_damage_check_config WHERE caster=m) THEN RETURN; END IF;
 IF v->>'requestId' IS DISTINCT FROM r::text OR v#>>'{attack,moverId}' IS DISTINCT FROM m::text
 OR d->>'targetId' IS DISTINCT FROM m::text OR jsonb_typeof(d->'damage') IS DISTINCT FROM 'number'
 OR jsonb_typeof(d->'defeated') IS DISTINCT FROM 'boolean'
 THEN RAISE EXCEPTION 'TC2 reaction damage receipt mismatch'; END IF;
 PERFORM private.tc2_issue_damage_check(e,t,m,r,jsonb_build_object(
 'requestId',r,'targetId',m,'damage',d->'damage','hit',v#>'{attack,hit}','defeated',d->'defeated'));
END $$;
REVOKE ALL ON FUNCTION private.tc2_reaction_damage_check(uuid,bigint,uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated;
DO $reactcheck$
DECLARE src text:=pg_get_functiondef('public.tc2_signed_reaction_receipt_v1(uuid,uuid,bigint,uuid)'::regprocedure);
 anchor text:='IF (SELECT is_defeated FROM public.encounter_participants WHERE id=m)';
BEGIN
 IF cardinality(string_to_array(src,anchor))<>2 THEN RAISE EXCEPTION 'reaction concentration anchor drift'; END IF;
 EXECUTE replace(src,anchor,'PERFORM private.tc2_reaction_damage_check(e,p_epoch,m,p_request,v_result); '||anchor);
END $reactcheck$;

-- Guiding Bolt is the only new damaging spell admitted in this stage.
ALTER TABLE public.character_spells ADD COLUMN IF NOT EXISTS attack_bonus_override integer;
ALTER TABLE public.encounter_timed_effects ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb,
 ADD COLUMN IF NOT EXISTS applied_round integer DEFAULT 0,
 ADD COLUMN IF NOT EXISTS applied_turn_index integer DEFAULT 0;
ALTER TABLE public.encounter_timed_effects ALTER COLUMN id SET DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS tc2_bolt_effect_identity ON public.encounter_timed_effects(participant_id,effect_key);
REVOKE ALL ON FUNCTION private.tc2_bolt_effect(uuid,uuid,text,integer,jsonb),
 private.tc2_bolt_original(uuid,uuid,uuid,integer,uuid) FROM PUBLIC,anon,authenticated;
DO $boltac$
DECLARE src text:=pg_get_functiondef('private.tc2_bolt_original(uuid,uuid,uuid,integer,uuid)'::regprocedure);
 anchor text:='coalesce(v_t.armor_class,10)+';
BEGIN
 IF cardinality(string_to_array(src,anchor))<>2 THEN RAISE EXCEPTION 'bolt AC drift'; END IF;
 EXECUTE replace(src,anchor,anchor||'private.tc2_haste_ac(v_t.id)+');
END $boltac$;

CREATE FUNCTION public.tc2_signed_bolt_v1(p_actor uuid,p_target uuid,p_assignment uuid,p_level integer,p_epoch bigint,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; c uuid; k text; g jsonb; v jsonb; d jsonb; before_count integer; after_count integer; available boolean;
BEGIN
 IF p_actor IS NULL OR p_target IS NULL OR p_actor=p_target OR p_assignment IS NULL OR p_level IS NULL
 OR p_level NOT BETWEEN 1 AND 9 OR p_epoch IS NULL OR p_request IS NULL THEN RAISE EXCEPTION 'TC2 invalid spell operands'; END IF;
 e:=private.tc2_clock_scope_research(p_actor);
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=e) THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 SELECT p.character_id,lower(s.spell_key) INTO c,k FROM public.encounter_participants p
 JOIN public.character_spells a ON a.character_id=p.character_id AND a.id=p_assignment
 JOIN public.spells_catalog s ON s.id=a.spell_id WHERE p.id=p_actor;
 IF k IS DISTINCT FROM 'guiding-bolt|xphb' THEN RAISE EXCEPTION 'TC2 unsupported spell'; END IF;
 g:=private.p13_guard_enter_v1(p_request,p_actor,p_target,'spell_single',jsonb_build_object(
 'family','spell_single','version','tc2-joined-v1','turnEpoch',p_epoch,'assignmentId',p_assignment,'targetId',p_target,'slotLevel',p_level,'spellKey',k));
 IF g->>'kind'='replay' THEN RETURN g->'result'; END IF;
 PERFORM private.tc2_clock_ready_research(e,p_actor,p_epoch);
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 SELECT action_available INTO available FROM public.encounter_participants WHERE id=p_actor;
 SELECT coalesce(sum(slots_remaining),0) INTO before_count FROM public.encounter_spell_slots WHERE participant_id=p_actor AND slot_level=p_level;
 PERFORM private.encounter_enforce_spell_slot_cast_turn_v1(p_actor,p_assignment,p_request);
 v:=private.tc2_bolt_original(p_actor,p_assignment,p_target,p_level,p_request);
 SELECT coalesce(sum(slots_remaining),0) INTO after_count FROM public.encounter_spell_slots WHERE participant_id=p_actor AND slot_level=p_level;
 d:=v->'damage';
 IF available IS DISTINCT FROM true OR (SELECT action_available FROM public.encounter_participants WHERE id=p_actor)
 OR after_count<>before_count-1 OR v->>'requestId' IS DISTINCT FROM p_request::text
 OR v->>'casterId' IS DISTINCT FROM p_actor::text OR v->>'targetId' IS DISTINCT FROM p_target::text
 OR v->>'assignmentId' IS DISTINCT FROM p_assignment::text OR v->>'spellKey' IS DISTINCT FROM k
 OR v->>'slotLevel' IS DISTINCT FROM p_level::text OR v->>'actionType' IS DISTINCT FROM 'action'
 OR jsonb_typeof(v->'hit') IS DISTINCT FROM 'boolean' OR d->>'targetId' IS DISTINCT FROM p_target::text
 OR jsonb_typeof(d->'damage') IS DISTINCT FROM 'number' OR jsonb_typeof(d->'defeated') IS DISTINCT FROM 'boolean'
 THEN RAISE EXCEPTION 'TC2 source bolt receipt mismatch'; END IF;
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 UPDATE private.tc2_turn_research SET acted=true WHERE encounter_id=e;
 PERFORM private.tc2_issue_damage_check(e,p_epoch,p_target,p_request,jsonb_build_object(
 'requestId',p_request,'targetId',p_target,'damage',d->'damage','hit',v->'hit','defeated',d->'defeated'));
 UPDATE private.p13_guarded_commands SET result=v WHERE request_id=p_request;
 RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_bolt_v1(uuid,uuid,uuid,integer,bigint,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_bolt_v1(uuid,uuid,uuid,integer,bigint,uuid) TO authenticated;
NOTIFY pgrst,'reload schema';

-- Controlled save and d4 inputs remain private disposable fixture data.
ALTER TABLE public.character_spells ADD COLUMN IF NOT EXISTS save_dc_override integer;
CREATE TABLE private.tc2_mind_config(
 actor uuid PRIMARY KEY REFERENCES public.encounter_participants(id),
 int_die integer NOT NULL CHECK(int_die BETWEEN 1 AND 20),
 int_bonus integer NOT NULL CHECK(int_bonus BETWEEN -100 AND 100),
 penalty_die integer NOT NULL CHECK(penalty_die BETWEEN 1 AND 4)
);
REVOKE ALL ON private.tc2_mind_config FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.tc2_consume_mind_penalty(a uuid) RETURNS integer
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE n integer;
BEGIN
 DELETE FROM public.encounter_timed_effects WHERE participant_id=a AND effect_key='mind_sliver_save_penalty';
 IF NOT FOUND THEN RETURN 0; END IF;
 SELECT penalty_die INTO n FROM private.tc2_mind_config WHERE actor=a;
 RETURN coalesce(n,floor(random()*4)::integer+1);
END $$;
REVOKE ALL ON FUNCTION private.tc2_consume_mind_penalty(uuid) FROM PUBLIC,anon,authenticated;

DO $mind$
DECLARE src text;
 save_decl text:='v_roll integer; v_total integer; v_result jsonb;';
 save_total text:='v_total:=v_roll+coalesce((v_profile->>''saveBonus'')::integer,0)+v_cover;';
 mind_roll text:='v_save_roll:=floor(random()*20)::integer+1;';
 mind_total text:='v_save_total:=v_save_roll+v_save_bonus;';
 mind_profile text:='v_save_profile:=public.encounter_saving_throw_profile_internal_v1(v_t.id,''int'');';
BEGIN
 src:=pg_get_functiondef('private.tc2_original_save(uuid,text,integer,uuid,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,save_decl))<>2 OR cardinality(string_to_array(src,save_total))<>2
 OR cardinality(string_to_array(src,'''total'',v_total'))<>2 THEN RAISE EXCEPTION 'save penalty drift'; END IF;
 src:=replace(src,save_decl,save_decl||' v_penalty integer;');
 src:=replace(src,save_total,'v_penalty:=private.tc2_consume_mind_penalty(v_p.id); '||save_total);
 EXECUTE replace(replace(src,save_total,replace(save_total,'+v_cover;','+v_cover-v_penalty;')),'''total'',v_total','''total'',v_total,''mindSliverPenalty'',v_penalty');
 src:=pg_get_functiondef('private.tc2_mind_original(uuid,uuid,uuid,integer,uuid)'::regprocedure);
 IF cardinality(string_to_array(src,mind_roll))<>2 OR cardinality(string_to_array(src,mind_profile))<>2
 OR cardinality(string_to_array(src,mind_total))<>2 OR cardinality(string_to_array(src,'v_save_total integer;'))<>2
 OR cardinality(string_to_array(src,'''saveTotal'',v_save_total'))<>2 THEN RAISE EXCEPTION 'mind source drift'; END IF;
 src:=replace(src,mind_profile,'SELECT jsonb_build_object(''saveBonus'',int_bonus,''ability'',''int'') INTO STRICT v_save_profile FROM private.tc2_mind_config WHERE actor=v_t.id;');
 src:=replace(src,mind_roll,'SELECT int_die INTO STRICT v_save_roll FROM private.tc2_mind_config WHERE actor=v_t.id;');
 src:=replace(src,'v_save_total integer;','v_save_total integer; v_penalty integer;');
 src:=replace(src,mind_total,'v_penalty:=private.tc2_consume_mind_penalty(v_t.id); v_save_total:=v_save_roll+v_save_bonus-v_penalty;');
 EXECUTE replace(src,'''saveTotal'',v_save_total','''saveTotal'',v_save_total,''mindSliverPenalty'',v_penalty');
END $mind$;
REVOKE ALL ON FUNCTION private.tc2_mind_original(uuid,uuid,uuid,integer,uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.tc2_signed_mind_v1(p_actor uuid,p_target uuid,p_assignment uuid,p_epoch bigint,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; c uuid; k text; g jsonb; v jsonb; d jsonb; before_count integer; after_count integer; available boolean;
BEGIN
 IF p_actor IS NULL OR p_target IS NULL OR p_actor=p_target OR p_assignment IS NULL OR p_epoch IS NULL OR p_request IS NULL
 THEN RAISE EXCEPTION 'TC2 invalid spell operands'; END IF;
 e:=private.tc2_clock_scope_research(p_actor);
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=e) THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 SELECT p.character_id,lower(s.spell_key) INTO c,k FROM public.encounter_participants p
 JOIN public.character_spells a ON a.character_id=p.character_id AND a.id=p_assignment
 JOIN public.spells_catalog s ON s.id=a.spell_id WHERE p.id=p_actor;
 IF k IS DISTINCT FROM 'mind-sliver|xphb' THEN RAISE EXCEPTION 'TC2 unsupported spell'; END IF;
 g:=private.p13_guard_enter_v1(p_request,p_actor,p_target,'spell_single',jsonb_build_object(
 'family','spell_single','version','tc2-joined-v1','turnEpoch',p_epoch,'assignmentId',p_assignment,'targetId',p_target,'slotLevel',0,'spellKey',k));
 IF g->>'kind'='replay' THEN RETURN g->'result'; END IF;
 PERFORM private.tc2_clock_ready_research(e,p_actor,p_epoch);
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 SELECT action_available INTO available FROM public.encounter_participants WHERE id=p_actor;
 SELECT coalesce(sum(slots_remaining),0) INTO before_count FROM public.encounter_spell_slots WHERE participant_id=p_actor;
 v:=private.tc2_mind_original(p_actor,p_assignment,p_target,0,p_request);
 SELECT coalesce(sum(slots_remaining),0) INTO after_count FROM public.encounter_spell_slots WHERE participant_id=p_actor;
 d:=v->'damage';
 IF available IS DISTINCT FROM true OR (SELECT action_available FROM public.encounter_participants WHERE id=p_actor)
 OR after_count<>before_count OR v->>'requestId' IS DISTINCT FROM p_request::text
 OR v->>'casterId' IS DISTINCT FROM p_actor::text OR v->>'targetId' IS DISTINCT FROM p_target::text
 OR v->>'assignmentId' IS DISTINCT FROM p_assignment::text OR v->>'spellKey' IS DISTINCT FROM k
 OR v->>'slotLevel' IS NOT NULL OR v->>'actionType' IS DISTINCT FROM 'action'
 OR v->>'saveAbility' IS DISTINCT FROM 'int' OR jsonb_typeof(v->'saveSuccess') IS DISTINCT FROM 'boolean'
 OR d->>'targetId' IS DISTINCT FROM p_target::text OR jsonb_typeof(d->'damage') IS DISTINCT FROM 'number'
 OR jsonb_typeof(d->'defeated') IS DISTINCT FROM 'boolean' THEN RAISE EXCEPTION 'TC2 source mind receipt mismatch'; END IF;
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 UPDATE private.tc2_turn_research SET acted=true WHERE encounter_id=e;
 PERFORM private.tc2_issue_damage_check(e,p_epoch,p_target,p_request,jsonb_build_object(
 'requestId',p_request,'targetId',p_target,'damage',d->'damage','hit',NOT (v->>'saveSuccess')::boolean,'defeated',d->'defeated'));
 UPDATE private.p13_guarded_commands SET result=v WHERE request_id=p_request;
 RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_mind_v1(uuid,uuid,uuid,bigint,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_mind_v1(uuid,uuid,uuid,bigint,uuid) TO authenticated;
NOTIFY pgrst,'reload schema';


-- Bounded signed directional area witness. Original source geometry, slot,
-- damage, and action expenditure; private deterministic save/damage inputs.
-- Hidden or removed roster remains unsupported (including receipt replay).
CREATE TABLE private.tc2_cone_save_config(
 actor uuid PRIMARY KEY REFERENCES public.encounter_participants(id),
 die integer NOT NULL CHECK(die BETWEEN 1 AND 20),
 bonus integer NOT NULL CHECK(bonus BETWEEN -100 AND 100)
);
REVOKE ALL ON private.tc2_cone_save_config FROM PUBLIC,anon,authenticated;
DO $cone$
DECLARE src text:=pg_get_functiondef('private.tc2_cone_original(uuid,uuid,integer,integer,uuid)'::regprocedure);
 profile text:='v_save_profile:=public.encounter_saving_throw_profile_internal_v1(v_t.id,''dex'');';
 face text:='v_save_roll:=floor(random()*20)::integer+1;';
 die text:='v_shared_damage_roll:=v_shared_damage_roll+floor(random()*6)::integer+1;';
 context text:='v_targeting:=private.encounter_hex_targeting_context_v1(';
 damage text:='v_damage:=public.encounter_apply_damage_internal_v1(v_t.id,v_raw_damage,''fire'');';
BEGIN
 IF cardinality(string_to_array(src,profile))<>2 OR cardinality(string_to_array(src,face))<>2
 OR cardinality(string_to_array(src,die))<>2 OR cardinality(string_to_array(src,damage))<>2
 OR cardinality(string_to_array(src,context))<>2 THEN RAISE EXCEPTION 'TC2 cone source drift'; END IF;
 -- Reuse the reduced per-target LOS fixture, not a claim of terrain parity.
 src:=replace(src,context||E'\n      v_e.id,v_c.q,v_c.r,v_t.q,v_t.r\n    );',
 'v_targeting:=public.encounter_targeting_context_internal_v1(v_c.id,v_t.id);');
 IF position(context IN src)>0 THEN RAISE EXCEPTION 'TC2 cone context drift'; END IF;
 IF cardinality(string_to_array(src,'v_profile:=public.encounter_spellcasting_profile_v1(v_c.id);'))<>2 THEN RAISE EXCEPTION 'TC2 cone casting profile drift'; END IF;
 src:=replace(src,'v_profile:=public.encounter_spellcasting_profile_v1(v_c.id);',
 'v_profile:=public.encounter_spellcasting_profile_v1(v_c.id)||jsonb_build_object(''castingAbility'',(SELECT c.spellcasting_ability FROM public.character_progression g JOIN public.class_catalog c ON c.id=g.class_id WHERE g.character_id=v_c.character_id));');
 src:=replace(src,profile,'SELECT jsonb_build_object(''saveBonus'',bonus,''ability'',''dex'') INTO STRICT v_save_profile FROM private.tc2_cone_save_config WHERE actor=v_t.id;');
 src:=replace(src,face,'SELECT die INTO STRICT v_save_roll FROM private.tc2_cone_save_config WHERE actor=v_t.id; v_save_profile:=v_save_profile||jsonb_build_object(''savePenalty'',private.tc2_consume_mind_penalty(v_t.id)); v_save_bonus:=v_save_bonus-(v_save_profile->>''savePenalty'')::integer;');
 src:=replace(src,die,'v_shared_damage_roll:=v_shared_damage_roll+6;');
 -- Bind each source damage before the visibility projection, including
 -- successful half-damage saves. The same transaction owns every event.
 EXECUTE replace(src,damage,damage||'
 IF v_damage->>''targetId'' IS DISTINCT FROM v_t.id::text OR jsonb_typeof(v_damage->''damage'') IS DISTINCT FROM ''number''
 OR jsonb_typeof(v_damage->''defeated'') IS DISTINCT FROM ''boolean'' THEN RAISE EXCEPTION ''TC2 cone damage receipt mismatch''; END IF;
 PERFORM private.tc2_issue_damage_check(v_e.id,(SELECT epoch FROM private.tc2_turn_research WHERE encounter_id=v_e.id),v_t.id,p_request_id,
 jsonb_build_object(''requestId'',p_request_id,''targetId'',v_t.id,''damage'',v_damage->''damage'',''hit'',true,''defeated'',v_damage->''defeated''));');
END $cone$;
REVOKE ALL ON FUNCTION private.tc2_cone_original(uuid,uuid,integer,integer,uuid),
 private.tc2_cone_geometry(integer,integer,integer) FROM PUBLIC,anon,authenticated;
ALTER TABLE private.p13_guarded_commands DROP CONSTRAINT p13_guarded_commands_family_check;
ALTER TABLE private.p13_guarded_commands ADD CONSTRAINT p13_guarded_commands_family_check
 CHECK(family IN ('spell_single','core_action','end_turn','move','reaction','weapon_attack','spell_directional'));
DO $family$
DECLARE src text:=pg_get_functiondef('private.p13_guard_enter_v1(uuid,uuid,uuid,text,jsonb)'::regprocedure);
 k text:='p_family NOT IN (''spell_single'',''core_action'',''end_turn'',''move'',''reaction'',''weapon_attack'')';
BEGIN
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 area family drift'; END IF;
 EXECUTE replace(src,k,replace(k,'''weapon_attack'')','''weapon_attack'',''spell_directional'')'));
END $family$;
CREATE FUNCTION public.tc2_signed_cone_v1(p_actor uuid,p_assignment uuid,p_direction integer,p_level integer,p_epoch bigint,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; c uuid; k text; g jsonb; v jsonb; before_count integer; after_count integer; available boolean;
BEGIN
 IF p_actor IS NULL OR p_assignment IS NULL OR p_direction IS NULL OR p_direction NOT BETWEEN 0 AND 5
 OR p_level IS NULL OR p_level NOT BETWEEN 1 AND 9 OR p_epoch IS NULL OR p_request IS NULL THEN RAISE EXCEPTION 'TC2 invalid cone operands'; END IF;
 e:=private.tc2_clock_scope_research(p_actor);
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=e) THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 -- This intentionally narrow research stage rejects unsupported hidden and
 -- removed members rather than serving a stale unredacted area receipt.
 IF EXISTS(SELECT FROM public.encounter_participants WHERE encounter_id=e AND (is_hidden OR tc2_removed))
 THEN RAISE EXCEPTION 'TC2 area unavailable' USING ERRCODE='42501'; END IF;
 SELECT p.character_id,lower(s.spell_key) INTO c,k FROM public.encounter_participants p
 JOIN public.character_spells a ON a.character_id=p.character_id AND a.id=p_assignment
 JOIN public.spells_catalog s ON s.id=a.spell_id WHERE p.id=p_actor;
 IF k IS DISTINCT FROM 'burning-hands|xphb' THEN RAISE EXCEPTION 'TC2 unsupported spell'; END IF;
 g:=private.p13_guard_enter_v1(p_request,p_actor,NULL,'spell_directional',jsonb_build_object(
 'family','spell_directional','version','tc2-joined-v1','turnEpoch',p_epoch,'assignmentId',p_assignment,'direction',p_direction,'slotLevel',p_level,'spellKey',k));
 IF g->>'kind'='replay' THEN
  IF EXISTS(SELECT FROM jsonb_array_elements(g->'result'->'targets') t
   WHERE NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.id=(t->>'targetId')::uuid AND p.encounter_id=e AND NOT p.is_hidden AND NOT p.tc2_removed))
  THEN RAISE EXCEPTION 'TC2 area unavailable' USING ERRCODE='42501'; END IF;
  RETURN g->'result';
 END IF;
 PERFORM private.tc2_clock_ready_research(e,p_actor,p_epoch);
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 SELECT action_available INTO available FROM public.encounter_participants WHERE id=p_actor;
 SELECT coalesce(sum(slots_remaining),0) INTO before_count FROM public.encounter_spell_slots WHERE participant_id=p_actor AND slot_level=p_level;
 v:=private.tc2_cone_original(p_actor,p_assignment,p_direction,p_level,p_request);
 SELECT coalesce(sum(slots_remaining),0) INTO after_count FROM public.encounter_spell_slots WHERE participant_id=p_actor AND slot_level=p_level;
 IF available IS DISTINCT FROM true OR (SELECT action_available FROM public.encounter_participants WHERE id=p_actor)
 OR after_count<>before_count-1 OR v->>'requestId' IS DISTINCT FROM p_request::text
 OR v->>'casterId' IS DISTINCT FROM p_actor::text OR v->>'assignmentId' IS DISTINCT FROM p_assignment::text
 OR lower(v->>'spellKey') IS DISTINCT FROM k OR v->>'slotLevel' IS DISTINCT FROM p_level::text
 OR v->>'direction' IS DISTINCT FROM p_direction::text OR v->>'actionType' IS DISTINCT FROM 'action'
 OR jsonb_typeof(v->'targets') IS DISTINCT FROM 'array'
 THEN RAISE EXCEPTION 'TC2 source cone receipt mismatch'; END IF;
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 UPDATE private.tc2_turn_research SET acted=true WHERE encounter_id=e;
 UPDATE private.p13_guarded_commands SET result=v WHERE request_id=p_request;
 RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_cone_v1(uuid,uuid,integer,integer,bigint,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_cone_v1(uuid,uuid,integer,integer,bigint,uuid) TO authenticated;
NOTIFY pgrst,'reload schema';


-- Ten-second mandatory response deadline, only linked damage checks in this
-- stage. No scheduler, hosted roles, or production migration. Clock time is
-- obtained from the database; no authenticated caller supplies it or dice.
CREATE TABLE private.tc2_save_deadline(
 event uuid PRIMARY KEY REFERENCES private.tc2_mandatory_response(event),
 issued_at timestamptz NOT NULL,
 created_xact xid8 NOT NULL DEFAULT pg_current_xact_id(),
 armed_at timestamptz,
 due_at timestamptz,
 held_remaining_ms bigint CHECK(held_remaining_ms BETWEEN 0 AND 10000),
 resolved_at timestamptz,
 resolution_mode text CHECK(resolution_mode IN ('manual','timeout','cancelled')),
 resolved_by uuid,
 CHECK((resolved_at IS NULL AND resolution_mode IS NULL AND resolved_by IS NULL
    AND ((armed_at IS NULL AND due_at IS NULL AND held_remaining_ms IS NULL)
     OR (armed_at IS NOT NULL AND ((due_at IS NULL)<>(held_remaining_ms IS NULL)))))
 OR (resolved_at IS NOT NULL AND due_at IS NULL AND held_remaining_ms IS NULL
    AND resolution_mode IS NOT NULL AND ((resolution_mode IN ('manual','cancelled'))=(resolved_by IS NOT NULL))
    AND (resolution_mode<>'timeout' OR armed_at IS NOT NULL))),
 CHECK(armed_at IS NULL OR armed_at>=issued_at)
);
REVOKE ALL ON private.tc2_save_deadline FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.tc2_create_save_deadline() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE n timestamptz:=clock_timestamp();
BEGIN
 -- Staged with the source damage transaction. No clock starts until a
 -- separate trusted transaction observes and arms the committed event.
 INSERT INTO private.tc2_save_deadline(event,issued_at) VALUES(NEW.event,n);
 RETURN NEW;
END $$;
CREATE TRIGGER tc2_create_save_deadline AFTER INSERT ON private.tc2_mandatory_response
 FOR EACH ROW EXECUTE FUNCTION private.tc2_create_save_deadline();
REVOKE ALL ON FUNCTION private.tc2_create_save_deadline() FROM PUBLIC,anon,authenticated,service_role;

-- Only an actual DM pause freezes response clocks. The normal turn held for
-- mandatory responses, or disconnect/pending transfer, is not a DM pause.
CREATE FUNCTION private.tc2_reconcile_save_deadlines(e uuid, paused boolean)
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE n timestamptz:=clock_timestamp();
BEGIN
 IF paused THEN
  UPDATE private.tc2_save_deadline d SET
   held_remaining_ms=greatest(0,least(10000,floor(extract(epoch FROM (d.due_at-n))*1000)::bigint)),due_at=NULL
  FROM private.tc2_mandatory_response l
  WHERE l.event=d.event AND l.encounter_id=e AND d.resolved_at IS NULL AND d.due_at IS NOT NULL;
 ELSE
  UPDATE private.tc2_save_deadline d SET
   due_at=n+make_interval(secs=>d.held_remaining_ms::double precision/1000),held_remaining_ms=NULL
  FROM private.tc2_mandatory_response l
  WHERE l.event=d.event AND l.encounter_id=e AND d.resolved_at IS NULL AND d.held_remaining_ms IS NOT NULL;
 END IF;
END $$;
REVOKE ALL ON FUNCTION private.tc2_reconcile_save_deadlines(uuid,boolean) FROM PUBLIC,anon,authenticated,service_role;
DO $deadline_clock$
DECLARE src text:=pg_get_functiondef('private.tc2_clock_reconcile_research(uuid)'::regprocedure);
 k text:='IF t.duration_seconds IS NULL THEN RETURN; END IF;';
BEGIN
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 response clock drift'; END IF;
 EXECUTE replace(src,k,'PERFORM private.tc2_reconcile_save_deadlines(p_e,e.status=''paused''); '||k);
END $deadline_clock$;

-- Derive a worker-only copy of the exact existing private save processor.
-- The worker cannot use client-authenticated claims, and both its caller
-- and the copy deny all API roles. The sole removed source guard is the
-- player-controller check; the private event/encounter/epoch/deadline gate
-- takes its place. No role or JWT impersonation.
DO $worker_source$
DECLARE src text:=pg_get_functiondef('private.tc2_original_save(uuid,text,integer,uuid,uuid)'::regprocedure);
 k text:='if v_role<>''service_role'' and not public.encounter_can_control_participant_v1(v_p.id) then raise exception ''Not authorized to roll this participant''''s save''; end if;';
BEGIN
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 save worker source drift'; END IF;
 src:=replace(src,'FUNCTION private.tc2_original_save(','FUNCTION private.tc2_worker_original_save(');
 EXECUTE replace(src,k,'if v_uid is not null or v_role<>'''' then raise exception ''TC2 worker cannot run with JWT claims''; end if;');
END $worker_source$;
REVOKE ALL ON FUNCTION private.tc2_worker_original_save(uuid,text,integer,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

-- Reuse the already verified cast identity, save result, damage-based DC,
-- rider consumption, and clock reconciliation in a common private resolver.
-- The two entry points both lock E/C/P/T before calling it. Event and
-- deadline are checked after those locks, and result/audit are atomic.
DO $common$
DECLARE src text:=pg_get_functiondef('public.tc2_signed_save_event_v1(uuid)'::regprocedure);
 decl text:='e uuid; a uuid; dc integer; v jsonb;';
 scope text:='e:=private.tc2_clock_scope_research(a);';
 ready text:='IF ev.result IS NOT NULL THEN RETURN ev.result; END IF;';
 roll text:='v:=private.tc2_original_save(a,ev.ability,dc,p_event,NULL);';
 persist text:='UPDATE private.tc2_save_event SET result=v WHERE id=p_event;';
BEGIN
 IF cardinality(string_to_array(src,decl))<>2 OR cardinality(string_to_array(src,scope))<>2
 OR cardinality(string_to_array(src,ready))<>2 OR cardinality(string_to_array(src,roll))<>2
 OR cardinality(string_to_array(src,persist))<>2 THEN RAISE EXCEPTION 'TC2 common save drift'; END IF;
 src:=replace(src,'FUNCTION public.tc2_signed_save_event_v1(p_event uuid)','FUNCTION private.tc2_resolve_response(p_event uuid,p_e uuid,p_automatic boolean)');
 src:=replace(src,decl,decl||' d private.tc2_save_deadline%rowtype; n timestamptz;');
 src:=replace(src,scope,'e:=p_e; IF NOT EXISTS(SELECT FROM public.encounter_participants WHERE id=a AND encounter_id=e AND NOT tc2_removed) THEN RAISE EXCEPTION ''TC2 save actor unavailable''; END IF;');
 src:=replace(src,ready,ready||'
 SELECT * INTO d FROM private.tc2_save_deadline WHERE event=p_event FOR UPDATE;
 n:=clock_timestamp();
 IF p_automatic AND NOT FOUND THEN RAISE EXCEPTION ''TC2 not a timed mandatory save''; END IF;
 IF d.event IS NOT NULL THEN
  IF NOT EXISTS(SELECT FROM private.tc2_mandatory_response m WHERE m.event=p_event
    AND m.encounter_id=e AND m.actor=a AND m.epoch=ev.epoch
    AND ((m.kind=''concentration'' AND ev.damage IS NOT NULL AND m.cast_id=ev.cast_id
      AND EXISTS(SELECT FROM private.tc2_damage_check_link l WHERE l.event=m.event AND l.request=m.source_request AND l.encounter_id=e AND l.cast_id=m.cast_id))
     OR (m.kind=''ability'' AND ev.damage IS NULL AND ev.dc IS NOT NULL)))
  THEN RAISE EXCEPTION ''TC2 mandatory envelope mismatch''; END IF;
  IF d.resolved_at IS NOT NULL OR d.held_remaining_ms IS NOT NULL THEN RAISE EXCEPTION ''TC2 response held or inconsistent''; END IF;
  IF d.armed_at IS NULL THEN
   IF p_automatic THEN RAISE EXCEPTION ''TC2 response not armed''; END IF;
  ELSE
   IF d.due_at IS NULL THEN RAISE EXCEPTION ''TC2 response held or inconsistent''; END IF;
   IF p_automatic AND n<d.due_at THEN RAISE EXCEPTION ''TC2 response not due''; END IF;
   IF NOT p_automatic AND n>=d.due_at THEN RAISE EXCEPTION ''TC2 response deadline elapsed''; END IF;
  END IF;
 END IF;');
 src:=replace(src,roll,'IF p_automatic THEN v:=private.tc2_worker_original_save(a,ev.ability,dc,p_event,NULL); ELSE '||roll||' END IF;');
 src:=replace(src,persist,persist||'
 IF d.event IS NOT NULL THEN
  UPDATE private.tc2_save_deadline SET resolved_at=clock_timestamp(),due_at=NULL,held_remaining_ms=NULL,
   resolution_mode=CASE WHEN p_automatic THEN ''timeout'' ELSE ''manual'' END,
   resolved_by=CASE WHEN p_automatic THEN NULL ELSE auth.uid() END WHERE event=p_event;
 END IF;');
 EXECUTE src;
END $common$;
REVOKE ALL ON FUNCTION private.tc2_resolve_response(uuid,uuid,boolean) FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.tc2_signed_save_event_v1(p_event uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE a uuid; e uuid;
BEGIN
 SELECT actor INTO a FROM private.tc2_save_event WHERE id=p_event;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 save event unavailable'; END IF;
 e:=private.tc2_clock_scope_research(a);
 RETURN private.tc2_resolve_response(p_event,e,false);
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_save_event_v1(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_save_event_v1(uuid) TO authenticated;

-- Invocation from private owner-only disposable worker, not a client RPC.
-- Exact replay is safe, a premature/paused/stale event cannot mutate.
CREATE FUNCTION private.tc2_due_save_tick(p_event uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid;
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 worker cannot run with JWT claims'; END IF;
 SELECT encounter_id INTO e FROM private.tc2_mandatory_response WHERE event=p_event;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 not a timed mandatory save'; END IF;
 PERFORM private.tc2_bridge_clock_lock(e);
 RETURN private.tc2_resolve_response(p_event,e,true);
END $$;
REVOKE ALL ON FUNCTION private.tc2_due_save_tick(uuid) FROM PUBLIC,anon,authenticated,service_role;

-- Do not orphan unresolved mandatory events by moving the epoch or releasing
-- reservations. This narrow witness rejects removal/finish until resolution;
-- audited cancellation/GM override is a later explicit policy.
DO $pending_lifecycle$
DECLARE src text; k text;
BEGIN
 src:=pg_get_functiondef('public.tc2_signed_remove_v1(uuid,uuid,bigint)'::regprocedure);
 k:='PERFORM private.tc2_bridge_clock_lock(p_e);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 response removal guard drift'; END IF;
 EXECUTE replace(src,k,k||' IF private.tc2_pending_save(p_e) THEN RAISE EXCEPTION ''TC2 mandatory save pending''; END IF;');
 src:=pg_get_functiondef('private.tc2_bridge_clock_finish(uuid)'::regprocedure);
 k:='PERFORM private.tc2_bridge_clock_lock(p_e);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 response finish guard drift'; END IF;
 EXECUTE replace(src,k,k||' IF private.tc2_pending_save(p_e) THEN RAISE EXCEPTION ''TC2 mandatory save pending''; END IF;');
END $pending_lifecycle$;
NOTIFY pgrst,'reload schema';


-- Current-controller countdown projection only; clients may display it but
-- cannot author deadlines or decide authoritative expiration.
CREATE FUNCTION public.tc2_signed_save_deadline_v1(p_event uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE a uuid; e uuid; d private.tc2_save_deadline%rowtype;
BEGIN
 SELECT actor INTO a FROM private.tc2_save_event WHERE id=p_event;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 save event unavailable'; END IF;
 e:=private.tc2_clock_scope_research(a);
 SELECT t.* INTO d FROM private.tc2_save_deadline t JOIN private.tc2_mandatory_response l ON l.event=t.event
 WHERE l.encounter_id=e AND t.event=p_event;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 save event unavailable'; END IF;
 RETURN jsonb_build_object('eventId',d.event,'serverNow',clock_timestamp(),'dueAt',d.due_at,
 'heldRemainingMs',d.held_remaining_ms,'armedAt',d.armed_at,'resolvedAt',d.resolved_at,'resolutionMode',d.resolution_mode);
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_save_deadline_v1(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_save_deadline_v1(uuid) TO authenticated;
NOTIFY pgrst,'reload schema';


-- Bounded private due-event queue research. Discovery is a read-only snapshot;
-- dispatch acquires E first, then the established sorted C/P/T locks and
-- rechecks the exact event, epoch and timestamp. No lease can hold a turn
-- indefinitely: a crashed worker holds no durable claim. One transaction
-- per event, never dispatch the entire batch inside one SQL transaction.
CREATE TABLE private.tc2_save_retry(
 event uuid PRIMARY KEY REFERENCES private.tc2_save_deadline(event),
 failures integer NOT NULL CHECK(failures BETWEEN 1 AND 1000000),
 last_sqlstate text NOT NULL CHECK(length(last_sqlstate)=5),
 last_failure_at timestamptz NOT NULL,
 retry_after timestamptz NOT NULL
);
REVOKE ALL ON private.tc2_save_retry FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX tc2_save_due_idx ON private.tc2_save_deadline(due_at,event)
 WHERE resolved_at IS NULL AND due_at IS NOT NULL;

CREATE FUNCTION private.tc2_due_save_candidates(p_limit integer) RETURNS TABLE(
 event_id uuid, encounter_id uuid, turn_epoch bigint, due_at timestamptz
) LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE n timestamptz:=clock_timestamp();
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 worker cannot run with JWT claims'; END IF;
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 32 THEN RAISE EXCEPTION 'TC2 invalid worker batch limit'; END IF;
 RETURN QUERY
 WITH eligible AS (
  SELECT d.event,l.encounter_id,s.epoch,d.due_at,
    row_number() OVER(PARTITION BY l.encounter_id ORDER BY d.due_at,d.event) AS priority
  FROM private.tc2_save_deadline d
  JOIN private.tc2_mandatory_response l ON l.event=d.event
  JOIN private.tc2_save_event s ON s.id=d.event
  JOIN private.tc2_signed_bridge_scope sc ON sc.encounter_id=l.encounter_id
  JOIN public.encounters e ON e.id=l.encounter_id AND e.status='active'
  JOIN private.tc2_turn_research t ON t.encounter_id=e.id AND t.epoch=s.epoch
  JOIN public.encounter_participants p ON p.id=s.actor AND p.encounter_id=e.id AND NOT p.tc2_removed
  LEFT JOIN private.tc2_save_retry r ON r.event=d.event
  WHERE d.resolved_at IS NULL AND s.result IS NULL AND d.due_at<=n
   AND (r.retry_after IS NULL OR r.retry_after<=n)
 )
 SELECT x.event,x.encounter_id,x.epoch,x.due_at FROM eligible x
 ORDER BY x.priority,x.due_at,x.event LIMIT p_limit;
END $$;
REVOKE ALL ON FUNCTION private.tc2_due_save_candidates(integer) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.tc2_dispatch_due_save(p_event uuid,p_encounter uuid,p_epoch bigint,p_due_at timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE n timestamptz; v jsonb; state text; attempt integer;
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 worker cannot run with JWT claims'; END IF;
 IF p_event IS NULL OR p_encounter IS NULL OR p_epoch IS NULL OR p_due_at IS NULL
 THEN RAISE EXCEPTION 'TC2 invalid worker candidate'; END IF;
 -- Never lock an unrelated encounter using a misrouted candidate.
 IF NOT EXISTS(SELECT FROM private.tc2_mandatory_response WHERE event=p_event AND encounter_id=p_encounter)
 THEN RETURN jsonb_build_object('eventId',p_event,'status','stale'); END IF;
 -- Nonblocking E acquisition avoids a busy encounter monopolizing a poll.
 -- Other locks retain original ordered acquisition inside the joined helper.
 PERFORM id FROM public.encounters WHERE id=p_encounter FOR UPDATE SKIP LOCKED;
 IF NOT FOUND THEN RETURN jsonb_build_object('eventId',p_event,'status','busy'); END IF;
 PERFORM private.tc2_bridge_clock_lock(p_encounter);
 n:=clock_timestamp();
 IF NOT EXISTS(
  SELECT FROM private.tc2_save_deadline d
  JOIN private.tc2_mandatory_response l ON l.event=d.event
  JOIN private.tc2_save_event s ON s.id=d.event
  JOIN private.tc2_signed_bridge_scope sc ON sc.encounter_id=l.encounter_id
  JOIN public.encounters e ON e.id=l.encounter_id AND e.status='active'
  JOIN private.tc2_turn_research t ON t.encounter_id=e.id AND t.epoch=s.epoch
  JOIN public.encounter_participants p ON p.id=s.actor AND p.encounter_id=e.id AND NOT p.tc2_removed
  LEFT JOIN private.tc2_save_retry r ON r.event=d.event
  WHERE d.event=p_event AND l.encounter_id=p_encounter AND s.epoch=p_epoch
   AND d.due_at=p_due_at AND d.due_at<=n AND d.resolved_at IS NULL AND s.result IS NULL
   AND (r.retry_after IS NULL OR r.retry_after<=n)
 ) THEN RETURN jsonb_build_object('eventId',p_event,'status','stale'); END IF;
 -- Subtransaction: any failure in exact source, receipt, rider, clock or
 -- audit rolls the event back. Persist only a private sanitized retry record.
 BEGIN
  v:=private.tc2_resolve_response(p_event,p_encounter,true);
 EXCEPTION WHEN OTHERS THEN
  GET STACKED DIAGNOSTICS state=RETURNED_SQLSTATE;
  n:=clock_timestamp();
  INSERT INTO private.tc2_save_retry AS r0(event,failures,last_sqlstate,last_failure_at,retry_after)
  VALUES(p_event,1,state,n,n+interval '1 second')
  ON CONFLICT(event) DO UPDATE SET failures=least(1000000,r0.failures+1),
   last_sqlstate=excluded.last_sqlstate,last_failure_at=excluded.last_failure_at,retry_after=excluded.retry_after
  RETURNING failures INTO attempt;
  UPDATE private.tc2_save_retry SET retry_after=n+make_interval(secs=>least(30,power(2,least(5,attempt-1)))::double precision)
  WHERE event=p_event;
  RETURN jsonb_build_object('eventId',p_event,'status','retry','attempt',attempt);
 END;
 -- Existing deadline audit is authoritative; no dice or hidden metadata
 -- emitted to the dispatch loop. Historical retry row is retained privately.
 RETURN jsonb_build_object('eventId',p_event,'status','resolved');
END $$;
REVOKE ALL ON FUNCTION private.tc2_dispatch_due_save(uuid,uuid,bigint,timestamptz) FROM PUBLIC,anon,authenticated,service_role;

-- Signed current-controller discovery, not an encounter-wide event listing.
-- The UI may use this list to find response IDs without reading private rows.
CREATE FUNCTION public.tc2_signed_pending_saves_v1(p_actor uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; n timestamptz; items jsonb;
BEGIN
 e:=private.tc2_clock_scope_research(p_actor);
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=e) THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 n:=clock_timestamp();
 SELECT coalesce(jsonb_agg(jsonb_build_object('eventId',d.event,'kind',l.kind,'ability',s.ability,
 'dueAt',d.due_at,'armedAt',d.armed_at,'heldRemainingMs',d.held_remaining_ms) ORDER BY d.issued_at,d.event),'[]'::jsonb) INTO items
 FROM private.tc2_save_deadline d JOIN private.tc2_mandatory_response l ON l.event=d.event
 JOIN private.tc2_save_event s ON s.id=d.event JOIN private.tc2_turn_research t ON t.encounter_id=l.encounter_id AND t.epoch=s.epoch
 WHERE l.encounter_id=e AND s.actor=p_actor AND s.result IS NULL AND d.resolved_at IS NULL;
 RETURN jsonb_build_object('serverNow',n,'pending',items);
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_pending_saves_v1(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_pending_saves_v1(uuid) TO authenticated;
NOTIFY pgrst,'reload schema';


-- Post-commit arming: trusted discovery only sees committed rows; the
-- persisted top-level creating XID additionally rejects same-transaction
-- invocation even from the owner. No client acknowledgement is required.
CREATE INDEX tc2_save_unarmed_idx ON private.tc2_save_deadline(issued_at,event)
 WHERE resolved_at IS NULL AND armed_at IS NULL;
CREATE FUNCTION private.tc2_unarmed_save_candidates(p_limit integer) RETURNS TABLE(
 event_id uuid,encounter_id uuid,turn_epoch bigint,issued_at timestamptz
) LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 worker cannot run with JWT claims'; END IF;
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 32 THEN RAISE EXCEPTION 'TC2 invalid worker batch limit'; END IF;
 RETURN QUERY
 WITH eligible AS (
  SELECT d.event,l.encounter_id,s.epoch,d.issued_at,
   row_number() OVER(PARTITION BY l.encounter_id ORDER BY d.issued_at,d.event) AS priority
  FROM private.tc2_save_deadline d JOIN private.tc2_mandatory_response l ON l.event=d.event
  JOIN private.tc2_save_event s ON s.id=d.event
  JOIN private.tc2_signed_bridge_scope sc ON sc.encounter_id=l.encounter_id
  JOIN public.encounters e ON e.id=l.encounter_id AND e.status='active'
  JOIN private.tc2_turn_research t ON t.encounter_id=e.id AND t.epoch=s.epoch
  JOIN public.encounter_participants p ON p.id=s.actor AND p.encounter_id=e.id AND NOT p.tc2_removed
  WHERE d.resolved_at IS NULL AND s.result IS NULL AND d.armed_at IS NULL
   AND d.created_xact IS DISTINCT FROM pg_current_xact_id_if_assigned()
 )
 SELECT x.event,x.encounter_id,x.epoch,x.issued_at FROM eligible x ORDER BY x.priority,x.issued_at,x.event LIMIT p_limit;
END $$;
REVOKE ALL ON FUNCTION private.tc2_unarmed_save_candidates(integer) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.tc2_arm_save(p_event uuid,p_encounter uuid,p_epoch bigint,p_issued_at timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE n timestamptz;
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 worker cannot run with JWT claims'; END IF;
 IF p_event IS NULL OR p_encounter IS NULL OR p_epoch IS NULL OR p_issued_at IS NULL
 THEN RAISE EXCEPTION 'TC2 invalid worker candidate'; END IF;
 IF NOT EXISTS(SELECT FROM private.tc2_mandatory_response WHERE event=p_event AND encounter_id=p_encounter)
 THEN RETURN jsonb_build_object('eventId',p_event,'status','stale'); END IF;
 PERFORM id FROM public.encounters WHERE id=p_encounter FOR UPDATE SKIP LOCKED;
 IF NOT FOUND THEN RETURN jsonb_build_object('eventId',p_event,'status','busy'); END IF;
 PERFORM private.tc2_bridge_clock_lock(p_encounter);
 n:=clock_timestamp();
 UPDATE private.tc2_save_deadline d SET armed_at=n,due_at=n+interval '10 seconds'
 FROM private.tc2_mandatory_response l JOIN private.tc2_save_event s ON s.id=l.event
 JOIN private.tc2_signed_bridge_scope sc ON sc.encounter_id=l.encounter_id
 JOIN public.encounters e ON e.id=l.encounter_id AND e.status='active'
 JOIN private.tc2_turn_research t ON t.encounter_id=e.id AND t.epoch=s.epoch
 JOIN public.encounter_participants p ON p.id=s.actor AND p.encounter_id=e.id AND NOT p.tc2_removed
 WHERE d.event=p_event AND l.event=d.event AND l.encounter_id=p_encounter AND s.epoch=p_epoch
 AND d.issued_at=p_issued_at AND d.armed_at IS NULL AND d.resolved_at IS NULL AND s.result IS NULL
 AND d.created_xact IS DISTINCT FROM pg_current_xact_id_if_assigned();
 IF NOT FOUND THEN RETURN jsonb_build_object('eventId',p_event,'status','stale'); END IF;
 RETURN jsonb_build_object('eventId',p_event,'status','armed');
END $$;
REVOKE ALL ON FUNCTION private.tc2_arm_save(uuid,uuid,bigint,timestamptz) FROM PUBLIC,anon,authenticated,service_role;
NOTIFY pgrst,'reload schema';


-- Trusted, synthetic ability-save source plan. This is a bounded research
-- issuer, NOT a client spell-cast endpoint. An original source adapter must
-- later provide its own authorized action/slot/geometry receipt before plan
-- creation. No damage or downstream effect is applied here.
CREATE TABLE private.tc2_ability_source(
 source_request uuid PRIMARY KEY,
 encounter_id uuid NOT NULL REFERENCES public.encounters(id),
 epoch bigint NOT NULL CHECK(epoch>0),
 issued_plan jsonb,
 issued_result jsonb,
 CHECK((issued_plan IS NULL)=(issued_result IS NULL))
);
CREATE TABLE private.tc2_ability_source_target(
 source_request uuid REFERENCES private.tc2_ability_source(source_request),
 actor uuid REFERENCES public.encounter_participants(id),
 ability text NOT NULL CHECK(ability IN ('str','dex','con','int','wis','cha')),
 dc integer NOT NULL CHECK(dc BETWEEN 1 AND 40),
 bonus integer NOT NULL CHECK(bonus BETWEEN -100 AND 100),
 adv boolean NOT NULL DEFAULT false,
 disadv boolean NOT NULL DEFAULT false,
 die1 integer NOT NULL CHECK(die1 BETWEEN 1 AND 20),
 die2 integer NOT NULL CHECK(die2 BETWEEN 1 AND 20),
 PRIMARY KEY(source_request,actor)
);
REVOKE ALL ON private.tc2_ability_source,private.tc2_ability_source_target FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.tc2_issue_ability_responses(p_source uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; hdr private.tc2_ability_source%rowtype; target private.tc2_ability_source_target%rowtype;
 plan jsonb; ids jsonb:='[]'; n integer; ev uuid;
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 trusted source cannot run with JWT claims'; END IF;
 SELECT encounter_id INTO e FROM private.tc2_ability_source WHERE source_request=p_source;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 ability source unavailable'; END IF;
 PERFORM private.tc2_bridge_clock_lock(e);
 SELECT * INTO STRICT hdr FROM private.tc2_ability_source WHERE source_request=p_source FOR UPDATE;
 IF hdr.encounter_id IS DISTINCT FROM e THEN RAISE EXCEPTION 'TC2 ability source changed'; END IF;
 PERFORM actor FROM private.tc2_ability_source_target WHERE source_request=p_source ORDER BY actor FOR UPDATE;
 SELECT count(*),jsonb_build_object('encounterId',e,'epoch',hdr.epoch,
   'targets',jsonb_agg(to_jsonb(t)-'source_request' ORDER BY actor))
 INTO n,plan FROM private.tc2_ability_source_target t WHERE source_request=p_source;
 IF n NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'TC2 invalid ability source target count'; END IF;
 IF hdr.issued_result IS NOT NULL THEN
  IF hdr.issued_plan IS DISTINCT FROM plan THEN RAISE EXCEPTION 'TC2 ability source replay conflict'; END IF;
  RETURN hdr.issued_result;
 END IF;
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope sc JOIN public.encounters q ON q.id=sc.encounter_id
  JOIN private.tc2_turn_research t ON t.encounter_id=q.id
  WHERE q.id=e AND q.status='active' AND t.epoch=hdr.epoch)
 THEN RAISE EXCEPTION 'TC2 stale ability source'; END IF;
 IF EXISTS(SELECT FROM private.p13_guarded_commands WHERE request_id=p_source)
 OR EXISTS(SELECT FROM public.encounter_command_requests WHERE request_id=p_source)
 OR EXISTS(SELECT FROM private.tc2_mandatory_response WHERE source_request=p_source)
 THEN RAISE EXCEPTION 'TC2 ability source conflict'; END IF;
 IF EXISTS(SELECT FROM private.tc2_ability_source_target t WHERE t.source_request=p_source AND NOT EXISTS(
  SELECT FROM public.encounter_participants p WHERE p.id=t.actor AND p.encounter_id=e AND NOT p.tc2_removed AND NOT p.is_defeated))
 THEN RAISE EXCEPTION 'TC2 ability target unavailable'; END IF;
 FOR target IN SELECT * FROM private.tc2_ability_source_target WHERE source_request=p_source ORDER BY actor LOOP
  ev:=gen_random_uuid();
  INSERT INTO private.tc2_save_event(id,actor,epoch,ability,dc,bonus,adv,disadv,die1,die2)
  VALUES(ev,target.actor,hdr.epoch,target.ability,target.dc,target.bonus,target.adv,target.disadv,target.die1,target.die2);
  INSERT INTO private.tc2_mandatory_response(event,encounter_id,actor,epoch,kind,source_request)
  VALUES(ev,e,target.actor,hdr.epoch,'ability',p_source);
  ids:=ids||jsonb_build_array(jsonb_build_object('eventId',ev,'actorId',target.actor));
 END LOOP;
 UPDATE private.tc2_ability_source SET issued_plan=plan,issued_result=ids WHERE source_request=p_source;
 PERFORM private.tc2_clock_reconcile_research(e);
 RETURN ids;
END $$;
REVOKE ALL ON FUNCTION private.tc2_issue_ability_responses(uuid) FROM PUBLIC,anon,authenticated,service_role;


-- Bounded asynchronous death-save continuation. Explicit private fixture
-- enrollment for each dying actor, ordinary End Turn entry only.
CREATE TABLE private.tc2_death_scope(
 encounter_id uuid NOT NULL REFERENCES public.encounters(id),
 actor uuid NOT NULL UNIQUE REFERENCES public.encounter_participants(id),
 face integer NOT NULL CHECK(face BETWEEN 1 AND 20),
 PRIMARY KEY(encounter_id,actor));
CREATE TABLE private.tc2_death_continuation(
 event uuid PRIMARY KEY REFERENCES private.tc2_mandatory_response(event),
 encounter_id uuid NOT NULL,
 actor uuid NOT NULL, epoch bigint NOT NULL, revision integer NOT NULL,
 advance_request uuid NOT NULL UNIQUE, continued boolean NOT NULL DEFAULT false,
 FOREIGN KEY(encounter_id,actor) REFERENCES private.tc2_death_scope(encounter_id,actor),
 UNIQUE(encounter_id,epoch));
CREATE UNIQUE INDEX tc2_one_pending_death_continuation ON private.tc2_death_continuation(encounter_id) WHERE NOT continued;
REVOKE ALL ON private.tc2_death_scope,private.tc2_death_continuation FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.tc2_death_eligible(e uuid,a uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT FROM private.tc2_death_scope sc JOIN private.tc2_recovery r ON r.participant=sc.actor
 JOIN public.encounter_participants p ON p.id=sc.actor AND p.encounter_id=sc.encounter_id
 WHERE sc.encounter_id=e AND sc.actor=a AND p.is_defeated AND p.current_hp=0 AND NOT p.tc2_removed
 AND r.outcome IS NULL AND coalesce(r.decision,r.baseline)='death-saves')
$$;
CREATE FUNCTION private.tc2_validate_death_scope(e uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=e)
 OR EXISTS(SELECT FROM private.tc2_death_scope sc WHERE sc.encounter_id=e AND NOT EXISTS(
  SELECT FROM public.encounter_participants p JOIN private.tc2_recovery r ON r.participant=p.id
  WHERE p.id=sc.actor AND p.encounter_id=e AND NOT p.tc2_removed AND p.initiative IS NOT NULL
  AND coalesce(r.decision,r.baseline) IN ('death-saves','defeated')))
 OR EXISTS(SELECT FROM public.encounter_participants p WHERE p.encounter_id=e AND p.is_defeated AND NOT p.tc2_removed
  AND NOT EXISTS(SELECT FROM private.tc2_death_scope sc WHERE sc.encounter_id=e AND sc.actor=p.id))
 OR EXISTS(SELECT FROM private.tc2_death_scope sc WHERE sc.encounter_id=e AND (
  EXISTS(SELECT FROM public.encounter_timed_effects WHERE participant_id=sc.actor)
  OR EXISTS(SELECT FROM public.encounter_conditions WHERE participant_id=sc.actor)
  OR EXISTS(SELECT FROM private.tc2_haste_instance WHERE actor=sc.actor AND recovered_epoch IS NULL)
  OR EXISTS(SELECT FROM private.tc2_misses_research WHERE participant_id=sc.actor AND takeover_pending)))
 THEN RAISE EXCEPTION 'TC2 asynchronous death scope unsupported'; END IF;
 -- All-down adjudication remains explicit GM review: no blind wrap, no
 -- automatic selection of a stable/dead actor, no partial mutation.
 IF NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.encounter_id=e AND NOT p.is_defeated AND NOT p.tc2_removed)
 THEN RAISE EXCEPTION 'TC2 all-down adjudication required'; END IF;
END $$;

-- Reuse the original ordered roster and duration expiry. Outside this
-- explicit scope the existing synchronous recovery scan is unchanged.
DO $death_roster$
DECLARE src text:=pg_get_functiondef('private.tc2_roster_end_v1(uuid,uuid)'::regprocedure);
 scan text:='PERFORM private.tc2_scan_saves(v_e.id,v_p.id);';
 roster text:='p.encounter_id=v_e.id and not p.is_defeated and not p.tc2_removed';
 gate text:='if v_role<>''service_role'' and not public.encounter_can_control_participant_v1(v_p.id) then raise exception ''Not authorized''; end if;';
BEGIN
 IF cardinality(string_to_array(src,scan))<>2 OR cardinality(string_to_array(src,roster))<>3
 OR cardinality(string_to_array(src,gate))<>2 THEN RAISE EXCEPTION 'TC2 death roster source drift'; END IF;
 src:=replace(src,scan,'IF EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=v_e.id) THEN PERFORM private.tc2_validate_death_scope(v_e.id); ELSE '||scan||' END IF;');
 src:=replace(src,roster,'p.encounter_id=v_e.id and not p.tc2_removed and (not p.is_defeated or (EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=v_e.id) and (p.id=v_p.id or private.tc2_death_eligible(v_e.id,p.id))))');
 EXECUTE src;
 -- Worker source copy can run only for a matching, unresolved continuation
 -- whose save result was already committed within this same transaction.
 src:=replace(src,'FUNCTION private.tc2_roster_end_v1(','FUNCTION private.tc2_death_source_end(');
 EXECUTE replace(src,gate,'IF NOT EXISTS(SELECT FROM private.tc2_death_continuation c JOIN private.tc2_save_event s ON s.id=c.event JOIN private.tc2_turn_research t ON t.encounter_id=c.encounter_id AND t.epoch=c.epoch WHERE c.advance_request=p_request_id AND c.encounter_id=v_e.id AND c.actor=v_p.id AND NOT c.continued AND s.result->>''outcome'' IN (''dying'',''stable'',''dead'')) THEN RAISE EXCEPTION ''TC2 death continuation required''; END IF;');
END $death_roster$;
REVOKE ALL ON FUNCTION private.tc2_death_source_end(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.tc2_stage_death(e uuid,a uuid,n bigint,r uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE ev uuid; d integer; rev integer;
BEGIN
 IF NOT private.tc2_death_eligible(e,a) THEN RETURN; END IF;
 PERFORM private.tc2_validate_death_scope(e);
 IF private.tc2_pending_save(e) OR NOT EXISTS(SELECT FROM public.encounters q JOIN private.tc2_turn_research t ON t.encounter_id=q.id
  WHERE q.id=e AND q.active_participant_id=a AND q.status='active' AND t.epoch=n)
 THEN RAISE EXCEPTION 'TC2 death stage unavailable'; END IF;
 SELECT sc.face,x.revision INTO STRICT d,rev FROM private.tc2_death_scope sc JOIN private.tc2_recovery x ON x.participant=sc.actor
 WHERE sc.encounter_id=e AND sc.actor=a;
 ev:=gen_random_uuid();
 INSERT INTO private.tc2_save_event(id,actor,epoch,bonus,die1,die2) VALUES(ev,a,n,0,d,d);
 INSERT INTO private.tc2_mandatory_response(event,encounter_id,actor,epoch,kind,source_request) VALUES(ev,e,a,n,'death',r);
 INSERT INTO private.tc2_death_continuation(event,encounter_id,actor,epoch,revision,advance_request)
 VALUES(ev,e,a,n,rev,gen_random_uuid());
 UPDATE public.encounter_participants SET action_available=false,bonus_action_available=false,reaction_available=false WHERE id=a;
 UPDATE private.tc2_turn_research SET deadline=NULL,held_remaining_ms=duration_seconds::bigint*1000 WHERE encounter_id=e;
 PERFORM private.tc2_clock_reconcile_research(e);
END $$;

CREATE FUNCTION private.tc2_apply_death(p_event uuid,e uuid) RETURNS jsonb
LANGUAGE plpgsql SET search_path=pg_catalog,public,private AS $$
DECLARE c private.tc2_death_continuation%rowtype; r private.tc2_recovery%rowtype;
 ev private.tc2_save_event%rowtype; enc public.encounters%rowtype; d integer; v_outcome text:='dying';
BEGIN
 SELECT * INTO STRICT c FROM private.tc2_death_continuation WHERE event=p_event AND encounter_id=e AND NOT continued FOR UPDATE;
 SELECT * INTO STRICT ev FROM private.tc2_save_event WHERE id=p_event;
 SELECT * INTO STRICT enc FROM public.encounters WHERE id=e;
 PERFORM private.tc2_validate_death_scope(e);
 IF NOT private.tc2_death_eligible(e,c.actor) OR enc.active_participant_id IS DISTINCT FROM c.actor OR enc.status<>'active'
 OR NOT EXISTS(SELECT FROM private.tc2_turn_research WHERE encounter_id=e AND epoch=c.epoch)
 THEN RAISE EXCEPTION 'TC2 death response stale'; END IF;
 SELECT * INTO STRICT r FROM private.tc2_recovery WHERE participant=c.actor FOR UPDATE;
 IF r.revision<>c.revision THEN RAISE EXCEPTION 'TC2 death policy changed'; END IF;
 d:=ev.die1;
 IF d=20 THEN
  PERFORM public.encounter_apply_healing_internal_v1(c.actor,1);
  UPDATE public.encounter_participants SET is_defeated=false,action_available=true,bonus_action_available=true,reaction_available=true
  WHERE id=c.actor AND current_hp=1;
  IF NOT FOUND THEN RAISE EXCEPTION 'TC2 healing not confirmed'; END IF;
  v_outcome:='recovered';
 ELSIF d>=10 THEN r.successes:=r.successes+1;
 ELSE r.failures:=r.failures+CASE WHEN d=1 THEN 2 ELSE 1 END; END IF;
 IF d<>20 THEN
  IF r.successes>=3 THEN v_outcome:='stable'; ELSIF r.failures>=3 THEN v_outcome:='dead'; END IF;
 END IF;
 UPDATE private.tc2_recovery SET successes=CASE WHEN v_outcome='dying' THEN r.successes ELSE 0 END,
  failures=CASE WHEN v_outcome='dying' THEN r.failures ELSE 0 END,
  outcome=CASE WHEN v_outcome IN ('stable','dead') THEN v_outcome END WHERE participant=c.actor;
 INSERT INTO private.tc2_recovery_events VALUES(c.actor,c.epoch,d,v_outcome);
 INSERT INTO public.encounter_combat_log(encounter_id,round,turn_index,actor_participant_id,event_type,summary,detail)
 VALUES(e,enc.round,enc.turn_index,c.actor,'death_save','Death save resolved',
 jsonb_build_object('requestId',p_event,'face',d,'outcome',v_outcome));
 RETURN jsonb_build_object('requestId',p_event,'kind','death','face',d,'outcome',v_outcome,
 'successes',CASE WHEN v_outcome='dying' THEN r.successes ELSE 0 END,'failures',CASE WHEN v_outcome='dying' THEN r.failures ELSE 0 END);
END $$;

CREATE FUNCTION private.tc2_continue_death(p_event uuid,e uuid,v jsonb) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog,public,private AS $$
DECLARE c private.tc2_death_continuation%rowtype; t private.tc2_turn_research%rowtype; actual jsonb; nxt uuid;
BEGIN
 SELECT * INTO STRICT c FROM private.tc2_death_continuation WHERE event=p_event AND encounter_id=e AND NOT continued FOR UPDATE;
 IF v->>'outcome'<>'recovered' THEN
  SELECT * INTO STRICT t FROM private.tc2_turn_research WHERE encounter_id=e AND epoch=c.epoch FOR UPDATE;
  IF EXISTS(SELECT FROM public.encounter_command_requests WHERE request_id=c.advance_request)
  OR EXISTS(SELECT FROM private.p13_guarded_commands WHERE request_id=c.advance_request)
  THEN RAISE EXCEPTION 'TC2 death continuation request conflict'; END IF;
  actual:=private.tc2_death_source_end(c.actor,c.advance_request);
  nxt:=(actual->>'nextParticipantId')::uuid;
  IF nxt IS NULL OR nxt=c.actor OR NOT EXISTS(SELECT FROM public.encounter_participants WHERE id=nxt AND encounter_id=e AND NOT tc2_removed
    AND (NOT is_defeated OR private.tc2_death_eligible(e,nxt)))
  THEN RAISE EXCEPTION 'TC2 death continuation missing successor'; END IF;
  PERFORM private.tc2_expire_haste(e,c.epoch);
  UPDATE private.tc2_turn_research SET epoch=t.epoch+1,acted=false,held_remaining_ms=NULL,
    deadline=CASE WHEN t.duration_seconds IS NULL OR EXISTS(SELECT FROM private.tc2_misses_research WHERE participant_id=nxt AND takeover_pending) THEN NULL
    ELSE clock_timestamp()+make_interval(secs=>t.duration_seconds) END WHERE encounter_id=e;
 END IF;
 UPDATE private.tc2_death_continuation SET continued=true WHERE event=p_event;
 -- A second dying actor is a distinct initiative epoch and response. The
 -- previous continuation is complete before creating the next deadline.
 IF nxt IS NOT NULL THEN PERFORM private.tc2_stage_death(e,nxt,t.epoch+1,c.advance_request); END IF;
END $$;
REVOKE ALL ON FUNCTION private.tc2_death_eligible(uuid,uuid),private.tc2_validate_death_scope(uuid),
 private.tc2_stage_death(uuid,uuid,bigint,uuid),private.tc2_apply_death(uuid,uuid),private.tc2_continue_death(uuid,uuid,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;

-- Patch only the signed research wrapper and common private resolver.
DO $death_bind$
DECLARE src text; k text;
BEGIN
 src:=pg_get_functiondef('public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid)'::regprocedure);
 k:='-- Safe narrow response:';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 death finish drift'; END IF;
 EXECUTE replace(src,k,'PERFORM private.tc2_stage_death(e.id,next_id,t.epoch+1,p_request); '||k);
 src:=pg_get_functiondef('private.tc2_resolve_response(uuid,uuid,boolean)'::regprocedure);
 k:='OR (m.kind=''ability'' AND ev.damage IS NULL AND ev.dc IS NOT NULL)))';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 death envelope drift'; END IF;
 src:=replace(src,k,'OR (m.kind=''ability'' AND ev.damage IS NULL AND ev.dc IS NOT NULL) OR (m.kind=''death'' AND ev.ability IS NULL AND EXISTS(SELECT FROM private.tc2_death_continuation c WHERE c.event=m.event AND c.encounter_id=e AND c.actor=a AND c.epoch=ev.epoch))))');
 k:='IF ev.damage=0 THEN';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 death roll drift'; END IF;
 src:=replace(src,k,'IF ev.ability IS NULL THEN v:=private.tc2_apply_death(p_event,e); ELSIF ev.damage=0 THEN');
 k:='IF EXISTS(SELECT FROM private.tc2_mandatory_response WHERE event=p_event) THEN PERFORM private.tc2_clock_reconcile_research(e); END IF;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 death reconcile drift'; END IF;
 EXECUTE replace(src,k,'IF ev.ability IS NULL THEN PERFORM private.tc2_continue_death(p_event,e,v); END IF; '||k);
 src:=pg_get_functiondef('public.tc2_recovery_policy_v1(uuid,integer,text,text)'::regprocedure);
 k:='PERFORM private.tc2_bridge_clock_lock(e);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 death policy drift'; END IF;
 EXECUTE replace(src,k,k||' IF EXISTS(SELECT FROM private.tc2_death_continuation c WHERE c.encounter_id=e AND NOT c.continued) THEN RAISE EXCEPTION ''TC2 death response pending''; END IF;');
END $death_bind$;
NOTIFY pgrst,'reload schema';

-- A paused death response is still the same active turn (not a deferred
-- successor). Resume only with its exact, unresolved, enrolled envelope.
DO $death_resume$
DECLARE src text:=pg_get_functiondef('private.tc2_bridge_resume(uuid)'::regprocedure);
 k text:='AND encounter_id=p_e AND NOT tc2_removed AND NOT is_defeated AND initiative IS NOT NULL';
BEGIN
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 death resume drift'; END IF;
 EXECUTE replace(src,k,'AND encounter_id=p_e AND NOT tc2_removed AND (NOT is_defeated OR (e.tc2_next_id IS NULL AND private.tc2_death_eligible(p_e,target) AND EXISTS(SELECT FROM private.tc2_death_continuation c JOIN private.tc2_turn_research t ON t.encounter_id=c.encounter_id AND t.epoch=c.epoch WHERE c.encounter_id=p_e AND c.actor=target AND NOT c.continued))) AND initiative IS NOT NULL');
END $death_resume$;


-- Owner-approved all-down hold. No automatic roll through a party wipe.
-- Trigger only on an exact current pending death response, never an
-- arbitrary client pause request, stale candidate, or unrelated encounter.
CREATE TABLE private.tc2_all_down_review(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 encounter_id uuid NOT NULL REFERENCES public.encounters(id),
 event uuid REFERENCES private.tc2_death_continuation(event),
 origin text NOT NULL DEFAULT 'response' CHECK(origin IN ('response','defeat','remove')),
 cursor_actor uuid REFERENCES public.encounter_participants(id), base_round integer, source_request uuid,
 CHECK((origin='response' AND event IS NOT NULL AND cursor_actor IS NULL AND base_round IS NULL AND source_request IS NULL)
 OR (origin<>'response' AND event IS NULL AND cursor_actor IS NOT NULL AND base_round IS NOT NULL AND source_request IS NOT NULL)),
 epoch bigint NOT NULL, held_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 cleared_at timestamptz, cleared_by uuid,
 CHECK((cleared_at IS NULL)=(cleared_by IS NULL)));
CREATE UNIQUE INDEX tc2_one_all_down_review ON private.tc2_all_down_review(encounter_id) WHERE cleared_at IS NULL;
REVOKE ALL ON private.tc2_all_down_review FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.tc2_hold_all_down(e uuid,p_event uuid) RETURNS boolean
LANGUAGE plpgsql SET search_path=pg_catalog,public,private AS $$
DECLARE enc public.encounters%rowtype; c private.tc2_death_continuation%rowtype;
BEGIN
 IF EXISTS(SELECT FROM public.encounter_participants p WHERE p.encounter_id=e AND NOT p.tc2_removed AND NOT p.is_defeated)
 THEN RETURN false; END IF;
 SELECT * INTO c FROM private.tc2_death_continuation WHERE event=p_event AND encounter_id=e AND NOT continued;
 IF NOT FOUND THEN RETURN false; END IF;
 SELECT * INTO STRICT enc FROM public.encounters WHERE id=e FOR UPDATE;
 IF enc.status<>'active' OR enc.active_participant_id IS DISTINCT FROM c.actor OR enc.tc2_next_id IS NOT NULL
 OR NOT private.tc2_death_eligible(e,c.actor)
 OR NOT EXISTS(SELECT FROM private.tc2_turn_research WHERE encounter_id=e AND epoch=c.epoch)
 OR NOT EXISTS(SELECT FROM private.tc2_save_event WHERE id=p_event AND result IS NULL)
 OR EXISTS(SELECT FROM public.encounter_reaction_windows WHERE encounter_id=e AND status='pending')
 THEN RAISE EXCEPTION 'TC2 all-down hold unavailable'; END IF;
 -- Same private status transition as the accepted defeat handoff, but retain
 -- current cursor, epoch, reservations, and all unresolved response rows.
 UPDATE public.encounters SET status='paused',phase='paused',version=version+1,updated_at=now() WHERE id=e;
 INSERT INTO private.tc2_all_down_review(encounter_id,event,epoch) VALUES(e,p_event,c.epoch);
 INSERT INTO public.encounter_combat_log(encounter_id,round,turn_index,event_type,summary,detail)
 VALUES(e,enc.round,enc.turn_index,'fixture_all_down_hold','Paused for DM review',jsonb_build_object('eventId',p_event,'epoch',c.epoch));
 PERFORM private.tc2_clock_reconcile_research(e);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION private.tc2_hold_all_down(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

DO $all_down$
DECLARE src text; k text;
BEGIN
 src:=pg_get_functiondef('private.tc2_resolve_response(uuid,uuid,boolean)'::regprocedure);
 k:='IF ev.ability IS NULL THEN v:=private.tc2_apply_death(p_event,e);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 all-down resolver drift'; END IF;
 EXECUTE replace(src,k,'IF ev.ability IS NULL AND private.tc2_hold_all_down(e,p_event) THEN RETURN jsonb_build_object(''requestId'',p_event,''kind'',''death'',''status'',''held'',''reason'',''all-down''); END IF; '||k);
 src:=pg_get_functiondef('private.tc2_dispatch_due_save(uuid,uuid,bigint,timestamptz)'::regprocedure);
 k:='RETURN jsonb_build_object(''eventId'',p_event,''status'',''resolved'');';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 all-down dispatch drift'; END IF;
 EXECUTE replace(src,k,'IF v->>''status''=''held'' THEN RETURN jsonb_build_object(''eventId'',p_event,''status'',''held''); END IF; '||k);
 -- Match the committed unarmed candidate under the same locks before
 -- holding it. Do not arm a paused response or start its ten seconds yet.
 src:=pg_get_functiondef('private.tc2_arm_save(uuid,uuid,bigint,timestamptz)'::regprocedure);
 k:='n:=clock_timestamp();';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 all-down arm drift'; END IF;
 EXECUTE replace(src,k,'IF EXISTS(
  SELECT FROM private.tc2_save_deadline d JOIN private.tc2_mandatory_response l ON l.event=d.event
  JOIN private.tc2_save_event s ON s.id=l.event JOIN private.tc2_signed_bridge_scope sc ON sc.encounter_id=l.encounter_id
  JOIN public.encounters e ON e.id=l.encounter_id AND e.status=''active''
  JOIN private.tc2_turn_research t ON t.encounter_id=e.id AND t.epoch=s.epoch
  JOIN public.encounter_participants p ON p.id=s.actor AND p.encounter_id=e.id AND NOT p.tc2_removed
  WHERE d.event=p_event AND l.encounter_id=p_encounter AND l.kind=''death'' AND s.epoch=p_epoch
  AND d.issued_at=p_issued_at AND d.armed_at IS NULL AND d.resolved_at IS NULL AND s.result IS NULL
  AND d.created_xact IS DISTINCT FROM pg_current_xact_id_if_assigned()
 ) THEN IF private.tc2_hold_all_down(p_encounter,p_event) THEN RETURN jsonb_build_object(''eventId'',p_event,''status'',''held''); END IF; END IF; '||k);
 -- This research slice permits resume after DM review and a conscious actor
 -- is restored. Ending or overriding unresolved saves requires a separately
 -- audited cancellation/recovery design. Do not silently discard them.
 src:=pg_get_functiondef('private.tc2_bridge_clock_resume(uuid)'::regprocedure);
 k:='PERFORM private.tc2_bridge_clock_lock(p_e);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 all-down resume drift'; END IF;
 src:=replace(src,k,k||' IF EXISTS(SELECT FROM private.tc2_all_down_review WHERE encounter_id=p_e AND cleared_at IS NULL)
 AND NOT EXISTS(SELECT FROM public.encounter_participants WHERE encounter_id=p_e AND NOT tc2_removed AND NOT is_defeated)
 THEN RAISE EXCEPTION ''TC2 all-down DM adjudication required''; END IF;');
 k:='PERFORM private.tc2_bridge_resume(p_e);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 all-down review resume drift'; END IF;
 EXECUTE replace(src,k,k||' UPDATE private.tc2_all_down_review SET cleared_at=clock_timestamp(),cleared_by=auth.uid()
 WHERE encounter_id=p_e AND cleared_at IS NULL;');
END $all_down$;
NOTIFY pgrst,'reload schema';


-- Shared scoped initiative selector. The original non-enrolled source paths
-- remain unchanged. A removed/settled cursor is retained solely for order,
-- never picked as a successor; ordinary End Turn preserves source indexing.
CREATE FUNCTION private.tc2_death_scope_contract(e uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=e)
 OR EXISTS(SELECT FROM private.tc2_death_scope sc WHERE sc.encounter_id=e AND NOT EXISTS(
  SELECT FROM public.encounter_participants p JOIN private.tc2_recovery r ON r.participant=p.id
  WHERE p.id=sc.actor AND p.encounter_id=e AND p.initiative IS NOT NULL
  AND coalesce(r.decision,r.baseline) IN ('death-saves','defeated')))
 OR EXISTS(SELECT FROM public.encounter_participants p WHERE p.encounter_id=e AND p.is_defeated AND NOT p.tc2_removed
  AND NOT EXISTS(SELECT FROM private.tc2_death_scope sc WHERE sc.encounter_id=e AND sc.actor=p.id))
 OR EXISTS(SELECT FROM private.tc2_death_scope sc JOIN public.encounter_participants p ON p.id=sc.actor AND NOT p.tc2_removed
  WHERE sc.encounter_id=e AND (
  EXISTS(SELECT FROM public.encounter_timed_effects WHERE participant_id=sc.actor)
  OR EXISTS(SELECT FROM public.encounter_conditions WHERE participant_id=sc.actor)
  OR EXISTS(SELECT FROM private.tc2_haste_instance WHERE actor=sc.actor AND recovered_epoch IS NULL)
  OR EXISTS(SELECT FROM private.tc2_misses_research WHERE participant_id=sc.actor AND takeover_pending)))
 THEN RAISE EXCEPTION 'TC2 asynchronous death scope unsupported'; END IF;
END $$;
CREATE OR REPLACE FUNCTION private.tc2_validate_death_scope(e uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 PERFORM private.tc2_death_scope_contract(e);
 IF NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.encounter_id=e AND NOT p.is_defeated AND NOT p.tc2_removed)
 THEN RAISE EXCEPTION 'TC2 all-down adjudication required'; END IF;
END $$;
REVOKE ALL ON FUNCTION private.tc2_death_scope_contract(uuid),private.tc2_validate_death_scope(uuid)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE private.tc2_deferred_death_entry(
 encounter_id uuid PRIMARY KEY REFERENCES public.encounters(id),
 epoch bigint NOT NULL, cursor_actor uuid NOT NULL REFERENCES public.encounter_participants(id),
 successor uuid NOT NULL REFERENCES public.encounter_participants(id),
 mode text NOT NULL CHECK(mode IN ('defeat','remove')), base_round integer NOT NULL,
 source_request uuid NOT NULL UNIQUE);
REVOKE ALL ON private.tc2_deferred_death_entry FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION private.tc2_register_deferred_death(e uuid,a uuid,n uuid,p_mode text,p_round integer,r uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE t bigint;
BEGIN
 IF NOT EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=e) THEN RETURN; END IF;
 DELETE FROM private.tc2_deferred_death_entry WHERE encounter_id=e;
 IF n IS NULL THEN
  SELECT tr.epoch INTO STRICT t FROM private.tc2_turn_research tr JOIN public.encounters q ON q.id=tr.encounter_id
   WHERE q.id=e AND q.status='paused' AND q.active_participant_id IS NULL AND q.tc2_next_id IS NULL AND q.tc2_resolution;
  IF EXISTS(SELECT FROM public.encounter_participants WHERE encounter_id=e AND NOT tc2_removed AND NOT is_defeated)
   OR private.tc2_pending_save(e)
   OR NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.id=a AND p.encounter_id=e
    AND ((p_mode='remove' AND p.tc2_removed) OR (p_mode='defeat' AND p.is_defeated AND NOT p.tc2_removed)))
  THEN RAISE EXCEPTION 'TC2 cursorless review unavailable'; END IF;
  INSERT INTO private.tc2_all_down_review(encounter_id,epoch,origin,cursor_actor,base_round,source_request)
   VALUES(e,t,p_mode,a,p_round,r);
  RETURN;
 END IF;
 SELECT tr.epoch INTO STRICT t FROM private.tc2_turn_research tr JOIN public.encounters q ON q.id=tr.encounter_id
 WHERE q.id=e AND q.status='paused' AND q.active_participant_id IS NULL AND q.tc2_next_id=n AND NOT q.tc2_resolution;
 INSERT INTO private.tc2_deferred_death_entry VALUES(e,t,a,n,p_mode,p_round,r);
END $$;

-- A removal cursor may now be marked removed; include it only as an ordering
-- reference in the shared selector, never as a candidate.
CREATE FUNCTION private.tc2_death_successor(e uuid,a uuid,p_mode text)
RETURNS TABLE(successor uuid,wrapped boolean,idx integer) LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF p_mode NOT IN ('ordinary','defeat','remove') OR NOT EXISTS(
  SELECT FROM public.encounter_participants p WHERE p.id=a AND p.encounter_id=e AND p.initiative IS NOT NULL
  AND (NOT p.tc2_removed OR p_mode='remove'))
 THEN RAISE EXCEPTION 'TC2 scoped initiative cursor unavailable'; END IF;
 PERFORM private.tc2_death_scope_contract(e);
 IF NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.encounter_id=e AND NOT p.is_defeated AND NOT p.tc2_removed
  AND (p_mode<>'remove' OR p.id<>a)) THEN RETURN; END IF;
 RETURN QUERY
 WITH ordered AS (
  SELECT p.id,row_number() OVER(ORDER BY p.initiative DESC NULLS LAST,p.initiative_tiebreaker DESC NULLS LAST,p.created_at,p.id) rn,
   (NOT p.tc2_removed AND (NOT p.is_defeated OR private.tc2_death_eligible(e,p.id))) AS eligible
  FROM public.encounter_participants p WHERE p.encounter_id=e AND (NOT p.tc2_removed OR p.id=a) AND p.initiative IS NOT NULL
 ), ranked AS (
  SELECT o.*,row_number() OVER(ORDER BY rn)-1 AS pos FROM ordered o
  WHERE (o.eligible AND (p_mode<>'remove' OR o.id<>a)) OR (p_mode='ordinary' AND o.id=a)
 ), cursor_pos AS (SELECT rn FROM ordered WHERE id=a)
 SELECT r.id,(r.rn<=c.rn),r.pos::integer FROM ranked r CROSS JOIN cursor_pos c
 WHERE r.eligible AND (r.id<>a OR p_mode='ordinary')
 ORDER BY (r.rn<=c.rn),r.rn LIMIT 1;
END $$;

-- Recovered outgoing combatant is eligible on a wrap only when no other
-- candidate exists. Never restore a removed cursor as a participant.
CREATE FUNCTION private.tc2_cursorless_candidate(e uuid,a uuid,p_mode text)
RETURNS TABLE(successor uuid,wrapped boolean,idx integer) LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 RETURN QUERY SELECT x.successor,x.wrapped,x.idx FROM private.tc2_death_successor(e,a,p_mode) x;
 IF NOT FOUND AND p_mode='defeat' AND EXISTS(SELECT FROM public.encounter_participants
  WHERE id=a AND encounter_id=e AND NOT tc2_removed AND NOT is_defeated) THEN
  RETURN QUERY SELECT x.successor,x.wrapped,x.idx FROM private.tc2_death_successor(e,a,'ordinary') x;
 END IF;
END $$;
CREATE FUNCTION private.tc2_prepare_cursorless_resume(e uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE rv private.tc2_all_down_review%rowtype; q public.encounters%rowtype; x record;
BEGIN
 SELECT * INTO rv FROM private.tc2_all_down_review WHERE encounter_id=e AND cleared_at IS NULL AND origin<>'response' FOR UPDATE;
 IF NOT FOUND THEN RETURN; END IF;
 SELECT * INTO STRICT q FROM public.encounters WHERE id=e;
 IF q.status<>'paused' OR q.active_participant_id IS NOT NULL OR q.tc2_next_id IS NOT NULL OR NOT q.tc2_resolution
 OR NOT EXISTS(SELECT FROM private.tc2_turn_research WHERE encounter_id=e AND epoch=rv.epoch)
 OR private.tc2_pending_save(e)
 OR NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.id=rv.cursor_actor AND p.encounter_id=e
  AND ((rv.origin='remove' AND p.tc2_removed) OR (rv.origin='defeat' AND NOT p.tc2_removed)))
 THEN RAISE EXCEPTION 'TC2 cursorless review stale'; END IF;
 SELECT * INTO x FROM private.tc2_cursorless_candidate(e,rv.cursor_actor,rv.origin);
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 cursorless successor unavailable'; END IF;
 UPDATE public.encounters SET tc2_next_id=x.successor,tc2_next_index=x.idx,
  tc2_next_round=rv.base_round+CASE WHEN x.wrapped THEN 1 ELSE 0 END,tc2_resolution=false WHERE id=e;
 UPDATE private.tc2_turn_research SET held_remaining_ms=duration_seconds::bigint*1000,deadline=NULL WHERE encounter_id=e;
 INSERT INTO private.tc2_deferred_death_entry VALUES(e,rv.epoch,rv.cursor_actor,x.successor,rv.origin,rv.base_round,rv.source_request);
END $$;
REVOKE ALL ON FUNCTION private.tc2_cursorless_candidate(uuid,uuid,text),private.tc2_prepare_cursorless_resume(uuid)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.tc2_deferred_death_valid(e uuid,n uuid) RETURNS boolean
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE d private.tc2_deferred_death_entry%rowtype; q public.encounters%rowtype; actual record;
BEGIN
 SELECT * INTO d FROM private.tc2_deferred_death_entry WHERE encounter_id=e AND successor=n;
 IF NOT FOUND THEN RETURN false; END IF;
 SELECT * INTO STRICT q FROM public.encounters WHERE id=e;
 IF q.status<>'paused' OR q.tc2_next_id IS DISTINCT FROM n OR q.active_participant_id IS NOT NULL OR q.tc2_resolution
 OR NOT EXISTS(SELECT FROM private.tc2_turn_research WHERE encounter_id=e AND epoch=d.epoch)
 OR private.tc2_pending_save(e) THEN RETURN false; END IF;
 IF EXISTS(SELECT FROM private.tc2_all_down_review rv WHERE rv.encounter_id=e AND rv.cleared_at IS NULL AND rv.origin<>'response') THEN
  IF NOT EXISTS(SELECT FROM private.tc2_all_down_review rv WHERE rv.encounter_id=e AND rv.cleared_at IS NULL
   AND rv.origin=d.mode AND rv.epoch=d.epoch AND rv.cursor_actor=d.cursor_actor AND rv.base_round=d.base_round AND rv.source_request=d.source_request)
  THEN RETURN false; END IF;
  SELECT * INTO actual FROM private.tc2_cursorless_candidate(e,d.cursor_actor,d.mode);
  RETURN coalesce(FOUND AND actual.successor=n AND actual.idx=q.tc2_next_index
   AND d.base_round+CASE WHEN actual.wrapped THEN 1 ELSE 0 END=q.tc2_next_round,false);
 END IF;
 IF NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.id=d.cursor_actor AND p.encounter_id=e
  AND ((d.mode='remove' AND p.tc2_removed) OR (d.mode='defeat' AND p.is_defeated AND NOT p.tc2_removed)))
 THEN RETURN false; END IF;
 SELECT * INTO actual FROM private.tc2_death_successor(e,d.cursor_actor,d.mode);
 RETURN FOUND AND actual.successor=n AND actual.idx=q.tc2_next_index
  AND d.base_round+CASE WHEN actual.wrapped THEN 1 ELSE 0 END=q.tc2_next_round;
END $$;
CREATE FUNCTION private.tc2_start_deferred_death(e uuid,n uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE d private.tc2_deferred_death_entry%rowtype;
BEGIN
 SELECT * INTO d FROM private.tc2_deferred_death_entry WHERE encounter_id=e;
 IF NOT FOUND THEN RETURN; END IF;
 IF d.successor IS DISTINCT FROM n OR NOT EXISTS(SELECT FROM public.encounters q JOIN private.tc2_turn_research t ON t.encounter_id=q.id
  WHERE q.id=e AND q.status='active' AND q.active_participant_id=n AND t.epoch=d.epoch)
 THEN RAISE EXCEPTION 'TC2 deferred death entry stale'; END IF;
 PERFORM private.tc2_stage_death(e,n,d.epoch,d.source_request);
 DELETE FROM private.tc2_deferred_death_entry WHERE encounter_id=e;
 DELETE FROM private.tc2_defeat_delay WHERE encounter_id=e;
END $$;
REVOKE ALL ON FUNCTION private.tc2_death_successor(uuid,uuid,text),private.tc2_register_deferred_death(uuid,uuid,uuid,text,integer,uuid),
 private.tc2_deferred_death_valid(uuid,uuid),private.tc2_start_deferred_death(uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;

-- Shared selection in the two source-exact roster End Turn copies. Only
-- the selection block is replaced; duration expiry, reset, command request
-- and source receipt are retained verbatim. Non-enrolled source unchanged.
DO $shared_death_order$
DECLARE src text; fn text; a integer; z integer; tail text:='v_round:=case when v_next_pos=1 then greatest(1,v_e.round)+1 else greatest(1,v_e.round) end;';
BEGIN
 FOREACH fn IN ARRAY ARRAY['private.tc2_roster_end_v1(uuid,uuid)','private.tc2_death_source_end(uuid,uuid)'] LOOP
  src:=pg_get_functiondef(fn::regprocedure);
  a:=position('with ordered as (' IN src); z:=position(tail IN src);
  IF a=0 OR z<=a OR cardinality(string_to_array(src,tail))<>2 THEN RAISE EXCEPTION 'TC2 shared order source drift'; END IF;
  z:=z+length(tail);
  EXECUTE overlay(src placing 'IF EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=v_e.id) THEN
   SELECT successor,idx+1,greatest(1,v_e.round)+CASE WHEN wrapped THEN 1 ELSE 0 END
   INTO v_next_id,v_next_pos,v_round FROM private.tc2_death_successor(v_e.id,v_p.id,''ordinary'');
   IF NOT FOUND THEN RAISE EXCEPTION ''TC2 scoped initiative successor missing''; END IF;
   ELSE '||substring(src from a for z-a)||' END IF; ' from a for z-a);
 END LOOP;
END $shared_death_order$;

DO $shared_defeat$
DECLARE src text; a integer; z integer; k text;
BEGIN
 src:=pg_get_functiondef('private.tc2_defeat_hold(uuid,uuid,uuid)'::regprocedure);
 a:=position('WITH roster AS (' IN src); k:='SELECT id,rolled,pos INTO nxt,wraps,idx FROM eligible ORDER BY rolled,rn LIMIT 1;';
 z:=position(k IN src); IF a=0 OR z<=a OR cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 shared defeat order drift'; END IF;
 z:=z+length(k);
 src:=overlay(src placing 'IF EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=p_e) THEN
  SELECT successor,wrapped,idx INTO nxt,wraps,idx FROM private.tc2_death_successor(p_e,p_m,''defeat'') x;
 ELSE '||substring(src from a for z-a)||' END IF;' from a for z-a);
 -- Disambiguate the result field from the existing local idx.
 src:=replace(src,'SELECT successor,wrapped,idx INTO nxt,wraps,idx','SELECT x.successor,x.wrapped,x.idx INTO nxt,wraps,idx');
 k:='IF nxt IS NOT NULL THEN';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 deferred defeat registration drift'; END IF;
 EXECUTE replace(src,k,'PERFORM private.tc2_register_deferred_death(p_e,p_m,nxt,''defeat'',enc.round,p_request); '||k);
 src:=pg_get_functiondef('private.tc2_defeat_tick(uuid,bigint)'::regprocedure);
 k:='AND m.is_defeated AND NOT m.tc2_removed AND NOT n.is_defeated AND NOT n.tc2_removed AND n.initiative IS NOT NULL';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 deferred defeat worker drift'; END IF;
 src:=replace(src,k,'AND m.is_defeated AND NOT m.tc2_removed AND NOT n.tc2_removed AND n.initiative IS NOT NULL
 AND (NOT n.is_defeated OR private.tc2_death_eligible(p_e,n.id))
 AND (NOT EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=p_e) OR private.tc2_deferred_death_valid(p_e,n.id))');
 k:='WHERE id=successor AND encounter_id=p_e AND NOT tc2_removed AND NOT is_defeated;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 deferred defeat reset drift'; END IF;
 src:=replace(src,k,'WHERE id=successor AND encounter_id=p_e AND NOT tc2_removed AND (NOT is_defeated OR private.tc2_death_eligible(p_e,successor));');
 k:='PERFORM private.tc2_clock_reconcile_research(p_e);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 deferred defeat stage drift'; END IF;
 EXECUTE replace(src,k,'PERFORM private.tc2_start_deferred_death(p_e,successor); '||k);
END $shared_defeat$;
REVOKE ALL ON FUNCTION private.tc2_defeat_tick(uuid,bigint) FROM PUBLIC,anon,authenticated,service_role;

DO $shared_remove$
DECLARE src text; a integer; z integer; k text;
BEGIN
 src:=pg_get_functiondef('private.tc2_remove(uuid,uuid)'::regprocedure);
 a:=position('SELECT array_agg(id ORDER BY initiative DESC NULLS LAST,' IN src);
 k:='END LOOP;'; z:=position(k IN src);
 IF a=0 OR z<=a OR cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 shared removal order drift'; END IF;
 z:=z+length(k);
 EXECUTE overlay(src placing 'IF EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=p_e) THEN
  SELECT x.successor,coalesce(e.tc2_next_round,e.round)+CASE WHEN x.wrapped THEN 1 ELSE 0 END,x.idx
  INTO next_id,next_round,next_index FROM private.tc2_death_successor(p_e,p_p,''remove'') x;
 ELSE '||substring(src from a for z-a)||' END IF;' from a for z-a);
 src:=pg_get_functiondef('private.tc2_bridge_clock_remove(uuid,uuid)'::regprocedure);
 k:='SELECT * INTO before_e FROM public.encounters WHERE id=p_e;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 deferred removal entry drift'; END IF;
 src:=replace(src,k,k||' IF EXISTS(SELECT FROM private.tc2_deferred_death_entry WHERE encounter_id=p_e)
 AND coalesce(before_e.tc2_next_id,before_e.active_participant_id) IS DISTINCT FROM p_p
 THEN RAISE EXCEPTION ''TC2 deferred successor review required before noncursor removal''; END IF;');
 k:='END IF;' || chr(10) || 'END';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 deferred removal stage drift'; END IF;
 EXECUTE replace(src,k,'END IF;
 IF EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=p_e)
 AND coalesce(before_e.tc2_next_id,before_e.active_participant_id)=p_p THEN
  DELETE FROM private.tc2_defeat_delay WHERE encounter_id=p_e;
  PERFORM private.tc2_register_deferred_death(p_e,p_p,after_e.tc2_next_id,''remove'',coalesce(before_e.tc2_next_round,before_e.round),gen_random_uuid());
 END IF; END');
END $shared_remove$;

DO $shared_resume$
DECLARE src text; k text;
BEGIN
 src:=pg_get_functiondef('private.tc2_bridge_resume(uuid)'::regprocedure);
 k:='target:=coalesce(e.tc2_next_id,e.active_participant_id);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 shared resume cursor drift'; END IF;
 src:=replace(src,k,k||' IF e.tc2_next_id IS NOT NULL AND EXISTS(SELECT FROM private.tc2_death_scope WHERE encounter_id=p_e)
 AND NOT private.tc2_deferred_death_valid(p_e,target) THEN RAISE EXCEPTION ''TC2 deferred successor review required''; END IF;');
 k:='NOT is_defeated OR (e.tc2_next_id IS NULL AND private.tc2_death_eligible(p_e,target)';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 shared resume eligibility drift'; END IF;
 EXECUTE replace(src,k,'NOT is_defeated OR (e.tc2_next_id IS NOT NULL AND private.tc2_death_eligible(p_e,target) AND private.tc2_deferred_death_valid(p_e,target)) OR (e.tc2_next_id IS NULL AND private.tc2_death_eligible(p_e,target)');
 src:=pg_get_functiondef('private.tc2_bridge_clock_resume(uuid)'::regprocedure);
 k:='WHERE id=successor AND encounter_id=p_e AND NOT tc2_removed AND NOT is_defeated;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 shared resume reset drift'; END IF;
 src:=replace(src,k,'WHERE id=successor AND encounter_id=p_e AND NOT tc2_removed AND (NOT is_defeated OR private.tc2_death_eligible(p_e,successor));');
 k:='IF NOT FOUND THEN RAISE EXCEPTION ''TC2 invalid successor''; END IF;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 shared resume stage drift'; END IF;
 EXECUTE replace(src,k,k||' PERFORM private.tc2_start_deferred_death(p_e,successor);');
 src:=pg_get_functiondef('private.tc2_bridge_clock_finish(uuid)'::regprocedure);
 k:='PERFORM private.tc2_finish(p_e);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 shared finish drift'; END IF;
 EXECUTE replace(src,k,k||' IF EXISTS(SELECT FROM private.tc2_deferred_death_entry WHERE encounter_id=p_e) THEN
 DELETE FROM private.tc2_deferred_death_entry WHERE encounter_id=p_e; DELETE FROM private.tc2_defeat_delay WHERE encounter_id=p_e; END IF;');
END $shared_resume$;
NOTIFY pgrst,'reload schema';


-- Owner-approved GM all-down adjudication: explicit recovery, resurrection,
-- or encounter end. Research only; no player/worker access to the audit
-- tables, and no general-purpose healing or cancellation RPC.
CREATE TABLE private.tc2_dm_review_command(
 request_id uuid PRIMARY KEY, review_id uuid NOT NULL REFERENCES private.tc2_all_down_review(id),
 encounter_id uuid NOT NULL REFERENCES public.encounters(id), epoch bigint NOT NULL,
 gm_id uuid NOT NULL, op text NOT NULL CHECK(op IN ('heal','resurrect','finish')),
 target uuid, amount integer, reason text NOT NULL CHECK(length(reason) BETWEEN 1 AND 240),
 result jsonb, created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK((op='finish' AND target IS NULL AND amount IS NULL)
 OR (op IN ('heal','resurrect') AND target IS NOT NULL AND amount>0)));
CREATE TABLE private.tc2_dm_response_cancellation(
 event uuid PRIMARY KEY REFERENCES private.tc2_mandatory_response(event),
 command_request uuid NOT NULL REFERENCES private.tc2_dm_review_command(request_id),
 actor uuid NOT NULL, epoch bigint NOT NULL,
 cause text NOT NULL CHECK(cause IN ('gm-recovery','encounter-ended')),
 prior_deadline jsonb NOT NULL, cancelled_at timestamptz NOT NULL DEFAULT clock_timestamp());
REVOKE ALL ON private.tc2_dm_review_command,private.tc2_dm_response_cancellation
 FROM PUBLIC,anon,authenticated,service_role;

-- Cancellation is terminal but not a roll; preserve the typed registry,
-- original source identity, old deadline, and current GM authorization.
CREATE FUNCTION private.tc2_cancel_review_response(p_event uuid,p_command uuid,p_cause text) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog,public,private,auth AS $$
DECLARE cmd private.tc2_dm_review_command%rowtype; m private.tc2_mandatory_response%rowtype;
 ev private.tc2_save_event%rowtype; d private.tc2_save_deadline%rowtype; n timestamptz:=clock_timestamp();
BEGIN
 SELECT * INTO STRICT cmd FROM private.tc2_dm_review_command WHERE request_id=p_command AND result IS NULL;
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS DISTINCT FROM cmd.gm_id
 OR public.is_admin(auth.uid()) IS NOT TRUE OR p_cause IS NULL
 OR (p_cause='encounter-ended' AND cmd.op<>'finish')
 OR (p_cause='gm-recovery' AND cmd.op NOT IN ('heal','resurrect'))
 OR p_cause NOT IN ('encounter-ended','gm-recovery')
 THEN RAISE EXCEPTION 'TC2 review cancellation authority required'; END IF;
 SELECT * INTO STRICT m FROM private.tc2_mandatory_response WHERE event=p_event AND encounter_id=cmd.encounter_id AND epoch=cmd.epoch;
 SELECT * INTO STRICT ev FROM private.tc2_save_event WHERE id=p_event AND actor=m.actor AND epoch=m.epoch AND result IS NULL FOR UPDATE;
 SELECT * INTO STRICT d FROM private.tc2_save_deadline WHERE event=p_event AND resolved_at IS NULL FOR UPDATE;
 IF NOT EXISTS(SELECT FROM public.encounters q JOIN private.tc2_turn_research t ON t.encounter_id=q.id
  WHERE q.id=cmd.encounter_id AND q.status='paused' AND t.epoch=cmd.epoch)
 OR (p_cause='gm-recovery' AND (m.kind<>'death' OR m.actor IS DISTINCT FROM cmd.target
 OR NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.id=m.actor AND p.encounter_id=m.encounter_id
    AND p.current_hp>0 AND NOT p.is_defeated AND NOT p.tc2_removed)))
 THEN RAISE EXCEPTION 'TC2 review cancellation unavailable'; END IF;
 IF m.kind='death' THEN
  UPDATE private.tc2_death_continuation SET continued=true WHERE event=p_event AND encounter_id=m.encounter_id
   AND actor=m.actor AND epoch=m.epoch AND NOT continued;
  IF NOT FOUND THEN RAISE EXCEPTION 'TC2 review death continuation mismatch'; END IF;
 END IF;
 INSERT INTO private.tc2_dm_response_cancellation(event,command_request,actor,epoch,cause,prior_deadline,cancelled_at)
 VALUES(p_event,p_command,m.actor,m.epoch,p_cause,to_jsonb(d),n);
 UPDATE private.tc2_save_event SET result=jsonb_build_object('requestId',p_event,'kind',m.kind,'status','cancelled','reason',p_cause)
 WHERE id=p_event;
 UPDATE private.tc2_save_deadline SET resolved_at=n,due_at=NULL,held_remaining_ms=NULL,resolution_mode='cancelled',resolved_by=cmd.gm_id
 WHERE event=p_event;
END $$;
REVOKE ALL ON FUNCTION private.tc2_cancel_review_response(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;

-- GM projection contains only review context, recoverable/dead target states
-- and pending response identity. Never reveal precomputed dice or private
-- source payloads. The UI must not infer permission from the projection.
CREATE FUNCTION public.tc2_dm_all_down_state_v1(p_e uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE rv private.tc2_all_down_review%rowtype; targets jsonb; responses jsonb;
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS NULL OR public.is_admin(auth.uid()) IS NOT TRUE
 THEN RAISE EXCEPTION 'TC2 GM required' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=p_e)
 THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 PERFORM private.tc2_bridge_clock_lock(p_e);
 SELECT * INTO rv FROM private.tc2_all_down_review WHERE encounter_id=p_e AND cleared_at IS NULL;
 IF NOT FOUND THEN RETURN jsonb_build_object('review',NULL); END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('participantId',p.id,'hp',p.current_hp,'maxHp',p.max_hp,
 'defeated',p.is_defeated,'outcome',r.outcome,'name',p.display_name) ORDER BY p.id),'[]'::jsonb) INTO targets
 FROM public.encounter_participants p JOIN private.tc2_recovery r ON r.participant=p.id
 JOIN private.tc2_death_scope sc ON sc.actor=p.id AND sc.encounter_id=p.encounter_id
 WHERE p.encounter_id=p_e AND NOT p.tc2_removed AND coalesce(r.decision,r.baseline)='death-saves';
 SELECT coalesce(jsonb_agg(jsonb_build_object('eventId',m.event,'actorId',m.actor,'kind',m.kind,'epoch',m.epoch,
 'armedAt',d.armed_at,'heldRemainingMs',d.held_remaining_ms) ORDER BY m.event),'[]'::jsonb) INTO responses
 FROM private.tc2_mandatory_response m JOIN private.tc2_save_event ev ON ev.id=m.event
 JOIN private.tc2_save_deadline d ON d.event=m.event WHERE m.encounter_id=p_e AND ev.result IS NULL;
 RETURN jsonb_build_object('review',jsonb_build_object('id',rv.id,'epoch',rv.epoch,'heldAt',rv.held_at,'origin',rv.origin,'cursorActorId',rv.cursor_actor,
 'pending',responses,'targets',targets));
END $$;

CREATE FUNCTION public.tc2_dm_adjudicate_all_down_v1(p_e uuid,p_review uuid,p_epoch bigint,p_request uuid,
 p_op text,p_target uuid,p_amount integer,p_reason text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE rv private.tc2_all_down_review%rowtype; enc public.encounters%rowtype; cmd private.tc2_dm_review_command%rowtype;
 actor_row public.encounter_participants%rowtype; rec private.tc2_recovery%rowtype; pending_event uuid;
 v_result jsonb; healed jsonb; cancellation_count integer:=0; actual_hp integer; gm uuid:=auth.uid(); why text:=trim(p_reason);
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR gm IS NULL OR public.is_admin(gm) IS NOT TRUE
 THEN RAISE EXCEPTION 'TC2 GM required' USING ERRCODE='42501'; END IF;
 IF p_e IS NULL OR p_review IS NULL OR p_epoch IS NULL OR p_request IS NULL OR p_op IS NULL
 OR p_op NOT IN ('heal','resurrect','finish') OR coalesce(length(why),0) NOT BETWEEN 1 AND 240
 OR (p_op='finish' AND (p_target IS NOT NULL OR p_amount IS NOT NULL))
 OR (p_op IN ('heal','resurrect') AND (p_target IS NULL OR p_amount IS NULL OR p_amount<=0))
 THEN RAISE EXCEPTION 'TC2 invalid GM adjudication'; END IF;
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=p_e)
 THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 PERFORM private.tc2_bridge_clock_lock(p_e);
 -- Replays stay authorized after a review is cleared, but request IDs
 -- cannot be reused with another target, reason, GM, or operation.
 SELECT * INTO cmd FROM private.tc2_dm_review_command WHERE request_id=p_request FOR UPDATE;
 IF FOUND THEN
  IF cmd.review_id IS DISTINCT FROM p_review OR cmd.encounter_id IS DISTINCT FROM p_e
   OR cmd.epoch IS DISTINCT FROM p_epoch OR cmd.gm_id IS DISTINCT FROM gm OR cmd.op IS DISTINCT FROM p_op
   OR cmd.target IS DISTINCT FROM p_target OR cmd.amount IS DISTINCT FROM p_amount OR cmd.reason IS DISTINCT FROM why
   OR cmd.result IS NULL THEN RAISE EXCEPTION 'TC2 adjudication replay conflict'; END IF;
  RETURN cmd.result;
 END IF;
 IF EXISTS(SELECT FROM private.p13_guarded_commands WHERE request_id=p_request)
 OR EXISTS(SELECT FROM public.encounter_command_requests WHERE request_id=p_request)
 OR EXISTS(SELECT FROM private.tc2_mandatory_response WHERE event=p_request OR source_request=p_request)
 THEN RAISE EXCEPTION 'TC2 adjudication request conflict'; END IF;
 SELECT * INTO rv FROM private.tc2_all_down_review WHERE id=p_review AND encounter_id=p_e AND epoch=p_epoch AND cleared_at IS NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 all-down review unavailable'; END IF;
 SELECT * INTO STRICT enc FROM public.encounters WHERE id=p_e;
 IF enc.status<>'paused' OR enc.tc2_next_id IS NOT NULL
 OR NOT EXISTS(SELECT FROM private.tc2_turn_research WHERE encounter_id=p_e AND epoch=p_epoch)
 OR (rv.origin='response' AND (enc.active_participant_id IS NULL OR NOT EXISTS(SELECT FROM private.tc2_death_continuation c JOIN private.tc2_save_event ev ON ev.id=c.event
  WHERE c.event=rv.event AND c.encounter_id=p_e AND c.epoch=p_epoch AND c.actor=enc.active_participant_id
   AND ((NOT c.continued AND ev.result IS NULL) OR (c.continued AND ev.result->>'status'='cancelled' AND ev.result->>'reason'='gm-recovery')))))
 OR (rv.origin<>'response' AND (enc.active_participant_id IS NOT NULL OR NOT enc.tc2_resolution
  OR private.tc2_pending_save(p_e)
  OR NOT EXISTS(SELECT FROM public.encounter_participants p WHERE p.id=rv.cursor_actor AND p.encounter_id=p_e
   AND ((rv.origin='remove' AND p.tc2_removed) OR (rv.origin='defeat' AND NOT p.tc2_removed)))))
 OR EXISTS(SELECT FROM public.encounter_reaction_windows WHERE encounter_id=p_e AND status='pending')
 THEN RAISE EXCEPTION 'TC2 all-down review stale'; END IF;
 INSERT INTO private.tc2_dm_review_command(request_id,review_id,encounter_id,epoch,gm_id,op,target,amount,reason)
 VALUES(p_request,p_review,p_e,p_epoch,gm,p_op,p_target,p_amount,why);
 IF p_op='finish' THEN
  -- No silent cancellation of a corrupt or orphaned older epoch.
  IF EXISTS(SELECT FROM private.tc2_mandatory_response m JOIN private.tc2_save_event ev ON ev.id=m.event
   WHERE m.encounter_id=p_e AND ev.result IS NULL AND m.epoch<>p_epoch)
  THEN RAISE EXCEPTION 'TC2 stale unresolved response requires review'; END IF;
  FOR pending_event IN SELECT m.event FROM private.tc2_mandatory_response m JOIN private.tc2_save_event ev ON ev.id=m.event
   WHERE m.encounter_id=p_e AND ev.result IS NULL ORDER BY m.event LOOP
   PERFORM private.tc2_cancel_review_response(pending_event,p_request,'encounter-ended');
   cancellation_count:=cancellation_count+1;
  END LOOP;
  UPDATE private.tc2_all_down_review SET cleared_at=clock_timestamp(),cleared_by=gm WHERE id=p_review;
  PERFORM private.tc2_bridge_clock_finish(p_e);
  v_result:=jsonb_build_object('requestId',p_request,'op',p_op,'status','resolved','cancelledResponses',cancellation_count);
 ELSE
  SELECT p.* INTO actor_row FROM public.encounter_participants p JOIN private.tc2_death_scope sc ON sc.actor=p.id AND sc.encounter_id=p.encounter_id
   WHERE p.id=p_target AND p.encounter_id=p_e AND NOT p.tc2_removed AND p.current_hp=0 AND p.is_defeated;
  IF NOT FOUND OR actor_row.max_hp IS NULL OR p_amount>actor_row.max_hp THEN RAISE EXCEPTION 'TC2 recovery target or amount unavailable'; END IF;
  SELECT * INTO rec FROM private.tc2_recovery WHERE participant=p_target FOR UPDATE;
  IF NOT FOUND OR coalesce(rec.decision,rec.baseline)<>'death-saves' THEN RAISE EXCEPTION 'TC2 recovery policy unavailable'; END IF;
  IF p_op='resurrect' THEN
   IF rec.outcome IS DISTINCT FROM 'dead' THEN RAISE EXCEPTION 'TC2 resurrection requires dead target'; END IF;
   -- Separately authorized explicit override of the dead-state guard only;
   -- pinned source still enforces HP cap and healing prevention.
   healed:=private.tc2_original_heal(p_target,p_amount);
  ELSE
   IF rec.outcome='dead' THEN RAISE EXCEPTION 'TC2 resurrection required'; END IF;
   healed:=public.encounter_apply_healing_internal_v1(p_target,p_amount);
  END IF;
  SELECT current_hp INTO actual_hp FROM public.encounter_participants WHERE id=p_target AND NOT is_defeated AND NOT tc2_removed;
  IF NOT FOUND OR actual_hp<=0 OR (healed->>'healingPrevented')::boolean IS DISTINCT FROM false
  OR (healed->>'healing')::integer IS DISTINCT FROM actual_hp
  THEN RAISE EXCEPTION 'TC2 GM recovery not confirmed'; END IF;
  UPDATE private.tc2_recovery SET successes=0,failures=0,outcome=NULL WHERE participant=p_target;
  -- Healing the current actor makes their pending death roll obsolete.
  -- Do not touch any other actor's response, epoch, or initiative cursor.
  IF p_target=enc.active_participant_id THEN
   SELECT m.event INTO pending_event FROM private.tc2_mandatory_response m JOIN private.tc2_save_event ev ON ev.id=m.event
    WHERE m.event=rv.event AND m.kind='death' AND m.actor=p_target AND ev.result IS NULL;
   IF FOUND THEN
    PERFORM private.tc2_cancel_review_response(pending_event,p_request,'gm-recovery');
    cancellation_count:=1;
    UPDATE public.encounter_participants SET action_available=true,bonus_action_available=true,reaction_available=true WHERE id=p_target;
   END IF;
  END IF;
  v_result:=jsonb_build_object('requestId',p_request,'op',p_op,'status','paused','targetId',p_target,'hp',actual_hp,
   'cancelledResponses',cancellation_count);
 END IF;
 INSERT INTO public.encounter_combat_log(encounter_id,round,turn_index,target_participant_id,event_type,summary,detail)
 VALUES(p_e,enc.round,enc.turn_index,p_target,'fixture_dm_adjudication','DM adjudicated all-down review',
 jsonb_build_object('requestId',p_request,'operation',p_op,'cancelledResponses',cancellation_count));
 UPDATE private.tc2_dm_review_command SET result=v_result WHERE request_id=p_request;
 RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.tc2_dm_all_down_state_v1(uuid),
 public.tc2_dm_adjudicate_all_down_v1(uuid,uuid,bigint,uuid,text,uuid,integer,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.tc2_dm_all_down_state_v1(uuid),
 public.tc2_dm_adjudicate_all_down_v1(uuid,uuid,bigint,uuid,text,uuid,integer,text) TO authenticated;

-- Regular lifecycle finish may not bypass the reasoned review even if the
-- current death response was cancelled by a prior recovery command.
DO $review_finish$
DECLARE src text:=pg_get_functiondef('private.tc2_bridge_clock_finish(uuid)'::regprocedure);
 k text:='IF private.tc2_pending_save(p_e) THEN RAISE EXCEPTION ''TC2 mandatory save pending''; END IF;';
BEGIN
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 adjudication finish guard drift'; END IF;
 EXECUTE replace(src,k,k||' IF EXISTS(SELECT FROM private.tc2_all_down_review WHERE encounter_id=p_e AND cleared_at IS NULL)
 THEN RAISE EXCEPTION ''TC2 all-down review requires explicit adjudication''; END IF;');
END $review_finish$;
NOTIFY pgrst,'reload schema';

-- Extend only the scratch signed lifecycle; keep no-cursor review locked
-- until the GM explicitly resumes or adjudicates the encounter.
DO $cursorless_review$
DECLARE src text; k text;
BEGIN
 src:=pg_get_functiondef('private.tc2_bridge_clock_resume(uuid)'::regprocedure);
 k:='SELECT tc2_next_id INTO successor FROM public.encounters WHERE id=p_e;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 cursorless resume drift'; END IF;
 EXECUTE replace(src,k,'PERFORM private.tc2_prepare_cursorless_resume(p_e); '||k);
 src:=pg_get_functiondef('public.tc2_signed_remove_v1(uuid,uuid,bigint)'::regprocedure);
 k:='IF private.tc2_pending_save(p_e) THEN RAISE EXCEPTION ''TC2 mandatory save pending''; END IF;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 cursorless removal guard drift'; END IF;
 EXECUTE replace(src,k,k||' IF EXISTS(SELECT FROM private.tc2_all_down_review WHERE encounter_id=p_e AND cleared_at IS NULL)
 THEN RAISE EXCEPTION ''TC2 all-down review requires explicit adjudication''; END IF;');
END $cursorless_review$;
NOTIFY pgrst,'reload schema';


-- Confirmed disconnect research. A trusted presence observer supplies
-- monotonically ordered evidence for the current controller and turn only.
-- It is NOT a heartbeat endpoint or a browser-accessible presence assertion.
CREATE TABLE private.tc2_disconnect_review(
 encounter_id uuid NOT NULL REFERENCES public.encounters(id), epoch bigint NOT NULL,
 actor uuid NOT NULL REFERENCES public.encounter_participants(id), controller uuid NOT NULL,
 revision bigint NOT NULL CHECK(revision>0),
 state text NOT NULL CHECK(state IN ('open','reconnected','approved')),
 due_at timestamptz NOT NULL, updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 -- GM uses this server-issued request ID for this disconnect episode.
 approval_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 approval_request uuid UNIQUE, approved_by uuid,
 CHECK(approval_request IS NULL OR approval_request=approval_id),
 PRIMARY KEY(encounter_id,epoch),
 CHECK((state='approved')=(approval_request IS NOT NULL AND approved_by IS NOT NULL)));
REVOKE ALL ON private.tc2_disconnect_review FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION private.tc2_disconnect_open(e uuid,a uuid,n bigint) RETURNS boolean
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT FROM private.tc2_disconnect_review d JOIN public.encounter_participants p
  ON p.id=d.actor AND p.encounter_id=d.encounter_id AND p.controller_user_id=d.controller
  WHERE d.encounter_id=e AND d.actor=a AND d.epoch=n AND d.state='open' AND NOT p.tc2_removed)
$$;
CREATE FUNCTION private.tc2_observe_disconnect(e uuid,a uuid,n bigint,c uuid,rev bigint,offline boolean) RETURNS boolean
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE d private.tc2_disconnect_review%rowtype;
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 trusted presence cannot run with JWT claims'; END IF;
 IF e IS NULL OR a IS NULL OR n IS NULL OR c IS NULL OR rev IS NULL OR rev<=0 OR offline IS NULL
 OR NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=e)
 THEN RAISE EXCEPTION 'TC2 disconnect evidence invalid'; END IF;
 PERFORM private.tc2_bridge_clock_lock(e);
 IF NOT EXISTS(SELECT FROM public.encounters q JOIN private.tc2_turn_research t ON t.encounter_id=q.id
  JOIN public.encounter_participants p ON p.id=q.active_participant_id AND p.encounter_id=q.id
  WHERE q.id=e AND q.status IN ('active','paused') AND p.id=a AND t.epoch=n AND p.controller_user_id=c
  AND NOT p.tc2_removed AND NOT public.is_admin(c))
 OR EXISTS(SELECT FROM private.tc2_misses_research WHERE participant_id=a AND takeover_pending)
 THEN RAISE EXCEPTION 'TC2 disconnect evidence stale'; END IF;
 SELECT * INTO d FROM private.tc2_disconnect_review WHERE encounter_id=e AND epoch=n FOR UPDATE;
 IF FOUND THEN
  IF d.actor IS DISTINCT FROM a OR d.controller IS DISTINCT FROM c OR d.state='approved' OR rev<d.revision
  THEN RAISE EXCEPTION 'TC2 disconnect evidence stale'; END IF;
  IF rev=d.revision THEN
   IF offline IS DISTINCT FROM (d.state='open') THEN RAISE EXCEPTION 'TC2 disconnect evidence conflict'; END IF;
   RETURN false;
  END IF;
  UPDATE private.tc2_disconnect_review SET revision=rev,state=CASE WHEN offline THEN 'open' ELSE 'reconnected' END,
   approval_id=CASE WHEN offline AND d.state='reconnected' THEN gen_random_uuid() ELSE d.approval_id END,
   due_at=CASE WHEN offline AND d.state='reconnected' THEN clock_timestamp()+interval '10 seconds' ELSE d.due_at END,
   updated_at=clock_timestamp() WHERE encounter_id=e AND epoch=n;
 ELSE
  INSERT INTO private.tc2_disconnect_review(encounter_id,epoch,actor,controller,revision,state,due_at)
   VALUES(e,n,a,c,rev,CASE WHEN offline THEN 'open' ELSE 'reconnected' END,clock_timestamp()+interval '10 seconds');
 END IF;
 PERFORM private.tc2_clock_reconcile_research(e);
 RETURN true;
END $$;
CREATE FUNCTION private.tc2_approve_disconnect(e uuid,a uuid,n bigint,r uuid) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog,auth AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS NULL OR public.is_admin(auth.uid()) IS NOT TRUE
 OR NOT private.tc2_disconnect_open(e,a,n)
 THEN RAISE EXCEPTION 'TC2 disconnect GM approval unavailable'; END IF;
 IF NOT EXISTS(SELECT FROM private.tc2_disconnect_review WHERE encounter_id=e AND epoch=n AND actor=a
  AND state='open' AND approval_id=r) THEN RAISE EXCEPTION 'TC2 stale disconnect approval'; END IF;
 UPDATE private.tc2_disconnect_review SET state='approved',approval_request=r,approved_by=auth.uid(),updated_at=clock_timestamp()
 WHERE encounter_id=e AND epoch=n AND state='open' AND due_at<=clock_timestamp();
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 reconnect grace not elapsed'; END IF;
 UPDATE private.tc2_turn_research SET held_remaining_ms=NULL WHERE encounter_id=e AND epoch=n;
END $$;
CREATE FUNCTION public.tc2_dm_disconnect_state_v1(p_e uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,auth AS $$
DECLARE d private.tc2_disconnect_review%rowtype;
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS NULL OR public.is_admin(auth.uid()) IS NOT TRUE
 THEN RAISE EXCEPTION 'TC2 GM required' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=p_e)
 THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 PERFORM private.tc2_bridge_clock_lock(p_e);
 IF EXISTS(SELECT FROM private.tc2_presence_worker WHERE encounter_id=p_e) AND NOT EXISTS(
  SELECT FROM private.tc2_presence_worker w JOIN public.encounters q ON q.id=w.encounter_id
  JOIN public.encounter_participants p ON p.id=q.active_participant_id JOIN private.tc2_turn_research t ON t.encounter_id=q.id
  WHERE q.id=p_e AND q.status IN ('active','paused') AND w.synced_actor=p.id AND w.synced_epoch=t.epoch
  AND w.synced_revision=p.tc2_control_revision AND w.valid_until>clock_timestamp())
 THEN RETURN jsonb_build_object('review',NULL,'status','monitoring-unavailable'); END IF;
 SELECT x.* INTO d FROM private.tc2_disconnect_review x JOIN private.tc2_turn_research t ON t.encounter_id=x.encounter_id AND t.epoch=x.epoch
 JOIN public.encounters q ON q.id=x.encounter_id AND q.active_participant_id=x.actor AND q.status IN ('active','paused')
 WHERE x.encounter_id=p_e AND private.tc2_disconnect_open(p_e,x.actor,x.epoch);
 IF NOT FOUND THEN RETURN jsonb_build_object('review',NULL,'status',CASE WHEN EXISTS(SELECT FROM private.tc2_presence_worker WHERE encounter_id=p_e) THEN 'connected' ELSE 'monitoring-unavailable' END); END IF;
 RETURN jsonb_build_object('status',CASE WHEN d.due_at<=clock_timestamp() THEN 'disconnected' ELSE 'reconnecting' END,'review',jsonb_build_object('actorId',d.actor,'epoch',d.epoch,'dueAt',d.due_at,
  'approvalRequestId',d.approval_id,'graceElapsed',d.due_at<=clock_timestamp(),'mandatorySavePending',private.tc2_pending_save(p_e)));
END $$;
REVOKE ALL ON FUNCTION private.tc2_disconnect_open(uuid,uuid,bigint),private.tc2_observe_disconnect(uuid,uuid,bigint,uuid,bigint,boolean),
 private.tc2_approve_disconnect(uuid,uuid,bigint,uuid),public.tc2_dm_disconnect_state_v1(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.tc2_dm_disconnect_state_v1(uuid) TO authenticated;

DO $disconnect$
DECLARE src text; k text;
BEGIN
 src:=pg_get_functiondef('private.tc2_clock_reconcile_research(uuid)'::regprocedure);
 k:='v_hold:=private.tc2_pending_save(p_e)';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 disconnect reconcile drift'; END IF;
 EXECUTE replace(src,k,k||' OR private.tc2_disconnect_open(p_e,e.active_participant_id,t.epoch)');
 src:=pg_get_functiondef('private.tc2_clock_ready_research(uuid,uuid,bigint)'::regprocedure);
 k:='THEN RAISE EXCEPTION ''TC2 clock held, expired, or stale''; END IF;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 disconnect ready drift'; END IF;
 EXECUTE replace(src,k,k||' IF private.tc2_disconnect_open(p_e,p_actor,p_epoch) THEN RAISE EXCEPTION ''TC2 disconnect GM decision pending''; END IF;');
 src:=pg_get_functiondef('public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid)'::regprocedure);
 k:='p_reason NOT IN (''manual'',''timeout'')';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 disconnect input drift'; END IF;
 src:=replace(src,k,'p_reason NOT IN (''manual'',''timeout'',''disconnect'')');
 k:='p_reason=''timeout'' OR p.controller_user_id';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 disconnect auth drift'; END IF;
 src:=replace(src,k,'p_reason IN (''timeout'',''disconnect'') OR p.controller_user_id');
 k:='IF t.held_remaining_ms IS NOT NULL THEN RAISE EXCEPTION ''TC2 clock held''; END IF;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 disconnect hold drift'; END IF;
 src:=replace(src,k,'IF p_reason<>''disconnect'' AND private.tc2_disconnect_open(e.id,p_actor,p_epoch)
 THEN RAISE EXCEPTION ''TC2 disconnect GM decision pending''; END IF;
 IF p_reason<>''disconnect'' AND t.held_remaining_ms IS NOT NULL THEN RAISE EXCEPTION ''TC2 clock held''; END IF;');
 k:='missed:=p_reason=''timeout'' AND NOT t.acted';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 disconnect strike drift'; END IF;
 EXECUTE replace(src,k,'IF p_reason=''disconnect'' THEN PERFORM private.tc2_approve_disconnect(e.id,p_actor,p_epoch,p_request); END IF;
 missed:=p_reason IN (''timeout'',''disconnect'') AND NOT t.acted');
END $disconnect$;
NOTIFY pgrst,'reload schema';


-- Signed temporary control, scratch only. AI selection is an explicit
-- intent with the approving GM as fallback controller; no AI principal.
CREATE TABLE private.tc2_control_assignment(
 id uuid PRIMARY KEY, encounter_id uuid NOT NULL REFERENCES public.encounters(id),
 actor uuid NOT NULL REFERENCES public.encounter_participants(id),
 original_controller uuid NOT NULL, effective_controller uuid NOT NULL,
 mode text NOT NULL CHECK(mode IN ('gm','delegate','ai')),
 assigned_epoch bigint NOT NULL, assigned_by uuid NOT NULL,
 reason text NOT NULL CHECK(length(reason) BETWEEN 1 AND 240),
 assigned_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 returned_at timestamptz, returned_epoch bigint, return_request uuid UNIQUE,
 CHECK(original_controller<>effective_controller),
 CHECK((returned_at IS NULL AND returned_epoch IS NULL AND return_request IS NULL)
 OR (returned_at IS NOT NULL AND returned_epoch IS NOT NULL AND return_request IS NOT NULL)));
CREATE UNIQUE INDEX tc2_one_temporary_controller ON private.tc2_control_assignment(actor) WHERE returned_at IS NULL;
REVOKE ALL ON private.tc2_control_assignment FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.tc2_control_request_available(r uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT r IS NOT NULL AND NOT EXISTS(SELECT FROM private.tc2_control_assignment WHERE id=r OR return_request=r)
 AND NOT EXISTS(SELECT FROM private.p13_guarded_commands WHERE request_id=r)
 AND NOT EXISTS(SELECT FROM public.encounter_command_requests WHERE request_id=r)
 AND NOT EXISTS(SELECT FROM private.tc2_mandatory_response WHERE event=r OR source_request=r)
 AND NOT EXISTS(SELECT FROM private.tc2_dm_review_command WHERE request_id=r)
$$;

CREATE FUNCTION public.tc2_assign_temporary_control_v1(p_e uuid,p_actor uuid,p_epoch bigint,p_request uuid,
 p_mode text,p_delegate uuid,p_reason text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,auth AS $$
DECLARE q public.encounters%rowtype; p public.encounter_participants%rowtype; d private.tc2_control_assignment%rowtype;
 gm uuid:=auth.uid(); c uuid; why text:=trim(p_reason);
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR gm IS NULL OR public.is_admin(gm) IS NOT TRUE
 THEN RAISE EXCEPTION 'TC2 GM required' USING ERRCODE='42501'; END IF;
 IF p_e IS NULL OR p_actor IS NULL OR p_epoch IS NULL OR p_request IS NULL OR p_mode IS NULL
 OR p_mode NOT IN ('gm','delegate','ai') OR coalesce(length(why),0) NOT BETWEEN 1 AND 240
 OR (p_mode='delegate')<>(p_delegate IS NOT NULL)
 OR NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=p_e)
 THEN RAISE EXCEPTION 'TC2 invalid temporary assignment'; END IF;
 c:=CASE WHEN p_mode='delegate' THEN p_delegate ELSE gm END;
 PERFORM private.tc2_bridge_clock_lock(p_e);
 SELECT * INTO STRICT q FROM public.encounters WHERE id=p_e;
 SELECT * INTO p FROM public.encounter_participants WHERE id=p_actor AND encounter_id=p_e AND NOT tc2_removed;
 IF NOT FOUND OR q.status NOT IN ('active','paused') THEN RAISE EXCEPTION 'TC2 temporary assignment unavailable'; END IF;
 SELECT * INTO d FROM private.tc2_control_assignment WHERE id=p_request;
 IF FOUND THEN
  IF d.encounter_id IS DISTINCT FROM p_e OR d.actor IS DISTINCT FROM p_actor OR d.assigned_epoch IS DISTINCT FROM p_epoch
  OR d.assigned_by IS DISTINCT FROM gm OR d.mode IS DISTINCT FROM p_mode OR d.effective_controller IS DISTINCT FROM c
  OR d.reason IS DISTINCT FROM why OR d.returned_at IS NOT NULL OR p.controller_user_id IS DISTINCT FROM c
  OR (p_mode='delegate' AND NOT EXISTS(SELECT FROM private.tc2_eligible_research WHERE encounter_id=p_e AND user_id=c))
  THEN RAISE EXCEPTION 'TC2 temporary assignment replay conflict'; END IF;
 ELSE
  IF NOT private.tc2_control_request_available(p_request)
  OR NOT EXISTS(SELECT FROM private.tc2_turn_research WHERE encounter_id=p_e AND epoch=p_epoch)
  OR NOT EXISTS(SELECT FROM private.tc2_misses_research WHERE participant_id=p_actor AND takeover_pending AND misses>=2)
  OR EXISTS(SELECT FROM private.tc2_control_assignment WHERE actor=p_actor AND returned_at IS NULL)
  OR p.controller_user_id IS NULL OR p.controller_user_id=c OR public.is_admin(p.controller_user_id) IS TRUE
  OR NOT EXISTS(SELECT FROM private.tc2_eligible_research WHERE encounter_id=p_e AND user_id=p.controller_user_id)
  OR (p_mode='delegate' AND (public.is_admin(c) IS TRUE OR NOT EXISTS(SELECT FROM private.tc2_eligible_research WHERE encounter_id=p_e AND user_id=c)))
  THEN RAISE EXCEPTION 'TC2 temporary assignment invalid or stale'; END IF;
  INSERT INTO private.tc2_control_assignment(id,encounter_id,actor,original_controller,effective_controller,mode,assigned_epoch,assigned_by,reason)
   VALUES(p_request,p_e,p_actor,p.controller_user_id,c,p_mode,p_epoch,gm,why) RETURNING * INTO d;
  UPDATE public.encounter_participants SET controller_user_id=c WHERE id=p_actor;
  UPDATE private.tc2_misses_research SET misses=0,takeover_pending=false WHERE participant_id=p_actor;
  INSERT INTO private.tc2_intervention_research(encounter_id,participant_id,gm_id,old_controller,new_controller)
   VALUES(p_e,p_actor,gm,p.controller_user_id,c);
  IF q.active_participant_id=p_actor THEN
   UPDATE private.tc2_turn_research SET deadline=NULL,held_remaining_ms=duration_seconds::bigint*1000
   WHERE encounter_id=p_e AND epoch=p_epoch;
   PERFORM private.tc2_clock_reconcile_research(p_e);
  END IF;
 END IF;
 RETURN jsonb_build_object('assignmentId',d.id,'mode',d.mode,'controllerId',d.effective_controller,
  'originalControllerId',d.original_controller,'aiExecution',CASE WHEN d.mode='ai' THEN 'gm-fallback' ELSE NULL END);
END $$;

-- Trusted reconnect proof, bound to assignment, actor, original identity,
-- and current epoch. A signed client cannot claim presence or invoke it.
CREATE FUNCTION private.tc2_reclaim_temporary_control(e uuid,a uuid,n bigint,assignment uuid,c uuid,r uuid)
RETURNS boolean LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE d private.tc2_control_assignment%rowtype; q public.encounters%rowtype; p public.encounter_participants%rowtype; pending boolean;
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 trusted reconnect cannot run with JWT claims'; END IF;
 IF e IS NULL OR a IS NULL OR n IS NULL OR assignment IS NULL OR c IS NULL OR r IS NULL
 OR NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=e)
 THEN RAISE EXCEPTION 'TC2 reconnect proof invalid'; END IF;
 PERFORM private.tc2_bridge_clock_lock(e);
 SELECT * INTO d FROM private.tc2_control_assignment WHERE id=assignment AND encounter_id=e AND actor=a AND original_controller=c FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 reconnect assignment unavailable'; END IF;
 SELECT * INTO STRICT q FROM public.encounters WHERE id=e;
 SELECT * INTO p FROM public.encounter_participants WHERE id=a AND encounter_id=e AND NOT tc2_removed;
 IF NOT FOUND OR q.status NOT IN ('active','paused')
 OR NOT EXISTS(SELECT FROM private.tc2_eligible_research WHERE encounter_id=e AND user_id=c)
 THEN RAISE EXCEPTION 'TC2 reconnect authority unavailable'; END IF;
 IF d.returned_at IS NOT NULL THEN
  IF d.return_request IS DISTINCT FROM r OR d.returned_epoch IS DISTINCT FROM n OR p.controller_user_id IS DISTINCT FROM c
  OR EXISTS(SELECT FROM private.tc2_control_assignment WHERE actor=a AND returned_at IS NULL)
  THEN RAISE EXCEPTION 'TC2 reconnect replay conflict'; END IF;
  RETURN true;
 END IF;
 IF p.controller_user_id IS DISTINCT FROM d.effective_controller OR NOT private.tc2_control_request_available(r)
 OR NOT EXISTS(SELECT FROM private.tc2_turn_research WHERE encounter_id=e AND epoch=n)
 THEN RAISE EXCEPTION 'TC2 reconnect proof stale'; END IF;
 SELECT EXISTS(SELECT FROM private.tc2_misses_research WHERE participant_id=a AND takeover_pending) INTO pending;
 UPDATE public.encounter_participants SET controller_user_id=c WHERE id=a;
 UPDATE private.tc2_misses_research SET misses=0,takeover_pending=false WHERE participant_id=a;
 UPDATE private.tc2_control_assignment SET returned_at=clock_timestamp(),returned_epoch=n,return_request=r WHERE id=assignment;
 IF q.active_participant_id=a THEN
  IF pending THEN UPDATE private.tc2_turn_research SET deadline=NULL,held_remaining_ms=duration_seconds::bigint*1000 WHERE encounter_id=e AND epoch=n; END IF;
  PERFORM private.tc2_clock_reconcile_research(e);
 END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION private.tc2_control_request_available(uuid),private.tc2_reclaim_temporary_control(uuid,uuid,bigint,uuid,uuid,uuid),
 public.tc2_assign_temporary_control_v1(uuid,uuid,bigint,uuid,text,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.tc2_assign_temporary_control_v1(uuid,uuid,bigint,uuid,text,uuid,text) TO authenticated;

-- Joined bridge must not bypass the new assignment snapshot by calling
-- legacy intervention. Earlier isolated/nonjoined research remains intact.
DO $temporary_control$
DECLARE src text; k text;
BEGIN
 src:=pg_get_functiondef('public.tc2_intervene_research_v1(uuid,uuid)'::regprocedure);
 k:='SELECT encounter_id INTO v_eid FROM public.encounter_participants WHERE id=p_actor;';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 temporary intervention drift'; END IF;
 EXECUTE replace(src,k,k||' IF EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=v_eid)
 THEN RAISE EXCEPTION ''TC2 signed temporary assignment required''; END IF;');
END $temporary_control$;
NOTIFY pgrst,'reload schema';

-- Final joined disposable stage only. Retire the earlier race harness writer.
DO $legacy_writer$
DECLARE src text:=pg_get_functiondef('public.p13_reassign_active_controller_research_v1(uuid,uuid)'::regprocedure);
 k text:='UPDATE public.encounter_participants SET';
BEGIN
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 legacy controller writer drift'; END IF;
 EXECUTE replace(src,k,'IF EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=v_eid)
 THEN RAISE EXCEPTION ''TC2 signed temporary assignment required''; END IF; '||k);
END $legacy_writer$;

-- Record terminal closure separately from a verified reconnect.
ALTER TABLE private.tc2_control_assignment ADD COLUMN closed_at timestamptz,
 ADD COLUMN closed_for text CHECK(closed_for IN ('removed','resolved')),
 ADD CONSTRAINT tc2_control_terminal CHECK((closed_at IS NULL)=(closed_for IS NULL)
 AND (closed_at IS NULL OR returned_at IS NULL));
CREATE FUNCTION private.tc2_close_control(e uuid,a uuid,why text) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE d private.tc2_control_assignment%rowtype;
BEGIN
 FOR d IN SELECT * FROM private.tc2_control_assignment WHERE encounter_id=e AND (a IS NULL OR actor=a)
  AND returned_at IS NULL AND closed_at IS NULL ORDER BY actor FOR UPDATE LOOP
  UPDATE public.encounter_participants SET controller_user_id=d.original_controller
   WHERE id=d.actor AND encounter_id=e AND controller_user_id=d.effective_controller;
  IF NOT FOUND THEN RAISE EXCEPTION 'TC2 terminal controller mismatch'; END IF;
  UPDATE private.tc2_control_assignment SET closed_at=clock_timestamp(),closed_for=why WHERE id=d.id;
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION private.tc2_close_control(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
DO $terminal_control$
DECLARE src text; k text;
BEGIN
 src:=pg_get_functiondef('public.tc2_signed_remove_v1(uuid,uuid,bigint)'::regprocedure);
 k:='PERFORM private.tc2_bridge_clock_remove(p_e,p_p);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 removal closure drift'; END IF;
 EXECUTE replace(src,k,k||' PERFORM private.tc2_close_control(p_e,p_p,''removed'');');
 src:=pg_get_functiondef('private.tc2_bridge_clock_finish(uuid)'::regprocedure);
 k:='PERFORM private.tc2_finish(p_e);';
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 finish closure drift'; END IF;
 EXECUTE replace(src,k,k||' PERFORM private.tc2_close_control(p_e,NULL,''resolved'');');
END $terminal_control$;
NOTIFY pgrst,'reload schema';

-- Preserve superseded observations without letting them occupy the new
-- controller's turn. Rotate identity even if the same user later returns.
ALTER TABLE public.encounter_participants ADD COLUMN tc2_control_revision bigint NOT NULL DEFAULT 0;
CREATE TABLE private.tc2_prior_presence(
 actor uuid NOT NULL, control_revision bigint NOT NULL, observation jsonb NOT NULL,
 archived_at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(actor,control_revision));
CREATE FUNCTION private.tc2_rotate_presence() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.controller_user_id IS DISTINCT FROM OLD.controller_user_id THEN
  NEW.tc2_control_revision:=OLD.tc2_control_revision+1;
  WITH old_review AS (
   DELETE FROM private.tc2_disconnect_review d USING private.tc2_turn_research t
   WHERE d.encounter_id=OLD.encounter_id AND d.actor=OLD.id AND d.controller=OLD.controller_user_id
   AND t.encounter_id=d.encounter_id AND t.epoch=d.epoch AND d.state<>'approved' RETURNING d.*
  ) INSERT INTO private.tc2_prior_presence(actor,control_revision,observation)
    SELECT OLD.id,OLD.tc2_control_revision,to_jsonb(o) FROM old_review o;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER tc2_rotate_presence BEFORE UPDATE OF controller_user_id ON public.encounter_participants
 FOR EACH ROW EXECUTE FUNCTION private.tc2_rotate_presence();

-- Complete trusted snapshots only. Missing or uncertain session data must
-- never be submitted as an empty snapshot. Sequence survives worker restart.
CREATE TABLE private.tc2_presence_snapshot(
 actor uuid NOT NULL, control_revision bigint NOT NULL, epoch bigint NOT NULL,
 seq bigint NOT NULL, sessions uuid[] NOT NULL, PRIMARY KEY(actor,control_revision,epoch));
CREATE FUNCTION private.tc2_observe_sessions(e uuid,a uuid,n bigint,c uuid,generation bigint,rev bigint,live uuid[])
RETURNS boolean LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE prior private.tc2_presence_snapshot%rowtype; canonical uuid[]; changed boolean;
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' OR live IS NULL OR rev IS NULL OR rev<1
 OR cardinality(live)>64 OR coalesce(array_ndims(live),1)<>1 OR array_position(live,NULL) IS NOT NULL
 THEN RAISE EXCEPTION 'TC2 invalid trusted snapshot'; END IF;
 PERFORM private.tc2_bridge_clock_lock(e);
 IF NOT EXISTS(SELECT FROM public.encounter_participants p JOIN private.tc2_turn_research t ON t.encounter_id=p.encounter_id
 JOIN public.encounters q ON q.id=t.encounter_id WHERE p.id=a AND p.encounter_id=e AND p.controller_user_id=c
 AND p.tc2_control_revision=generation AND t.epoch=n AND q.active_participant_id=a AND q.status IN ('active','paused') AND NOT p.tc2_removed)
 THEN RAISE EXCEPTION 'TC2 stale presence generation'; END IF;
 canonical:=ARRAY(SELECT DISTINCT u FROM unnest(live) u ORDER BY u);
 SELECT * INTO prior FROM private.tc2_presence_snapshot WHERE actor=a AND control_revision=generation AND epoch=n;
 IF FOUND THEN
  IF rev<prior.seq OR (rev=prior.seq AND canonical<>prior.sessions) THEN RAISE EXCEPTION 'TC2 stale or conflicting snapshot'; END IF;
  IF rev=prior.seq THEN RETURN false; END IF;
 END IF;
 changed:=private.tc2_observe_disconnect(e,a,n,c,rev,cardinality(canonical)=0);
 INSERT INTO private.tc2_presence_snapshot(actor,control_revision,epoch,seq,sessions) VALUES(a,generation,n,rev,canonical)
 ON CONFLICT(actor,control_revision,epoch) DO UPDATE SET seq=excluded.seq,sessions=excluded.sessions;
 RETURN changed;
END $$;
REVOKE ALL ON private.tc2_presence_snapshot,private.tc2_prior_presence FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION private.tc2_rotate_presence(),private.tc2_observe_sessions(uuid,uuid,bigint,uuid,bigint,bigint,uuid[])
 FROM PUBLIC,anon,authenticated,service_role;

-- Trusted worker restart barrier. Unknown coverage holds disconnect decisions
-- until a full snapshot for the same controller and turn is committed.
CREATE TABLE private.tc2_presence_worker(
 encounter_id uuid PRIMARY KEY REFERENCES public.encounters(id), token uuid NOT NULL UNIQUE,
 synced_epoch bigint, synced_actor uuid, synced_revision bigint, valid_until timestamptz);
ALTER TABLE private.tc2_presence_snapshot ADD COLUMN incomplete_seq bigint, ADD COLUMN last_observed_at timestamptz;
CREATE FUNCTION private.tc2_restart_presence(e uuid,previous uuid) RETURNS uuid
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE old_token uuid; fresh uuid:=gen_random_uuid();
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' OR NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=e)
 THEN RAISE EXCEPTION 'TC2 trusted presence required'; END IF;
 PERFORM private.tc2_bridge_clock_lock(e);
 SELECT token INTO old_token FROM private.tc2_presence_worker WHERE encounter_id=e;
 IF previous IS DISTINCT FROM old_token THEN RAISE EXCEPTION 'TC2 stale presence worker'; END IF;
 INSERT INTO private.tc2_presence_worker(encounter_id,token) VALUES(e,fresh)
 ON CONFLICT(encounter_id) DO UPDATE SET token=fresh,valid_until=NULL,synced_epoch=NULL,synced_actor=NULL,synced_revision=NULL;
 RETURN fresh;
END $$;
CREATE FUNCTION private.tc2_sync_presence(e uuid,a uuid,n bigint,c uuid,generation bigint,worker uuid,seq_no bigint,complete boolean,live uuid[],observed_at timestamptz)
RETURNS boolean LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE changed boolean; prior_seq bigint; gap boolean; previous_time timestamptz; received timestamptz;
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 trusted presence required'; END IF;
 PERFORM private.tc2_bridge_clock_lock(e);
 IF NOT EXISTS(SELECT FROM private.tc2_presence_worker WHERE encounter_id=e AND token=worker)
 THEN RAISE EXCEPTION 'TC2 stale presence worker'; END IF;
 received:=clock_timestamp();
 IF observed_at IS NULL OR observed_at>received OR observed_at<=received-interval '15 seconds'
 THEN RAISE EXCEPTION 'TC2 observation outside freshness window'; END IF;
 SELECT greatest(seq,incomplete_seq),last_observed_at INTO prior_seq,previous_time FROM private.tc2_presence_snapshot WHERE actor=a AND epoch=n AND control_revision=generation;
 IF seq_no>prior_seq AND observed_at<=previous_time THEN RAISE EXCEPTION 'TC2 observation time regression'; END IF;
 SELECT valid_until IS NULL OR valid_until<=received INTO gap FROM private.tc2_presence_worker WHERE encounter_id=e;
 IF complete IS NOT TRUE OR live IS NULL THEN
  IF prior_seq IS NULL OR NOT EXISTS(SELECT FROM private.tc2_presence_worker WHERE encounter_id=e AND synced_epoch=n AND synced_actor=a AND synced_revision=generation) THEN RAISE EXCEPTION 'TC2 incomplete presence'; END IF;
  IF seq_no IS NULL OR seq_no<=prior_seq OR NOT EXISTS(SELECT FROM public.encounters q JOIN private.tc2_turn_research t ON t.encounter_id=q.id
   JOIN public.encounter_participants p ON p.id=q.active_participant_id WHERE q.id=e AND p.id=a AND p.controller_user_id=c
   AND t.epoch=n AND p.tc2_control_revision=generation AND q.status IN ('active','paused') AND NOT p.tc2_removed)
  THEN RAISE EXCEPTION 'TC2 stale partial report'; END IF;
  UPDATE private.tc2_presence_snapshot SET incomplete_seq=seq_no,last_observed_at=observed_at WHERE actor=a AND epoch=n AND control_revision=generation;
  UPDATE private.tc2_presence_worker SET valid_until=NULL WHERE encounter_id=e;
  RETURN false;
 END IF;
 IF seq_no<=prior_seq AND EXISTS(SELECT FROM private.tc2_presence_worker WHERE encounter_id=e AND valid_until IS NULL)
 THEN RAISE EXCEPTION 'TC2 fresh snapshot required'; END IF;
 changed:=private.tc2_observe_sessions(e,a,n,c,generation,seq_no,live);
 IF NOT changed THEN RETURN false; END IF;
 IF gap AND cardinality(live)=0 THEN
  UPDATE private.tc2_disconnect_review SET approval_id=gen_random_uuid(),due_at=clock_timestamp()+interval '10 seconds'
   WHERE encounter_id=e AND epoch=n AND actor=a AND state='open';
 END IF;
 UPDATE private.tc2_presence_snapshot SET last_observed_at=observed_at WHERE actor=a AND epoch=n AND control_revision=generation;
 UPDATE private.tc2_presence_worker SET valid_until=observed_at+interval '15 seconds',synced_epoch=n,synced_actor=a,synced_revision=generation WHERE encounter_id=e;
 RETURN changed;
END $$;
REVOKE ALL ON private.tc2_presence_worker FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION private.tc2_restart_presence(uuid,uuid),private.tc2_sync_presence(uuid,uuid,bigint,uuid,bigint,uuid,bigint,boolean,uuid[],timestamptz)
 FROM PUBLIC,anon,authenticated,service_role;
DO $resync$
DECLARE src text:=pg_get_functiondef('private.tc2_approve_disconnect(uuid,uuid,bigint,uuid)'::regprocedure);
 k text:='UPDATE private.tc2_disconnect_review SET state=''approved''';
BEGIN
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 resync guard drift'; END IF;
 EXECUTE replace(src,k,'IF EXISTS(SELECT FROM private.tc2_presence_worker w JOIN public.encounter_participants p ON p.id=a
 WHERE w.encounter_id=e AND (w.valid_until IS NULL OR w.valid_until<=clock_timestamp() OR w.synced_epoch IS DISTINCT FROM n OR w.synced_actor IS DISTINCT FROM a
 OR w.synced_revision IS DISTINCT FROM p.tc2_control_revision)) THEN RAISE EXCEPTION ''TC2 presence resync required''; END IF; '||k);
END $resync$;

-- Disposable authenticated heartbeat ingress and trusted collection.
CREATE TABLE private.tc2_session_beat(
 encounter_id uuid NOT NULL, actor uuid NOT NULL, generation bigint NOT NULL,
 controller uuid NOT NULL, sid uuid NOT NULL, seen timestamptz NOT NULL,
 PRIMARY KEY(encounter_id,actor,generation,controller,sid));
REVOKE ALL ON private.tc2_session_beat FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.tc2_heartbeat_v1(p_e uuid,p_actor uuid,p_generation bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u uuid:=auth.uid(); sid_claim uuid:=(current_setting('request.jwt.claims',true)::jsonb->>'session_id')::uuid;
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR u IS NULL OR sid_claim IS NULL
 OR NOT EXISTS(SELECT FROM private.tc2_signed_bridge_scope WHERE encounter_id=p_e)
 THEN RAISE EXCEPTION 'TC2 authenticated session required'; END IF;
 PERFORM private.tc2_bridge_clock_lock(p_e);
 IF NOT EXISTS(SELECT FROM public.encounter_participants p JOIN public.encounters q ON q.id=p.encounter_id
 WHERE q.id=p_e AND q.status IN ('active','paused') AND p.id=p_actor AND p.controller_user_id=u
 AND p.tc2_control_revision=p_generation AND NOT p.tc2_removed)
 THEN RAISE EXCEPTION 'TC2 heartbeat controller required'; END IF;
 INSERT INTO private.tc2_session_beat VALUES(p_e,p_actor,p_generation,u,sid_claim,clock_timestamp())
 ON CONFLICT(encounter_id,actor,generation,controller,sid) DO UPDATE SET seen=excluded.seen;
 RETURN true;
END $$;

CREATE FUNCTION private.tc2_collect_beats(e uuid,worker uuid) RETURNS boolean
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE a uuid; c uuid; gen bigint; n bigint; stamp timestamptz; ids uuid[]; next_seq bigint;
BEGIN
 IF auth.uid() IS NOT NULL OR coalesce(auth.role(),'')<>'' THEN RAISE EXCEPTION 'TC2 trusted collector required'; END IF;
 PERFORM private.tc2_bridge_clock_lock(e);
 IF NOT EXISTS(SELECT FROM private.tc2_presence_worker WHERE encounter_id=e AND token=worker)
 THEN RAISE EXCEPTION 'TC2 stale presence worker'; END IF;
 SELECT p.id,p.controller_user_id,p.tc2_control_revision,t.epoch INTO STRICT a,c,gen,n
 FROM public.encounters q JOIN public.encounter_participants p ON p.id=q.active_participant_id AND p.encounter_id=q.id
 JOIN private.tc2_turn_research t ON t.encounter_id=q.id
 WHERE q.id=e AND q.status IN ('active','paused') AND NOT p.tc2_removed;
 stamp:=clock_timestamp();
 SELECT array_agg(sid ORDER BY sid) FILTER(WHERE seen>stamp-interval '15 seconds') INTO ids
 FROM private.tc2_session_beat WHERE encounter_id=e AND actor=a AND generation=gen AND controller=c;
 -- No observation ever received is unknown, not confirmed offline.
 IF NOT FOUND OR NOT EXISTS(SELECT FROM private.tc2_session_beat WHERE encounter_id=e AND actor=a AND generation=gen AND controller=c)
 THEN RETURN false; END IF;
 SELECT greatest(seq,incomplete_seq) INTO next_seq FROM private.tc2_presence_snapshot WHERE actor=a AND epoch=n AND control_revision=gen;
 RETURN private.tc2_sync_presence(e,a,n,c,gen,worker,coalesce(next_seq,0)+1,true,coalesce(ids,ARRAY[]::uuid[]),stamp);
END $$;
REVOKE ALL ON FUNCTION private.tc2_collect_beats(uuid,uuid),public.tc2_heartbeat_v1(uuid,uuid,bigint) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.tc2_heartbeat_v1(uuid,uuid,bigint) TO authenticated;

-- A reconnect after collection but before the DM click vetoes the skip.
DO $beat_guard$
DECLARE src text:=pg_get_functiondef('private.tc2_approve_disconnect(uuid,uuid,bigint,uuid)'::regprocedure);
 k text:='UPDATE private.tc2_disconnect_review SET state=''approved''';
BEGIN
 IF cardinality(string_to_array(src,k))<>2 THEN RAISE EXCEPTION 'TC2 heartbeat guard drift'; END IF;
 EXECUTE replace(src,k,'IF EXISTS(SELECT FROM private.tc2_session_beat b JOIN public.encounter_participants p ON p.id=b.actor
 WHERE b.encounter_id=e AND b.actor=a AND b.generation=p.tc2_control_revision AND b.controller=p.controller_user_id
 AND b.seen>clock_timestamp()-interval ''15 seconds'') THEN RAISE EXCEPTION ''TC2 session returned''; END IF; '||k);
END $beat_guard$;
NOTIFY pgrst,'reload schema';
