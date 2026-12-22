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

settlement.py takes a trusted owner-local Python adapter path. The adapter is
missing. Review its code locally before execution. It must expose lab as used
in the driver, enforce isolated original identities, use real GoTrue sign-ins
and PostgREST, and implement fixture control through a separate local connection.
Use a disposable network namespace with loopback only. Never forward tokens
or error payloads. Snapshot selected rows, roles, grants, triggers and functions.
P3399 is a proposed test trigger signal only after consumption, debit, output
and receipt are all visible. The adapter must validate case-specific reasons
and normalize retries via authoritative readback, including duplicate rejection.
Driver comparisons describe test projections, not required wire formats.
Local review must still verify actor audit and overrides, effective grants,
roll and DC binding, actual tariff and payer, custody and location checks,
independent reads, cleanup and teardown. No private execution claimed.
