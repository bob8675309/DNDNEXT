"""Synthetic schema-only restore regression. Never run on an owner database."""
from isolated import Lab, require, services, probe, bootstrap

lab=Lab()
require(lab.sql("""select to_regclass('public.inventory_items') is null
 and (select count(*)=27 and bool_and(tableowner='postgres') from pg_tables where schemaname='auth')
 and not exists(select from auth.schema_migrations)""")=='t')
before=bootstrap.metadata(lab,source=True)
roles=lab.sql(bootstrap.STATE)
allowed={'users','identities','sessions','refresh_tokens','mfa_amr_claims',
         'mfa_factors','one_time_tokens','audit_log_entries'}
enabled=set(lab.sql("select tablename from pg_tables where schemaname='auth' and rowsecurity").splitlines())
with services(lab):
    changed=set(lab.sql("select tablename from pg_tables where schemaname='auth' and tableowner<>'postgres'").splitlines())
    require(changed==allowed & enabled)
    require(lab.sql("""select has_sequence_privilege('supabase_auth_admin',
      pg_get_serial_sequence('auth.refresh_tokens','id'),'usage') and
      not exists(select from auth.schema_migrations)""")=='t')
    probe(lab)
    require(lab.sql("select count(*) from auth.users")=='2')
    # Alter only the throwaway copy and check multiple blockers in one pass.
    lab.sql("""alter table auth.users force row level security;
               alter table auth.sessions force row level security;""")
    try:
        bootstrap.preflight(lab)
    except bootstrap.BootstrapFailure as exc:
        require(str(exc)=='forced-sessions,forced-users')
    else:
        raise AssertionError('forced RLS was not rejected')
require(before==bootstrap.metadata(lab,source=True) and roles==lab.sql(bootstrap.STATE))
print('PASS restored 27-table Auth, signed identity, exact owner set, combined diagnostics and restoration')
