"""Synthetic-only diagnostic tests. No private fixtures."""
from unittest.mock import patch
import isolated as i
from adapter import Lab, require
from diagnostics import detail

require(detail('private_marker permission denied SQLSTATE 42501')==
        'operation=schema-access SQLSTATE=42501')
require('private_marker' not in detail('private_marker'))
lab=Lab()
require(lab.sql("select to_regclass('public.inventory_items') is null")=='t')
original=i.docker

def fail_launch(*args,**kwargs):
    if args[:2]==('exec','-d') and './auth serve' in args[-1]:
        script=args[-1].replace('./auth serve',"""sh -c 'echo private_marker migration SQLSTATE 42P01; exit 19'""")
        args=(*args[:-1],script)
    return original(*args,**kwargs)

with patch('isolated.docker',fail_launch):
    try:
        with i.services(lab):
            raise AssertionError()
    except i.StartupFailure as exc:
        require('exit=19 operation=migration SQLSTATE=42P01' in str(exc))
        require('private_marker' not in str(exc))
print('PASS exit capture, operation and SQLSTATE classification, redaction and teardown')
