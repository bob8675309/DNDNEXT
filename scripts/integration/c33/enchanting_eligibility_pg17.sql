-- Disposable read-only self-craft experiment. No writer or production grant.
begin;
do $guard$
begin
  if current_database() <> 'postgres' or current_setting('server_version_num')::int / 10000 <> 17
     or to_regclass('private.npc_profile_test_admins') is null
     or to_regprocedure('public.c33_get_craft_material_availability_research_v1(uuid,uuid,uuid)') is null
     or has_table_privilege('authenticated','public.inventory_items','INSERT,UPDATE,DELETE')
     or not exists (select from pg_policy where polrelid='public.inventory_items'::regclass
                    and polname='tr10c_fixture_read') then
    raise exception 'Requires disposable C33 signed material fixture';
  end if;
end $guard$;

create function public.c33_enchanting_eligibility_research_v1(
  p_plan_id uuid, p_character_id uuid, p_request_id uuid
) returns jsonb language sql stable security definer
set search_path = pg_catalog, public, private, auth
as $fn$
-- Recheck the immutable requester, revision, knowledge, inventory permissions,
-- character and user provenance, quantities and overlap in one statement snapshot.
with authorized as materialized (
  select public.c33_get_craft_material_availability_research_v1(
    p_plan_id,p_character_id,p_request_id) as availability
), permitted as materialized (
  select p.*, r.definition as recipe
  from authorized a
  join private.c33_craft_intent_research p on p.plan_id=p_plan_id
    and p.actor_id=auth.uid() and p.crafter_id=p_character_id
    and p.intent_digest=a.availability->>'intent_digest'
  join private.c33_recipe_revision_research r using(identity_id,revision_id)
  join private.c33_pc_recipe_identity_research i on i.identity_id=p.identity_id
    and i.profession=p.profession and i.recipe_key='enchant:'||(r.definition->>'key')
  where a.availability->>'state'='physical-reference-matched'
    and p.profession='enchanting' and jsonb_array_length(p.material_intent)=1
    and p.material_intent#>'{0,quantity_required}'='1'::jsonb
), checked as (
  select p.*, b.card_payload as base, c.card_payload as catalyst,
    case lower(p.recipe->>'rarity')
      when 'common' then 1 when 'uncommon' then 1 when 'rare' then 2 when 'very rare' then 3
    end as needed
  from permitted p
  join public.inventory_items b on b.id=p.base_item_id
  join public.inventory_items c on c.id::text=p.material_intent#>>'{0,inventory_item_id}'
)
select jsonb_build_object('plan_id',plan_id,'request_id',p_request_id,'intent_digest',intent_digest,
  'slot',substr('ABC',needed,1),'reserved',false,'can_submit',false,'can_complete',false)
from checked
where recipe->>'key' in ('moon_touched','zephyr','sharpness')
  and recipe->'appliesTo' @> jsonb_build_array(base->>'item_type')
  and not (recipe ? 'options')
  and case recipe->>'key'
    when 'sharpness' then recipe->'requires'='{"damageType":["slashing"]}'::jsonb
      and base->>'dmgType'='S'
    when 'moon_touched' then recipe->'requires'='{"weaponFamily":["sword"]}'::jsonb
    when 'zephyr' then not (recipe ? 'requires')
    else false end
  and base->'enhancement_tier' in ('1'::jsonb,'2'::jsonb,'3'::jsonb)
  and base->'enhancement_tier' >= to_jsonb(needed)
  and material_intent#>>'{0,slot_key}'='enchant-'||substr('abc',needed,1)||'-catalyst'
  and catalyst->>'category'='Catalyst'
  and array_position(array['common','uncommon','rare','very rare','legendary','artifact'],
                     lower(catalyst->>'rarity')) >= needed;
$fn$;
revoke all on function public.c33_enchanting_eligibility_research_v1(uuid,uuid,uuid) from public,anon;
grant execute on function public.c33_enchanting_eligibility_research_v1(uuid,uuid,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
