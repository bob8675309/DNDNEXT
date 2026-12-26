"""Scratch-only TC1 differential tests; no external DB, no genuine Auth."""
import concurrent.futures
import hashlib
import os
from pathlib import Path
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[2]
DB = "p13_tc1_admission_sandbox"
assert os.environ.get("TC1_DISPOSABLE_CI") == "yes"
assert os.environ.get("PGHOST") == "127.0.0.1"
assert os.environ.get("PGDATABASE") == DB
assert os.environ.get("PGUSER") == "postgres"
assert os.environ.get("PGPORT") == "5432"
assert not os.environ.get("PGSERVICE") and not os.environ.get("PGOPTIONS")
BASE = ["psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose"]
PINS = {
 "scripts/fixtures/p1_3_live_admin_stub_schema_pg16.sql": "0f1107dd8dfe5eb68353a0c87b2ae57af73728ee",
 "scripts/fixtures/p1_3_live_admin_source_pg16.sql": "ba91eae0467cea47b7bbcb221f0691d386ba5c6d",
 "scripts/fixtures/p1_3_staging_lock_race_pg16_live_source.sql": "72cefd5bd4193968e6af7e30a07ce7eadffb8bf8",
 "sql/20260727_03_live_encounter_sessions.sql": "1a985be6a3b32196cafc52d5eebaeff29a6a6c1c",
}
def blob(path):
    b = (ROOT / path).read_bytes()
    assert hashlib.sha1(f"blob {len(b)}\0".encode() + b).hexdigest() == PINS[path], path
    return b.decode("utf-8")
def run(sql, app="tc1_check", expect=None):
    p = subprocess.run(BASE, input=sql, text=True, capture_output=True, timeout=25,
                       env=dict(os.environ, PGAPPNAME=app))
    if expect is None:
        assert p.returncode == 0, (app, p.stdout, p.stderr)
    else:
        parts = (expect,) if isinstance(expect,str) else expect
        assert p.returncode != 0 and all(part in p.stderr for part in parts), (app, expect, p.stdout, p.stderr)
    return p.stdout.strip()
def value(sql):
    return run(sql)
def assert_sql(condition):
    assert value(f"SELECT coalesce(({condition}),false);") == "t", condition
def uid(n):
    return f"'00000000-0000-0000-0000-{n:012d}'::uuid"
def caller(sql, actor=900, claim="authenticated"):
    return ("SET statement_timeout='15s'; SET lock_timeout='10s'; "
            f"SET ROLE tc1_fixture_caller; SET tc1.uid='00000000-0000-0000-0000-{actor:012d}'; "
            f"SET tc1.role='{claim}'; " + sql)
def start(n):
    return f"SELECT private.tc1_fixture_start({uid(n)});"
def status(n, s):
    return f"SELECT private.tc1_fixture_status({uid(n)},'{s}');"
def snapshot(*encs):
    ids = ",".join(uid(n) for n in encs)
    return value(f"""SELECT jsonb_build_array(
      (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY id),'[]') FROM public.encounters e WHERE id IN ({ids})),
      (SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY id),'[]') FROM public.encounter_participants p WHERE encounter_id IN ({ids})),
      (SELECT coalesce(jsonb_agg(to_jsonb(l) ORDER BY id),'[]') FROM public.encounter_combat_log l WHERE encounter_id IN ({ids})));""")
def wait_until(sql, label, process=None):
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        if process is not None:
            assert process.poll() is None, f"{label}: holder exited"
        if value(sql) == "t":
            return
        time.sleep(.08)
    raise AssertionError(label)
def race(tag, first, second, expect=None, rollback=False, independent=False):
    """Hold first transaction open; verify actual blocking (or independence)."""
    name1, name2 = f"tc1_{tag}_a", f"tc1_{tag}_b"
    with tempfile.TemporaryFile(mode="w+") as output:
        p = subprocess.Popen(BASE, stdin=subprocess.PIPE, stdout=output, stderr=output,
                             text=True, env=dict(os.environ, PGAPPNAME=name1))
        pool = concurrent.futures.ThreadPoolExecutor(max_workers=1)
        try:
            p.stdin.write("BEGIN; " + caller(first) + "\n")
            p.stdin.flush()
            wait_until(f"SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE application_name='{name1}' AND state='idle in transaction');", tag, p)
            f = pool.submit(run, caller(second,actor=901), name2, expect)
            if independent:
                f.result(timeout=6)
            else:
                wait_until(f"""SELECT EXISTS(SELECT 1 FROM pg_stat_activity b
                  JOIN pg_stat_activity a ON a.application_name='{name1}'
                  WHERE b.application_name='{name2}' AND a.pid=ANY(pg_blocking_pids(b.pid)));""", tag, p)
            p.stdin.write(("ROLLBACK;" if rollback else "COMMIT;") + "\n")
            p.stdin.close()
            rc=p.wait(timeout=10)
            output.seek(0)
            assert rc==0, (tag,output.read())
            f.result(timeout=20)
        finally:
            if p.poll() is None:
                p.kill()
                p.wait(timeout=5)
            pool.shutdown(wait=True)
    print("PASS TC1",tag,flush=True)

assert value("SELECT current_database();")==DB
assert value("SELECT to_regclass('public.encounters') IS NULL;")=="t"
for path in PINS:
    blob(path)
print("PASS TC1 four source pins",flush=True)
run(blob("scripts/fixtures/p1_3_live_admin_stub_schema_pg16.sql"))
run(blob("scripts/fixtures/p1_3_live_admin_source_pg16.sql"))
# Exact original roster bodies, not a rewrite: add missing reduced-schema columns only.
run("""ALTER TABLE public.characters ADD COLUMN visual_asset_id uuid;
ALTER TABLE public.encounter_participants ADD COLUMN controller_user_id uuid,
 ADD COLUMN sprite_asset_id uuid, ADD COLUMN state jsonb DEFAULT '{}'::jsonb,
 ADD COLUMN is_hidden boolean DEFAULT false;""")
source=blob("sql/20260727_03_live_encounter_sessions.sql")
for fn in ("admin_add_encounter_participant_v1","admin_remove_encounter_participant_v1"):
    start_at=source.index("create or replace function public."+fn)
    end_at=source.index("$function$;",source.index("as $function$",start_at))+len("$function$;")
    run(source[start_at:end_at])
run(blob("scripts/fixtures/p1_3_staging_lock_race_pg16_live_source.sql"))
# Baseline RED is intentionally required: actual historical Start and Resume.
run(f"SELECT public.admin_start_encounter_v1({uid(101)}); SELECT public.admin_start_encounter_v1({uid(102)}); SELECT public.admin_set_encounter_status_v1({uid(103)},'active');")
assert_sql(f"(SELECT count(*) FROM public.encounters WHERE id IN ({uid(101)},{uid(102)},{uid(103)}) AND status='active')=3")
baseline=snapshot(101,102,103)
print("PASS TC1 original unsafe overlap witness (not fixed source)",flush=True)

run("SET tc1.disposable='yes';\n"+(ROOT/"scripts/fixtures/tc1_admission_candidate.sql").read_text())
# More reduced fixture rows. Opposite insertion orders, distinct hexes; NULL tokens.
run("""INSERT INTO public.characters SELECT public.fixture_uuid(i),'Additional fixture '||i,NULL FROM generate_series(10,30) i;
INSERT INTO public.encounters(id,map_id,status)
 SELECT public.fixture_uuid(e),public.fixture_uuid(1),s FROM (VALUES
 (301,'draft'),(302,'paused'),(311,'draft'),(312,'draft'),(321,'draft'),(322,'draft'),
 (331,'draft'),(332,'draft'),(341,'draft'),(342,'draft'),(351,'draft'),(352,'draft'),
 (361,'draft'),(362,'draft'),(371,'draft'),(372,'draft'),(381,'draft'),(383,'draft'),
 (391,'draft'),(392,'draft'),(401,'draft'),(402,'draft')) v(e,s);
INSERT INTO public.encounter_participants(id,encounter_id,character_id,display_name,initiative,q,r)
 SELECT public.fixture_uuid(p),public.fixture_uuid(e),CASE WHEN c IS NULL THEN NULL ELSE public.fixture_uuid(c) END,'Fixture '||p,10,q,0
 FROM (VALUES (1301,301,10,0),(1302,302,10,0),
 (1311,311,11,0),(1312,312,12,0),(1313,311,12,1),(1314,312,11,1),
 (1321,321,13,0),(1322,322,13,0),(1331,331,14,0),(1332,332,15,0),
 (1341,341,NULL,0),(1342,342,NULL,0),(1351,351,16,0),(1352,352,16,0),
 (1361,361,17,0),(1362,362,17,0),(1371,371,18,0),(1372,372,18,0),
 (1381,381,19,0),(1383,383,19,0),(1391,391,20,0),(1392,392,21,0),
 (1401,401,1,0),(1402,402,22,0)) v(p,e,c,q);""")
def deny(sql, code, *ids, actor=900, claim="authenticated"):
    prior=snapshot(*ids)
    run(caller(sql,actor,claim),expect=code)
    assert snapshot(*ids)==prior, (sql,"state changed")
# Start vs Resume and sorted locks despite differing roster insertion order.
s=snapshot(302)
race("start_resume", start(301), status(302,"active"),"23505")
assert snapshot(302)==s
assert_sql(f"(SELECT status='active' AND version=1 FROM public.encounters WHERE id={uid(301)}) AND (SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id={uid(301)})=1")
s=snapshot(312)
race("multi_character",start(311),start(312),"23505")
assert snapshot(312)==s
# A first successful admission rolls back while contender waits; contender wins.
s=snapshot(321)
race("rollback_retry",start(321),start(322),rollback=True)
assert snapshot(321)==s
assert_sql(f"(SELECT status='active' FROM public.encounters WHERE id={uid(322)})")
race("independent",start(331),start(332),independent=True)
race("null_tokens",start(341),start(342),independent=True)
assert_sql(f"(SELECT count(*) FROM public.encounters WHERE id IN ({uid(331)},{uid(332)},{uid(341)},{uid(342)}) AND status='active' AND version=1)=4")
# Paused is non-active under scoped TC1; no new reservation semantics.
run(caller(start(351)))
run(caller(status(351,"paused")))
run(caller(start(352)))
deny(status(351,"active"),"23505",351,352)
run(caller(status(352,"resolved")))
run(caller(status(351,"active")))
assert_sql(f"(SELECT status='active' AND version=3 FROM public.encounters WHERE id={uid(351)})")
# Direct Start/Resume, staging source bypass, and table writes cannot be called by fixture role.
deny(f"SELECT public.admin_start_encounter_v1({uid(361)});","42501",361)
deny(f"SELECT public.admin_set_encounter_status_v1({uid(361)},'active');","42501",361)
deny(f"UPDATE public.encounters SET status='active' WHERE id={uid(361)};","42501",361)
deny(f"SELECT public.admin_remove_encounter_participant_v1({uid(1361)});","42501",361)
deny(f"SELECT private.tc1_fixture_admission({uid(361)},true);","42501",361)
# Same-encounter Start vs staging/remove uses the same E prefix.
race("start_stage",start(361),f"SELECT private.tc1_fixture_stage({uid(1361)},1,0,10);",("P0001","Staging changes are locked"))
race("start_remove",start(371),f"SELECT private.tc1_fixture_remove({uid(1371)});",("P0001","Participants cannot be removed"))
assert_sql(f"(SELECT q=0 AND initiative=10 AND action_available FROM public.encounter_participants WHERE id={uid(1361)}) AND (SELECT count(*) FROM public.encounter_participants WHERE id={uid(1371)})=1 AND (SELECT count(*) FROM public.encounters WHERE id IN ({uid(361)},{uid(371)}) AND status='active' AND version=1)=2 AND (SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id IN ({uid(361)},{uid(371)}))=2")
deny(f"SELECT private.tc1_fixture_add({uid(371)},{uid(23)},1,0);",("P0001","Participants can only be staged"),371)
# Staged roster changes serialize before Start; original Start observes the current roster.
run(caller(start(381)))
s=snapshot(383)
deny(start(383),"23505",383)
assert snapshot(383)==s
race("add_then_start",f"SELECT private.tc1_fixture_add({uid(392)},{uid(19)},1,0);",start(392),"23505")
assert_sql(f"(SELECT status='draft' AND version=1 FROM public.encounters WHERE id={uid(392)}) AND (SELECT count(*) FROM public.encounter_participants WHERE encounter_id={uid(392)})=2 AND (SELECT count(*) FROM public.encounter_combat_log WHERE encounter_id={uid(392)})=0")
# Existing stage membership API accepts staged add/remove and retains original version effects.
added=run(caller(f"SELECT private.tc1_fixture_add({uid(391)},{uid(23)},1,0);"))
assert_sql(f"(SELECT count(*) FROM public.encounter_participants WHERE encounter_id={uid(391)})=2")
run(caller(f"SELECT private.tc1_fixture_remove('{added}'::uuid);"))
assert_sql(f"(SELECT count(*) FROM public.encounter_participants WHERE encounter_id={uid(391)})=1 AND (SELECT version=2 FROM public.encounters WHERE id={uid(391)})")
deny(start(391),"42501",391,actor=902)
deny(start(391),"42501",391,claim="service_role")
run("DELETE FROM private.tc1_fixture_admins WHERE id="+uid(901)+";")
deny(start(391),"42501",391,actor=901)
deny("BEGIN ISOLATION LEVEL REPEATABLE READ; "+start(391),"25001",391)
# Original validation remains authoritative and rolls back.
run(f"UPDATE public.encounter_participants SET initiative=NULL WHERE id={uid(1391)};")
deny(start(391),("P0001","Every non-defeated participant needs initiative"),391)
# Existing historical overlaps are not auto-removed; new admission conflicts.
deny(start(401),"23505",401)
assert snapshot(101,102,103)==baseline
print("PASS TC1 ACL, mock revocation, lifecycle, exact rollback, historical overlap preservation",flush=True)
# All newly admitted canonical participants obey TC1; baseline excluded explicitly.
assert_sql(f"""NOT EXISTS(SELECT p.character_id FROM public.encounter_participants p
 JOIN public.encounters e ON e.id=p.encounter_id
 WHERE e.status='active' AND p.character_id IS NOT NULL AND e.id NOT IN ({uid(101)},{uid(102)},{uid(103)})
 AND EXISTS (SELECT 1 FROM public.encounter_participants q JOIN public.encounters f ON f.id=q.encounter_id WHERE q.character_id=p.character_id AND f.status='active' AND f.id<>e.id))""")
print("PASS TC1 disposable differential candidate; real JWT, all-writer lock order and production not tested",flush=True)
