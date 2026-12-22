-- Only inside a fresh isolated database after custody.sql and the local hooks.
begin;
do $$ begin
 if current_database() !~ '^town_[0-9a-f]{16}$' or current_setting('listen_addresses')<>''
 then raise exception 'isolated temporary database required'; end if;
end $$;
revoke all on schema town_lab from public,anon,authenticated;
revoke all on all functions in schema town_lab from public,anon,authenticated;
create function town_lab.control(q jsonb) returns jsonb
language plpgsql security invoker set search_path=pg_catalog as $$
declare a text:=q->>'action'; n text:=q->>'case'; j jsonb; p uuid;
begin
 if current_user<>'postgres' or current_database() !~ '^town_[0-9a-f]{16}$'
 then raise insufficient_privilege; end if;
 if a='ready' then
   return to_jsonb(town_lab.validate_bindings() is true);
 elsif a='actors' then
   if (select count(distinct id) from auth.users where id in
       ((q->>'owner')::uuid,(q->>'foreign')::uuid,(q->>'manager')::uuid)
       and email like '%@example.invalid')<>3 then raise insufficient_privilege; end if;
   perform town_lab.bind_actors(q);
 elsif a in ('seed','clear') then
   if n is null or n not in ('foreign_material','wrong_actor','insufficient_fee',
     'insufficient_material','changed_attempt','missing_tariff','unauthorized_payer',
     'revoked_manager','late_failure','late_enchanting','success',
     'gm_enchanting','dm_override','wrong_scope','fee_drift','untrusted_roll') then raise invalid_parameter_value; end if;
   if a='seed' then
     j:=town_lab.seed_case(n);
     if not exists(select from public.craft_plans where id=(j->>'plan')::uuid)
       or (n<>'changed_attempt' and not exists(select from public.crafting_attempts
         where id=(j->>'attempt')::uuid and craft_plan_id=(j->>'plan')::uuid))
     then raise check_violation; end if;
     return j;
   end if;
   perform town_lab.clear_case(n);
 elsif a in ('revoke_scope','restore_scope') then
   perform town_lab.set_scope((q->>'plan')::uuid,a='restore_scope');
 elsif a='observe' then
   p:=(q->>'plan')::uuid;
   return jsonb_build_object('balance',town_lab.payer_balance(p),
     'authority',town_lab.authority_evidence(p),
     'charge',(select jsonb_build_array(payer,fee) from town_custody.receipt where plan=p),'units',town_lab.material_units(p),
     'outputs',town_lab.physical_outputs(p),
     'receipts',(select count(*) from town_custody.receipt where plan=p),
     'transfers',(select count(*) from town_custody.transfer where plan=p));
 elsif a='presence' then
   perform town_lab.set_presence((q->>'present')::boolean);
 elsif a='restore' then
   perform town_lab.restore_actors();
 else raise invalid_parameter_value;
 end if;
 return 'true'::jsonb;
end $$;
revoke all on function town_lab.control(jsonb) from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
