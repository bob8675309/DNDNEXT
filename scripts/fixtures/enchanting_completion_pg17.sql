-- Run only through scripts/test_enchanting_completion_pg17.sh.
do $$
begin
  if current_database() <> 'workshop_fixture' or current_setting('server_version_num')::int / 10000 <> 17
     or inet_client_addr() is not null or current_setting('workshop.receipts', true) is null then
    raise exception 'Disposable PG17 fixture required';
  end if;
end $$;

create schema private;
create schema auth;
create function auth.role() returns text language sql as $$ select 'authenticated'::text $$;
create function private.current_user_is_admin() returns boolean language sql as
  $$ select current_setting('workshop.admin')::boolean $$;

-- Minimal dependencies of the checked-in Enchanting branch. No hosted schema or users.
create table public.players(id uuid primary key, user_id uuid);
create table public.characters(id uuid primary key, kind text);
create table public.inventory_items(
  id uuid primary key default gen_random_uuid(), item_id text, owner_type text, owner_id text,
  user_id uuid, item_name text, item_type text, item_rarity text, item_description text,
  item_weight numeric, item_cost numeric, quantity int, card_payload jsonb, is_equipped boolean,
  created_at timestamptz, updated_at timestamptz
);
create table public.craft_plans(
  id uuid primary key, discipline text, status text, recipe_id text, recipe_name text, rarity text,
  target_character_id uuid, target_character_name text, target_inventory_item_id uuid,
  selected_materials jsonb, result_item_name text, result_item_payload jsonb, plan_payload jsonb,
  completed_at timestamptz, completed_attempt_id uuid, completion_output_item_id uuid,
  completion_report text, updated_at timestamptz
);
create table public.crafting_attempts(
  id uuid primary key default gen_random_uuid(), craft_plan_id uuid, actor_character_id uuid,
  actor_character_name text, recipe_id text, recipe_name text, roll_total int, dc int,
  result_tier text, selected_materials jsonb, material_effects jsonb, consumed_materials jsonb,
  output_item_payload jsonb, report_text text, created_at timestamptz default now()
);
-- INSTALL ORIGINAL

begin;
set local plpgsql.check_asserts = on;
create function pg_temp.state() returns jsonb language sql as $$
  select jsonb_build_array(
    (select jsonb_agg(i order by id) from inventory_items i),
    (select jsonb_agg(p order by id) from craft_plans p),
    (select jsonb_agg(a order by id) from crafting_attempts a))
$$;
create function pg_temp.reject(pid uuid, aid uuid, expected text, code text default 'P0001')
returns void language plpgsql as $$
declare before_state jsonb := pg_temp.state();
begin
  begin
    perform public.complete_craft_plan_v1(pid,aid);
  exception when others then
    if sqlstate <> code or sqlerrm not like expected then raise; end if;
    assert pg_temp.state() = before_state, 'Rejected call changed state';
    return;
  end;
  raise exception 'Expected rejection %', expected;
end $$;

do $$
declare
  cases jsonb := convert_from(decode(current_setting('workshop.receipts'),'base64'),'UTF8')::jsonb;
  receipt jsonb;
  p craft_plans;
  aid uuid;
  catalyst uuid;
  uid uuid := gen_random_uuid();
  slot text;
  snapshot jsonb;
  original jsonb := '{"A":{"name":"Keep A","effect_text":"Old A"},"B":{"name":"Keep B","effect_text":"Old B"},"C":{"name":"Keep C","effect_text":"Old C"}}';
  result jsonb;
  output inventory_items;
  qty int;
begin
  assert jsonb_array_length(cases) = 3;
  for receipt in select value from jsonb_array_elements(cases) loop
    truncate players, inventory_items, craft_plans, crafting_attempts;
    p := jsonb_populate_record(null::craft_plans,receipt);
    p.id := gen_random_uuid();
    snapshot := p.result_item_payload->'enchanting';
    slot := snapshot->>'slot';
    catalyst := (p.selected_materials#>>'{0,inventory_item_id}')::uuid;
    qty := case when slot='B' then 1 else 2 end;
    assert p.status='submitted' and p.discipline='Enchanting' and slot in ('A','B','C');
    assert p.plan_payload->'enchanting' = snapshot;
    insert into players values (p.target_character_id,uid);
    insert into craft_plans select p.*;
    insert into inventory_items(id,item_name,item_type,quantity,card_payload,owner_id,is_equipped)
    values (p.target_inventory_item_id,receipt->>'target_inventory_item_name',
      receipt#>>'{result_item_payload,base_item,type}',qty,
      receipt#>'{result_item_payload,base_item,payload}',
      uid::text,true),
      (catalyst,'Arcane Catalyst','Catalyst',qty,'{}',uid::text,false);
    insert into crafting_attempts(craft_plan_id,result_tier,roll_total,dc)
      values (p.id,'failure',17,15) returning id into aid;

    perform set_config('workshop.admin','false',true);
    perform pg_temp.reject(p.id,aid,'Only an administrator%', '42501');
    perform set_config('workshop.admin','true',true);
    perform pg_temp.reject(p.id,aid,'%cannot complete from result tier failure');
    update crafting_attempts set result_tier='success' where id=aid;
    update craft_plans set result_item_payload='{}',plan_payload='{}';
    perform pg_temp.reject(p.id,aid,'%no canonical enchanting snapshot');
    update craft_plans set result_item_payload=p.result_item_payload,plan_payload=p.plan_payload,
      selected_materials=p.selected_materials || jsonb_build_array(jsonb_build_object('inventory_item_id',gen_random_uuid()));
    -- The first catalyst has already been decremented or deleted when the second fails.
    perform pg_temp.reject(p.id,aid,'Selected catalyst item % was not found');
    update craft_plans set selected_materials=p.selected_materials;

    result := public.complete_craft_plan_v1(p.id,aid);
    select * into strict output from inventory_items where id=(result->>'created_item_id')::uuid;
    assert output.quantity=1 and output.is_equipped and output.owner_type='player'
      and output.owner_id=uid::text and output.user_id=uid;
    assert output.item_name=snapshot->>'finalName' and output.item_rarity=snapshot->>'outputRarity';
    assert (output.card_payload#>'{enchanting,slots}') - slot = original - slot;
    assert (output.card_payload#>array['enchanting','slots',slot]) - 'applied_at' = snapshot->'variant';
    assert position('Old '||slot in output.item_description)=0;
    assert (select count(*) from inventory_items)=(case when qty=1 then 1 else 3 end);
    assert coalesce((select quantity from inventory_items where id=catalyst),0)=qty-1;
    assert coalesce((select quantity from inventory_items where id=p.target_inventory_item_id),0)=qty-1;
    assert (select count(*) from crafting_attempts where result_tier='completed'
      and craft_plan_id=p.id and consumed_materials=p.selected_materials)=1;
    assert (select status='completed' and completed_attempt_id=aid and completion_output_item_id=output.id
      from craft_plans where id=p.id);
    perform pg_temp.reject(p.id,aid,'%already completed');
    raise notice 'PASS slot % browser payload, simulated admin gate, late rollback, replacement, consumption, replay',slot;
  end loop;
end $$;
rollback;
