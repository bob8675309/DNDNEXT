"""Synthetic-only lifecycle checks on an empty application PG17 fixture."""
from pathlib import Path
from unittest.mock import patch
from isolated import Lab, Session, services, StartupFailure, bootstrap, require
from uuid import uuid4
from concurrent.futures import ThreadPoolExecutor
import time

lab=Lab()
require(lab.sql("select to_regclass('public.inventory_items') is null and not exists(select from auth.users)")=='t')
before=lab.sql(bootstrap.STATE)
with patch('isolated.wait_ready',side_effect=StartupFailure('injected')):
    try:
        with services(lab):
            raise AssertionError()
    except StartupFailure as exc:
        require(str(exc)=='injected')
require(lab.sql(bootstrap.STATE)==before)
print('PASS forced startup failure and role restoration')

with services(lab):
    require(lab.sql("""select count(*)=2 from pg_roles where rolname in
      ('supabase_auth_admin','authenticator') and not rolcanlogin""")=='t')
    require(lab.sql(f"""select count(*)=2 from pg_roles where rolname in
      ('{lab.db}_auth','{lab.db}_rest') and rolcanlogin and not rolinherit
      and not rolsuper and not rolbypassrls and not rolcreatedb and not rolcreaterole
      and not rolreplication""")=='t')
    lab.sql("set c33.fixture='town-synthetic';"+Path(__file__).with_name('authority.sql').read_text())
    time.sleep(1)
    plan,target=str(uuid4()),str(uuid4())
    users=[]
    for role in ('Admin','GM','DM','player'):
        s=Session(lab)
        users.append(s)
        lab.sql(f"insert into town_test.scope values('{s.expected_id}','{target}','{role}',true)")
    def review(actor,**params):
        return actor.request('rpc/c33_town_review',dict(p_plan=plan,p_target=target,**params),
                             errors=('42501','22023'))
    lab.sql(f"insert into town_test.terms values('{plan}','{target}',15,3,null,'{target}',false)")
    admin,gm,dm,player=users
    require(review(admin)=='42501')
    lab.sql('update town_test.terms set fee=125')
    require(review(player)=='42501')
    with ThreadPoolExecutor(2) as pool:
        a,b=pool.map(review,[admin,gm])
    require(a==b==review(dm) and a['fee']==125 and a['total']==a['die']+3 and not a['settled'])
    require(review(dm,p_attempt=str(uuid4()))=='22023')
    change=dict(p_attempt=a['attempt'],p_reason='test',p_total=24)
    require(review(dm,**change)['total']==24 and review(dm,**change)['total']==24)
    require(lab.sql('select count(*) from town_test.audit')=='1')
    lab.sql("update town_test.scope set permitted=false where manager_role='DM'")
    require(review(dm,**change)=='42501')
    lab.sql('update town_test.terms set fee=0')
    require(review(admin)=='22023')
    lab.sql('update town_test.terms set payer=gen_random_uuid()')
    require(review(gm)=='42501')
require(lab.sql(bootstrap.STATE)==before)
print('PASS signed synthetic authority and role restoration')
