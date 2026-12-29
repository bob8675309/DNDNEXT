-- Joined signed and resource-backed research; no production migration.
DO $$ BEGIN
 IF current_database()<>'postgres' OR current_setting('server_version_num')::int<170000
 OR current_setting('tc2.signed_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 signed bridge scratch only'; END IF;
END $$;
CREATE TABLE private.tc2_signed_bridge_scope(encounter_id uuid PRIMARY KEY);
REVOKE ALL ON private.tc2_signed_bridge_scope FROM PUBLIC,anon,authenticated;
-- Same prior narrowed refresh trigger, not a rewrite of migration body.
DROP TRIGGER encounter_spell_slots_refresh_on_activation ON public.encounters;
CREATE TRIGGER encounter_spell_slots_refresh_on_activation
 AFTER UPDATE OF status ON public.encounters FOR EACH ROW
 WHEN (new.status='active' AND old.status IN ('draft','ready','initiative'))
 EXECUTE FUNCTION private.refresh_encounter_spell_slots_on_activation_v1();
-- Compose actual window state and E/C/P/T acquisition into established helpers.
DO $patch$
DECLARE src text; anchor text;
BEGIN
 src:=pg_get_functiondef('private.tc2_bridge_resume(uuid)'::regprocedure);
 anchor:='OR e.tc2_resolution OR e.tc2_reaction_pending';
 IF position(anchor IN src)=0 THEN RAISE EXCEPTION 'TC2 resume anchor drift'; END IF;
 EXECUTE replace(src,anchor,'OR e.tc2_resolution OR ((e.tc2_next_id IS NOT NULL OR e.active_participant_id IS NULL) AND EXISTS(SELECT 1 FROM public.encounter_reaction_windows WHERE encounter_id=p_e AND status=''pending''))');
 src:=pg_get_functiondef('private.tc2_clock_scope_research(uuid)'::regprocedure);
 anchor:='PERFORM id FROM public.encounters WHERE id=e FOR UPDATE;';
 IF position(anchor IN src)=0 THEN RAISE EXCEPTION 'TC2 E/C scope anchor drift'; END IF;
 EXECUTE replace(src,anchor,'PERFORM private.tc2_lock(e);');
 src:=pg_get_functiondef('public.tc2_finish_turn_research_v1(uuid,bigint,text,uuid)'::regprocedure);
 anchor:='PERFORM id FROM public.encounter_participants WHERE encounter_id=v_eid ORDER BY id FOR UPDATE;';
 IF position(anchor IN src)=0 THEN RAISE EXCEPTION 'TC2 E/C end anchor drift'; END IF;
 EXECUTE replace(src,anchor,'PERFORM private.tc2_lock(v_eid); '||anchor);
END $patch$;

CREATE FUNCTION public.tc2_signed_bridge_lifecycle_v1(p_e uuid,p_op text,p_epoch bigint,p_seconds integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
BEGIN
 IF auth.role()<>'authenticated' OR auth.uid() IS NULL OR NOT public.is_admin(auth.uid())
 THEN RAISE EXCEPTION 'TC2 GM required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM private.tc2_signed_bridge_scope WHERE encounter_id=p_e)
 THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 IF p_op='start' THEN
  IF p_epoch IS NOT NULL THEN RAISE EXCEPTION 'TC2 unexpected start epoch'; END IF;
  PERFORM private.tc2_bridge_clock_start(p_e,p_seconds);
 ELSE
  PERFORM private.tc2_bridge_clock_lock(p_e);
  IF p_seconds IS NOT NULL OR NOT EXISTS(SELECT 1 FROM private.tc2_turn_research WHERE encounter_id=p_e AND epoch=p_epoch)
  THEN RAISE EXCEPTION 'TC2 stale lifecycle'; END IF;
  CASE p_op
   WHEN 'pause' THEN PERFORM private.tc2_bridge_clock_pause(p_e);
   WHEN 'resume' THEN PERFORM private.tc2_bridge_clock_resume(p_e);
   WHEN 'finish' THEN PERFORM private.tc2_bridge_clock_finish(p_e);
   ELSE RAISE EXCEPTION 'TC2 invalid lifecycle operation';
  END CASE;
 END IF;
 RETURN true;
END $$;

CREATE FUNCTION public.tc2_signed_bridge_sheet_v1(p_c uuid,p_kind text,p_operation text,p_pool text,p_level integer,p_assignment uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
BEGIN
 IF auth.role()<>'authenticated' OR auth.uid() IS NULL THEN RAISE EXCEPTION 'TC2 authenticated required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.encounter_participants p JOIN private.tc2_signed_bridge_scope s
 ON s.encounter_id=p.encounter_id WHERE p.character_id=p_c)
 THEN RAISE EXCEPTION 'TC2 joined character scope required'; END IF;
 RETURN private.tc2_bridge_sheet(p_c,p_kind,p_operation,p_pool,p_level,p_assignment);
END $$;

-- Narrow source-qualified spell family only; no other adapter implied.
CREATE FUNCTION public.tc2_signed_bridge_cure_v1(p_actor uuid,p_target uuid,p_assignment uuid,p_level integer,p_epoch bigint,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; c uuid; key text; g jsonb; result_json jsonb; before_count integer; after_count integer; available boolean;
BEGIN
 IF p_actor IS NULL OR p_target IS NULL OR p_assignment IS NULL OR p_level IS NULL OR p_level NOT BETWEEN 1 AND 9
 OR p_epoch IS NULL OR p_request IS NULL THEN RAISE EXCEPTION 'TC2 invalid spell operands'; END IF;
 e:=private.tc2_clock_scope_research(p_actor);
 IF NOT EXISTS(SELECT 1 FROM private.tc2_signed_bridge_scope WHERE encounter_id=e)
 THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 SELECT p.character_id,lower(s.spell_key) INTO c,key FROM public.encounter_participants p
 JOIN public.character_spells a ON a.character_id=p.character_id AND a.id=p_assignment
 JOIN public.spells_catalog s ON s.id=a.spell_id WHERE p.id=p_actor;
 IF key IS DISTINCT FROM 'cure-wounds|xphb' THEN RAISE EXCEPTION 'TC2 unsupported spell'; END IF;
 g:=private.p13_guard_enter_v1(p_request,p_actor,p_target,'spell_single',jsonb_build_object(
 'family','spell_single','version','tc2-joined-v1','turnEpoch',p_epoch,'assignmentId',p_assignment,'targetId',p_target,'slotLevel',p_level,'spellKey',key));
 IF g->>'kind'='replay' THEN RETURN g->'result'; END IF;
 PERFORM private.tc2_clock_ready_research(e,p_actor,p_epoch);
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 SELECT action_available INTO available FROM public.encounter_participants WHERE id=p_actor;
 SELECT coalesce(sum(slots_remaining),0) INTO before_count FROM public.encounter_spell_slots WHERE participant_id=p_actor AND slot_level=p_level;
 result_json:=public.encounter_cast_spell_v9(p_actor,p_assignment,p_target,p_level,p_request);
 SELECT coalesce(sum(slots_remaining),0) INTO after_count FROM public.encounter_spell_slots WHERE participant_id=p_actor AND slot_level=p_level;
 IF NOT available OR (SELECT action_available FROM public.encounter_participants WHERE id=p_actor)
 OR after_count<>before_count-1 THEN RAISE EXCEPTION 'TC2 source spell receipt mismatch'; END IF;
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 UPDATE private.tc2_turn_research SET acted=true WHERE encounter_id=e;
 UPDATE private.p13_guarded_commands SET result=result_json WHERE request_id=p_request;
 RETURN result_json;
END $$;

REVOKE ALL ON FUNCTION private.tc2_lock(uuid),private.tc2_reserved(uuid,uuid),private.tc2_pause(uuid),private.tc2_finish(uuid),
 private.tc2_bridge_check_conflict(uuid),private.tc2_bridge_assert_parity(uuid,uuid),private.tc2_bridge_start(uuid),
 private.tc2_bridge_resume(uuid),private.tc2_bridge_lock_sheet(uuid),private.tc2_bridge_sheet(uuid,text,text,text,integer,uuid),
 private.tc2_bridge_clock_lock(uuid),private.tc2_bridge_clock_start(uuid,integer),private.tc2_bridge_clock_pause(uuid),
 private.tc2_bridge_clock_resume(uuid),private.tc2_bridge_clock_finish(uuid) FROM PUBLIC,anon,authenticated;
-- Scratch only: prevent known direct lifecycle/sheet/cast bypasses in this
-- test stage. Prior commands, Realtime/profile and all-writer cutover remain open.
REVOKE ALL ON FUNCTION public.admin_start_encounter_v1(uuid),public.admin_set_encounter_status_v1(uuid,text),
 public.tc2_clock_pause_research_v1(uuid,bigint,boolean),public.character_sheet_resource_profile_v1(uuid),
 public.character_sheet_resource_profile_v2(uuid),public.encounter_spellcasting_profile_v2(uuid),
 public.update_character_spell_slot_v1(uuid,text,integer,text),public.update_character_spell_use_v1(uuid,uuid,text),
 public.complete_character_rest_v1(uuid,text),public.encounter_cast_spell_v9(uuid,uuid,uuid,integer,uuid),public.p13_candidate_cast_spell_v1(uuid,uuid,uuid,integer,uuid)
 FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.tc2_signed_bridge_lifecycle_v1(uuid,text,bigint,integer),
 public.tc2_signed_bridge_sheet_v1(uuid,text,text,text,integer,uuid),
 public.tc2_signed_bridge_cure_v1(uuid,uuid,uuid,integer,bigint,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_bridge_lifecycle_v1(uuid,text,bigint,integer),
 public.tc2_signed_bridge_sheet_v1(uuid,text,text,text,integer,uuid),
 public.tc2_signed_bridge_cure_v1(uuid,uuid,uuid,integer,bigint,uuid) TO authenticated;
NOTIFY pgrst,'reload schema';
