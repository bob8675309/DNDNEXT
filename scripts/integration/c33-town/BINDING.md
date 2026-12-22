# Owner-local Town binding review

Authentication is closed at 638111a1. No standalone probe required.
Run prepare_review.py with a fresh absolute directory under private, unsynced
LOCALAPPDATA outside Git on the owner workstation. It reads only the three
routine definitions and metadata from the isolated scratch and copies public
review references. Keep the entire directory local, including originals,
notes, patches, logs and candidate. Never paste those files into chat.
Use an offline editor. Remove private working copies per owner retention rules.

## Qualified PostgreSQL reviewer assignment

Review ORIGINALS.local.txt locally as JSON. Check the dispatcher against
sql/20260617_01_enchanting_completion_v1.sql lines 361–389. The original
Admin/service gate alone cannot establish the requested scoped permissions.
Preserve the discipline dispatch and both exact recovered bodies as the
baseline. Document every necessary local delta in a private diff. No stubs,
second engine, service-token test or public executor grants.

Write candidate.sql only here. Retain the UNREVIEWED stop until a human has
reviewed the complete file, original diff, privileges, triggers and fixtures.
The driver compares the three installed definitions, owners and ACLs to the
review copy before installation. This detects drift, not human approval.
SQL runs as postgres in the disposable database. Require a transaction,
current_database() matching ^town_[0-9a-f]{16}$ and empty listen_addresses.
No client commands, external I/O, role/cluster changes, cross-database access,
RLS changes or expanded permissions. Pin search paths and qualify objects.
Keep all hooks inaccessible to API roles from creation. Install order is
custody.sql, local candidate, control.sql. Review these boundaries locally.

1. Trace real plan, recipe revision/DC, actor, target, campaign scope and
   crafting_attempts. Bind a single immutable server roll before settlement.
   Lock and recheck current Admin/GM/DM scope before replay or execution.
   Require an authorized override path with actor, scope, attempt, time,
   reason and before/after audit. Reject client results and changed terms.
2. Resolve actual character currency and configured tariff in exact units.
   Distinguish explicit zero from missing configuration. Default to commissioning
   character. Lock charge-specific consent for another payer. No wallet fallback.
   Validate transfer-first ownership and aggregate locked quantities. Preserve
   executor calculations and matching-attempt checks. Debit once on successful
   completion only. Do not infer consequences for a legitimately failed roll.
3. Bind output at original insertion to reserved crafter custody. In that
   transaction consume, charge, create one physical output and insert the
   immutable town_custody.receipt. Return the reservation shape from custody.sql
   using authorized manager context (commissioner-only reader stays restricted).
   Reject alternate paths that could spend, equip or mint reserved goods.
   Implement town_custody.lock_interaction(uuid,uuid,uuid,uuid) returning boolean
   for current actor, plan, target and crafter under real location, interaction
   and ownership locks. Verify owner_type, owner_id and user_id mapping.
   Transfer the same id once. Stop on any unresolved source or permission.
4. Implement private town_lab hooks per README.md and control.sql.txt.
   validate_bindings() must check actual routes, grants, constraints, synthetic
   baseline and fault placement. Seed through trusted roll and override paths,
   never insert an asserted successful result. Seed each listed denial with
   the exact expected SQLSTATE and message map. Include pre-completion
   revocation, stale tariff, wrong scope and forged roll. Fault both routes
   with P3399 only after observing all four writes. Keep fixture functions
   separate from execution authority. Clear each case and restore actors.
5. Success fixtures use the following matrix. Include payer UUID, exact
   expected fee and material units, item and 42501 revocation reason.
   Verify unchanged nonpayer balances and account wallets in the local observer.

| Case | Role | Route | Payer | Override |
| --- | --- | --- | --- | --- |
| success | Admin | standard | target | none |
| gm_enchanting | GM | enchanting | authorized alternative | none |
| dm_override | DM | standard | target | one audited |

Implement town_lab.authority_evidence(uuid) returning JSONB derived from
actual locked records, never constants or echoed seed values. Include role,
route, attempt, server_roll (verified boolean), immutable roll value, DC,
tariff revision, override_count, audit_valid and authorized. Exclude mutable
settlement status. set_scope(uuid,boolean) revokes and restores just the
current synthetic manager scope for that plan exactly. Use real signed API
requests for override permission tests and verify audit denial after revocation
locally. The public driver checks persisted evidence and dispatcher revocation,
and cannot independently prove the private roll generator or override entry path.

## After human signoff only

From the pinned worktree with C33_SCRATCH and $review still set, run once.

    py -3 -B .\scripts\integration\c33-town\settlement.py --reviewed-local "$review\candidate.sql"

Return only the fixed PASS or STOP line and exit code. Require independent
review of local signed override evidence, both executor paths, exact snapshots,
service teardown and source preservation before acceptance. Never share raw
SQL, hashes, IDs, paths, tokens or private errors. No activation or merge.
