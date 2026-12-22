-- Structural comparison only. No row values or private definitions.
select c.relname||'.'||a.attname||':'||t.typname||':'||
       a.attnotnull::text||':'||a.atthasdef::text
from pg_class c join pg_attribute a on a.attrelid=c.oid
join pg_type t on t.oid=a.atttypid
where c.relnamespace='auth'::regnamespace and c.relkind='r'
and a.attnum>0 and not a.attisdropped order by 1;
