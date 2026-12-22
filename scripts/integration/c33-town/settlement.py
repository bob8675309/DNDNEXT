"""Owner-local acceptance driver. Requires a qualified local fixture adapter.
Adapter owns synthetic setup, independent signed HTTP sessions, original
dispatcher calls, fault injection and privileged snapshots. Never print payloads.
"""
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout, redirect_stderr
import os, sys
from adapter import lab
from isolated import services
from pathlib import Path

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
            t=c.terms
            check(t["fee"]>0 and t["units"]>0 and t["crafter"]!=t["target"])
            start=c.state()
            check(start["outputs"]==[] and start["receipts"]==0)
            results=race(c.complete,c.retry)
            check(any(isinstance(x,dict) for x in results))
            first=f.reader.reservation(c.plan)
            check(first["attempt"]==c.attempt and first["plan"]==c.plan)
            output=first["output"]
            check(bool(output) and first["custodian"]==t["crafter"])
            check(first["status"]=="reserved" and f.foreign.reservation(c.plan) is None)
            def valid(result):
                return result==first or (result=="P0001" and
                    c.terms.get("duplicate_code")=="P0001" and f.reader.reservation(c.plan)==first)
            check(all(valid(x) for x in results))
            settled=c.state()
            check(settled["balance"]==start["balance"]-t["fee"])
            check(settled["units"]==start["units"]-t["units"])
            check(settled["outputs"]==[[output,t["crafter"]]] and settled["receipts"]==1)
            check(settled["transfers"]==0)
            stable=lab.snapshot()
            check(valid(c.complete()) and lab.snapshot()==stable)
            stage='collection'
            check(c.remote_collect()=='42501' and c.foreign_collect()=='42501')
            check(c.state()==settled)
            results=race(c.collect,c.retry_collect)
            check(output in results and all(x in (output,'already_collected') for x in results))
            check(c.state()==dict(settled,outputs=[[output,t["target"]]],transfers=1))
            check(f.reader.inventory(output)==dict(t["item"],id=output,owner_id=t["target"]))
    finally:
        lab.restore()
        check(before==lab.snapshot())

stage='private adapter unavailable'
try:
    with open(os.devnull,'w') as sink, redirect_stdout(sink), redirect_stderr(sink):
        check(len(sys.argv)==3 and sys.argv[1]=='--reviewed-local')
        hooks=Path(sys.argv[2]).resolve(strict=True)
        check(hooks.is_absolute() and Path(__file__).resolve().parents[3] not in hooks.parents)
        source=hooks.read_text(encoding='utf-8-sig')
        check(source.strip() and not any(line.lstrip().startswith(chr(92)) for line in source.splitlines()))
        stage='private binding install'
        with services(lab):
            lab.sql(Path(__file__).with_name('custody.sql').read_text())
            lab.sql(source)
            lab.sql(Path(__file__).with_name('control.sql').read_text())
            verify(lab)
except BaseException:
    sys.exit('STOP '+stage+' or restoration incomplete')
print('PASS local settlement driver and selected restoration')
