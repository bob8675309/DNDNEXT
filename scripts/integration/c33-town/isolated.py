"""Short-lived signed probe inside a network-none scratch namespace."""
import bootstrap, diagnostics, offline_http, http.client
from adapter import Lab, Session, require, docker
import json, re, secrets, subprocess, sys, time
from contextlib import contextmanager
from pathlib import Path

def run_port_free(name,port):
    rows=docker("exec",name,"cat","/proc/net/tcp","/proc/net/tcp6")
    return not any(line.split()[1].endswith(f":{port:04X}") and line.split()[3]=="0A"
                   for line in rows.splitlines() if len(line.split())>=4)

class StartupFailure(Exception):
    """Only fixed labels and validated HTTP status codes may leave the lab."""


def wait_ready(lab, run, directory, binary, url):
    label = {'auth':'GoTrue', 'postgrest':'PostgREST'}[binary]
    status='000'
    transport='pending'
    path=directory+'/'+binary
    for _ in range(60):
        state=diagnostics.service_status(run,path)
        if state.isdigit():
            break
        try:
            _,code=offline_http.request(lab,url,timeout=3)
            status=str(code)
            transport='ok'
        except (subprocess.SubprocessError,http.client.HTTPException,OSError) as err:
            status='000'
            transport=type(err).__name__
        if status=='200' or (binary=='postgrest' and status in ('401','403')):
            return
        time.sleep(.5)
    # Read only into owner-local memory and discard after classification.
    log=run('sh','-ec','test ! -f "$1.log" || tail -c 65536 "$1.log"','log',path)
    state=diagnostics.service_status(run,path)
    raise StartupFailure(f"{label} HTTP={status} transport={transport} "
                         f"exit={state} {diagnostics.detail(log)}")


@contextmanager
def services(lab):
    name=lab.container
    require(re.fullmatch('c33-town-[0-9a-f]{32}',name))
    meta=json.loads(docker('container','inspect',name))[0]
    require(meta['HostConfig']['NetworkMode']=='none' and not meta['HostConfig']['PortBindings'])
    issues=diagnostics.prerequisites(lab)
    try:
        bootstrap.preflight(lab)
    except bootstrap.BootstrapFailure as exc:
        issues.append(str(exc))
    for port in (9999,3000):
        if not run_port_free(name,port):
            issues.append(f'port-{port}-busy')
    if 'network' not in issues:
        diagnostics.compare(lab)
    if issues:
        raise bootstrap.BootstrapFailure(','.join(issues))
    require(lab.sql('select not exists(select from auth.users)')=='t')
    with offline_http.transport(lab,lab.images['auth']):
        with started_services(lab,name):
            yield


@contextmanager
def started_services(lab,name):
    source_state=bootstrap.metadata(lab,source=True)
    source=lab.db
    lab.db='postgres'
    target='town_'+secrets.token_hex(8)
    directory='/tmp/'+target
    def run(*args,data=""):
        return docker('exec','-i','-u','postgres',name,*args,data=data)
    run('mkdir','-m','700',directory)
    started=[]
    created=installed=False
    baseline=lab.sql(bootstrap.STATE)
    try:
        lab.sql('create database '+target+' template '+source)
        created=True
        lab.db=target
        protected=bootstrap.metadata(lab)
        try:
            bootstrap.install(lab,target)
        except subprocess.CalledProcessError:
            raise bootstrap.BootstrapFailure('role-setup') from None
        installed=True
        require(bootstrap.metadata(lab)==protected)
        issues=diagnostics.check_connections(run,target)
        if issues:
            raise bootstrap.BootstrapFailure(','.join(issues))
        print('PASS temporary Auth and REST socket roles and read checks')
        secret=secrets.token_hex(40)
        prepared=[]
        for image,paths,env in [
          ('auth',['/usr/local/bin/auth'],dict(
             GOTRUE_API_HOST='127.0.0.1',GOTRUE_API_PORT='9999',API_EXTERNAL_URL='http://127.0.0.1:9999',
             GOTRUE_SITE_URL='http://127.0.0.1',GOTRUE_DB_DRIVER='postgres',
             GOTRUE_DB_DATABASE_URL='postgres://'+target+'_auth@/'+target+'?host=/tmp&sslmode=disable',
             GOTRUE_JWT_SECRET=secret,
             GOTRUE_JWT_AUD='authenticated',GOTRUE_JWT_DEFAULT_GROUP_NAME='authenticated',
             GOTRUE_MAILER_AUTOCONFIRM='true',GOTRUE_EXTERNAL_EMAIL_ENABLED='true')),
          ('rest',['/bin/postgrest'],dict(
             PGRST_DB_URI='postgres://'+target+'_rest@/'+target+'?host=/tmp',
             PGRST_DB_ANON_ROLE='anon',PGRST_DB_SCHEMAS='public',PGRST_SERVER_HOST='127.0.0.1',
             PGRST_SERVER_PORT='3000',PGRST_JWT_SECRET=secret,PGRST_DB_CONFIG='false'))]:
            tmp=docker('create','--pull=never','--network','none',lab.images[image])
            try:
                for path in paths:
                    stream=subprocess.check_output(['docker','cp',tmp+':'+path,'-'],stderr=subprocess.DEVNULL)
                    subprocess.run(['docker','exec','-i','-u','postgres',name,'tar','-xf','-','-C',directory],
                                   input=stream,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True)
            finally:
                docker('rm','-v',tmp)
            binary=paths[0].split('/')[-1]
            run('sh','-ec','umask 077; cat > '+directory+'/'+binary+'.env',
                data=''.join("export "+k+"='"+v+"'\n" for k,v in env.items()))
            try:
                version=run(directory+'/'+binary,'version' if binary=='auth' else '--version')
            except subprocess.CalledProcessError as exc:
                raise StartupFailure(f'{binary} version exit={exc.returncode}') from None
            expected='v2.197.0' if binary=='auth' else 'PostgREST 16.4'
            if version!=expected:
                raise StartupFailure(f'{binary} version mismatch')
            print(f'PASS {binary} {expected}')
            prepared.append(binary)
        for binary in prepared:
            command='auth serve' if binary=='auth' else binary
            docker('exec','-d','-u','postgres','-w',directory,name,'sh','-ec',
                   f'umask 077; . ./{binary}.env; set +e; ./{command} > {binary}.log 2>&1 & '
                   f'pid=$!; echo "$pid" > {binary}.pid; wait "$pid"; echo $? > {binary}.exit')
            started.append(binary)
            url=lab.auth+'/health' if binary=='auth' else lab.rest+'/'
            wait_ready(lab,run,directory,binary,url)
        yield
    finally:
        lab.db='postgres'
        failures=[]
        def cleanup(label, action):
            try:
                action()
            except Exception:
                failures.append(label)
        if installed:
            cleanup('disable-logins',lambda: lab.sql(
                f'alter role {target}_auth nologin; alter role {target}_rest nologin;'))
        def stop(binary):
            run('sh','-ec',f'cd {directory}; if test -s {binary}.pid; then pid=$(cat {binary}.pid); if test "$(readlink /proc/$pid/exe)" = "{directory}/{binary}"; then kill "$pid"; fi; fi')
        for binary in reversed(started):
            cleanup('stop-'+binary,lambda: stop(binary))
        if created:
            cleanup('database',lambda: lab.sql('drop database '+target+' with (force)'))
            cleanup('database-check',lambda: require(lab.sql(
                "select count(*) from pg_database where datname='"+target+"'")=='0'))
        if installed:
            cleanup('roles',lambda: bootstrap.remove(lab,target))
        cleanup('role-baseline',lambda: require(lab.sql(bootstrap.STATE)==baseline))
        cleanup('temporary-files',lambda: run('rm','-rf',directory))
        lab.db=source
        cleanup('source-metadata',lambda: require(bootstrap.metadata(lab,source=True)==source_state))
        cleanup('ports',lambda: require(all(run_port_free(name,p) for p in (9999,3000))))
        if failures:
            raise CleanupFailure(','.join(failures))

class CleanupFailure(Exception):
    pass

def probe(lab):
    lab.sql("""create function public.c33_identity() returns uuid language sql stable return auth.uid();
    revoke execute on function public.c33_identity() from public,anon;
    grant execute on function public.c33_identity() to authenticated;
    notify pgrst,'reload schema';""")
    time.sleep(1)
    a=Session(lab)
    b=Session(lab,a.credentials)
    c=Session(lab)
    require(a.token!=b.token and a.expected_id==b.expected_id!=c.expected_id)
    for s in (a,b,c):
        require(s.request('rpc/c33_identity',{})==s.expected_id)

if __name__=='__main__':
    lab=Lab()
    try:
        with services(lab):
            probe(lab)
        require(lab.sql('select count(*) from auth.users')=='0')
    except CleanupFailure as exc:
        sys.exit(f'STOP cleanup incomplete {exc}')
    except bootstrap.BootstrapFailure as exc:
        sys.exit(f'STOP bootstrap {exc}')
    except StartupFailure as exc:
        sys.exit(f'STOP {exc} temporary database removed, roles and source metadata restored and ports clear')
    except Exception as exc:
        import traceback
        lines=[str(f.lineno) for f in traceback.extract_tb(exc.__traceback__) if f.filename.endswith(('isolated.py','adapter.py'))]
        sys.exit('STOP isolated probe lines '+','.join(lines))
    print('PASS isolated signed identities and temporary database teardown, roles and source metadata restored')
