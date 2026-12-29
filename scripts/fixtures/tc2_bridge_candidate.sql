-- DISPOSABLE candidate only, not a production migration or RPC grant plan.
DO $$ BEGIN
 IF current_database() <> 'p13_tc2_bridge_sandbox'
 OR current_setting('tc2.bridge_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 bridge scratch DB required'; END IF;
END $$;

-- Reuse the actual refresh trigger BODY; only staged activation refreshes.
-- A paused resume must check existing ledgers instead of overwriting them.
DROP TRIGGER encounter_spell_slots_refresh_on_activation ON public.encounters;
CREATE TRIGGER encounter_spell_slots_refresh_on_activation
 AFTER UPDATE OF status ON public.encounters FOR EACH ROW
 WHEN (new.status='active' AND old.status IN ('draft','ready','initiative'))
 EXECUTE FUNCTION private.refresh_encounter_spell_slots_on_activation_v1();

CREATE FUNCTION private.tc2_bridge_check_conflict(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM public.encounter_participants p WHERE p.encounter_id=p_e
  AND NOT p.tc2_removed AND p.character_id IS NOT NULL
  AND private.tc2_reserved(p.character_id,p_e))
 THEN RAISE EXCEPTION 'TC2 bridge reservation conflict' USING ERRCODE='23505'; END IF;
 IF EXISTS(SELECT character_id FROM public.encounter_participants WHERE encounter_id=p_e AND NOT tc2_removed
  AND character_id IS NOT NULL GROUP BY character_id HAVING count(*)>1)
 THEN RAISE EXCEPTION 'TC2 duplicate canonical participant'; END IF;
END $$;

-- Exact persisted/tactical slot pool identity, including class and recharge metadata.
-- This does not certify progression/catalog changes not yet synchronized.
CREATE FUNCTION private.tc2_bridge_assert_parity(p_p uuid,p_c uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE a jsonb; b jsonb;
BEGIN
 SELECT jsonb_agg(jsonb_build_array(pool_key,slot_level,slots_max,slots_remaining,recharge_key,
  source_class_id,source_class_key,source_book,source_ruleset,source_class_level) ORDER BY pool_key,slot_level)
 INTO a FROM public.character_spell_slots WHERE character_id=p_c;
 SELECT jsonb_agg(jsonb_build_array(pool_key,slot_level,slots_max,slots_remaining,recharge_key,
  source_class_id,source_class_key,source_book,source_ruleset,source_class_level) ORDER BY pool_key,slot_level)
 INTO b FROM public.encounter_spell_slots WHERE participant_id=p_p;
 IF a IS DISTINCT FROM b THEN RAISE EXCEPTION 'TC2 bridge resource mismatch' USING ERRCODE='55000'; END IF;
END $$;

CREATE FUNCTION private.tc2_bridge_start(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 PERFORM private.tc2_lock(p_e);
 PERFORM private.tc2_bridge_check_conflict(p_e);
 PERFORM public.admin_start_encounter_v1(p_e);
END $$;

CREATE FUNCTION private.tc2_bridge_resume(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE e public.encounters%rowtype; target uuid; p record;
BEGIN
 PERFORM private.tc2_lock(p_e);
 SELECT * INTO e FROM public.encounters WHERE id=p_e;
 IF e.status<>'paused' OR e.tc2_resolution OR e.tc2_reaction_pending
 THEN RAISE EXCEPTION 'TC2 bridge GM resolution required'; END IF;
 PERFORM private.tc2_bridge_check_conflict(p_e);
 target:=coalesce(e.tc2_next_id,e.active_participant_id);
 IF NOT EXISTS(SELECT 1 FROM public.encounter_participants WHERE id=target
  AND encounter_id=p_e AND NOT tc2_removed AND NOT is_defeated AND initiative IS NOT NULL)
 THEN RAISE EXCEPTION 'TC2 bridge continuation invalid'; END IF;
 FOR p IN SELECT id,character_id FROM public.encounter_participants WHERE encounter_id=p_e
  AND NOT tc2_removed AND character_id IS NOT NULL ORDER BY id LOOP
  PERFORM private.tc2_bridge_assert_parity(p.id,p.character_id);
 END LOOP;
 PERFORM public.admin_set_encounter_status_v1(p_e,'active');
 UPDATE public.encounters SET active_participant_id=target,
  round=coalesce(e.tc2_next_round,e.round),turn_index=coalesce(e.tc2_next_index,e.turn_index),
  tc2_next_id=NULL,tc2_next_round=NULL,tc2_next_index=NULL WHERE id=p_e;
END $$;

CREATE FUNCTION private.tc2_bridge_lock_sheet(p_c uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 IF current_setting('transaction_isolation') <> 'read committed' THEN
  RAISE EXCEPTION 'TC2 bridge requires read committed';
 END IF;
 PERFORM 1 FROM public.characters WHERE id=p_c FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 bridge missing character'; END IF;
 IF NOT private.can_manage_character_progression_v1(p_c)
 THEN RAISE EXCEPTION 'TC2 bridge permission required'; END IF;
END $$;

CREATE FUNCTION private.tc2_bridge_sheet(p_c uuid,p_kind text,p_operation text,
 p_pool text DEFAULT 'spellcasting',p_level integer DEFAULT 1,p_assignment uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql AS $$
BEGIN
 PERFORM private.tc2_bridge_lock_sheet(p_c);
 IF private.tc2_reserved(p_c) THEN RAISE EXCEPTION 'TC2 bridge reserved resource' USING ERRCODE='55000'; END IF;
 CASE p_kind
  WHEN 'slot' THEN RETURN public.update_character_spell_slot_v1(p_c,p_pool,p_level,p_operation);
  WHEN 'use' THEN RETURN public.update_character_spell_use_v1(p_c,p_assignment,p_operation);
  WHEN 'rest' THEN RETURN public.complete_character_rest_v1(p_c,p_operation);
  ELSE RAISE EXCEPTION 'TC2 bridge unsupported operation';
 END CASE;
END $$;

-- Read projection for a reserved sheet: avoid calling the write-capable sync.
-- Keep old active-only helper and original RPC body intact in this fixture.
CREATE FUNCTION private.tc2_bridge_sheet_profile(p_c uuid) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE r jsonb;
BEGIN
 PERFORM private.tc2_bridge_lock_sheet(p_c);
 SELECT jsonb_build_object('encounterId',e.id,'encounterName',e.name,'participantId',p.id,
  'status',e.status,'version',e.version) INTO r FROM public.encounter_participants p
 JOIN public.encounters e ON e.id=p.encounter_id WHERE p.character_id=p_c AND NOT p.tc2_removed
 AND e.status IN ('active','paused') ORDER BY e.id LIMIT 1;
 IF r IS NULL THEN RETURN public.character_sheet_resource_profile_v2(p_c); END IF;
 RETURN private.character_sheet_resource_profile_json_v1(p_c)||jsonb_build_object(
  'resourceBridgeVersion',1,'encounterLocked',true,'activeEncounter',r);
END $$;

-- A fixture-only turn-scoped slot decrement invokes the ACTUAL bridge trigger.
-- No spell adapter, real permission grant or scheduler is created.
CREATE FUNCTION private.tc2_bridge_spend(p_e uuid,p_p uuid,p_pool text,p_level integer)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE c uuid;
BEGIN
 PERFORM private.tc2_lock(p_e);
 IF NOT EXISTS(SELECT 1 FROM public.encounters WHERE id=p_e AND status='active' AND active_participant_id=p_p)
 THEN RAISE EXCEPTION 'TC2 bridge active turn required'; END IF;
 SELECT character_id INTO c FROM public.encounter_participants WHERE id=p_p
 AND encounter_id=p_e AND NOT tc2_removed AND NOT is_defeated;
 IF c IS NULL THEN RAISE EXCEPTION 'TC2 bridge canonical participant required'; END IF;
 PERFORM private.tc2_bridge_assert_parity(p_p,c);
 UPDATE public.encounter_spell_slots SET slots_remaining=slots_remaining-1,updated_at=now()
 WHERE participant_id=p_p AND pool_key=p_pool AND slot_level=p_level AND slots_remaining>0;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 bridge insufficient slots'; END IF;
 PERFORM private.tc2_bridge_assert_parity(p_p,c);
END $$;
