"""Run original bridge migrations only in a fresh, synthetic, TCP-local database."""
import concurrent.futures
import hashlib
import os
from pathlib import Path
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[2]
DB = "p13_tc2_bridge_sandbox"
PINS = {
    "scripts/fixtures/p1_3_live_admin_stub_schema_pg16.sql": "0f1107dd8dfe5eb68353a0c87b2ae57af73728ee",
    "scripts/fixtures/p1_3_live_admin_source_pg16.sql": "ba91eae0467cea47b7bbcb221f0691d386ba5c6d",
    "scripts/fixtures/tc2_reservation_candidate.sql": "4b668ed643692c0a0dae146806b35f691b79230d",
    "scripts/fixtures/test_tc2_reservation.py": "a7acd8442828e567d7ee9eb0ad3677bcdc14151f",
    "sql/20260727_12_tactical_spell_foundation.sql": "736bc855baf8b8f0d30c59301f8fc4108be25a92",
    "sql/20260802_03_character_sheet_spell_resources.sql": "f96a3788334fe306374dfd4b5fdf4e00992d3924",
    "sql/20260802_04_tactical_character_resource_bridge_core.sql": "def507fd104d67eecbb966c9e9e1c0eec7b1ebbb",
    "sql/20260802_05_tactical_character_resource_bridge_profile.sql": "46ebe5ac6a9f448bb51d48ab81e7d9c33e519efa",
    "sql/20260802_06_character_resource_active_encounter_lock.sql": "be7844fe16b14b73f4fb03f68069f9eb0af3dbf8",
    "scripts/validate_tactical_character_resource_bridge.mjs": "27926e2ede13bd5b21a4bd37b49d606114b2ad86",
}
if any(os.environ.get(k) != v for k,v in {
    "TC2_DISPOSABLE_CI":"yes","PGHOST":"127.0.0.1","PGPORT":"5432","PGUSER":"postgres","PGDATABASE":DB
}.items()) or any(os.environ.get(k) for k in ("PGSERVICE","PGSERVICEFILE","PGHOSTADDR","PGOPTIONS")):
    raise SystemExit("TC2 bridge disposable local CI required")
BASE=["psql","-X","-qAt","-v","ON_ERROR_STOP=1","-v","VERBOSITY=verbose",
      "-h","127.0.0.1","-p","5432","-U","postgres","-d",DB]

def blob(path):
    b=(ROOT/path).read_bytes()
    assert hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()==PINS[path],path
    return b.decode()

def run(sql,app="bridge_check",reject=None):
    r=subprocess.run(BASE,input="SET statement_timeout='15s'; SET lock_timeout='10s';\n"+sql,
                     env=dict(os.environ,PGAPPNAME=app),text=True,capture_output=True,timeout=25)
    if reject is None:
        assert r.returncode==0,(app,r.stdout,r.stderr)
    else:
        assert r.returncode!=0 and reject in r.stderr,(app,r.stdout,r.stderr,reject)
    return r.stdout.strip()

def yes(condition):
    assert run(f"SELECT coalesce(({condition}),false);")=="t",condition

def uid(i):
    return f"'00000000-0000-0000-0000-{i:012d}'::uuid"

def fn(name,*args):
    return f"SELECT {name}({','.join(uid(a) if isinstance(a,int) else a for a in args)});"

def call(kind,*args):
    return fn("private.tc2_"+kind,*args)

def sheet(c,kind,operation,extra=""):
    return f"SELECT private.tc2_bridge_sheet({uid(c)},'{kind}','{operation}'{extra});"

def spend(e,p,pool="spellcasting",level=1):
    return f"SELECT private.tc2_bridge_spend({uid(e)},{uid(p)},'{pool}',{level});"

def snap():
    tables=("public.encounters","public.encounter_participants","public.encounter_combat_log",
            "public.character_spell_slots","public.encounter_spell_slots","public.character_spells","public.character_rest_log")
    return run("SELECT jsonb_build_array("+",".join(
        f"(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]') FROM {t} t)" for t in tables)+");")

def denied(sql,reason):
    before=snap(); run(sql,reject=reason); assert snap()==before,"Rejected command changed rows"

def slot(c,p,remaining,pool="spellcasting",level=1):
    yes(f"""(SELECT slots_remaining={remaining} FROM public.character_spell_slots WHERE character_id={uid(c)}
        AND pool_key='{pool}' AND slot_level={level}) AND
        (SELECT slots_remaining={remaining} FROM public.encounter_spell_slots WHERE participant_id={uid(p)}
        AND pool_key='{pool}' AND slot_level={level})""")

def race(tag,first,second,reject=None,rollback=False):
    a,b="bridge_"+tag+"_a","bridge_"+tag+"_b"
    def wait_for(query,holder):
        end=time.monotonic()+8
        while time.monotonic()<end:
            assert holder.poll() is None,"Holder exited"
            if run(query)=="t": return
            time.sleep(.08)
        raise AssertionError("Expected blocking not observed: "+tag)
    with tempfile.TemporaryFile(mode="w+") as output:
        p=subprocess.Popen(BASE,stdin=subprocess.PIPE,stdout=output,stderr=output,text=True,env=dict(os.environ,PGAPPNAME=a))
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
            try:
                p.stdin.write("BEGIN; SET statement_timeout='15s'; "+first+"\n"); p.stdin.flush()
                wait_for(f"SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE application_name='{a}' AND state='idle in transaction');",p)
                second_result=pool.submit(run,second,b,reject)
                wait_for(f"""SELECT EXISTS(SELECT 1 FROM pg_stat_activity b JOIN pg_stat_activity a ON a.application_name='{a}'
                    WHERE b.application_name='{b}' AND a.pid=ANY(pg_blocking_pids(b.pid)));""",p)
                p.stdin.write(("ROLLBACK;" if rollback else "COMMIT;")+"\n"); p.stdin.close()
                rc=p.wait(timeout=10); output.seek(0); assert rc==0,(tag,output.read())
                second_result.result(timeout=20)
            finally:
                if p.poll() is None: p.kill(); p.wait(timeout=5)
    print("PASS TC2 bridge verified blocking",tag,flush=True)

if run("SELECT current_database();")!=DB or run("SELECT to_regclass('public.encounters') IS NULL;")!="t":
    raise SystemExit("TC2 bridge scratch DB must be fresh")
for path in PINS: blob(path)
run(blob("scripts/fixtures/p1_3_live_admin_stub_schema_pg16.sql"))
run(blob("scripts/fixtures/p1_3_live_admin_source_pg16.sql"))
run("SET tc2.bridge_disposable='yes';\n"+(ROOT/"scripts/fixtures/tc2_bridge_stub.sql").read_text())
foundation=blob("sql/20260727_12_tactical_spell_foundation.sql")
start=foundation.index("create table if not exists public.encounter_spell_slots (")
end=foundation.index("\n);",start)+3
run(foundation[start:end])  # original real table definition, not the whole combat schema
for path in PINS:
    if "20260802_" in path: run(blob(path))
print("PASS TC2 bridge ten source pins and four original migrations installed",flush=True)

# Preserve the original active-only contract as an observed differential.
run(fn("public.update_character_spell_slot_v1",40,"'spellcasting'","1","'use'"))
run(fn("public.admin_start_encounter_v1",601))
slot(40,1601,2)
run(f"UPDATE public.encounter_spell_slots SET slots_remaining=1 WHERE participant_id={uid(1601)} AND slot_level=1;")
slot(40,1601,1)
denied(f"BEGIN; UPDATE public.encounter_spell_slots SET slots_remaining=3 WHERE participant_id={uid(1601)} AND slot_level=1; "
       f"UPDATE public.encounter_spell_slots SET slots_remaining=1 WHERE participant_id={uid(1601)} AND slot_level=1; COMMIT;",
       "Persistent character spell resources have only")
denied(fn("public.update_character_spell_slot_v1",40,"'spellcasting'","1","'use'"),"active battle board encounter")
denied(fn("public.complete_character_rest_v1",40,"'long_rest'"),"active battle board encounter")
yes(f"(public.character_sheet_resource_profile_v2({uid(40)})->>'encounterLocked')::boolean")
run(fn("public.admin_set_encounter_status_v1",601,"'paused'"))
yes(f"NOT (public.character_sheet_resource_profile_v2({uid(40)})->>'encounterLocked')::boolean")
# Ordinary historic paused sheet behavior; original resume refreshes from it.
run(fn("public.update_character_spell_slot_v1",40,"'spellcasting'","1","'restore'"))
yes(f"(SELECT slots_remaining=1 FROM public.encounter_spell_slots WHERE participant_id={uid(1601)} AND slot_level=1)")
run(fn("public.admin_set_encounter_status_v1",601,"'active'")); slot(40,1601,2)
run(fn("public.admin_set_encounter_status_v1",601,"'resolved'"))
print("PASS TC2 bridge original active mirror, sheet guards and historical pause/resume refresh observed",flush=True)

# Import selected exact previous disposable lifecycle helpers, without its fake counters.
prior=blob("scripts/fixtures/tc2_reservation_candidate.sql")
run(prior[prior.index("ALTER TABLE public.encounters"):prior.index("CREATE TABLE private.tc2_resources")])
for name in ("lock","reserved","pause","remove","finish"):
    start=prior.index("CREATE FUNCTION private.tc2_"+name+"(")
    end=prior.index("$$;",prior.index("AS $$",start)+5)+3
    run(prior[start:end])
run("SET tc2.bridge_disposable='yes';\n"+(ROOT/"scripts/fixtures/tc2_bridge_candidate.sql").read_text())

# Candidate initial start selects the actual persistent snapshot and active spends
# use the original bridge trigger with all actual resource table constraints.
run(sheet(42,"slot","use")); run(call("bridge_start",603)); slot(42,1603,2)
run(spend(603,1603)); slot(42,1603,1)
run(call("pause",603))
for op in ("use","restore","reset"):
    denied(sheet(42,"slot",op),"TC2 bridge reserved resource")
    denied(sheet(42,"use",op,f", 'spellcasting',1,{uid(642)}"),"TC2 bridge reserved resource")
for rest in ("short_rest","long_rest"): denied(sheet(42,"rest",rest),"TC2 bridge reserved resource")
denied(sheet(43,"rest","long_rest"),"TC2 bridge reserved resource")
denied(spend(603,1603),"TC2 bridge active turn required")
denied(call("bridge_start",604),"TC2 bridge reservation conflict")
before=snap()
yes(f"(private.tc2_bridge_sheet_profile({uid(42)})->>'encounterLocked')::boolean AND private.tc2_bridge_sheet_profile({uid(42)})#>>'{{activeEncounter,status}}'='paused'")
assert snap()==before,"Reserved sheet projection changed rows"
yes(f"private.character_active_encounter_v1({uid(42)}) IS NULL")
print("PASS TC2 bridge held actual sheet RPCs, tactical scope and non-writing reserved sheet projection",flush=True)

# A trusted fixture writer sets synthetic drift. Candidate resume refuses it
# instead of silently refreshing. Actual tactical profile v2 exposes mismatch.
run(f"UPDATE public.encounter_spell_slots SET slots_remaining=0 WHERE participant_id={uid(1603)} AND slot_level=1;")
yes(f"(public.encounter_spellcasting_profile_v2({uid(1603)})->>'persistentSlotMismatch')::boolean")
denied(call("bridge_resume",603),"TC2 bridge resource mismatch")
run(f"UPDATE public.encounter_spell_slots SET slots_remaining=1 WHERE participant_id={uid(1603)} AND slot_level=1;")
retained=run(f"SELECT jsonb_agg(to_jsonb(t) ORDER BY slot_level) FROM public.encounter_spell_slots t WHERE participant_id={uid(1603)};")
run(call("bridge_resume",603))
assert run(f"SELECT jsonb_agg(to_jsonb(t) ORDER BY slot_level) FROM public.encounter_spell_slots t WHERE participant_id={uid(1603)};")==retained
slot(42,1603,1)
yes(f"(SELECT active_participant_id={uid(1603)} AND round=1 FROM public.encounters WHERE id={uid(603)})")
run(call("pause",603)); run(call("remove",603,1603))
run(sheet(42,"rest","long_rest")); run(call("bridge_start",604))
retained=run(f"SELECT jsonb_agg(to_jsonb(t) ORDER BY slot_level) FROM public.encounter_spell_slots t WHERE participant_id={uid(1703)};")
run(call("bridge_resume",603))
assert run(f"SELECT jsonb_agg(to_jsonb(t) ORDER BY slot_level) FROM public.encounter_spell_slots t WHERE participant_id={uid(1703)};")==retained
yes(f"(SELECT active_participant_id={uid(1703)} AND round=1 FROM public.encounters WHERE id={uid(603)})")
run(spend(603,1703)); slot(43,1703,2)
run(call("finish",603)); run(sheet(43,"rest","long_rest"))
print("PASS TC2 bridge mismatch rollback, resume without refresh, removed-character release and continuation",flush=True)

# Independent pool and limited-use recharge across genuine slot/rest functions.
run(f"INSERT INTO public.encounters(id,map_id,status) VALUES({uid(609)},{uid(1)},'draft'); "
    f"INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,initiative) VALUES({uid(1609)},{uid(609)},{uid(41)},'Pact fixture',10);")
run(call("bridge_start",609)); run(spend(609,1609,"pact_magic",2)); slot(41,1609,1,"pact_magic",2)
run(call("pause",609)); denied(sheet(41,"rest","short_rest"),"TC2 bridge reserved resource")
run(call("finish",609)); run(sheet(41,"rest","short_rest"))
yes(f"(SELECT slots_remaining=2 FROM public.character_spell_slots WHERE character_id={uid(41)} AND pool_key='pact_magic' AND slot_level=2) AND (SELECT uses_remaining=2 FROM public.character_spells WHERE id={uid(641)})")
print("PASS TC2 bridge actual pact and limited-use short-rest recharge after release",flush=True)

race("pause_vs_start",call("bridge_start",605)+call("pause",605),call("bridge_start",606),"TC2 bridge reservation conflict")
yes(f"(SELECT status='draft' AND version=0 FROM public.encounters WHERE id={uid(606)})")
race("sheet_after_finish",call("finish",605),sheet(44,"slot","use"))
yes(f"(SELECT slots_remaining=2 FROM public.character_spell_slots WHERE character_id={uid(44)} AND pool_key='spellcasting' AND slot_level=1)")
race("rollback",call("bridge_start",607),call("bridge_start",608),rollback=True)
yes(f"(SELECT status='draft' AND version=0 FROM public.encounters WHERE id={uid(607)}) AND (SELECT status='active' FROM public.encounters WHERE id={uid(608)})")
yes(f"NOT EXISTS(SELECT 1 FROM public.encounter_spell_slots WHERE participant_id={uid(1607)})")
print("PASS TC2 actual bridge source-backed candidate only; signed grants, full writer graph and live timer not tested",flush=True)
