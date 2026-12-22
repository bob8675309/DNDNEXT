"""Emit fixed labels, validated codes and counts. Never forward log text."""
import json
from pathlib import Path
import re
import subprocess
from adapter import docker

ROOT=Path(__file__).parent
AUTH='ghcr.io/supabase/gotrue:v2.197.0'
REST='ghcr.io/supabase/postgrest:v16.4'


def compare(lab):
    ref=json.loads((ROOT/'gotrue-2.197.0.json').read_text())
    rows=lab.sql((ROOT/'auth_contract.sql').read_text()).splitlines()
    actual=dict(x.split(':',1) for x in rows if ':' in x)
    expected=dict(x.split(':',1) for x in ref['columns'])
    missing=expected.keys()-actual.keys()
    drift={k for k in expected.keys() & actual.keys() if actual[k]!=expected[k]}
    # Names come exclusively from the checked-in synthetic reference.
    print(f'Auth reference=2.197.0 missing={len(missing)} changed={len(drift)} '
          f'extra={len(actual.keys()-expected.keys())} '
          'affected='+(','.join(sorted({k.split(".")[0] for k in missing|drift})) or 'none'))
    if lab.sql("select to_regclass('auth.schema_migrations') is not null")=='t':
        versions=set(lab.sql("select version from auth.schema_migrations").splitlines())
        known=set(ref['versions'])
        print(f'Migration ledger matched={len(known & versions)}/{len(known)} '
              f'additional={len(versions-known)} empty={not versions}')


def resolve(image):
    for ref in (image,image.replace('ghcr.io/','public.ecr.aws/')):
        try:
            ident=docker('image','inspect','--format','{{.Id}}',ref)
        except subprocess.CalledProcessError:
            continue
        if re.fullmatch('sha256:[0-9a-f]{64}',ident):
            print(f'Cache {ref} id={ident}')
            return ident
    raise LookupError('no cached image')


def prerequisites(lab):
    issues=[]
    lab.images={}
    for tool in ('tar','readlink','sh','cat','tail','mkdir','rm','psql','kill','test'):
        try:
            docker('exec','-u','postgres',lab.container,'sh','-ec','command -v '+tool)
        except subprocess.CalledProcessError:
            issues.append('missing-'+tool)
    for service,image in [('auth',AUTH),('rest',REST)]:
        try:
            lab.images[service]=resolve(image)
        except LookupError:
            issues.append('missing-image-'+service)
    return issues


def detail(log):
    states=re.findall(r'\bSQLSTATE[ :=]+([0-9A-Z]{5})\b',log)
    lower=log.lower()
    for op,pattern in (
        ('load-binary','exec format|error loading shared|permission denied.*exec|not found:|cannot execute'),
        ('configure','invalid configuration|load config|required key|parsing config'),
        ('bind','address already in use|listen tcp|bind:'),
        ('authenticate-db','password authentication|peer authentication|pg_hba|role .*not permitted'),
        ('open-socket','connection refused|dial unix|failed to connect|connect to database'),
        ('migration','migration'),
        ('schema-cache','schema cache'),
        ('load-settings','load settings|load instance|load hooks'),
        ('schema-access','permission denied|must be owner'),
        ('resource-limit','out of memory|cannot allocate|failed to create new os thread'),
        ('panic','panic:|fatal error:'),
        ('http-listener','started on|listening on|api started'),
    ):
        if re.search(pattern,lower):
            break
    else:
        op='no-log' if not log else 'unknown'
    return 'operation='+op+' SQLSTATE='+(states[-1] if states else 'unavailable')


def service_status(run,path):
    result=run('sh','-ec','if test -s "$1.exit"; then cat "$1.exit"; '
               'elif test -s "$1.pid" && kill -0 "$(cat "$1.pid")" 2>/dev/null; '
               'then echo running; else echo pending; fi','status',path)
    return result if re.fullmatch('running|pending|[0-9]{1,3}',result) else 'unknown'


def check_connections(run, target):
    """Use the actual socket logins. psql returns only boolean flags and codes."""
    checks={
        'auth': [('active-role',"select current_user='supabase_auth_admin' and current_schema()='auth'"),
                 ('users-read','select true from auth.users limit 0'),
                 ('session-read','select true from auth.sessions limit 0'),
                 ('identity-read','select true from auth.identities limit 0'),
                 ('token-read','select true from auth.refresh_tokens limit 0')],
        'rest': [('switch-anon','set local role anon'),
                 ('switch-authenticated','set local role authenticated'),
                 ('identity-role',"select current_user='authenticated'")]
    }
    problems=[]
    for role,steps in checks.items():
        sql=''
        for label,query in steps:
            prefix='set local role authenticated; ' if label=='identity-role' else ''
            sql+=f'begin read only; {prefix}{query};\n\\echo :SQLSTATE\nrollback;\n'
        try:
            rows=run('psql','-XqAtw','-h','/tmp','-U',target+'_'+role,'-d',target,data=sql).splitlines()
        except subprocess.CalledProcessError as e:
            problems.append(f'{role}-socket-exit-{e.returncode}')
            continue
        for label,_ in steps:
            result=rows.pop(0) if rows else ''
            if result in ('t','f'):
                if result=='f':
                    problems.append(role+'-'+label)
                result=rows.pop(0) if rows else ''
            if result!='00000':
                code=result if re.fullmatch('[0-9A-Z]{5}',result) else 'unavailable'
                problems.append(f'{role}-{label}-SQLSTATE-{code}')
    return problems
