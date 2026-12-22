-- Disposable authority exercise only. No settlement grants or inventory access.
begin;
do $$ begin
 if current_setting('server_version_num')::int/10000 <> 17 or
    to_regclass('public.inventory_items') is not null or
    current_setting('c33.fixture',true) is distinct from 'town-synthetic'
 then raise exception 'requires empty disposable stack'; end if;
end $$;
create schema town_test;
revoke all on schema town_test from public,anon,authenticated;
create table town_test.terms(
 plan uuid primary key, target uuid not null, dc int not null, modifier int not null,
 fee bigint check(fee>=0), payer uuid not null, approved_alternative boolean not null);
create table town_test.scope(
 actor uuid, target uuid, manager_role text not null, permitted boolean not null,
 primary key(actor,target));
create table town_test.rolls(
 plan uuid primary key references town_test.terms, attempt uuid unique not null default gen_random_uuid(),
 terms jsonb not null, die int not null check(die between 1 and 20), actor uuid not null);
create table town_test.audit(
 attempt uuid primary key references town_test.rolls(attempt), actor uuid not null, target uuid not null,
 reason text not null, before_total int not null, after_total int not null, recorded timestamptz default now());
create function public.c33_town_review(p_plan uuid,p_target uuid,p_attempt uuid default null,
 p_total int default null,p_reason text default null) returns jsonb
 language plpgsql security definer set search_path=pg_catalog,town_test as $$
declare t terms; r rolls; a audit; u uuid:=auth.uid();
begin
 perform 1 from scope where actor=u and target=p_target and permitted
   and manager_role in ('Admin','GM','DM') for share;
 if not found then raise insufficient_privilege; end if;
 select * into strict t from terms where plan=p_plan and target=p_target for update;
 if t.fee is null or (t.payer<>t.target and not t.approved_alternative)
 then raise insufficient_privilege; end if;
 select * into r from rolls where plan=p_plan;
 if not found then
   if p_attempt is not null then raise invalid_parameter_value; end if;
   insert into rolls(plan,terms,die,actor) values(p_plan,to_jsonb(t),random(1,20),u) returning * into r;
 end if;
 if r.terms<>to_jsonb(t) or (p_attempt is not null and p_attempt<>r.attempt)
 then raise invalid_parameter_value; end if;
 select * into a from audit where attempt=r.attempt;
 if p_total is not null or p_reason is not null then
   if p_attempt is null or p_total is null or nullif(btrim(p_reason),'') is null
   then raise invalid_parameter_value; end if;
   if a.attempt is null then
     insert into audit(attempt,actor,target,reason,before_total,after_total)
       values(r.attempt,u,p_target,p_reason,r.die+t.modifier,p_total) returning * into a;
   elsif (a.actor,a.reason,a.after_total) is distinct from (u,p_reason,p_total)
   then raise invalid_parameter_value; end if;
 end if;
 return jsonb_build_object('attempt',r.attempt,'die',r.die,'total',coalesce(a.after_total,r.die+t.modifier),
   'dc',t.dc,'fee',t.fee,'settled',false);
end $$;
revoke all on function public.c33_town_review from public,anon;
grant execute on function public.c33_town_review to authenticated;
notify pgrst,'reload schema';
commit;
