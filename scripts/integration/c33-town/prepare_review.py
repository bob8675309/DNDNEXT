"""Owner workstation only. Build a private review directory. Never install SQL."""
import json
import os
from pathlib import Path
import re
import sys
from adapter import docker, lab, require

QUERY = """
begin read only;
select json_build_object('signature',p.oid::regprocedure::text,
 'owner',pg_get_userbyid(p.proowner),'acl',p.proacl,'definition',pg_get_functiondef(p.oid))
from pg_proc p where p.oid in (
 'public.complete_craft_plan_v1(uuid,uuid)'::regprocedure,
 'private.complete_craft_plan_v1_impl(uuid,uuid)'::regprocedure,
 'private.complete_enchanting_craft_plan_v1_impl(uuid,uuid)'::regprocedure)
order by p.proname, p.oid::regprocedure::text;
rollback;
"""

def originals(db):
    rows=[json.loads(line) for line in db.sql(QUERY).splitlines()]
    require(len(rows)==3 and all(r['definition'] for r in rows))
    return rows

def prepare(root):
    require(root.is_absolute())
    root=root.resolve()
    require(Path(__file__).resolve().parents[3] not in (root,*root.parents))
    require(not any((p/'.git').exists() for p in (root,*root.parents)))
    require(not root.exists())
    require(re.fullmatch('c33-town-[0-9a-f]{32}',lab.container))
    info=json.loads(docker('container','inspect',lab.container))[0]
    require(info['HostConfig']['NetworkMode']=='none' and not info['HostConfig']['PortBindings'])
    require(any(m.get('Name')==lab.container and m['RW'] for m in info['Mounts']))
    require(lab.db=='dndnext_schema_lab' and lab.sql(
        "select current_setting('listen_addresses')='' and current_setting('server_version_num')='170012'")=='t')
    rows=originals(lab)
    root.mkdir(mode=0o700)
    (root/'ORIGINALS.local.txt').write_text(json.dumps(rows,indent=2,ensure_ascii=False),encoding='utf8')
    for name in ('BINDING.md','control.sql','custody.sql','settlement.py','adapter.py','snapshot.sql'):
        (root/(name+'.txt')).write_bytes(Path(__file__).with_name(name).read_bytes())
    (root/'candidate.sql').write_text("DO $$ BEGIN RAISE EXCEPTION 'UNREVIEWED'; END $$;\n"
        "-- Implement BINDING.md.txt locally. Remove stop only after human review.\n",encoding='utf8')

if __name__=='__main__':
    try:
        require(os.name=='nt' and 'CI' not in os.environ and len(sys.argv)==2)
        prepare(Path(sys.argv[1]))
    except BaseException:
        sys.exit('STOP private review preparation. Check scratch and unused local non-Git path.')
    print('PASS private review packet prepared locally. No candidate installed.')
