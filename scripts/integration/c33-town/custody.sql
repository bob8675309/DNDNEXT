-- Disposable only. Called inside the verified executor transaction after
-- authoritative settlement. No client may reserve or attest presence.
begin;
do $$ begin
 if current_database() !~ '^town_[0-9a-f]{16}$' or current_setting('listen_addresses')<>''
 then raise exception 'isolated temporary database required'; end if;
end $$;
create schema town_custody;
revoke all on schema town_custody from public,anon,authenticated;
create table town_custody.receipt(
 plan uuid primary key, attempt uuid unique not null, output uuid unique not null,
 crafter uuid not null, kind text not null check(kind in ('npc','merchant','character')),
 target uuid not null, commissioner uuid not null, payer uuid not null,
 fee bigint not null check(fee>=0), check(crafter<>target));
create table town_custody.transfer(
 plan uuid primary key references town_custody.receipt, actor uuid not null,
 collected_at timestamptz not null default clock_timestamp());
create function town_custody.immutable() returns trigger language plpgsql as $$
begin raise insufficient_privilege; end $$;
create trigger immutable before update or delete on town_custody.receipt
for each row execute function town_custody.immutable();
create trigger immutable before update or delete on town_custody.transfer
for each row execute function town_custody.immutable();

create function town_custody.check_output() returns trigger language plpgsql
set search_path=pg_catalog as $$
begin
 perform 1 from public.inventory_items where id=new.output and owner_id=new.crafter::text
   and owner_type=new.kind and is_equipped is false for update;
 if not found then raise check_violation; end if;
 return new;
end $$;
create trigger custody before insert on town_custody.receipt
for each row execute function town_custody.check_output();

create function town_custody.guard_reserved() returns trigger language plpgsql
security definer set search_path=pg_catalog as $$
begin
 if exists(select from town_custody.receipt r where r.output=old.id
           and not exists(select from town_custody.transfer t where t.plan=r.plan))
 then raise insufficient_privilege; end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
create trigger guard_reserved before update or delete on public.inventory_items
for each row execute function town_custody.guard_reserved();

create function public.c33_reserved_output(p_plan_id uuid) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object('plan',r.plan,'attempt',r.attempt,'output',r.output,
 'custodian',case when t.plan is null then r.crafter else r.target end,
 'status',case when t.plan is null then 'reserved' else 'collected' end)
 from town_custody.receipt r left join town_custody.transfer t using(plan)
 where r.plan=p_plan_id and r.commissioner=auth.uid()
$$;

create function public.c33_collect_reserved(p_plan_id uuid) returns text
language plpgsql security definer set search_path=pg_catalog as $$
declare r town_custody.receipt; u uuid:=auth.uid(); allowed boolean;
begin
 select * into r from town_custody.receipt where plan=p_plan_id and commissioner=u for update;
 if not found or to_regprocedure('town_custody.lock_interaction(uuid,uuid,uuid,uuid)') is null
 then raise insufficient_privilege; end if;
 -- Local resolver must lock current permission, location and actual interaction.
 execute 'select town_custody.lock_interaction($1,$2,$3,$4)' into allowed
 using u,r.plan,r.target,r.crafter;
 if allowed is not true then raise insufficient_privilege; end if;
 if exists(select from town_custody.transfer where plan=r.plan) then return 'already_collected'; end if;
 insert into town_custody.transfer(plan,actor) values(r.plan,u);
 update public.inventory_items set owner_type='character',owner_id=r.target::text,user_id=u
 where id=r.output and owner_type=r.kind and owner_id=r.crafter::text and is_equipped is false;
 if not found then raise check_violation; end if;
 return r.output::text;
end $$;
revoke all on all tables in schema town_custody from public,anon,authenticated;
revoke all on all functions in schema town_custody from public,anon,authenticated;
revoke all on function public.c33_reserved_output(uuid),public.c33_collect_reserved(uuid) from public,anon;
grant execute on function public.c33_reserved_output(uuid),public.c33_collect_reserved(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
