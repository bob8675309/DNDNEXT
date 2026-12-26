# TC1 source-backed activation and staged roster admission — 2026-12-26

Research only. Baseline main d58a3e155fd5abf5c01d8b80da7ef45f08879f3a; canonical reconciliation 5793f41c2b302c4083ac343727ea633531f74a5b. [Owner decisions](../archive/p1_3_source_evidence_2026-11-07/TACTICAL_ENCOUNTER_OWNER_DECISIONS.md) approve TC1 Option A, R1 and R2 as product design, not production SQL. This package exercises historical source, not the live database.

## Why this differs from the original model

The existing p1_3 option A PG16 model and test-only trigger already demonstrate an admission principle. Exact Start/Status snapshots show Start locks E, mutates P, then commits E and log; paused-to-active Status does not execute Start. Exact historical roster Add takes E and only stages; Remove/Staging takes P before E, causing the previously observed Start/Staging deadlock. The July checked-in Add/Remove functions prohibit active membership mutation. No evidence warrants inventing an active add/remove feature.

This disposable private wrapper retains the original four pinned source files and executes exact Start, Status, Add, Remove and Staging functions. It uses a reduced fixture schema with added columns for original roster calls. No original files, migrations or gameplay routes are modified. Fixture-only authorization is an explicit admin row and SQL claim GUCs; these are spoofable by a SQL client and are **not signed Auth evidence**. The fixture caller cannot call unwrapped originals or directly mutate tables, but the bootstrap superuser remains trusted and can bypass fixture restrictions.

### Candidate ordering, deliberately limited

- Current mock admin row SHARE -> encounter E -> sorted non-null canonical C rows -> original Start's P writes; a separate READ COMMITTED statement rechecks overlapping active encounters after lock waits. Higher isolation levels are explicitly refused by this candidate; this is not proposed product isolation policy.
- Status changes use the same admission prefix. Staged overlap is allowed; this proves active-only scope and prevents resume into a conflicting active encounter. The separate reservation policy for paused encounters is not decided here. Existing historical violations are preserved, not silently repaired.
- Add delegates original E-first path; Remove/Staging discover E, lock E, recheck P membership, then call old function. Original active-roster denial remains. Legacy bypass and direct table writes are denied only for the synthetic fixture caller. Unreviewed writers, triggers and service/maintenance capabilities are not converted.
- Cross-encounter resource lock graph is unresolved. This prefix does not replace the existing E/P/L/W/X/S/C and permission graph. C-first other paths, effect triggers, slot bridge, resource refresh, FK locks, rest and legacy commands could still form cycles. Do not mix-install this candidate with those paths.

## Acceptance requirements (not results until exact-head CI)

Both PG16 and PG17: original unsafe overlap must reproduce; deterministic two-session actual blocking via pg_blocking_pids; Start vs Resume; opposite-order multi-character sets; aborted first transaction and second success; independent and NULL-character encounters; pause/release/resume admission conflict; Start vs Staging/Remove; staged Add vs Start; original active add/remove denial; mock foreign/service/revoked denial; direct and original API bypass denial; exact selected row restoration under rejection; historical overlap remains unchanged. No new overlap even with baseline characters. No sequence rollback claim. Drop disposable DB and mock role. Prior signed/PG16 reaction, legacy replay and original source preservation tests are untouched.

## Remaining command-envelope gate

No request ledger or typed intent is added: old Start/Status lacks a request ID; repeated active/Status does not become idempotent merely through admission locks. R1/R2 must bind canonical command type/version, encounter, actor, requester, targets/ordered path, source/version, slot/turn/window and relevant server validation; completed exact current-authorized replay only; pending, untyped, foreign, changed or revoked result fails closed. Avoid testing against hosted SQL. Full-source all-writer graph, current public RPC/ACL/RLS parity including genuine JWTs, active membership/character deletion/cascade and service maintenance review, mixed resource/permission races, independent recovery and separate owner approval are mandatory before any release.

**Next task:** inspect exact-head matrix logs and original scope controls, then build the coordinated writer/typed command envelope with original core action and reaction baselines, not an individual spell adapter.
