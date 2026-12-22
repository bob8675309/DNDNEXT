"""Synthetic scratch only. Simulate registry availability, run the actual binaries."""
from unittest.mock import patch
import subprocess
from adapter import Lab, docker, require
import diagnostics
from isolated import services, probe, bootstrap

lab=Lab()
require(lab.sql("select to_regclass('public.inventory_items') is null")=='t')
docker('exec',lab.container,'sh','-ec','! command -v curl')
original=docker('image','inspect','--format','{{.Id}}',diagnostics.REST)
seen=[]


def ecr_only(*args,**kwargs):
    if args[:2]==('image','inspect'):
        seen.append(args[-1])
        if args[-1]==diagnostics.REST:
            raise subprocess.CalledProcessError(1,'inspect')
        if args[-1]=='public.ecr.aws/supabase/postgrest:v16.4':
            return original
    return docker(*args,**kwargs)


before=lab.sql(bootstrap.STATE)
with patch('diagnostics.docker',ecr_only):
    with services(lab):
        helper=lab.http_helper
        require(lab.images['rest']==original)
        require(seen[-2:]==[diagnostics.REST,'public.ecr.aws/supabase/postgrest:v16.4'])
        probe(lab)
require(not docker('ps','-aq','--filter','id='+helper))
require(before==lab.sql(bootstrap.STATE))
require(lab.sql('select count(*) from auth.users')=='0')
print('PASS no curl, simulated ECR-only lookup, actual signed sessions and cleanup')
