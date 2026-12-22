"""Disposable cluster logins. Existing roles and the source database stay untouched."""
import re
from adapter import require

STATE = """
select to_jsonb(r) from pg_roles r where rolname in
 ('anon','authenticated','supabase_auth_admin','authenticator') order by rolname;
select to_jsonb(m) from pg_auth_members m order by oid;
select to_jsonb(s) from pg_db_role_setting s order by setdatabase,setrole;
select rolname from pg_roles where rolname ~ '^town_[0-9a-f]{16}_(auth|rest)$' order by 1;
"""

class BootstrapFailure(Exception):
    pass


def install(lab, target):
    require(re.fullmatch('town_[0-9a-f]{16}', target) and lab.db==target)
    status=lab.sql("""select case
      when current_setting('listen_addresses')<>'' then 'network'
      when (select count(*) from pg_roles where rolname in
        ('anon','authenticated','supabase_auth_admin','authenticator') and not rolcanlogin)<>4
        then 'role-baseline'
      when exists(select from pg_roles r cross join pg_roles parent
        where r.rolname in ('anon','authenticated','supabase_auth_admin')
        and pg_has_role(r.oid,parent.oid,'MEMBER')
        and (parent.rolsuper or parent.rolbypassrls or parent.rolcreaterole
          or parent.rolcreatedb or parent.rolreplication or parent.rolname='service_role'))
        then 'elevated-role'
      when to_regclass('auth.schema_migrations') is null or to_regprocedure('auth.uid()') is null
        then 'auth-schema'
      when exists(select from pg_class where oid='auth.users'::regclass
        and (relowner<>'supabase_auth_admin'::regrole or relforcerowsecurity))
        then 'auth-owner-or-force-rls'
      else 'ready' end""")
    if status!='ready':
        require(status in ('network','role-baseline','elevated-role','auth-schema','auth-owner-or-force-rls'))
        raise BootstrapFailure(status)
    # One transaction so a failed prerequisite cannot leave partial roles.
    lab.sql(f"""
    begin;
    create role {target}_auth login noinherit nosuperuser nobypassrls nocreatedb nocreaterole noreplication;
    create role {target}_rest login noinherit nosuperuser nobypassrls nocreatedb nocreaterole noreplication;
    grant connect on database {target} to {target}_auth,{target}_rest;
    alter role {target}_auth in database {target} set search_path=auth;
    grant supabase_auth_admin to {target}_auth with inherit false, set true;
    alter role {target}_auth in database {target} set role=supabase_auth_admin;
    grant usage on schema auth to supabase_auth_admin;
    grant anon,authenticated to {target}_rest with inherit false, set true;
    commit;
    """)

def remove(lab,target):
    require(re.fullmatch('town_[0-9a-f]{16}', target) and lab.db=='postgres')
    lab.sql(f'drop role {target}_auth,{target}_rest')
