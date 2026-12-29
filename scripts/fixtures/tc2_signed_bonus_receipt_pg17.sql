-- Disposable signed research only. Load after joined reaction suite.
DO $$ BEGIN
 IF current_database()<>'postgres' OR current_setting('server_version_num')::int<170000
 OR current_setting('tc2.signed_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 bonus scratch only'; END IF;
END $$;
-- Extend only reduced compatibility dependencies for the source's class-list
-- check. This is NOT the original canonical profile or production catalog.
ALTER TABLE public.spells_catalog ADD COLUMN IF NOT EXISTS classes text[] NOT NULL DEFAULT '{}'::text[];
CREATE OR REPLACE FUNCTION public.encounter_spellcasting_profile_v1(p_participant uuid)
RETURNS jsonb LANGUAGE sql STABLE AS $profile$
 SELECT '{"isClassCaster":true,"castingAbility":"wis","proficiencyBonus":2}'::jsonb
 || jsonb_build_object('className',coalesce((
 SELECT lower(c.class_key) FROM public.encounter_participants p
 JOIN public.character_progression g ON g.character_id=p.character_id
 JOIN public.class_catalog c ON c.id=g.class_id WHERE p.id=p_participant),''))
$profile$;
-- Exact archived deployed v13 and slot-turn guard; never run outside scratch.
\i scripts/fixtures/p1_3_public_cast_v13_source_pg16.sql
REVOKE ALL ON FUNCTION public.encounter_cast_spell_v13(uuid,uuid,uuid,integer,uuid),
 private.encounter_enforce_spell_slot_cast_turn_v1(uuid,uuid,uuid),
 public.encounter_spellcasting_profile_v1(uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tc2_signed_bonus_receipt_v1(p_actor uuid,p_target uuid,p_assignment uuid,p_level integer,p_epoch bigint,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; c uuid; k text; g jsonb; v_result jsonb; before_count integer; after_count integer;
 before_action boolean; before_bonus boolean; after_action boolean; after_bonus boolean;
BEGIN
 IF p_actor IS NULL OR p_target IS NULL OR p_assignment IS NULL OR p_level IS NULL
 OR p_level NOT BETWEEN 1 AND 9 OR p_epoch IS NULL OR p_request IS NULL
 THEN RAISE EXCEPTION 'TC2 invalid bonus operands'; END IF;
 -- E/C/P/T authority and locked source assignment/catalog identity. Existing
 -- typed guard L rechecks target visibility and current requesting controller.
 e:=private.tc2_clock_scope_research(p_actor);
 IF NOT EXISTS(SELECT 1 FROM private.tc2_signed_bridge_scope WHERE encounter_id=e)
 THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 SELECT p.character_id,lower(s.spell_key) INTO c,k FROM public.encounter_participants p
 JOIN public.character_spells a ON a.character_id=p.character_id AND a.id=p_assignment
 JOIN public.spells_catalog s ON s.id=a.spell_id WHERE p.id=p_actor
 FOR SHARE OF a,s;
 IF k IS DISTINCT FROM 'healing-word|xphb' THEN RAISE EXCEPTION 'TC2 unsupported bonus spell'; END IF;
 g:=private.p13_guard_enter_v1(p_request,p_actor,p_target,'spell_single',jsonb_build_object(
 'family','spell_single','version','tc2-bonus-v1','turnEpoch',p_epoch,'assignmentId',p_assignment,
 'targetId',p_target,'slotLevel',p_level,'spellKey',k));
 IF g->>'kind'='replay' THEN RETURN g->'result'; END IF;
 PERFORM private.tc2_clock_ready_research(e,p_actor,p_epoch);
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 SELECT action_available,bonus_action_available INTO before_action,before_bonus FROM public.encounter_participants WHERE id=p_actor;
 SELECT coalesce(sum(slots_remaining),0) INTO before_count FROM public.encounter_spell_slots WHERE participant_id=p_actor AND slot_level=p_level;
 v_result:=public.encounter_cast_spell_v13(p_actor,p_assignment,p_target,p_level,p_request);
 SELECT action_available,bonus_action_available INTO after_action,after_bonus FROM public.encounter_participants WHERE id=p_actor;
 SELECT coalesce(sum(slots_remaining),0) INTO after_count FROM public.encounter_spell_slots WHERE participant_id=p_actor AND slot_level=p_level;
 IF before_bonus IS DISTINCT FROM true OR after_bonus IS DISTINCT FROM false
 OR after_action IS DISTINCT FROM before_action OR after_count<>before_count-1
 OR v_result->>'requestId' IS DISTINCT FROM p_request::text
 OR v_result->>'casterId' IS DISTINCT FROM p_actor::text
 OR v_result->>'targetId' IS DISTINCT FROM p_target::text
 OR v_result->>'assignmentId' IS DISTINCT FROM p_assignment::text
 OR lower(v_result->>'spellKey') IS DISTINCT FROM k
 OR v_result->>'slotLevel' IS DISTINCT FROM p_level::text
 OR v_result->>'actionType' IS DISTINCT FROM 'bonus_action'
 OR v_result->>'oneSpellSlotPerTurn' IS DISTINCT FROM 'true'
 THEN RAISE EXCEPTION 'TC2 source bonus receipt mismatch'; END IF;
 PERFORM private.tc2_bridge_assert_parity(p_actor,c);
 UPDATE private.tc2_turn_research SET acted=true WHERE encounter_id=e;
 UPDATE private.p13_guarded_commands SET result=v_result WHERE request_id=p_request;
 RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_bonus_receipt_v1(uuid,uuid,uuid,integer,bigint,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_bonus_receipt_v1(uuid,uuid,uuid,integer,bigint,uuid) TO authenticated;
NOTIFY pgrst,'reload schema';
