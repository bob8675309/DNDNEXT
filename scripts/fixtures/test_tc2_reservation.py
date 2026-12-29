"""Disposable PG16/17 lifecycle/resource research, not a production acceptance test."""
import concurrent.futures
import hashlib
import os
from pathlib import Path
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[2]
DB = "p13_tc2_reservation_sandbox"
PINS = {
    "scripts/fixtures/p1_3_live_admin_stub_schema_pg16.sql": "0f1107dd8dfe5eb68353a0c87b2ae57af73728ee",
    "scripts/fixtures/p1_3_live_admin_source_pg16.sql": "ba91eae0467cea47b7bbcb221f0691d386ba5c6d",
    "scripts/fixtures/tc1_admission_candidate.sql": "dbabf8049b63545bddcf4bdc893a5ec1107cbe03",
    "scripts/fixtures/test_tc1_admission.py": "e7454fa51a71d4bab8b28f19dc53752817e83b09",
    "scripts/fixtures/tc2_paused_reservation_policy.mjs": "5a7f8fb02c4b9ba2290309ae33e7250d5b8e119e",
    "scripts/fixtures/tc2_turn_timer_policy.mjs": "eafc23bbc897972b529bd4f0c4d2ad5d74c326ac",
    "sql/20260727_04_authoritative_encounter_turn_movement.sql": "26307f721a53bd569cacc9f3479a2f771e15e611",
    "sql/20260730_08_tactical_durable_encounter_start.sql": "f2eca3616070b82e758e039371bed55dfcc8ace0",
    "sql/20260730_09_tactical_encounter_lifecycle_guard.sql": "19195851371f5d32758924e6272a6aeab27af700",
    "sql/20260802_06_character_resource_active_encounter_lock.sql": "be7844fe16b14b73f4fb03f68069f9eb0af3dbf8",
}
# Explicit sandbox guard even under python -O. Fixed host/database/user/port.
if any(os.environ.get(k) != v for k, v in {
    "TC2_DISPOSABLE_CI": "yes", "PGHOST": "127.0.0.1", "PGPORT": "5432",
    "PGUSER": "postgres", "PGDATABASE": DB,
}.items()) or any(os.environ.get(k) for k in ("PGSERVICE", "PGSERVICEFILE", "PGHOSTADDR", "PGOPTIONS")):
    raise SystemExit("TC2 disposable local CI required")
BASE = ["psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
        "-h", "127.0.0.1", "-p", "5432", "-U", "postgres", "-d", DB]

def blob(path):
    b = (ROOT / path).read_bytes()
    assert hashlib.sha1(f"blob {len(b)}\0".encode() + b).hexdigest() == PINS[path], path
    return b.decode("utf-8")

def run(sql, app="tc2_check", reject=None):
    result = subprocess.run(BASE, input="SET statement_timeout='15s'; SET lock_timeout='10s';\n"+sql,
                            text=True, capture_output=True, timeout=25,
                            env=dict(os.environ, PGAPPNAME=app))
    if reject is None:
        assert result.returncode == 0, (app, result.stdout, result.stderr)
    else:
        assert result.returncode != 0 and reject in result.stderr, (app, result.stdout, result.stderr, reject)
    return result.stdout.strip()

def yes(query):
    assert run(f"SELECT coalesce(({query}),false);") == "t", query

def uid(n):
    return f"'00000000-0000-0000-0000-{n:012d}'::uuid"

def call(kind, *args):
    return f"SELECT private.tc2_{kind}({','.join(uid(arg) if isinstance(arg,int) else repr(arg) for arg in args)});"

def snapshot():
    # Compare relevant row state, not sequence allocation or clock side effects.
    tables = ("public.encounters", "public.encounter_participants", "public.encounter_combat_log",
              "private.tc2_resources", "private.tc2_tactical")
    return run("SELECT jsonb_build_array("+",".join(
        f"(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]') FROM {t} t)"
        for t in tables)+");")

def denied(sql, reason):
    before = snapshot()
    run(sql, reject=reason)
    assert snapshot() == before, (sql, "rejected operation changed rows")

def wait_for(query, holder):
    end = time.monotonic()+8
    while time.monotonic()<end:
        if holder.poll() is not None:
            raise AssertionError("holding process exited")
        if run(query)=="t":
            return
        time.sleep(.08)
    raise AssertionError("expected SQL blocking boundary was not observed")

def race(tag, first, second, reject=None, rollback=False):
    a,b="tc2_"+tag+"_a","tc2_"+tag+"_b"
    with tempfile.TemporaryFile(mode="w+") as output:
        holder=subprocess.Popen(BASE, stdin=subprocess.PIPE, stdout=output, stderr=output, text=True,
                                env=dict(os.environ,PGAPPNAME=a))
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
            try:
                holder.stdin.write("BEGIN; SET statement_timeout='15s'; "+first+"\n")
                holder.stdin.flush()
                wait_for(f"SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE application_name='{a}' AND state='idle in transaction');",holder)
                contender=pool.submit(run, second, b, reject)
                wait_for(f"""SELECT EXISTS(SELECT 1 FROM pg_stat_activity b JOIN pg_stat_activity a
                  ON a.application_name='{a}' WHERE b.application_name='{b}' AND a.pid=ANY(pg_blocking_pids(b.pid)));""",holder)
                holder.stdin.write(("ROLLBACK;" if rollback else "COMMIT;")+"\n")
                holder.stdin.close()
                code=holder.wait(timeout=10)
                output.seek(0)
                assert code==0,(tag,output.read())
                contender.result(timeout=20)
            finally:
                if holder.poll() is None:
                    holder.kill()
                    holder.wait(timeout=5)
    print("PASS TC2 verified blocking",tag,flush=True)

if run("SELECT current_database();") != DB or run("SELECT to_regclass('public.encounters') IS NULL;") != "t":
    raise SystemExit("TC2 scratch DB must be fresh")
for path in PINS:
    blob(path)
print("PASS TC2 ten preserved source pins",flush=True)
run(blob("scripts/fixtures/p1_3_live_admin_stub_schema_pg16.sql"))
run(blob("scripts/fixtures/p1_3_live_admin_source_pg16.sql"))
run("SET tc2.disposable='yes';\n"+(ROOT/"scripts/fixtures/tc2_reservation_candidate.sql").read_text())
run("""INSERT INTO public.characters SELECT public.fixture_uuid(i),'TC2 synthetic '||i FROM generate_series(20,31) i;
INSERT INTO private.tc2_resources(character_id,slots,uses)
 SELECT public.fixture_uuid(i),3,2 FROM generate_series(20,31) i;
INSERT INTO public.encounters(id,map_id,status)
 SELECT public.fixture_uuid(i),public.fixture_uuid(1),'draft' FROM generate_series(501,511) i;
INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,initiative,q,r)
 SELECT public.fixture_uuid(p),public.fixture_uuid(e),public.fixture_uuid(c),'TC2 actor '||p,i,q,0
 FROM (VALUES (1501,501,20,30,0),(1601,501,21,20,1),(1701,501,22,10,2),
 (1502,502,20,10,0),(1503,503,21,10,0),(1504,504,23,10,0),
 (1505,505,24,30,0),(1605,505,25,20,1),
 (1506,506,26,10,0),(1507,507,26,10,0),
 (1508,508,27,10,0),(1509,509,27,10,0),(1510,510,28,10,0),
 (1511,511,29,30,0),(1611,511,30,20,1),(1711,511,31,10,2)) v(p,e,c,i,q);""")

run(call("start",501))
yes(f"(SELECT status='active' AND round=1 AND active_participant_id={uid(1501)} FROM public.encounters WHERE id={uid(501)})")
run(call("tactical_spend",501,1501))
yes(f"(SELECT slots=2 FROM private.tc2_resources WHERE character_id={uid(20)}) AND (SELECT slots=2 FROM private.tc2_tactical WHERE participant_id={uid(1501)})")
for kind in ("spend","restore","use","rest"):
    denied(call("sheet",20,kind),"TC2 reserved resource")
denied(call("remove",501,1501),"TC2 paused without pending reaction required")
run(call("pause",501))
for kind in ("spend","restore","use","rest"):
    denied(call("sheet",20,kind),"TC2 reserved resource")
denied(call("tactical_spend",501,1501),"TC2 active turn required")
denied(call("start",502),"TC2 reservation conflict")
denied(call("start",503),"TC2 reservation conflict")
# Mark formerly spent action in synthetic data; no actual turn/effect engine.
run(f"UPDATE public.encounter_participants SET action_available=false,movement_spent_ft=10 WHERE id={uid(1701)};")
run(call("remove",501,1601))
yes(f"(SELECT active_participant_id={uid(1501)} AND round=1 AND status='paused' FROM public.encounters WHERE id={uid(501)})")
run(call("sheet",21,"use"))
run(call("start",503))
denied(call("sheet",22,"rest"),"TC2 reserved resource")
denied(call("start",502),"TC2 reservation conflict")
run(call("remove",501,1501))
yes(f"(SELECT active_participant_id IS NULL AND tc2_next_id={uid(1701)} AND tc2_next_round=1 AND status='paused' FROM public.encounters WHERE id={uid(501)})")
yes(f"(SELECT slots=2 FROM private.tc2_resources WHERE character_id={uid(20)}) AND (SELECT slots=2 FROM private.tc2_tactical WHERE participant_id={uid(1501)})")
denied(call("remove",501,1501),"TC2 participant missing")
run(call("sheet",20,"rest"))
run(call("start",502))
run(call("resume",501))
yes(f"(SELECT active_participant_id={uid(1701)} AND turn_index=1 AND round=1 AND status='active' FROM public.encounters WHERE id={uid(501)})")
yes(f"(SELECT NOT action_available AND movement_spent_ft=10 FROM public.encounter_participants WHERE id={uid(1701)})")
yes(f"(SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id={uid(501)} AND event_type='encounter_started')=1")
run(call("finish",501))
run(call("sheet",22,"rest"))
print("PASS TC2 pause, resource parity, explicit releases, continuation and retained history",flush=True)

run(call("start",504)); run(call("pause",504)); run(call("remove",504,1504))
denied(call("resume",504),"TC2 GM resolution required")
yes(f"(SELECT status='paused' AND tc2_resolution AND active_participant_id IS NULL FROM public.encounters WHERE id={uid(504)})")
run(call("sheet",23,"rest"))
run(call("finish",504))

run(call("start",505))
# Trust fixture setup to represent the last initiative turn in round four.
run(f"UPDATE public.encounters SET active_participant_id={uid(1605)},round=4,turn_index=1 WHERE id={uid(505)};")
run(call("pause",505))
run(f"UPDATE public.encounters SET tc2_reaction_pending=true WHERE id={uid(505)};")
denied(call("remove",505,1605),"TC2 paused without pending reaction required")
run(f"UPDATE public.encounters SET tc2_reaction_pending=false WHERE id={uid(505)};")
run(call("remove",505,1605))
yes(f"(SELECT tc2_next_id={uid(1505)} AND tc2_next_round=5 AND tc2_next_index=0 AND round=4 FROM public.encounters WHERE id={uid(505)})")
run(f"UPDATE public.encounter_participants SET is_defeated=true WHERE id={uid(1505)};")
denied(call("resume",505),"TC2 continuation invalid")
run(f"UPDATE public.encounter_participants SET is_defeated=false WHERE id={uid(1505)};")
run(f"UPDATE private.tc2_tactical SET slots=2 WHERE participant_id={uid(1505)};")
denied(call("resume",505),"TC2 resource mismatch")
run(f"UPDATE private.tc2_tactical SET slots=3 WHERE participant_id={uid(1505)};")
run(call("resume",505))
yes(f"(SELECT round=5 AND turn_index=0 AND status='active' FROM public.encounters WHERE id={uid(505)})")
print("PASS TC2 no eligible, reaction hold, wrap and atomic revalidation",flush=True)

run(call("start",511))
run(f"UPDATE public.encounters SET active_participant_id={uid(1611)},round=3,turn_index=1 WHERE id={uid(511)};")
run(call("pause",511)); run(call("remove",511,1611)); run(call("remove",511,1711))
yes(f"(SELECT tc2_next_id={uid(1511)} AND tc2_next_round=4 AND round=3 FROM public.encounters WHERE id={uid(511)})")
run(call("resume",511))
yes(f"(SELECT round=4 AND turn_index=0 AND active_participant_id={uid(1511)} FROM public.encounters WHERE id={uid(511)})")
print("PASS TC2 successive deferred removals wrap once",flush=True)

race("paused_reservation",call("start",506)+call("pause",506),call("start",507),"TC2 reservation conflict")
yes(f"(SELECT status='draft' AND version=0 FROM public.encounters WHERE id={uid(507)})")
yes(f"NOT EXISTS(SELECT 1 FROM private.tc2_tactical WHERE participant_id={uid(1507)})")
race("sheet_waits_for_release",call("finish",506),call("sheet",26,"rest"))
yes(f"(SELECT rests=1 FROM private.tc2_resources WHERE character_id={uid(26)})")
race("rollback",call("start",508),call("start",509),rollback=True)
yes(f"(SELECT status='draft' AND version=0 FROM public.encounters WHERE id={uid(508)}) AND (SELECT status='active' FROM public.encounters WHERE id={uid(509)})")
yes(f"NOT EXISTS(SELECT 1 FROM private.tc2_tactical WHERE participant_id={uid(1508)})")
run(call("start",510)); run(call("tactical_spend",510,1510)); run(call("pause",510)); run(call("resume",510))
yes(f"(SELECT slots=2 FROM private.tc2_resources WHERE character_id={uid(28)}) AND (SELECT slots=2 FROM private.tc2_tactical WHERE participant_id={uid(1510)})")
yes("""NOT EXISTS(SELECT p.character_id FROM public.encounter_participants p
 JOIN public.encounters e ON e.id=p.encounter_id WHERE e.id>=public.fixture_uuid(501)
 AND e.status IN ('active','paused') AND NOT p.tc2_removed AND p.character_id IS NOT NULL
 GROUP BY p.character_id HAVING count(*)>1)""")
print("PASS TC2 isolated PG candidate; real resource bridge, signed permissions, live timer and production not tested",flush=True)
