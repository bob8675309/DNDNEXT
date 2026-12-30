-- Disposable C33 self-craft experiment ONLY. Never install on a hosted project.
begin;
do $guard$
begin
  if current_database()<>'postgres' or current_setting('server_version_num')::int/10000<>17
    or to_regclass('private.npc_profile_test_admins') is null
    or to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') is null
    or to_regprocedure('public.c33_enchanting_eligibility_research_v1(uuid,uuid,uuid)') is null
    or to_regclass('private.c33_attempt_receipt_research') is null
    or not exists(select from pg_policy where polrelid='public.inventory_items'::regclass and polname='tr10c_fixture_read')
    or has_table_privilege('authenticated','public.inventory_items','INSERT,UPDATE,DELETE')
    or to_regclass('public.craft_plans') is not null then
    raise exception 'Requires isolated C33 inventory and signed recipe test schema';
  end if;
end $guard$;

-- Provisioned only by the harness. No approval or roll issuance endpoint.
create table private.c33_binding_approval (
  plan_id uuid primary key references private.c33_craft_intent_research,
  attempt_id uuid unique not null references private.c33_attempt_receipt_research,
  expected_base jsonb not null, expected_catalyst jsonb not null
);
create table private.c33_binding_receipt (
  plan_id uuid primary key references private.c33_binding_approval,
  actor_id uuid not null, request_id uuid not null, attempt_id uuid unique not null,
  output_id uuid unique not null, slot text not null check(slot in ('A','B','C')),
  unique(actor_id,request_id)
);
alter table private.c33_binding_approval enable row level security;
alter table private.c33_binding_receipt enable row level security;
revoke all on private.c33_binding_approval,private.c33_binding_receipt from public,anon,authenticated;

create function public.c33_bind_fixture_v1(p_plan uuid,p_character uuid,p_request uuid)
returns jsonb language plpgsql security definer
set search_path=pg_catalog,public,private,auth
as $fn$
declare
  actor uuid := auth.uid();
  intent private.c33_craft_intent_research;
  approval private.c33_binding_approval;
  receipt private.c33_binding_receipt;
  base public.inventory_items;
  dust public.inventory_items;
  dust_id uuid;
  eligibility jsonb;
  variant jsonb;
  binding jsonb;
  slots jsonb;
  output uuid;
  slot_key text;
begin
  if actor is null or p_request is null or coalesce(auth.jwt()->>'is_anonymous','false')<>'false'
    then return null; end if;
  -- Serialize requests for one immutable plan. Lock the authority rows before replay too.
  select * into intent from private.c33_craft_intent_research
    where plan_id=p_plan and actor_id=actor and crafter_id=p_character
      and recipient_id=p_character and profession='enchanting' for update;
  if not found then return null; end if;
  perform 1 from public.character_permissions
    where character_id=p_character and user_id=actor and can_edit for share;
  if not found then return null; end if;
  perform 1 from private.c33_pc_recipe_knowledge_research
    where character_id=p_character and identity_id=intent.identity_id for share;
  if not found then return null; end if;
  perform 1 from private.c33_recipe_active_revision_research
    where identity_id=intent.identity_id and revision_id=intent.revision_id for share;
  if not found or private.can_access_character_v1(p_character,'inventory') is not true
    or (public.c33_get_craft_intent_research_v1(p_plan,p_character,p_request)->>'state')
       is distinct from 'current-revision-reference' then return null; end if;
  select * into approval from private.c33_binding_approval where plan_id=p_plan for share;
  if not found then return null; end if;
  perform 1 from private.c33_attempt_receipt_research
    where attempt_id=approval.attempt_id and plan_id=p_plan and intent_digest=intent.intent_digest
      and result_tier in ('success','critical_success');
  if not found then return null; end if;

  select * into receipt from private.c33_binding_receipt where plan_id=p_plan;
  if found then
    if receipt.actor_id<>actor or receipt.request_id<>p_request or receipt.attempt_id<>approval.attempt_id
      then return null; end if;
    perform 1 from public.inventory_items where id=receipt.output_id and owner_type='character'
      and owner_id=p_character::text and user_id=actor and quantity>0 for share;
    if not found then return null; end if;
  else
    if jsonb_array_length(intent.material_intent)<>1 or intent.base_item_id is null then return null; end if;
    dust_id := (intent.material_intent#>>'{0,inventory_item_id}')::uuid;
    if dust_id is null or dust_id=intent.base_item_id then return null; end if;
    -- Lock inputs in stable order across competing plans, then re-read current eligibility.
    perform 1 from public.inventory_items where id in (intent.base_item_id,dust_id) order by id for update;
    eligibility := public.c33_enchanting_eligibility_research_v1(p_plan,p_character,p_request);
    if eligibility->>'intent_digest' is distinct from intent.intent_digest then return null; end if;
    slot_key := eligibility->>'slot';
    select * into strict base from public.inventory_items where id=intent.base_item_id;
    select * into strict dust from public.inventory_items where id=dust_id;
    if to_jsonb(base) is distinct from approval.expected_base or to_jsonb(dust) is distinct from approval.expected_catalyst
       or base.quantity<>1 or dust.is_equipped or dust.equip_slot is not null then return null; end if;
    select definition into strict variant from private.c33_recipe_revision_research
      where identity_id=intent.identity_id and revision_id=intent.revision_id;
    binding := coalesce(base.card_payload->'enchanting','{}');
    slots := coalesce(binding->'slots','{}');
    if jsonb_typeof(binding)<>'object' or jsonb_typeof(slots)<>'object' then return null; end if;
    slots := jsonb_set(slots,array[slot_key],variant || jsonb_build_object('slot',slot_key));
    binding := binding || jsonb_build_object('slots',slots,'last_replaced_slot',slot_key,
      'source_base_inventory_item_id',base.id);
    if dust.quantity=1 then
      delete from public.inventory_items where id=dust_id;
    else
      update public.inventory_items set quantity=quantity-1 where id=dust_id;
    end if;
    delete from public.inventory_items where id=base.id;
    insert into public.inventory_items(owner_type,owner_id,user_id,item_name,quantity,is_equipped,equip_slot,card_payload)
      values('character',p_character::text,actor,base.item_name,1,base.is_equipped,base.equip_slot,
        jsonb_set(base.card_payload,'{enchanting}',binding)) returning id into output;
    insert into private.c33_binding_receipt values(p_plan,actor,p_request,approval.attempt_id,output,slot_key)
      returning * into receipt;
  end if;
  return jsonb_build_object('plan_id',receipt.plan_id,'request_id',receipt.request_id,
    'output_id',receipt.output_id,'slot',receipt.slot);
end $fn$;
revoke all on function public.c33_bind_fixture_v1(uuid,uuid,uuid) from public,anon;
grant execute on function public.c33_bind_fixture_v1(uuid,uuid,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
