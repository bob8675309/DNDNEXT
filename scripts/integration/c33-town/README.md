# Town disposable candidate

Use Node 22+, Docker Desktop Linux containers and Python 3.10+. No migration.
Run candidate.mjs with a fresh output directory from the integration checkout.
The two files are for scratch review only. The parent must eventually supply
reviewedBinding from a trusted attempt reader. No parent supplies it today.
Both completion paths reject absent bindings. Independently check manager
visibility, confirmation wording and the server contract before mounting.

For synthetic authority only, create a new empty Supabase CLI 2.120.0 project
with project_id c33town, PG17, email confirmation off, API port 54321.
Start in a clean isolated environment. From its directory run
node /absolute/path/to/signed.mjs /absolute/path/to/supabase
then run supabase stop --no-backup on this disposable project only, even on failure.
The test requires empty auth.users. Never use a shared stack. The d20 and
one override per attempt are fixture assumptions. No tariff, role or payer
fixture is a real grant. Do not install authority.sql on the private clone.

Run clone.py only on the owner PC. Supply the running verified inspection
container, cleanly stopped schema-only original and database name, in order.
Requires an unused named data volume, local postgres socket login on 5432,
same data layout and a compatible postgres executable on the working image.
No campaign or ACL backup. A separate temporary volume receives a cold copy.
The script compares installed definitions in memory and leaves a successful
copy offline for local work. Failure cleanup is best effort. Keep the local
scratch name. After testing, remove only that generated container and volume.

## Owner-local adapter

The owner completed clone.py at 61bbf7dd. Keep the working clone and originals.
Run readiness.py with C33_SCRATCH set to the disposable name. It emits counts
and booleans only. Column matches and HTTP reachability do not certify semantics.
For transport testing only run python -B smoke.py on the separate synthetic
CLI project after signed.mjs and before stopping it. Never use a private archive
with that CLI project.

adapter.py uses Docker exec, Unix socket /tmp and in-container loopback HTTP
on ports 9999 and 3000. It needs curl, a local GoTrue signup/password service
and matching PostgREST verifier, no port publication, and a synthetic-only
database. The offline clone does not provide these services automatically.
No bearer is written to argv. Keep service logs private.

### Missing local bindings

These are proposed fixture interfaces. They are absent from the public source.
Review privately against the original functions before running settlement.py.
Do not grant the fixture controller to any API role. It must be outside exposed
schemas and run only from the local psql session. No simulated completion.

* town_lab.control(jsonb) returns JSON. ready must validate the pinned original
  execution path, absence of campaign rows, current permissions, tariff and
  signed service isolation. actors binds synthetic manager, owner and foreign UUIDs.
* seed(case) starts each named scenario in settlement.py with a real immutable
  attempt, returning plan, attempt, expected denial SQLSTATE and reasons keyed
  by SQLSTATE. Revocation must occur after manager sign-in. Use a real AFTER
  trigger raising P3399 only after checking the debit, inputs, reserved output
  and receipt in the same transaction. Success terms include fee, units,
  target, crafter and item (owner_type, item_id, card_payload). duplicate_code
  may specify P0001 only with its exact local reason.
* observe(plan) reads balance, units, outputs as [id, owner] pairs, receipts and
  transfers directly. presence(present) changes the synthetic location.
  clear(case) restores the scenario. restore removes actors, grants and auth
  fixtures. The snapshot compares all public/private/town_lab table rows and
  selected catalogs, excluding auth internals, sequences and service state.
* Existing complete_craft_plan_v1 takes p_plan_id and p_attempt_id. Local
  completion and c33_reserved_output(p_plan_id) must agree on the receipt
  including plan, attempt, output, custodian and status. Foreign lookup must
  return null. c33_collect_reserved(p_plan_id) transfers that output and returns
  its UUID or already_collected on replay. Reconcile real response shapes locally.
  No helper is allowed to mint another item or report fabricated success.

Only after private review and service setup, use python -B settlement.py
--reviewed-local from this folder. The flag does not certify review.
Never publish local SQL, response bodies or raw snapshot data.
