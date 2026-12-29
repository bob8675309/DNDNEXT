-- Disposable research only. Requires reward-persistence-research.sql.
-- This endpoint is never installed by application migrations. Fixed XP-mode
-- characterization, not the final campaign policy or retry protocol.
alter table c33_reward_research.reward_recipients
  add column canonical_event_id uuid unique references public.character_level_events(id);

create function public.c33_apply_xp_reward_research_v1(
  p_request_id uuid, p_operation text, p_distribution text,
  p_amount text, p_recipient_ids uuid[], p_reason text
) returns jsonb
language plpgsql
security definer
set search_path=pg_catalog,public,private,auth
as $fn$
declare
  v_actor uuid:=auth.uid();
  v_count integer;
  v_amount numeric;
  v_total numeric;
  v_delta numeric;
  v_after numeric;
  v_world_time timestamptz;
  v_recorded_at timestamptz;
  v_reason text:=btrim(coalesce(p_reason,''));
  v_op text;
  v_row record;
  v_progress public.character_progression%rowtype;
  v_event uuid;
  v_results jsonb:='[]'::jsonb;
begin
  if v_actor is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if p_request_id is null or p_operation is null or p_operation not in ('award','remove')
    or p_distribution is null or p_distribution not in ('each','split')
    or p_amount is null or p_amount !~ '^[1-9][0-9]{0,18}$'
    or length(v_reason) not between 1 and 1000 then
    raise exception 'Invalid reward intent' using errcode='22023';
  end if;
  v_count:=coalesce(cardinality(p_recipient_ids),0);
  if v_count not between 1 and 100 or array_ndims(p_recipient_ids)<>1
    or (select count(distinct u.id) from unnest(p_recipient_ids) u(id))<>v_count then
    raise exception 'Invalid or duplicate recipient' using errcode='22023';
  end if;
  v_amount:=p_amount::numeric;
  v_total:=case when p_distribution='each' then v_amount*v_count else v_amount end;
  if v_total>9223372036854775807 or (p_distribution='split' and v_amount<v_count) then
    raise exception 'Reward amount out of bounds' using errcode='22023';
  end if;
  -- Existing server admin/edit predicate. No global GM/DM role expansion.
  -- Ordinary scope checks only; full shared permission/mode synchronization
  -- and replay acknowledgement are separate release requirements.
  for v_row in select u.id from unnest(p_recipient_ids) u(id) order by u.id loop
    if not coalesce(private.can_manage_character_progression_v1(v_row.id),false) then
      raise exception 'Reward recipient is not authorized' using errcode='42501';
    end if;
  end loop;
  for v_row in select u.id from unnest(p_recipient_ids) u(id) order by u.id loop
    perform 1 from public.character_progression where character_id=v_row.id for update;
    if not found then raise exception 'Character progression not initialized' using errcode='P0002'; end if;
  end loop;
  for v_row in select u.id from unnest(p_recipient_ids) u(id) order by u.id loop
    if not coalesce(private.can_manage_character_progression_v1(v_row.id),false) then
      raise exception 'Reward recipient is not authorized' using errcode='42501';
    end if;
  end loop;

  -- Only read the authoritative stored clock, if the isolated fixture has it.
  -- Missing relation/row/null is explicit unavailable; other errors fail closed.
  if to_regclass('public.world_state') is not null then
    execute 'select world_time from public.world_state where id=1' into v_world_time;
  end if;
  v_recorded_at:=clock_timestamp();
  v_op:=case when p_operation='award' then 'xp_award' else 'xp_remove' end;
  insert into c33_reward_research.reward_requests(actor_id,request_id,operation,intent,recorded_at,world_time,world_time_status,reason)
    values(v_actor,p_request_id,v_op,
      jsonb_build_object('distribution',p_distribution,'amount',p_amount,'recipientIds',to_jsonb(p_recipient_ids)),
      v_recorded_at,v_world_time,case when v_world_time is null then 'unavailable' else 'available' end,v_reason);
  -- Unique receipt insertion rejects a previously used actor/request identity.
  -- No automatic write retry, cached result or claim of replay recovery.
  for v_row in select u.id,u.ordinal from unnest(p_recipient_ids) with ordinality u(id,ordinal) order by u.ordinal loop
    select * into strict v_progress from public.character_progression where character_id=v_row.id;
    v_delta:=case when p_distribution='each' then v_amount
      else div(v_amount,v_count::numeric)+case when v_row.ordinal<=mod(v_amount,v_count::numeric) then 1 else 0 end end;
    if p_operation='remove' then v_delta:=-v_delta; end if;
    v_after:=greatest(0::numeric,v_progress.experience_points::numeric+v_delta);
    if v_after>9223372036854775807 then raise exception 'XP balance overflow' using errcode='22003'; end if;
    update public.character_progression set experience_points=v_after::bigint,
      pending_level_up=(class_level<20 and v_after>=public.xp_threshold_for_level_v1(class_level+1)),
      updated_at=v_recorded_at where character_id=v_row.id;
    insert into public.character_level_events(character_id,event_type,from_level,to_level,xp_before,xp_after,details,created_by,created_at)
      values(v_row.id,'xp_changed',v_progress.class_level,v_progress.class_level,v_progress.experience_points,v_after::bigint,
        jsonb_build_object('amount',v_delta,'reason',v_reason,'rewardRequestId',p_request_id),v_actor,v_recorded_at)
      returning id into v_event;
    insert into c33_reward_research.reward_recipients(actor_id,request_id,operation,character_id,ordinal,xp_before,xp_after,requested_delta,canonical_event_id)
      values(v_actor,p_request_id,v_op,v_row.id,v_row.ordinal,v_progress.experience_points,v_after::bigint,v_delta::bigint,v_event);
    v_results:=v_results||jsonb_build_array(jsonb_build_object('characterId',v_row.id,'ordinal',v_row.ordinal,
      'requestedDelta',v_delta::text,'xpBefore',v_progress.experience_points::text,'xpAfter',v_after::text,'eventId',v_event));
  end loop;
  return jsonb_build_object('requestId',p_request_id,'actorId',v_actor,'operation',v_op,
    'recordedAt',v_recorded_at,'worldTime',v_world_time,
    'worldTimeStatus',case when v_world_time is null then 'unavailable' else 'available' end,
    'recipients',v_results);
end;
$fn$;
revoke all on function public.c33_apply_xp_reward_research_v1(uuid,text,text,text,uuid[],text) from public,anon,authenticated,service_role;
grant execute on function public.c33_apply_xp_reward_research_v1(uuid,text,text,text,uuid[],text) to authenticated;
