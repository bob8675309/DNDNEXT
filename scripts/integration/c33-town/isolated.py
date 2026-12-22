"""Short-lived signed probe inside a network-none scratch namespace."""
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


def wait_ready(run, directory, binary, url):
    label = {'auth':'GoTrue', 'postgrest':'PostgREST'}[binary]
    status = '000'
    for _ in range(60):
        try:
            status = run('curl','-q','--noproxy','*','-s','--max-time','2',
                         '-o','/dev/null','-w','%{http_code}',url)
        except subprocess.CalledProcessError:
            status = '000'
        require(re.fullmatch('[0-9]{3}',status))
        # A protected REST root may refuse anonymous discovery. The signed
        # identity RPC below still must return the exact subject for each login.
        if status=='200' or (binary=='postgrest' and status in ('401','403')):
            return
        time.sleep(.5)
    # Classify inside the scratch container. Never return log lines or SQL.
    category=run('sh','-ec',r"""
      log="$1.log"
      if ! test -s "$log"; then echo no-log
      elif grep -Eqi 'password authentication failed|peer authentication failed|no pg_hba' "$log"; then echo database-auth
      elif grep -Eqi 'role .*does not exist|not permitted to log in' "$log"; then echo database-role
      elif grep -Eqi 'must be owner|42501|permission denied for' "$log"; then echo database-permission
      elif grep -Eqi 'already exists|42P07|42701' "$log"; then echo schema-conflict
      elif grep -Eqi 'does not exist|42P01|42703' "$log"; then echo schema-missing
      elif grep -Eqi 'migration' "$log"; then echo migration
      elif grep -Eqi 'connection refused|could not connect|failed to connect' "$log"; then echo connection
      elif grep -Eqi 'exec format|not found|permission denied' "$log"; then echo executable
      else echo unclassified; fi
    """,'classify',directory+'/'+binary)
    require(category in ('no-log','database-auth','database-role','database-permission',
            'schema-conflict','schema-missing','migration','connection','executable','unclassified'))
    raise StartupFailure(f'{label} HTTP={status} category={category}')


@contextmanager
def services(lab):
    name=lab.container
    require(re.fullmatch('c33-town-[0-9a-f]{32}',name))
    meta=json.loads(docker('container','inspect',name))[0]
    require(meta['HostConfig']['NetworkMode']=='none' and not meta['HostConfig']['PortBindings'])
    require(lab.sql("select current_setting('listen_addresses')='' and not exists(select from auth.users)")=='t')
    for port in (9999,3000):
        require(run_port_free(name,port))
    source=lab.db
    lab.db='postgres'
    target='town_'+secrets.token_hex(8)
    directory='/tmp/'+target
    def run(*args,data=""):
        return docker('exec','-i','-u','postgres',name,*args,data=data)
    run('mkdir','-m','700',directory)
    started=[]
    created=False
    try:
        lab.sql('create database '+target+' template '+source)
        created=True
        lab.db=target
        secret=secrets.token_hex(40)
        for image,paths,env in [
          ('gotrue:v2.197.0',['/usr/local/bin/auth','/usr/local/etc/auth/migrations'],dict(
             GOTRUE_API_HOST='127.0.0.1',GOTRUE_API_PORT='9999',API_EXTERNAL_URL='http://127.0.0.1:9999',
             GOTRUE_SITE_URL='http://127.0.0.1',GOTRUE_DB_DRIVER='postgres',
             GOTRUE_DB_DATABASE_URL='postgres://supabase_auth_admin@/'+target+'?host=/tmp&sslmode=disable',
             GOTRUE_DB_MIGRATIONS_PATH=directory+'/migrations',GOTRUE_JWT_SECRET=secret,
             GOTRUE_JWT_AUD='authenticated',GOTRUE_JWT_DEFAULT_GROUP_NAME='authenticated',
             GOTRUE_MAILER_AUTOCONFIRM='true',GOTRUE_EXTERNAL_EMAIL_ENABLED='true')),
          ('postgrest:v16.4',['/bin/postgrest'],dict(
             PGRST_DB_URI='postgres://authenticator@/'+target+'?host=/tmp',
             PGRST_DB_ANON_ROLE='anon',PGRST_DB_SCHEMAS='public',PGRST_SERVER_HOST='127.0.0.1',
             PGRST_SERVER_PORT='3000',PGRST_JWT_SECRET=secret,PGRST_DB_CONFIG='false'))]:
            tmp=docker('create','--pull=never','--network','none','ghcr.io/supabase/'+image)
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
            docker('exec','-d','-u','postgres','-w',directory,name,'sh','-ec',
                   f'. ./{binary}.env; echo $$ > {binary}.pid; exec ./{binary} > {binary}.log 2>&1')
            started.append(binary)
            url=lab.auth+'/health' if binary=='auth' else lab.rest+'/'
            wait_ready(run,directory,binary,url)
        yield
    finally:
        lab.db='postgres'
        for binary in reversed(started):
            run('sh','-ec',f'cd {directory}; if test -s {binary}.pid; then pid=$(cat {binary}.pid); if test "$(readlink /proc/$pid/exe)" = "{directory}/{binary}"; then kill "$pid"; fi; fi')
        if created:
            lab.sql('drop database '+target+' with (force)')
            require(lab.sql("select count(*) from pg_database where datname='"+target+"'")=='0')
        run('rm','-rf',directory)
        lab.db=source
        require(all(run_port_free(name,p) for p in (9999,3000)))

def probe(lab):
    lab.sql("""create function public.c33_identity() returns uuid language sql stable as 'select auth.uid()';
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
    except StartupFailure as exc:
        sys.exit(f'STOP {exc} temporary database removed and ports clear')
    except Exception as exc:
        import traceback
        lines=[str(f.lineno) for f in traceback.extract_tb(exc.__traceback__) if f.filename.endswith(('isolated.py','adapter.py'))]
        sys.exit('STOP isolated probe lines '+','.join(lines))
    print('PASS isolated signed identities and temporary database teardown')
