# C34 T46-P3-P4B-C2-B14-P2 — versioned inventory authority candidate; signed acceptance PENDING

**Date:** November 21, 2026 CST. **State: RESEARCH-ONLY IMPLEMENTED, NOT ACCEPTED.** Active held PR #379 on `research/c34-clean-main-privacy-forge-joint-source-20261112`. No hosted SQL, map changes, deploy, merge, paid agents, or original gameplay files edited.

## Why P2 exists and what was preserved

Accepted B14-P1 at executable `53ed027adab7b56acc3e1d7beffe627f093a51c0` and Actions #44928308535 established genuine six-role historical signed behavior on disposable PostgreSQL 17/Auth/PostgREST. The original UUID overload of `public.is_admin(uid)` treats unknown non-player role `observer` as elevated. The original definer `public.transfer_inventory_item_v1` consequently accepts a foreign player's item→merchant transfer by an unexpected role even when table RLS rejects raw SELECT. Original `pages/inventory.js` also has an any-error RPC→raw UPDATE fallback for one item and bypasses transfer RPC with a bulk raw UPDATE. These are **historical source/local-fixture facts**, not a verified hosted production vulnerability.

All original policies, June transfer function and admin overloads, `pages/inventory.js`, Town crafting/Forge item source, `components/AssignItemButton.js`, merchant source, and protected `components/MapPageClient.js` are left unchanged by P2 commits. Original B2–B12 acceptance is historical and must pass again on the changed head.

## New candidate artifacts, held branch only

1. `scripts/integration/c34/candidates/t46_p3_p4b_c2b14_p2_inventory_authority_pg17.sql`: disposable-only **versioned** manager predicate requiring database role exactly `admin/gm/dm` (unknown role denied), definer single transfer with locked source item and expected-owner compare-and-swap, validated player/NPC/merchant destination, source owner or delegated NPC manager authorization, and atomic limited 1–50 item deterministic-order bulk with duplicate/missing denial. It does **not** replace original `is_admin`/transfer or alter RLS. Only the versioned RPC signatures gain `authenticated` EXECUTE; `anon` denied.
2. `scripts/integration/c34/run_t46_p3_p4b_c2b14_p2_inventory_signed.mjs`: genuine signed GoTrue/PostgREST six-actor checks, strict canonical roles, unexpected observer and other-player denial, own send/unequip, stale owner fail, merchant restriction, NPC grant/revoke, multi-item atomicity, duplicate/missing/mixed-owner rollback, same-JWT demotion, anon denial, and before/after original buyer/stock/qty/transfer/helper MD5s.
3. `scripts/integration/c34/candidates/t46_p3_p4b_c2b14_p2_inventory_client_fail_closed.mjs` and `scripts/integration/c34/test_t46_p3_p4b_c2b14_p2_inventory_client.mjs`: **not imported by production page**, explicit one-RPC-only, no raw mutation fallback, bulk one-call semantics and receipt validation; Node unit tests for rejection and parameter rules.
4. The existing B2–B14 signed runner now invokes P2 **after** unchanged B14-P1; the existing `validate-c34-t46-p3-p4b-c2b-guarded-buy.yml` push/PR globs and checks include P2 scripts/candidate.

**Exact new commit sequence:** `45490376524b99b7691c8f40e619167b287b8620` SQL, `8658614d82197a974b55c02e548c53a96723c8c9` signed tests, `72abed7ccc8cc7333b1a0e183258e434a78ad47e` signed harness wiring, `1bce2383e21008f5fad04c64d423a45384bdb8ea` CI wiring, `31da01ce01d76c0af8828a58b3505b52c6147b2a` fail-closed client candidate, `5479f260f6fca173b61745fcd451927c942bef4f` Node tests, `b33e88166bc0f86973598a8865ff3a451fbc1650` CI globs/test.

## Acceptance gates and open contract questions

**NO NEW GREEN CLAIM.** Immediately after latest code push, connected GitHub `fetch_commit_workflow_runs` returned zero *PR-triggered* runs for `b33e881...` (this accessor explicitly omits push-triggered runs). Therefore a successful exact-head CI job, decoded signed logs, and actual SQL compile and local runner results **have not been verified**. Do not label B14-P2 accepted; preserve B14-P1 as last accepted executable checkpoint.

Next: inspect exact-head GitHub Actions run including push-triggered workflow (or execute this workflow in strictly disposable local PG17); verify P2 suite and original B2–B14-P1 all passed and inspect full decoded logs; repair candidate only, not preserved runtime. Independently exercise simultaneous conflicting transfers/concurrency and role downgrade under live requests; current tests prove mixed-owner rollback if green but **do not yet implement concurrent race injection**. Add signed preservation of Town crafting raw INSERT / Forge staged equipment and original AssignItemButton behavior before any runtime integration. Verify hosted installed ACLs via **read-only approved contract inspection**, because historical SQL cannot prove current production. The versioned endpoints do NOT close the old vulnerable API while the original RPC remains accessible, and the fail-closed client adapter does not protect users until integrated; neither integration is authorized by these research commits.

**HOLD** on source retirement, production SQL or grants, modifying `pages/inventory.js`, world map, feature flags, merge/deploy; await owner-approved contract and full original-source parity. Independent issue #389 CI-filter research and owner/admin branch protection check remain separate. Both hourly automations remain disabled.

## Verified subsequent evidence: P2 BASELINE signed GREEN, concurrent extension PENDING

**Baseline executable `b33e88166bc0f86973598a8865ff3a451fbc1650`** completed [signed Actions #44931578305](https://github.com/bob8675309/DNDNEXT/actions/runs/44931578305), job **136929147373 SUCCESS**. Complete **95,614-character** decoded job log inspected (1,183 lines). P2 accepted markers:

- `P2-LOCAL-SOURCE`: candidate versioned functions installed only on disposable PG17, anon EXECUTE denied.
- `P2-ROLE`: genuine signed `admin/gm/dm` manager transfers succeed; `observer` and nonowner player return `42501`, no item changed.
- `P2-OWNER`: own send/unequip, stale-owner `40001`, and direct nonmanager merchant `42501`.
- `P2-DELEGATION`: signed NPC delegate can transfer before permission revoke, denied afterward.
- `P2-BULK`: two-owner-matched items moved atomically and unequipped; mixed owner, duplicate and nonexistent item rejections preserve source.
- `P2-SIGNED`: anon denies, original helper/transfer/buyer/stock/qty function body MD5s remain unchanged.
- Source-side Node `test_t46_p3_p4b_c2b14_p2_inventory_client.mjs`: **5 tests PASS / 0 failures**, including no RPC error→raw UPDATE fallback.
- Original B14-P1 nine signed markers and preceding B2–B12 positive/expected-RED passed in same job. This is **source-local acceptance**, NOT production cutover or complete release.

**Newer executable `c2568e16524afd6e9337bad18509c528f1c3c362`** adds two independently concurrently submitted real PostgREST requests for a single source item, and two overlapping bulk requests (exactly one commit, one `40001` stale conflict, losing batch's disjoint item must remain unchanged), plus genuine signed owner insert with card payload and byte-pinned `components/AssignItemButton.js`, Forge character-scoped materializer, and starting-market source. [Extended signed Actions #44932279525](https://github.com/bob8675309/DNDNEXT/actions/runs/44932279525) and [joint original Forge/Auth #44932279895](https://github.com/bob8675309/DNDNEXT/actions/runs/44932279895) were **IN PROGRESS at time of this checkpoint**; **do not claim extended green until exact jobs/logs checked**.

**Scope clarification:** The new signed player INSERT is a *source-shaped positive* for ordinary ownership and card payload; it is **not** a completed Town craft-plan RPC. Forge writes `owner_type = 'character'` (a distinct character UUID ownership contract) and must not be folded into the player/NPC/merchant transfer API without separately tested owner authorization and owner approval. `pages/inventory.js` still uses its historical broad role/UI fallback and direct bulk DML; the P2 adapter is still NOT imported. Versioned P2 RPCs do not disable the old broad helper or legacy transfer function. Hosted actual function bodies/GRANTs remain unverified; read-only Supabase `list_tables` only confirmed relevant table RLS enabled.

## Current contribution crosswalk

The pending concurrency checkpoint above is superseded by the [P2 C1 signed receipt](C34_T46_P3_P4B_C2_B14_P2_C1_REAL_SIGNED_CONCURRENCY_2026-11-21.md). GitHub confirms both the guarded-buy and separate Forge/Auth jobs succeeded at `c2568e16524afd6e9337bad18509c528f1c3c362`. The C1 receipt records the two collision assertions individually, including the unchanged disjoint item in the losing bulk transaction. The Forge/Auth job outcome alone supplies no assertion-level evidence for deferred materialization. [Guarded-buy run](https://github.com/bob8675309/DNDNEXT/actions/runs/44932279525) · [Forge/Auth run](https://github.com/bob8675309/DNDNEXT/actions/runs/44932279895)

Applying the [C34 contribution register](C34_T7_OPEN_PR_NO_LOST_WORK_REGISTER_2026-11-13.md) dispositions to this slice, `components/AssignItemButton.js`, `sql/20260808_51_player_forge_character_scoped_equipment_projection.sql`, and `sql/20261010_01_player_forge_starting_market.sql` are `exact_copy` between the signed C1 checkpoint and #379 base `9dc072ac9a3da875f5604e92ca352fd0daf23411`. Full Town completion and Forge deferred equipment materialization are `deferred_preserved` in this P2 slice. The signed owned-insert assertion covers a source-shaped inventory row. A separate assertion mapping is still needed for full materialization, and production acceptance remains on hold.

### P19 evidence for the Forge materialization gap

The [P19 receipt](C34_B14_P19_ORIGINAL_ASSIGNMENT_AND_FORGE_STAGE4_COMPATIBILITY_2026-11-22.md) records the following assertions in the successful disposable job at `be28d86d02d1141d42be405629a2c7ae708b2eee`. [Signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/45053692275/job/137304165997)

| Assertion | What it establishes for P2 |
| --- | --- |
| `P18-TRUSTED-FORGE-SEAM` | The disposable P18 guard admits a trusted test writer creating a character-owned equipment row. The runner models the materializer’s write shape with the privileged fixture connection. The actual deferred Forge creator call remains untested in this case. |
| `P19-ASSIGN-TEMP-GREEN` and `P19-MANAGER-READ-HOLD` | Original minimal-return manager assignment can insert under the temporary policy. GM readback of the newly authored NPC row remains blocked under the preserved read policy. |
| `P19-ASSIGN-RESTORE` and `P18-RESTORE` | The historical signed receipt records restoration of the disposable assignment and character-insert policy changes. |

The remaining Forge case needs signed evidence that the original creator reaches deferred starting-equipment materialization under the guard and persists gear for the resulting character. Full Town completion remains a separate open case.

### Signed original creator and deferred equipment

At `c2568e16524afd6e9337bad18509c528f1c3c362`, the joint Forge/Auth job passed its source-original inventory RED/GREEN step. The pinned runner's `C34-GREEN04` block calls the signed original creator and requires at least one persisted `inventory_items` row with `owner_type='character'` and `owner_id` equal to the returned character UUID. It also checks the nonce reservation, the original creator wrapper, and preserved merchant stock. This establishes that the earlier joint fixture exercises actual deferred equipment materialization under its combined inventory candidate. The evidence comes from the pinned assertion source and passing step metadata. [Pinned runner](https://github.com/bob8675309/DNDNEXT/blob/c2568e16524afd6e9337bad18509c528f1c3c362/scripts/integration/c34/test_joint_pg17_local_auth.mjs#L221-L247) · [Signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/44932279895/job/136931297537)

The joint fixture predates P18. Compatibility of that same creator-to-equipment path with the P18 insert guard still needs same-fixture evidence. The P18 trusted writer check and the joint creator check cover different policy configurations.

The current Forge/Town bridge source check passed six of seven tests. Its whole-file pin for the joint runner expects `d36cbb3ae355aa7b7debba8631e2114ffb6675d3`, while the checkout contains `8f8003d66135f66df4ba96912f414fc8166959d8`. Compare the two revisions before changing that pin. The historical signed receipt stays tied to its original commit.

The runner blob comparison found a single additive hunk from `9940b633` that checks the fixed-ID NPC delete guard in the disposable fixture. The signed creator call and deferred gear assertions are byte-identical across the two runner blobs. The bridge test now pins the reviewed current blob and retains the historical signed receipt at its original commit. All seven bridge source checks passed under Node.js 22.

### Joint inventory policy and P18 guard

The joint fixture's combined inventory candidate changes the RLS insert check and drops the obsolete owner-type constraint after confirming the newer constraint is valid. P18 instead adds a row-level BEFORE INSERT trigger in the P16 fixture. Its invoker function checks the effective database role at insertion. The original character equipment function is SECURITY DEFINER, so the relevant compatibility condition is the effective writer at the actual deferred insert while the trigger is active. The privileged stand-in writer in the P18 receipt does not establish that condition through the original signed creator call. [Joint inventory candidate](../../sql/candidates/20261105_inventory_character_owner_constraint_and_dml_review_v1.sql) · [P18 fixture guard](../../scripts/integration/c34/candidates/t46_p3_p4b_c2b14_p18_disposable_character_item_creation_gate_pg17.sql) · [Original equipment source](../../sql/20260808_51_player_forge_character_scoped_equipment_projection.sql)

A same-fixture receipt needs to establish the active guard and applicable owner constraint at the signed creator call, confirm that deferred gear persists for the returned character, and verify restoration after the run. Retain the existing signed direct-insert denial in a context that isolates the P18 guard. A denial after the joint RLS policy has already rejected the row cannot establish that the P18 guard enforced it. No same-fixture signed result is recorded here.

### Where to check the signed creator with P18 active

The joint runner finishes its original creator and nonce assertions at `C34-GREEN04`, immediately before the base signed summary and the T2 setup. That boundary leaves the original run intact and keeps any additional creator case ahead of subsequent trigger changes. Reuse its signed holder and fighter payload shape with a fresh nonce. A real second case must verify the installed guard before the RPC, then check the returned character's persisted gear and nonce reservation. Restore the fixture before T2 consumes it, including when the second case fails. [Joint runner](../../scripts/integration/c34/test_joint_pg17_local_auth.mjs)

The checked-in P18 setup cannot be loaded by itself at that boundary. Its preflight requires both the P16 manager function and the active P16 direct-DML trigger, while the joint runner starts with the combined inventory candidate. The next compatibility check is whether the existing P16 setup and restoration can run on that schema as written. Preserve P18's preflight and the original signed fixture while evaluating that dependency. [P18 setup](../../scripts/integration/c34/candidates/t46_p3_p4b_c2b14_p18_disposable_character_item_creation_gate_pg17.sql)

### P16 prerequisites and restoration

Source comparison rules out loading the existing P16 setup directly after `C34-GREEN04`. Its preflight requires the P14 batch-offer relation and status function, the P8 decision function, legacy and P2 transfers, and `character_permissions.can_control`. The joint runner does not establish the P8/P14 objects or the scoped control column at that boundary. The P16 candidate would reject that schema before installing its guard. [P16 setup](../../scripts/integration/c34/candidates/t46_p3_p4b_c2b14_p16_disposable_consent_cutover_pg17.sql) · [Joint runner](../../scripts/integration/c34/test_joint_pg17_local_auth.mjs)

The existing signed P8 chain already invokes P16, which runs P18 inside its cleanup boundary. P18 removes its scratch guard before P16 restores the saved privileges and verifies original function bodies. Use that chain as the starting point for a compatibility test and compare its installed creator dependencies with the joint fixture before porting the signed creator assertion. This preserves both existing preflights and provides an explicit restoration boundary. This is a source finding. Signed creator behavior under P18 remains open. [P8 runner](../../scripts/integration/c34/run_t46_p3_p4b_c2b14_p8_intent_dispatch_signed.mjs) · [P16 runner](../../scripts/integration/c34/run_t46_p3_p4b_c2b14_p16_consent_cutover_signed.mjs)

### Creator dependencies in the P18 workflow

The guarded-buy workflow bootstraps the original PR351 creation fixture before the browser runner reaches P18. That fixture imports the original creation functions and grants authenticated execution of the public v3 entry point. P18's trusted-writer case verifies the original equipment SQL as source and uses a privileged fixture insert. The checked-in path supplies no evidence that the deferred materializer and its trigger were installed for that case. [Guarded-buy workflow](../../.github/workflows/validate-c34-t46-p3-p4b-c2b-guarded-buy.yml) · [Creator bootstrap](../../scripts/integration/c34/fixtures/forge_creation_replay_local_auth_pr351_pg17.sql) · [P18 runner](../../scripts/integration/c34/run_t46_p3_p4b_c2b14_p18_character_insert_guard_signed.mjs)

The joint runner loads the equipment extension through a setup that explicitly requires `public.inventory_items` to be absent and creates scratch wallet and option-grant relations. P18 requires an existing inventory relation. Reusing that setup wholesale inside P18 would therefore fail its preflight. The unresolved dependency is a compatible install of the original equipment source and trigger in a disposable fixture with the P18 guard active. Compare the extension's required relations and columns against the P18 inventory schema before selecting a bootstrap. [Joint equipment setup](../../scripts/integration/c34/c34_inventory_materializer_setup_pg17.sql)

### Equipment extension schema comparison

The original equipment extension creates `inventory_items` and `character_stock` unconditionally. Both relations already exist in the B14 commerce chain. The joint wrapper also creates a scratch `player_wallets` relation, while commerce relies on an existing wallet with balance and timestamp columns. Reusing the extension wholesale would collide with these fixture tables. [Equipment extension](../../scripts/fixtures/forge_materializer_local_auth_extension_pg17.sql) · [Joint wrapper](../../scripts/integration/c34/c34_inventory_materializer_setup_pg17.sql) · [Commerce setup](../../scripts/integration/c34/candidates/t46_p3_p4b_c2_merchant_buy_pg17.sql)

The original package and market write paths both name `quantity`, `equip_slot`, and `updated_at` in their inventory inserts. The initial commerce table definition omits those columns, so the relevant comparison is against the final schema at P18 entry, after the intervening B14 setup. The next schema check also needs to confirm the class payload, item and character option catalogs, and character currency relation used by the original equipment function. Preserve existing fixture rows and use the original function source as the compatibility reference. [Original equipment functions](../../scripts/fixtures/forge_materializer_original_functions_pg17.sql)

### B14 schema at P18 entry

The guarded-buy runner adds `class_catalog.raw_payload` before invoking B14. B14's role fixture adds `inventory_items.equip_slot` and `updated_at` before P2 and the later P18 chain. A source trace of the chain found no corresponding inventory `quantity` setup. The original package and market inserts require `quantity`. [Guarded-buy runner](../../scripts/integration/c34/test_t46_p3_p4b_c2b_guarded_buy_signed.mjs) · [B14 role fixture](../../scripts/integration/c34/run_t46_p3_p4b_c2b14_inventory_roles_signed.mjs)

B9 creates `items_catalog` with required `price_gp` and without the original extension's `description` and `weight_lb` columns. Its rows serve the merchant tests. Preserve that catalog and its rows when providing a starting-equipment fixture. The preflight should inspect the actual disposable schema for these columns, the character option catalog, and character currency before the original equipment source is installed or invoked. This source trace supplies no runtime schema or signed creator result. [B9 catalog setup](../../scripts/integration/c34/run_t46_p3_p4b_c2b9_reroll_ui_signed.mjs) · [Original equipment extension](../../scripts/fixtures/forge_materializer_local_auth_extension_pg17.sql)

The P18 runner now emits `P18-FORGE-SCHEMA` after it confirms the disposable guard is installed. It logs missing columns from the schema dependency list above. This diagnostic leaves the existing P18 checks in place. It does not execute the creator or decide materializer readiness. The exact-head signed output is pending.

The signed browser step containing the diagnostic passed at `8d2c8073edc8cf87d535f1e9233f43f08ad55e7a`. The raw job log download returned HTTP 403, so the missing-column list could not be verified from that run. The runner now also writes the same schema-only receipt to the Actions job summary when available. The next signed run must supply the actual list before it is used to select fixture changes. [Signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47606631724/job/145946597741)

The summary-producing signed job succeeded at `2eea27db8ab987df8e3e7aacaaeb5fa2c583a39f`. The raw log endpoint still returned HTTP 403 and the unsigned page did not expose the schema receipt. The new source assertion checks that the diagnostic runs after guard installation, retains key dependencies, and uses the same receipt for the log and summary. The actual missing-column list remains unverified. [Signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47611468865/job/145961886996)

The signed runner now emits the same schema receipt as a GitHub notice annotation, in addition to the job summary. This makes the fixed list of missing fixture columns available through the check-run annotations API if GitHub retains the notice. The exact-head annotation is pending. No creator or fixture schema changes are included.

### Signed P18 schema diagnostic result

The successful signed check at `d6ef1ed5d504102447acc12c0548d7f0f84c84fe` published nine missing columns after P18 guard installation.

- `character_currency`: `character_id`, `copper_value`, `source_breakdown`, `updated_at`, and `updated_by`.
- `character_option_catalog`: `metadata`.
- `inventory_items`: `quantity`.
- `items_catalog`: `description` and `weight_lb`.

The diagnostic did not report `inventory_items.equip_slot`, `inventory_items.updated_at`, or `class_catalog.raw_payload` as missing. The column query cannot distinguish a missing relation from a relation missing each queried column. Verify relation presence before choosing additive DDL, and preserve the existing commerce catalog rows and constraints. The check did not invoke the original creator with the guard active. [Signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47621399619/job/145993070588)

The read-only diagnostic now publishes sorted `missingRelations` and `missingColumns` lists. The column list covers existing relations only, so an absent table is reported once. The signed result for this revised diagnostic is pending.

### Signed relation and column result

The signed check at `e225669830c3a649985ba46d4fa7cd16b9b24f50` succeeded and reported two absent relations, `character_currency` and `character_option_catalog`. It reported three missing columns on existing relations, `inventory_items.quantity`, `items_catalog.description`, and `items_catalog.weight_lb`. [Signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47631431983/job/146024642671)

The disposable setup should create the two absent relations using the original fixture definitions and extend the existing inventory and catalog tables. Preserve existing commerce rows and their constraints, including the catalog's required price. The diagnostic covers a selected dependency set. It does not verify column types or defaults, original routine installation, or a successful creator call with P18 active.

The P18 runner now tests additive setup for the two absent relations and three missing columns in one rollback-only transaction. It requires the diagnostic lists to be empty inside the transaction and to match the original lists after rollback. The exercise leaves the existing commerce rows and constraints in place and does not invoke the creator. Signed execution of the new rollback assertion is pending.

### Signed rollback result

The signed job at `6182eb2c3a9a5687051ff1bee9577c852a0d7bcf` succeeded and published `PASS P18-FORGE-SCHEMA-ROLLBACK`. The baseline notice still lists two absent relations and three missing columns. The rollback notice is emitted after the runner checks that the additive setup resolves all reported gaps inside one transaction and that the original lists return after rollback. This verifies the schema exercise under the disposable P18 configuration. Installation of the original materializer and trigger, followed by actual signed creator execution, remains open. [Signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47641964439/job/146058136876)
