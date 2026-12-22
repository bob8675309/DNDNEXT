-- Snapshot only in the owner process. Compare sorted rows including multiplicity.
begin isolation level repeatable read read only;
select jsonb_build_array('relations',n.nspname,c.relname,c.relrowsecurity,c.relforcerowsecurity,c.relacl)
from pg_class c join pg_namespace n on c.relnamespace=n.oid
where n.nspname in ('public','private','town_lab','town_custody') order by 1;
select jsonb_build_array('routine',p.oid::regprocedure::text,p.proowner,p.proacl,
                         md5(pg_get_functiondef(p.oid)))
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname in ('public','private','town_lab','town_custody') and p.prokind in ('f','p') order by 1;
select to_jsonb(p) from pg_policies p where schemaname in ('public','private','town_lab','town_custody') order by 1;
select jsonb_build_array(t.tgenabled,pg_get_triggerdef(t.oid))
from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','private','town_lab','town_custody') order by 1;
select format('select %L, to_jsonb(x) from %I.%I x order by 2',schemaname||'.'||tablename,schemaname,tablename)
from pg_tables where schemaname in ('public','private','town_lab','town_custody') order by schemaname,tablename
\gexec
rollback;
