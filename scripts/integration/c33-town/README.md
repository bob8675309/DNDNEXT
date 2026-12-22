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

## Owner-local signed probe

Use Docker Desktop Linux containers with ghcr.io/supabase/gotrue:v2.197.0
and ghcr.io/supabase/postgrest:v16.4 cached. Set C33_SCRATCH to the approved
writable clone. Close other sessions to dndnext_schema_lab. Run
`py -3 -B scripts/integration/c33-town/isolated.py` from the checkout.

The script uses CREATE DATABASE TEMPLATE with a random temporary name.
It copies the two service binaries and Auth migrations from stopped image
containers into a private temporary directory in the scratch container.
It uses the existing /tmp socket, postgres local login, supabase_auth_admin
and authenticator, fresh signing material and network-none loopback.
It checks independent GoTrue sessions through auth.uid(), stops the services,
drops the temporary database and removes temporary files. No Docker network,
port mapping or existing Supabase services are needed. A STOP or interruption
requires local inspection of cleanup. Keep logs and paths private.

## Qualified private work still required

Only after review run `py -3 -B scripts/integration/c33-town/settlement.py --reviewed-local PRIVATE_FILE`
where PRIVATE_FILE is a vetted local SQL file outside Git. It executes as
postgres in a new temporary database after custody.sql, before control.sql.
No psql metacommands. Never pass unreviewed code. The following are proposed
local interfaces, not verified production permissions or prices.

* Implement town_custody.lock_interaction(actor,plan,target,crafter) returning
  boolean under locks for current permission, presence and actual interaction.
  Verify the character owner_type, owner_id and user_id mapping against real
  constraints and RLS. Self-crafting and alternative pickup remain held.
* Bind the original dispatcher and both private executors locally. Require a
  trusted immutable attempt, current scoped manager permission, audited overrides,
  server tariff, payer authorization and canonical input locks. Insert the receipt
  inside that transaction with the already reserved physical output. Return the
  receipt shape from custody.sql. No client or controller can stand in for this.
* Supply schema town_lab and the typed hooks called by control.sql. validate_bindings()
  must reject any non-synthetic data, missing grants or wrong executor. bind_actors(jsonb)
  uses signed ids. seed_case(text) returns JSONB plan, attempt, denial, reasons
  keyed by SQLSTATE, and for success fee, units, crafter, target and item
  (owner_type, item_id, card_payload). Revoke after sign-in. For late_failure
  raise P3399 only after observing debit, consumption, output and receipt.
  payer_balance(uuid), material_units(uuid) and physical_outputs(uuid) must read
  real rows by plan including duplicates. Return outputs as JSON id/owner pairs.
  set_presence(boolean), clear_case(text) and restore_actors() restore fixtures
  including auth users. Private cleanup may truncate only the two new custody
  tables together in this dedicated empty-baseline database. No API grants.
* Test private changes locally before accepting the driver. Snapshots compare
  application tables and selected catalogs. Auth internals, sequence state
  and service metadata are discarded with the temporary database.

custody_test.py is for a separate synthetic PG17 installation with empty public
schema only. It refuses a database with inventory_items. Never run it on the lab.
