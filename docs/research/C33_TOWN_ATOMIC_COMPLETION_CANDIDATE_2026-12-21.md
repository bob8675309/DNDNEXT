# Town atomic craft completion candidate — 2026-12-21

Status: **review envelope prepared; implementation and signed transaction acceptance blocked**. This records the smallest safe replacement boundary for `pages/town/[id].js::handleCraftWorkshop`. It does not install or expose private SQL, change Town runtime, apply a database migration, activate P20A, or authorize release.

## Exact source and current behavior

Canonical parent: integration checkpoint `edcae8e25651dee49d1019f9c8735b8f29990811`; main `39b39adfb34ac0aa530f6e2a828fd6256acdc1e8`. The protected Town source is inherited unchanged from main: `pages/town/[id].js` blob `a4e790e5941afb16660a112ee9189e4a84d4afb7`.

`handleCraftWorkshop` accepts the crafter, service and client-selected inventory ids. It resolves inputs from browser state, computes `buildCraftedResult`, deletes selected `inventory_items`, inserts a player-owned output, and attempts compensating inserts if output creation fails. It has no plan id or accepted attempt id in its input. Its output is delivered to the signed-in account. This path cannot prove the persisted plan revision, exact attempt, current crafter/provider authority, live material ownership/quantities, recipient, or payment as one server transaction.

The checked-in public dispatcher is `public.complete_craft_plan_v1(uuid,uuid)`. It takes a plan id and attempt id and is guarded by `private.current_user_is_admin()`. Existing public plan/attempt RPCs accept JSON payloads; the historical transaction characterization recorded that a client-reported attempt outcome was accepted. An RPC call from the current Town handler would have neither a server-created plan nor a trusted attempt. Reusing the public completion name alone does not establish the required boundary.

The source-preserving SQL updates in the repository depend on original private executor definitions. The private completion bodies and archive bytes are absent from the canonical checkout. Prior custody notes say the verified private bodies must remain in private custody and that a raw-byte import into the public runner was not authorized. No body, raw hash, private fixture, or recovered source text is reproduced here.

## Smallest candidate boundary

1. Keep Town selection, appearance, navigation, and `buildCraftedResult` as preview only. Remove the direct inventory DELETE, output INSERT, compensating INSERT, and optimistic item append from the completion handler.
2. Permit completion only from a server-bound immutable job containing the exact accepted plan revision, attempt receipt, current actor and role, actual crafter, canonical source items and aggregate quantities, intended commissioner/recipient, configured payer and charge, and current provider/service. Missing or mismatched fields fail closed.
3. Route the completion through the existing dispatcher and original atomic executor. Preserve its recipes, slot checks, matching-attempt validation, and success calculations. Apply recipient custody inside the executor's transaction: create one reserved physical output in actual crafter custody, with commissioner identity and immutable provenance attached to the completion receipt.
4. Make completion and collection separate server transitions. Completion replay returns the same receipt/output. Collection locks and transfers that existing output once to the authorized commissioner after the approved in-person crafter interaction; it creates no second item. Failure rolls back consumption, configured payment, output, reservation and receipt together.
5. Refresh Town inventory and completion status through authorized read paths after acknowledgement. A timeout retries the identical immutable intent only.

This boundary keeps the original dispatcher and private executors. It introduces no second crafting engine or client compensation route. The server job creation and storage shape still require a source-backed contract; this file does not define new tables or RPCs.

## Source-backed blockers

- **Attempt authority:** the current public dispatcher is Admin-only. Historical private-lab characterization admitted caller-reported attempt outcome, while approved owner decisions require current role, exact target and auditable authority. The owner must select whether the result is server-generated or an Admin/GM/DM attestation accepted by a server RPC with current-role recheck, exact-plan binding and audited reason.
- **Fee authority:** approved decisions require server-configured prices, commissioning-character payment by default, and charge-specific authorization for an alternative payer. The canonical Town service/recipe fee source, explicit no-fee rule, and charge timing have not been identified. No zero fee may be inferred.
- **Custody in the original executor:** approved delivery keeps finished goods with the actual crafter until in-person collection. Existing archived behavior routes output to the plan target and a legacy player route; the original private body is needed to change and verify the destination inside the transaction. A post-call wrapper cannot repair a prior delivery safely.
- **Material and plan authority:** the current Town callback supplies client inventory ids and no plan/attempt ids. Transfer-first material ownership, same-owner canonical identity, reservation, deduplicated quantities and source/recipient binding must be enforced by the original server transaction. Current private implementation behavior and ACLs are not bound into this disposable runner.
- **Disposable execution:** no authorized local PG17 instance with the exact original private completion executors is available in this workspace. Historical synthetic function stubs cannot establish acceptance. The authorized acceptance runner must bind the same private originals without committing, artifacting, or publishing their bodies.

## Validation performed and acceptance still required

Passed local static regressions:

- `node scripts/validate_town_crafter_interaction_component.mjs`
- `node scripts/validate_crafting_completion_normalization.mjs`
- `node --check scripts/integration/c33/test_signed_craft_attempt.mjs`

These establish existing source contracts only. They do not execute Town completion or prove current production transaction behavior.

No signed completion, independent item readback, race, cross-owner, insufficient-input, payment, rollback, exact database restoration, or Town visual/runtime acceptance was claimed. The signed attempt suite `scripts/integration/c33/test_signed_craft_attempt.mjs` explicitly excludes real roll/DC authority, fee, material, inventory, completion, and retry policy. The existing canonical application workflows exercise Profile, Story, Forge, PDF and unrelated crafting references; they do not complete a Town craft.

After binding exact private functions in the authorized disposable PG17 runner and resolving the owner questions, require signed positive completion and isolated recipient readback, exact replay, parallel competing attempts, foreign and insufficient-material denials, revoked role, changed plan/attempt/recipient/price rejection, configured payment debit, injected late failure rollback, collection contention/replay, selected-state restoration, disposable teardown, existing application and Town regressions, and preserved original historical REDs. Keep P20A off.

## Owner review gate

Owner clarification is pending for the attempt authority, authoritative Town fee/no-fee rule, and whether the existing Admin-only completion RPC may validate current Admin/GM/DM roles. Exact private-source binding into the authorized disposable runner is also required before positive transaction acceptance. Until these are resolved, retain the original Town source and keep the candidate blocked from release.
