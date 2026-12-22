"""Run locally with Python 3 and Docker Desktop Linux containers. No SQL output."""
import subprocess, uuid, time, json, re, sys

def docker(*args):
    return subprocess.check_output(['docker',*args],stderr=subprocess.DEVNULL)

def require(ok):
    if not ok:
        raise ValueError()

def inspect(name):
    require(re.fullmatch('[A-Za-z0-9_.-]+',name))
    c=json.loads(docker('container','inspect',name))[0]
    require(c['HostConfig']['NetworkMode']=='none' and not c['HostConfig']['PortBindings'])
    return c

def query(name,statement):
    return docker('exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h',('/tmp' if name==scratch else socket),
                  '-U','postgres','-d',database,'-c',statement)

def definitions(name):
    result=[]
    for f in ('private.complete_craft_plan_v1_impl','private.complete_enchanting_craft_plan_v1_impl','public.complete_craft_plan_v1'):
        body=query(name,"select pg_get_functiondef('"+f+"(uuid,uuid)'::regprocedure)").decode('utf8').replace('\r\n','\n').rstrip()
        require(bool(body))
        result.append(body)
    return result

scratch='c33-town-'+uuid.uuid4().hex
created=False
try:
    working=input('Verified running read-only container name: ').strip()
    original=input('Stopped schema-only container name (never a campaign backup): ').strip()
    database=input('Schema database name: ').strip()
    require(re.fullmatch('[A-Za-z_][A-Za-z_0-9]*',database))
    w,s=inspect(working),inspect(original)
    require(w['State']['Running'] and s['State']['Status']=='exited' and s['State']['ExitCode']==0)
    socket=next((path for path in ['/var/run/postgresql','/tmp','/run/postgresql']
                 if subprocess.run(['docker','exec',working,'test','-S',path+'/.s.PGSQL.5432']).returncode==0),None)
    require(socket)
    require(query(working,'show transaction_read_only').strip()==b'on')
    expected=definitions(working)
    data=query(working,'show data_directory').decode().strip()
    mounts=[m for m in s['Mounts'] if m['Type']=='volume' and (m['Destination']==data or data.startswith(m['Destination']+'/'))]
    require(len(mounts)==1 and data.startswith('/var/lib/postgresql/'))
    require(re.fullmatch('/var/lib/postgresql/[A-Za-z0-9_/.-]+',data) and '..' not in data)
    volume=mounts[0]['Name']
    require(not docker('ps','-q','--filter','volume='+volume).strip())
    # Separate temporary volume, with the source attached only to the copy process.
    image=w['Image']
    docker('volume','create',scratch)
    created=True
    docker('run','--rm','--network','none','--user','0','--entrypoint','sh',
           '-v',volume+':/source:ro','-v',scratch+':/copy',image,'-ec',
           'test "$(cat /source$1/PG_VERSION)" = 17 && test ! -e /source$1/postmaster.pid && cp -a /source/. /copy/', 'copy',data[len(mounts[0]['Destination']):])
    docker('run','-d','--name',scratch,'--network','none','--restart=no','--user','postgres',
           '-v',scratch+':'+mounts[0]['Destination'],'--entrypoint','postgres',image,'-D',data,
           '-c','listen_addresses=','-c','shared_preload_libraries=','-c','default_transaction_read_only=off',
           '-c','unix_socket_directories=/tmp','-c','log_statement=none','-c','log_min_error_statement=panic')
    for _ in range(60):
        try:
            docker('exec',scratch,'pg_isready','-h','/tmp','-U','postgres','-d',database)
            break
        except subprocess.CalledProcessError:
            time.sleep(1)
    inspect(scratch)
    require(query(scratch,"select current_setting('server_version_num')='170012' and current_setting('transaction_read_only')='off' and current_setting('listen_addresses')='' and current_setting('shared_preload_libraries')=''").strip()==b't')
    require(definitions(scratch)==expected)
    query(scratch,'begin; create temporary table c33_write_probe(i int); rollback;')
    print('PASS isolated writable PG17.12, three definitions matched. Local scratch name:',scratch)
except BaseException:
    if created:
        for args in [('rm','-f',scratch),('volume','rm',scratch)]:
            subprocess.run(['docker',*args],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        print('Check local cleanup of',scratch)
    sys.exit('STOP at local preflight line '+str(sys.exc_info()[2].tb_lineno))
