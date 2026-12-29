import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

export function verifyRewardPersistenceResearch({pg, snapshot}) {
  for(const [key,value] of Object.entries({
    CI:"true", GITHUB_ACTIONS:"true", PGHOST:"127.0.0.1", PGPORT:"55624",
    PGDATABASE:"postgres", DNDNEXT_PROGRESS_READER_LOCAL_URL:"http://127.0.0.1:54321",
    DNDNEXT_PROGRESS_READER_PROFILE_CONFIRM:"DISPOSABLE_SOURCE_COMPLETE_LOCAL_PG17_ONLY",
  })) assert.equal(process.env[key],value,key);
  assert.equal(process.env.PGSERVICE,undefined);
  assert.equal(process.env.PGHOSTADDR,undefined);
  assert.equal(pg("SELECT to_regnamespace('c33_reward_research') IS NULL"),"t");
  const before=snapshot();
  const sessions=()=>pg("SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY id),'[]') FROM public.character_level_up_sessions t");
  const beforeSessions=sessions();
  const ddl=readFileSync("scripts/integration/c33-canonical/reward-persistence-research.sql","utf8");
  // A single local postgres session; all DDL and sample rows roll back.
  // Synthetic actor/character IDs are not signed accounts or real rewards.
  // This is a storage-contract test, NOT signed writer acceptance.
  const result=pg("BEGIN;\n"+ddl+String.raw`
DO $test$
declare
  a uuid:='00000000-0000-0000-0000-000000000101';
  b uuid:='00000000-0000-0000-0000-000000000102';
  ch uuid:='00000000-0000-0000-0000-000000000201';
  sibling uuid:='00000000-0000-0000-0000-000000000202';
  r1 uuid:='00000000-0000-0000-0000-000000000301';
  r2 uuid:='00000000-0000-0000-0000-000000000302';
  r3 uuid:='00000000-0000-0000-0000-000000000303';
  r4 uuid:='00000000-0000-0000-0000-000000000304';
  e1 uuid;
  e2 uuid;
  seq1 bigint;
  seq2 bigint;
  role_name text;
  relation_name text;
  privilege_name text;
begin
  foreach role_name in array array['anon','authenticated','service_role'] loop
    if has_schema_privilege(role_name,'c33_reward_research','USAGE') then
      raise exception 'Research schema must not be exposed';
    end if;
    foreach relation_name in array array['reward_requests','reward_recipients','milestone_entitlements','milestone_resolutions'] loop
      foreach privilege_name in array array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE'] loop
        if has_table_privilege(role_name,'c33_reward_research.'||relation_name,privilege_name) then
          raise exception 'Unexpected research table grant';
        end if;
      end loop;
    end loop;
  end loop;
  if (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='c33_reward_research' and c.relkind='r' and c.relrowsecurity)<>4 then
    raise exception 'Research table RLS missing';
  end if;

  insert into c33_reward_research.reward_requests(actor_id,request_id,operation,intent,world_time,world_time_status,reason)
  values(a,r1,'xp_award','{"distribution":"split","amount":"1001"}','2026-01-01T12:00:00Z','available','Fixture party award');
  insert into c33_reward_research.reward_recipients(actor_id,request_id,operation,character_id,ordinal,xp_before,xp_after,requested_delta)
  values(a,r1,'xp_award',ch,1,900,1401,501),(a,r1,'xp_award',sibling,2,0,500,500);
  if (select sum(xp_after-xp_before) from c33_reward_research.reward_recipients where actor_id=a and request_id=r1)<>1001 then
    raise exception 'Party accounting mismatch';
  end if;
  if not exists(select 1 from c33_reward_research.reward_requests where actor_id=a and request_id=r1
    and recorded_at is not null and world_time='2026-01-01T12:00:00Z'::timestamptz) then
    raise exception 'Timestamp snapshot mismatch';
  end if;
  begin
    insert into c33_reward_research.reward_requests(actor_id,request_id,operation,intent,world_time_status,reason)
    values(a,r1,'xp_award','{}','unavailable','Duplicate identity');
    raise exception 'Duplicate request accepted';
  exception when unique_violation then null;
  end;
  begin
    insert into c33_reward_research.reward_requests(actor_id,request_id,operation,intent,world_time_status,reason)
    values(a,r2,'xp_remove','{}','available','Invalid clock');
    raise exception 'Invalid clock accepted';
  exception when check_violation then null;
  end;
  insert into c33_reward_research.reward_requests(actor_id,request_id,operation,intent,world_time_status,reason)
    values(a,r2,'xp_remove','{"amount":"1000"}','unavailable','Fixture correction');
  insert into c33_reward_research.reward_recipients(actor_id,request_id,operation,character_id,ordinal,xp_before,xp_after,requested_delta)
    values(a,r2,'xp_remove',sibling,1,500,0,-1000);
  if not exists(select 1 from c33_reward_research.reward_requests where actor_id=a and request_id=r2
    and recorded_at is not null and world_time is null and world_time_status='unavailable') then
    raise exception 'Missing clock receipt mismatch';
  end if;
  begin
    insert into c33_reward_research.reward_recipients(actor_id,request_id,operation,character_id,ordinal,xp_before,xp_after,requested_delta)
      values(a,r2,'xp_remove',ch,2,500,1,-1000);
    raise exception 'Invalid floor accepted';
  exception when check_violation then null;
  end;

  insert into c33_reward_research.reward_requests(actor_id,request_id,operation,intent,world_time_status,reason)
    values(a,r3,'milestone_grant','{"count":2}','unavailable','Fixture queued milestones');
  insert into c33_reward_research.reward_recipients(actor_id,request_id,operation,character_id,ordinal,xp_before,xp_after,milestone_count)
    values(a,r3,'milestone_grant',ch,1,1401,1401,2);
  insert into c33_reward_research.milestone_entitlements(character_id,grant_actor_id,grant_request_id,grant_ordinal)
    values(ch,a,r3,1) returning id,grant_sequence into e1,seq1;
  insert into c33_reward_research.milestone_entitlements(character_id,grant_actor_id,grant_request_id,grant_ordinal)
    values(ch,a,r3,2) returning id,grant_sequence into e2,seq2;
  if seq2<=seq1 then raise exception 'Queue ordering mismatch'; end if;
  insert into c33_reward_research.reward_requests(actor_id,request_id,operation,intent,world_time_status,reason)
    values(b,r4,'milestone_revoke','{}','unavailable','Fixture revoke unused milestone');
  insert into c33_reward_research.reward_recipients(actor_id,request_id,operation,character_id,ordinal,xp_before,xp_after,milestone_count)
    values(b,r4,'milestone_revoke',ch,1,1401,1401,1);
  insert into c33_reward_research.milestone_resolutions(entitlement_id,character_id,actor_id,request_id,operation)
    values(e1,ch,b,r4,'milestone_revoke');
  begin
    insert into c33_reward_research.milestone_resolutions(entitlement_id,character_id,actor_id,request_id,operation)
      values(e1,ch,b,r4,'milestone_revoke');
    raise exception 'Duplicate terminal disposition accepted';
  exception when unique_violation then null;
  end;
  if (select count(*) from c33_reward_research.milestone_entitlements where character_id=ch)<>2
    or (select count(*) from c33_reward_research.milestone_entitlements e left join c33_reward_research.milestone_resolutions r on r.entitlement_id=e.id
        where e.character_id=ch and r.entitlement_id is null)<>1
    or not exists(select 1 from c33_reward_research.milestone_entitlements where id=e2 and character_id=ch)
  then raise exception 'Milestone history or remaining queue mismatch'; end if;
end;
$test$;
SELECT 'REWARD_STORAGE_CONTRACT_OK';
ROLLBACK;
`);
  assert.equal(result,"REWARD_STORAGE_CONTRACT_OK");
  assert.equal(pg("SELECT to_regnamespace('c33_reward_research') IS NULL"),"t");
  assert.deepEqual(snapshot(),before);
  assert.equal(sessions(),beforeSessions);
  console.log("PASS C33-REWARD-STORAGE-RESEARCH private rollback-only receipt schema, timestamp states, exact accounting, unique request and milestone disposition constraints; canonical state unchanged");
}
