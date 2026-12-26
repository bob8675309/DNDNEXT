# P1.3 reaction authority and reusable vitality composition — 2026-12-26

## Existing work recovered, not duplicated

P1.3 original #317 reaction, turn flow, permissions and shared-lock research was already extracted into main by #343 (see [source receipt](../C3_2_P1_3_ISOLATED_SECURITY_TESTS_2026-11-07.md)). Older held #312 contains the precursor source audit, not a second replacement runtime. #424 recovered mock shared resource and genuine local NPC/core-action witnesses. This contribution preserves existing source content; it changes only CI, a read-only verifier, and documentation.

## Acceptance gates (pending exact-head CI)

- Preserve the date-bounded original mock PG16 resolved-window replay defect, effect/turn/weapon paths, slot refresh/spend and activation/cast races, including documented incompatible lock-order schedules. Expected baseline RED witnesses must not be mislabeled safe.
- Existing P1.3 genuine local GoTrue signed suite covers Pass and movement resumption, End Turn and expiry, hidden/revoked denial, unarmed attacks and competing Pass vs Attack, original roll/equipment/resource and permission tests. All retained.
- New independent readback after the original unarmed test verifies eight isolated windows: six exactly-once resolved, two denied without ledger/log/HP writes. Compare original public ledger, private typed intent ledger, window result, combat log, participant/action/reaction state and encounter version. Compare independent fixture 20 HP, 4 damage, resistance and immunity against the current reusable vitality primitive. No inputs are taken from client or production.
- Independent self-test models eight windows with ten negative controls; preserve ten exact source/fixture SHA identities. Signed pass/attack winner may vary, but once-only settlement and damage agreement must hold.

## Release boundaries

The P1.3 original graph records E, P, L, W, S, C and permission/trigger paths. Mock PG16 confirms certain scheduled source-derived deadlocks, not a production incident or proof of universal safe ordering. Candidate E-first does not make every old entry point safe. The prior #424 two-encounter resource miniature protects a shared pool under contention; it is **not** permission for the same physical character to be active twice. The owner-approved TC1 Option A in the [archived design](../archive/p1_3_source_evidence_2026-11-07/P1_3_Global_Lock_Order_Research_2026-11-01.md) prohibits that overlap; enforce atomically in a future full-schema candidate (paused semantics still need review). Do not silently repair any existing overlap.

The unarmed source uses deterministic synthetic roll, inventory/equipment and stats. Signed tests do not establish generic attack, spell or reaction execution. All distinct routes, immutable typed intent, permission serialization, actual full-schema resource/trigger locks, backup validation, release go/no-go and coordinated cutover remain separate. No SQL, grants, runtime or feature activation is authorized. No original PR is retired.
