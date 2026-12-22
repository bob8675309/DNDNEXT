"""Owner-local acceptance driver. Requires a qualified local fixture adapter.
Adapter owns synthetic setup, independent signed HTTP sessions, original
dispatcher calls, fault injection and privileged snapshots. Never print payloads.
"""
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout, redirect_stderr
import json, os, sys
from prepare_review import originals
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
                     'changed_attempt','missing_tariff','unauthorized_payer','revoked_manager','wrong_scope','fee_drift','untrusted_roll'):
            stage=case+" denial"
            with f.case(case) as c:
                start=lab.snapshot()
                check(c.complete()==c.expected_denial and c.expected_denial in ('42501','22023','P0001','23514'))
                check(start==lab.snapshot())
        stage='late failure'
        for name in ('late_failure','late_enchanting'):
            stage=name+" rollback"
            with f.case(name) as c:
                start=lab.snapshot()
                check(c.complete()=='P3399')
                # Fault must fire after observing all four mutations in the transaction.
                check(start==lab.snapshot())
        for name,role,route in (("success","Admin","standard"),
                                ("gm_enchanting","GM","enchanting"),
                                ("dm_override","DM","standard")):
            stage=name+' settlement contention'
            with f.case(name) as c:
                t=c.terms
                check(t["fee"]>0 and t["units"]>0 and t["crafter"]!=t["target"])
                start=c.state()
                check(start["outputs"]==[] and start["receipts"]==0)
                evidence=start["authority"]
                check(evidence["role"]==role and evidence["route"]==route)
                check(evidence["attempt"]==c.attempt and evidence["server_roll"] is True)
                check(evidence["override_count"]==int(name=="dm_override"))
                check(evidence["audit_valid"] is True and evidence["authorized"] is True)
                check((t["payer"]!=t["target"])==(name=="gm_enchanting"))
                token=f.manager.token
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
                check(settled["authority"]==evidence and settled["charge"]==[t["payer"],t["fee"]])
                check(settled["balance"]==start["balance"]-t["fee"])
                check(settled["units"]==start["units"]-t["units"])
                check(settled["outputs"]==[[output,t["crafter"]]] and settled["receipts"]==1)
                check(settled["transfers"]==0)
                stable=lab.snapshot()
                check(valid(c.complete()) and lab.snapshot()==stable)
                lab.control("revoke_scope",plan=c.plan)
                try:
                    revoked=lab.snapshot()
                    check(c.complete()=="42501" and f.manager.token==token and lab.snapshot()==revoked)
                finally:
                    lab.control("restore_scope",plan=c.plan)
                check(lab.snapshot()==stable)
                stage=name+' collection'
                check(c.remote_collect()=='42501' and c.foreign_collect()=='42501')
                check(c.state()==settled)
                results=race(c.collect,c.retry_collect)
                check(sorted(results)==sorted([output,"already_collected"]))
                check(c.state()==dict(settled,outputs=[[output,t["target"]]],transfers=1))
                collected=lab.snapshot()
                check(c.collect()=="already_collected" and lab.snapshot()==collected)
                check(f.reader.inventory(output)==dict(t["item"],id=output,owner_id=t["target"]))
    finally:
        lab.restore()
        check(before==lab.snapshot())

stage='private adapter unavailable'
try:
    with open(os.devnull,'w') as sink, redirect_stdout(sink), redirect_stderr(sink):
        check(len(sys.argv)==3 and sys.argv[1]=='--reviewed-local')
        hooks=Path(sys.argv[2]).resolve(strict=True)
        check(Path(sys.argv[2]).is_absolute() and hooks.suffix=='.sql')
        check(not any((parent/'.git').exists() for parent in hooks.parents))
        check(hooks.is_absolute() and Path(__file__).resolve().parents[3] not in hooks.parents)
        source=hooks.read_text(encoding='utf-8-sig')
        check("UNREVIEWED" not in source and source.strip() and not any(line.lstrip().startswith(chr(92)) for line in source.splitlines()))
        stage='local original comparison'
        reviewed=json.loads(hooks.with_name('ORIGINALS.local.txt').read_text(encoding='utf8'))
        with services(lab):
            check(originals(lab)==reviewed)
            stage='private binding install'
            lab.sql(Path(__file__).with_name('custody.sql').read_text())
            lab.sql(source)
            lab.sql(Path(__file__).with_name('control.sql').read_text())
            verify(lab)
except BaseException:
    sys.exit('STOP '+stage+' or restoration incomplete')
print('PASS local settlement driver and selected restoration')
