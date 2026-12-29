-- Disposable joined reaction receipt; loaded after prior signed weapon suite.
DO $$ BEGIN
 IF current_database()<>'postgres' OR current_setting('server_version_num')::int<170000
 OR current_setting('tc2.signed_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 reaction scratch only'; END IF;
END $$;
-- Close known standalone reaction paths in this final fixture stage.
-- The clock-aware Pass still calls the old candidate as its owner.
REVOKE ALL ON FUNCTION public.p13_candidate_reaction_v1(uuid,text,uuid,uuid),
 public.p13_candidate_unarmed_reaction_research_v1(uuid,uuid,uuid),
 public.p13_candidate_weapon_reaction_research_v1(uuid,uuid,uuid),
 public.p13_candidate_locked_weapon_reaction_v1(uuid,uuid,uuid),
 public.encounter_resolve_opportunity_reaction_v1(uuid,text,uuid,uuid)
 FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tc2_signed_reaction_receipt_v1(p_window uuid,p_item uuid,p_epoch bigint,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE w public.encounter_reaction_windows%rowtype; e uuid; a uuid; m uuid; c uuid;
 g jsonb; inv public.inventory_items%rowtype; v_result jsonb;
BEGIN
 IF p_window IS NULL OR p_item IS NULL OR p_epoch IS NULL OR p_request IS NULL
 THEN RAISE EXCEPTION 'TC2 invalid reaction operands'; END IF;
 SELECT reactor_participant_id,mover_participant_id INTO a,m
 FROM public.encounter_reaction_windows WHERE id=p_window;
 IF NOT FOUND OR a IS NULL OR m IS NULL OR a=m THEN RAISE EXCEPTION 'TC2 reaction unavailable'; END IF;
 -- E/C/P/T -> L -> W -> I; discovery above is not authority.
 e:=private.tc2_clock_scope_research(a);
 IF NOT EXISTS(SELECT 1 FROM private.tc2_signed_bridge_scope WHERE encounter_id=e)
 THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 g:=private.p13_guard_enter_v1(p_request,a,m,'reaction',jsonb_build_object(
 'family','reaction','version','tc2-joined-v1','turnEpoch',p_epoch,'windowId',p_window,
 'choice','attack','weaponInstanceId',p_item));
 SELECT * INTO w FROM public.encounter_reaction_windows WHERE id=p_window FOR UPDATE;
 IF NOT FOUND OR w.encounter_id IS DISTINCT FROM e OR w.reactor_participant_id IS DISTINCT FROM a
 OR w.mover_participant_id IS DISTINCT FROM m THEN RAISE EXCEPTION 'TC2 reaction unavailable'; END IF;
 SELECT character_id INTO c FROM public.encounter_participants WHERE id=a;
 SELECT * INTO inv FROM public.inventory_items WHERE id=p_item FOR UPDATE;
 IF NOT FOUND OR c IS NULL OR NOT coalesce(inv.is_equipped,false)
 OR inv.owner_id IS DISTINCT FROM c::text OR lower(coalesce(inv.owner_type,'')) NOT IN ('npc','merchant','character')
 THEN RAISE EXCEPTION 'TC2 equipment not available' USING ERRCODE='42501'; END IF;
 IF g->>'kind'='replay' THEN RETURN g->'result'; END IF;
 IF w.status<>'pending' THEN RAISE EXCEPTION 'TC2 reaction already resolved'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.encounters q JOIN private.tc2_turn_research t ON t.encounter_id=q.id
 WHERE q.id=e AND q.status='active' AND t.epoch=p_epoch AND q.round=w.round
 AND q.turn_index=w.turn_index AND q.active_participant_id=m
 AND (t.duration_seconds IS NULL OR (t.deadline IS NULL AND t.held_remaining_ms IS NOT NULL)))
 THEN RAISE EXCEPTION 'TC2 stale or paused reaction'; END IF;
 v_result:=public.encounter_resolve_opportunity_reaction_v1(p_window,'attack',p_item,p_request);
 IF v_result->>'requestId' IS DISTINCT FROM p_request::text
 OR v_result->>'windowId' IS DISTINCT FROM p_window::text
 OR v_result->>'choice' IS DISTINCT FROM 'attack'
 OR v_result->>'reactionSpent' IS DISTINCT FROM 'true'
 OR v_result#>>'{attack,reactorId}' IS DISTINCT FROM a::text
 OR v_result#>>'{attack,moverId}' IS DISTINCT FROM m::text
 OR v_result#>>'{attack,inventoryItemId}' IS DISTINCT FROM p_item::text
 OR jsonb_typeof(v_result#>'{attack,hit}') IS DISTINCT FROM 'boolean'
 OR NOT EXISTS(SELECT 1 FROM public.encounter_reaction_windows WHERE id=p_window AND status='resolved' AND choice='attack')
 OR (SELECT reaction_available FROM public.encounter_participants WHERE id=a)
 THEN RAISE EXCEPTION 'TC2 source reaction receipt mismatch'; END IF;
 -- Defeat/turn invalidation must be composed with lifecycle before acceptance.
 IF (SELECT is_defeated FROM public.encounter_participants WHERE id=m)
 THEN RAISE EXCEPTION 'TC2 defeated mover not supported in this research slice'; END IF;
 -- Do not mark acted, touch missed streaks, or refresh full turn duration.
 PERFORM private.tc2_clock_reconcile_research(e);
 UPDATE private.p13_guarded_commands SET result=v_result WHERE request_id=p_request;
 RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_reaction_receipt_v1(uuid,uuid,bigint,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_reaction_receipt_v1(uuid,uuid,bigint,uuid) TO authenticated;
NOTIFY pgrst,'reload schema';
