"""Read-only local contract inventory. No SQL text or raw identities in output."""
import json
import re
import sys
from adapter import lab, docker, require

try:
    require(re.fullmatch("c33-town-[0-9a-f]{32}",lab.container))
    info=json.loads(docker("container","inspect",lab.container))[0]
    require(info["HostConfig"]["NetworkMode"]=="none" and not info["HostConfig"]["PortBindings"])
    require(any(m.get("Name")==lab.container and m["RW"] for m in info["Mounts"]))
    result=lab.sql("""begin read only;
    select json_build_object(
      'plans',to_regclass('public.craft_plans') is not null,
      'attempts',to_regclass('public.crafting_attempts') is not null,
      'inventory',to_regclass('public.inventory_items') is not null,
      'auth_empty',not exists(select from auth.users),
      'fee_column_candidates',count(*) filter(where table_name ~ '(craft|recipe|service)' and column_name ~ '(fee|tariff|price)'),
      'currency_column_candidates',count(*) filter(where column_name ~ '(copper|currency|balance)'),
      'custody_column_candidates',count(*) filter(where column_name ~ '(reserved|custodian|collected)'),
      'fixture_control',to_regprocedure('town_lab.control(jsonb)') is not null,
      'signed_receipt',to_regprocedure('public.c33_reserved_output(uuid)') is not null,
      'collection',to_regprocedure('public.c33_collect_reserved(uuid)') is not null)
    from information_schema.columns where table_schema in ('public','private');
    rollback;""")
    flags=json.loads(result)
    import offline_http, diagnostics
    with offline_http.transport(lab,diagnostics.resolve(diagnostics.AUTH)):
        for service,port,path in [('GoTrue',9999,'health'),('PostgREST',3000,'')]:
            try:
                _,code=offline_http.request(lab,f'http://127.0.0.1:{port}/{path}',timeout=3)
                status=str(code)
                flags[service]=status in ('200','401','403')
            except Exception:
                flags[service]=False
        print(json.dumps(flags,sort_keys=True))
except Exception:
    sys.exit('STOP local inventory unavailable')
