"""Disposable cluster logins. Existing roles and the source database stay untouched."""
import re
from pathlib import Path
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


def preflight(lab):
    issues=lab.sql(Path(__file__).with_name('preflight.sql').read_text()).splitlines()
    if issues:
        require(all(re.fullmatch('[a-z_-]+', label) for label in issues))
        raise BootstrapFailure(','.join(issues))


def install(lab, target):
    require(re.fullmatch('town_[0-9a-f]{16}', target) and lab.db==target)
    preflight(lab)
    normalize=Path(__file__).with_name('normalize.sql').read_text()
    # One transaction so a failed prerequisite cannot leave partial roles.
    lab.sql(f"""
    begin;
    {normalize}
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

# Compare internally. Only a mismatch label may be reported.
def metadata(lab, source=False):
    relations = """
      select jsonb_build_array(c.oid,c.relname,c.relrowsecurity,c.relforcerowsecurity,
             case when n.nspname<>'auth' or %s then c.relowner end,
             case when n.nspname<>'auth' or %s then c.relacl end)
      from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname in ('auth','public','private') order by c.oid;
    """ % (source, source)
    return lab.sql(relations + """
      select to_jsonb(p) from pg_policy p order by oid;
      select jsonb_build_array(p.oid,p.proowner,p.proacl,md5(to_jsonb(p)::text))
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname in ('auth','public','private') order by p.oid;
      select to_jsonb(t) from pg_trigger t order by oid;
      select count(*) from auth.users;
    """ + ("""
      select to_jsonb(n) from pg_namespace n where nspname in ('auth','public','private') order by oid;
      select count(*) from auth.schema_migrations;
    """ if source else ''))
