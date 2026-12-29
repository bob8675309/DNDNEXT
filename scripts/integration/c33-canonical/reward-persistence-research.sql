-- Rollback-only C33 research fixture. NOT a production migration.
-- No exposed functions, actor authorization, live progression or world_state writes.
-- Receipt actor/character IDs are historical identifiers; account/character deletion
-- and identity retention policy remain held before a production schema is approved.
create schema c33_reward_research;
revoke all on schema c33_reward_research from public, anon, authenticated, service_role;

create table c33_reward_research.reward_requests (
  actor_id uuid not null,
  request_id uuid not null,
  operation text not null check (operation in ('xp_award','xp_remove','milestone_grant','milestone_revoke','milestone_consume','mode_change')),
  intent jsonb not null check (jsonb_typeof(intent)='object'),
  recorded_at timestamptz not null default clock_timestamp(),
  world_time timestamptz,
  world_time_status text not null check (world_time_status in ('available','unavailable')),
  reason text not null check (length(btrim(reason)) between 1 and 1000),
  primary key(actor_id,request_id),
  unique(actor_id,request_id,operation),
  check ((world_time_status='available')=(world_time is not null))
);

create table c33_reward_research.reward_recipients (
  actor_id uuid not null,
  request_id uuid not null,
  operation text not null check (operation in ('xp_award','xp_remove','milestone_grant','milestone_revoke','milestone_consume')),
  character_id uuid not null,
  ordinal integer not null check (ordinal between 1 and 100),
  xp_before bigint not null check (xp_before>=0),
  xp_after bigint not null check (xp_after>=0),
  requested_delta bigint,
  milestone_count integer,
  primary key(actor_id,request_id,character_id),
  unique(actor_id,request_id,ordinal),
  unique(actor_id,request_id,character_id,operation),
  foreign key(actor_id,request_id,operation)
    references c33_reward_research.reward_requests(actor_id,request_id,operation),
  check (
    (operation='xp_award' and requested_delta is not null and requested_delta>0
      and milestone_count is null and xp_after::numeric=xp_before::numeric+requested_delta::numeric)
    or
    (operation='xp_remove' and requested_delta is not null and requested_delta<0
      and milestone_count is null and xp_after::numeric=greatest(0::numeric,xp_before::numeric+requested_delta::numeric))
    or
    (operation in ('milestone_grant','milestone_revoke','milestone_consume')
      and requested_delta is null and milestone_count is not null and milestone_count between 1 and 19
      and (operation<>'milestone_consume' or milestone_count=1) and xp_before=xp_after)
  )
);

create table c33_reward_research.milestone_entitlements (
  id uuid primary key default gen_random_uuid(),
  grant_sequence bigint generated always as identity unique,
  character_id uuid not null,
  grant_actor_id uuid not null,
  grant_request_id uuid not null,
  grant_operation text not null default 'milestone_grant' check(grant_operation='milestone_grant'),
  grant_ordinal integer not null check(grant_ordinal between 1 and 19),
  unique(id,character_id),
  unique(grant_actor_id,grant_request_id,character_id,grant_ordinal),
  foreign key(grant_actor_id,grant_request_id,character_id,grant_operation)
    references c33_reward_research.reward_recipients(actor_id,request_id,character_id,operation)
);

-- Terminal records are separate from original grant records. A unique
-- entitlement key prevents two terminal dispositions at the storage layer.
-- Future writer must validate entitlement state, count, level, session,
-- actor authority and canonical completion in the same transaction.
create table c33_reward_research.milestone_resolutions (
  entitlement_id uuid primary key,
  character_id uuid not null,
  actor_id uuid not null,
  request_id uuid not null,
  operation text not null check(operation in ('milestone_revoke','milestone_consume')),
  completion_event_id uuid unique,
  foreign key(entitlement_id,character_id)
    references c33_reward_research.milestone_entitlements(id,character_id),
  foreign key(actor_id,request_id,character_id,operation)
    references c33_reward_research.reward_recipients(actor_id,request_id,character_id,operation),
  check ((operation='milestone_consume')=(completion_event_id is not null))
);

alter table c33_reward_research.reward_requests enable row level security;
alter table c33_reward_research.reward_recipients enable row level security;
alter table c33_reward_research.milestone_entitlements enable row level security;
alter table c33_reward_research.milestone_resolutions enable row level security;
revoke all on all tables in schema c33_reward_research from public, anon, authenticated, service_role;
revoke all on all sequences in schema c33_reward_research from public, anon, authenticated, service_role;
