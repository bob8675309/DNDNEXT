# Original spell/tactical PR preservation ledger
2026-11-24 — Agent C, release HOLD. Incremental custody supplement, not a replacement for the November 12 audits or PR dossiers.

## Exact source custody
Fresh branch pre-write HEAD: bb3939eeb9a38cf416996a1dca3b196b156b2915. Target ledger absent (contents API 404).
Fresh immutable file reads: scripts/test_eldritch_blast_local_auth.mjs at #309 a24006624380570bd693a768e97a0c689f1d42b5 and #312 26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254 both returned blob 18a1add79e10876332ecb7febd39085dabce42ea. Disposition: exact_copy between these original commits only; deferred_preserved for release. Current main/#379/#317 inclusion not verified.
- [Original #309 source](https://github.com/bob8675309/DNDNEXT/blob/a24006624380570bd693a768e97a0c689f1d42b5/scripts/test_eldritch_blast_local_auth.mjs)
- [Inherited #312 source](https://github.com/bob8675309/DNDNEXT/blob/26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254/scripts/test_eldritch_blast_local_auth.mjs)
- [Historical signed run/job](https://github.com/bob8675309/DNDNEXT/actions/runs/41216758552/job/124582782428): prior owner-supplied verified log evidence, T2 historical, not rerun today. Editor grant/cast, revoke with same JWT, new cast and prior replay denial; repeated targets, mitigation, cover, Guiding Bolt/Vicious Mockery and canonical attack ability. Preserve genuine negatives and fixture activation ordering.
- #309 scripts/lib/eldritchBlastSignedInAssertions.mjs blob ac8243452d2d880f4274744316d81ee7beaa4034 and scripts/test_eldritch_blast_real_auth.mjs blob f731d1043caab416ab675e09781ce1b2cfc7e68e: prior inspection, deferred_preserved; separate harness does not itself establish revocation.

## Release dependency rows
| Contract | Disposition | Evidence / remaining gate |
|---|---|---|
| Same-JWT editor grant/revoke and replay denial | deferred_preserved | historical T2; retain original harness |
| Complete mutation snapshot after revoked cached replay | unresolved_blocker | independently compare state/log/ledger after replay |
| Hidden target after successful cast then replay | unresolved_blocker | signed visibility transition and no disclosure/mutation; no reproduced exploit claimed |
| can_control-only delegated NPC | unresolved_blocker | reconcile #312 with #318/#345 and #379 consent; can_edit is not equivalent |
| Multiclass total-level beam scaling | unresolved_blocker | class_level fixture alone insufficient |
| Global cross-command lock ordering #317 | unresolved_blocker | historical HEAD 69e741d7c7d8874c22467e2d30791e30c009ff6e; require source graph and genuine concurrency negatives, not hypothetical deadlock claims |
| Total-cover denial specificity | unresolved_blocker | retain rollback/ledger checks and require intended error |
| Original 19 deployed XPHB adapters | deferred_preserved | historical regression oracles; do not equate P1 validators with P2 executor |
| Archived generic/equipment/effect research | deferred_preserved | retain November 12 manifest and originally failing SQL controls |

Agent A: preserve original signed tests, reconcile R1/R2/TC1 and delegated consent before release. Agent B: retain real Auth and activated SQL negatives, no heavy rerun requested. No gameplay changes, hosted SQL or new runtime tests. Fresh evidence today T0 only. Historical main and #379 not certified by this ledger. Next bounded task: compare local Auth harness against current main/#379/#317 and inspect hidden-target replay guard and fixture. Preserve original branches.

## Incremental negative-case specification — revoked cached replay
Fresh T0 inspection of original #309 blob 18a1add79e10876332ecb7febd39085dabce42ea, lines 79–91: new revoked request has before/after mutation assertion and zero command count; prior editor replay checks 42501 only. These are distinct assertions. Proposed missing regression: immediately before replay of editorId, capture readEldritchSignedInState using the original editor request context; after 42501, compare with assertNoEldritchCombatMutation and separately verify original command row remains unchanged (not zero). Do not reuse the fresh revokedId for the cached command ledger assertion. This is a source-backed test specification, not executed or a demonstrated exploit. Disposition unresolved_blocker; historical T2 denial retained, no new T2 claim. Fresh main ref bb3939eeb9a38cf416996a1dca3b196b156b2915. Next: inspect snapshot helper fields and verify whether original command payload is included before implementing isolated regression.

## Snapshot observation boundary — 2026-11-24
Original #309 assertion helper `scripts/lib/eldritchBlastSignedInAssertions.mjs`, blob `ac8243452d2d880f4274744316d81ee7beaa4034`, freshly retrieved. The existing comparator observes encounter version, action availability, target HP/temp HP and request-specific logs. Active participant identity is selected but not retained in the snapshot; private command payload and timed effects are not observed. A revoked cached replay negative must independently compare active participant, original command row and timed effects, in addition to the existing helper. Preserve the helper unchanged as original evidence. Negative control: deliberately alter only one omitted field and require the extended comparator to reject it; the original comparator alone is insufficient. Disposition unresolved_blocker; T0 source inspection only, no runtime defect or new signed acceptance claimed. Next: inspect original SQL replay/visibility ordering and specify hidden-target transition negative.

## Hidden-target cached replay — 2026-11-24
Fresh T0 reads of [#309 atomic candidate](https://github.com/bob8675309/DNDNEXT/blob/a24006624380570bd693a768e97a0c689f1d42b5/sql/candidates/20261029_eldritch_blast_atomic_candidate.sql) and [#312 inherited candidate](https://github.com/bob8675309/DNDNEXT/blob/26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254/sql/candidates/20261029_eldritch_blast_atomic_candidate.sql) both returned blob a41e34c545e7c84c607b383061847b048fa1a764 (exact_copy; deferred_preserved). Lines 58–81 verify signed role and caster control/editor/admin; lines 85–95 match cached request owner, actor, spell, assignment and target intent and return the stored result before target visibility checks at 161–169. The conflict replay at 177–188 instead follows those checks. Lines 236–251 include targetName, targetId, AC, damage and targeting in the stored beam response; 265 persists it. Thus a previously authorized caster retaining caster access can reach the early cached return without current target visibility validation. This is a static candidate disclosure risk, not a reproduced exploit or a claim about deployed code or separate #312 wrappers.
Required signed negative: in disposable fixture, non-admin caster not controlling target casts while target visible; confirm same-intent replay while visible succeeds without consuming another Action. Authorized fixture operator hides target without revoking caster access; verify same JWT and current RLS concealment, then replay original UUID and unchanged target list. Require denial or owner-approved masking with no hidden identity/targeting/damage disclosure; compare full combat/effect/log/command snapshots taken AFTER concealment and BEFORE replay, including original ledger row unchanged. Fresh hidden-target cast must independently deny 42501 with no inserted command. Restore visibility and verify ordinary idempotency, including spent Action. Do not require fresh-turn or alive-target eligibility for legitimate replay merely to fix visibility. Test both early and conflict paths where feasible; preserve original signed revocation negatives. Disposition unresolved_blocker; no new T2 run. Next: inspect #312 wrapper and can_control-only delegation consumer before deciding whether it mitigates this inherited path.


### 2026-11-25 — #312 delegated visibility and guarded replay boundary (T0)

Prior invocation inspected original #312 at `26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254`. Preserve these exact source receipts (historical inspection, not new signed execution):

| Candidate under sql/candidates/ | Blob | Disposition |
|---|---|---|
| 20261101_npc_delegated_control_candidate.sql | 29e700c8bf2008c1b46abc5dc74a266547473cf7 | deferred_preserved |
| 20261031_fire_bolt_guarded_replay_candidate.sql | a6967455c624a27a169bb20bda5668ce217ae2e6 | deferred_preserved |
| 20261101_npc_spell_profile_v2_visibility_candidate.sql | ea7067fe22b6997cd9f600d2ecd6d7e2d682b73f | deferred_preserved |

Fire Bolt wrapper is restricted to fire-bolt|xphb and is not a behavioral successor for inherited Eldritch Blast replay. Delegated participant RLS recognizes can_control/can_edit, whereas the wrapper hidden-target guard recognizes direct controller/admin. Profile v2 delegated-combat early return avoids full persistent-slot projection and synchronization. Cross-candidate compatibility remains unresolved_blocker; no live defect demonstrated.

Required signed negative: using synthetic local fixtures, grant can_control only (can_edit false), verify assigned NPC control and restricted profile without persistent-slot writes; verify unrelated hidden target remains concealed. Revoke delegation without replacing JWT; reject fresh and cached commands and compare complete combat/effect/log/ledger state. Positive control: direct controller and authorized delegated NPC visibility must follow owner-approved policy; do not broaden unrelated target access. Compare wrapper and direct public RPC entry points separately. Preserve original #309 signed editor negatives; they do not establish this contract. Agent A must reconcile with consent integration; Agent B should retain genuine signed negatives. Release HOLD. No new runtime execution.


### 2026-11-25 — original delegated signed harness coverage reconciliation (T0)
Fresh immutable #312 (26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254) reads: scripts/test_npc_delegated_control_local_auth.mjs blob f01e440479492faaeb67580eaf347843168b6c12; scripts/test_npc_delegated_control_real_auth.mjs blob f9345d41096737069923fb08a0cbcefe4ea81367. Both deferred_preserved. Local harness already asserts canControl true/canEdit false, hidden actor RLS, two-controller one-Action Fire Bolt race, owner exact replay, foreign replay 42501, revoked same-session replay 42501, retained other controller, no ghost editor permission, source resource RPC denial and delegated v1/v2 projection equality. Do not duplicate these. Staging harness is grant/RLS only, not combat acceptance; do not execute it here.
Missing negative: v2 equality is response-only, not proof of persistent resource nonmutation. In disposable local fixture capture actual linked persistent slot rows and encounter slot state immediately before delegated v2 read, compare afterward; use deliberately mismatched fixture state to distinguish synchronization from no-op, with authorized full-profile positive control. Also test a fresh UUID after revocation separately from cached replay, with full mutation snapshot; getUser and disabled refresh establish session continuity but no explicit token-byte comparison. These remain unresolved_blocker. Preserve the local harness's explicit KNOWN INSECURE legacy core_action characterization (foreign changed-action replay and revoked replay return cached result), separately from private candidate negatives (wrong owner/action, legacy null intent, pending 55000, revoked 42501, concurrent retry and single Action race). Do not turn the baseline expected-insecure assertion into a passing security claim. No fresh signed execution or live defect claim. Agent A: reconcile direct RPC vs candidate and consent; Agent B: preserve both baseline and candidate tests. Next: inspect fixture generator for exact persistent slot tables and activation ordering. Release HOLD.


### 2026-11-25 — delegated profile fixture sync tripwire (T0)
Fresh immutable #312 source at 26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254: scripts/fixtures/generate_npc_delegated_local_auth_fixture.mjs blob 61bc735a790cef13ca40c786a3ba1c310d708815; scripts/fixtures/npc_spell_profile_v2_source_shape_pg17.sql blob 619e042ce0485ad8865ec8e618bd235433544ce5; scripts/fixtures/fire_bolt_p2_disposable_pg16.sql blob 441f85d9b333f03a673e0766a4b940ef14e353f3. All deferred_preserved. Generator preserves real GoTrue auth functions, enables participant RLS before importing transaction and delegation candidates, creates hidden NPC character 32/participant 33 in encounter 81, then imports source visibility/profile fixtures including v2 shape before core-action fixtures. The v2 shape seeds public.character_spell_slots (32, wizard, 1, max 3, remaining 2, long_rest) and installs a reduced sync helper that raises DELEGATED_NPC_V2_REACHED_PERSISTENT_SYNC for character 32 when caller is not admin. Thus original delegated v2 success already exercises a sync-entry tripwire, not merely response equality; preserve it. Admin path is a no-op in this reduced helper, so it cannot establish actual synchronization or a meaningful positive mutation control. Base fixture defines public.encounter_spell_slots keyed by id with participant_id, pool_key, slot_level, slots_max, slots_remaining, recharge_key. Missing regression: in isolated fixture snapshot persistent rows for character 32 and encounter rows for participant 33; seed a deliberately divergent encounter wizard level-1 row (e.g. remaining 1 versus persistent 2), then require delegated v2 success, no tripwire and exact unchanged snapshots. Separately use actual sync implementation in a disposable fixture with an authorized full-profile positive control and independently establish its expected reconciliation direction before asserting mutation. Do not replace original tripwire or claim the reduced helper proves full sync. Disposition unresolved_blocker for complete resource nonmutation; no new runtime execution. Next: inspect original multiclass beam scaling source and fixture for total-level boundary. Release HOLD.


### 2026-11-25 — multiclass total-level beam boundary (T0)
Fresh immutable #309 atomic candidate read at a24006624380570bd693a768e97a0c689f1d42b5, blob a41e34c545e7c84c607b383061847b048fa1a764 (inherited #312 identity previously verified). Lines 129–140 select cp.class_level, reject null/out-of-range level, and choose 1/2/3/4 beams at 5/11/17; source explicitly warns that current progression has one class level per character and multiclass total-level support must be checked before release. Response lines 251–252 expose beamCount and characterLevel. No aggregation is shown in this candidate. Required disposable regression once authoritative multiclass progression representation is established: compare single-class level 5 with warlock 2 / another class 3, both expected two beams and characterLevel 5; reject one-beam intent with 22023 and no Action/HP/effect/log/command mutation. Repeat total-level boundaries 4/5, 10/11, 16/17 with split levels and valid CHA modifier, retaining independent targeting and same-target allowance. Do not sum arbitrary rows without confirming progression schema and uniqueness; do not alter original candidate or infer current production defect. Fixture representation and actual signed execution remain unverified. Disposition unresolved_blocker; T0 only. Next: inspect authoritative progression schema and original beam fixture before implementing synthetic split-level regression. Release HOLD.

### 2026-11-25 — progression cardinality and fixture boundary (T0)
Fresh immutable #309 reads at a24006624380570bd693a768e97a0c689f1d42b5: sql/20260710_02_character_progression_foundation.sql blob b1b9781e06e9210a30c520b7f531bce7cbdbd82a (lines 51–55 character_id primary key, class_level 1–20; 355–359 upsert on character_id); sql/20260804_02_player_forge_progression_upsert.sql blob a7f0b3545990563b06d39e46ab29367a95759940 (225–231 same conflict key); utils/characterProgressionResolver.js blob fd9f6e959dcd6dfcb156a1999cf69e635c17bd45 (retrieved, no authoritative multiclass storage established); scripts/fixtures/eldritch_blast_candidate_pg16.sql blob 847bceefaf32c7160a9bb8f56b693c390bda2214 (line 18 reduced single-row progression, 221–235 updates class_level to 5/11/17 and asserts beam counts). Preserve existing fixtures; they establish scalar thresholds, not split-class aggregation. The original schema cannot represent two class rows for one character: summing class_level over that table alone cannot resolve multiclass scaling. Proposed source-backed negative control in disposable original schema: attempt a second progression row for the same character with another class_id, require unique_violation 23505 and unchanged original row; do not use an upsert as a multiclass fixture because it replaces the original class/level. This is a specification, not executed. Before split-level runtime acceptance locate a separately authoritative multiclass representation in current source or require an owner-approved progression contract; do not change Forge or fabricate a multi-row schema. Disposition unresolved_blocker for multiclass release, deferred_preserved for original scalar fixture. No new signed tests. Next bounded case: #317 cross-command lock acquisition graph, preserving actual concurrency evidence separately from hypothetical cycles. Release HOLD.

### 2026-11-25 — #317 public Start/Cast lock and rollback observation boundary (T0)
Immutable original #317 69e741d7c7d8874c22467e2d30791e30c009ff6e: scripts/fixtures/p1_3_public_cast_v13_source_pg16.sql blob 81fe579c2053725cc6526538a7c46d81c2c98a7f (historical function snapshot MD5 03ea7bd00bcd9734ef70ebc035c54a8d). Healing Word path inserts command ledger L, then locks caster participant P, encounter E, distinct target P, then slot; helper reacquires E. scripts/fixtures/p1_3_public_cast_start_race_pg16.sh blob 714a8cb0bd1fe806016cfcfb6e175869bb45c92c explicitly holds E before invoking Start, opposing Cast P→E. Case 20 requires deadlock text and at least one failed session; checks persistent slot remains 1, bonus action remains available, no spell_cast log, and either draft/no encounter slot or active/one refreshed slot. It does NOT independently assert absence of request UUID 7921 from encounter_command_requests after abort, nor SQLSTATE 40P01 explicitly. Preserve existing cases 19 sequential success and 21 resume serialization. New negative specification: capture request 7921 absence before race and require absence after both sessions finish; distinguish actual 40P01 from timeout using verbose SQLSTATE, preserve valid Start outcome and existing resource assertions. This is a source-backed missing observation, not a reproduced ledger leak. Original script is local disposable PG16 only, not real GoTrue; no execution this invocation. Start internals and actual historical job logs not freshly inspected; E→P is the harness's asserted path, not independently proven here. scripts/validate_p1_3_lock_graph.mjs blob 3475a503fded31979c450b0be7ba8a65271231b3 validates 14 paths and four hypothetical inversions, explicitly not concurrency execution. Do not treat graph validation or expected deadlock text as fresh runtime evidence. Disposition deferred_preserved for original fixtures, unresolved_blocker for global lock acceptance. Next: inspect original Start source and setup to establish exact E→P reachability and historical job receipt. Release HOLD.

### 2026-11-25 — Start lock reachability and historical receipt
Prior invocation independently inspected original #317 69e741d7c7d8874c22467e2d30791e30c009ff6e: scripts/fixtures/p1_3_live_admin_source_pg16.sql blob ba91eae0467cea47b7bbcb221f0691d386ba5c6d (admin_start_encounter_v1 encounter FOR UPDATE line 66, participant update line 133), scripts/fixtures/p1_3_public_cast_start_setup_pg16.sql blob 67d006fe18b3675e587500378956663c02f36f52, docs/P1_3_Public_Activation_Cast_Reachability_2026-11-02.md blob 59c37bb640ea24989b057758212c8cda462399d3. These establish E→P opposite cast P→E. Historical [job receipt](https://github.com/bob8675309/DNDNEXT/actions/runs/41560428459/job/125669464564) was retrieved in prior invocation with case headings and deadlock diagnostics; dossier reports 19 sequential PASS, 20 deadlock reproduced, 21 Resume serialization PASS; individual log assertions not independently extracted. Reduced Auth fixture, not signed JWT acceptance. Case 20 stages cast before activation, not two already-valid gameplay actions. New negative specification: distinguish staged concurrent cast from already-active valid cast; require bounded completion or explicit domain rejection, no partial command ledger/resource mutation on rejection, retain original forced-deadlock characterization and SQLSTATE/rollback observation requirements. No production incident claimed. deferred_preserved for original sources; unresolved_blocker for global ordering. No new runtime execution. Next: inspect Resume lock path and its historical case 21 assertions. Release HOLD.

### 2026-11-25 — Resume serialization boundary (T0)
Fresh original #317 source at 69e741d7c7d8874c22467e2d30791e30c009ff6e: scripts/fixtures/p1_3_live_admin_source_pg16.sql blob ba91eae0467cea47b7bbcb221f0691d386ba5c6d, admin_set_encounter_status_v1 locks E at line 15; only draft/ready/initiative -> active delegates to Start. Paused -> active checks participant existence without explicit row locking and updates E, not P, in this function body. Do not infer absence of all indirect trigger locks. scripts/fixtures/p1_3_public_cast_start_race_pg16.sh blob 714a8cb0bd1fe806016cfcfb6e175869bb45c92c case 21 holds E, sleeps 0.65s, starts cast after 0.16s, waits for both sessions and checks active participant 5922, persistent and encounter slots zero, bonus action false and exactly one spell_cast log. Unlike case 19, case 21 does not assert a completed command ledger record. Proposed additional regression: require exactly one completed record for request fixture UUID 7922 in encounter 922; replay identical authorized intent and compare response plus resource/log/ledger snapshots, requiring no second spend or log. Preserve original case 21 and distinguish this proposed test from executed evidence. Timing sleeps are not proof of observed blocking; a stronger disposable test should observe blocker relationship before releasing E and bound both sessions. Historical receipt 41560428459/job/125669464564 retained from prior inspection; individual PASS lines not freshly verified here. No new runtime execution, no signed JWT certification. deferred_preserved original sources; unresolved_blocker global ordering and replay observation. Next: extract historical case 21 PASS receipt and verify fixture setup/trigger scope. Release HOLD.


## Case 21 historical PASS receipt and trigger boundary — 2026-11-25
Fresh historical job log retrieval: [run 41560428459 / job 125669464564](https://github.com/bob8675309/DNDNEXT/actions/runs/41560428459/job/125669464564), 2026-11-03T01:33:33.8340757Z `PASS: resume E lock serialized cast; valid turn after resume, snapshot and C spend consistent`; 01:33:33.8342289Z `PASS exact public Start/Resume + Healing Word v13 integration cases 19-21; not real GoTrue auth.` This upgrades case 21 from dossier-only PASS to directly retrieved historical disposable execution evidence, not signed Auth or current-head acceptance.
Fresh original #317 source at 69e741d7c7d8874c22467e2d30791e30c009ff6e: [setup](https://github.com/bob8675309/DNDNEXT/blob/69e741d7c7d8874c22467e2d30791e30c009ff6e/scripts/fixtures/p1_3_public_cast_start_setup_pg16.sql) blob 67d006fe18b3675e587500378956663c02f36f52, lines 3 and 66–70; [race harness](https://github.com/bob8675309/DNDNEXT/blob/69e741d7c7d8874c22467e2d30791e30c009ff6e/scripts/fixtures/p1_3_public_cast_start_race_pg16.sh) blob 714a8cb0bd1fe806016cfcfb6e175869bb45c92c, lines 57–75. Setup explicitly excludes full schema/RLS/all combat triggers, but installs AFTER UPDATE OF status activation trigger when new status is active and old status differs, invoking private.refresh_encounter_spell_slots_on_activation_v1(). Thus Resume is not trigger-free; indirect participant locks cannot be ruled out by the direct function body or this PASS alone. Prior fixture chain and refresh helper remain to inspect.
New negative acceptance specification (not executed): in disposable synthetic schema, paused encounter 922 with participant 5922 and prior slot snapshot, issue a same-status paused update; assert activation refresh is not invoked (instrumented test-only counter), and persistent/encounter slot rows remain unchanged. Positive control paused→active must invoke refresh exactly once. Separately inspect actual helper and complete trigger chain before claiming absence of indirect participant locks; retain case 21 and its replay gap. deferred_preserved original receipt; unresolved_blocker global lock acceptance. No new runtime execution, no production inference.


## Activation refresh indirect lock boundary — 2026-11-25
Original #317 immutable commit 69e741d7c7d8874c22467e2d30791e30c009ff6e: scripts/fixtures/p1_3_real_refresh_source_pg16.sql blob 15e8a25bb029545052d236bb37f6c7585ecfbbbf (fresh body inspection). Activation wrapper calls refresh_encounter_spell_slots_from_characters_v1(new.id). Refresh reads participants ordered by id without explicit FOR UPDATE, calls sync_character_spell_slots_v1 per character, deletes stale encounter slots, then upserts snapshot slots from canonical slots. Thus E -> per-participant C(sync) -> S(delete/upsert) is the source-backed potential acquisition path, not a proof of global order; iteration across multiple participants can repeat C/S. No explicit participant row lock in this helper; FK and other trigger effects remain unverified. The sync body's C writes are documented in docs/P1_3_Refresh_vs_Spend_Source_Lock_2026-11-02.md blob 6f877746a4f47f98212b51039d2b32de640ed111, not independently re-read here. Historical cases 17/18 in scripts/fixtures/p1_3_real_refresh_race_pg16.sh blob 5e616943dc34ff17e16ca79ad9c156c24af67627 (fresh source) use forced C-first versus S-first and scoped S-first control respectively. Dossier reports run 41558043789/job 125661626514 PASS at 4831a8e746cae106a0689e1c311cf46914de555b; actual logs not freshly inspected. Neither case installs activation triggers; case 21 historical PASS remains separate. No new production deadlock claimed.
New negative acceptance specification (not executed): disposable case 17 must assert both canonical and snapshot balances equal AND each lies in {0,1}, with exactly one successful transaction, explicit 40P01 for the loser, and expected balance 0 if spend commits or 1 if refresh commits. Existing equality alone cannot distinguish unintended equal depletion or restoration. Retain original case 18 scoped serialization, never generalize S-first globally. deferred_preserved original sources; unresolved_blocker global ordering. Next inspect exact sync and mirror bodies and verify historical case 17/18 logs. No new runtime tests or hosted SQL.


## Canonical sync and mirror guard boundary — 2026-11-25
Fresh original #317 69e741d7c7d8874c22467e2d30791e30c009ff6e scripts/fixtures/p1_3_slot_bridge_live_source_pg16.sql blob b22a8ee32c81f9c0b16c8d478f538ab744a93079. Sync reads progression/catalog, upserts C by character/pool/level with remaining=least(existing remaining,new max), updates metadata/timestamp even when balance unchanged, deletes obsolete pools. Mirror AFTER UPDATE on S decrease exits on nondecrease, resource_bridge_sync=on, absent character or nonactive encounter; otherwise syncs C, selects matching C FOR UPDATE, rejects missing pool P0002 or shortage 22023, sets transaction-local encounter_spend context, decrements C and clears context. Thus C writes and S→C are directly source-confirmed; no explicit participant lock in these bodies, no universal trigger recursion or global order proof. New disposable negative specification: seed active linked character with C remaining 1 and S remaining 1; set transaction-local resource_bridge_sync=on, decrease S to zero, assert C full row (including updated_at) unchanged; rollback synthetic transaction. Positive control with guard off must decrement C exactly once; separately verify guard restoration in actual refresh caller before accepting recursion safety. This isolates guard behavior, not an authorization contract; no production settings changes. Historical job https://github.com/bob8675309/DNDNEXT/actions/runs/41558043789/job/125661626514 freshly retrieved: 2026-11-03T01:11:53.8392155Z PASS original refresh C→S and spend bridge S→C deadlocked in scratch PG16, rollback consistent; 01:11:54.5070757Z PASS scoped S-first serialized single pair; 01:11:54.5071677Z both research cases PASS. Historical tested SHA 4831a8e746cae106a0689e1c311cf46914de555b per dossier; not signed Auth or current acceptance. No new runtime execution. deferred_preserved original sources and receipts; unresolved_blocker global lock ordering. Next inspect refresh caller guard restoration and exception behavior. Release HOLD.


## Refresh guard restoration and exception boundary — 2026-11-25
Fresh original #317 source 69e741d7c7d8874c22467e2d30791e30c009ff6e, scripts/fixtures/p1_3_real_refresh_source_pg16.sql blob 15e8a25bb029545052d236bb37f6c7585ecfbbbf: refresh returns immediately for null encounter; otherwise sets transaction-local dndnext.resource_bridge_sync=on, performs per-participant sync/delete/upsert, then unconditionally sets off and returns. It neither captures the incoming setting nor has an exception handler. Thus successful nested invocation with incoming on loses the outer guard; this is a static contract observation, not demonstrated public reachability. An uncaught exception aborts the statement/transaction; a caller catching it in a PL/pgSQL exception block rolls back subtransaction changes, including local setting changes. Do not infer a leaked on setting merely from absent cleanup. Proposed disposable negative regression: explicitly initialize guard off, inject deterministic test-only failure after guard is set (e.g. sync helper raises), catch expected SQLSTATE in an enclosing exception block, assert guard off and exact C/S snapshots unchanged, then execute a legitimate unguarded S decrease and require C decreases exactly once. Positive control successful refresh from off must end off and subsequent spend mirror once. Separate nested-on characterization: call refresh with incoming on, observe original ends off; candidate restoration contract would preserve on, but only require that behavior for release after actual nested caller reachability is established. Null input must leave incoming guard unchanged. No hosted SQL, no new runtime tests; historical cases 17/18 remain separate. deferred_preserved original source; unresolved_blocker for complete guard/trigger composition and global ordering. Next: inspect actual callers for nested guard reachability before proposing candidate changes. Release HOLD.


## Activation caller and privilege boundary — 2026-11-25
Fresh immutable #317 69e741d7c7d8874c22467e2d30791e30c009ff6e: sql/20260802_04_tactical_character_resource_bridge_core.sql blob def507fd104d67eecbb966c9e9e1c0eec7b1ebbb. Lines 118–145 establish two actual trigger callers: active INSERT and transition to active UPDATE; wrapper directly invokes refresh without setting or checking the incoming guard. Initialization (7–48) syncs canonical slots and inserts missing snapshots without setting the guard. Mirror (147–206) checks guard but does not directly invoke refresh. This migration alone does not establish a legitimate nested-on caller; other migrations and indirect triggers remain outside this bounded inspection. Lines 115–116 and 129–130 revoke direct helper execution from public/anon/authenticated and grant service_role; postcondition checks authenticated only. New negative specification: in disposable schema verify effective EXECUTE denial for anon and authenticated on both refresh and activation wrapper (catalog privilege checks, not invocation of a trigger function as ordinary RPC), then use a permitted synthetic active INSERT and verify exactly one refresh invocation and guard off on return from initial off. Preserve original same-status UPDATE negative separately. This closes a missing active INSERT/anon observation, not proof of signed Auth or current grants. The migration mirror differs from later deployed-source fixture b22a8ee32c81f9c0b16c8d478f538ab744a93079 (later encounter_spend context); do not substitute historical migration for deployed snapshot. No runtime tests executed. deferred_preserved original migration; unresolved_blocker nested reachability/global ordering. Next: inspect later SQL guard setters for actual nested activation reachability. Release HOLD.


## Active resource guard composition — 2026-11-25
Default-branch search for dndnext.resource_bridge_sync returned five paths, no additional setter beyond core refresh and its fixture; this is not exhaustive original-branch coverage. Fresh immutable #317 69e741d7c7d8874c22467e2d30791e30c009ff6e sql/20260802_06_character_resource_active_encounter_lock.sql blob be7844fe16b14b73f4fb03f68069f9eb0af3dbf8 establishes a separate resource_bridge_context guard: assert_character_resource_not_active_v1 allows encounter_spend/maintenance, otherwise active encounter raises 55000. BEFORE UPDATE guards check changed remaining slots/uses; rest INSERT always checks. Mirror checks resource_bridge_sync, synchronizes canonical slots BEFORE setting encounter_spend, then sets context for deduction and clears it unconditionally. No activation update or nested refresh call in this migration. New negative specification: disposable active linked character with canonical remaining greater than newly computed maximum; invoke refresh/sync with context initially empty, require 55000 on attempted clamp and exact C/S rollback, then verify ordinary valid encounter spend with unchanged maximum succeeds once. This is a source-derived hypothesis requiring fixture confirmation, not a proven defect. Separately verify context is not left enabled after rejected spend; do not conflate sync guard with context. No runtime execution. deferred_preserved original source; unresolved_blocker global ordering and guard composition. Next inspect maintenance context setters for actual activation reachability. Release HOLD.

## Public-source crosswalk for the shared legacy spell RPC

- **Historical source.** The preservation inventory at `2b0c340f1f9cf5b2de36098d87692e163e2b7b87` maps Fire Bolt (ranged spell attack) and Cure Wounds (single-target healing) to `public.encounter_cast_spell_v1(uuid,uuid,uuid,integer,uuid)`. Both point to the foundation migration `20260727_13_tactical_spell_casting_slice.sql` (Git blob `7d9add0665f35a7db91c8d5508346e5d37dc1dbc`). The subsequent `20260730_03_tactical_healing_word.sql` migration declares the same public identity as a wrapper (Git blob `9493093d49324b51557214efd29f6732c3b0d625`). The wrapper blob also matches the pinned original #309 and #312 commits.
- **Candidate source.** The executable crosswalk checks both adapter mappings, the two file blobs and their declared signatures on this research branch. The original inventory assertions still cover all 19 adapters and 18 distinct RPC names.
- **Recovered source.** Comparison with the recovered definition remains unresolved. No comparable authorized normalized body evidence was available for this run.
- **Signed runtime.** Historical #309 run [41216758552](https://github.com/bob8675309/DNDNEXT/actions/runs/41216758552) remains evidence for the original Eldritch Blast cases documented above. The shared Fire Bolt and Cure Wounds entry point still needs separate runtime evidence.

### Original caller routing

The public combat page on the research branch and at original #309 and #312 has an identical routing expression and five-argument call for the single-target path. Fire Bolt and Cure Wounds both use the fallback `encounter_cast_spell_v1`. Sacred Flame takes its explicit `encounter_cast_spell_v2` route. The source-only check reads the candidate caller, verifies both registrations and the target guard, and checks that the caster, assignment, target, slot level, and request ID are passed to the selected RPC.

The compared combat page blobs are `117cab624f837d2f4205b17424ee916dedad6342` (candidate and historical inventory revision), `477ac308ef2753188686b849f4b5a09518a5bd96` (#309), and `f7679b3d9e351dd046839d5326ab242241bcdaaf` (#312). This comparison covers the routing expression and argument object. The full pages differ, and recovered-source and runtime comparisons remain open.

### Wrapper and predecessor

The public healing-word migration renames the existing five-argument v1 function to `encounter_cast_spell_v1_pre_1v` before defining the public wrapper. The wrapper calls the turn-slot guard, then forwards caster, assignment, target, slot level, and request ID in declaration order. The offline test reads the migration as text and checks the rename, guard order, predecessor identity, and positional forwarding.

The preceding legacy hardening migration has blob `6bdb8e82d68bc6fea676a2026ca323565bfea5ae` at the candidate and both original #309/#312 commits. It declares the same v1 signature. This extends the public source chain. Recovered-body comparison and current runtime behavior remain open.

### Fire Bolt and Cure Wounds diverge inside the predecessor

The pinned legacy hardening migration (`6bdb8e82d68bc6fea676a2026ca323565bfea5ae`) resolves the spell key from the caster's assignment. The Fire Bolt branch passes all five arguments to public v11 and returns before the legacy command ledger insert. The remaining path checks the XPHB Cure Wounds key before applying healing. The offline regression checks both paths in the v1 body, including the redirect order and the healing restriction. The public wrapper's earlier guard remains covered by its own test. Recovered-body equivalence and current runtime behavior remain unresolved.

### Fire Bolt reaches the original v11 resolver through its wrapper

The candidate and both original #309/#312 commits share the v11 resolver from the July 29 Guiding Bolt migration, public Git blob f9eedc520b168012e4caf62ab2e2b9dc0f33f694. The July 30 Healing Word migration renames that signature to encounter_cast_spell_v11_pre_1v and creates the public v11 wrapper. The offline test checks the rename order, both signatures, the wrapper guard and forwarding, and the historical Fire Bolt fire-damage branch. This source chain leaves recovered-body equivalence and current runtime behavior unresolved.

### Fire Bolt multiclass scaling evidence

The pinned v11 public resolver reads classLevel from its profile and uses 1d10 below level 5, 2d10 at level 5, 3d10 at level 11, and 4d10 at level 17. The offline comparison extracts the historical thresholds and applies them separately to class level and total character level. The synthetic class/total pairs 4/5, 10/11, and 16/17 distinguish the two rules. The 17/17 pair is a control. Future runtime evidence needs a multiclass fixture with different class and total levels and an asserted dice count. Recovered and deployed behavior remain unresolved.

### Source of the v11 casting level

The historical v11 resolver calls encounter_spellcasting_profile_v1 for the caster. The July 27 spell foundation migration projects character_progression.class_level as classLevel for the participant's character. Its top-level profile has no separate total-character-level field. The migration blob 736bc855baf8b8f0d30c59301f8fc4108be25a92 matches the candidate and original #309/#312 trees. The offline check ties the resolver call to that projection. It leaves open where a total level can be sourced independently and whether the recovered or deployed profile differs.

### A separate level input in public Forge source

The historical progression schema (b1b9781e06e9210a30c520b7f531bce7cbdbd82a) uses character_id as its primary key, so summing its rows cannot establish multiclass totals. The public Forge source magic migration (8fb2953f0308a667d91569f6d08f94cac5537e41) derives its local character level from the same character's sheet level first, falls back to class level and then 1, and clamps the result to 1–20. The offline check pins that data-flow distinction. This identifies a separate input to investigate. It leaves open how the sheet level is authored and whether a supported multiclass writer makes it a reliable total. No recovered or deployed evidence was used.

### Forge creation uses one starting level

The original Forge v2 creation migration (84bae166ca2e6332cf40b57e60b039cd7a3a7181) reads a starting level from the input sheet, validates it against one selected class, and writes that same value to the normalized sheet and the progression row. The offline check pins the input, selected class lookup, and both writes. This creation path provides equal initial values. It supplies no independent multiclass total for a Fire Bolt boundary fixture. The post-creation level-up path, recovered source, and deployed behavior remain open.

### Historical level-up mirrors the existing class level

The August 8 source-aware level-up migration (ba4443302d37bb99532695e438bd1c0d0f1e4e5c) looks up the next level of the current class in its v3 base writer. It carries that value to the sheet and the progression row. The offline regression checks these writes in that specific function. This extends the creation trace through historical level-up completion. A supported way to author a distinct multiclass total, recovered-source equivalence, and current runtime behavior remain unresolved.

### Evidence required for a Fire Bolt multiclass boundary fixture

- Pin the source commit, applied resolver migration, and Fire Bolt XPHB assignment used by the disposable fixture.
- Establish casting-class level 4 and total character level 5 from independent fixture inputs. For example, record a four-level casting class and one level in a second class. The traced Forge and level-up writers mirror one class level, so their paired fields alone cannot establish this split.
- Capture one successful, noncritical cast and assert the response's spell identity, hit flag, critical flag, and reported damageDice. The historical class-level rule predicts 1d10. Applying the same thresholds to total level predicts 2d10. A raw damage roll cannot distinguish the rules, and a critical hit can double 1d10 to 2d10.
- Record the exact source head and signed test receipt separately from the offline suite. The pinned public resolver projects damageDice after critical doubling. A matching runtime fixture and recovered-source comparison remain outstanding.

### Existing evidence for the Fire Bolt boundary

| Evidence reviewed | Disposition |
| --- | --- |
| [Original #309 signed run](https://github.com/bob8675309/DNDNEXT/actions/runs/41216758552) | GitHub reports success at a24006624380570bd693a768e97a0c689f1d42b5. The preserved signed cases concern Eldritch Blast and do not establish the Fire Bolt multiclass dice boundary. |
| Original #312 delegated local Auth harness and Fire Bolt P2 fixture at 26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254 | Source asserts Fire Bolt identity for the successful race outcome. The P2 fixture projects classLevel from the progression column and checks a class-level-5 row. The reviewed source provides neither an independently established total level nor a noncritical damageDice assertion for the race outcome. |
| Phase 1I foundation status | The preserved Fire Bolt smoke covers spending an Action without spending a slot and duplicate replay. It does not record the class/total split and noncritical dice result required here. |

The reviewed evidence leaves the class-4/total-5 case unresolved. No new signed or hosted test ran.

### Independent inputs for the offline multiclass fixture

The original Eldritch Blast candidate migration has the same public blob in #309 and #312 (a41e34c545e7c84c607b383061847b048fa1a764). It reads one progression class level and explicitly leaves multiclass total-level support for later verification. It supplies no independent runtime fixture for Fire Bolt. The offline fixture now models Wizard 4 and Fighter 1 as separate synthetic inputs. It selects Wizard 4 as the casting level and sums both classes to establish total level 5, then applies the extracted historical tiers to each input. The expected noncritical dice are 1d10 and 2d10, respectively. A supported runtime authoring route remains unresolved.

### Cure Wounds slot and Action spending

The legacy v1 hardening migration at public blob 6bdb8e82d68bc6fea676a2026ca323565bfea5ae matches the candidate and both original #309/#312 trees. Its Cure Wounds path checks Action availability and legal slot level, rejects zero or multiple eligible pools, and locks the remaining slot row. After healing, it decrements that selected slot by one and clears the caster's Action. The new offline regression verifies the order of those source statements. Recovered-body equivalence, concurrent behavior, and current runtime behavior remain open.

### Cure Wounds duplicate return and historical smoke

The Phase 1I foundation status reports one heal, one level-1 slot spend and a spent Action on the initial cast. It records no second heal or slot spend on duplicate replay. The pinned public legacy v1 body (6bdb8e82d68bc6fea676a2026ca323565bfea5ae) returns the existing result or a pending marker on the duplicate path before healing, slot decrement, Action clearing, or command result writes. The offline test checks this ordering. The smoke does not report a separate post-replay Action-state comparison. Current runtime behavior and recovered-source equivalence remain open.

### Cure Wounds and zero-HP recovery

The Phase 1I smoke records restoring a defeated ally from zero HP and clearing the encounter defeat flag. The healing helper in the later Chill Touch migration (dee0539d8f5401af0ed8cdb08891a1db135db1cb) matches the candidate and originals #309/#312. Its normal path caps resulting HP and clears defeat. The blocked path returns the prior HP and defeat flag before the update. The normal source update does not condition the flag on positive resulting HP, so the positive-healing smoke does not establish what should happen on zero effective healing. The offline check pins the two paths. Current runtime and recovered-source equivalence remain open.

### Cure Wounds when Chill Touch blocks healing

The pinned legacy v1 cast attaches the helper's result under healing and proceeds to spend the selected slot and caster Action. The original combat page reads healing.healingPrevented and reports that Cure Wounds was cast but the target could not regain HP, with the remaining slots when supplied. The offline check ties the returned helper data to the spend and UI message. Phase 1Q records historical prevention and defeated-state preservation, including at 0 HP. The receipt does not independently establish both caster resource deltas for the blocked-heal case at this exact candidate head. Recovered-source equivalence and current runtime remain open.

### Chill Touch healing-block expiry

The pinned Chill Touch migration (dee0539d8f5401af0ed8cdb08891a1db135db1cb) starts the block with two source-turn-end triggers. The end-turn function filters by encounter and source participant, deletes matching effects at one, then decrements matching effects above one. The cast turn end therefore leaves one trigger and the next source turn end removes the effect. The Phase 1Q rollback receipt records decrement, expiry, and restored healing. The offline test pins that order and source selection. Current runtime and recovered-source equivalence remain open.

### Chill Touch recast and effect ownership

The matching public Chill Touch migration (dee0539d8f5401af0ed8cdb08891a1db135db1cb in the candidate, #309 and #312) keys the upsert by target and effect. A successful same-caster recast refreshes the existing row with the source and a new two-trigger duration. The cast checks for a still-active block from a different caster and rejects that overlap as GM-assisted. The offline test pins the upsert and cast guard. It leaves concurrent recast behavior and current runtime acceptance open.

### Phase 1Q coverage of refresh and overlap

The Phase 1Q status (public blob c82e4780887e13ba24cfc4d8df04765d17ef527b) records request idempotency, healing prevention, decrement and expiry, and restored healing. Request idempotency is evidence about a repeated request. Refresh requires a successful new cast while the old effect is active, and the status does not record that case. The historical Node validator (f136b8a1e0a27453bd1d738a614d0b5003105b4f) checks for the different-caster rejection message in the migration text. It does not execute that path. The reviewed evidence leaves both fresh-cast cases open at runtime, including whether rejection preserves the existing effect and caster resources.

### Blocked Healing Word compared with Cure Wounds

The pinned v13 migration (9493093d49324b51557214efd29f6732c3b0d625 in the candidate, #309, and #312) passes through the shared healing helper's result and spends the selected spell slot even when healing is blocked. Healing Word clears the Bonus Action. Cure Wounds clears the Action. The historical combat page reports blocked Healing Word and explicitly says the Action is unchanged. The offline check covers the v13 output, one-slot spend, and Bonus Action write. Current runtime and recovered-source equivalence remain open.

### Common one-slot-per-turn guard

The Phase 1V migration (9493093d49324b51557214efd29f6732c3b0d625 in the candidate, #309 and #312) calls the same guard from the public Cure Wounds wrapper and from Healing Word before its slot spend. The guard skips cantrips, locks the encounter row and checks for a positive-slot spell-cast log entry for the same encounter, round, turn and actor under a different request ID. The offline regression pins the guard scope and Healing Word call order alongside the existing wrapper assertions. Signed cross-spell ordering, current runtime behavior, and recovered-source equivalence remain open.

### Phase 1V coverage of cross-spell ordering

The Phase 1V rollback summary (public blob 5a638dfb4c24d902c68e36022fe0a7185d99724a) records rejection of Cure Wounds and other slotted paths after a slotted cast. It also records the reverse order blocking Healing Word without spending its Bonus Action. Healing Word plus an Action cantrip remained legal in either order. The summary gives no per-spell state snapshots for all rejection cases and records no successful slotted heal on a subsequent turn. The guard's encounter, round, turn-index and actor filters supply source evidence for that boundary. Current runtime and recovered-source equivalence remain open.

### Turn advancement and the shared slot guard

The Vicious Mockery turn-writer migration (19dfdcbee1d57d6c8e9c0bde1793e8d1ab8af3b7 in the candidate, #309 and #312) advances the initiative position, increments the round on wrap, writes the zero-based position as turn_index, and resets the next participant's Action and Bonus Action. The healing slot guard compares both round and turn index. A prior-round cast therefore falls outside its lookup even when the same actor and turn index recur. The offline test pins these source assignments. A successful later-turn heal with an otherwise eligible slot remains unverified at runtime.

### Later-round slotted healing coverage

The public Start/Resume fixture (714a8cb0bd1fe806016cfcfb6e175869bb45c92c, cases 19–21) encodes a valid Healing Word cast after encounter activation and another after resume. Neither case spans a round wrap with a prior same-caster slot spend. The v13-to-v12 fixture (0a42b8e8ca49b14298912cdc6435dfaad016c21f, case 35) exercises End Turn with a delegated Vicious Mockery cantrip. Its check addresses cast ordering, without a second slotted heal. These are fixture-source observations. Together with the Phase 1V receipt they leave the later-round cast open. A future disposable fixture needs the same actor and turn index in consecutive rounds, adequate slots for both casts, and assertions for the first spend, same-turn denial, and one further spend after the wrap.

### Historical healing dice and modifier

Cure Wounds rolls two d8s per slot level in the legacy migration (6bdb8e82d68bc6fea676a2026ca323565bfea5ae). Healing Word rolls two d4s per slot level in v13 (9493093d49324b51557214efd29f6732c3b0d625). Both add the casting modifier once after the dice loop and clamp the requested total at zero before calling the healing helper. The pinned blobs match #309 and #312. The offline regression covers the formula, while actual HP restored still depends on the helper and target state.

### Historical healing casting ability

Both pinned resolvers prefer a nonblank assignment casting stat and fall back to the class profile. Both fetch the character's corresponding ability score and compute its modifier with a default score of 10. Historical Cure Wounds admits the six ability keys after requiring a class casting profile. Healing Word also requires the selected ability to match the profile and accepts only INT, WIS, or CHA. The source files match #309 and #312. The offline test preserves this distinction without changing either resolver. Runtime behavior for blank or mismatched assignment stats remains open.

### Existing casting-ability fixture coverage

The Phase 1V rollback summary records 2d4 + WIS and upcast scaling, with a prepared Cleric/Wisdom assignment. The public Start/Resume Healing Word setup (67d006fe18b3675e587500378956663c02f36f52) also supplies the same Wisdom value on both the assignment and modeled profile. These cases cannot distinguish assignment-derived Wisdom from profile fallback. The historical validator checks the mismatch guard in the resolver source. The reviewed evidence leaves two runtime cases open: a blank assignment stat with a valid Wisdom profile, and a nonblank stat different from that profile. A future disposable receipt would need to capture the reported ability for the fallback case and the rejection with unchanged slot and Bonus Action for the mismatch.

### Historical healing class-list checks

Both pinned resolver bodies require a class-sourced assignment and a canonical casting profile. Healing Word v13 also compares the assignment source label with the profile's class name and checks that name against the catalog spell's class list. The legacy Cure Wounds body has no equivalent explicit label or catalog membership check. That comparison is limited to the two resolver bodies. Assignment creation may enforce additional constraints upstream. The offline assertions preserve the distinction in the matching #309/#312 source. Runtime behavior remains unverified.

### Forge class spell assignment metadata

The original Forge v2 migration (84bae166ca2e6332cf40b57e60b039cd7a3a7181 in the candidate, #309, and #312) checks that a selected starting spell belongs to the chosen class before inserting its assignment. The writer sets the source type to class, takes the source label from the selected class name, and records that class's casting ability. This establishes an upstream class-list check for the traced creation path. Other assignment writers and current runtime behavior remain open.

### Historical post-creation spell assignments

The level-up v3 base writer (ba4443302d37bb99532695e438bd1c0d0f1e4e5c in the candidate, #309 and #312) checks the preferred spell version and uses a level-specific access helper before insertion. Like the traced Forge create path, it supplies the class name and casting ability. It also supplies a class key and records the access result in the assignment payload. The resulting class label alone does not identify which access rule granted the spell. The offline regression preserves that distinction. Runtime behavior remains open.

### Level-up access reasons and precedence

The pinned helper (ba4443302d37bb99532695e438bd1c0d0f1e4e5c in the candidate, #309, and #312) checks the base class list first. It then evaluates Magical Secrets for XPHB Bards at level 10 or above and checks background-expanded names using normalized spell names. It returns distinct reasons for these paths and null when none matches. The offline regression preserves that order. The recorded access reason establishes why the historical writer could grant the spell. Cast-time acceptance for expanded access remains a separate question.

### Expanded acquisition and Healing Word cast evidence

The public starting-spells fixture (d56ed5ea44289bbb20720c1323f9b22f362b31c5) represents background-expanded choices. The progression validator checks the Magical Secrets and background-expanded branches in source. The Healing Word Start/Resume fixture (67d006fe18b3675e587500378956663c02f36f52) uses a prepared Cleric assignment and a Cleric profile. The reviewed cases leave expanded-access casting unverified. The pinned v13 resolver checks the canonical class against the spell catalog list and does not consult the stored accessType. That source predicts rejection when the class is absent from the catalog list, even if a historical writer recorded expanded access. A matching runtime receipt remains open.

### Healing Word target distance and sight

The pinned v13 migration (9493093d49324b51557214efd29f6732c3b0d625 in the candidate, #309 and #312) assigns self distance zero and clear sight. For another target it uses the shared targeting context, requires clear sight, then rejects distances greater than 60 feet before healing. Phase 1V describes the same target contract. Its rollback summary does not separately list exact-range, out-of-range, and obstructed-target outcomes. The offline regression records the source ordering. Runtime evidence for those boundaries remains open.

### Healing Word distance boundary

The original targeting migration (711c3fee3138450b184cd95096138fca31de7e0e in the candidate, #309 and #312) derives axial hex distance from participant coordinates and returns five feet per hex. The offline check pins that projection. For clear targets at 12 and 13 hexes, v13's strict greater-than-60 range check distinguishes 60 feet from 65 feet. The reviewed Phase 1V summary and Start/Resume fixture do not capture that pair. No new runtime case ran.

### Healing Word line-of-sight input

The pinned targeting migration (711c3fee3138450b184cd95096138fca31de7e0e in the candidate, #309 and #312) walks the hex line after skipping the caster's starting hex. It checks objects on the encounter map and marks sight blocked when an object blocks line of sight or provides total cover. Partial cover is recorded separately. The helper projects the result as hasLineOfSight, which v13 checks before healing another target. The offline regression verifies this source chain. A current-runtime pair with equal distance and different obstruction remains open.

### Healing Word obstruction fixture coverage

The Start/Resume fixture (714a8cb0bd1fe806016cfcfb6e175869bb45c92c) passes the caster as the target in its cast helper and in the explicit race call. Those casts take the self-target shortcut, so the fixture does not exercise the shared line-of-sight helper for an ally. The Phase 1V status describes visible targeting but does not record a paired clear and obstructed ally outcome at equal range. A disposable follow-up can hold caster, target, distance, and slot level fixed across cases and vary only the blocking object. The receipt should record successful healing on the clear path and unchanged HP, slot, and Bonus Action on rejection. No such runtime pair was executed here.

### Cure Wounds touch range

The candidate and original #309 and #312 carry the same v1 resolver migration blob (6bdb8e82d68bc6fea676a2026ca323565bfea5ae). The resolver takes sight and distance from the shared targeting helper, requires clear sight, and rejects distances greater than five feet before applying healing. At five feet per hex, one hex passes the range condition and two hexes fail it. The offline assertions cover the conversion and check ordering. A signed runtime receipt for this boundary remains open.

### Cure Wounds signed fixture coverage

The original #317 [disposable signed-auth job](https://github.com/bob8675309/DNDNEXT/actions/runs/42095751316/job/127485206279) succeeded at `69e741d7c7d8874c22467e2d30791e30c009ff6e`. GitHub confirms success for the job. The log download returned HTTP 403, so individual output lines could not be rechecked. At that head, the script blob `70c42b593ff0d248be2debbeec149a11c27ba5a3` asserts that a signed Cure Wounds cast on an ally consumes exactly one Action and slot. The fixture blob `a67f3c44c757dde5b18222bdb2d2087172634b05` supplies clear sight and a constant five feet. This covers the five-foot resolver input under signed auth. The offline check pins the fixture input. Real hex geometry and a signed ten-foot rejection remain open.

### Cure Wounds resolver in the signed fixture

The #317 signed job loads the legacy resolver fixture (blob `47f7053a16a756d054feb6772027e311963001ff`). Its public v1 wrapper calls the slot-cast check and delegates to `encounter_cast_spell_v1_pre_1v`. The delegated body matches the #309/#312 v1 migration body after removing one Fire Bolt routing comment, including the sight check, strict five-foot limit, and healing call in that order. The offline comparison covers the full delegated body. The signed fixture still supplies a fixed five-foot targeting result. A signed ten-foot rejection with real geometry remains open.

### Cure Wounds dispatch from v9

The #317 signed script calls v9. The pinned fixture (blob `47f7053a16a756d054feb6772027e311963001ff`) routes XPHB Cure Wounds through v9 → v8 → v7 → v6 → v6_pre_1v → v5 → v5_pre_1v → v4 → v3 → v2 → v1 → v1_pre_1v. The offline check verifies the relevant spell key branches, wrapper calls, and unchanged forwarding of the five RPC arguments. The signed evidence still covers a fixed five-foot input. A ten-foot rejection using real targeting geometry remains open.

### Cure Wounds write order

The archived v1 body (blob 6bdb8e82d68bc6fea676a2026ca323565bfea5ae in #309 and #312) inserts a command request before targeting. It locks the eligible spell-slot row before rejecting distances greater than five feet. The offline check verifies that healing, slot decrement, Action spend, combat log, encounter version increment, and stored request result follow the range check in that order. The early request insert makes rollback part of the runtime contract. A signed ten-foot rejection with unchanged HP, slot count, Action, combat log, encounter version, and request ledger remains unverified.

### Request cleanup after a rejected Cure Wounds cast

The passing #317 signed job's script (blob 70c42b593ff0d248be2debbeec149a11c27ba5a3) checks that an outsider Cure Wounds denial leaves no row for the attempted request ID and leaves one slot available. The same script checks for absent request rows on its GM-assisted cases. Its hidden-target Cure Wounds case checks rejection and slot state and passes an inline request ID without a corresponding ledger assertion. The offline test pins the outsider assertion to its specific request ID. Job logs were unavailable in the earlier review. A signed range rejection and its request cleanup remain unverified.

### Where the historical outsider cast is denied

The #317 fixture's slot-turn guard checks prior slot use. The delegated v1_pre_1v body inserts the command request, then checks participant control before targeting. The signed script verifies the outsider lacks control and expects the resolver's control-denial message. The offline check pins the ordering and message in fixture blob 47f7053a16a756d054feb6772027e311963001ff. Together with the signed script's request-row assertion, this identifies coverage for cleanup after a control denial. Cleanup after a ten-foot range denial remains unverified.

### Where the historical hidden-target cast is denied

In fixture blob 47f7053a16a756d054feb6772027e311963001ff, the delegated v1 body checks hidden-target visibility after reserving the command request and checking caster control, before geometry and slot spend. The signed script at blob 70c42b593ff0d248be2debbeec149a11c27ba5a3 expects the hidden-target error from the direct controller's cast and checks the remaining slot. Its separate visibility query uses the outsider account. The hidden-target cast uses an inline request ID, leaving cleanup of that particular row unverified. The offline test pins the source order without executing a cast.

### Legacy and guarded replay evidence

The archived #317 v1 body returns a stored request result before fresh-cast control and visibility checks. The historical signed script (blob 70c42b593ff0d248be2debbeec149a11c27ba5a3) labels its cached-result assertions after authorization changes as expected unsafe baseline behavior. Its slot and log assertions cover repeated writes, while the result assertions record a separate disclosure concern. The guarded candidate script (blob 71219baf286a9fd12cb403dcb93d76defae55432) asserts that an authorized exact replay returns the original result without repeating the cast and that a later loss of target visibility causes rejection. These are separate fixture contracts. This review used source and the historical job receipt. It did not rerun either signed fixture or establish present deployment behavior.

### Guarded replay job-step receipt

[Original #317 job 127485206279, step 7](https://github.com/bob8675309/DNDNEXT/actions/runs/42095751316/job/127485206279#step:7:1) completed successfully at head 69e741d7c7d8874c22467e2d30791e30c009ff6e. At that head, the workflow blob ccecd4cc41aca9675f5cc98130a1f6181c5cdfd2 loads guarded fixture blob 8c4fc561b79910de0c9335e9f09bda999a7fee3c and runs script blob 71219baf286a9fd12cb403dcb93d76defae55432 in that step. The offline test checks that workflow wiring. GitHub step metadata confirms completion. Individual log lines remain unverified, and the receipt applies to the disposable candidate.

### Guarded fixture spell entry points

The guarded script sends its spell cases through p13_candidate_cast_spell_v1. Both spell assignments resolve to XPHB Cure Wounds in the disposable seed (blob a67f3c44c757dde5b18222bdb2d2087172634b05). The candidate delegates fresh casts to legacy v9. The script separately asserts that an authenticated direct call to v9 receives a permission denial in the scratch configuration. The offline check ties the two assignments to Cure Wounds and verifies the candidate-to-v9 forwarding in source. This receipt covers that fixture's Cure Wounds path. Signed guarded replay coverage for the other spell adapters remains unverified by this job.

### Direct-v9 grant and signed denial

The #317 disposable guarded fixture (blob 8c4fc561b79910de0c9335e9f09bda999a7fee3c) revokes direct v9 execution and fails setup if the authenticated role still has that privilege. The signed script (blob 71219baf286a9fd12cb403dcb93d76defae55432) asserts SQLSTATE 42501 for an authenticated direct v9 call. The offline check ties these assertions to the same RPC in the historical source. This evidence covers the disposable v9 boundary. The current deployment and direct calls to other versioned wrappers remain unverified by this check.

### Other legacy wrapper privileges in the disposable seed

The #317 seed (blob a67f3c44c757dde5b18222bdb2d2087172634b05) loads the archived wrapper definitions before revoking function privileges across the public schema for PUBLIC, anon, and authenticated. It explicitly grants authenticated spell execution only on v9. The guarded fixture then revokes direct v9 execution. The offline check preserves that setup order and the single explicit spell grant. The remaining wrappers are covered by the schema-wide reset in source. Individual signed denials for those wrappers and current deployment privileges remain unverified.

### Core-action and spell entry permissions

The disposable guarded fixture (blob 8c4fc561b79910de0c9335e9f09bda999a7fee3c) grants authenticated execution on both candidate RPCs and checks that the authenticated role cannot execute either corresponding legacy RPC directly. The signed script (blob 71219baf286a9fd12cb403dcb93d76defae55432) expects SQLSTATE 42501 for both direct calls and checks success through the guarded core-action entry. The offline check preserves those grant and denial assertions alongside the existing v9 check. The historical receipt remains limited to the disposable fixture.

### Spell and core-action replay intent

The #317 guarded fixture (blob 8c4fc561b79910de0c9335e9f09bda999a7fee3c) records family and version for both entries. Spell intent also records legacy handler, assignment, target, slot level, and spell key. Core-action intent records the action and passes no target. The shared guard compares stored family and canonical intent before returning a cached result. The signed script (blob 71219baf286a9fd12cb403dcb93d76defae55432) asserts that exact repeats return the original result and that changed spell target and slot together, a changed core action, and a cross-family request conflict are rejected. The combined spell case leaves the individual field effects unresolved. The new offline check preserves the source field mapping.

### Assignment-only replay coverage

The guarded script at blob 71219baf286a9fd12cb403dcb93d76defae55432 keeps the assignment fixed in its combined target-and-slot mismatch case. The cross-encounter conflict changes assignment alongside actor and encounter, and the core-to-spell conflict changes command family. The seed at blob a67f3c44c757dde5b18222bdb2d2087172634b05 contains two assignments for the same caster and XPHB Cure Wounds catalog entry. The guard records the assignment in canonical intent in source. The historical signed receipt leaves a change to that field alone unverified.

### State assertions after successful replay

The guarded script (blob 71219baf286a9fd12cb403dcb93d76defae55432) checks cached-result equality and one spell-cast log entry after sequential spell replay. It checks the slot balance and completed guard row immediately after the first cast, before that replay. The core-action case checks Action expenditure after the first Dash, cached-result equality after replay, and one core-action log entry after the subsequent rejection cases. The concurrent identical spell case separately checks equal responses, a one-entry log increase, an exhausted slot from a starting balance of one, and exactly one completed guard row. These assertions leave direct before-and-after HP and encounter-version checks open for successful replay. The evidence comes from the pinned script and the previously verified historical job step.

### Cast versus Dodge race and R1 scope

Case 64 of the historical guarded script (blob 71219baf286a9fd12cb403dcb93d76defae55432) starts two authorized commands with distinct fresh request IDs against one participant's available Action. It accepts either winner and asserts one success, one Action-already-spent denial, one new combat log entry, and an unavailable Action. The case does not branch on which command won to assert the corresponding slot balance. This is bounded evidence of shared Action serialization in the disposable fixture. R1 concerns fail-closed handling of unverifiable historical requests, which this fresh-command race does not exercise. The case also leaves lock ordering across other command families unverified.

### R1 rejection of an unverifiable legacy request

Case 61 of the guarded script (blob 71219baf286a9fd12cb403dcb93d76defae55432) expects P13_REQUEST_REJECTED for a legacy request without verified intent. The fixture (blob 8c4fc561b79910de0c9335e9f09bda999a7fee3c) rejects that request before inserting a guarded command. The offline check preserves that source order. The historical signed case checks the rejection message and leaves case-specific post-denial row counts and resource balances unverified. Its evidence applies to the guarded candidate in the previously verified #317 job step.

### Post-denial state coverage for R1

The guarded spell script (blob 71219baf286a9fd12cb403dcb93d76defae55432) checks the R1 error in case 61. Its explicit checks for an absent guarded row, unchanged combat-log count, and unchanged slot balance belong to case 68, a fresh cast denied after overlapping permission revocation. The turn/move/reaction script (blob a3cef4efadf826c765c8032497e7953e50dfebe5) also asserts R1 rejection for a reaction in case 77. Both R1 cases leave the original request row, guarded row count, and applicable resource balances without case-specific before-and-after assertions. The reaction case is source evidence in this review pending confirmation of its signed job wiring.

### Reaction R1 signed job receipt

At original #317 head 69e741d7c7d8874c22467e2d30791e30c009ff6e, the successful [job step 7](https://github.com/bob8675309/DNDNEXT/actions/runs/42095751316/job/127485206279#step:7:1) loads the guarded turn/move/reaction fixture (blob cf7914e95a1b9b36243689426c86cfb4fc12e7bd) and runs the signed script containing case 77 (blob a3cef4efadf826c765c8032497e7953e50dfebe5). The offline workflow check now covers this invocation. Step metadata and pinned workflow source establish the historical receipt. Individual log output and R1-specific post-denial state remain unverified.

### End Turn and reaction R2 coverage

The historical #317 signed script (blob a3cef4efadf826c765c8032497e7953e50dfebe5) accepts exact End Turn replay in case 75. Case 76 checks rejection when the cached next participant becomes hidden and separately checks denial when the original requester loses control. Case 77 checks denial after the original requester loses control for a cached reaction pass. Its legacy reaction request rejection is the separate R1 assertion. The offline test pins those distinct R2 expectations. Reaction result visibility changes and state after the denied replays remain open in these cases.

### Reaction visibility changes and replay

The archived turn/move/reaction fixture (blob cf7914e95a1b9b36243689426c86cfb4fc12e7bd) passes the reaction window's mover as the guarded target before returning a cached Pass result. Its signed script checks exact Pass replay and denial after requester revocation. The separate unarmed attack script (blob 563ab0bf9dc9bd82e3ceed316b2544035326ebcc) asserts in case 99 that a fresh request against a hidden mover is rejected and preserves window status and HP. That test uses a fresh request ID. The historical cases reviewed leave replay after a visibility-only change unverified.

### Mover visibility before cached reaction Pass

The archived reaction fixture (blob cf7914e95a1b9b36243689426c86cfb4fc12e7bd) resolves the mover from the reaction window and passes it as the target to the shared guard. The guard (blob 8c4fc561b79910de0c9335e9f09bda999a7fee3c) checks target visibility before reading the cached command. The offline test checks this source chain. The historical signed cases still leave a visibility-only change after a completed Pass unverified.

### Unarmed attack and Pass replay guard

The archived unarmed fixture (blob bef16ebbf3328119280573b42deecc5f86fa3415) uses the same reaction family and reactor/mover arguments as Pass, with an explicit attack intent. It checks the shared guard before returning cached results or entering fresh window resolution. This fixture limits attacks to the unarmed path. The signed script asserts exact replay and rejection after reactor control is revoked in cases 96 and 97. Case 99 checks a fresh hidden-mover rejection. A visibility-only change after a completed unarmed attack remains unverified by those cases.

### State after Pass and unarmed attack replay

Pass case 73 (blob a3cef4efadf826c765c8032497e7953e50dfebe5) checks that the initial result reports no reaction spend and that the window resolves. It checks response equality on exact replay, denies a fresh request for the resolved window, then verifies one Pass log entry. Unarmed cases 95–97 (blob 563ab0bf9dc9bd82e3ceed316b2544035326ebcc) check the reaction budget, window status, and attack log after the initial attack. They check response equality on exact replay and unchanged target HP after both the replay plus fresh-request denial and the later revoked-requester denial. The unarmed replay case leaves a direct post-replay attack-log count and reaction-budget check open. Pass leaves a direct post-replay reaction-budget check open.

### Unarmed reaction signed job receipt

The pinned workflow at original #317 head 69e741d7c7d8874c22467e2d30791e30c009ff6e loads fixture blob bef16ebbf3328119280573b42deecc5f86fa3415 and runs signed script blob 563ab0bf9dc9bd82e3ceed316b2544035326ebcc in [job step 7](https://github.com/bob8675309/DNDNEXT/actions/runs/42095751316/job/127485206279#step:7:1). GitHub records that step as successful. The existing offline wiring check now covers these two commands. Individual case log lines remain unverified. The receipt covers the disposable fixture.

### Unarmed and equipped reaction inventory inputs

The unarmed fixture (blob bef16ebbf3328119280573b42deecc5f86fa3415) rejects an inventory item and forwards a null item to the original reaction resolver. The equipped fixture (blob 75e502f09a3e955bbdd93fa0aeaf0b3e27243e77) requires an inventory item, binds it to replay intent, and forwards it to the same resolver. The offline check preserves both input contracts. Equipped script case 122 (blob 847317348d26baecb9c615c4bcd2367781b63f0c) asserts exact replay and rejection of a changed weapon ID. The source comparison leaves concurrent equip or ownership changes unverified.

### Equipped reaction signed job receipt

At #317 head 69e741d7c7d8874c22467e2d30791e30c009ff6e, the pinned workflow (blob ccecd4cc41aca9675f5cc98130a1f6181c5cdfd2) loads the equipped fixture (blob 75e502f09a3e955bbdd93fa0aeaf0b3e27243e77) and runs the signed script (blob 847317348d26baecb9c615c4bcd2367781b63f0c) in successful [job step 7](https://github.com/bob8675309/DNDNEXT/actions/runs/42095751316/job/127485206279#step:7:1). The offline check now preserves that sequence. The step receipt covers the disposable fixture. Individual case logs and production behavior remain unverified.

### Equipped and unarmed replay state

Equipped case 122 (script blob 847317348d26baecb9c615c4bcd2367781b63f0c) checks identical responses on sequential replay and one attack log entry before the changed-item denial. It leaves direct post-replay HP and reaction-budget checks open. In case 123, concurrent identical requests return equal responses, and the helper verifies target HP against the reported roll, a spent reaction, and one attack log entry. The case also verifies one completed guarded request row. Unarmed case 96 (script blob 563ab0bf9dc9bd82e3ceed316b2544035326ebcc) checks identical responses and target HP after both the replay and a fresh-request denial. It leaves the post-replay attack-log count and reaction budget open. These cases describe the historical disposable fixtures.

### Reaction-window state after concurrent requests

Equipped case 124 (blob 847317348d26baecb9c615c4bcd2367781b63f0c) and unarmed case 100 (blob 563ab0bf9dc9bd82e3ceed316b2544035326ebcc) require one success and a resolved-window error for the competing distinct request. Neither case reads the window row after the race. The equipped helper named status reads reaction availability, which is a participant field. The identical-request cases 123 and 101 check shared results and one completed guarded row without reading window status. Unarmed case 102 reads the stored window choice after Pass and Attack compete, then checks that HP matches that choice and that exactly one reaction event was logged. It leaves the literal window status and equality between stored choice and the winning response unverified.

### Already-spent reaction coverage

Historical #317 unarmed case 98 (blob 563ab0bf9dc9bd82e3ceed316b2544035326ebcc) sets the reaction unavailable before a fresh attack. It expects the spent-reaction error, a pending window, unchanged target HP, and zero original request rows for the encounter. The equipped script (blob 847317348d26baecb9c615c4bcd2367781b63f0c) checks reaction consumption on success and preservation on an unequipped-item denial, leaving a dedicated spent-reaction negative open. Pass case 73 (blob a3cef4efadf826c765c8032497e7953e50dfebe5) checks that Pass reports no reaction spend. It does not establish Pass behavior when the reaction is already unavailable. Case 98 also leaves a direct count of guarded request rows open.

### Reaction budget check and write order

The archived resolver (blob a68db51080e97da134b1985fb2a14b03323ad94d) inserts the original request before calling the attack helper. The helper (blob f70585c121d55211945e42034d60d623f610a699) rejects a spent reaction before applying damage or updating reaction availability. Window resolution and combat logging follow the helper call. The offline test pins this order. Historical case 98 checks that the early original request insert does not survive the denial. The guarded request row remains outside that case's assertions.

### Guarded and original reaction request order

For a fresh unarmed request, the shared guard (blob 8c4fc561b79910de0c9335e9f09bda999a7fee3c) inserts a guarded row before returning to the wrapper. The wrapper (blob bef16ebbf3328119280573b42deecc5f86fa3415) validates the pending window, calls the original resolver with the same request ID, and stores the guarded result only after the resolver returns. The original resolver inserts its own request before checking the attack budget. The offline assertion preserves this source sequence. Historical case 98 checks rollback of the original request row. A direct assertion that the guarded row also rolls back remains open.

### Guarded request cleanup after resolved-window denial

Pass cases 73 and 79 (blob a3cef4efadf826c765c8032497e7953e50dfebe5), unarmed cases 96, 100 and 102 (blob 563ab0bf9dc9bd82e3ceed316b2544035326ebcc), and equipped case 124 (blob 847317348d26baecb9c615c4bcd2367781b63f0c) assert the resolved-window error. Each passes the fresh request ID inline and leaves absence of the denied request's guarded row unverified. The separate count of one completed row for an identical successful request establishes only that request's completed state.

The offline checks pin the shared sequence across Pass, unarmed and equipped wrappers. After guard entry and the cached-result branch, the wrapper locks the window and rejects a nonpending window before invoking the resolver or storing a result. This source sequence leaves transaction cleanup for the denied request open as a direct signed assertion.

### Equipped attack denial and request cleanup

Historical equipped case 119 (blob 847317348d26baecb9c615c4bcd2367781b63f0c) expects the unequipped-item error, an available reaction, target HP of 20, and zero opportunity-attack combat log entries. Its request ID is generated inline. The case leaves both request tables and the reaction window row unverified. The zero combat log count does not measure request cleanup.

The archived attack helper (blob f70585c121d55211945e42034d60d623f610a699) rejects a missing weapon profile before the attack roll, damage application, and reaction spend. The guard and original resolver insert their request rows before the helper runs. The new offline check pins the helper's order. Direct signed rollback assertions for those rows remain open.

### Ranged weapon denial order

Historical equipped case 120 (blob 847317348d26baecb9c615c4bcd2367781b63f0c) expects the melee-or-unarmed error, an available reaction, and target HP of 20. It leaves combat-log cardinality, window state, and request-row cleanup unverified. The archived helper (blob f70585c121d55211945e42034d60d623f610a699) explicitly rejects a ranged profile before checking weapon reach or calling the attack-roll helper. The offline test preserves that order.

### Equipped melee reach boundary

The archived attack helper (blob f70585c121d55211945e42034d60d623f610a699) uses the equipped profile's reach, defaults to five feet when that field is null, and rejects distances strictly greater than the selected reach before rolling. The offline test preserves the comparison and its position.

Historical equipped case 124 (blob 847317348d26baecb9c615c4bcd2367781b63f0c) uses the reach-tagged weapon and asserts a successful attack at five feet. Its competing request exercises the resolved-window denial. Acceptance at the extended reach boundary and denial beyond it remain open in this signed fixture.

### Weapon profile Reach property

The archived profile (blob 3ecea17f0ed8cad43554a1c416f2adb48a048888) initializes reach to five feet and treats a missing or non-array property field as an empty array. An array element whose first pipe-delimited field is exactly `R` sets reach to ten feet. The profile exposes that value as `reachFt`, which the archived opportunity-attack helper consumes. The offline test pins that mapping. Historical case 124 records a successful attack at five feet and leaves the derived ten-foot value and the extended boundary unverified at runtime.

### Thrown weapon range and melee reach

The archived weapon profile (blob 3ecea17f0ed8cad43554a1c416f2adb48a048888) detects the `T` property and parses a numeric normal/long range pair. It preserves that pair for a thrown profile and resets both values to melee reach for a profile that is neither ranged nor thrown. It exposes reach and both range values as distinct fields. The offline check pins these source rules. The archived equipped reaction script (blob 847317348d26baecb9c615c4bcd2367781b63f0c) leaves this thrown-range behavior unverified in signed testing.

### Thrown melee weapon distance by attack type

The archived opportunity-attack helper (blob f70585c121d55211945e42034d60d623f610a699) caps an equipped melee attack at profile reach even if the profile carries a thrown range. The archived ordinary weapon attack (blob 184387647eb2cd0391fac90afe1d119b946aa25c) can use the thrown range beyond melee reach. It rejects distances above long range and applies the long-range disadvantage condition above normal range. An offline source check preserves the two paths. The historical equipped reaction fixture leaves the thrown melee case beyond reach unverified in signed testing.

### Ordinary weapon attack disadvantage input

The archived ordinary weapon attack (blob 184387647eb2cd0391fac90afe1d119b946aa25c) combines Dodge and long range with boolean OR, treating null Dodge as false. It passes one base disadvantage flag to the shared attack-roll helper and reads the final disadvantage flag from the helper result. The offline test pins this handoff. A signed case exercising both causes together remains unverified in this review.

### Guiding Bolt cancellation against base disadvantage

The archived shared roll helper (blob b2c5a074068257bcc879c9156aa199d81a97c593) combines base disadvantage and Vicious Mockery with boolean OR. When Guiding Bolt advantage coincides with either cause, both effective flags are false and the helper uses the first d20 without a second roll. The offline check pins the source logic. Historical signed case 109 (blob ae9551a67adc98004cfee594ffe0d86e28202651) checks Guiding Bolt and Vicious Mockery cancellation. Cancellation driven solely by the ordinary attack's Dodge or long-range input remains unverified in signed testing.

### Guiding Bolt effect consumption before cancellation

The archived roll helper (blob b2c5a074068257bcc879c9156aa199d81a97c593) deletes the selected Guiding Bolt effect when found, before calculating cancellation. The response derives consumption from the captured effect ID and reports cancellation independently. The offline test pins this order. Signed case 109 (blob ae9551a67adc98004cfee594ffe0d86e28202651) verifies consumption with Vicious Mockery cancellation. Consumption when only Dodge or long range cancels the advantage remains unverified in signed testing.

### Effect-consumption log count after replay

The historical roll script (blob ae9551a67adc98004cfee594ffe0d86e28202651) checks identical results, zero remaining effects, and exactly one encounter-wide `effect_consumed` entry after sequential Guiding Bolt replay in case 110 and concurrent identical requests in case 111. The offline test preserves both sets of assertions and the log filter. The historical count does not inspect the logged effect ID or its source participant.

### Guiding Bolt consumption log identity

The archived roll helper (blob b2c5a074068257bcc879c9156aa199d81a97c593) records the consumed effect ID and separates the effect's source participant from the attacker and target in the log detail. The event's actor column uses the effect source. The offline test preserves this mapping. The historical signed roll script (blob ae9551a67adc98004cfee594ffe0d86e28202651) counts consumption events, leaving those field values unverified.

### Vicious Mockery consumption log identity

The archived roll helper (blob b2c5a074068257bcc879c9156aa199d81a97c593) reads Vicious Mockery from the attacker. The consumption event uses the effect source as its actor and the affected attacker as its event target. Its JSON detail includes the consumed effect ID and separately records the target of the attack. The offline test preserves the mapping. Historical signed case 108 (blob ae9551a67adc98004cfee594ffe0d86e28202651) checks one consumed event and the resulting disadvantage. The values stored in the log fields remain unverified in that case.

### Selection among eligible timed effects

The archived roll helper (blob b2c5a074068257bcc879c9156aa199d81a97c593) selects Guiding Bolt on the target and Vicious Mockery on the attacker. Each query requires positive remaining target turn starts, sorts by creation time and then effect ID, and locks one row. Each deletion uses the ID of the selected row. The offline check preserves these source rules. The historical signed roll script (blob ae9551a67adc98004cfee594ffe0d86e28202651) checks simultaneous consumption of the two different kinds in case 109. Selection priority between multiple eligible effects of the same kind remains unverified in that script.

### Target-turn start and roll eligibility

The archived turn-start trigger (blob 0ba767d67b2ff08e1e0046cdd7b803471ba2a419) skips a null or unchanged active participant. For target-turn start effects on the incoming participant, it logs expiry and deletes rows with one tick left, then decrements rows with more than one tick. This removes final-tick effects from the archived roll helper's positive-counter selection while leaving decremented effects eligible. The offline check pins the trigger order. The archived turn-expiry race fixture seeds source-turn start effects. It leaves the target-turn start boundary unverified at runtime.

### Source-turn expiry and speed refresh

The archived turn-start trigger (blob 0ba767d67b2ff08e1e0046cdd7b803471ba2a419) selects final-tick effects by the incoming source participant, deletes the effect, and recomputes the affected participant's speed from canonical speed and remaining timed penalties, with a floor of zero. The offline check pins deletion before recalculation and the affected participant as the update target. The positive control in the archived race script (blob 374f59ebcdb186aa1bb2b6591557013a62127c69) asserts effect removal, one expiry log entry, and the incoming active participant. It leaves the resulting speed unverified.

### Timed speed penalty aggregation

The archived helper (blob `0ba767d67b2ff08e1e0046cdd7b803471ba2a419`) takes the maximum penalty among rows for the affected participant with positive remaining ticks. It reads digit-only `speedPenaltyFt` metadata, treats missing or nonmatching values as zero, and returns zero for an empty set. The offline test pins the aggregate, metadata rule, and row filters. The guarded movement fixture (blob `cf7914e95a1b9b36243689426c86cfb4fc12e7bd`) substitutes a constant zero for this helper. Movement with overlapping live penalties remains unverified by that fixture.

### Ray of Frost timed speed penalty

The archived spell dispatcher (blob `987671230ed760eeb01a336c4499eb237fb41006`) applies a one-tick source-turn-start effect to the target, using the caster as the source, and stores `speedPenaltyFt` as 10 on a Ray of Frost hit. It then recalculates the target's speed through the timed penalty helper. On a miss the result retains the prior speed and the miss branch contains no effect or speed write. The offline check covers both paths. A signed runtime comparison of these paths remains open in this review.

### Source-turn effect reapplication

The original migration has the same Git blob `f744a452d0a2208d226d05bb28519aac28b3ecf7` at both #309 and #312 heads and in this checkout. The source-turn writer uses the affected participant and effect key as its conflict identity. Reapplication updates the existing row with the new source, duration, expiry trigger, metadata, and application turn, and returns that row's ID. The offline check pins the conflict identity and assignments. Signed verification of two casters reapplying Ray of Frost to one target and the resulting expiry ownership remains open.

### Expiry after the source changes

The archived trigger (blob `0ba767d67b2ff08e1e0046cdd7b803471ba2a419`) uses the effect row's current source participant to select both final-tick expiry and longer-duration decrements. The expiry log records the incoming source as actor and the affected participant as target. Combined with the original writer's source replacement in blob `f744a452d0a2208d226d05bb28519aac28b3ecf7`, this means a different caster's reapplication shifts expiry to that caster's turn. The offline check pins the trigger predicates and log identity. The archived race fixture starts with preseeded effects and leaves the old-caster/new-caster turn sequence unverified at runtime.

### Shocking Grasp target-turn effect

The original Shocking Grasp migration shares blob `c2a56bdd7e0d6626dec0c16adb626d64075a9723` across the #309 and #312 heads and this checkout. The adapter applies `opportunity_attack_suppressed` on a hit, with the defender as the target, the caster as the source, and one target turn start remaining. The miss branch contains no suppression write. The offline check pins both branches. A signed hit/miss comparison for the suppression row remains unverified in this review.

### Shocking Grasp and opportunity attack offers

The original threat reach helper in blob `c2a56bdd7e0d6626dec0c16adb626d64075a9723` returns zero for a suppressed reactor before evaluating equipment. The archived movement function in blob `a68db51080e97da134b1985fb2a14b03323ad94d` requires positive threat reach before it can open a reaction window when the mover leaves reach. The offline test pins this handoff. The guarded movement fixture supplies a fixed five-foot reach, so it leaves this suppression case unverified at runtime.

### Suppression after a reaction window opens

The archived resolver (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) calls the attack helper only for the attack choice and before marking the window resolved. The archived attack helper (blob `f70585c121d55211945e42034d60d623f610a699`) checks the reactor's current suppression and raises before spending the reaction. The offline check pins this ordering. The guarded movement fixture exercises pass rather than the actual attack helper. A signed case applying suppression between window creation and resolution remains open.

### Active suppression lookup

The original lookup (blob `c2a56bdd7e0d6626dec0c16adb626d64075a9723`) requires a matching participant, a trimmed and lowercased effect key, and a positive remaining-turn count. The same migration's table constraint disallows zero-turn rows. The offline test pins both rules. The relevant signed runtime gap is a lookup after the final-tick row is deleted, with an active suppression row on a different participant as a control.

### Target-turn expiry trigger binding

The original Shocking Grasp migration (blob `c2a56bdd7e0d6626dec0c16adb626d64075a9723`) and the archived trigger fixture (blob `0ba767d67b2ff08e1e0046cdd7b803471ba2a419`) share the same trigger binding. An update must change the active participant to invoke the turn-start helper. The original function deletes final-tick effects by row ID for the incoming participant. The later archived function explicitly selects target-turn effects in that branch because it also handles source-turn effects. The offline check pins the binding in both versions and the original deletion. An end-to-end signed check restoring opportunity attack eligibility after this deletion remains open.

### Reaction reset before turn-start expiry

The original Ray of Frost migration (blob `f744a452d0a2208d226d05bb28519aac28b3ecf7`) and the archived turn and movement fixture (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) clear movement bonus and Disengage on the outgoing participant, restore reaction availability on the incoming participant, then update the encounter's active participant. That last update invokes the expiry trigger when the participant changes. The offline check pins the ordering and participant IDs in both versions. A signed test combining a spent reaction, expiring suppression, and a later opportunity attack remains open.

### Single-participant round wrap

The archived turn handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) counts undefeated participants, wraps from the last position to position one, and advances the round on that wrap. When only the current participant is eligible, the next participant ID stays the same. The archived expiry trigger (blob `0ba767d67b2ff08e1e0046cdd7b803471ba2a419`) requires an ID change, so that round increment alone does not tick turn-start effects. The offline check pins this source interaction. A signed same-participant wrap with a pending turn-start effect remains unverified.

### Source-turn-end effects on a single-participant wrap

The archived turn handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) deletes final-tick source-turn-end effects for the outgoing participant and decrements longer ones before selecting the next participant. This processing still runs when selection wraps to the same participant. The offline check pins the effects' outgoing-source scope and ordering. A signed same-participant wrap with both a turn-start effect and a source-turn-end effect remains unverified.

### End-turn replay and source effect ticks

The archived end-turn handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) returns the saved result for a completed duplicate before reaching source-turn-end expiry. The successful first execution saves its result under the request ID. The offline check pins the ordering for replay of the same completed request. A signed same-request comparison of remaining duration and expiry event count remains open.

### Turn-end expiry log attribution

The archived turn handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) records the effect source as actor and the affected participant as target in both turn-end branches. At target turn end, the outgoing participant is the target. At source turn end, the outgoing participant is the actor. Both events include the effect ID, key, expiry kind, and source participant in their detail. The offline check pins these mappings. Signed verification of those fields for a distinct source and target remains open.

### Original and archived Chill Touch expiry event

The original Chill Touch migration has blob `dee0539d8f5401af0ed8cdb08891a1db135db1cb` at both #309 and #312 heads. Its source-turn-end expiry insert matches the corresponding archived insert in blob `a68db51080e97da134b1985fb2a14b03323ad94d` after normalizing layout. The offline comparison covers the log columns, attribution, summary expression, and detail values. Signed verification of the resulting event remains open.

### Healing after Chill Touch expiry

The original healing helper (blob `dee0539d8f5401af0ed8cdb08891a1db135db1cb`) returns zero healing only when its lookup finds an active Chill Touch block for the target. Once expiry deletes that row, the helper applies healing up to maximum HP and reports the applied amount. The offline check pins the lookup and both return paths. Signed verification of the transition from blocked to successful healing remains open.

### Healing prevention attribution in spell results

The original healing helper (blob `dee0539d8f5401af0ed8cdb08891a1db135db1cb`) identifies the blocking effect row, its key, and its source participant in the prevented result. Archived Cure Wounds and Healing Word callers (blobs `47f7053a16a756d054feb6772027e311963001ff` and `81fe579c2053725cc6526538a7c46d81c2c98a7f`) embed the helper result directly as `healing`. The offline check pins the field mapping and handoff. Signed verification of the nested attribution remains open.

### Healing prevention attribution in spell-cast logs

Archived Cure Wounds and Healing Word (blobs `47f7053a16a756d054feb6772027e311963001ff` and `81fe579c2053725cc6526538a7c46d81c2c98a7f`) use the healer as the spell-cast event actor and the recipient as target. Both pass the spell result as event detail, preserving the Chill Touch source inside the nested healing record. The offline check pins the handoff. Signed verification of a logged healing block with a third participant as the effect source remains open.

### Healing spell log and command receipt continuity

Archived Cure Wounds and Healing Word (blobs `47f7053a16a756d054feb6772027e311963001ff` and `81fe579c2053725cc6526538a7c46d81c2c98a7f`) use the same result for spell-cast log detail, the command receipt keyed by request ID, and the returned value. The extended offline check verifies there is no result reassignment between the log insert and receipt write. Signed equality of the log, receipt, and response for a prevented heal remains open.

### Post-spend slot balance in healing receipts

Archived Cure Wounds and Healing Word (blobs `47f7053a16a756d054feb6772027e311963001ff` and `81fe579c2053725cc6526538a7c46d81c2c98a7f`) decrement the selected slot row and append its prior balance minus one, capacity, and recharge key to the result before logging or storing it. The extended offline test pins this order even when the nested helper result reports prevented healing. Signed verification that the receipt balance matches the slot row after a blocked cast remains open.

### Cure Wounds slot-pool selection

Archived Cure Wounds (blob `47f7053a16a756d054feb6772027e311963001ff`) counts rows for the caster at the requested slot level with a positive balance. Zero eligible rows and multiple eligible rows both raise before healing. The locked selection uses the same filters, so an exhausted or different-level pool does not count. The offline check pins this sequence. Signed verification with two eligible pools and no healing or slot spend remains open.

### Healing Word slot-pool selection

The original Healing Word migration (blob `9493093d49324b51557214efd29f6732c3b0d625`) and archived v13 dispatcher (blob `81fe579c2053725cc6526538a7c46d81c2c98a7f`) share the same slot-pool guard as archived Cure Wounds. They require exactly one positive-balance row for the caster at the requested slot level and use the same filters for the locked selection. The offline check pins this before healing. Signed verification of the multiple-pool rejection and unchanged Bonus Action remains open.

### Healing Word slot-per-turn guard continuity

The executable guard body in the original Healing Word migration (blob `9493093d49324b51557214efd29f6732c3b0d625`) matches the archived body in blob `81fe579c2053725cc6526538a7c46d81c2c98a7f` after removing the outer dollar-quote delimiters and trimming the body. Archived v13 invokes it before counting eligible slots. The offline comparison preserves source continuity. Signed verification of a second, distinct slotted cast rejected on the same turn remains open in this review.

### Healing Word log fields used by the slot guard

Archived Healing Word (blob `81fe579c2053725cc6526538a7c46d81c2c98a7f`) logs the cast after decrementing the slot. Its spell-cast event stores the encounter, round, turn index, and caster, and the detail carries the requested slot level and request ID. These are the fields the guard reads to recognize a prior slotted cast. The offline check pins the writer and reader. Signed verification of this handoff after a prevented heal remains open.

### Cantrip slot level in archived v11

Archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) records null slot level for its cantrips and records the requested level for Guiding Bolt. The slot decrement and balance fields belong to the Guiding Bolt branch. The cast log stores that result, so the one-slot-per-turn guard's positive-level filter excludes these cantrip events. Signed verification that a cantrip log leaves a later slotted cast eligible under this guard remains open.

### Archived Guiding Bolt slot-level validation

Archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) rejects a missing slot level or a level outside 1–9 before counting the caster's available slots at the requested level. The offline check pins that ordering and the positive-balance filter. Signed checks for the invalid-level boundaries remain open in this review.

### Guiding Bolt damage dice by slot level

The original Guiding Bolt migration (blob `f9eedc520b168012e4caf62ab2e2b9dc0f33f694`) and archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) use four radiant d6 at slot level one and add one d6 per higher level. Both double the resulting dice count on a critical hit and report the count and die size. The offline comparison pins this sequence. Signed verification of an upcast critical remains open in this review.

### Guiding Bolt slot spend on a miss

Archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) reports zero damage on a miss and creates no Guiding Bolt advantage effect on that path. The shared result is followed by a slot decrement keyed to Guiding Bolt, regardless of the attack outcome. The offline test pins that ordering. Signed verification of the slot balance after a miss remains open.

### Guiding Bolt advantage duration

The original migration (blob `f9eedc520b168012e4caf62ab2e2b9dc0f33f694`) and archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) both pass two source-turn-end ticks, with the caster as source and defender as affected participant. Both report `source_next_turn_end` on a hit and null on a miss. The two ticks account for the current turn end and the caster's next turn end if the effect remains unconsumed. Signed verification of this full expiry sequence remains open.

### Guiding Bolt effect metadata and roll selection

The original writer (blob `f9eedc520b168012e4caf62ab2e2b9dc0f33f694`) stores spell identity and `nextAttackAdvantage` in effect metadata. The archived roll helper (blob `b2c5a074068257bcc879c9156aa199d81a97c593`) selects by affected participant, effect key, and positive duration. A matching row enables advantage before cancellation is evaluated. The offline check ties the writer's effect key to this selection. Signed verification of selection with omitted metadata remains open.

### Guiding Bolt roll and application reporting

Archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) forwards the effective advantage and the Guiding Bolt input separately from the archived roll helper (blob `b2c5a074068257bcc879c9156aa199d81a97c593`). Its new-effect flag depends on the spell key and hit outcome. The offline check pins all three fields. Signed case 109 covers roll cancellation. Signed verification of a Guiding Bolt hit applying a new effect on a roll whose prior advantage was canceled remains open.

### Nullable second roll in archived spell casts

The archived roll helper (blob `b2c5a074068257bcc879c9156aa199d81a97c593`) initializes the second roll to null and generates it only when effective advantage or disadvantage remains. Archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) preserves that null through its integer extraction and cast result. Historical signed roll case 109 checks null after cancellation. The new offline check covers the separate v11 forwarding path, which remains unverified in signed runtime.

### Selected d20 and critical hits in archived v11

The archived roll helper (blob `b2c5a074068257bcc879c9156aa199d81a97c593`) selects the higher die with effective advantage, the lower die with effective disadvantage, or the first die otherwise. Archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) uses that selected die for natural outcomes. A selected 1 misses, a selected 20 hits and doubles damage dice, and other rolls compare the attack total with target AC. Signed verification of a discarded 20 under disadvantage remains open in this review.

### Cover-adjusted AC in archived v11

Archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) adds the targeting helper's cover bonus to base AC, defaulting missing values to zero cover and 10 base AC. Ordinary rolls hit when the selected die plus attack bonus equals or exceeds that sum. The cast reports the same base, bonus, and total. The offline test pins this handoff. Historical #309 cover evidence remains in the ledger. A signed archived v11 case at the exact adjusted AC threshold remains open.

### Cover bonus handoff

The original targeting helper (blob `711c3fee3138450b184cd95096138fca31de7e0e`) supplies +2 AC for half cover and +5 for three-quarters cover. When blocked, it supplies zero bonus and marks line of sight false. Archived v11 (blob `987671230ed760eeb01a336c4499eb237fb41006`) checks line of sight before resolving an attack. The offline test ties this response to the caller. Signed v11 verification of the three-quarters and blocked branches remains open in this review.

### Partial cover precedence

The original targeting helper (blob `711c3fee3138450b184cd95096138fca31de7e0e`) retains the maximum partial-cover rank along the line. Half cover contributes rank one and three-quarters contributes rank two, so crossing additional half-cover cells cannot replace three-quarters cover or add to its bonus. The offline check pins accumulation and the final rank mapping. Signed coverage of mixed partial-cover cells in both traversal orders remains open in this review.

### Blocking object attribution

The original targeting helper (blob `711c3fee3138450b184cd95096138fca31de7e0e`) checks objects on the encounter map at each traversed cell. Within a cell it sorts by cover rank, then line-of-sight blocking flag, then ID. It stops at the first blocker and returns that object's ID and hex. The offline check pins the ordering, loop exit, and response fields. Signed verification of the reported object when multiple blockers share a cell remains open.

### Targeting line endpoints

The original hex line helper and targeting caller (blob `711c3fee3138450b184cd95096138fca31de7e0e`) generate a line including both endpoints and skip its first hex before querying map objects. The target hex is checked if traversal reaches it. When both participants share a hex, the line has one entry and the object scan skips it. The offline check pins the endpoint rules. Signed verification of a blocker on the target hex with a matching attacker-hex control remains open in this review.

### Hex line rounding ties

The original hex line helper (blob `711c3fee3138450b184cd95096138fca31de7e0e`) corrects the rounded axis with the largest absolute error to keep the three cube coordinates summing to zero. On equal maximum errors, X takes precedence over Y and Z, and Y takes precedence over Z. The offline check pins that ordering and the corrected X/Z pair emitted as the axial hex. Signed verification of a line through a tied midpoint remains open.

### Hex line source identity and adjacent duplicates

The #309 head `a24006624380570bd693a768e97a0c689f1d42b5`, #312 head `26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254`, and research base `a356a4591181e1139f6e689ee3bbc120d9e6f93b` contain the same blob `711c3fee3138450b184cd95096138fca31de7e0e` at `sql/20260727_09_los_cover_saves_damage.sql`. The offline check pins the checked-out blob and verifies that the helper appends a corrected hex when either coordinate differs from the last emitted hex. Both coordinates are remembered only after an append. Signed runtime coverage and comparison with recovered source remain open.

### Eldritch Blast targeting context

Original #309 and #312 both contain archived candidate blob `a41e34c545e7c84c607b383061847b048fa1a764` at `sql/candidates/20261029_eldritch_blast_atomic_candidate.sql`. The shared targeting migration is blob `711c3fee3138450b184cd95096138fca31de7e0e` at both heads. For each beam, the candidate checks sight from caster to target and rejects a missing distance or a distance greater than 120 feet before resolving that beam's roll. It separately checks sight from a nearby qualifying enemy to the caster when determining disadvantage. The beam target's cover bonus contributes to its AC comparison. The offline test pins the candidate blob and these three uses of the helper. The historical signed cover receipt remains recorded above. The signed asymmetric-sight fixture is documented below. Recovered-source comparison remains open.

### Historical asymmetric-sight assertions

The signed script shared by original #309 and #312 (blob `18a1add79e10876332ecb7febd39085dabce42ea`) expects a successful cast with nearby disadvantage before adding a total-cover screen on the caster's hex. With the screen, it expects another successful cast and `baseDisadvantage=false`. The offline check pins that pair. The historical #309 job metadata reports success at `a24006624380570bd693a768e97a0c689f1d42b5`. This review could verify the job metadata and source assertions. The archived log download returned HTTP 403. [Historical job](https://github.com/bob8675309/DNDNEXT/actions/runs/41216758552/job/124582782428)

### Eldritch Blast range boundary

At both original heads, the targeting migration (blob `711c3fee3138450b184cd95096138fca31de7e0e`) reports five feet per hex and the archived candidate (blob `a41e34c545e7c84c607b383061847b048fa1a764`) rejects distances strictly greater than 120 feet. The source-only check links these expressions. The range predicate admits 24 hexes and rejects 25 hexes or missing distance. Sight and other cast checks still apply. The shared historical signed script has no explicit 120-foot acceptance or 125-foot rejection assertion.

### Eldritch Blast later-beam rollback coverage

The shared #309/#312 signed script (blob `18a1add79e10876332ecb7febd39085dabce42ea`) sets class level three for its total-cover denial and submits one target. It asserts an error, unchanged combat state, and no command request row. The archived candidate (blob `a41e34c545e7c84c607b383061847b048fa1a764`) checks sight and range and applies damage within each beam iteration, before consuming the caster action after the loop. The offline check ties the signed single-beam denial to this source structure. A signed cast where an earlier beam deals damage and a later beam fails sight or range remains unverified.

### Scope of the signed rollback assertion

Both original heads contain the same signed assertion helper (blob `ac8243452d2d880f4274744316d81ee7beaa4034`). It compares encounter version, caster Action availability, selected targets' HP and temporary HP, and signed-visible combat-log rows matched by encounter and request ID. The total-cover fixture checks command request row absence separately. Active participant is read but omitted from the compared snapshot. Condition rows and unrelated log rows fall outside this helper's coverage. The offline test executes the pinned assertion against unchanged synthetic state and isolated mutations of each observed field. Signed later-beam rollback remains unverified.

### Effect consumption and same-request replay

The signed #309/#312 Eldritch Blast script (blob `18a1add79e10876332ecb7febd39085dabce42ea`) checks both consumption flags, removal of the two seeded timed-effect rows, and two `effect_consumed` log rows after the first successful cast. The same request ID returns the identical result and leaves the event count at two. That event query counts by event type across the disposable fixture. It does not assert individual event attribution, and the effect row query runs only after the first cast. The new offline check preserves that distinction. Signed timed-effect rollback after earlier-beam damage remains open.

### Effect attribution in the signed targeting fixture source

Both original heads contain the same fixture that the signed Eldritch Blast script activates for live targeting, blob `3d862dd2d13207dcc953698fc9b32bff2889655e`. Its two consumption inserts match the archived roll helper's guarded inserts after trimming line indentation. Both use the effect source as the log actor. Guiding Bolt uses the attack target as the log target, while Vicious Mockery uses the affected attacker. Both retain the attacker and the attack target in JSON detail. The source comparison covers attribution fields that the historical signed event-count assertion leaves unverified at runtime.

### Timed-effect eligibility in the signed targeting fixture source

The #309/#312 targeting fixture (blob `3d862dd2d13207dcc953698fc9b32bff2889655e`) and archived roll helper (blob `b2c5a074068257bcc879c9156aa199d81a97c593`) use matching selection queries. Guiding Bolt is selected on the attack target and Vicious Mockery on the attacker. Each query requires `remaining_target_turn_starts > 0`, orders by creation time and ID, and locks one selected row. The historical signed fixture exercises active effects. Explicit signed coverage for a zero-counter row alongside an eligible row remains open.

### Fixture counter defaults and spell expiry

The shared #309/#312 signed fixture generator (blob `068915cbb42ec53a238b7b8782171d4cea70fbd6`) defines a default effect counter of one. The signed script inserts the two effect rows without supplying that column. The historical spell migrations explicitly schedule Guiding Bolt for two source turn ends and Vicious Mockery for one affected participant turn end. The end-turn source matches those modes to the source and affected participant respectively. The offline test preserves these mappings. Signed expiry at those turn boundaries remains unverified by the Eldritch Blast consumption case.

### Final-count deletion at turn end

The #309 and #312 Vicious Mockery migration and the research checkout share blob `19dfdcbee1d57d6c8e9c0bde1793e8d1ab8af3b7`. For each expiry mode, end turn logs and deletes rows at count one before decrementing rows above one. Both operations use the same encounter, expiry mode, and participant filter. Target-turn expiry matches the affected participant, and source-turn expiry matches the effect source. This order lets a row at two reach one and survive the current pass. Signed coverage of count-one and count-two effects together across both modes remains open.

### Historical signed End Turn coverage at count one

The #317 signed End Turn case 75 (script blob `a3cef4efadf826c765c8032497e7953e50dfebe5`, fixture blob `cf7914e95a1b9b36243689426c86cfb4fc12e7bd`) seeds a single target-turn-end effect at count one and expects zero effects for that participant after End Turn. The separate Phase 1Q rollback receipt (blob `c82e4780887e13ba24cfc4d8df04765d17ef527b`) records a Chill Touch source-turn-end decrement from two to one. The offline check pins the difference in coverage. A signed target-turn-end survivor at count two alongside a count-one expiry remains open. [Historical signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/42095751316/job/127485206279#step:7:1)

### Expiry event count before and after End Turn replay

Signed case 75 (script blob `a3cef4efadf826c765c8032497e7953e50dfebe5`) counts two combined condition/effect expiry events after its first End Turn. It then repeats the same request ID and checks response equality. It does not query expiry events or timed-effect rows again after replay. The archived handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) returns the stored result before both target-turn-end and source-turn-end processing. The offline check preserves the assertion order and the early return. Signed post-replay event cardinality and remaining duration are still unverified.

### Guarded End Turn replay and original handler

The signed case 75 script calls `p13_candidate_end_turn_v1` in the guarded fixture (blob `cf7914e95a1b9b36243689426c86cfb4fc12e7bd`). The wrapper returns the cached guard result on an accepted replay before invoking the original End Turn handler. A fresh execution invokes that handler and stores its result in the guarded command row. This source check closes the wrapper-to-handler trace. Case 75's signed response equality leaves post-replay expiry event cardinality and duration unverified.

### Fresh End Turn result persistence

The guard (blob `8c4fc561b79910de0c9335e9f09bda999a7fee3c`) inserts a guarded request before dispatch. The original handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) registers the same request ID, writes the handoff result to the original command row and returns it. The wrapper (blob `cf7914e95a1b9b36243689426c86cfb4fc12e7bd`) stores the returned result in the guarded row under that ID. The offline crosswalk checks this data flow. Signed case 75 checks response equality on replay. A direct signed comparison of both stored payloads remains open.

### Failed fresh End Turn ledger coverage

In signed script blob `a3cef4efadf826c765c8032497e7953e50dfebe5`, case 78 checks one original End Turn row after the End Turn succeeds in its race with Move. Case 81 checks a fresh anonymous End Turn denial and SQLSTATE `42501` without inspecting either ledger. Case 76 exercises a cached request, and case 80's guarded-row assertion belongs to Reaction Pass. The offline check pins the successful End Turn row count and its distinction from the anonymous denial. Signed rollback of both ledgers after an admitted fresh End Turn reaches a handler error remains open.

### Pending reaction rejection and End Turn registration

The archived End Turn handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) registers the original request before checking pending reaction windows for the outgoing mover in the current encounter. A pending window raises an error before condition or timed-effect expiry. The offline test checks the ordering and scope. Signed evidence that this failure leaves both command ledgers without the attempted request remains open.

### Signed pending-window coverage

The historical signed turnflow script (blob `a3cef4efadf826c765c8032497e7953e50dfebe5`) verifies a pending window in cases 71–72. Case 73 resolves it with Pass, case 74 resumes movement, and case 75 ends the turn. The offline check pins that ordering. The reviewed sequence leaves signed End Turn rejection with a pending reaction and its two-ledger rollback unverified.

### Move reaction window identity

The archived Move handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) selects a pending window for the same encounter, mover, reactor, turn, and step. If the lookup yields no ID, it inserts a window and captures the new ID. Both paths populate `reactionWindowId` in the saved Move result alongside the reactor and blocked destination. Signed case 71 checks that the returned ID names a pending row and that exact replay returns the same result. Signed reuse of a pending row by an independently admitted fresh Move remains unverified.

### Move reaction window status predicates

The archived Move blob `a68db51080e97da134b1985fb2a14b03323ad94d` uses the same encounter, mover, reactor, round, turn, and origin and destination hexes for both lookups. A matching resolved or cancelled window skips that reactor before pending lookup. Signed case 74 resumes the blocked step after Pass. A separate signed cancelled-window control remains open.

### Reaction window cancellation authority

The reaction-window migration (blob `fe8f812d0a8f3bb11b9dfc22a239a2e2124aa18b`) allows cancelled and defaults new windows to pending. Its resolver and the archived turnflow fixture (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) explicitly update status to resolved. The reviewed sources establish how Move handles an existing cancelled row. They leave the writer responsible for creating that state and its signed runtime behavior open.

### Pending reaction window uniqueness

The migration's partial unique index (blob `fe8f812d0a8f3bb11b9dfc22a239a2e2124aa18b`) covers pending rows on the same nine columns used by archived Move (blob `a68db51080e97da134b1985fb2a14b03323ad94d`). The offline comparison checks both column sets and the pending predicate. Signed coverage of competing fresh Move requests for that exact transition remains open.

### Pending uniqueness in the historical signed fixture

The guarded signed fixture (blob `cf7914e95a1b9b36243689426c86cfb4fc12e7bd`) creates its own reaction-window table with an ID primary key. Its included turnflow source (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) supplies the Move handler. Neither file installs the migration's pending-only transition index. Signed case 71's one-window assertion therefore leaves index enforcement unverified.

### Existing pending windows block fresh Move

Both the reaction-window migration (`fe8f812d0a8f3bb11b9dfc22a239a2e2124aa18b`) and archived turnflow fixture (`a68db51080e97da134b1985fb2a14b03323ad94d`) reject a fresh Move when the mover already has a pending window in the encounter. This check precedes the step-specific lookup, so the earlier lookup comparison does not establish reuse on a fresh request with a pre-existing pending window. Signed verification of the fresh-request rejection remains open.

### Fresh Move denial coverage

The signed turnflow script (blob `a3cef4efadf826c765c8032497e7953e50dfebe5`) uses the original request ID for both Move calls while the window is pending. Exact replay succeeds and changed intent conflicts. The next fresh Move succeeds after Pass resolves the window. A signed fresh Move rejection while the window remains pending stays unverified.

### Signed Move response before and after Pass

Signed case 71 (script blob `a3cef4efadf826c765c8032497e7953e50dfebe5`) checks `reactionRequired=true`, blocked destination q of −1, unchanged stored q of 0, and a pending window matching the returned ID. Case 74 checks `reactionRequired=false`, returned and stored q of −1, and stored movement spent of five feet. The offline check preserves the response and movement-spend assertions. The initial case leaves the returned r and movement-spend fields without direct assertions.

### Movement spent on a blocked step

The archived Move handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) starts from stored movement spent. It calculates the proposed step's cost, but on a reaction interrupt it returns before adding that cost. It persists and returns the accumulated spend, with remaining feet computed from the allowance minus that spend. Signed case 71 blocks the first step. A signed multi-step interruption that checks both persisted and returned spend remains open.

### Partial Move flag

The archived handler (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) initializes the completed-step counter to zero for each request and increments it after advancing the saved coordinates. An interrupted result sets `partialMove` from that counter. An interruption on the first step returns false even if the mover already spent movement earlier in the turn. Signed case 71 checks the first-step interruption but leaves the flag without a direct assertion.

### Partial Move flag across both sources

The reaction-window migration (blob `fe8f812d0a8f3bb11b9dfc22a239a2e2124aa18b`) matches the archived fixture (blob `a68db51080e97da134b1985fb2a14b03323ad94d`). Both initialize the step count to zero, increment it after advancing coordinates, and return `partialMove = v_prior_steps > 0` when a reaction interrupts movement. The source check now covers both files. Direct signed verification of the flag remains open.

### Terrain step cost across both Move sources

The reaction-window migration (blob `fe8f812d0a8f3bb11b9dfc22a239a2e2124aa18b`) and archived fixture (blob `a68db51080e97da134b1985fb2a14b03323ad94d`) read the destination hex override on the encounter map. Both round up five feet times the multiplier, default to one, and reject when total spend would exceed the allowance. The offline comparison verifies that source rule. Signed coverage of a fractional multiplier at the movement allowance boundary remains unverified in this comparison.

### Terrain overrides in the signed Move fixture

The guarded setup (blob `cf7914e95a1b9b36243689426c86cfb4fc12e7bd`) creates an empty hex-override table. Its included handler and signed script do not seed terrain rows. Case 74's five-foot result therefore covers the default cost. Signed fractional terrain rounding and rejection at the allowance boundary remain open.

### Terrain blocking precedes step cost

The reaction-window migration (`fe8f812d0a8f3bb11b9dfc22a239a2e2124aa18b`) and archived Move fixture (`a68db51080e97da134b1985fb2a14b03323ad94d`) reject a terrain block or a blocking object at the destination before computing the step cost. This completes the terrain source comparison. The historical signed fixture covers the default cost. Blocked terrain and fractional terrain remain unverified in that fixture.

### Defensive visibility acceptance assertions

The offline visibility contract uses fabricated observations to check that a denial carries no combat result and preserves participant, effect, resource, encounter, combat-log, and ledger snapshots. It rejects a fabricated result disclosure and a fabricated ledger mutation. The synthetic denial code is a placeholder. This check exercises the assertions without evidence about an actual RPC, signed token, or deployed behavior. The historical signed Eldritch Blast script remains preserved at blob `18a1add79e10876332ecb7febd39085dabce42ea`. The signed hidden-target milestone remains open.

The synthetic assertion now independently rejects drift in action availability, HP, temporary HP, active participant, encounter version, effects, resources, combat log, and each ledger. The historical #309 snapshot helper at `a24006624380570bd693a768e97a0c689f1d42b5:scripts/lib/eldritchBlastSignedInAssertions.mjs` (blob `ac8243452d2d880f4274744316d81ee7beaa4034`) captures encounter version, action availability, target HP and temporary HP, and filtered combat logs. It requires target visibility and omits active participant, effects, resources, and stored ledger rows from the returned snapshot. The extraction scope for this checkpoint is the offline assertion block and this ledger entry. The historical helper is a read-only reference.
