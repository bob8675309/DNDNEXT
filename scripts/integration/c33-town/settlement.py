"""Owner-local acceptance driver. Requires a qualified local fixture adapter.
Adapter owns synthetic setup, independent signed HTTP sessions, original
dispatcher calls, fault injection and privileged snapshots. Never print payloads.
"""
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout, redirect_stderr
import os, runpy, sys

def check(value):
    if not value:
        raise ValueError()

def race(a,b):
    import threading
    gate=threading.Barrier(2,timeout=10)
    def call(fn):
        gate.wait()
        return fn()
    with ThreadPoolExecutor(2) as workers:
        return list(workers.map(call,[a,b]))

def verify(lab):
    global stage
    stage='isolation and signed identities'
    lab.require_isolated_originals()
    before=lab.snapshot()
    try:
        f=lab.synthetic_sessions()
        for session in f.sessions:
            check(session.auth_user_id()==session.expected_id)
        check(f.owner is not f.reader and f.owner.auth_user_id()==f.reader.auth_user_id())
        check(f.foreign.auth_user_id()!=f.owner.auth_user_id())
        stage='denial and restoration'
        for case in ('foreign_material','wrong_actor','insufficient_fee','insufficient_material',
                     'changed_attempt','missing_tariff','unauthorized_payer','revoked_manager'):
            with f.case(case) as c:
                start=lab.snapshot()
                check(c.complete()==c.expected_denial and c.expected_denial in ('42501','22023','P0001','23514'))
                check(start==lab.snapshot())
        stage='late failure'
        with f.case('late_failure') as c:
            start=lab.snapshot()
            check(c.complete()=='P3399')
            # Fault must fire after observing all four mutations in the transaction.
            check(start==lab.snapshot())
        stage='settlement contention'
        with f.case('success') as c:
            check(c.fee>0 and c.units>0)
            balance,units=c.balance(),c.material_units()
            first,second=race(c.complete,c.retry)
            check(first==second and first==c.complete())
            check(first==c.expected_receipt and first['attempt']==c.attempt)
            check(c.balance()==balance-c.fee and c.material_units()==units-c.units)
            check(c.outputs()==[(first['output'],c.crafter)] and c.receipt_count()==1)
            check(f.reader.reservation(c.plan)==first and f.foreign.reservation(c.plan) is None)
            stage='collection'
            check(c.remote_collect()=='42501' and c.foreign_collect()=='42501')
            check(c.outputs()==[(first['output'],c.crafter)])
            results=race(c.collect,c.retry_collect)
            check(first['output'] in results and all(x in (first['output'],'already_collected') for x in results))
            check(c.outputs()==[(first['output'],c.target)] and c.transfer_count()==1)
            check(f.reader.inventory(first['output'])==c.expected_item)
            check(c.balance()==balance-c.fee and c.material_units()==units-c.units and c.receipt_count()==1)
    finally:
        lab.restore()
        check(before==lab.snapshot())

stage='private adapter unavailable'
try:
    with open(os.devnull,'w') as sink, redirect_stdout(sink), redirect_stderr(sink):
        verify(runpy.run_path(sys.argv[1])['lab'])
except BaseException:
    sys.exit('STOP '+stage+' or restoration incomplete')
print('PASS local settlement driver and selected restoration')
