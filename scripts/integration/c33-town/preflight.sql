with needed(name) as (values ('users'),('identities'),('sessions'),('refresh_tokens'),
 ('audit_log_entries'),('mfa_amr_claims'),('mfa_factors'),('one_time_tokens')),
 objects as (
 select n.name,c.* from needed n left join pg_class c on c.relname=n.name
   and c.relnamespace=to_regnamespace('auth')
 ), issues as (
 select 'network' where current_setting('listen_addresses')<>''
 union all select 'role-baseline' where (select count(*) from pg_roles where rolname in
 ('anon','authenticated','supabase_auth_admin','authenticator') and not rolcanlogin)<>4
 union all select 'elevated-role' where exists(select from pg_roles r cross join pg_roles parent
   where r.rolname in ('anon','authenticated','supabase_auth_admin')
   and pg_has_role(r.oid,parent.oid,'MEMBER')
   and (parent.rolsuper or parent.rolbypassrls or parent.rolcreaterole or parent.rolcreatedb
     or parent.rolreplication or parent.rolname='service_role'))
 union all select 'migration-table' where to_regclass('auth.schema_migrations') is null
 union all select 'uid' where not exists(select from pg_proc where oid=to_regprocedure('auth.uid()')
   and prorettype='uuid'::regtype and not proretset)
 union all select 'uid-execute' from pg_roles where rolname='authenticated'
   and not has_function_privilege(oid,to_regprocedure('auth.uid()'),'execute')
 union all select 'missing-'||name from objects where relkind is distinct from 'r'
 union all select 'forced-'||name from objects where relforcerowsecurity
 union all select 'owner-'||name from objects where pg_get_userbyid(relowner) not in ('postgres','supabase_auth_admin')
 union all select 'extension-'||name from objects o where exists
   (select from pg_depend d where d.classid='pg_class'::regclass and d.objid=o.oid and d.deptype='e')
 union all select 'refresh-id' where not exists(select from pg_attribute
   where attrelid=to_regclass('auth.refresh_tokens') and attname='id' and not attisdropped
     and (atthasdef or attidentity<>''))
 union all select 'sessions-version' where (select count(*) from pg_attribute
   where attrelid=to_regclass('auth.sessions') and attname in ('refresh_token_counter','refresh_token_hmac_key')
     and not attisdropped)<>2
)
select * from issues order by 1;
