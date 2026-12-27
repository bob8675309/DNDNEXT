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
