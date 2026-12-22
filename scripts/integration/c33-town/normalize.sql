-- Executed in the same transaction as disposable login creation.
do $normalize$
declare
  r record;
  seq regclass;
begin
  if current_database() !~ '^town_[0-9a-f]{16}$' or current_setting('listen_addresses')<>'' then
    raise insufficient_privilege;
  end if;
  for r in
    select c.relname,c.relrowsecurity,c.relowner, needs.ops
    from (values
      ('users','select,insert,update'),
      ('identities','select,insert,update'),
      ('sessions','select,insert,update'),
      ('refresh_tokens','select,insert,update'),
      ('audit_log_entries','insert'),
      ('mfa_amr_claims','select,insert,update'),
      ('mfa_factors','select'),
      ('one_time_tokens','select,delete')
    ) needs(name,ops)
    join pg_class c on c.relname=needs.name and c.relnamespace='auth'::regnamespace
  loop
    if r.relowner='postgres'::regrole then
      if r.relrowsecurity then
        -- PostgreSQL carries owned sequences and indexes with their table.
        execute format('alter table auth.%I owner to supabase_auth_admin',r.relname);
      else
        execute format('grant %s on auth.%I to supabase_auth_admin',r.ops,r.relname);
      end if;
    end if;
  end loop;
  seq:=pg_get_serial_sequence('auth.refresh_tokens','id');
  if seq is not null and not has_sequence_privilege('supabase_auth_admin',seq,'USAGE') then
    execute format('grant usage on sequence %s to supabase_auth_admin',seq);
  end if;
end $normalize$;
