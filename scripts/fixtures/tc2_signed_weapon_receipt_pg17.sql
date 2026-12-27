-- After joined signed bridge suite only; no production migration.
DO $$ BEGIN
 IF current_database()<>'postgres' OR current_setting('server_version_num')::int<170000
 OR current_setting('tc2.signed_disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 weapon scratch only'; END IF;
END $$;
-- Exact original direct weapon processor; not a reaction approximation.
\i scripts/fixtures/p1_3_weapon_attack_live_source_pg16.sql
REVOKE ALL ON FUNCTION public.encounter_weapon_attack_v1(uuid,uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated;
ALTER TABLE private.p13_guarded_commands DROP CONSTRAINT p13_guarded_commands_family_check;
ALTER TABLE private.p13_guarded_commands ADD CONSTRAINT p13_guarded_commands_family_check
 CHECK(family IN ('spell_single','core_action','end_turn','move','reaction','weapon_attack'));
DO $patch$
DECLARE src text:=pg_get_functiondef('private.p13_guard_enter_v1(uuid,uuid,uuid,text,jsonb)'::regprocedure);
 anchor text:='p_family NOT IN (''spell_single'',''core_action'',''end_turn'',''move'',''reaction'')';
BEGIN
 IF position(anchor IN src)=0 THEN RAISE EXCEPTION 'TC2 weapon family anchor drift'; END IF;
 EXECUTE replace(src,anchor,'p_family NOT IN (''spell_single'',''core_action'',''end_turn'',''move'',''reaction'',''weapon_attack'')');
END $patch$;

CREATE FUNCTION public.tc2_signed_weapon_receipt_v1(p_actor uuid,p_target uuid,p_item uuid,p_epoch bigint,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,private,auth AS $$
DECLARE e uuid; c uuid; g jsonb; inv public.inventory_items%rowtype; v_result jsonb; available boolean;
BEGIN
 IF p_actor IS NULL OR p_target IS NULL OR p_actor=p_target OR p_item IS NULL OR p_epoch IS NULL OR p_request IS NULL
 THEN RAISE EXCEPTION 'TC2 invalid weapon operands'; END IF;
 -- Joined scope holds E -> sorted C -> sorted P -> T, then existing L
 -- guard checks typed intent/current target visibility, then lock chosen I.
 e:=private.tc2_clock_scope_research(p_actor);
 IF NOT EXISTS(SELECT 1 FROM private.tc2_signed_bridge_scope WHERE encounter_id=e)
 THEN RAISE EXCEPTION 'TC2 joined scope required'; END IF;
 g:=private.p13_guard_enter_v1(p_request,p_actor,p_target,'weapon_attack',
 jsonb_build_object('family','weapon_attack','version','tc2-joined-v1','turnEpoch',p_epoch,'targetId',p_target,'weaponInstanceId',p_item));
 SELECT character_id,action_available INTO c,available FROM public.encounter_participants WHERE id=p_actor;
 SELECT * INTO inv FROM public.inventory_items WHERE id=p_item FOR UPDATE;
 -- Accept only directly character-owned canonical items. Player-owned G
 -- association graph, unequipped/foreign items and other modes stay closed.
 IF NOT FOUND OR c IS NULL OR NOT coalesce(inv.is_equipped,false)
 OR inv.owner_id IS DISTINCT FROM c::text OR lower(coalesce(inv.owner_type,'')) NOT IN ('npc','merchant','character')
 THEN RAISE EXCEPTION 'TC2 equipment not available' USING ERRCODE='42501'; END IF;
 -- Recheck current equipment association even for old authorized replay.
 IF g->>'kind'='replay' THEN RETURN g->'result'; END IF;
 PERFORM private.tc2_clock_ready_research(e,p_actor,p_epoch);
 IF NOT available THEN RAISE EXCEPTION 'Action already spent'; END IF;
 v_result:=public.encounter_weapon_attack_v1(p_actor,p_target,p_item,p_request);
 -- The original source consumes an action even on a miss. Require exact
 -- request, actor, target, item and committed budget change, not hit/damage.
 IF (SELECT action_available FROM public.encounter_participants WHERE id=p_actor)
 OR v_result->>'requestId' IS DISTINCT FROM p_request::text
 OR v_result->>'attackerId' IS DISTINCT FROM p_actor::text
 OR v_result->>'targetId' IS DISTINCT FROM p_target::text
 OR v_result->>'inventoryItemId' IS DISTINCT FROM p_item::text
 OR jsonb_typeof(v_result->'hit') IS DISTINCT FROM 'boolean'
 THEN RAISE EXCEPTION 'TC2 source weapon receipt mismatch'; END IF;
 UPDATE private.tc2_turn_research SET acted=true WHERE encounter_id=e;
 UPDATE private.p13_guarded_commands SET result=v_result WHERE request_id=p_request;
 RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.tc2_signed_weapon_receipt_v1(uuid,uuid,uuid,bigint,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tc2_signed_weapon_receipt_v1(uuid,uuid,uuid,bigint,uuid) TO authenticated;
-- Local-only handshake for one genuine original inventory writer race.
CREATE FUNCTION private.tc2_weapon_unequip_barrier() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF new.id='00000000-0000-0000-0000-000000780006'::uuid AND old.is_equipped AND NOT new.is_equipped
 THEN PERFORM pg_advisory_xact_lock(131309); PERFORM pg_sleep(1.2); END IF;
 RETURN new;
END $$;
CREATE TRIGGER tc2_weapon_unequip_barrier BEFORE UPDATE OF is_equipped ON public.inventory_items
 FOR EACH ROW EXECUTE FUNCTION private.tc2_weapon_unequip_barrier();
REVOKE ALL ON FUNCTION private.tc2_weapon_unequip_barrier() FROM PUBLIC,anon,authenticated;
NOTIFY pgrst,'reload schema';
