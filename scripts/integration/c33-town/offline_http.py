"""HTTP/1.1 over a fixed, isolated Docker transport. Never follow redirects."""
import http.client
from threading import Timer
import json
import re
import subprocess
from contextlib import contextmanager
from urllib.parse import urlsplit


class Wire:
    def __init__(self, raw):
        self.raw=raw

    def makefile(self, mode):
        return self.raw


def request(lab, url, headers=(), body=None, timeout=20):
    endpoint=urlsplit(url)
    if f'{endpoint.scheme}://{endpoint.netloc}' not in (lab.auth,lab.rest):
        raise ValueError('unexpected endpoint')
    payload=b'' if body is None else json.dumps(body).encode()
    path=endpoint.path or '/'
    if endpoint.query:
        path+='?'+endpoint.query
    if any('\r' in v or '\n' in v for v in (path,*headers)):
        raise ValueError('invalid request')
    method='GET' if body is None else 'POST'
    lines=[f'{method} {path} HTTP/1.1',f'Host: {endpoint.netloc}','Connection: keep-alive',
           f'Content-Length: {len(payload)}',*headers,'','']
    # Keep stdin open until the full HTTP response has arrived. Early
    # EOF makes nc half-close TCP and GoTrue cancel the database request.
    args=['docker','exec','-i',lab.http_helper,'timeout',str(timeout),
          'nc',endpoint.hostname,str(endpoint.port)]
    with subprocess.Popen(args,stdin=subprocess.PIPE,stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL) as process:
        timer=Timer(timeout+3,process.kill)
        timer.start()
        try:
            process.stdin.write('\r\n'.join(lines).encode('ascii')+payload)
            process.stdin.flush()
            response=http.client.HTTPResponse(Wire(process.stdout),method=method)
            response.begin()
            return response.read(),response.status
        finally:
            try:
                process.stdin.close()
                process.wait(timeout=1)
            except (BrokenPipeError,subprocess.TimeoutExpired):
                process.kill()
            finally:
                timer.cancel()


@contextmanager
def transport(lab, image):
    from adapter import docker, require
    source=json.loads(docker('container','inspect',lab.container))[0]
    if lab.container!='supabase_db_c33town':
        require(re.fullmatch('c33-town-[0-9a-f]{32}',lab.container))
        require(source['HostConfig']['NetworkMode']=='none' and not source['HostConfig']['PortBindings'])
        require((lab.auth,lab.rest)==('http://127.0.0.1:9999','http://127.0.0.1:3000'))
    network='container:'+source['Id']
    helper=docker('create','--pull=never','--network',network,'--read-only','--cap-drop=ALL',
                  '--security-opt=no-new-privileges','--user','65534:65534','--log-driver=none',
                  '--entrypoint','/bin/sleep',image,'3600')
    try:
        docker('start',helper)
        meta=json.loads(docker('container','inspect',helper))[0]
        require(meta['HostConfig']['NetworkMode']==network and not meta['Mounts']
                and not meta['HostConfig']['PortBindings'] and meta['HostConfig']['ReadonlyRootfs'])
        docker('exec',helper,'sh','-ec','command -v timeout && command -v nc')
        lab.http_helper=helper
        yield
    finally:
        lab.http_helper=None
        docker('rm','-fv',helper)
        require(not docker('ps','-aq','--filter','id='+helper))
