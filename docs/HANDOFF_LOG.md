# DNDNext — Append-only Development Handoff Log

> See [PHASED_DEVELOPMENT_CHECKLIST.md](PHASED_DEVELOPMENT_CHECKLIST.md) for S0–S7 gate reporting and P0–P6 milestones. P0.1–P0.7 are recorded as complete on dated evidence below; repeat verification before any new deployment.

> This log records what was verified or actually changed. Do **not** replace older entries when a new chat begins. Use [HANDOFF_RECEIPT_TEMPLATE.md](HANDOFF_RECEIPT_TEMPLATE.md); link exact PR/head, tests and deployment. The snapshot dates here are historical after publication.

## 2026-11-01 — Whole-project documentation reconciliation, local preparation

- **Base reviewed:** GitHub `main` `eb376a4e3a7b0a7201a0ecb8a98366c1bba4e00a`; Vercel production READY at the same SHA.
- **Research:** #309 open draft (head `a24006624380570bd693a768e97a0c689f1d42b5`); #312 open draft stacked on #309 (head `26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254`). Draft code and successful isolated JWT tests do not mean main/live code was changed.
- **Read-only database:** 243 recorded migrations, 253 public functions and 292 private functions; live core-action replay authorization weakness confirmed from function text; two active encounters and one character represented in both; v10 alchemy sampled as live; no `request_intent` or `can_control` column.
- **Verified source corrections:** official NPC printable sheet is integrated; Forge reusable 2.5D cube dice exists; PR #301 unified workspace/rest is merged; v10 breath recipes exist live; runtime resistance helper is not called by the live shared damage function.
- **Prepared scope:** system registry, current state, active work, evidence-based handoff log, document lifecycle, and read-only registry validator; corrections to active documentation entry points and two outdated feature headers.
- **No production action:** no DB writes, grants, pushes, merges, rollouts, destructive file removal or new Vercel deployment. This entry is part of a **locally prepared, unpushed documentation change**, not a remote commit receipt.
- **Testing limits:** source/read-only database inspection completed. New docs validator and patches require execution against the actual checkout before push; no new signed-in browser smoke was run.
- **Next one task:** review the documentation-only patch on a clean checkout, run `node scripts/validate_handoff_registry.mjs`, inspect `git diff`, then seek explicit push approval.

---

**Add newer dated receipts above this divider or below it consistently; never silently rewrite the evidence in this initial audit receipt.**
## 2026-11-01 — P0 documentation review branch (separate continuation receipt)

- **Target:** `docs/p0-handoff-registry-20261101` based on audited `main` `eb376a4e3a7b0a7201a0ecb8a98366c1bba4e00a`; fetch actual branch HEAD/CI from GitHub because a commit cannot embed its own final SHA.
- **Scope:** eight existing documentation entry points corrected without deletions, plus seven handoff/registry documents and one read-only validator. Phased S0–S7 and P0–P6 objectives added.
- **Verification:** exact old text anchors matched on audited `main`; all 58 registry source/test references existed in the GitHub tree; staging fixture and structural validations passed. A complete local repository checkout and authenticated browser acceptance were **not** executed in this session.
- **Release status:** documentation-only review branch, **not merged**. No live Supabase writes, grants, manual deployment, world/town map changes or gameplay modification.
- **Remaining gate:** review actual branch diff, verify exact-head CI and run the registry validator in a complete checkout; obtain explicit approval before merging. Continue at `P0.6` in `ACTIVE_WORK.md`.

## 2026-11-01 — P0.1–P0.6 review and exact-head validation

- **Review:** PR [#313](https://github.com/bob8675309/DNDNEXT/pull/313) is a docs-only delta from audited `main` `eb376a4e3a7b0a7201a0ecb8a98366c1bba4e00a`, initially 16 paths: eight existing doc edits, seven new docs, one read-only validator; no deletion, SQL or gameplay modification. An additional scope-limited `.github/workflows/validate-handoff-registry.yml` was added to test the validator on actual GitHub checkout.
- **CI evidence:** exact-head full-checkout validator succeeded at `6beb583770c3152f4fa5d7e848e5714d1b80ca19` ([run 41362632909](https://github.com/bob8675309/DNDNEXT/actions/runs/41362632909)); both other `validate` jobs also passed there. The verifier confirms all 18 system entries, linked source/test paths, phase headings and required document links. All latest-head results must be checked again before merge.
- **Approval:** Owner said `PROCEED` after being informed of the review/merge gate, authorizing the documentation review and merge contingent on passing checks. **No** approval was given to execute combat database migrations or deploy research code.
- **P0 objective state:** P0.1–P0.6 evidenced as review, checkout validation, navigation, classification, preservation and approved PR. P0.7 remains explicitly open until PR merge, Vercel production SHA and final handoff receipt are verified.
- **One next task:** `P0.7` — verify exact post-merge source and deployment and append receipt; then move to read-only `P1.1` command writer/lock-order inventory.

## 2026-11-01 — P0.7 merged production documentation foundation; handoff to P1.1

- **Review and merge:** [PR #313](https://github.com/bob8675309/DNDNEXT/pull/313) squash-merged into `main` at `de4cfb8c79264fa49aa12da0d1e3752f4a8ca03b` after final PR-head `97c819a3f646a0e11934cc922aafa3cc0a34d712` recorded four successful GitHub checks, including the dedicated full-checkout `handoff-registry` job.
- **Production verification:** Vercel deployment `dpl_8LeoXePm93rcz69rABa3B5ZoadpG` was independently observed READY in production with Git SHA `de4cfb8c79264fa49aa12da0d1e3752f4a8ca03b`; post-merge GitHub `handoff-registry` also completed successfully at that SHA.
- **Boundaries:** No gameplay JS, SQL migration, grant, Supabase data mutation, world/town map edit, AI action or research PR #309/#312 modification. Deployment occurred automatically because a documentation-only `main` merge triggers Vercel; READY does not imply owner browser acceptance.
- **Closure:** P0.1–P0.7 checkboxes have been marked on documented evidence. The living one-next-task pointer in `ACTIVE_WORK.md` advances to `P1 / P1.1`: **read-only deployed encounter command writer/replay/lock order inventory**. Do not deploy private core-action or spell-recipe research in this milestone.
- **Caveat:** This closeout receipt is committed in a separate docs-only follow-up, whose own SHA/deployment may supersede this observed checkpoint. Always verify the new branch and `main` after any follow-up merge.

## 2026-11-01 — P1.1 read-only live tactical command and resource inventory

- **Base/source:** production main `e10f2b28da8181cdc59bc47797f07c5f4d058c3d` (P0 complete); PR #309 draft head `a24006624380570bd693a768e97a0c689f1d42b5`; PR #312 draft head `26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254` stacked on #309. Verify freshness before any next session.
- **Queries:** SELECT-only live `pg_proc`, `pg_get_functiondef`, function grants, `pg_constraint`, RLS/policies, triggers and aggregate counts. No mutating public RPC was called. Full scoped evidence [P1.1 matrix](P1_1_Tactical_Command_Authority_Live_Audit_2026-11-01.md) and repeatable [SQL](../scripts/audits/p1_encounter_command_authority_readonly.sql).
- **Observed:** 22 public spell-cast functions (14 ledger processors, eight wrappers); 22 direct public command-ledger inserters (18 authenticated-executable); zero existing request-row requested_by comparisons in direct replay logic. Additional Admin and character-rest/slot/feature resource writers outside the ledger, plus trigger-induced cross-locks. Legacy core/movement/end/attack duplicate checks can precede reauthorization; save and Admin effect have earlier guards, while reaction has an already-resolved pre-guard return. Do not assert every function has the same risk.
- **Other boundary:** 2 active encounters, 4 character participations, 3 distinct characters, one present in two active encounters (aggregate only). No live double spend or deadlock observed. Client source traced in combat/play/live/workspace, sheet resource module. PR #312 evidence is research only, no public candidate installed.
- **Status:** P1.1 read-only inventory evidenced complete; security defect **NOT remediated**. New documents prepared on an isolated docs research branch for review. No world/town map edits, prod SQL, auth grants, live data modifications, rollout or browser acceptance.
- **Next single task:** P1.2 canonical typed immutable request and replay policy design across all relevant command/actor/resource families. Require explicit review before P1.3 lock-order changes.

## 2026-11-01 — P1.2 proposed immutable command identity/replay policy (research only)

- **Source:** merged P1.1 on main `7727d75a92abb5904fdb7fd4e109accfe8e4603f`; live SELECT-only command ledger count 78, 20 null requester and zero null result rows. This is an aggregate snapshot, not requester provenance.
- **Proposal:** [P1.2 contract](P1_2_Command_Replay_Contract_2026-11-01.md) documents thirteen command-intent families, completed/pending/legacy/revoked replay decisions, same-NPC multi-controller isolation, role/visibility barriers and P1.3 locking dependencies.
- **Evidence boundary:** Declarative acceptance-case matrix plus pure Node checker verify **document coverage only**; they do not test JWT/SQL concurrency or demonstrate a fixed security vulnerability.
- **Owner gates:** R1 legacy fail-closed, R2 revoked-controller cache denial, R3 named trusted service principal, R4 same-character two-encounter resource policy (deferred to P1.5). P1.2 checklist intentionally remains unchecked until review.
- **Next one task:** review and approve/amend P1.2 proposal before starting P1.3. No production SQL, grants, gameplay, world/town maps or NPC delegation deployed.

## 2026-11-06 — Owner-directed handoff continuity consolidation (documentation-only review branch)

- **Starting main/source authority:** GitHub `main` `51c351a142d03378dff8e47e05182afe21a15622` at preparation, with independently verified current Vercel production READY at the same SHA. The active agent research PR #325 source was `a324a6bfd39325ab75c86e1add9f60ae93a4fc05`; held research #317, #321 and stacked #324 remain unmerged. Verify actual current refs when resuming.
- **Purpose and decision:** Promote only stable new-chat documentation and the owner's mandatory two-document session closeout policy into an ordinary reviewable documentation PR. The permanent Touchstone remains on the separate `docs/agent-status` branch; direct future chats there. Current priority is the seeded deterministic scenario-test framework, not redoing already passing J00–J153 Forge source/auth research.
- **Proposed changes:** `AGENTS.md`, `docs/START_HERE_ACTIVE_HANDOFF.md`, `docs/README.md`, `docs/ACTIVE_WORK.md`, `docs/HANDOFF_RECEIPT_TEMPLATE.md`, this append-only receipt, and the new `docs/Deterministic_Scenario_Testing_Next_Phase_2026-11-06.md`. The scenario plan is a reviewed direction, **not implemented** code.
- **Evidence limitations:** No new authenticated Forge test, browser acceptance, or production schema/rule parity is claimed by this documentation patch. Exact candidate SHA/PR number/CI must be verified after branch push; this entry does not fabricate a future result. Preserve historical earlier handoff receipts.
- **Safety:** No game code, SQL, DB writes/grants, paid API invocation, model launch, world/town-map change, or Vercel configuration change in this patch. Any eventual merge to `main` may trigger the normal Vercel production build; that deployment must be observed and reported rather than assumed. Free automation workflows and supervised paid-Codex wiring remain on held PR #325 pending separate review.
- **One next engineering task:** On a bounded research continuation, build and validate the initial seeded scenario schema/runner against the existing disposable PostgreSQL 17 and actual local GoTrue Forge fixtures without weakening J00–J153 acceptance.

## 2026-11-06 — Standalone free research status publisher prepared for review

- **Base/source:** `main` `0c522ac6df3332c13e623b7befa68fc687c14d38` after merged documentation PR #326. Only the free, no-model collector/workflow and its associated Node validators were extracted from held PR #325 source `a324a6bfd39325ab75c86e1add9f60ae93a4fc05`; paid Codex and Vercel configuration were intentionally excluded.
- **Decision and rationale:** Keeping free project-health freshness separate from paid/supervised developer AI reduces release and cost exposure. The publisher is restricted to owner-authored `agent/**`/`research/**` pushes and writes only the detached `docs/agent-status` archive with an atomic expected-head check. CI and independently verified source SHA must not be mistaken for live deployment/browser acceptance.
- **Proposed scope:** one existing no-cost publishing workflow, a dedicated no-cost validator workflow, four source-only Node scripts, `docs/Research_Docs_Maintenance_2026-11-06.md`, this receipt, and one dated `ACTIVE_WORK.md` note. No runtime, migration, SQL, grant, gameplay, `vercel.json`, model, API spending or production data modification. The candidate SHA and run conclusions must be checked after push; not claimed here.
- **Acceptance/limitation:** Static policy tests + repository docs registry must pass at exact head. A workflow merged into `main` is not proof that publishing ran on a later branch push; verify one actual trigger and archive alignment before closing this gate.
- **One next engineering task (unchanged):** Build the initial source-qualified seeded scenario input/output runner against PR #324's disposable PG17 plus genuine local GoTrue Forge fixtures, preserving J00–J153.

## 2026-11-07 — Owner-requested old-PR / Spell Engine merge-readiness audit (docs-only, no release)

- **Working branch/base:** `agent/legacy-spell-pr-merge-triage-20261107` from verified GitHub `main` `79a6340c08e743e71e1072e40e6ba7204f735a29`; documentation-only candidate SHA pending commit/CI at first receipt, not a release. Created `docs/Legacy_PR_Spell_Engine_Merge_Readiness_2026-11-07.md` and navigational/source-provenance notes in `docs/ACTIVE_WORK.md`, `docs/README.md`, `docs/PROJECT_STATE.md`, `docs/SYSTEM_REGISTRY.json`; this entry is **appended**, prior handoffs retained.
- **Decision and reason:** held #309 (47 changed files vs archive base, `a2400662`) and stacked #312 (65 changed files vs #309, `26d2f278`) have six and five, respectively, successful exact-head research workflows; #309 original-P1 schema/graph preflight + ungranted Eldritch Blast, #312 P2 shadow/source tests + private core-action, delegated NPC grant/RLS/UI, and tactical spell profile proposals. Neither is ready for wholesale main merge. Main-compare ancestry is **diverged**: #309 376 ahead/8 behind, #312 546 ahead/8 behind. The archive is historical multi-parent reachability, **not** a reviewed main content merge.
- **Other PR findings:** 19 open drafts on 2026-11-07; #317 P1.3 security and #325 paid/supervised agent show `mergeable_state=dirty`, #312 `unstable` against held base. #321 privacy→#324→#328–#335 Forge testing is another unmerged stack; #320 standalone UI cannot fix underlying RLS. #318/#319 are standalone proposals. Closed #251/#253/#255/#259/#299/#304 not merged; #307 merged only to old #304 branch; #301 workspace/rest, #310/#311 Spell Engine documentation and #313–#316 governance docs, #326/#327 free docs maintenance **are already merged** and must not be reintroduced.
- **Independent source/live evidence:** `main` and latest Vercel production READY both `79a6340c08e743e71e1072e40e6ba7204f735a29` (`dpl_4MKLuoTHpR3JJzxkENcpWsdfoYX1`). DnDWeb SQL was **SELECT ONLY**, PostgreSQL 17.4, spells/effects 1037/1037, no sequenced `spell_effects`, no detected spell recipe schema/function candidates, no `character_permissions.can_control` or ledger `request_intent`. Original `encounter_use_core_action_v1` MD5 `74a43a001247f5fa491b057c97ca4014` matches the held **known-unsafe local replay** baseline; no claim of observed production exploitation. Original spell-profile v1/v2 function fingerprints persist. No SQL executed beyond SELECT.
- **Recorded CI (not this documentation commit):** #309 exact-head six workflows including Auth [#41216758552](https://github.com/bob8675309/DNDNEXT/actions/runs/41216758552), #312 five including NPC real Auth [#41330722785](https://github.com/bob8675309/DNDNEXT/actions/runs/41330722785); #317 ten isolated research workflows; held #335 J169 real Chromium [#42345186876](https://github.com/bob8675309/DNDNEXT/actions/runs/42345186876) and original signed Forge [#42345186896](https://github.com/bob8675309/DNDNEXT/actions/runs/42345186896), all green at their **respective** exact source heads. No current full Spell Engine production Auth/browser/lock acceptance. Do **not** claim new docs commit checks green before observing them.
- **Safety:** No merges, Vercel deployment, production Supabase writes/grants/migrations, paid API/AI activation, world/town-map change, tactical gameplay code change, archival ref deletion or production data mutation. Branch is `agent/` to keep Vercel preview suppressed. Original owner XPHB-first / GM-assisted / one server executor design is unchanged.
- **ONE NEXT BOUNDED TASK:** Prepare an **independent main-based P1 pure-validator/preflight-only extraction** from held #309 (no casting/SQL/UI), verify source import and full exact-head free CI, and seek separate explicit owner approval before any merge. Keep #335 full-Forge modal browser research and P1.3 cross-command security release gates separate.


## 2026-11-07 — Legacy Spell Engine PR triage documentation-only verification receipt

- **Executable research/docs audit commit:** `e8b4b48685d6b5b0811c3bc9ab22b049a692f2c9` on held draft [PR #336](https://github.com/bob8675309/DNDNEXT/pull/336), based on original `main` `79a6340c08e743e71e1072e40e6ba7204f735a29`. Exactly six documentation files changed: new merge-readiness report, ACTIVE_WORK, this append-only log, docs README, PROJECT_STATE, SYSTEM_REGISTRY. Verified no gameplay, SQL, workflow, package, migration, grant, Vercel config or protected map file in PR diff.
- **Exact-head GitHub checks successful at `e8b4b48685d6b5b0811c3bc9ab22b049a692f2c9`:** [handoff registry #42346875951](https://github.com/bob8675309/DNDNEXT/actions/runs/42346875951), [Class browser polish #42346875869](https://github.com/bob8675309/DNDNEXT/actions/runs/42346875869), [Species rest proficiency #42346875906](https://github.com/bob8675309/DNDNEXT/actions/runs/42346875906), and [free research docs auto-maintainer #42346841783](https://github.com/bob8675309/DNDNEXT/actions/runs/42346841783) each completed SUCCESS. Vercel deployment listing for the `agent/legacy-spell-pr-merge-triage-20261107` branch returned 0; latest production `main` SHA remains `79a6340c` at preceding check.
- **Source trace added:** `utils/spellRecipes/validateSpellRecipe.mjs`, `utils/spellRecipes/preflightSpellRecipe.mjs`, `scripts/validate_spell_recipe_schema_p1.mjs`, `scripts/validate_spell_recipe_preflight_p1.mjs` and the candidate Eldritch Blast SQL are **absent on main** and **present on held #309 source**, verified by separate exact-path GitHub reads. Main already contains approved P1 specification/owner decisions via merged docs-only #310/#311. This supports isolated pure P1 extraction, not wholesale archived PR merge.
- **No release action:** draft #336 not merged. No production Supabase SQL/data/grants, no merge, deployments, paid API usage, model/agent activation, world/town-map or tactical code changes. Existing research PRs #309/#312 remain drafts, green in isolation but **NOT PRODUCTION READY**.
- **This follow-up receipt will produce a NEW documentation-only commit**, so those four exact-head successes do **not** automatically prove checks on the follow-up SHA; inspect GitHub Actions again.
- **ONE NEXT BOUNDED TASK unchanged:** after owner review, prepare new main-based P1 *pure, non-executing* schema-validator/preflight-only extraction and source/CI regression; seek distinct explicit owner merge approval. Keep P1.3 combat security and full Forge modal browser acceptance separate.


## 2026-11-07 — Deployed tactical spell-effects and smoke-work recovery (owner-requested correction)

- **Working branch/PR:** `agent/legacy-spell-pr-merge-triage-20261107`, draft [PR #336](https://github.com/bob8675309/DNDNEXT/pull/336), current prior head `5bafe9a0c4fb51857aff1091848a71712081c4ce` before this documentation-only addition; original main baseline `79a6340c08e743e71e1072e40e6ba7204f735a29`. New commit SHA and checks **PENDING**; do not assign prior CI to it.
- **Reason for changing course:** owner pointed out prior analysis omitted considerable completed spell-effects/combat smoke work. Re-read original main Phase 1G–1Z spell ledgers, deployed effect/damage/healing/migration docs, original smoke helper source and Milestone 2 browser/transaction acceptance, original Common Effects 2026-10-23 design in archived PR #251, 2026-10-24 effects readiness in closed/unmerged #259, and current main combat UI / 48-validator suite. Added independent detailed [Deployed Tactical Spell Effects and Smoke Recovery (2026-11-07)](Deployed_Tactical_Spell_Effects_Smoke_Recovery_2026-11-07.md) and top-level living-document route corrections. **The next task changed** from P1 pure parser extraction to a reproducible mechanism/coverage inventory **before** relocating implementation code.
- **Live PostgreSQL 17.4 read-only evidence, not casts:** public v1–v13 spell-cast RPC chain plus allocated/area/point/directional v1/v2, shared effect/damage/heal functions, private timed-effect/mitigation functions and active timed-expiry/slot bridge triggers exist. Current smoke rows: one **resolved** Round 6/Version 64 (4 participants, 18 log events, 46 command requests, 8 spell_cast events, 0 active conditions/timed rows), plus three archived old smoke sessions. Events explicitly include Fire Bolt, Sacred Flame, False Life, Magic Missile, Acid Splash, Healing Word and attacks/reactions. Historical owner-browser acceptance through Round 6/V63 is documented; today did **not** rerun it. No three-account smoke session found by name/settings filter, not proof it never occurred.
- **On-main code:** 19 explicit class-owned XPHB supported spell keys in `pages/encounters/combat.js`, separate routed RPCs; `scripts/validate_tactical_spell_suite.mjs` calls 48 validator files, including source contract smoke setup/navigation checks. Tests were **inspected**, not reexecuted against live DB; static script coverage is NOT 19-spell authentic browser acceptance. Existing editor/merchant/tactical/maps retained.
- **Archived effects-source parity not deployed:** #251 `68526d451722b1f35ccdf30b42ed42171ee86d90`, original isolated resolver CI [#40134192568](https://github.com/bob8675309/DNDNEXT/actions/runs/40134192568) SUCCESS; stacked #253 `5cfeef36541d6a882144ec00aed56d30bdc5a92a`, real legacy equipment SQL/synthetic tests [#40143532194](https://github.com/bob8675309/DNDNEXT/actions/runs/40143532194) SUCCESS; stacked #255 `dda0f432d963a5b6a87b65e5f6f4bbd27a860602`, 16 real structured catalogue payload subsets [#40148258549](https://github.com/bob8675309/DNDNEXT/actions/runs/40148258549) SUCCESS. #250 Physical Specimen [#40058082253](https://github.com/bob8675309/DNDNEXT/actions/runs/40058082253) SUCCESS but held, unmerged. Current main lacks these experimental private sources; docs #249/#252/#254/#256/#258 were merged.
- **Release decision unchanged:** **No wholesale merges** of #309/#312, #251→#255, #250 or attunement/atomic-attack archive. Current P2 replay/global lock/#317/GM visibility/source-grant and total-character-level correctness gaps remain. P1 validated shape ≠ executable spell; 2024 XPHB identity preserved, unsupported spells GM-assisted.
- **Safety:** No runtime code, application SQL, live DB data/schema/grants, other branch history, protected maps, Vercel deployments, merged PRs, production smoke state, models, agent activation or paid API changes. Documentation-only draft #336 head to verify separately.
- **ONE NEXT BOUNDED TASK:** implement and test one free, **read-only source→mechanic→RPC→validator→dated-smoke matrix/check** for 19 deployed spells in a separate reviewable branch; do not cast/update production, reset smoke or activate held SQL. After that, revisit non-executing P1 preflight extraction as its **own** owner-approved merge decision.


## 2026-11-07 — Exact-source deployed spell/smoke recovery CI verified (follow-up receipt)

- **Verified source commit:** `9e497b2b64128f3fe4f6cb11869a5552caa35cca` in draft [PR #336](https://github.com/bob8675309/DNDNEXT/pull/336) (7 docs-only paths, no gameplay/SQL). This commit's four GitHub Actions workflows completed **SUCCESS**: [Class browser #42348142684](https://github.com/bob8675309/DNDNEXT/actions/runs/42348142684), [handoff registry #42348142728](https://github.com/bob8675309/DNDNEXT/actions/runs/42348142728), [Species rest + build #42348142701](https://github.com/bob8675309/DNDNEXT/actions/runs/42348142701), [free docs maintenance #42348139023](https://github.com/bob8675309/DNDNEXT/actions/runs/42348139023). These are CI for **documentation corrections**, not new live spell executions.
- **GitHub/Vercel live recheck:** `main` still `79a6340c08e743e71e1072e40e6ba7204f735a29`; latest production deployment `dpl_4MKLuoTHpR3JJzxkENcpWsdfoYX1` READY and identical main SHA; 0 deployments from the documentation research branch. PR #336 remains draft, unmerged.
- **New documentation:** `docs/Deployed_Tactical_Spell_Effects_Smoke_Recovery_2026-11-07.md` and corrected merge audit, registry, navigation/active-state docs already committed at `9e497b2b64128f3fe4f6cb11869a5552caa35cca`. Proof boundaries unchanged: current installed server functions/old persisted smoke logs read-only; historical original rollback/owner browser evidence; exact-head green isolated effects research only on archived PRs, not a new multi-user 19-spell browser test.
- **This append-only receipt is a separate documentation commit; its own exact-head CI is pending until rerun.** Do not mislabel prior run IDs as accepting a new SHA.
- **No production mutations, live SQL writes, merges, deployments, paid API/AI activation, old smoke reset or map changes.**
- **ONE NEXT BOUNDED TASK remains:** a free read-only 19-spell deployed source→RPC→validator→historical smoke/effects preservation checker on a separate reviewable branch. Then consider a new-main-based pure P1 schema/preflight-only extraction with explicit owner merge approval.


## 2026-11-07 — Archived atomic combat effects test provenance correction (still docs-only)

- **Branch:** draft #336 `agent/legacy-spell-pr-merge-triage-20261107`; prior docs-only source head `bda11428c5c86d2cf0c3e32abe0e75356d070400` (new commit and CI pending). No app/SQL runtime changes.
- **New exact-source review:** examined closed-unmerged original #275, #281–#285, #291–#299 PR bodies and exact-head workflow results; recovered real-source PG16 parity in #294 for Guiding Bolt + Vicious Mockery one-use attack-roll effects and Oct 16 typed Resistance-before-flat-DR equipment mitigation, alongside private multiattack candidate transaction replay/rollback. On #294 `8d37dc76e9561f63df73eba647353ff3a6cbaaa0`, [canonical helper #40628231333](https://github.com/bob8675309/DNDNEXT/actions/runs/40628231333) and [atomic candidate #40628231209](https://github.com/bob8675309/DNDNEXT/actions/runs/40628231209) both SUCCESS (and 11 other exact-head workflows green).
- **Negative evidence preserved:** Final #299 head `c73075d92ca9361dc05bc901d2d6652a33ef857a` had **two** failed PG16 executions: [#40801549016](https://github.com/bob8675309/DNDNEXT/actions/runs/40801549016) and [#40801549033](https://github.com/bob8675309/DNDNEXT/actions/runs/40801549033). Exact logs show `scripts/fixtures/attack_action_atomic_weapon_candidate.sql:281`, record `v_a` missing `controller_user_id`. Distinguish test fixture/source-shape break from any proven deployed runtime bug. Do **not** infer fully green terminal archive from #294 green intermediate research.
- **Research guidance unchanged:** keep these archived source and CI oracles, record both successes and failures in a free read-only mechanic→RPC→regression inventory before independent pure P1 extraction. No production writes, new encounters, merges, deployments, paid calls or model activation. New documentation commit/head checks need independent verification.


## 2026-11-07 — Owner memory verified: spell-by-spell → mechanics-family/recipe pivot (docs-only)

- **Branch/PR:** `agent/legacy-spell-pr-merge-triage-20261107`, draft [#336](https://github.com/bob8675309/DNDNEXT/pull/336); previous head `b69e55ad99bcd05911f3aa61b782e9088817e21c` before this docs-only patch. **New SHA/CI pending**; do not reuse previous green runs.
- **Owner request/finding:** Re-read `Spell_Magic_System_Foundation.md`, `Tactical_Encounter_Phase1I_Spell_Foundation_Status.md` and 1Z ledger, `Tactical_Spell_Mechanics_Review_2026-10-31.md`, `Composable_Spell_Engine_AI_Readiness_2026-10-31.md`, `Spell_Engine_PrePivot_Audit_2026-10-31.md`, `SPELL_ENGINE_DECISIONS.md`, `Spell_Recipe_P1_Schema_2026-10-31.md`, original held #309 P1 classifier/validator/preflight/12 synthetic fixtures and #312 P2 seven-spell source-contract/Fire Bolt parity code. **Confirmed exact pivot** from 19 individual tactical adapters to mechanics families and source-qualified declarative recipe *design* on 2026-10-31; did not deploy an interpreter. Historical audited size 1037 spells/391 XPHB/24 attacks is dated Oct 31, not a claim of requerying live database today.
- **Exact-path branch verification:** `utils/tacticalSpellMechanicsReview.mjs`, `scripts/validate_tactical_spell_mechanics_review.mjs`, `utils/spellRecipes/validateSpellRecipe.mjs`, `utils/spellRecipes/preflightSpellRecipe.mjs` are in held #309 (`a24006624380570bd693a768e97a0c689f1d42b5`) and **not in main**. `scripts/validate_spell_recipe_p2_shadow_contracts.mjs` and `scripts/validate_spell_recipe_p2_fire_bolt_shadow.mjs` in held #312 (`26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254`) and **not in main**. No generalized live casting executor was identified or installed in this investigation.
- **Key guardrail:** Mechanics family classification, synthetic closed-graph schema validity, deployed 19-spell legacy RPСs, and real recipe executor acceptance are separate. Shared engine is to REUSE those deployed timing/mitigation/geometry/resource/log authorities, never replace working behavior without source/role/rollback/smoke parity. “One-at-a-time” remains the safe **migration/validation** strategy after generic engine implementation, not a mandate for 391+ independently-coded RPCs.
- **Files/docs changed:** this append-only receipt, active-work navigation, forensic recovery report. No gameplay JS/SQL or owner-decision rewrite. **No production SQL writes, merges, new deployments, paid calls, agent/model activation, smoke reset, or protected map changes.**
- **ONE NEXT BOUNDED TASK unchanged:** free, read-only 19-spell source→family→current RPC→validator→historical real smoke/rollback matrix with CI drift guard. Then separate review of P1 pure parser and P2 true Auth parity, explicit owner approval before any merge/rollout.


## 2026-11-07 — Owner-approved durable handoff system / free-agent correction (documentation release candidate)

- **Owner instruction:** stop losing research during chat migrations; preserve all important results, remove conflicting *current* task entry points, use the existing research agent and make next-chat recovery fast. Owner authorized **safe documentation pushes/merges** and related no-cost handoff validation. This does **not** mean bulk merging held gameplay, production SQL/RLS, authorizing paid Codex or activating in-game AI.
- **Source branch:** draft [PR #336](https://github.com/bob8675309/DNDNEXT/pull/336), base `main` at original audited `79a6340c08e743e71e1072e40e6ba7204f735a29`, previous research head `c50ac1f134ec862fb4e0237cd100966450138b9d`. **New executable/docs commit SHA and exact-head CI PENDING**; record actual result after push, not a guessed SHA.
- **New single source of human-authored truth:** `docs/NEXT_CHAT_START_HERE.md` (five-minute new-chat protocol, protected boundaries, current 19-spell preservation task, 19 deployed spells/48 validators/real smoke/Oct31 mechanics recipe pivot, held #309/#312 and archived effects, #324–#335 Forge original PG17+local signed JWT / J169 choice-only Chromium evidence, P1.3 and NPC privacy, free vs paid agent). `docs/WORKSTREAMS_AND_PR_DEPENDENCIES.md` is dated scope/dependency/merge gate navigation. No old evidence removed.
- **Aligned entry points:** AGENTS, START_HERE_ACTIVE_HANDOFF, README, PROJECT_STATE, ACTIVE_WORK, DOCUMENT_LIFECYCLE, PHASED_DEVELOPMENT_CHECKLIST route to the new single-page authority and mark older next tasks historical. Registry remains evidence-scoped, historical. The append-only log preserves exact source and failures.
- **Free agent correction:** `scripts/agents/project_health.mjs` must explicitly link to the new canonical owner task and disclaim fixed four-anchor #317/#321/#324/#325 coverage. `scripts/agents/validate_project_health.mjs` and existing offline `scripts/validate_handoff_registry.mjs` are adjusted to fail on missing canonical navigation. **Do not falsely activate** paid supervised research #325 or turn a push-triggered free reporter into a continuous agent.
- **Safety:** No world/town/tactical gameplay code or production SQL/data/grants, no original smoke row reset, no AI model/API use, no experimental PR merge. A docs-only merge may trigger normal Vercel build; verify actual deployment state afterward, not in advance.
- **ONE NEXT BOUNDED TASK AFTER DOC MERGE:** free read-only 19-spell deployed source→family/exception→RPC/SQL→validator→historic real smoke vs rollback/synthetic matrix and deterministic CI drift check; only later separate pure P1 non-executing extraction. Forge full modal J169 follow-up remains a separate held task.



## 2026-11-07 — Owner-approved phase closeout and handoff retirement; DOCS ONLY

- **Owner request:** consolidate finished phases/PRs, remove conflicting outdated "next task" instructions, and **merge the resulting documentation** into main after exact-head checks (not leave it floating as a draft). This is explicit consent for this documentation-only change, **not** authority for merging #337 or #309/#312, altering gameplay/SQL, deleting evidence, or performing paid/AI actions.
- **Baseline verified before branch:** GitHub main `2d2135ced24bcb4fbb4d8ccefc27bda70e91eb05` after merged docs #336; Vercel production READY `dpl_4DT1FX8sc4NjGbFQYTWiUzVXu2Lc`, same source SHA. Created branch `docs/phase-closeout-order-20261107` from this exact main SHA. At audit 20 open PRs, all draft; #337 was open main-based research head `e10fed97936e03c7c6fd416ef64dbb5d2605f58c`, with three green exact-head CI workflows.
- **Documentation-only changes:** new [single C0–C5 closeout order](PHASE_CLOSEOUT_AND_PR_CONSOLIDATION_ORDER_2026-11-07.md), updated one [NEXT_CHAT_START_HERE](NEXT_CHAT_START_HERE.md) and [ACTIVE_WORK](ACTIVE_WORK.md), source/PR [dependency matrix](WORKSTREAMS_AND_PR_DEPENDENCIES.md), refreshed README/AGENTS/PROJECT_STATE/registry/checklist/lifecycle. Ten formerly competing long historical handoff/index files copied **verbatim** to `docs/archive/historical_handoffs/`, with old paths retained as obvious redirect stubs or concise current files; [file-by-file rationale](ARCHIVED_HANDOFFS_2026-11-07.md). No original tactical spell ledgers, failed #299 logs, Forge signed original fixtures or historical append-only records deleted.
- **Milestone classification:** P0.1–P0.7 closed historically, original tactical Phase 1A–1Z deployed implementation complete, P1.1 audit complete, P1.2 **design-only** complete after #316/owner R1–R3 (R4 deferred P1.5). P1.3–P1.9 runtime authorization/lock release not done; P2–P6 remain scoped future/research milestones. These are not production acceptance claims.
- **Live read-only verification:** `inventory_items_owner_type_check` allows `character` and old `inventory_items_owner_type_chk` CHECK NOT VALID forbids it; deployed original `private.materialize_player_forge_starting_equipment_v1` contains `'character'` owner insert (MD5 `653e1b9d7cc47dcff2cef33a674b97f4`). No production query executed that changes data, and full original Forge v3 failure not claimed until C2 PG17 reproducer.
- **Validation boundary:** Documentation source/registry CI and exact PR head must be rechecked after this commit; **no CI result claimed until GitHub Actions reports success**. No gameplay code, runtime JS, SQL, RLS/grants, world/town maps, database data, original smoke encounters, research PR merge, deployment trigger manually executed, or paid-agent call.
- **ONE NEXT BOUNDED ACTION AFTER DOCUMENT MERGE:** review [draft #337](https://github.com/bob8675309/DNDNEXT/pull/337) exact-head, source-only evidence and CI; obtain **separate owner merge decision**. Then C2 disposable PG17 owner-type constraint repro. Always recheck actual main/Vercel SHA after the docs merge.


## 2026-11-07 — C1 review, live read-only 18-RPC presence and #337 main-document reconciliation

- **Owner-authorized scope:** proceed with C1 preservation review, **not automatic merge**. Current canonical `main` `52c5ef1ce2830869545963ba47378fd5249b9f21` follows owner-approved docs-only #338; prior #337 started on `2d2135ced24bcb4fbb4d8ccefc27bda70e91eb05` and its old task text conflicted with newer main. Reconciled the research branch as a merge commit with both parents while **keeping the newer main `ACTIVE_WORK.md` intact**. Complete unmerged PR research-only handoff paragraphs are archived at [PR337 archival handoff](archive/historical_handoffs/2026-11-07__PR337_BRANCH_ONLY_HANDOFF_RECEIPTS.md), not dropped or made authoritative.
- **Independent read-only live DB check:** on DnDWeb `ucggczovhmauhshvhusx`, all **18 expected public casting RPC names** appeared as exactly one installed overload each, with signatures containing `p_assignment_id` and `p_request_id`. Fire Bolt and Cure Wounds share the v1 RPC, so 19 spell keys correspond to 18 public function names. No installed-body hash comparison, genuine Auth, 19-spell browser test or cast was performed.
- **Source review fixes:** independently pin all **19 original XPHB spell identities** instead of trusting manifest/UI self-agreement, and all **48 baseline tactical validator identities** instead of only counting 48; permit later additional validators without masking disappearance of an original. Preserve both positive #294 and negative terminal #299 historical CI. Added negative-control mutations for non-spell validator removal and positive-receipt tampering.
- **Rules boundaries:** existing Acid Splash held #309 taxonomy discrepancy and original cantrip `classLevel` vs total-character-level review gap remain explicitly open; source-manifest labels are descriptions, not permissions, recipes or claims of full 2024 mechanics. Existing 19 deployed adapters are regression oracles for future shared recipes; no evaluator deployed.
- **Exact-head status:** new PR merge commit/Actions and all negative controls **must be verified after this receipt**; old run `42387140913` was passing on prior head `e10fed97936e03c7c6fd416ef64dbb5d2605f58c`, not the current branch. **No live SQL/data/RLS/grants, encounters, world map, AI costs, merge or runtime changes**.
- **ONE NEXT TASK:** finish final exact-head CI/changed-file audit for draft [#337](https://github.com/bob8675309/DNDNEXT/pull/337), report remaining evidence limits, request owner decision whether to merge **this narrow preservation research**; only afterward proceed to C2 disposable source-authentic Forge constraint reproduction.


## 2026-11-07 — Owner-approved C1 spell-preservation merge and C2 live/held signed-source discovery (no production Forge patch)

- **Owner action:** explicitly approved [PR #337](https://github.com/bob8675309/DNDNEXT/pull/337). At exact head `93c56518dbd5cbf3f7d25428e6cb3c64caba7824`, preservation, handoff and class-browser CI all passed; marked draft ready and squash-merged as `dbc7006919f35c8f7b12921bf468c4f949ca77ad`. Verified GitHub main at that SHA, matching Vercel production `dpl_7CMJFxVDkK1hzuBE7AZKG68BbRsn` READY. No gameplay runtime/SQL was changed by this merge.
- **C2 source-live SELECT-only recheck:** DnDWeb PG17.4 retains overlapping validated `inventory_items_owner_type_check` allowing `character` and legacy `inventory_items_owner_type_chk` `NOT VALID` excluding it; original `private.materialize_player_forge_starting_equipment_v1` hash `653e1b9d7cc47dcff2cef33a674b97f4`, original public v2/v3 hashes, actual DEFERRABLE INITIALLY DEFERRED progression trigger. Live inventory RLS enabled (not forced); authenticated table SELECT/INSERT/UPDATE/DELETE granted; exactly four permissive owner-or-Admin policies based on `user_id = auth.uid()` without character-owner authorization. No live data/DDL writes.
- **Discovered existing substantial original-source Forge evidence rather than duplicating:** [held #335](https://github.com/bob8675309/DNDNEXT/pull/335) at `d3168539b203f5394177df0f343111ba89418807` had **successful** [original signed local PG17/GoTrue CI 42345186896](https://github.com/bob8675309/DNDNEXT/actions/runs/42345186896): J79 v2 genuine signed deferred COMMIT `23514` and full rollback; J81 test-only old CHECK drop repairs; J83 restoration fails again; J86/J87 shows old RLS character-owned direct DML hazard; J88–J93 combined four-policy + CHECK research candidate prevents character forging while preserving source-original Forge; J95 genuine signed source v3 market/stock/item/currency commits after candidate. These tests are original-source with reduced catalog/role subset and **17/31 original trigger DDL staged**, not full browser release.
- **New direct-v3 pre-fix control:** Added **J79B** to the existing held #335 GoTrue suite at `19d7275d24d26f9641c9e6d98ea24cf9431f4d81`: expect original `create_player_character_v3` through v2 deferred gear under both original CHECKs to raise exact old-check `23514` and fully roll back. **CI result not yet claimed in this receipt; check exact-head work.** No branch merged or production app/schema touched by this test.
- **C2 release boundary:** dropping legacy owner CHECK alone is **NOT safe**. Combined SQL in held `sql/candidates/20261105_inventory_character_owner_constraint_and_dml_review_v1.sql` is review-only and not installed. Preserve real Auth/RLS, four policy operations, all 31 triggers, class/background/source catalog, Admin/profile, inventory/crafting/merchant consumer browser, concurrent locking, migration/rollback approval. C2 defect diagnosis can close only after J79B CI; production fix requires separate explicit authorization.
- **ONE NEXT ACTION:** verify actual latest #335 signed-JWT job J79B and record exact results; if successful, shift to C3 unique-fixture/PR consolidation crosswalk, without merging held research or changing production SQL. See [new C2 canonical evidence](C2_FORGE_CONSTRAINT_AND_RLS_CLOSEOUT_2026-11-07.md).


## 2026-11-07 — C2 J79B original-v3 negative control PASSED; source diagnosis complete, no release

- **Exact tested held Forge head:** [#335](https://github.com/bob8675309/DNDNEXT/pull/335) `19d7275d24d26f9641c9e6d98ea24cf9431f4d81`, original signed JWT + disposable PostgreSQL17/GoTrue/PostgREST [Actions run 42396598675](https://github.com/bob8675309/DNDNEXT/actions/runs/42396598675): **SUCCESS**. Both `true-local-supabase-jwt` and `original-pg17-replay` succeeded; all five triggered checks green. Log explicitly: `PASS J79B real signed original v3->v2 feat+gear CREATE fails 23514 at deferred COMMIT under both old/new CHECKs; all writes rolled back`. Original J79 v2 `23514`, J81 constraint scratch control, J86/J87 current RLS character-inventory forgery risk, J88 research-only combined four-policy+obsolete-CHECK candidate, J90 legitimate Forge and J95 signed original-v3 market/stock/currency success remain green.
- **Evidence tier:** C2 *source-authentic local reproduction and causal/security diagnosis COMPLETE*. **No production solution deployed**. The held candidate is NOT an accepted migration. Research source is stacked under held NPC privacy #321 and incomplete 31 original trigger graph (last 17/31 staged, 14 omitted), reduced catalog/roles and no end-to-end browser. All production SQL/data/RLS/grants unchanged; no exploit was attempted against production. Independent live metadata shows old NOT VALID CHECK still enforced and original permissive four inventory policies unchanged.
- **C1:** previously merged owner-approved source-only #337 as `dbc7006919f35c8f7b12921bf468c4f949ca77ad`, Vercel production `dpl_7CMJFxVDkK1hzuBE7AZKG68BbRsn` independently READY at same SHA.
- **ONE NEXT TASK:** C3 crosswalk of source-original unique fixture/DDL versus duplicated/stale Forge [#324→#335](https://github.com/bob8675309/DNDNEXT/pull/335), NPC private-profile [#321→#323](https://github.com/bob8675309/DNDNEXT/pull/323) + #320, and P1.3 #317 research PRs; identify clean-main extraction destinations and blockers. No PR merge/closure, real SQL deployment, world/town/combat gameplay changes or paid AI without separately scoped owner approval.


## 2026-11-07 — C3.0 complete: 19 original open-PR source/CI/file inventories and precise de-stacking plan

- **Source baseline:** GitHub `main` `4635817c78ebb453428fbdc89b1c19f0da3a6c0e` after C2 docs-only #339. Exactly **19 open draft PRs** at audit. Every PR's exact head SHA, immediate base and all changed file paths preserved in [nine-Forge manifest](evidence/C3_FORGE_STACK_CHANGED_FILES_2026-11-07.json) (146 per-PR changed path entries) and [other-ten manifest](evidence/C3_NONFORGE_OPEN_PR_CHANGED_FILES_2026-11-07.json) (342 entries); repeated paths expected. [Full decision crosswalk](C3_RESEARCH_PR_CONSOLIDATION_CROSSWALK_2026-11-07.md). Current source checks were **read-only GitHub GET**; no production Supabase data or game change.
- **Verified overlap via Git blob SHA, not just similar names:** 11/13 files changed in UI-only #320 are byte-identical in integrated secure #323; the two exceptions are updated centered-profile CI and `components/NpcPanel.js`, which #323 deliberately retains from secured #322 plus Admin Drawer. #324→#335 Forge stack inherits **#321, not #322**, and its `sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql`, `scripts/test_p1_3_npc_profile_safe_local_auth.mjs` and `scripts/validate_p1_3_npc_profile_rls_source.mjs` remain older #321 blob versions; do not promote them as current. #335 has no CreatorBackstoryPanel and its NpcPanel equals main's old file. #317 security research GitHub mergeable_state=dirty; optional agent #325 dirty. Counts versus main are tree differences (including stale docs), not independent shippable changes.
- **Evidence tiers preserved:** #317 source original / local PG16/17 and signed-JWT work had 10/10 exact-head workflow success but **no universal command lock/replay release**; #321 source privacy genuine JWT research, #323 five integration workflows green but SQL/reader/GM/creator/outsider browser release missing; #335 latest `19d7275d24d26f9641c9e6d98ea24cf9431f4d81` all five workflows passed, J79/J79B signed 23514 rollbacks, J86/J87 old-policy forged-character inventory behavior, J88–J102 combined RLS/CHECK *disposable* candidate and J169 rendered `SourceChoiceFields` only. **17/31** original Forge trigger DDL staged, **14 missing**; full NewNpcModalV3 browser-to-RPC never claimed.
- **Consolidation classification:** C3.0 file/PR/CI crosswalk **COMPLETE**; **C3.1 Forge clean-main research extraction NOT YET EXECUTED**. Planned independent packages: source-only Forge fixtures/tests/CI; P1.3 source-original lock/replay tests; coordinated NPC #321+revised #322+#323 secure interface; optional #318/#319. #320 becomes potentially redundant only after #323 safe extraction; #309/#312 recipe research separate; paid #325 conditional. Preserve all failed and positive historical receipts and the current canonical work queue. No PRs closed or merged; no runtime, SQL/permission, world/town-map, data, or paid actions.
- **ONE NEXT TASK:** trace `#335` transitive test/fixture/import includes and extract a dependency-closed **Forge-only**, nonexecuting source/JWT/PG17/isolated React research branch from *latest main*, explicitly excluding the inherited obsolete #321 NPC-secret candidate and older canonical handoffs. Run exact-head source and genuine disposable CI; report reductions vs originals before requesting a separate approval for any research merge/PR retirement. [ACTIVE_WORK](ACTIVE_WORK.md), [C3 crosswalk](C3_RESEARCH_PR_CONSOLIDATION_CROSSWALK_2026-11-07.md).


## 2026-11-07 — C3.1 isolated Forge original-source research extraction COMPLETE at exact CI; held for owner merge decision

- **Clean branch and source:** draft [PR #341](https://github.com/bob8675309/DNDNEXT/pull/341), `research/forge-isolated-source-tests-20261107`, rooted directly at GitHub main `1ccde22f57c37dfed2e26473e8f28b11f639c8db`, original held Forge #335 `19d7275d24d26f9641c9e6d98ea24cf9431f4d81`, tested head `3a1536754359af0bdab23c0764f49e85ea7d0d2d`. **66** immutable original Git blob copies: original Forge fixtures/tests/source validators, guarded review-only SQL candidates, local GoTrue/PG17 and Chromium workflows, plus two new provenance files ([manifest](https://github.com/bob8675309/DNDNEXT/blob/research/forge-isolated-source-tests-20261107/docs/C3_1_FORGE_EXTRACTED_BLOBS_2026-11-07.json)). Main app's ten inspected prerequisite UI/utility blob SHAs were identical to original #335.
- **Explicit exclusions:** no inherited old #321 NPC stage-three secrets SQL/validator/fixture or #322/#323 application changes, no AGENTS/ACTIVE_WORK/HANDOFF/registry overwrite, no main application component/runtime modifications. Four nonrequired Forge automation/trigger-audit helpers excluded; old research remains in #335. Three original 20261105 SQL candidates are retained only as source/review fixtures executed in guarded disposable PG17, never production.
- **New exact-head CI:** [original Forge source and authentic local JWT/PG17 #42400448866](https://github.com/bob8675309/DNDNEXT/actions/runs/42400448866) **SUCCESS** both `original-pg17-replay` and `true-local-supabase-jwt`. Logs explicitly PASS J79 original v2 and J79B v3 deferred `23514` atomic rollback; J81 scratch old-CHECK removal; J86/J87 old source RLS unauthorized direct I; J88 single-transaction four-policy+CHECK scratch candidate; J90 authorized original create; J95 original signed v3 market and J168 original frontend serializer→v3. [React Chromium #42400448862](https://github.com/bob8675309/DNDNEXT/actions/runs/42400448862) **SUCCESS** J169 isolated `SourceChoiceFields`. [Preservation #42400448867](https://github.com/bob8675309/DNDNEXT/actions/runs/42400448867), [class browser #42400448945](https://github.com/bob8675309/DNDNEXT/actions/runs/42400448945), [handoff #42400448946](https://github.com/bob8675309/DNDNEXT/actions/runs/42400448946) also **SUCCESS**. Original negative and positive fixture outputs/limited proof tiers retained.
- **Acceptance boundary:** C3.1 extraction/source-local acceptance done **on draft only**, no original Forge parent PR merge/closure, no production migration/SQL/RLS/grant/data changes, no full source catalogue, only 17/31 original triggers staged, no complete `NewNpcModalV3` signed browser path, no release acceptance or paid AI.
- **ONE NEXT TASK:** ask owner for **separate explicit approval** whether to merge narrow research-only [#341](https://github.com/bob8675309/DNDNEXT/pull/341). If approved, recheck exact head/CI and main, merge only extracted test package, validate current GitHub/Vercel, then proceed C3.2 source-only P1.3 lock/replay test consolidation, without closing old PRs until independent retirement authorization.


## 2026-11-07 — Owner-approved safe research merges #341, #319, #343; C3.3 integrated NPC privacy NEXT

- **Owner authority:** "yes merge anything that can be done safely and makes sense" granted approval for independently reviewed, source-only research/test packages; not permission for production SQL/RLS/grants, gameplay behavior, unsafe stacked UI, paid agents or deleting historical evidence. Source/CI audited, source SHA guarded before merging.
- **[#341](https://github.com/bob8675309/DNDNEXT/pull/341) MERGED research-only:** head `3a1536754359af0bdab23c0764f49e85ea7d0d2d`, five exact-head source/GoTrue/PG17/Chromium/hand-off checks GREEN, squash main `70b96cfb86a65c93c525239c623103f8df242844`. 66 unchanged original Forge fixture/test/workflow files, three `sql/candidates/` are UNAPPLIED and only exercised against disposable local PG17; inherited old #321 NPC privacy SQL/client/handoff not imported. Genuine signed original v2/v3 J79/J79B deferred `23514` and J86–J102 combined scratch RLS+CHECK accepted locally, J169 actual isolated Chromium `SourceChoiceFields` clicks. NOT full NewNpcModalV3 original browser creation or production migration.
- **[#319](https://github.com/bob8675309/DNDNEXT/pull/319) MERGED research-only:** original PR head `28f014637bd6bd7bb80cca1ccf8d8218cdeedbe5`, source-original disposable PG17 M01–M06/validator/handoff 3 exact-head workflows success; main merge `537b570083b3f18faad6d3038c131bee61af273c`. Six **additive** test/doc/workflow and `sql/candidates/20261104_player_forge_preserve_legacy_sheet.sql` files, no runtime source files. Verified `PlayerCharacterProfilePanelUnified.js`, `NewNpcModalV3.js` and `validate_unified_character_forge.mjs` blob identities unchanged from PR head to main. Candidate replaces one guarded `public.create_player_character_v2` SQL clause **only if separately authorized later**; not applied to production or existing `players.sheet`.
- **[#343](https://github.com/bob8675309/DNDNEXT/pull/343) MERGED research-only:** exact test source head `6563ded3fcce49429de4ffa92058a8389c8871bf` derived directly from `537b5700`, **all nine exact-head** CI success: Class browser, handoff, static lock graph, PG16 concurrency, v9/v8 routing, original Forge materializer locks, original Admin activation concurrency, real GoTrue/JWT level-up v5 and original legacy spells. Squash main `4adfb89568636afc9b326842a769f220b61707c1`. Original 100 source P1.3 fixture/test/validator/workflow/read-only-audit paths + two verbatim archived old owner/graph research documents + two provenance records. Only lock-graph source/archive-path references adjusted; no new runtime command SQL. Existing main P1.2 contract validator retained instead of overwriting with older #317 variant. Original #317 37 historical docs and its open PR remain for subsequent unique-proof retirement review.
- **Other PR gate:** Held #318 Admin UI/permission notice and #320/#321→#323 NPC privacy involve actual client/permission cutover; #309/#312 composable Spell Engine research includes experimental spell and authorization work; #325 paid agent; old Forge #324–#335 remain stacked. They were deliberately **NOT merged**. No old draft closed because full unique historical proof/document retention and owner-controlled retirement decisions remain outstanding. Current 18 old draft PRs (after 3 merges), re-fetch each session.
- **Production/release effects:** no Supabase DDL, table/RLS, grants, inventory data, gameplay/character component change, map behavior, paid AI, destructive migration or manual Vercel action. GitHub main source `4adfb89568636afc9b326842a769f220b61707c1` verified after #343; production Vercel SHA/status must be independently rechecked and not assumed from merge alone.
- **ONE NEXT TASK:** C3.3 coordinated NPC privacy server-safe Profile/GM creator secret audit from revised #321→#322→#323 and secure Profile-first presentation (avoiding old #320 NpcPanel). Plan non-installing source/role tests and browser/rollback matrix before a *separately approved* runtime+SQL release. Follow [ACTIVE_WORK.md](ACTIVE_WORK.md) and [C3 crosswalk](C3_RESEARCH_PR_CONSOLIDATION_CROSSWALK_2026-11-07.md).


## 2026-11-07 — C3.3 integrated NPC privacy/Profile draft #345 (12/12 CI), coordinated SQL/client release still blocked

- **Actual work:** clean-main [draft #345](https://github.com/bob8675309/DNDNEXT/pull/345) at `8ddbdbc6e3164be3857b1e738684b336a848a2a2` based on `997902aafe2facd8a492b005f8da4acb8342aeb2`; unified exact integrated #323 source with **revised #322** GM/creator privacy (not #321 old stage-three), 3 **UNAPPLIED** SQL research stages, 4 archived historical source docs and source manifests. Added narrow `PlayerCharacterProfilePanelUnified.characterSelectColumns` fallback fix plus validator when stage2 role-wide narrative SELECT revocation was found to break player Profile. **35 modified/added files**, zero production migrations or data writes; world map sprites/routes unchanged.
- **Read-only live DnDWeb 17.4:** original RLS/character sheets visibility policy remains; authenticated direct background/motivation/quirk/mannerism/voice SELECT allowed, legacy characters.secret direct SELECT and UPDATE already denied. Old authorized-source hashes match held guarded candidates; new NPC safe Profile/GM dossier/creator RPCs and stage-three tables not present. No user contents inspected; original-source local expected unsafe baseline is **not a reported production breach**.
- **CI exactly on `8ddbdbc6e3164be3857b1e738684b336a848a2a2`:** **12/12 SUCCESS**, including local signed V00–V24 [run 42406368734](https://github.com/bob8675309/DNDNEXT/actions/runs/42406368734), safe client + Next.js [42406368766](https://github.com/bob8675309/DNDNEXT/actions/runs/42406368766), centered Profile/Next.js [42406368639](https://github.com/bob8675309/DNDNEXT/actions/runs/42406368639), existing original Forge authenticated PG17 suite [42406368823](https://github.com/bob8675309/DNDNEXT/actions/runs/42406368823), plus eight existing workflows: portrait authority, Species Heritage, NPC Forge foundation, legacy player-sheet, Class browser, tactical spell preservation, PR170 browser correction and handoff registry. V00/V06/V09 deliberately show unsafe baseline; V19–V23 uses **reduced** creation wrapper, not full original Forge+privacy stage integration. Real application browser GM/outsider tests NOT performed.
- **ONE NEXT TASK:** full source-indexed direct characters/sheets and definer reader consumer compatibility under stages1–3 ACL/RLS for original Forge, Admin NPC, player Profile, map/town/inventory, merchants, printing and privilege/role combinations; add exact signed local tests and narrow fixes. Then original full Forge v2/v3 creation/creator trigger and true authenticated browser, coordinated migration/rollback and separate owner production release approval. Do not merge draft #345, apply SQL candidates, close #320–#323 or touch world-map simulation.


## 2026-11-09 — Owner-directed all-open-PR preservation and integration-first roadmap (documentation branch)

- **Owner-approved product decisions:** Integrate Spell Engine #309/#312/#347; NPC/familiar/sidekick delegated control #312; global tactical authorization/replay/concurrency #317/#312; Admin creation notices/rights #318; secure centered NPC Profiles/creator Story #320–#323/#345; immutable player Forge original-source/JWT/Chromium acceptance #324/#328–#335. Keep optional supervised research agent #325 FOR LATER without paid API use. Delegation-only spell projection is **known and currently available**, not full assigned/unprepared/secret list. World-map centered Profile design retained, actual map presentation requires owner visual review before deployment.
- **Repository state at review start:** GitHub `main` `9437b9d0a2bedc3ba78110c612543f6033674a72` (this session performed no `main` writes), branch `docs/pr-preservation-integration-order-20261109` created explicitly from that SHA. Twenty open drafts, all exact original PR heads/CI inspected; none showed failed current-head checks. #345 27 success + one skipped and #347 six success + one skipped at observed heads. Details/source/blob provenance in `docs/pr-integration/PR-*.md`.
- **Scope performed:** Twenty per-PR individual source/feature/role/SQL/test/negative-control/CI/diff inventories covering **584 immediate PR file rows** with original per-file Git blob SHAs. Added `docs/pr-integration/README.md` owner decision/dependency index and `docs/PR_INTEGRATION_PRIORITIZED_PHASED_PLAN_2026-11-09.md` I0–I6 order; updated canonical next-chat/active/phase/dependencies/README/AGENTS/project-state pointers; archived prior ACTIVE_WORK intact. Do not conflate repeated paths between stacked PRs with 584 distinct files.
- **Source/evidence tier:** GitHub PR metadata/files/changed Git blobs, owner original decision documentation, exact-head check-run summaries and selected actual source/API and original test reports. This is a preservation/roadmap **documentation-only** change, not an independently executed end-to-end recreation of each old PR suite nor a fresh whole-database audit. Verify final docs PR SHA and CI after opening.
- **Supabase backup:** local `C:\PrivateDNDNextBackup` includes PostgreSQL archive 16,704,002 bytes, four Storage folders 340 objects, and 341-file 469,857,682-byte checksum manifest, as recorded in #345. Already captured. An encrypted second/offsite copy and independently tested isolated database + actual Storage byte restore are NOT verified.
- **No production changes:** no production SQL, RLS/grants, data or Storage modifications, Vercel deployment, `main` merge, world-map source change, paid model/agent invocation, or research PR closure. SQL on #345, #324, #312 and #317 remains candidate/research; original 19 adapters retained.
- **ONE next bounded task:** source-locked #324/#328–#335 original Forge/Warlock/Wizard/nonce/trigger/stock/permission fixtures versus #345 secure C3.3 compatibility and overlap crosswalk (I1-A), then the smallest original test/source-only integration draft, before a separately approved paired SQL/website release.

## 2026-11-09 — PR #348 handoff-registry corrective documentation receipt

- **Branch:** `docs/pr-preservation-integration-order-20261109`, based on `main` `9437b9d0a2bedc3ba78110c612543f6033674a72`; prior review head `9c3729c668d201e84afe39f842ddbf13e0e205fb`. This append-only note accompanies a follow-up doc-only commit; verify the resulting exact commit and CI on GitHub after publishing.
- **Observed original exact-head CI:** 4 successful checks, one skipped preview, and one failed `handoff-registry` at [job 129037452075](https://github.com/bob8675309/DNDNEXT/actions/runs/42580396098/job/129037452075). The failure reports precisely four `ACTIVE_WORK` navigation/phase/next-task invariants, not an application or security fixture failure.
- **Correction:** Preserve the new owner I0–I6 priority and all 20 PR dossiers while adding the canonical next-chat link, S0–S7 phased-checklist link, one current P1/P1.3 registry identifier, and the explicit `Next single action:` required by the existing validator. No weakening of the validator and no change to owner-selected priorities.
- **Evidence boundary:** Runtime CI needs a fresh exact-head run. This is documentation-only; no SQL migration, production data/Storage, Vercel deployment, world-map change, PR retirement, paid AI, or main merge.
- **ONE NEXT TASK:** verify PR #348 exact-head handoff-registry and documentation CI; then I1-A original Forge #324/#328–#335 vs secure C3.3 #345 source/blob/trigger/JWT/Chromium compatibility matrix before an approved source-only extraction.


## 2026-11-09 — I1-A Forge original source/trigger/Story dependency crosswalk

- **Four source trees:** main 9437b9d0a2bedc3ba78110c612543f6033674a72; #324 f1a2c564046ab93a0bfa0732e3acc2179da9c064; terminal #335 19d7275d24d26f9641c9e6d98ea24cf9431f4d81; C3.3 #345 4f5f8ff7587aff1a68f21581ad68a4752789f54a.
- **104 unique changed paths from nine immediate PRs / 146 PR-file appearances** source matched: 65 identical across main and #345, 4 newer #345 test/wrapper changes, 27 missing (22 historical docs and five offline audit files), 8 incompatible old branch variants. Exact blob matrix and original changed-file lists archived under docs/evidence; one complete authored I1-A crosswalk linked from plan/README/ACTIVE_WORK.
- **Important integration gate:** original #324 v3 request hash does not account for #345's separate private Story argument. The Stage3 conflict-DO-NOTHING protects newer Story edits but combined same-nonce altered-only-Story semantics need a purpose-built real JWT/PG17 test. This is a source-level candidate risk, not a deployed exploit.
- **First safe source slice:** independent clean-main draft #349 contains original static 31-trigger census, no-cost ledger/receipt/scanner/selftest and workflow. No SQL candidate, app runtime, world map or paid AI in that slice. Its exact-head CI needs independent verification.
- **Original 31-trigger boundary:** 17/31 staged in held source fixture, two extra in separate #345 joint fixtures; no single full 19/31 suite or complete production-trigger Auth proof. Preserve all original J-series and browser failures/positive tests.
- **No production action:** no main merge, DnDWeb write/grants, Storage edit, Vercel deploy, paid agent, world-map presentation or draft PR retirement.
- **ONE NEXT TASK:** verify #349 exact-head ledger CI and build the first combined #324+#345 signed disposable nonce versus Story original-source negative fixture; the owner separately approves any migration/release.

## 2026-11-09 — Owner reaffirmation: all original PR value into main, November 9 authoritative

- Owner directed that **all outstanding PRs** be integrated in safe dependency order; #325 is last I6 integration and stays disabled/without paid use until separately approved.
- Verified unchanged main `9437b9d0a2bedc3ba78110c612543f6033674a72`, PR #348 original `c2652dd4bfe45fc2c796b8806851b7a93de1ca89` five success / one skipped, and PR #349 `c9a60f9d1a10d1e2459df18f0afe217f35d84a5a` eight success / one skipped. Checks of this new documentation head must be verified independently.
- Updated only canonical docs on #348 draft; superseded November 7 next-task text remains historical, with current I0–I6 handoff at top. No source runtime/SQL workflow/world-map changes, `main` merge, production DB/Storage, Vercel deployment, PR close or paid API activity.
- Original Forge staging included 17/31 original trigger definitions and 14 missing; #349 static receipt success is NOT a complete combined trigger/GoTrue acceptance. Secondary encrypted backup and isolated full DB+Storage restore remain outstanding before live migration.
- **ONE NEXT TASK (I1-B):** bounded original-source PG17 + real local GoTrue joint #324 nonce/#345 private Story negative fixture; changed Story under same nonce must reject rather than silently return old creation, and identical replay must not overwrite newer authorized Story edits. Maintain creator feat-grant and inventory rollback guarantees.

## 2026-11-09 — I1-B original-source signed Forge/Story nonce integration negative CONFIRMED

- **Live head/evidence:** immutable main `9437b9d0a2bedc3ba78110c612543f6033674a72`, #345 held base `4f5f8ff7587aff1a68f21581ad68a4752789f54a`. New [draft #350](https://github.com/bob8675309/DNDNEXT/pull/350) source-test head `a8e13dc91b5076a1dcd95ea26731e0cb63b40f3b`. [Exact signed original-source I1-B Actions run 42740333918](https://github.com/bob8675309/DNDNEXT/actions/runs/42740333918) **SUCCESS** in disposable PostgreSQL17/GoTrue/PostgREST; 4 success / 1 skipped checks overall. This is a genuine local signed subset, NOT complete 31-trigger execution or production SQL.
- **I1B-03 confirmed failure of required cross-PR contract:** same creation nonce, identical original Forge payload/spell/magic selections, but changed-only private Story was **ACCEPTED** with existing character ID, and changed text was silently ignored. #324 SHA digest omits #345 Story argument and Stage3 ON CONFLICT DO NOTHING prevents overwriting the existing Story; no data leak/duplicate proven. **RELEASE BLOCKER**, despite green characterization test. Opt-in DNDNEXT_I1B_REQUIRE_FIXED=1 turns it into a failing future release gate.
- **Positive signed cases:** I1B-01 first new character + Story/creator/nonce one-row proof; I1B-02 changed original payload and cross-user nonce rejection; I1B-04 identical replay after later authorized Story edit did not overwrite; I1B-05 overlong Story rolled back character and nonce; I1B-06 revoked editor replay denied. The original 31-trigger source suite remains partially staged 17/31 with 14 absent, and Stage4 inventory/four-policy rollback and full Forge browser stay separate.
- **Changes:** research PR #350 added one confined CI workflow, one signed JS fixture and one evidence document; no application runtime or production migrations. PR #348 living docs updated to **I1-C** after result. No `main` merge, production SQL/Storage/Auth, Vercel release, world-map editing, paid model use or original PR closure. Backup second copy/isolated database plus 340 Storage objects recovery still unverified.
- **ONE NEXT TASK (I1-C/P1.3 research):** design and test Story-inclusive, server-authoritative, atomic immutable creation intent with no raw private Story in nonce metadata. Changed Story same nonce must reject; identical retry after later explicit Story edits must remain inert; creator, grant, original v2/v3, revocation, rollback and concurrency all remain protected. Source-locked PG17/real GoTrue acceptance before any production release discussion.

## 2026-11-09 — I1-C original Forge nonce + private Story RED-to-GREEN, signed local PG17/GoTrue

- **Git source:** main held `9437b9d0a2bedc3ba78110c612543f6033674a72`; #345 original source remains `4f5f8ff7587aff1a68f21581ad68a4752789f54a`. [Research draft PR #351](https://github.com/bob8675309/DNDNEXT/pull/351) stacked on #350 (#350 on #345) has an **UNAPPLIED SQL candidate**, one signed JS fixture, one GitHub Actions workflow and one detailed design/gate doc; original #324 source functions/nonce API unchanged. Tested source head `3a71ba7ea03ef98a868994eb56f686819398190d` in [signed CI run 42753688755](https://github.com/bob8675309/DNDNEXT/actions/runs/42753688755): **5 successes, one skipped**; later doc-only head must be rechecked separately.
- **Confirmed correction:** In genuine disposable local PostgreSQL17/GoTrue/PostgREST, previously broken I1B-03 changed-only private Story with same nonce now rejected `22023`, no Story overwrite or duplicate. I1C-01–11 all PASS: first original Forge v3, trusted creator, immutable nonce, changed original payload/other-user denial, identical retry after explicit edit, atomic too-long Story rollback, revoked-editor failure, mixed public v3 Story-wrapper refusal, client forged internal digest refusal, concurrent conflicting one-win/one-22023, concurrent identical canonical one-row, null/blank normalization. Current public original v2/v3 and private source function MD5s unchanged.
- **Architecture:** Existing #324 reservation and original `FOR UPDATE`/unique lock reused. Temporary augmented fingerprint payload adds versioned hash of canonical private Story; database stores only final private nonce SHA, never raw Story or direct hash. New private narrow definer bridge has explicit authenticated grant with anon revoked; actual Story INSERT still runs under `SECURITY INVOKER`/RLS and creator authorization. Production security review required before install.
- **Limits:** Standalone source-original reduced fixture, NOT entire 31/31 original trigger coverage (historical 17/31 staged, 14 absent), not #345 Stage4 old CHECK/four-policy RLS inventory join, full ten-step original Forge Chromium, original 19 spells, full customer data/Storage recovery, mixed-client release, or live production Auth. #350 negative original source receipt stays OPEN as preserved regression. No `main` merge, hosted SQL/Storage, Vercel release, world-map mutation, paid agent or historical PR closure; backups' encrypted second copy/isolated DB plus Storage-byte restore remain unverified.
- **ONE NEXT TASK (I1-D / P1.3 research):** independently source-pin all 31 original trigger/function definitions and 14 missing DDL graph dependencies, then compose #345 Stage4 inventory CHECK+four RLS original defer/role tests with the I1-C Story nonce candidate in one disposable signed environment. Preserve source MD5, negative tests, merchant stock, class/feat/spell and original Forge grants. Only after proof consider I2 release packaging with separate owner decision.

## 2026-11-09 — I1-D source-original 31-trigger gap audit and signed Stage4 inventory × Story-nonce integration PASS (bounded)

- **Authority:** unchanged `main` `9437b9d0a2bedc3ba78110c612543f6033674a72`. [Draft research PR #352](https://github.com/bob8675309/DNDNEXT/pull/352) stacked on held #351 → #350 → #345; initial tested head `03b9250748a5355005b4146c0727efabf96c2ba6`, [original exact-head Actions run 42756250666](https://github.com/bob8675309/DNDNEXT/actions/runs/42756250666), **SIX SUCCESS, one skipped Supabase Preview**. Later evidence-only commit re-check independently; initial signed test proof remains pinned to its original head.
- **Original source census:** historical #349 document copied byte-identically `5d3a32c5b6661e47b36794bfe7723296c4b0631b`, static read-only validator scanned all 43 `forge_*.sql` files: **31 original =17 DDL staged /14 absent from historical Forge-only fixtures**, zero mismatches. Of the 14: 10 progression, 4 characters. C3.3 provides exact originals for level-up cancel, invalid sprite and protected Mog, all three now execute in the same #352 signed subset. Two of remaining are **world-map departure/camping**, expressly no source/runtime changes. **Nine others** require full original source and dependencies; no synthetic substitute labeled source-exact. 17 staged over separate fixtures is NOT one 17-trigger DB acceptance.
- **Same genuine signed disposable PG17/GoTrue/PostgREST database:** original #324 nonce reservation (NOT a fake table), #345 privacy Stage1–3, I1-C corrected Story nonce, source-exact deferred equipment and sheet sync, two original inventory BEFORE triggers, both original owner CHECKs and four old policies, plus unchanged Stage4 review-only candidate. All prior I1C-01–11 and new I1D-01–11 PASS. Legacy `NOT VALID` old owner CHECK rejects Story Forge and fully rolls back character/Story/nonce; four-policy+C​HECK candidate was rolled back before COMMIT and verified, then locally installed unchanged; retry created one canonical gear/currency, no duplication. v2 original Forge and typed Story hash remain compatible, signed creator/outsider/Admin/revocation role cases pass; sampled synthetic spells/items/merchant stock/inventory/Story/nonce hashes preserved. Six equipment helpers and option/wallet guards remain reduced synthetic test models; no full 31-trigger or real campaign catalog acceptance.
- **LIVE READ-ONLY metadata only; NO writes:** connected DnDWeb Postgres 17.4.1, SELECT-only `pg_proc` hash/length source inspection found **all nine original missing non-map source MD5s identical to November 5 corpus**. Wizard final handler is 432 characters and depends on two original functions: Savant MD5 `49594930f540d308b43ce00461462829` (6,529 chars) and Signature MD5 `02395e9d544ef6d5d1e6e5436d080294` (3,368 chars). Their full source/catalog/runtime is NOT yet in #352. [Full evidence](https://github.com/bob8675309/DNDNEXT/blob/research/i1d-forge-trigger-inventory-joint-20261109/docs/I1_D_FORGE_TRIGGER_INVENTORY_JOINT_2026-11-09.md).
- **NO side effects:** Only draft research/source/CI/docs, disposable local PG17 writes and read-only hosted source metadata. No hosted SQL mutations/Storage/Vercel, map behavior edits, main/PR merges, PR retirement or paid agent. Verified DB/340-object Storage isolated recovery and protected encrypted second copy still pending.
- **ONE NEXT TASK (I1-E / P1.3):** preserve exact live source body/MD5 for Wizard finalizer and its Savant+Signature two helpers with their original catalog/dependencies; test one bounded signed positive/negative/deferred-COMMIT/rollback pathway in existing I1-D joint disposable environment before moving to another missing original trigger. World-map handlers remain untouched.

## 2026-11-09 — I1-E source-exact Wizard Savant + Signature authenticated signed positive/negative/rollback PASS

- **Git:** `main` remained `9437b9d0a2bedc3ba78110c612543f6033674a72` at review. New [draft research PR #353](https://github.com/bob8675309/DNDNEXT/pull/353), stacked on held #352→#351→#350→#345. Signed original-source head `3995e21b746c502741ba329861e04f0bd62d35d8`, [GitHub Actions signed local PG17/GoTrue workflow 42759579058](https://github.com/bob8675309/DNDNEXT/actions/runs/42759579058) **SUCCESS**: four green checks and one skipped Supabase Preview. Later documentation head requires separate exact-head check. All writes were disposable local; hosted DnDWeb PostgreSQL queried SELECT-only for source, no production schema/data grants changed.
- **Original exact source:** Read-only live function definitions for eight Wizard functions (normalizer `dd8cdd5b`, school `39cb0f3c`, slots `84ff66ed`, membership `f902c2d4`, canonical Signature writer `c6d23dc8`, Savant `49594930`, Signature `02395e9d`, finalizer `3c71ad65`) copied without modifying their bodies and checked with `md5(pg_get_functiondef)`. Original `apply_character_forge_subclass_choice_v1` BEFORE INSERT handler `273be294` reused unchanged so the trusted progression subclass exists for actual deferred school selection; original Wizard finalizer installed AFTER INSERT/DEFERRABLE INITIALLY DEFERRED.
- **True signed source outcomes:** I1E-01 legal XPHB Evoker level3 created TWO school-valid Savant spellbook rows, private Story and complete nonce; I1E-02 missing school group and I1E-03 duplicate selections rejected and rolled back all; I1E-04 legal level20 Savant sequence generated nine distinct school-owned records then original Signature writer prepared/marked TWO level3 spellbook assignments with one short-rest use each and updated sheet; I1E-05 absence of Signature rejected after Savant inserts with full rollback; I1E-06 identical replay after authorized Story edit preserves canonical spell state and Story while changed private Story under same nonce rejects. Previous I1C-01–11 and I1D-01–11 also passed (original source Stage4 4-RLS + CHECK, deferred equipment/currency, creator/outsider/Admin and three original guards).
- **Honest limits:** Source functions exact, but reduced synthetic `class_feature_catalog`, unique XPHB specimen spell catalog and simplified non-production `spells_catalog_preferred` view (not full real source precedence), only bounded original trigger runtime. Original census historical 17/31 `forge_*.sql` staged, 14 absent: three C3.3 original source helpers on #352 plus Wizard finalizer on #353 independently joined-tested, two world-map triggers protected, eight remaining non-map source/dependency paths. No complete 31-trigger, full production RLS/catalog/grants, browser, global lock order, protected second encrypted backup or isolated DB+340 Storage object restore, and no owner authorization for production SQL/merge. No hosted writes, world-map change, Vercel or paid agent.
- **ONE NEXT TASK (I1-F):** read-only source-pin BOTH Battle Master `materialize_player_forge_battle_master_maneuvers_v1` (MD5 `daf3fc12e7c30165dca50ca650f9d308`) and `validate_existing_battle_master_maneuvers_v1` (MD5 `8bc8a467e95b07e93df833bcfc585e80`) plus the three original `is_xphb_battle_master_v1`/`battle_master_maneuver_count_v1`/`battle_master_maneuver_slot_level_v1` helpers (MD5s `17688ec8`/`32cbfe62`/`70b3639e`), full normalized `character_class_option_grant_instances` dependency and source-qualified option catalog. Test original deferred grant/validation with genuine local JWT positive/negative/rollback + nonce in #353 joint DB; retain original branch tests and protected world-map boundaries. No live SQL.

## 2026-11-09 — I1-F genuine signed Battle Master normalized grant + paired validator PASS, old suites preserved

- **Git evidence:** unchanged `main` `9437b9d0a2bedc3ba78110c612543f6033674a72` at review, held research draft [#354](https://github.com/bob8675309/DNDNEXT/pull/354) stacked #353→#352→#351→#350→#345; signed tested source head `95d7c97da8062b933ef77bc9d06fe9e69935a695`. [Exact signed GitHub Actions run 42762833077](https://github.com/bob8675309/DNDNEXT/actions/runs/42762833077) **four SUCCESS, one skipped Supabase Preview**. All I1F-01–10 plus prior genuine signed I1C/I1D/I1E positive and negative regressions PASS in a disposable localhost PG17/GoTrue/PostgREST; no hosted mutation.
- **Read-only original source data:** five full live original PG17 Battle Master helper/trigger function definitions preserved unchanged with source MD5 `daf3fc12e7c30165dca50ca650f9d308`, `8bc8a467e95b07e93df833bcfc585e80`, `17688ec8bceac3c06d58415de20a544b`, `32cbfe62f855affe40443da2fc9d20eb`, `70b3639eb4b6535aab3efbfc80828a0e`. Twelve original XPHB Fighter maneuver catalog IDs/option keys/names source-qualified from SELECT-only DB. Original AFTER INSERT and AFTER UPDATE DEFERRABLE INITIALLY DEFERRED progression triggers installed in scratch, exact bodies unchanged.
- **Signed tests:** valid level3 Battle Master has three distinct canonical grants; valid level10 has seven at original 3/7/10 slot levels, immutable Story/nonce and one canonical replay; too few/duplicate/unknown choices rejected and rollback character/Story/nonce; actual original paired deferred update validator accepted consistent state but rejected missing grant, wrong subclass, impossible level15 with full transaction rollback; outsider nonce rejected and direct authenticated grant DML denied. Source-original Wizard Signature, Stage4 exact four inventory RLS/owner CHECK, original gear/currency, revocation and three C3.3 guards retained earlier green.
- **Preserved first two non-product failures:** original first Actions run `42762226969` failed **before SQL** when GitHub runner had port 54322 occupied, fixed only via scoped local dedicated ports 55421/55422/55420 and fail-closed guards. Second run `42762449155` passed prior I1C–E but found **test specimen missing original Fighter starting-equipment package**; supplied existing source-backed Fighter package A and deterministic wealth roll without rewriting or weakening source functions/tests. Third run GREEN.
- **No overclaim:** Battle Master grant/option tables and Fighter catalog are reduced local test specimens despite original option ID/source identity and full unchanged original handler bodies. Original historical `forge_*.sql` baseline remains 17 DDL staged in separate fixtures, 14 historically unstaged; additional signed joined evidence now covers 3 C3.3 original guards + Wizard finalizer + 2 Battle Master triggers = six of 14, NOT one 23-trigger database. Two world-map travel/rest guards untouched and six non-map original triggers remain. No production-shaped catalog/RLS/feat/deadlock/10-step browser, isolated DB+340 Storage byte restore, protected second backup, production SQL or owner merge approval.
- **ONE NEXT TASK I1-G:** preserve original `private.reject_unmarked_legacy_warlock_invocations_v1()` (MD5 `631fbb585f47e71a619ca8ac8e212407`) and `private.validate_existing_normalized_warlock_invocations_v2()` (`4f1752db655b6ba490113f604c7583ef`) and live source-qualified legacy table, XPHB invocation count, normalized grant/choice children/spell and feat dependencies. Compose the original two deferred progression safeguards in signed local PG17 positive/negative/rollback/nonce without breaking #354 and without touching world map or hosted database.

## 2026-11-10 — I1-G original Warlock safeguards signed positive/negative PASS, missing-acquisition RED gate preserved

- **Source and branch:** Original live read-only DnDWeb PG17 `pg_get_functiondef` of `private.reject_unmarked_legacy_warlock_invocations_v1()` MD5 `631fbb585f47e71a619ca8ac8e212407`, `private.validate_existing_normalized_warlock_invocations_v2()` MD5 `4f1752db655b6ba490113f604c7583ef`, and original Warlock invocation count `61c83f0172b33386f0a50435c2fe1ddb`. [Held draft #355](https://github.com/bob8675309/DNDNEXT/pull/355), tested commit `480b8be8f148b201c08a0aef3d408d8bdd09554b`, [signed actions run 42767468308](https://github.com/bob8675309/DNDNEXT/actions/runs/42767468308): **4 success / 1 skipped Preview**. I1C–I1F all prior signed source tests PASS in same disposable localhost PG17/GoTrue and fully halted after test. No production writes or migrations.
- **Real scoped I1G:** Two genuine signed level1 and level2 Warlock baseline characters created **before** installing original Warlock deferred guards because separate source-owned acquisition trigger was absent. Then BOTH original safeguard triggers installed and verified enabled. New illegal unmarked legacy signed creation rejected with Story/nonce rollback. Privileged LOCAL SQL inserted sourced XPHB normalized grants for signed baselines; original deferred UPDATE validator proved canonical invocation counts (1/3), nonrepeatability, prerequisites/level cap, repeatable distinct cantrip IDs, Origin-feat owner binding, restricted historical server legacy, cross-class grant laundering, outsider nonce and direct grant privileges, transaction rollback. I1G-01–13 PASS. **I1G-14 FAIL-CLOSED RED GATE PASS:** with safeguards active but acquisition absent, brand-new signed Warlock fails at deferred COMMIT and NO character, Story, nonce or grants survive. THIS IS NOT a successful signed new Warlock acquisition.
- **Original acquisition source already captured but not installed:** `scripts/fixtures/i1g_warlock_original_acquisition_pg17.sql` contains full read-only source-exact `private.validate_and_materialize_player_forge_class_options_v1()` MD5 `6df5aee6f0519c9c77758d6e887ed8e4` and `private.xphb_warlock_invocation_slot_level_v1(integer)` `942dd3a4e08b8874f3e42cbbb8323038`. Original deferred AFTER INSERT acquisition trigger `character_progression_validate_player_forge_class_options_v1` is among historical original Forge-staged DDL; source-signed J109–J116 already defined actual slot group format. A complete first-create test must compose acquisition with the two I1G safeguards, not defer installation or fabricate grants.
- **Original 31 accounting:** 17 original DDL in distributed historical Forge fixtures, 14 absent from that family; extra bounded signed source evidence now for 3 C3.3 + Wizard + 2 Battle Master + 2 Warlock = **8 of 14**, 2 map travel/rest guards protected, 4 other non-map uncomposed. NOT 25/31 co-resident nor full 31/31; missing production preference/catalog/feat RLS, cross-nonce locks, browser and isolated DB+340 Storage byte recovery, second encrypted copy and owner release remain blocked.
- **ONE NEXT TASK I1-H:** source-original deferred Warlock Invocation acquisition + exact Warlock slot-helper and BOTH safeguard triggers already in #355 active **at first signed level1/2 Forge creation**, actual original source-owned slot groups, positive canonical grants + Story/nonce, negative/rollback/unchanged replay and I1C–G regression. No hosted SQL, map, main or paid agent changes.


## 2026-11-12 — Owner directed safe PR mergers; research merge completed, docs integration CI pending

- **Owner direction:** merge what is safely validated, continue bounded Option A research. This is not a blanket live schema/gameplay/security release. Preserve all owner decisions and original PR values under documented I0–I6, especially #325 last/paid OFF and original 19 spell adapters/world-map boundaries.
- **Safe completed research merge:** PR [#372](https://github.com/bob8675309/DNDNEXT/pull/372) was verified draft open/mergeable 5/5 successful workflows at exact `f5af608360d2e61e6b844f9a8daad92fe3ad3385`, then marked ready and merged with GitHub's SHA-guarded merge method **into parent research #371 only**, commit `6abb8d9957834a2fd8198b274e24a7d5bb0aea64`. No main branch or production application code changed by this merge. Original Tough v5 source RED and scratch GREEN I2H-01..10 remain preserved as evidence; coverage **11/34** original legacy-sheet writers bounded-tested and 23 untested.
- **Main-based docs-only PR #348:** amended dated ACTIVE_WORK, AGENTS, NEXT_CHAT_START_HERE, PROJECT_STATE and README navigation; preserved 20 original source-head PR dossiers/584 PR-file occurrences and I0–I6 integration plan. Historical Nov 9 I1-G/I1-H next-task content retained but explicitly superseded. Fixed handoff registry contract by adding literal `**Next single action:**`; initial old failure `HANDOFF REGISTRY ERROR: ACTIVE_WORK needs one explicit next action` remains recorded. This is content/docs-only, no `pages`, `components`, `sql`, `supabase`, `utils` or runtime edits.
- **One next executable task:** verify exact amended #348 final-head CI and, if green, merge documentation-only PR into main with SHA guard. Then begin one original `private.sync_admin_feature_array_v1` account UPDATE signed grant research slice (source-authentic Admin `public.grant_character_option_v1`), original RED followed by reversible local scratch GREEN; do not change tested 11/34 before proof.
- **Still hard-blocked:** #345 client/SQL privacy coordination, complete original 31-trigger Forge plus authentic feat-creation, real browser/role/ACL and all writer/consumer coverage, global combat replay/locks, durable encrypted DB+Storage independently tested restoration, production migrations/role changes, game/map behavioral release and paid #325. No hosted DB writes, deploys or activated agents were performed in this session. A docs-only main merge may trigger standard hosting CI; production deploy status must be verified separately, not inferred.


## 2026-11-12 — C4 source-only PR #347 exact-blob preservation on clean main (CI PENDING)

- Owner approved safe merges, not automatic gameplay/SQL release. Main is `621de3cbd09c71f82d3ac4f02a858035cac9e207` after docs-only PR #348 (Vercel production READY deployment separately verified).
- Original [#347](https://github.com/bob8675309/DNDNEXT/pull/347) is a held main-based research draft, now not mergeable cleanly because its historic `docs/ACTIVE_WORK.md` and append-only `docs/HANDOFF_LOG.md` conflict with newer current handoff. Do not bulk overwrite current docs.
- Clean main-based extraction branch `research/c4-spell-p1-source-only-extraction-main-20261112` copies six source/test/workflow files verbatim, each confirmed **Git blob SHA byte-identical** to original #347 at `18e889ffc668ee9af45d04b6faf24d93f2d9f8ae`: `.github/workflows/validate-spell-recipe-p1-extraction.yml`, `scripts/fixtures/spell_recipe_p1_examples.mjs`, `scripts/validate_spell_recipe_preflight_p1.mjs`, `scripts/validate_spell_recipe_schema_p1.mjs`, `utils/spellRecipes/preflightSpellRecipe.mjs`, `utils/spellRecipes/validateSpellRecipe.mjs`.
- Scope is bounded **source-only schema/preflight validation**, no spell recipe interpreter, cast authority, dice execution, catalog migration, character state, deployed spell adapter changes, database or Next.js pages/components changes. The original 19 XPHB adapters remain authoritative. No candidate is approved for production execution.
- Tests and merge gate: run source-only Node workflow plus existing handoff/tactical/Class CI on the clean-main branch and verify all results/exact final SHA before any main merge. Keep original #347 open until unique historical documentation/evidence is reconciled and owner approves retirement.
- I2-I original signed Admin feature projection PR #373 remains separate at coverage **11/34 verified/23 untested**, pending a retry after an overlapping local Supabase port 54322 collision; local SQL-role helper reachability is not proof of public REST reachability. No hosted database/permissions/maps/paid agent operations.
- **ONE next task:** finalize source-only C4 extraction CI and if safe merge, then return to the I2-I signed original account-update RED/Option A GREEN.


## 2026-11-12 — Complete recent-PR source omission review, PR #373 exact-head fix, and future review gate (not production release)

- **Owner's directive:** original #374 P1 parser extraction was correctly scoped but NOT the entire #309/#312 Spell Engine. For every recent and future PR, inspect all immediate Git files, HEAD/base/current-main recursive source tree, inherited feature/UI/SQL/permissions, original signed positive + negative tests, owner decisions and remaining work. A green subset or merge badge is not proof of entire feature completion.
- **Source truth at check:** GitHub `main` = `00c5c4416b99ac256913b48ef96387f3eabfde44`. Open GitHub PR list contains **45 draft PRs**: **20 original** owner-priority PR heads, all 20 source pins from November 9 dossiers independently match current live HEAD, plus **25 additional** I1/I2/audit PRs. New four manifests capture **245 immediate-diff file entries across 29 recent/merged PRs**, including every #349..#371 and #373 plus #375 and safe #347/#348/#372/#374, with exact source SHA, target/base, main parity. The earlier 20-pr dossier includes 584 scoped file rows (some repeated across stacks), not whole queue, not unique files.
- **Important overlooked previously merged work:** #319 Alternate Character legacy-sheet source candidate + signed fixture (6 paths), #337 19 deployed XPHB spell protected drift gate (7), #341 68-file original Forge JWT/Chromium/source-fixture extraction; **81 literal changed-file rows**, source and main blob reconciled. Their candidate SQL is not assumed installed. #348 docs-only 38 paths merged main; #374 8 P1 source-only paths merged main; #372 Tough research-only 10 paths merged into held #371, NOT main. #375 full 20-PR/Spell Engine static audit 3/3 check pass, still open draft; no generic recipe executor released.
- **Actual #373 CI defect discovered:** documentation-inclusive head `53ac1ffd8fa3afa2947e9a9a93f044e35cafe973` failed [I2-I run #43321108060](https://github.com/bob8675309/DNDNEXT/actions/runs/43321108060) at stale report-phrase guard before new signed test; even cleanup failed on missing directory. Patched only validator to check actual structured, source-pinned I2I result + report's verified 11/11 run and guarded startup cleanup; original Admin RPC/private source MD5, RED/Option A GREEN assertions untouched. **Final source head `b1b6a5179aee3bb27a0bf534c3e001b4222ba642`: all SIX workflows SUCCESS; signed [run #43324887497](https://github.com/bob8675309/DNDNEXT/actions/runs/43324887497), original Admin job logs PASS I2I-01 through I2I-11 and inherited I2-F/G/H original source suites.** Local bounded writer ledger **12/34, 22 untested**. Live authenticated SQL-role private schema privileges are a separately labeled DB-role concern, **not proved exposed by public REST**; no hosted grants altered.
- **Future permanent process staged:** [PR_FULL_SCOPE_REVIEW_PROTOCOL.md](PR_FULL_SCOPE_REVIEW_PROTOCOL.md), five-section [PR template](../.github/PULL_REQUEST_TEMPLATE.md), trusted-base [`audit-pr-full-inheritance.yml`](../.github/workflows/audit-pr-full-inheritance.yml), full page-by-page GitHub file/HEAD/base/main reader and static 45/29-manifest source validator. New PRs from Nov 13 need filled original scope/deferred/evidence/rollback sections. Stacked PRs whose bases lack workflow require manual `workflow_dispatch` audit. Automated green = source inventory only, NOT code semantic acceptance, and branch protection requires separate maintainer check/config.
- **Preservation and hard holds:** no original PR closed/deleted or rebased. No production Supabase DML/DDL/ACL/role, app runtime/world/town/tactical map, Vercel CLI deployment, paid #325 agent or client rollout by this audit. Hold full original 31-trigger Forge, all-command locking/replay/authorization, #345 NPC/GM secrets, complete 19-spell parity, signed browser and independently encrypted/restored DB+Storage. The original tests and failures remain accessible.
- **ONE NEXT TASK:** run exact-head CI against this process-only audit PR; fix demonstrated source-audit harness errors without dropping any manifest rows or protected test checks. Once explicitly scoped audit workflow/doc merge is validated, resume one source-original held PR at a time with *full inherited* feature/fixture disposition and separate owner production approval.


### 2026-11-12 addendum — safe #375 source-audit main integration, not gameplay

- After independent exact head review of the six changed paths (only `.github/workflows`, `docs/audits` and `scripts/audits`), #375 original complete Spell Engine/20-source-PR audit was SHA-guard merge-method merged **to main** as `cd87af6a95a94196f0db68e5d5a44a3ece489745` from source head `2bb3e4d5a545da89b6b796885eecf43eadbc23bf`. Its three source-head workflows had passed. No app runtime/SQL migration, actor effects, player data, maps or paid AI were in its 6 changed paths. This does NOT move #309/#312 executable Spell Engine into main or satisfy release gates. At earlier audit capture, 45 PRs were open; after safe #375 completion, 44 remained. The 45-PR JSON and original file parity manifests are retained as explicit pre-merge source snapshots, **not live lists**; future dynamic checks must requery GitHub.
- The subsequent #376 process gate remains under exact-head CI and separate review. Full PR source audits are **not semantically complete** simply because literal file SHA inventories pass. No other PR was merged in this addendum.


### 2026-11-12 latest correction — #373 original signed Admin research merged to held parent only

After exact original source HEAD `b1b6a5179aee3bb27a0bf534c3e001b4222ba642` successfully ran six source/CI workflows including independent I2I-01..11 and all inherited original I2F/G/H tests [#43324887497](https://github.com/bob8675309/DNDNEXT/actions/runs/43324887497), PR [#373](https://github.com/bob8675309/DNDNEXT/pull/373) (9 `.github/workflows`/`docs`/`scripts` files only) was SHA-guard merged **only into held research parent [#371](https://github.com/bob8675309/DNDNEXT/pull/371)**, merge `6db27e720d0c2788774cc37d2f85d14244e61b95`. No production SQL, API grant, live user sheet, app, world/town/tactical map, or Vercel runtime was changed by that research merge. **12/34** original account UPDATE writers locally bounded tested, **22 remain**; full original 31-trigger Forge, original live ACL/REST and browser, multiwriter correctness, and independently restored encrypted DB+Storage remain NOT satisfied. Together with audit-only main PR #375, this reduced the earlier 45 open PR snapshot to **43 current open drafts**, all original 20 intact. The previous 45-file source register is an intentionally pinned archival snapshot, not a live source count. Future PRs must re-query the API.


## 2026-11-12 — Future PR audit exact-head self-test and live historical false-positive recovery

- Owner directed complete recently handled and **all future** PR scrutiny; do not equate partial copied source files, merged badges, successful limited CI or Git blob SHA parity with entire feature integration. Complete prior #376 source register/PR template/CI is now on `main`, commit `c52f8573ba9bec48371588d960fe2c65a6fdd708`. Historical dated 45-open snapshot remains immutable; current search after #377 merge shows **43 open** (20 original held + 23 research), not 45 live.
- #377 corrected a real trusted-base automated review defect: original `scopeClaim` heuristic failed a self-test when PR title began `Source-only extraction`, while prior broader search also misinterpreted a reference to **another PR's** docs-only scope. Fixed anchored own-title detection; retained four negatives: wrong own docs-only runtime change, source-only runtime change, incidental mention in body, incidental mention in title. SHA-guard merged read-only single script into `main` at `3af259305379f00d1bbafb430327d5cadc7903a2`; exact source-head `7ecf46fe988dcaa4d215c0f234a4423c60639d1b` got **2/2 CI SUCCESS**, including audit self-test #43330306123 and Class browser #43330306185. Earlier failed #43329910191 receipt stays visible.
- A metadata-only append on held #349 (no source/HEAD changes, source SHA `c9a60f9d1a10d1e2459df18f0afe217f35d84a5a`) triggered a genuine **`pull_request_target` read-only** acceptance test against trusted current main script: [Actions #43330658792](https://github.com/bob8675309/DNDNEXT/actions/runs/43330658792) job `131574242077` SUCCESS; GitHub log: `PR #349 source-inventory files=9 inherited=10 ... docsOnlyClaimConflict=false ... evidence=historical_pr_warn_only`. Raw JSON evidence artifact `pr-full-scope-349-43330658792` uploaded (artifact ID `13994867961`). **No actual original 31-trigger, production SQL, roles/browser or all Source Forge semantics tested by this audit.**
- Current held #371 research includes research-to-research merges #372 Tough and #373 Admin, 6/6 latest parent workflow checks SUCCESS. Original level-up Option A ledger is **12/34 bounded isolated tested, 22 original UPDATE functions untested**; `public.players.sheet` production policy not changed. #348 docs, #374 P1 validator, #375 full original spell PR preservation and #376/377 audit only safely integrated to `main`; Vercel ready-state is not browser acceptance. Original Eldritch Blast/Fire Bolt/automated spell engine/delegated control #309/#312 remains held.
- **Important future-enforcement gap:** `.github/workflows/audit-pr-full-inheritance.yml` runs trusted default-branch, read-only, checks full immediate file pagination and HEAD/base/main recursive trees and new 5-section scope template; no PR-HEAD execution. GitHub protection endpoint returned **403 Resource not accessible by integration** and repository rulesets query returned `[]`. We therefore **cannot claim** the review is a required status check or mechanically blocks manual merges; owner/maintainer must set and verify branch protection/required status plus human semantic/ACL/recovery review. Research-stacked base PRs may require manual `workflow_dispatch` if no automatic event fires.
- **One next bounded task:** before merging any more production behavior, classify each original affected UI/RPC/SQL/signed test/negative case with `exact_copy`, `behavioral_successor_verified`, `deferred_preserved`, `superseded_with_source_test`, or `unresolved_blocker`; then run appropriate signed, browser, multiwriter/lock and encrypted independent DB+Storage restore gates. Preserve #325 paid automation OFF and world/town/tactical boundaries. This receipt is documentation only, no hosted writes, gameplay/map changes or manually triggered deployment.

## 2026-11-15 — Process-only authored handoff continuity candidate (owner requested proceed with care)

- **Why:** Merged #326 requires branch-local handoff closeout, while merged #327 produces limited, dated, no-AI source snapshots; the latter currently hardcodes four old PRs (#317/#321/#324/#325) even while C34 T26 work is underway. The owner reported missed authored updates and AI/context drift; neither a fresh generated timestamp nor a static docs registry proves the current engineering reasoning is complete.
- **Baseline:** live GitHub `main` `6637b14f807ebec79542deb7eef4b2bc3abfb5fd` on 2026-11-15; held C34 PR #379 research HEAD `0b6d9df500cbf2c56a6f0df9215da0a1af498388`, pending separate T27. No live change to any PR besides this isolated process proposal.
- **Proposed files:** `scripts/agents/check_handoff_continuity.mjs`, its isolated Git fixture tests, `.github/workflows/validate-handoff-continuity.yml`, and the exact limits/rollback in `docs/HANDOFF_CONTINUITY_GUARD_2026-11-15.md`. Both this `ACTIVE_WORK.md` overlay and this appended log receipt are included to honor the existing closeout contract.
- **Local verification:** Node syntax and six isolated Git repository test cases PASSED before GitHub staging: missing docs denied, source then complete receipt accepted, source after receipt denied, rewriting historical receipts denied, documentation-only change allowed, and one missing handoff file denied. This is source-only process evidence, not a complete repository checkout, Actions acceptance, or production browser test.
- **Safeguards and remaining risks:** No Supabase read/write for this change, no production SQL, map, NPC UI, Vercel command, release, paid AI, PR retirement, or cleanup. The workflow is read-only and reviews PR Git objects from trusted base code. Existing drafts/stacked base branches may need tailored adoption and explicit GitHub required-status configuration; author-authentic document semantics still need human source/negative-test comparison. Archive publisher's four-PR hardcoding remains a **separate uncorrected gap**.
- **Next task:** review the new isolated process-only continuity PR complete source and exact-head CI; fix any gate false positives/stacked PR interactions before requesting owner merge approval. Resume domain **C34 T27** after the safe process milestone; do not conflate research validation with production approval.

## 2026-11-15 — Continuity gate refinement and complete-open-PR index (draft #380, exact CI pending)

- **Owner directive:** Continue carefully, update all handoff documentation, prevent future chat drift without introducing an independent agent or losing previous source/negative-test evidence.
- **Anchored state:** `main` `6637b14f807ebec79542deb7eef4b2bc3abfb5fd`; original process-only draft #380 head `6bf5291c0e26fd76d5867bc6bcb4ba2e5d6273f0` passed self-test/handoff/Class/tactical and corrected full-scope CI after PR body heading fix. This newer amendment's final HEAD and CI results are **NOT yet available** at authoring time. Held domain draft #379 at `0b6d9df500cbf2c56a6f0df9215da0a1af498388`, next T27 unchanged.
- **Source changes proposed only on #380:** Extend the trusted-base continuity gate to fetch/verify exact stacked PR parent and child refs, add a documented **2026-11-16 00:00 UTC** enforcement cutoff and legacy advisory behavior (old #345, #379, #325 remain open). Extend local fixture tests including held branch chronology. Preserve `docs/HANDOFF_LOG.md` strict append-only behavior and `docs/ACTIVE_WORK.md` complete source-closeout contract for new material PRs.
- **Publisher change proposed only on #380:** Retain #327 owner-triggered free GitHub-only publishing and current four-anchor (#317/#321/#324/#325) detailed CI section. Add a **separate** API-paginated all-open-PR metadata index with exact head/base SHA, draft, timestamp, standalone archive file `docs/OPEN_PRS.generated.md`; publish all THREE archive files atomically with expected HEAD. Pure Node tests seed 215 synthetic PRs and reject malformed/duplicate/inconsistent metadata. This does **not** claim exact-head CI for 44 other PRs or inspect every one of 371 branch-only refs.
- **Authored handoffs:** `docs/HANDOFF_CONTINUITY_GUARD_2026-11-15.md` revised with trusted default-branch behavior and precise rollback; `docs/Research_Docs_Maintenance_2026-11-06.md` source-preserving top overlay; `docs/NEXT_CHAT_START_HERE.md` top routing; `docs/ACTIVE_WORK.md` process override while C34 #379 T27 remains primary domain objective. Existing history is retained, not replaced.
- **Test claims and blocked gates:** New script syntax/isolated tests and workflow archive publication are not yet verified at this new exact commit; GitHub Actions required-status branch protection is not configured by this candidate; older research PRs must continue full feature/source/negative test review. No Supabase mutation, credentials, world/town/tactical map change, Vercel deployment command, paid #325 call, main merge, branch cleanup, or historical PR retirement.
- **One bounded next process action:** Verify the amended draft #380 exact-head local/workflow tests, 215-fixture pagination validator, existing publisher/self-test, handoff registry and complete inherited PR review. Resolve failing real CI without weakening contracts; request explicit owner approval before main activation. Then resume **C34 T27** Profile/town/shop/wallet consumer matrix and signed delayed stock-after-logout research.

## 2026-11-15 — PR #380 exact-head CI repair: test timestamp fixture, no relaxed security

- The first amended research HEAD `36ba53b9a333ef8dddbdea58a01bae5579bc4434` passed the existing free publisher, handoff registry, Class, tactical preservation and full inherited-source review, but new handoff self-test run [43725506080](https://github.com/bob8675309/DNDNEXT/actions/runs/43725506080) **FAILED** after one negative case. Root cause: the Git simulation helper still omitted `PR_CREATED_AT`, which the new fail-closed validator correctly requires.
- **Correction on the same draft #380 branch only:** Supply a deterministic GitHub-created timestamp to every fixture invocation; add pre-cutover #345/#379 examples, rejection of malformed dates, and an old-branch advisory-only case. Preserve the actual gate's fail-closed missing-timestamp behavior. No existing negative test weakened or deleted.
- The existing 215-synthetic-PR pagination test and original four-anchor health validator remain source-only process evidence; exact-new-HEAD Actions and actual post-merge publisher output remain **UNVERIFIED pending next run**.
- No production changes, live Supabase SQL, Vercel commands, gameplay/map touches, branch retirement, paid agent, or main merge.
- **Next process action:** verify updated draft #380 exact commit tests and full-scope CI with zero failures, then seek separate owner approval for main activation. Domain C34 T27 remains the next technical project task.

## 2026-11-15 — PR #380 second CI fixture correction, exact source message only

- At draft head `860f753f223a180f2487024115743000ba8f68a5`, all eight continuity Git regression cases passed; free research publisher, handoff registry and tactical preservation checks passed. The new combined continuity job [43725742323](https://github.com/bob8675309/DNDNEXT/actions/runs/43725742323) still FAILED in the 215-synthetic-PR metadata validator: invalid `sourceSha` was correctly rejected by `assert.match`, but the deliberately malformed-input test expected the word `SHA` in the error while the generic assertion did not include it.
- **Bounded correction:** `render_open_pr_index.mjs` now labels malformed `meta.mainSha` / `meta.sourceSha` errors explicitly as invalid main/source SHA. The 40-character SHA guard, negative test, default-branch-only audit, old-PR advisory policy and 215-case nontruncation contract are unchanged.
- No production code, DB mutation, authorizations, world-map, deployment, hosted SQL, original PR source/test removal, main merge or paid AI call. Exact-new-head CI must be checked; do not claim this repair passed until independently confirmed.
- **Next process action:** verify full current-head CI and complete PR inheritance, then seek owner review before activation. Domain C34 #379 T27 remains unmodified.

## 2026-11-15 — PR #380 source-exact seven-workflow CI GREEN; activation still on HOLD

- **Proposed draft:** [#380](https://github.com/bob8675309/DNDNEXT/pull/380) on `docs/handoff-continuity-gate-20261115`, source HEAD `8901cccb9480b4a0bcd9b5b89e59d2d13a697926`, based on unchanged `main` `6637b14f807ebec79542deb7eef4b2bc3abfb5fd`. Entire immediate PR diff has **13 paths**, all in workflows, Node process/metadata scripts, and authored documentation. No game runtime, SQL or map paths.
- **ALL SEVEN exact-source GitHub Actions SUCCESS:** new authored handoff continuity [43725879434](https://github.com/bob8675309/DNDNEXT/actions/runs/43725879434); existing free docs publisher [43725879444](https://github.com/bob8675309/DNDNEXT/actions/runs/43725879444); full trusted inheritance audit [43725876570](https://github.com/bob8675309/DNDNEXT/actions/runs/43725876570); handoff registry [43725879373](https://github.com/bob8675309/DNDNEXT/actions/runs/43725879373); Class [43725879376](https://github.com/bob8675309/DNDNEXT/actions/runs/43725879376); tactical PR [43725879371](https://github.com/bob8675309/DNDNEXT/actions/runs/43725879371); tactical push [43725875380](https://github.com/bob8675309/DNDNEXT/actions/runs/43725875380).
- **What these checks actually prove:** fixture-based README/JS syntax and Git source chronology, rejection of source without current/append-only handoffs, advisory handling for pre-2026-11-16 PRs, stacked-research parent fixture, 215-synthetic-PR metadata nontruncation/invalid-input tests, existing free publisher source safety, and no invented source-inheritance review. These are **not** live authorization/browser/production tests. The old failing runs [43725506080](https://github.com/bob8675309/DNDNEXT/actions/runs/43725506080) and [43725742323](https://github.com/bob8675309/DNDNEXT/actions/runs/43725742323) are deliberately retained in GitHub, with explanations in this log.
- **What remains unverified:** actual `pull_request_target` enforcement from the merged default branch against real new and stacked PRs; true paginated GitHub collection and three-file GraphQL archive publish after a qualifying owner research/agent push; enabling a required GitHub status in branch protection; semantic correctness of individual PR documentation; complete CI/feature acceptance for the newly indexed open PRs. Existing old PRs remain nonblocking advisory pending per-workstream adoption. Those are explicit **release/process gates**, not green by proxy.
- **No irreversible action:** PR #380 remains **draft/unmerged**. No Supabase SQL/role/grant, Vercel deployment, world/town/tactical map change, gameplay code, paid #325 activation, Storage change, branch deletion, or historical PR retirement.
- **One next bounded process task:** Owner/reviewer determines whether to merge only this tested process proposal, then separately verifies its real workflow on a new PR and archive publication on an owner research push before enabling a required check. The next **domain** task remains C34 #379 **T27** source-locked Profile/town/shop/stock/wallet consumer/rollback matrix plus signed delayed stock-after-logout negative; no C34 production release.

## 2026-11-15 — #380 trusted-base checkout audit correction and canonical new-chat route

- **Scope:** existing documentation-process PR #380 based on untouched `main` `6637b14f807ebec79542deb7eef4b2bc3abfb5fd`, pre-correction head `c4cf5741b8c972693f23cea7918adae81fba1f58`. The previous source HEAD passed 8 Actions runs and the prior 215-synthetic-PR/isolated Git tests. Those green runs did **not** execute the newly proposed trusted `pull_request_target` job because its workflow is not yet on the default branch.
- **Original defect discovered by exact file inspection:** `.github/workflows/validate-handoff-continuity.yml` at that HEAD still checked out `github.event.pull_request.base.sha` (which can lack the auditor on old stacked branches); it fetched only the PR head and did **not** set required `PR_CREATED_AT`. This would fail or be misleading on actual new PRs. Prior green CI is therefore **not** evidence of successful activation.
- **Corrective source patch on #380 only:** trusted workflow checks out `github.event.repository.default_branch` and fetches the exact event base branch/ref plus PR head as inert Git objects; confirms each SHA; passes trusted PR creation timestamp; never executes PR head code, uses read-only token. Additional offline workflow-contract assertions explicitly detect regression to untrusted PR-base/head checkout or missing creation time. The existing pre-cutoff advisory behavior, strict handoff checks, old source/negative-test archive and four-anchor CI history are preserved.
- **New chat routing:** `docs/NEXT_CHAT_START_HERE.md` now starts with a concise ordered read path: live main/PR refs, **active research branch** `ACTIVE_WORK` and latest `HANDOFF_LOG`, T26/T27 source and full original PR review; generated all-open PRs marked *dated navigation only*, may be absent until actual archive-push activation. No new duplicate instruction entry point.
- **Test/release status:** this corrected head is **not yet CI verified** at authoring time; re-fetch exact final head and Actions before merge. No production SQL/grant/data writes, Vercel invocation, maps, gameplay source or paid AI; no other PR touched or retired. A main docs/process merge can trigger automatic Vercel production build and must be verified against exact SHA.
- **Next bounded process action:** verify correct workflow-contract tests, main PR inheritance/registry and current CI, merge only the #380 process patch if source-safe; then independently observe default-branch workflow activation and all-open-PR archive publication from a qualifying research push. **Current domain task:** C34 #379 T27, still held and not production-ready.

## 2026-11-15 — First real #380 activation: historical base-tip equality bug (process correction candidate)

- **Verified prior release:** docs-and-CI-only #380 merged to `main` `8470683cd71ac7ee35a3756b230b965732f5cf33`; Vercel production `dpl_8m8ZRsHBpq8SqWR1Z15LYY6m9zpv` READY at that exact SHA, main docs registry/tactical/publisher validation SUCCESS. Hosted Supabase/gameplay/world-map left unchanged.
- **New genuine negative evidence:** The first `pull_request_target` source-check after #379 handoff push (source `4d04213cb4bfc5ab55cb79ca01e282ec16d0daab`) failed [run 43727483864](https://github.com/bob8675309/DNDNEXT/actions/runs/43727483864). Log shows `PR_BASE_REF=main`, `PR_BASE_SHA=6637b14f...`, while `origin/main` advanced to `8470683c...`; `git fetch` worked, then the workflow's exact equality test falsely rejected a valid historical PR base. It failed before reaching the intended legacy-advisory Git checker. This is a **new process bug**; T26 source/auth/merchant-browser proof was unaffected.
- **Source correction scope:** Only `.github/workflows/validate-handoff-continuity.yml` changes the faulty "event base SHA equals *current base tip*" assertion. Trusted `main` checkout, token read-only, original GitHub event base/head SHA validation, exact PR head fetch/compare and the source-authored append-only checker are preserved. A deterministic Git test records a PR's event base SHA, advances default main independently, then verifies valid source+docs still pass; the trusted workflow static negative prevents the old equality check returning. This fix requires **exact-new-head CI** and separate merge before claiming real activation.
- **Publisher deployment caveat:** [run 43727479542](https://github.com/bob8675309/DNDNEXT/actions/runs/43727479542) SUCCESS, but the runner used #379's **older seven-kilobyte publisher workflow** from before #380; it published two old archive files, **not** `OPEN_PRS.generated.md`. The new main workflow and renderer must reach a qualifying source branch or be dispatched from trusted main; do not claim all-PR index exists yet.
- **New chat authority:** [canonical main NEXT_CHAT_START_HERE](NEXT_CHAT_START_HERE.md) then active #379 branch `ACTIVE_WORK`, latest `HANDOFF_LOG`, T26 evidence and T27; real CI and archive timestamps must be checked. Historical branch failures are not grounds to rewrite/retire work.
- **Production and owner boundaries:** No hosted SQL, RLS/grants, app runtime, map, Vercel manual deploy, paid #325 or original PR closure. Only separate CI/Docs process correction and immutable negative-test evidence.
- **ONE next process task:** source-scope review, exact-head offline/Actions tests and safe integration of historical-base fix; then observe `pull_request_target` for #379 and separately integrate the new publisher into a qualifying owner research branch without losing C34 source/tests. **ONE next domain task:** C34 T27 Profile/town/shop/wallet and deliberately delayed stock response after logout, unchanged.

## 2026-11-15 — PR #381 CI correction: conflicting inherited static assertion

- [First exact-source self-test run 43728156074](https://github.com/bob8675309/DNDNEXT/actions/runs/43728156074) **FAILED** because the inherited static positive token list still expected the obsolete workflow equality `test "$(git rev-parse refs/remotes/origin/continuity-pr-base)" = "$PR_BASE_SHA"`. The new negative token list correctly forbids that exact string. Git fixture cases before this assertion passed; Class, handoff-registry, tactical and full-PR source audits were successful or separately pending.
- **Only correction:** remove the obsolete **positive** expectation and retain the new **negative** expectation, preserving source history, timestamp/HEAD checks, permission safety, the added "main advanced after event-time base" Git case and previously recorded failing real #379 run 43727483864. No workflow or gameplay/SQL behavior weakened by this test-only adjustment.
- **Next process task:** verify corrected new HEAD's actual full CI and safe integration; recheck real `pull_request_target` on #379. The separate all-open-PR archive publishing from the older C34 workflow remains unverified and must be addressed separately. Next domain C34 T27 unchanged. No hosted database, map, paid agent, Vercel manual action or PR retirement.

## 2026-11-15 — Real owner research push verified 44 open PRs; archive shell quote defect

- **Actual source:** #379 C34 push `9e5fbe6a172f357709e953c8d53e1dfbd10e5636`, with publisher/main-source file blobs copied exactly from merged process #380. Real owner-push Actions [43728713385](https://github.com/bob8675309/DNDNEXT/actions/runs/43728713385) ran source/check scripts (all local validations PASS), generated branch status, queried four historical anchor PRs, ran **real paginated GitHub open-PR metadata** and output `PASS paginated open PR inventory: 44 unique open PRs`.
- **BLOCKER:** The same job then failed before its archive commit at shell line `openprs_old="$(gh api "...")""`, which contains an extra terminal quote. Therefore the new `docs/agent-status/docs/OPEN_PRS.generated.md` still **does not exist** and must NOT be called operational. Full source inheritance and trusted historical-hand-off Actions on that HEAD passed separately; old historical failures preserved.
- **Proposed bounded fix:** remove exactly one trailing `"` in `.github/workflows/research-docs-maintenance.yml`. Add Node static `bash -n` over the actual embedded publisher shell body, and an intentional duplicate-quote RED negative, to `scripts/agents/validate_research_docs_maintainer.mjs`. This guards the real shell, unlike previous token-presence-only checks, while preserving original four-PR detailed CI, GitHub-only no-paid owner-push triggers, source restrictions, and atomic expected-head GraphQL commit.
- **Acceptance:** fix source PR exact-head CI and original negative; then copy exact fixed main blobs to the existing C34 branch and verify a qualifying real push writes **all three** archive outputs, including the full open-PR index with matching trigger SHA. The currently captured 44 are **metadata only**, not a claim all 44 PRs have passing CI.
- **No side effects:** No gameplay, hosted SQL/RLS/Storage, map, user data, paid agent, original feature PR closure/merge, manual Vercel deployment, or archive publish was performed by this fix proposal. Current C34 T27 remains next domain task.
- **Next process task:** verify and integrate exact shell quote patch with linting test, then check true archive publication before declaring continuity automation complete.

## 2026-11-15 — Final source-verifiable continuity closeout on main: real archive and trusted PR audit GREEN

- **Owner request:** avoid context drift and rereading all repo docs/PRs by providing one canonical [new-chat start](NEXT_CHAT_START_HERE.md) with authoritative current research branch navigation, preserved original source/negative tests and append-only decision history.
- **Scope and provenance:** Only docs, Node process validators, no-model GitHub Actions workflows and archival metadata were merged in separately source-reviewed #380→`8470683cd71ac7ee35a3756b230b965732f5cf33`, #381→`d164d46a0dc48b69ea66adadee67cfb9bb335908`, #382→`c3101a019a1c0a6a5c0191b05ee36cc7c456d2fc`. Latest Vercel production `dpl_FMKRz2wPKnQSN3pi41CfT5uqrK7h` independently READY at exact latest main SHA. Prior initial activation failures ([43727483864](https://github.com/bob8675309/DNDNEXT/actions/runs/43727483864) historical PR base-tip equality and [43728713385](https://github.com/bob8675309/DNDNEXT/actions/runs/43728713385) unmatched publisher shell quote) are immutable evidence and their minimal exact-source regressions are preserved.
- **Actual postmerge success:** Existing research draft #379 process-only branch HEAD `244ec59c20c830610c4794ac905d1ca94585c0e0`, [owner-push publisher run 43729672932](https://github.com/bob8675309/DNDNEXT/actions/runs/43729672932) SUCCESS after exact-main copy. [Trusted historical handoff 43729675361](https://github.com/bob8675309/DNDNEXT/actions/runs/43729675361), [full original PR review 43729675483](https://github.com/bob8675309/DNDNEXT/actions/runs/43729675483), [tactical preservation 43729672933](https://github.com/bob8675309/DNDNEXT/actions/runs/43729672933) all SUCCESS on that source SHA. Archive commit was independently observed: `docs/OPEN_PRS.generated.md` blob `c6c92348cac8be7c6bbd5f65511bca06c9b9c349` lists **44 unique OPEN PR rows** at `2026-11-15T15:24:23Z`, captures research SHA `244ec59c20c830610c4794ac905d1ca94585c0e0`; `docs/PROJECT_HEALTH.generated.md` blob `0117b8bd124c3046e1008ce9c7f9e37af6e9c0ab` and matching C34 source snapshot blob `1a54c988c8ad0f3c3725587a854b3826b11f85c5` confirm the same source SHA.
- **What this proves and what remains:** Generated catalogue is GitHub metadata/point-in-time navigation ONLY, not 44 CI-green claims, current business logic, complete historical 371 branches, Vercel gameplay acceptance or owner priority. Four anchor PRs (#317/#321/#324/#325) continue to have detailed old CI Health. New PRs created from `2026-11-16T00:00:00Z` use the required authored handoff gate; the real **historical** PR audit is verified, but a **new-after-cutoff** enforcement event remains untested until such a PR is opened. Real C34 T26 signed scratch tests remain distinct from unimplemented T27.
- **No production gameplay or database mutation:** No Supabase DDL/RLS/grants, character secrets, maps, tactical/merchant runtime, account data, source feature SQL, original PR retirement, backup wipe or paid agent. Independent encrypted Postgres+340 Storage restore and original 22/34 legacy Option A writers + staged privacy/Forge/Spell full source integration remain unresolved domain release blockers.
- **Documentation closeout:** This follow-up on main updates only canonical entry, active-work banner, existing maintenance/evidence contracts and an append-only receipt to distinguish what has **actually** been observed from earlier dated draft/failed/pending notices. Its own new `main` commit/CI/Vercel deployment is not pre-claimed and must be separately checked.
- **ONE NEXT DOMAIN TASK:** source-lock real current vs held #345 shared Profile, town, merchant shop/stock/wallet and world-map consumer dependency/rollback matrix; genuine scratch-only signed held `character_stock` after logout response negative in C34 #379 T27. No world-map modification or hosted Stage1–3 SQL cutover.

## 2026-11-15 — Evergreen main new-chat router correction after C34 T27 signed green

- **Problem verified in actual source:** `main/docs/NEXT_CHAT_START_HERE.md` at `main` `2dab24fdb68713212cc9125de94e4520e10a76f1` still began with a dated “ONE NEXT DOMAIN TASK C34 T27” even though active research #379 was already retitled **“C34 T28 HOLD: mounted non-map Profile/shop/wallet actor preflight after T27 signed PASS.”** This creates precisely the outdated-starting-point behavior the owner warned about. Other dated headings and original PR source histories remain useful as historical evidence, not current task authority.
- **Change on isolated docs-only review branch:** Prepend a **permanent procedural router**, not a hardcoded task list: consult live owner-selected domain PR, exact GitHub HEAD/base/Actions; read that active branch's TOP `ACTIVE_WORK.md` and LAST append-only `HANDOFF_LOG.md`, then actual source dossiers, original negative tests and current read-only DB metadata. Generated `docs/agent-status/docs/OPEN_PRS.generated.md` is dated GitHub metadata, not 44 signed CI passes. Explicitly label all older headers below as historical and retain them intact. Add short current main `ACTIVE_WORK.md` overlay; this receipt strictly appended.
- **Dated C34 proof linked, NOT deployed:** T27 **exact executable source** `a4d5cd9bd6f27d07fddb9ef16c4d3539ba38cc25`, original source/GitHub six distinct workflow SUCCESS including [genuine signed local PG17/GoTrue/PostgREST/Next/Chromium + official 3-page PDF run #43731000556](https://github.com/bob8675309/DNDNEXT/actions/runs/43731000556). Actual original merchant stock GET server 200 bytes delayed until after GM SIGNED_OUT and scratch shop removal; old stock did not reappear. Source comparison current/held #345 and rollback is preserved in the original [T27 dossier](https://github.com/bob8675309/DNDNEXT/blob/research/c34-clean-main-privacy-forge-joint-source-20261112/docs/research/C34_T27_SHARED_PROFILE_SHOP_STOCK_WALLET_CONSUMER_MATRIX_2026-11-15.md). C34 **docs-only HEAD** `95263d7387ecd2db00f218bb19c5f5eef54ee5e5` also passed its own six source/process publisher checks. This is strictly scratch/role-limited, not a mounted cutover or live wallet transaction.
- **Preservation and release boundaries:** No protected world-map modification, main game code, hosted Supabase SQL/rows/RLS, merchant purchase, Vercel manual deploy, PR/branch retirement, paid agent, or original historical text destruction. Outstanding 22/34 original Option A account writers, Forge 29/31 nonmap originals plus two protected map triggers, 340 Storage byte-restoration and independent PostgreSQL restore, original Spell/PR completeness, mounted browser/roles, paired rollback and owner go/no-go are still BLOCKING production.
- **One next process task:** verify isolated docs-only route correction source/CI, safely integrate if green, independently verify current main/nav and matching docs-only Vercel READY. **One next domain task:** T28 nonmap mounted Profile/town/inventory/stock/wallet actor/request-generation preflight on *existing held C34 #379*—no new gameplay PR.

## 2026-11-15 — Full original #347 and #349 source-only PR reconciliation / candidate for audited retirement

- **User priority:** Safely **merge and close verified open PRs** while continuing current C34 T28; no shortcuts based on title, PR Files subset or generic CI badge. Owner authorization to merge does not waive signed/restore/protected-map gates.
- **Original #347** draft HEAD `18e889ffc668ee9af45d04b6faf24d93f2d9f8ae` vs latest main `4a09b0d85e9309c428533b2d46d61d9bc889d6a7`: all eight immediate PR paths inventoried, six pure source/fixture/CI exact Git blobs **already identical** on main; historical `docs/ACTIVE_WORK.md`/`docs/HANDOFF_LOG.md` newer live copies intentionally supersede original dated snapshots. Main Git history explicitly attributes `validateSpellRecipe.mjs` to original #347 copy commit `5591d4ec2f10261fb76aa88a43ce7c3ee873e5fe` and P1 schema validator to `1e3e7527019e9177983d574edc753df6e46f6ae9`. Explicit PR-conversation and original head retained, **not closure yet**.
- **Original #349** draft HEAD `c9a60f9d1a10d1e2459df18f0afe217f35d84a5a` vs main: nine immediate original changed paths inspected; exact seven source/ledger/docs file blobs absent on main, reviewed as **read-only offline original 31-trigger census** with three targeted JWT receipts. Two old authoring handoff files are historical, *must never* overwrite main's current 2026-11-15 handoff. Source imports existing `forge_ci_diagnostics.mjs` on main and only writes generated ephemeral CI artifact. No SQL execution, network, credentials, paid agent, or runtime change. Preserved original red/fingerprint/source gates and evidence limits.
- **Detailed untruncated preservation ledger:** [docs/audits/SOURCE_ONLY_PR_347_349_CONSOLIDATION_2026-11-15.md](audits/SOURCE_ONLY_PR_347_349_CONSOLIDATION_2026-11-15.md). All six exact #347 original blobs and seven planned exact #349 original blobs enumerated along with old snapshot dispositions, linked original PR head, outstanding #309/#312 and #324/#335/#345 dependencies, CI/restore and map boundaries.
- **PENDING / do NOT call merged or closed from this receipt alone:** exact-head CI of fresh main-based seven-source integration, real original Forge offline ledger results on modern fixtures, full inherited PR source audit, full metadata/CI and Vercel main SHA on any merge, then close original #347 and #349 **only** with permanent factual source evidence. No deletion of old PR branches/commits or live data.
- **ONE NEXT PROCESS TASK:** verify and integrate the source-only original #349 ledger without old docs overwrite, then retire fully dispositioned original #347 and #349 as superseded/integrated if actual source and tests pass. **ONE NEXT DOMAIN TASK:** continue C34 T28 nonmap mounted stock/wallet/Auth races; protected world-map, signed Stage1–3 SQL and actual game release remain HOLD.

## 2026-11-15 — Verified PR #384 main source-only merge, #347/#349 retirement, 42 live open PRs

- **Owner-directed reduction:** Original #347 [closed](https://github.com/bob8675309/DNDNEXT/pull/347) and original #349 [closed](https://github.com/bob8675309/DNDNEXT/pull/349) after exact-source preservation/whole-original-PR review. GitHub labels them `closed`, `merged=false`, correctly: their unique source is already on main or integrated **via separate reviewed successor**; original PR discussion and branch commits retained, no branch deletion.
- **Source #347:** original immutable head `18e889ffc668ee9af45d04b6faf24d93f2d9f8ae`, all eight changed paths audited, six original P1 non-executing Spell Recipe parser/preflight/fixture/Node22 test+workflow blobs **exactly identical** on main; only two old handoff docs superseded (original history preserved). Closure evidence Github comment `6897337383`; original #309/#312 Spell Engine functionality and 19 live adapter behavioral acceptance UNCHANGED, not closed.
- **Source #349:** original immutable head `c9a60f9d1a10d1e2459df18f0afe217f35d84a5a`, all nine changed paths audited; seven unique read-only original Forge 31-trigger census+three signed receipt files/CI/test blobs copied **byte-for-byte** via [merged #384](https://github.com/bob8675309/DNDNEXT/pull/384). Two outdated branch authoring snapshots superseded by live docs. Closure evidence Github comment `6897346528`. Main verified all seven original blob SHA1 values. Exact integration source `de55f297496878a970d7fc06dabc4e3774498821`, squash main `5400bc8496bf1461b85d6a45a504ed4a50973ab4`.
- **Real CI/production:** Exact integration source **8 of 8 GitHub workflows success**, including original Forge source offline [43733150238](https://github.com/bob8675309/DNDNEXT/actions/runs/43733150238), original signed local Auth+Forge replay [43733150120](https://github.com/bob8675309/DNDNEXT/actions/runs/43733150120), full inherited PR audit, handoff registry, tactical and Class. Offline ledger log `17/31 DDL, 14 missing, 0 mismatch, 3 targeted JWT receipts`; no real DB execution by ledger or hosted migrations. Vercel production `dpl_FbT16AdveMYBEch11gCN2Zwx3Fzg` READY and linked exact main SHA. Live open PRs verified **42** on 2026-11-15. The independent complete [source-disposition dossier](audits/SOURCE_ONLY_PR_347_349_CONSOLIDATION_2026-11-15.md) is retained.
- **Not swept under closure:** Original #309/#312 executable Spell Engine, #317 safe combat lock graph, #318 Admin notices, #320–#325 NPC/paid agent, #345 private NPC+Forge, #350–#371 staged research and C34 #379 all retain independent original source, negative test, feature, role and release gates. No runtime page, map, SQL, Storage, authentic purchase, player account or paid agent changed; 22/34 legacy sheet writer gaps and Postgres/340 Storage independent restore remain production BLOCK.
- **Next process task:** update current metadata index on next qualifying existing C34 owner push (current archive snapshot may still show 44 until refreshed), require source timestamp/SHA; never treat generated count as live when stale. **Next domain task:** resume C34 T28 nonmap Profile/town/inventory Shop→Wallet real actor/refetch lifetime readiness, world-map protected.

## 2026-11-15 — Original merged #346 was NPC docs-only, but preserves deeper Spell Engine C1/C4 requirements

- **Owner directed:** Reopen #346's original full source and check for buried spell design before taking more original PR retirement decisions. Verified direct [PR #346](https://github.com/bob8675309/DNDNEXT/pull/346) merged as `9437b9d0a2bedc3ba78110c612543f6033674a72`, original HEAD `8e4c4ca55d697794136aefa9000b18d26c9443f6`, 11 changes, **only docs/AGENTS/SYSTEM_REGISTRY**, no executable cast or SQL. Direct full paginated PR patches, nontruncated original and main Git trees and original history checked: 2/11 original doc/registry file Git blobs still exact on then-current main, 9/11 legitimately updated by later living handoffs. Original source remains in merged commit; do not reset newer handoffs to its November 7 text.
- **Substantive source requirements in #346 tree:** [original phase plan](https://github.com/bob8675309/DNDNEXT/blob/8e4c4ca55d697794136aefa9000b18d26c9443f6/docs/PHASE_CLOSEOUT_AND_PR_CONSOLIDATION_ORDER_2026-11-07.md) and [original dependency map](https://github.com/bob8675309/DNDNEXT/blob/8e4c4ca55d697794136aefa9000b18d26c9443f6/docs/WORKSTREAMS_AND_PR_DEPENDENCIES.md) preserve the existing 19 XPHB adapters / 48 validator paths, held 24 attack candidate catalogue/22 special case taxonomy, incorrect held Acid Splash limited-target descriptor, level vs classLevel multiclass parity risk, historical six named/8 cast smoke, #294 successes and #299 terminal PG failures, P1≠P2≠live interpreter, original #309/#312 source inheritance, NPC controller/visibility/action/replay gates.
- **Read directly from original held sources:** #309 `utils/tacticalSpellMechanicsReview.mjs` confirms 22 special attack entries and 8 nonattack exception entries; its original `scripts/validate_tactical_spell_mechanics_review.mjs` pins 24 XPHB attack-field entries, 19 deployed supported UI keys. [Held #312 P2 spell matrix](https://github.com/bob8675309/DNDNEXT/blob/26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254/docs/Spell_Recipe_P2_Shadow_Parity_2026-10-31.md) has SEVEN current deployed reference spell contracts + ONE held EB, original Fire Bolt 12 level/10 attack deterministic shapes, multiclass classLevel vs total level, Acid Splash point radius, Word of Radiance selected creature, Magic Missile independent darts and original full authorization/slot/LOS/cover/roll/visibility/ledger. These are **uninstalled original experimental research**, not newly tested live spell failures or accepted engine.
- **New permanent preservation dossier:** [full 11-file PR #346 and original deep C1/C4 spell source/semantics/role matrix](audits/PR346_SPELL_ENGINE_REQUIREMENTS_NO_LOST_DEPTH_2026-11-15.md). Source is separately linked into the [complete #309/#312+historical main audit](audits/SPELL_ENGINE_AND_ORIGINAL_PR_NO_LOST_WORK_AUDIT_2026-11-12.md) and [#347 source-only closure scope](pr-integration/PR-347.md). The previous #347 closure was **correct strictly for its six P1 code blobs** (original #347 `merged=false,closed` and #384 source-only successor); do not conflate with #309 Eldritch Blast, #312 P2 seven-spell/authorization and private NPC delegation, old #294/#299, or future Spell Engine.
- **No release:** This is documentation/source comparison only, no protected MapPageClient, town/manager, 19 live spell adapters, Supabase SQL/RLS/data, public executable spell recipe interpreter, AI, paid agent, original #309/#312 closure or world map edits. Release still blocked on original 2024 per-spell rules/parity, genuine Auth and role/transaction/locks/replay, full browser, independent encrypted PG17 + 340 Storage byte restore and owner go/no-go.
- **ONE NEXT PROCESS ACTION:** review docs-only exact-head CI, merge only if all required source, handoff, PR preservation and tactical checks pass; confirm new main SHA/READY. **ONE NEXT DOMAIN ACTION remains C34 T28-P1** persistent nonmap Profile/stock/wallet signed actor response after logout (no game runtime change yet). Original #309/#312 remain OPEN.

## 2026-11-15 — Source-only clean-main T28-P0 immutable actor+merchant request epoch guard extraction CANDIDATE

- **Motivation:** owner explicitly prioritizes safe small PR merges and source-complete retirement in parallel with C34 T28. Full C34 [#379](https://github.com/bob8675309/DNDNEXT/pull/379) still 100+ paths and unreleased Stage1–3 SQL/Forge; must not bulk merge. Source-only T28-P0 from original held `26c2a5bf18b6959640bde5c2ae15ea964e229b18` has **two exact copyable non-production original source blobs** `0ec38f07fd3c84c59289c00f76748ab326b37834` pure `utils/c34/actorRequestEpochCandidate.mjs` and `96fd56e9688d9fcd9b1fe39ffb111268e0241750` 7-case `scripts/integration/c34/test_t28_actor_epoch_candidate.mjs`.
- **Independent true signed evidence NOT merged in this package:** C34 original unchanged merchant and useWallet in intentionally persistent nonmap scratch signed original RED/guarded positive GREEN, real local PG17/GoTrue/PostgREST captured 200 item and GM wallet GP79 after logout, merchant switch vs wallet, outsider own GP0, original T26/T27 + PDF passed at executable SHA `a0bb5a0990a1a4c5edb25a1aee2245a985e5dbf5` [run 43740525687](https://github.com/bob8675309/DNDNEXT/actions/runs/43740525687). The 7-case epoch source candidate also passed T28-P0 original unit [43734319220](https://github.com/bob8675309/DNDNEXT/actions/runs/43734319220). Neither is a production wallet/shop fix; no actual deployed mount or actual customer GP/stock patched.
- **Fresh main integration proposed:** source `main` `8787d5c3dc11a4871985cea8a8dcbe16fa33102e` verified original product blobs MerchantPanel `22e4d081...`, useWallet `f34b99f1...`, protected MapPageClient `61f8738d...` exact held matching; candidate two P0 paths **absent on main** before PR. Add free `.github/workflows/validate-t28-p0-epoch-source.yml` Node22 only, no network credentials, packages, SQL or paid agents, and [complete original file-by-file source/release decision](research/T28_P0_MAIN_SOURCE_ONLY_EXTRACTION_2026-11-15.md). Overlay main `ACTIVE_WORK` and strictly append current `HANDOFF_LOG`, not copy stale huge branch docs.
- **Status at authoring:** all **new clean-main source-only PR exact-head CI PENDING**. If green, merge only these inert source/test paths, verify same-SHA main and Vercel READY; never declare original product race fixed/production release. The C34 T28-P1 genuine signed work and original SQL/Forge research remains in held #379 intact; do NOT retire #379.
- **Preservation:** main #386 already merged original #346 deep spell 2024 XPHB P1/P2, original #309/#312 remain open; original source-only #347/#349 closed with exact-source #384; P1.3 locks, player sheets, 22/34 writers, Forge 29/31 nonmap/two owner-protected map triggers, full role/browser and independent PG17 encrypted + 340 Storage byte restore still unreleased. No real MapPageClient/world-map movement, merchant purchase, wallet hooks, Supabase SQL/RLS/Storage, customers, AI/agents, deletion or live deployment performed by this candidate.
- **ONE NEXT PROCESS TASK:** verify new main-based source-only PR exact-head 7/7 unit/source plus inherited PR preservation/tactical/Class/Spell Engine checks, merge only if green, independently verify main+Vercel, append exact outcome to both canonical docs. **ONE NEXT DOMAIN TASK:** source-authentic T28-P2 real nonmap original MerchantPanel/useWallet guard with true signed browser role & transaction acceptance, C34 research only until owner release.

## 2026-11-15 — Original C34 T28-P0 immutable two-source-blob extracted and safely merged on main via PR #387

- **Actual verified MERGED:** [PR #387](https://github.com/bob8675309/DNDNEXT/pull/387), source branch `cac06ea92648668cd5b09b3a3a08ec0125e92d25` based on clean main `8787d5c3dc11a4871985cea8a8dcbe16fa33102e`, squash new main `4e3530ae3e16ded1e069614181410513d86bd8c1`. All 6 paths documented; only two original held #379 T28-P0 Git blobs added as byte-identical originals: `utils/c34/actorRequestEpochCandidate.mjs` `0ec38f07fd3c84c59289c00f76748ab326b37834`, seven-case `scripts/integration/c34/test_t28_actor_epoch_candidate.mjs` `96fd56e9688d9fcd9b1fe39ffb111268e0241750`. Other four paths are new no-secrets Node22 CI, complete source/release matrix and current-source main overlay + strictly append-only handoff. GitHub main blob-read confirmed exact two SHA identities.
- **New exact-head source checks:** [dedicated original-source 7/7 T28-P0 #43741813984](https://github.com/bob8675309/DNDNEXT/actions/runs/43741813984), original Class, tactical, registry and handoff PASS. Original [PR full-source #43741813692](https://github.com/bob8675309/DNDNEXT/actions/runs/43741813692) **FAILED** on PR body missing literal mandatory 'Original sources and preserved work', 'Changes intentionally deferred', 'Testing and evidence', 'Release and rollback' headings, not code. PR body corrected, new source/exact-head [#43741930842](https://github.com/bob8675309/DNDNEXT/actions/runs/43741930842) and [handoff #43741930781](https://github.com/bob8675309/DNDNEXT/actions/runs/43741930781) GREEN. Preserve both original failure and correction evidence; no test weakened.
- **Main/production parity:** full main source `4e3530ae3e16ded1e069614181410513d86bd8c1` matched Git ref, original production `components/MerchantPanel.js` blob `22e4d0810603bc0322904573cb5fe0c14bad1f88`, `utils/useWallet.js` blob `f34b99f1d6eee66420d57bdcefdc6d3427092e25` and owner-protected `components/MapPageClient.js` blob `61f8738da2ca3d8635b5a413bfdc18c094228a0a` unchanged; helper not imported by any active page. Vercel production auto deploy `dpl_CHaEmXChRCD7N379idrZJjDijVYT` **READY** at exact matching main source. This is inert source, **no game runtime behavior change or deployed merchant/wallet fix**.
- **Separate original signed C34 research:** [T28-P1 genuine signed full local PG17/GoTrue/PostgREST/Next Chromium/3-page PDF #43740525687](https://github.com/bob8675309/DNDNEXT/actions/runs/43740525687) PASS on executable #379 SHA `a0bb5a0990a1a4c5edb25a1aee2245a985e5dbf5` for original unchanged MerchantPanel/useWallet deliberately persistent scratch unsafe RED, separate actor/merchant-epoch guard real signed late bytes GREEN, merchant switch and outsider own wallet; cannot claim live UI exploit or production patch. Held #379 docs-only closeout `5b43c09a...` and its original SQL/Forge candidates remain open. Updated #379 PR description to **T28-P2 HOLD**.
- **Owner safe PR retirement program:** #387 small source-only successor is merged but leaves #379 OPEN/DRAFT. Live count 42 open PRs, all historic originals preserved; original #347/#349 already safely retired via #384, main #386 preserved deeper Spell Engine #346, original #309/#312 and #318/#321 still contain unique nonmerged work. No production hosted Supabase/Storage/table SQL, real merchant stock/wallet/purchase, protected world map, original actor control, paid agent, user data, branch deletion.
- **NEXT DOMAIN:** T28-P2 isolated NON-MAP guarded original MerchantPanel + useWallet implementation candidate, real signed full manager/town/inventory/Profile, stock+wallet/transaction and rollback before production; protected map and Stage1–3 SQL plus original 22/34 writer gaps, Forge 29/31 nonmap + 2 map trigger, independently encrypted PG17 + 340 Storage file restore still blocked. **NEXT PR:** evidence-first small source packages only, no blanket closure. **Docs-only closeout PR exact CI PENDING** after this appended entry.

## December 2, 2026 Central | Agent C shared RPC source crosswalk

- Branch `research/spell-tactical-preservation-independent-20261123` started from live head `6b3e6bce1c2ce3978b9512a25521149726d95fb1`. Added an executable Fire Bolt and Cure Wounds crosswalk to the existing provenance suite and recorded public, recovered, candidate and signed evidence in the research ledger.
- Local Node.js v22.23.5 passed all 21 tests. Exact-head CI was pending when this entry was authored. No database, deployment, merge, or paid services were used.
- Next, trace the two original caller routes to the pinned shared function identity. Recovered-body and current runtime parity remain open.

## December 2, 2026 Central | Agent C original caller routing

- Started from verified branch head `bcc5801490fa4f7b79d552d0c7ff36344af48bb7`. Its provenance, tactical, and research docs workflows succeeded (46827590048, 46827590616, and 46827590046).
- Compared the public single-target dispatch and five arguments across the candidate and both original source commits. Added one offline caller-route test and updated the ledger. Node.js v22.23.5 passed 22 tests. Exact-head CI for this change was pending at authoring. No database or deployment was used.
- Next, verify the public wrapper's argument forwarding to its predecessor. Recovered-source and runtime evidence remain separate.

## December 2, 2026 Central | Agent C wrapper forwarding

- Started from verified head `c2d51132e575a03a2c323cd612a3dd054e5e5ffd`. Its provenance, tactical, and research docs workflows succeeded (46835550847, 46835550813, and 46835550856).
- Pinned the public legacy hardening migration shared by the candidate and both originals. Added an offline check of the public wrapper rename, guard order, predecessor identity, and five forwarded arguments. Node.js v22.23.5 passed 23 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the predecessor’s Fire Bolt redirect to v11 and distinguish it from its Cure Wounds path. Recovered and current runtime evidence remain unresolved.

## December 2, 2026 Central | Agent C predecessor routing

- Started from verified head `6b31c2cd1b4c456fa8b0c23b2a6a6ae99914fab1`. Its provenance, tactical, and research docs workflows succeeded (46844921669, 46844921557, and 46844921516).
- Added an offline regression for the pinned predecessor's Fire Bolt redirect and separate Cure Wounds healing path. Node.js v22.23.5 passed 24 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, identify the v11 wrapper and resolver in effect after the same migration sequence. Recovered-source and runtime results remain open.

## December 2, 2026 Central | Agent C v11 resolver provenance

- Started from verified head 488f8c55865dcbb30ed0f76ade9cdc5923806871. Its provenance, tactical, and research docs workflows succeeded (46854484398, 46854484460, and 46854484604).
- Pinned the shared public v11 resolver and added an offline regression for the rename, replacement wrapper, and original Fire Bolt branch. Node.js v22.23.5 passed 25 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, isolate the historical Fire Bolt scaling rule and document the outstanding class-level versus total-character-level evidence.

## December 2, 2026 Central | Agent C Fire Bolt scaling

- Started from verified head d12714f13fbafbe484a47e925213365126740e10. Its provenance, tactical, and research docs workflows succeeded (46863726717, 46863726632, and 46863726736).
- Added an offline boundary comparison tied to the original public v11 Fire Bolt source. Node.js v22.23.5 passed 26 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the v11 casting profile’s class level and check whether public source provides a distinct total-level field.

## December 2, 2026 Central | Agent C casting profile

- Started from verified head 6d408a7b01f774ff69a54f88e8e94a015daee156. Its provenance, tactical, and research docs workflows succeeded (46873652721, 46873652614, and 46873652508).
- Added an offline check for the historical v11 profile call, class-level projection, and returned fields. Node.js v22.23.5 passed 27 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, look for a public source that independently establishes total character level for a multiclass fixture.

## December 2, 2026 Central | Agent C level-source comparison

- Started at verified head 46e2e00a64245b6b30e8dd7795eb85178ebb4f5b. Its provenance, tactical, and research docs workflows succeeded (46884882235, 46884882126, and 46884882143).
- Added an offline check for the historical one-row progression schema and the Forge sheet-level input and fallback. Node.js v22.23.5 passed 28 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the sheet-level authoring path and verify whether it computes a total across classes.

## December 2, 2026 Central | Agent C Forge level writer

- Started at verified head db1520aa41cde078968ed353c855bc1d91182177. Provenance, tactical, and docs CI succeeded (46895035207, 46895035286, 46895035355).
- Added an offline check for the original Forge creation path's starting-level input, selected class, and paired sheet/progression writes. Node.js v22.23.5 passed 29 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the public level-up writer for evidence of a separate multiclass total after creation.

## December 2, 2026 Central | Agent C historical level-up writer

- Started at verified head 5163f70235ab5194950711e88448fb437542a43a. Provenance, tactical, and docs CI succeeded (46905719926, 46905720133, 46905720135).
- Added an offline check of the historical base writer's next-class-level lookup and paired sheet/progression writes. Node.js v22.23.5 passed 30 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, assemble the evidence checklist for a Fire Bolt multiclass boundary fixture with distinct class and total levels and an asserted dice count.

## December 2, 2026 Central | Agent C Fire Bolt fixture evidence

- Started at verified head ee5c72492382bf46eeabcd87f8f88e0e3558f322. Provenance, tactical, and docs CI succeeded (46917715065, 46917715232, 46917715243).
- Added an executable check for the pinned resolver's hit, critical, and dice projection and documented the separate fixture inputs needed to distinguish 1d10 from 2d10. Node.js v22.23.5 passed 31 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, look for an existing signed receipt that meets the checklist before proposing a new runtime run.

## December 2, 2026 Central | Agent C Fire Bolt receipt disposition

- Started at verified head 3705dffe01bd24d6c64e21c67b720dae39743e53. Its provenance, tactical, and docs checks succeeded (46928617377, 46928619616, 46928616872).
- Compared the original #309 signed run metadata, #312 delegated fixture source, and the Phase 1I status against the boundary checklist. Recorded the missing evidence per source. Node.js v22.23.5 passed the existing 31 offline tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, identify an independently sourced class/total fixture before proposing a signed run.

## December 2, 2026 Central | Agent C Fire Bolt fixture inputs

- Started at verified head 22e4e9c7c74bf39f28403fd738a6d75fb25937d4. Docs and tactical preservation checks passed (46934467023 and 46934467003).
- Compared the original Eldritch Blast candidate's level source and added a synthetic two-class record that proves the Fire Bolt boundary inputs independently. Node.js v22.23.5 passed the existing suite of 31 tests with the new assertions. Exact-head CI was pending at authoring. No SQL or signed runtime test was executed.
- Next, trace Cure Wounds slot and Action handling in public source while multiclass runtime evidence remains open.

## December 2, 2026 Central | Agent C Cure Wounds resources

- Started at verified head 5a236783dea6fee5c358d2b796cbb869fd0615d9. The previously pending provenance, tactical, and docs checks succeeded (46947712419, 46947711770, and 46947711798).
- Added an offline check for slot eligibility, row locking, and resource spending in the public Cure Wounds source. Node.js v22.23.5 passed 32 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, reconcile the original Cure Wounds replay evidence with the cached return and resource writes.

## December 2, 2026 Central | Agent C Cure Wounds replay

- Started at verified head 3854c9b5ce42f3505e33f2f42ae80c1974b23052. Provenance, tactical, and docs checks passed (46967058630, 46967058605, and 46967058722).
- Reconciled the Phase 1I receipt with the cached or pending return in the pinned legacy source. Added an offline ordering regression and recorded the missing post-replay Action comparison. Node.js v22.23.5 passed 33 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace original zero-HP recovery and distinguish historical source from current runtime evidence.

## December 2, 2026 Central | Agent C Cure Wounds zero-HP recovery

- Started at verified head 8dbc1b655c5ed302cc2c2ef3dbf2106a16a9d414. Its provenance, tactical and docs checks passed (46978498511, 46978498463, and 46978498489).
- Compared the Phase 1I receipt with the pinned healing helper and added an offline check for normal recovery and preservation of state when healing is blocked. Node.js v22.23.5 passed 34 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace resource spending and the result when Cure Wounds encounters an active healing block.

## December 2, 2026 Central | Agent C blocked Cure Wounds

- Started at verified head 61e28ce090b3f407f8fac999afa03d2ce09f1c31. Provenance, tactical and docs checks passed (46988363601, 46988363578, and 46988363445).
- Added an offline check for blocked-healing output, resource spending and the original Cure Wounds message. Node.js v22.23.5 passed 35 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, reconcile historical healing-block expiry with the public source and Phase 1Q receipt.

## December 2, 2026 Central | Agent C Chill Touch expiry

- Started at verified head 783e0c7f523f9854f7505f22ee755b0fb464746f. Provenance, tactical and docs checks passed (46997634850, 46997634845, and 46997634858).
- Added an offline regression for the historical initial counter, source turn filter, and delete-before-decrement order. Node.js v22.23.5 passed 36 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the historical recast refresh and its source assignment.

## December 2, 2026 Central | Agent C Chill Touch refresh

- Started at verified head 80d529114f521ebe6e8a5674157f4fd4fa6666c6. Provenance, tactical and docs checks passed (47013752458, 47013752442, and 47013752435).
- Added an offline check for historical refresh ownership and duration and the different-caster overlap guard. Node.js v22.23.5 passed 37 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, compare the Phase 1Q evidence with the same-caster refresh and different-caster overlap source paths.

## December 2, 2026 Central | Agent C Chill Touch evidence

- Started at verified head 96b02320c04a05e56d9ae57f93775b6607e836fc. Provenance, tactical, and docs checks passed (47022946325, 47022946256, and 47022946267).
- Reconciled the Phase 1Q validation status and historical validator with refresh and overlap. Node.js v22.23.5 passed the original validator and 37 provenance tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the historical Healing Word result and resource use when healing is blocked.

## December 2, 2026 Central | Agent C blocked Healing Word

- Started at verified head 505a609f306041840c229cfa24c0e78564273f7f. Tactical and docs checks passed (47029673030 and 47029672958).
- Added an offline check for v13 blocked-healing output, slot and Bonus Action spending, and its historical UI message. Node.js v22.23.5 passed 38 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the one-slot-per-turn guard shared by the healing spell paths.

## December 3, 2026 Central | Agent C healing slot guard

- Started at verified head 7a0bb9b0579fe4b916887c90196a08732c586ec3. Provenance, tactical and docs checks passed (47037782196, 47037782383, and 47037782214).
- Added an offline regression for the shared guard's ledger scope and Healing Word's guard-before-spend order. Node.js v22.23.5 passed 39 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, compare the Phase 1V receipt against both cross-spell cast orders and the next-turn boundary.

## December 3, 2026 Central | Agent C Phase 1V receipt

- Started at verified head a2acd9085001159aef1c72c58a243a39cca8e46c. Provenance, tactical and docs checks passed (47053076575, 47053076652, and 47053076805).
- Reconciled historical same-turn ordering, cantrip compatibility and the unreported next-turn case. Node.js v22.23.5 passed the Healing Word validator and all 39 provenance tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace public turn-index and round advancement for the next-turn guard boundary.

## December 3, 2026 Central | Agent C healing turn boundary

- Started at verified head e0e745986551ef24b94e79e7cd8a6a05cd9b0bfc. Tactical and docs checks passed (47061023224 and 47061023442).
- Pinned the historical round and turn advancement and next-actor Action reset used by the slot guard. Node.js v22.23.5 passed 40 offline tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, look for a public fixture that records the same actor spending an eligible slot after the round wraps.

## December 3, 2026 Central | Agent C later-round healing evidence

- Started at verified head a8f52da9afe987150497d099240c68d4f3bb2c32. Provenance, tactical, and docs checks passed (47069561674, 47069561822, and 47069561712).
- Compared existing public Start/Resume and End Turn fixture assertions with the later-round slotted healing case. Recorded the remaining evidence gap. Node.js v22.23.5 passed 40 offline tests. Exact-head CI was pending at authoring. No SQL or signed fixtures ran.
- Next, compare the two historical healing formulas and how each applies its casting modifier.

## December 3, 2026 Central | Agent C healing formulas

- Started at verified head 83efe072fd68d64cde068a26088bb434baf893b0. Tactical and docs checks passed (47078694767 and 47078694748).
- Added an offline regression for die size, slot scaling, and the single post-roll modifier application. Node.js v22.23.5 passed 41 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, compare where Cure Wounds and Healing Word obtain their casting ability.

## December 3, 2026 Central | Agent C healing casting ability

- Started at verified head 759267e6cf51c2c945985812ff8fe32225a34749. Provenance, tactical and docs checks passed (47088654700, 47088654651, and 47088654783).
- Added an offline comparison for ability selection, accepted keys, canonical equality, and modifier calculation. Node.js v22.23.5 passed 42 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, compare existing fixture evidence for blank assignment stats and profile mismatches.

## December 3, 2026 Central | Agent C healing ability fixture coverage

- Started at verified head 42b256f5e98d86350547cbc561645d047aa2ac5a. Provenance, tactical and docs checks passed (47098577489, 47098577528, and 47098577494).
- Compared the historical receipt and public fixture inputs. Both use matching Wisdom, leaving blank-stat fallback and mismatch rejection unverified at runtime. Node.js v22.23.5 passed the Healing Word validator and 42 offline tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, compare historical class-list checks in the two healing resolvers.

## December 3, 2026 Central | Agent C healing class lists

- Started at verified head 753e5d4e41eadd1604f7bbdfc80889466e952a52. Tactical and docs checks passed (47109489350 and 47109489267).
- Extended the offline healing comparison to cover assignment source type, class profile, label, and spell-list checks. Node.js v22.23.5 passed all 42 tests. Exact-head CI was pending at authoring. No SQL ran.
- Next, trace public assignment creation to see where the class label and spell-list membership are established upstream.

## December 3, 2026 Central | Agent C Forge class spell assignments

- Started at verified head 39e4142d92c5fd771ef9b29ae29c89b4ca69ae68. Provenance, tactical, and docs checks passed (47119625793, 47119625573, and 47119625963).
- Added an offline check for the historical Forge class-list validation and its assignment metadata. Node.js v22.23.5 passed 43 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, compare the historical level-up spell writer for post-creation assignments.

## December 3, 2026 Central | Agent C level-up spell assignments

- Started at verified head 99221a75587d975b266a92adc65bfd20f56cf936. Provenance, tactical, and docs checks passed (47129776471, 47129776621, and 47129776398).
- Added an offline check for level-specific spell access and assignment metadata in the pinned level-up writer. Node.js v22.23.5 passed 44 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, distinguish the public access helper's base class and expanded access paths.

## December 3, 2026 Central | Agent C level-up access reasons

- Started at verified head a150ea8267c44bfec3682114c3d6036806d86f2a. Provenance, tactical, and docs checks passed (47142972295, 47142972412, and 47142972452).
- Added an offline check for the historical helper's base, Magical Secrets, and background-expanded access reasons and precedence. Node.js v22.23.5 passed 45 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, check for public fixture evidence connecting expanded access to Healing Word cast-time acceptance.

## December 3, 2026 Central | Agent C expanded access evidence

- Started at verified head 41ec88e1e820e4762ada3809030d8ae6be6a8888. Provenance, tactical, and docs checks passed (47178322303, 47178322386, and 47178322528).
- Compared public expanded-choice and Healing Word fixtures with the v13 cast-time class-list check. Node.js v22.23.5 passed the progression validator and all 45 offline tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the original Healing Word self-target and ally-target range paths.

## December 3, 2026 Central | Agent C Healing Word targeting

- Started at verified head b01f6cfae664dfd87d63ae6af1c8d5d8ffbe0c43. Tactical and docs checks passed (47188260462 and 47188261273).
- Added an offline check for self distance, other-target sight, and the 60-foot threshold before healing. Node.js v22.23.5 passed 46 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the shared distance helper and look for a historical fixture at the 60-foot boundary.

## December 3, 2026 Central | Agent C Healing Word distance

- Started at verified head 90df6d8e46bd2f8ca82a930bc1adca71683913d5. Provenance, tactical and docs checks passed (47199826668, 47199826875, and 47199826722).
- Pinned the original axial distance and feet conversion with the 12/13-hex boundary. Node.js v22.23.5 passed 47 offline tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, trace the original obstruction path for Healing Word.

## December 3, 2026 Central | Agent C Healing Word sight

- Started at verified head 0821ad296465ad5d213849917b55cc47993df7d1. Provenance, tactical, and docs checks passed (47210545812, 47210545870, and 47210545843).
- Extended the historical targeting source check to cover line traversal, encounter map scope, obstruction and result projection. Node.js v22.23.5 passed 47 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, check existing fixture evidence for clear and obstructed targets at equal range.

## December 3, 2026 Central | Agent C Healing Word sight evidence

- Started at verified head e534fce2256fe79673e9627c96d296a679fb1d9d. Provenance, tactical and docs checks passed (47220326381, 47220326838, and 47220326343).
- Reviewed public Start/Resume calls and Phase 1V targeting evidence. Recorded the missing equal-range ally case. Node.js v22.23.5 passed 47 offline tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, compare Cure Wounds’ touch-range boundary with the shared targeting helper.

## December 3, 2026 Central | Agent C Cure Wounds touch range

- Started at verified head a3af2605d5b92443ca8a0ae98519d563f5642745. Tactical preservation and docs checks passed (47229760354 and 47229759712).
- Added an offline source assertion for the v1 sight and five-foot checks before healing. Node.js v22.23.5 passed 48 tests. Exact-head CI was pending at authoring. No SQL was executed.
- Next, check the historical fixture record for one- and two-hex outcomes.

## December 3, 2026 Central | Agent C Cure Wounds signed fixture

- Started at 4b53b77dec45dd98f70cd2bb1a275169d93ad91b. Provenance and preservation passed. Docs-only was cancelled.
- Verified original #317 job 127485206279 and pinned source for the fixed five-foot input. Job logs returned HTTP 403. Node.js v22.23.5 passed 49 offline tests. No SQL was executed.
- Next, trace the legacy fixture resolver to the #309/#312 touch-range check.

## December 3, 2026 Central | Agent C Cure Wounds resolver provenance

- Started at 4ffbc43661b9b914836cfba07462173105191b0d. Source contract, docs, and preservation checks passed.
- Added an offline body comparison between the #317 fixture and #309/#312 Cure Wounds resolver. Node.js v22.23.5 passed 50 checks.
- Next, pin the Cure Wounds dispatch chain from v9 to the v1 wrapper.

## December 3, 2026 Central | Agent C Cure Wounds dispatch

- Started at ab251c18cc8d230d8e5f5144d2bfb273fe1ee82f. Source contract, preservation, and docs checks passed.
- Added an offline check for the #317 XPHB Cure Wounds route from v9 through the v1 wrapper. Node.js v22.23.5 passed 51 tests.
- Next, trace which healing or resource writes occur after the range check.

## December 4, 2026 Central | Agent C Cure Wounds writes

- Started at 24a400f3f50c8ca4a7182d5dc564a94ebbb63327 with passing source contract, preservation, and docs CI.
- Extended the offline source check to cover the early request insert and the ordered effects after range validation. Node.js v22.23.5 passed 51 tests.
- Next, inspect the historical fixture for request cleanup evidence after a rejected cast.

## December 4, 2026 Central | Agent C Cure Wounds request cleanup

- Started at 08d33ec4249b877e160ef61f4497cc401ce7aa4e with passing source contract, preservation, and docs CI.
- Recorded the signed fixture's outsider denial assertions and the missing hidden-target ledger assertion. Node.js v22.23.5 passed 52 offline tests.
- Next, compare the fixture control helper with the archived control check to locate the denial.

## December 4, 2026 Central | Agent C Cure Wounds control denial

- Started at a026b17814d09ff7269f006ef0d7b6f506c011c4 with passing source contract, preservation, and docs CI.
- Pinned the archived control-denial ordering before targeting. Node.js v22.23.5 passed 53 offline tests.
- Next, trace the hidden-target rejection and its distinct request-ledger coverage.

## December 4, 2026 Central | Agent C Cure Wounds hidden-target denial

- Started at 9b7d5003daf6bb92f74cc9350694592f8b1d7840 with passing source contract, preservation, and docs CI.
- Extended the offline ordering check for hidden-target denial and recorded the signed fixture's ledger coverage gap. Node.js v22.23.5 passed 53 tests.
- Next, assess the signed fixture's replay coverage against the archived request-result return order.

## December 4, 2026 Central | Agent C replay evidence

- Started at e838ed59bc49f5654c3be2862f1711e663f9ac27 with passing source contract, preservation, and docs CI.
- Reconciled the legacy and guarded fixture assertions in the ledger. The existing 53 offline tests passed on Node.js v22.23.5. No signed fixture was executed.
- Next, verify the exact job step for the guarded replay fixture.

## December 4, 2026 Central | Agent C guarded replay receipt

- Started at d7b1ef5c80bc0cf8d2ef9807873e5f363ee27b7b with passing docs and preservation CI.
- Verified the historical signed job step and pinned its guarded fixture wiring offline. Node.js v22.23.5 passed 54 tests.
- Next, document which spell entry points that guarded fixture covers.

## December 4, 2026 Central | Agent C guarded spell scope

- Started at 2af9f335c1fd97c04954aed31d823810dcb31c31 with passing source contract, preservation, and docs CI.
- Mapped the guarded script's candidate RPC and seed assignments to XPHB Cure Wounds. Node.js v22.23.5 passed 55 offline tests.
- Next, reconcile the signed fixture's direct-v9 denial with the scratch grant assertions.

## December 4, 2026 Central | Agent C direct-v9 denial

- Started at 801686c2ba3f17536d82b6dfafc914873b6f89e3 with passing source contract, preservation, and docs CI.
- Linked the historical signed denial to the disposable v9 privilege assertion. Node.js v22.23.5 passed 56 offline tests.
- Next, review the historical fixture's evidence for the remaining legacy version wrappers.

## December 4, 2026 Central | Agent C legacy wrapper grants

- Started at 4d3a6425b865204f51bd4538fedc85de4a7849fa with passing source contract, preservation, and docs CI.
- Checked the archived wrapper loading and grant-reset order in the disposable seed. Node.js v22.23.5 passed 57 offline tests.
- Next, compare the historical core-action grant boundary with the spell boundary.

## December 4, 2026 Central | Agent C guarded entry permissions

- Started at 679e1a40b359963533f2c5e381d7921c01bf73ed with passing source contract, preservation, and docs CI.
- Compared the spell and core-action grant checks and added an offline assertion for direct core-action denial. Node.js v22.23.5 passed 58 tests.
- Next, reconcile the distinct spell and core-action replay intent recorded by the fixture.

## December 4, 2026 Central | Agent C replay intent

- Started at 712563259ecf7dc92cfd69dd7cc5993629458ed2 with passing source contract, preservation, and docs CI.
- Pinned the distinct replay intent fields and shared conflict comparison in source. Node.js v22.23.5 passed 59 offline tests.
- Next, check whether the historical receipt isolates assignment changes from other changed spell fields.

## December 4, 2026 Central | Agent C replay assignment coverage

- Started at 29600738c7f0219fda6552efd69f3b9983d84ca7 with passing source contract, preservation, and docs CI.
- Recorded why the historical guarded cases do not isolate assignment identity. Node.js v22.23.5 passed 59 offline tests. No signed fixture ran.
- Next, compare the fixture's successful replay assertions with its effect-count assertions.

## December 4, 2026 Central | Agent C replay state coverage

- Started at 6ed2d93e629067d203a2d84f8742f9fd532ad196 with passing preservation and docs CI.
- Reconciled the sequential and concurrent replay state assertions in the ledger. All 59 offline tests passed on Node.js v22.23.5. No signed fixtures ran.
- Next, trace the historical spell versus core-action race assertions against the R1 ledger.

## December 4, 2026 Central | Agent C cross-family race scope

- Started at 15ed6797af6e915663e6c53bd9b7be3fc56a7522 with passing preservation and docs CI.
- Reconciled case 64 with R1 and recorded the winner-specific slot assertion gap. All 59 offline tests passed on Node.js v22.23.5. No signed fixture ran.
- Next, locate the historical fixture assertion that directly covers R1.

## December 4, 2026 Central | Agent C R1 receipt

- Started at 789088d3a69297f799e55d3ad5ae6d5e890d6108 with passing preservation and docs CI.
- Linked historical case 61 to the archived guard's rejection before insertion. Node.js v22.23.5 passed 60 offline tests.
- Next, review explicit post-denial state coverage for R1.

## December 4, 2026 Central | Agent C R1 denial evidence

- Started at 26786eb26360f1a3c1d6d5996d69ddb500af6292 with passing source contract, preservation, and docs CI.
- Distinguished the post-denial state assertions in the revocation case from the spell and reaction R1 errors. Node.js v22.23.5 passed 60 offline tests. No signed fixture ran.
- Next, confirm the signed job wiring for the reaction R1 case.

## December 5, 2026 Central | Agent C reaction R1 receipt

- Started at 0342f70bc29357c147fa074664d9f479ebf964d9 with passing docs and preservation CI.
- Verified the historical signed reaction workflow step and extended the offline wiring assertion. Node.js v22.23.5 passed 60 tests.
- Next, map historical R2 coverage for End Turn and reaction separately.

## December 5, 2026 Central | Agent C R2 replay coverage

- Started at 92b944726c2acaf683c9ec009827982209a78ba1 with passing source contract, preservation, and docs CI.
- Preserved the separate End Turn and reaction replay assertions. Node.js v22.23.5 passed 61 offline tests.
- Next, check for reaction visibility-change evidence independent of requester revocation.

## December 5, 2026 Central | Agent C reaction visibility

- Started at 403769ebdec37045bb7bdb09d028359423c51c68 with passing source contract, preservation, and docs CI.
- Recorded the archived reaction guard target and distinguished fresh hidden-mover denial from replay coverage. Node.js v22.23.5 passed 61 offline tests.
- Next, trace the shared guard's visibility check for the mover.

## December 5, 2026 Central | Agent C reaction visibility guard

- Started at 573b3a1c97ec29b8af3f329f020b0d86d315f65e with passing preservation and docs CI.
- Added an offline source check for mover visibility before cached Pass replay. Node.js v22.23.5 passed 62 tests.
- Next, compare the guarded unarmed attack path with the Pass path.

## December 5, 2026 Central | Agent C unarmed reaction replay

- Started at 39ffe8010036094c4fac87c23b91c9c9caa7e2bd with passing source contract, preservation, and docs CI.
- Extended the offline reaction guard comparison to the unarmed fixture. Node.js v22.23.5 passed 62 tests.
- Next, compare signed unarmed and Pass replay state assertions.

## December 5, 2026 Central | Agent C reaction replay state

- Started at c6ace5b425d5331702e02a8519c13e67b19146f2 with passing source contract, preservation, and docs CI.
- Mapped when both historical reaction scripts read state, including the post-replay coverage gaps. Node.js v22.23.5 passed 62 offline tests. No signed fixture ran.
- Next, confirm the exact signed job wiring for unarmed replay.

## December 5, 2026 Central | Agent C unarmed signed receipt

- Started at 7c5cd7acd7637ee781caf1ae8bb2900c6fa31cba with passing preservation and docs CI.
- Matched the unarmed fixture and script blobs to the successful historical signed step and extended the offline wiring assertion. Node.js v22.23.5 passed 62 tests.
- Next, compare the unarmed-only boundary with the historical equipped-weapon fixture.

## December 5, 2026 Central | Agent C reaction inventory input

- Started at df77a29f26c06d270498855ef58a735ecc0d60fc with passing source contract, preservation, and docs CI.
- Added an offline comparison of the two inventory input contracts. Node.js v22.23.5 passed 63 tests.
- Next, verify the equipped fixture's historical signed job receipt.

## December 5, 2026 Central | Agent C equipped reaction receipt

- Started at 8776a227d3b80dc4cb0b95720ead9355dd05869e with passing source contract, preservation, and docs CI.
- Verified the successful historical step and matched both equipped fixture blobs. Node.js v22.23.5 passed 63 offline tests.
- Next, compare equipped and unarmed replay state assertions.

## December 5, 2026 Central | Agent C reaction replay state

- Started at bf8c0dbf952f0a22324cb0c1e5394eb155414c6d with passing source contract, preservation, and docs CI.
- Compared equipped cases 122–123 with unarmed case 96 and recorded their distinct post-replay checks. Node.js v22.23.5 passed 63 offline tests.
- Next, compare the historical reaction-window assertions for concurrent equipped and unarmed requests.

## December 5, 2026 Central | Agent C concurrent reaction windows

- Started at 5ca3c6037e4446d57285333ebcdc8b65cae1ee96 with passing preservation and docs CI.
- Distinguished resolved-window errors, participant reaction availability, and the direct window choice assertion. Node.js v22.23.5 passed 63 offline tests.
- Next, compare the fixtures' reaction-budget rejection assertions.

## December 5, 2026 Central | Agent C reaction budget

- Started at 3d901060c7ae7bf75f73d783d034b5f89a399296 with passing docs and preservation CI.
- Recorded the historical spent-reaction negative and its state assertions. Node.js v22.23.5 passed 63 offline tests.
- Next, trace the original resolver's budget check relative to its writes.

## December 5, 2026 Central | Agent C reaction write order

- Started at 089c049bbf3ba3658890eb66d552322b9dfa878b with passing docs and preservation CI.
- Traced original request insertion, budget validation, damage, and window resolution. Node.js v22.23.5 passed 64 offline tests.
- Next, trace the guarded request write relative to the original request insert.

## December 5, 2026 Central | Agent C guarded reaction write order

- Started at 1bc331ed387b6b17d831606a8de7fb311b834730 with passing source contract, docs, and preservation CI.
- Added an offline check for guarded insertion and result storage around the original resolver. Node.js v22.23.5 passed 65 offline tests.
- Next, check historical resolved-window denials for explicit guarded-row cleanup assertions.

## December 5, 2026 Central | Agent C resolved-window denial

- Started at 683a9568bc9fbec564e5c793b4d1ad2cf8454d6f with passing source contract, docs, and preservation CI.
- Pinned the resolved-window denial before resolution and result storage in three archived wrappers. Node.js v22.23.5 passed 68 offline tests. Signed cleanup for the denied guarded request remains open.
- Next, check whether the original equipped fixture directly asserts request cleanup on an unequipped-item denial.

## December 5, 2026 Central | Agent C equipped-weapon denial

- Started at 808b0639a1d09ea9c99159a0f2a619995e3ac965 with passing source contract, docs, and preservation CI.
- Pinned missing weapon-profile rejection before the attack roll, damage and reaction spend. Node.js v22.23.5 passed 69 offline tests. Historical case 119 leaves request rollback and window state open.
- Next, trace the ranged-weapon denial relative to the attack roll.

## December 5, 2026 Central | Agent C ranged opportunity attack

- Started at fb914fafbe3575aba788ffb95c00c69806dd2258 with passing source contract, docs, and preservation CI.
- Pinned the ranged-profile denial before reach validation and the attack roll. Node.js v22.23.5 passed 70 offline tests. Case 120 leaves combat-log cardinality, window state, and request rollback open.
- Next, trace the original melee reach denial and check its fixture coverage.

## December 5, 2026 Central | Agent C equipped melee reach

- Started at 43eaf4e5ca370e4c40bf9cebfb287429ec4e4c92 with passing source contract, docs, and preservation CI.
- Pinned the strict distance comparison and five-foot fallback before the attack roll. Node.js v22.23.5 passed 71 offline tests. Case 124 leaves extended-reach boundary behavior open.
- Next, trace how the original profile derives reach from the weapon property.

## December 5, 2026 Central | Agent C weapon profile reach

- Started at 0c58ef4f100b5b4cde95d5bc9c3e29a4b981e6d3 with passing source contract, docs, and preservation CI.
- Pinned the archived five-foot default, Reach property mapping, and reachFt output. Node.js v22.23.5 passed 72 offline tests. Signed extended-reach coverage remains open.
- Next, trace how the profile distinguishes thrown weapon range from melee reach.

## December 5, 2026 Central | Agent C thrown weapon profile

- Started at c0ef121fa1a2a97787a43ed25ab6736a77842779 with passing source contract, docs, and preservation CI.
- Pinned thrown range parsing and its separation from melee reach. Node.js v22.23.5 passed 73 offline tests. Signed thrown-range coverage remains open.
- Next, trace which distance limit the opportunity-attack helper uses for a thrown melee weapon.

## December 5, 2026 Central | Agent C thrown melee distance

- Started at 575353da931a45dc26aa2c5faeaeb2b1368fadff with passing source contract, docs, and preservation CI.
- Cross-checked reach in the archived opportunity attack and thrown range in the ordinary attack. Node.js v22.23.5 passed 74 offline tests. Signed thrown opportunity-attack coverage remains open.
- Next, check how the ordinary attack combines long-range disadvantage with other roll modifiers.

## December 5, 2026 Central | Agent C weapon attack disadvantage

- Started at 558f11b43ce2da1fac38b4abcc1cbb07976f3120 with passing source contract, docs, and preservation CI.
- Pinned the combined Dodge and long-range input to the roll helper and the read of its final disadvantage flag. Node.js v22.23.5 passed 75 offline tests.
- Next, trace cancellation by Guiding Bolt advantage in the shared roll helper.

## December 5, 2026 Central | Agent C Guiding Bolt cancellation

- Started at b44f33b7e1829466814ff2111052f24a9f255267 with passing source contract, docs, and preservation CI.
- Pinned the archived base-disadvantage cancellation and single-roll path. Node.js v22.23.5 passed 76 offline tests. Case 109 covers the Vicious Mockery path.
- Next, trace whether cancellation changes when the timed effect is consumed.

## December 6, 2026 Central | Agent C Guiding Bolt consumption

- Started at f5e2c5c39b275e7d0536acc80ef8ade8e9205d8b with passing source contract, docs, and preservation CI.
- Pinned effect deletion before cancellation and the response's independent consumption flag. Node.js v22.23.5 passed 77 offline tests.
- Next, check the historical replay case for explicit effect-log cardinality.

## December 6, 2026 Central | Agent C effect-consumption replay

- Started at edc2daa9c5b596b287254f461468a3184e0a5c87 with passing source contract, docs, and preservation CI.
- Preserved the historical sequential and concurrent replay assertions for one consumption log entry. Node.js v22.23.5 passed 78 offline tests.
- Next, check the historical witness for logged effect identity.

## December 6, 2026 Central | Agent C Guiding Bolt log identity

- Started at 307664ead0e3fd376c60a0884ac95b56a6a6b58b with passing source contract, docs, and preservation CI.
- Pinned the consumed effect ID and distinct source, attacker, and target fields. Node.js v22.23.5 passed 79 offline tests.
- Next, trace the equivalent Vicious Mockery participant mapping.

## December 6, 2026 Central | Agent C Vicious Mockery log identity

- Started at 4420def25775d86cffbe98a7ceb3fef5fd5da19e with passing source contract, docs, and preservation CI.
- Pinned the effect source, affected attacker, and attack target mapping. Node.js v22.23.5 passed 80 offline tests.
- Next, trace how the helper selects one effect when several are eligible.

## December 6, 2026 Central | Agent C timed effect selection

- Started at defc69bdf97984ea8e1b928a9d19f12b73c2bc32 with passing source contract, docs, and preservation CI.
- Pinned eligibility, ordering, row locking, and deletion by selected ID for both effects. Node.js v22.23.5 passed 81 offline tests.
- Next, trace how target-turn expiry changes eligibility.

## December 6, 2026 Central | Agent C target-turn expiry

- Started at a3444ab729807ebf48422de0fc3ad83d75c5ab78 with passing source contract, docs, and preservation CI.
- Pinned incoming-target scoping and final-tick deletion before decrement. Node.js v22.23.5 passed 82 offline tests.
- Next, compare source-turn expiry and movement speed refresh.

## December 6, 2026 Central | Agent C source-turn speed refresh

- Started at 3ff449839818699c09d10a288cd1a0c5bcc1a529 with passing source contract, docs, and preservation CI.
- Pinned effect deletion before the affected participant's speed refresh. Node.js v22.23.5 passed 83 offline tests. The archived race assertion leaves the resulting speed open.
- Next, trace how the speed helper combines remaining timed penalties.

## December 11, 2026 Central | Agent C timed speed penalties

- Started at `9ce3f58f40556dd6d5645d3c98dbb504958fa05a` on the independent research branch. Prior docs, synthetic source contract, and preservation checks passed in runs 47650992256, 47650992269, and 47650992280.
- Added the offline check for maximum active penalty, participant scoping, and metadata fallback. Node.js v22.23.5 passed 84 tests. The guarded movement fixture uses a constant-zero helper, so overlapping penalties remain unverified in that fixture. Exact-head CI for this change is pending at commit time.
- Next, trace how the archived Ray of Frost adapter writes the penalty consumed by this helper.

## December 11, 2026 Central | Agent C Ray of Frost speed penalty

- Started at `fb14f86a8e5b6b97dab902f35fa9c910c0bcbe45`. Prior docs, source contract, and preservation checks passed in runs 48861357140, 48861357255, and 48861357284.
- Pinned the archived hit and miss branches in the source test and ledger. Node.js v22.23.5 passed 85 offline tests. Signed runtime comparison remains open. Exact-head CI for this change is pending at commit time.
- Next, trace how the original source-turn effect writer handles reapplication.

## December 11, 2026 Central | Agent C source-turn effect reapplication

- Started at `df6829b056737239b9a5c19029ce781d9978fc57`. Prior docs, source contract, and preservation checks passed in runs 48872845649, 48872845735, and 48872845676.
- Pinned the original migration's conflict identity and refresh assignments. Node.js v22.23.5 passed 86 offline tests. Two-caster reapplication remains unverified in signed runtime. Exact-head CI for this change is pending at commit time.
- Next, trace which turn the trigger uses after a source replacement.

## December 11, 2026 Central | Agent C expiry after source replacement

- Started at `8eab43bdcbd1d9bda1ad7a81ef07ea8aa70b17b9`. Prior docs, source contract, and preservation checks passed in runs 48882627368, 48882627205, and 48882627134.
- Pinned source scoping for both expiry and duration decrement and the expiry log's actor and target. Node.js v22.23.5 passed 87 offline tests. The two-caster turn sequence remains unverified at runtime. Exact-head CI is pending at commit time.
- Next, check the original Shocking Grasp target-turn effect handoff.

## December 11, 2026 Central | Agent C Shocking Grasp suppression

- Started at `44ec68f98457afe6c1e15ed61839522f465065f1`. Prior docs, source contract, and preservation checks passed in runs 48891675561, 48891675538, and 48891675625.
- Pinned the target-turn suppression write on a hit and its absence on a miss. Node.js v22.23.5 passed 88 offline tests. Signed hit/miss suppression comparison remains open. Exact-head CI is pending at commit time.
- Next, trace how movement uses this effect when deciding whether to offer an opportunity attack.

## December 12, 2026 Central | Agent C suppression in movement

- Started at `639958ce5be53b4bd77fa2c076c7c6f9993ddc5c`. Prior docs, source contract, and preservation checks passed in runs 48900291515, 48900291558, and 48900291530.
- Pinned the zero-reach handoff to the movement window condition. Node.js v22.23.5 passed 89 offline tests. The fixed-reach guarded fixture leaves suppression unverified at runtime. Exact-head CI is pending at commit time.
- Next, check how the original resolver handles suppression after a window already exists.

## December 12, 2026 Central | Agent C suppression after a window opens

- Started at `1c622883edcfa600bf3e4dcf43a9a48b4abb60a4`. Prior docs, source contract, and preservation checks passed in runs 48908067665, 48908067662, and 48908067804.
- Pinned the attack helper call and suppression check before reaction spend and window resolution. Node.js v22.23.5 passed 90 offline tests. Signed late-suppression coverage remains open. Exact-head CI is pending at commit time.
- Next, trace how the original timed-effect lookup distinguishes active suppression from an exhausted row.

## December 12, 2026 Central | Agent C active suppression lookup

- Started at `f4a1dbda0cd8ec78c9663fb51d52bc15bb7ec843`. Prior docs, source contract, and preservation checks passed in runs 48914694975, 48914695037, and 48914694993.
- Pinned the participant and effect key predicates and positive-duration rule, including the table constraint. Node.js v22.23.5 passed 91 offline tests. Signed post-expiry lookup with a different participant as control remains open. Exact-head CI is pending at commit time.
- Next, trace the original target-turn final-tick deletion that clears suppression.

## December 12, 2026 Central | Agent C target-turn expiry binding

- Started at `a586bc6cf8a27a0e78a4110447dc1636f66dd018`. Prior docs, source contract, and preservation checks passed in runs 48921248015, 48921248027, and 48921248023.
- Pinned both trigger bindings and the original final-tick deletion. Node.js v22.23.5 passed 92 offline tests. Signed verification of opportunity attack eligibility after expiry remains open. Exact-head CI is pending at commit time.
- Next, trace how the original turn transition updates the active participant and resets reaction availability.

## December 12, 2026 Central | Agent C reaction reset at turn transition

- Started at `d8968db068e3943622c2b5bff40f20d70a140b30`. Prior docs, source contract, and preservation checks passed in runs 48927067581, 48927067565, and 48927067596.
- Pinned the original and archived participant updates before turn-start expiry. Node.js v22.23.5 passed 93 offline tests. Signed suppression and reaction recovery remains open. Exact-head CI is pending at commit time.
- Next, trace the single-participant wraparound and its interaction with the expiry trigger.

## December 12, 2026 Central | Agent C single-participant round wrap

- Started at `34e4b9bb42194f4c6d4250debf4b58ece1b02fda`. Prior docs, source contract, and preservation checks passed in runs 48932882331, 48932882348, and 48932882327.
- Pinned the archived wrap and active-ID trigger condition. Node.js v22.23.5 passed 94 offline tests. Signed same-participant wrap remains open. Exact-head CI is pending at commit time.
- Next, trace whether source-turn-end effects tick on that same wrap.

## December 12, 2026 Central | Agent C source-turn-end effects on round wrap

- Started at `522f753e9a947b98a1ca9f9b7add8fa094a169b1`. Prior docs, source contract, and preservation checks passed in runs 48937753130, 48937753105, and 48937753112.
- Pinned outgoing-source expiry and decrement ahead of participant selection. Node.js v22.23.5 passed 95 offline tests. Signed mixed-effect wrap remains open. Exact-head CI is pending at commit time.
- Next, trace whether replay returns the stored end-turn result before another effect tick.

## December 12, 2026 Central | Agent C end-turn replay and effect ticks

- Started at `28cac44a067d0d35de0acfe681fe5ca46efa4cbc`. Prior docs, source contract, and preservation checks passed in runs 48943604688, 48943604617, and 48943604620.
- Pinned the completed replay return before source-turn-end processing. Node.js v22.23.5 passed 96 offline tests. Signed duration and expiry event comparison remains open. Exact-head CI is pending at commit time.
- Next, trace how the archived turn-end log attributes source and affected participant.

## December 12, 2026 Central | Agent C turn-end expiry log attribution

- Started at `3440659deaa05c18afb280236da5f1cd53b602d4`. Prior docs, source contract, and preservation checks passed in runs 48948680748, 48948680736, and 48948680707.
- Pinned expiry event actor, target, and detail fields for both turn-end branches. Node.js v22.23.5 passed 97 offline tests. Signed verification with distinct source and target remains open. Exact-head CI is pending at commit time.
- Next, compare the original Chill Touch turn-end log with the archived source-turn-end event.

## December 12, 2026 Central | Agent C Chill Touch expiry event continuity

- Started at `08fa722e0da33762d38f217b7b12a2099af6f15e`. Prior docs, source contract, and preservation checks passed in runs 48953974239, 48953974260, and 48953974305.
- Compared the original #309/#312 expiry insert with the archived event. Node.js v22.23.5 passed 98 offline tests. Signed expiry event verification remains open. Exact-head CI is pending at commit time.
- Next, trace how the original healing helper reads the Chill Touch effect after expiry.

## December 12, 2026 Central | Agent C healing after Chill Touch expiry

- Started at `e3dd577545551c1e9d537ad2d67819a619471573`. Prior docs, source contract, and preservation checks passed in runs 48959804774, 48959804825, and 48959804792.
- Pinned the active healing block lookup and the capped HP write with no active block. Node.js v22.23.5 passed 99 offline tests. Signed post-expiry healing remains open. Exact-head CI is pending at commit time.
- Next, compare how the original helper and archived consumers report the prevention source.

## December 12, 2026 Central | Agent C healing prevention attribution

- Started at `72072bbeeb28794414815bb42528a242cc37363b`. Prior docs, source contract, and preservation checks passed in runs 48965324977, 48965324907, and 48965324935.
- Pinned the original attribution fields and the two archived healing callers. Node.js v22.23.5 passed 100 offline tests. Signed nested attribution remains open. Exact-head CI is pending at commit time.
- Next, compare the archived callers’ spell-cast log detail with that nested result.

## December 12, 2026 Central | Agent C healing prevention in spell-cast logs

- Started at `2784ad012e7332f95c2fa4b5f190c022a0c4aeb4`. Prior docs, source contract, and preservation checks passed in runs 48970018242, 48970018197, and 48970018225.
- Pinned the spell-cast log actor, target, and nested healing payload. Node.js v22.23.5 passed 101 offline tests. Signed log attribution remains open. Exact-head CI is pending at commit time.
- Next, trace field continuity between the logged result and the stored command receipt.

## December 12, 2026 Central | Agent C healing spell receipt continuity

- Started at `5351c66f79df671cb7508b358d5faaa151068f71`. Prior docs, source contract, and preservation checks passed in runs 48975433319, 48975433329, and 48975433326.
- Extended the log test to cover the receipt and returned result. Node.js v22.23.5 passed all 101 offline tests. Signed payload comparison remains open. Exact-head CI is pending at commit time.
- Next, check whether archived healing spell receipts include the slot balance after spending.

## December 12, 2026 Central | Agent C post-spend slot balance

- Started at `efe8d797db2d46890d38959527c2ea4959c72082`. Prior docs, source contract, and preservation checks passed in runs 48981656344, 48981656410, and 48981656414.
- Extended the healing receipt test to verify the selected row decrement and slot metadata. Node.js v22.23.5 passed all 101 offline tests. Signed balance verification remains open. Exact-head CI is pending at commit time.
- Next, trace how the archived Cure Wounds caller chooses which slot pool to spend.

## December 12, 2026 Central | Agent C Cure Wounds slot-pool selection

- Started at `4376268156df0c31af89206d2dea6f06eb9c2a2a`. Prior docs, source contract, and preservation checks passed in runs 48987155569, 48987155584, and 48987155614.
- Pinned the zero and multiple pool rejections and the matching lock predicate. Node.js v22.23.5 passed 102 offline tests. Signed multiple-pool rejection remains open. Exact-head CI is pending at commit time.
- Next, compare the equivalent Healing Word slot-pool guard.

## December 12, 2026 Central | Agent C Healing Word slot-pool selection

- Started at `12489f16650423dd4211b992e5108c8f229b8c7d`. Prior docs, source contract, and preservation checks passed in runs 48992936034, 48992935980, and 48992936005.
- Pinned the matching Healing Word slot count and lock predicates and their order before healing. Node.js v22.23.5 passed 103 offline tests. Signed multiple-pool rejection remains open. Exact-head CI is pending at commit time.
- Next, trace the archived one-slot-per-turn check for Healing Word.

## December 12, 2026 Central | Agent C Healing Word slot-per-turn guard

- Started at `25e157b55ac0f43f9616be62ff4007eab8f09229`. Prior docs, source contract, and preservation checks passed in runs 48999657729, 48999657778, and 48999657723.
- Compared the original and archived guard bodies and pinned the archived call order. Node.js v22.23.5 passed 104 offline tests. Signed second-cast verification remains open. Exact-head CI is pending at commit time.
- Next, trace how the archived spell-cast log records the slot level consumed by this guard.

## December 12, 2026 Central | Agent C Healing Word slot log fields

- Started at `653e524f3ad8a7a823d34bb0acd5f1337d533c64`. Prior docs, source contract, and preservation checks passed in runs 49005378264, 49005378263, and 49005378274.
- Pinned the Healing Word spell-cast event and the relevant slot-guard inputs. Node.js v22.23.5 passed 105 offline tests. Signed verification after a prevented heal remains open. Exact-head CI is pending at commit time.
- Next, compare the slot level recorded by the archived cantrip dispatcher.

## December 12, 2026 Central | Agent C cantrip slot log

- Started at `1f5bad69f71e8dc5a40d50eec0fe2c68cfecb21d`. Prior docs, source contract, and preservation checks passed in runs 49012191134, 49012191140, and 49012191165.
- Pinned the null cantrip slot level and Guiding Bolt-only slot decrement in archived v11. Node.js v22.23.5 passed 106 offline tests. Signed guard verification remains open. Exact-head CI is pending at commit time.
- Next, trace how archived v11 validates Guiding Bolt slot level before selection.

## December 12, 2026 Central | Agent C Guiding Bolt slot-level validation

- Started at `a6e733241f5893e9873d5f2f96a312a7bb80ae2c`. Prior docs, source contract, and preservation checks passed in runs 49018295812, 49018295773, and 49018295780.
- Pinned the archived Guiding Bolt slot-level guard and count predicate. Node.js v22.23.5 passed 107 offline tests. Signed invalid-level checks remain open. Exact-head CI is pending at commit time.
- Next, trace how validated slot levels affect Guiding Bolt damage dice.

## December 12, 2026 Central | Agent C Guiding Bolt damage dice

- Started at `30783c61765a7d1cc5ec87cbea014bcdd056da16`. Prior docs, source contract, and preservation checks passed in runs 49024449702, 49024449671, and 49024449705.
- Pinned slot scaling, critical doubling, and dice reporting in both versions. Node.js v22.23.5 passed 108 offline tests. Signed upcast-critical verification remains open. Exact-head CI is pending at commit time.
- Next, trace whether the archived miss path spends the selected slot.

## December 12, 2026 Central | Agent C Guiding Bolt slot spend on a miss

- Started at `d46574e2b10e132116ca1274f279979944937986`. Prior docs, source contract, and preservation checks passed in runs 49030487082, 49030487128, and 49030487154.
- Pinned the miss path and shared slot spend. Node.js v22.23.5 passed 109 offline tests. Signed miss balance verification remains open. Exact-head CI is pending at commit time.
- Next, trace how the original source records the Guiding Bolt effect duration on a hit.

## December 12, 2026 Central | Agent C Guiding Bolt advantage duration

- Started at `0f9ce33684570865fc391d1fc5d017b55c25bd15`. Prior docs, source contract, and preservation checks passed in runs 49036130733, 49036130754, and 49036130823.
- Pinned the original and archived duration arguments and reported expiry. Node.js v22.23.5 passed 110 offline tests. Signed expiry verification remains open. Exact-head CI is pending at commit time.
- Next, compare the original writer’s effect metadata with what the archived roll helper consumes.

## December 12, 2026 Central | Agent C Guiding Bolt effect metadata

- Started at `4273ee9625dbb6ffd0a245eb5aa320f5131900aa`. Prior docs, source contract, and preservation checks passed in runs 49041522515, 49041522530, and 49041522522.
- Pinned the writer metadata and shared effect key. Node.js v22.23.5 passed 111 offline tests. Signed verification with omitted metadata remains open. Exact-head CI is pending at commit time.
- Next, compare the archived cast’s reported advantage with the roll helper’s effective advantage after cancellation.

## December 13, 2026 | Agent C Guiding Bolt advantage reporting

- Started at `c6860f33e68b628a215d8f91e180179b76deac78`. Prior docs, source contract, and preservation checks passed in runs 49047597446, 49047597461, and 49047597508.
- Pinned the three advantage fields. Node.js v22.23.5 passed 112 offline tests. Signed verification of new application after a canceled roll remains open. Exact-head CI is pending at commit time.
- Next, trace the archived cast’s second-roll field when advantage cancels.

## December 13, 2026 | Agent C nullable second roll

- Started at `07bf76f47b7c71567a3db87d4549646fb801f794`. Prior docs, source contract, and preservation checks passed in runs 49052834533, 49052834536, and 49052834597.
- Pinned nullable second-roll forwarding from the shared helper to archived v11. Node.js v22.23.5 passed 113 offline tests. Signed verification of the v11 handoff remains open. Exact-head CI is pending at commit time.
- Next, trace how archived v11 determines critical hits from the selected roll.

## December 13, 2026 | Agent C selected d20

- Started at `ddab6a495223c09014f5b1ec99f901c4cb6ede8b`. Prior docs, source contract, and preservation checks passed in runs 49057980444, 49057980473, and 49057980482.
- Pinned the selected roll and natural outcome rules. Node.js v22.23.5 passed 114 offline tests. Signed verification of a discarded 20 remains open. Exact-head CI is pending at commit time.
- Next, trace the cover-adjusted AC comparison for ordinary rolls.

## December 13, 2026 | Agent C cover-adjusted AC

- Started at `7b47ece934253451c234e57528cae8eb24c7d18c`. Prior docs, source contract, and preservation checks passed in runs 49062987013, 49062987019, and 49062987024.
- Pinned the adjusted AC and matching response fields. Node.js v22.23.5 passed 115 offline tests. Signed archived v11 threshold coverage remains open. Exact-head CI is pending at commit time.
- Next, trace where the targeting helper supplies the cover bonus.

## December 13, 2026 | Agent C cover bonus handoff

- Started at `67e7c5cebddb9f664af74e5baab2c8d7b4e0852b`. Prior docs, source contract, and preservation checks passed in runs 49067897404, 49067897433, and 49067897407.
- Pinned numeric cover mapping and the archived line-of-sight check. Node.js v22.23.5 passed 116 offline tests. Signed v11 coverage remains open. Exact-head CI is pending at commit time.
- Next, trace how the helper chooses between half and three-quarters cover.

## December 13, 2026 | Agent C partial cover precedence

- Started at `6c5aa64578306a0cd0f7ba95ecf0e40735967f70`. Prior docs, source contract, and preservation checks passed in runs 49073093514, 49073093521, and 49073093517.
- Pinned maximum partial-cover rank and its final mapping. Node.js v22.23.5 passed 117 offline tests. Signed mixed-cover traversal remains open. Exact-head CI is pending at commit time.
- Next, trace how a blocking object determines the reported obstruction.

## December 13, 2026 | Agent C blocking object attribution

- Started at `740a09a3bba01aeaa90f3ce027a8f22818466230`. Prior docs, source contract, and preservation checks passed in runs 49077916484, 49077916488, and 49077916494.
- Pinned original blocker order and identity reporting. Node.js v22.23.5 passed 118 offline tests. Signed multiple-blocker attribution remains open. Exact-head CI is pending at commit time.
- Next, trace how the helper treats the attacker and target endpoint cells.

## December 13, 2026 | Agent C targeting line endpoints

- Started at `85169841189c9b9bf9ea85c386c95250942deaf7`. Prior docs, source contract, and preservation checks passed in runs 49083272653, 49083272661, and 49083272647.
- Pinned endpoint interpolation, the single-hex return, and the first-hex skip. Node.js v22.23.5 passed 119 offline tests. Signed endpoint controls remain open. Exact-head CI is pending at commit time.
- Next, check how the original line helper resolves ties in hex rounding.

## December 13, 2026 | Agent C hex rounding ties

- Started at `1c1cff6b60595ef3708ef57a79d48d97957a3742`. Prior docs, source contract, and preservation checks passed in runs 49088814982, 49088815027, and 49088815011.
- Pinned original axis correction precedence and emitted coordinates. Node.js v22.23.5 passed 120 offline tests. Signed midpoint verification remains open. Exact-head CI is pending at commit time.
- Next, compare the original hex-line helper blob at the #309 and #312 heads.

## December 13, 2026 | Agent C hex line source identity

- Started at `a356a4591181e1139f6e689ee3bbc120d9e6f93b`. Prior docs, source contract, and preservation checks passed in runs 49094129394, 49094129411, and 49094129405.
- Verified a shared migration blob across #309, #312, and the research base. Pinned the adjacent duplicate branch. Node.js v22.23.5 passed 121 offline tests. Signed and recovered comparisons remain open. Exact-head CI is pending at commit time.
- Next, trace the archived Eldritch Blast resolver’s use of the shared targeting context.

## December 13, 2026 | Agent C Eldritch Blast targeting

- Started at `b2744c17773ce5109b815592c93e6b7ccd7f6cf7`. Prior docs, preservation, and source contract checks passed in runs 49100445196, 49100445212, and 49100445165.
- Verified candidate identity at the original #309 and #312 heads. Added assertions for beam eligibility, directional sight for disadvantage, and cover AC. The branch-scoped workflow checks out the pinned historical file for these assertions. Node.js v22.23.5 passed 122 offline tests. Exact-head CI is pending at commit time.
- Next, check the historical signed fixture for explicit asymmetric sight assertions.

## December 13, 2026 | Agent C signed asymmetric-sight fixture

- Started at `86aa95f68f163ca4f4cb83cfa16e8d1e332ecd8e`. Prior docs, preservation, and source contract passed in runs 49105882403, 49105882397, and 49105882367.
- Pinned the shared #309/#312 signed script and its paired assertions. Historical #309 job metadata confirms success at its original commit. The archived log download returned HTTP 403. Node.js v22.23.5 passed 123 offline tests. Exact-head CI is pending at commit time.
- Next, check whether the historical script explicitly covers the 120-foot boundary.

## December 13, 2026 | Agent C Eldritch Blast range boundary

- Started at `3645f9db6acc83ffb95ed30ce3a7f618d3080544`. Prior docs, source contract, and preservation checks passed in runs 49111600620, 49111600632, and 49111600577.
- Connected the shared targeting distance conversion to the archived candidate's strict range rejection. Node.js v22.23.5 passed 124 offline tests. Signed boundary coverage remains open. Exact-head CI is pending at commit time.
- Next, check whether the historical signed fixture covers a later beam failing after an earlier beam resolves.

## December 13, 2026 | Agent C later-beam rollback coverage

- Started at `a1b5596e8df87aa8945c057e09169d00e7e5dee8`. Prior docs, preservation, and source contract checks passed in runs 49123189382, 49123189410, and 49123189401.
- Bound the historical single-beam total-cover assertions to the archived per-beam damage order. Node.js v22.23.5 passed 125 offline tests. Signed rollback after earlier-beam damage remains open. Exact-head CI is pending at commit time.
- Next, audit which state fields the signed no-mutation helper compares for the denial.

## December 13, 2026 | Agent C rollback assertion scope

- Started at `b8a3197cf2a3aed68476ca4744555dc8098cdd67`. Prior docs, preservation, and source contract checks passed in runs 49129273366, 49129273310, and 49129273413.
- Verified the shared helper blob and exercised five synthetic state mutations plus an unchanged control. Node.js v22.23.5 passed 126 offline tests. Exact-head CI is pending at commit time. Signed later-beam rollback remains open.
- Next, audit the historical fixture’s condition-state assertions around Guiding Bolt and Vicious Mockery.

## December 13, 2026 | Agent C effect consumption replay

- Started at `30ca80a01f6bcf90c0e63e3bbc2fc35c9b74ef31`. Prior docs, preservation, and source contract passed in runs 49136332055, 49136332066, and 49136332025.
- Pinned the signed effect removal and replay event count assertions. Signed per-event attribution and later-beam timed-effect rollback remain open. Node.js v22.23.5 passed 127 offline tests. Exact-head CI is pending at commit time.
- Next, trace the archived roll helper’s effect-consumption event attribution.

## December 13, 2026 | Agent C effect attribution

- Started at `7fe42c62af610c4b1c5735370dc192a5e575ac24`. Prior docs, preservation, and source contract passed in runs 49142709946, 49142710003, and 49142709922.
- Pinned the shared #309/#312 targeting fixture and compared both guarded consumption inserts with the archived roll helper. Signed per-event attribution remains open. Node.js v22.23.5 passed 128 offline tests. Exact-head CI is pending at commit time.
- Next, compare the fixture and archived helper’s positive tick requirement for effect eligibility.

## December 13, 2026 | Agent C timed-effect eligibility

- Started at `33036e9d886351912f3968c228df145c6abebf3a`. Prior docs, preservation, and source contract passed in runs 49149373097, 49149373189, and 49149373222.
- Compared the two positive-counter selectors, including participant mapping, order, and row locks. Signed coverage of a zero-counter row alongside an eligible one remains open. Node.js v22.23.5 passed 129 offline tests. Exact-head CI is pending at commit time.
- Next, trace each fixture effect’s counter default and expiry authority.

## December 13, 2026 | Agent C effect counter defaults

- Started at `ef98c7778214da178c7a6115c78d4fe4848f1ccc`. Prior docs, source contract, and preservation passed in runs 49155731199, 49155731204, and 49155731196.
- Pinned the default counter and verified explicit source and affected-participant turn-end mappings. Signed expiry at those boundaries remains open in the Eldritch Blast case. Node.js v22.23.5 passed 130 offline tests. Exact-head CI is pending at commit time.
- Next, trace whether end turn removes final-count rows before decrementing longer-lived rows.

## December 13, 2026 | Agent C final-count deletion

- Started at `d80313d302e1dfedce53839edc8575b709af3ab4`. Prior docs, preservation, and source contract passed in runs 49161996791, 49161996831, and 49161996843.
- Pinned the original migration and the delete-before-decrement order with matching scope for both end-turn expiry modes. Signed coverage of both count boundaries together remains open. Node.js v22.23.5 passed 131 offline tests. Exact-head CI is pending at commit time.
- Next, check historical signed end-turn fixtures for a count-two survivor assertion.

## December 13, 2026 | Agent C signed End Turn counter coverage

- Started at `902d002e558861d9f45bf388b9720baf4433871c`. Prior docs, preservation, and source contract passed in runs 49168071979, 49168072102, and 49168071949.
- Distinguished the signed case 75 final-count target-turn expiry from the separate Phase 1Q source-turn decrement receipt. A signed target-turn count-two survivor alongside a final-count expiry remains open. Node.js v22.23.5 passed 132 offline tests. Exact-head CI is pending at commit time.
- Next, inspect whether case 75 rechecks expiry event cardinality after replay.

## December 13, 2026 | Agent C End Turn replay coverage

- Started at `8a3b322f857ec8c31238bf5c21737b96533dd6c5`. Prior docs, preservation, and source contract passed in runs 49174905649, 49174905668, and 49174905667.
- Pinned the signed pre-replay event count and replay response assertion. Verified the archived early return precedes both expiry modes. Signed post-replay event cardinality and counters remain open. Node.js v22.23.5 passed 132 offline tests. Exact-head CI is pending at commit time.
- Next, trace the signed guarded End Turn wrapper’s cached return relative to its original handler call.

## December 14, 2026 | Agent C guarded End Turn replay

- Started at `2efd43d3567bec40b676c4be7d093fe663cc837f`. Prior docs, preservation, and source contract passed in runs 49180901673, 49180901674, and 49180901640.
- Pinned the signed wrapper and verified cached return before the original handler call. Signed post-replay expiry event cardinality and duration remain open. Node.js v22.23.5 passed 133 offline tests. Exact-head CI is pending at commit time.
- Next, trace where the fresh result is persisted relative to the original command ledger.

## December 14, 2026 | Agent C fresh End Turn persistence

- Started at `52c9ff086d079f7ee5f9afd8f28321252f7179f3`. Prior docs, preservation, and source contract passed in runs 49187475533, 49187475483, and 49187475492.
- Crosswalked both ledger writes and the returned payload. Signed comparison of both stored payloads remains open. Node.js v22.23.5 passed 134 offline tests. Exact-head CI is pending at commit time.
- Next, inspect whether the signed End Turn fixture checks both ledger rows after a failed fresh request.

## December 14, 2026 | Agent C failed End Turn coverage

- Started at `9bf19bc85412f43deaa56caca8592ae1583b40cb`. Prior docs, preservation, and source contract passed in runs 49193477950, 49193478024, and 49193477955.
- Distinguished the successful End Turn row count from the separate anonymous denial. Signed rollback of both ledgers after an admitted handler failure remains open. Node.js v22.23.5 passed 135 offline tests. Exact-head CI is pending at commit time.
- Next, trace pending-reaction rejection relative to the original End Turn request insert.

## December 14, 2026 | Agent C pending reaction rejection

- Started at `d3d197ace84a5323ebd5a0fb4b9c9a06fcb10b3c`. Prior docs, preservation, and source contract passed in runs 49200110134, 49200110125, and 49200110167.
- Pinned pending-window rejection after registration and before expiry. Signed rollback evidence for both ledgers remains open. Node.js v22.23.5 passed 136 offline tests. Exact-head CI is pending at commit time.
- Next, review the historical fixture for a signed pending-window End Turn assertion.

## December 14, 2026 | Agent C signed pending-window coverage

- Started at `b9358d4b2f0345c93272cac1e2e54f7286a39352`. Prior docs, preservation, and source contract passed in runs 49207183213, 49207183160, and 49207183195.
- Pinned the signed pending-to-resolved sequence before End Turn. Signed pending-window rejection remains open. Node.js v22.23.5 passed 137 offline tests. Exact-head CI is pending at commit time.
- Next, trace how the archived Move result identifies its pending reaction window.

## December 14, 2026 | Agent C Move window identity

- Started at `6f431d8ef0f4ff2fa7abdb2abecf8dfff4411f56`. Prior docs and preservation passed in runs 49214576296 and 49214576298.
- Traced the selected or inserted ID into the stored Move result. Node.js v22.23.5 passed 138 offline tests. Signed fresh-request reuse remains open.
- Next, compare the pending lookup and resolved-window skip predicates.

## December 14, 2026 | Agent C Move window predicates

- Started at `f0d35dd210be5916a53cdaac373890d488396aed`. Prior docs, preservation, and source contract passed in runs 49221418763, 49221418839, and 49221418824.
- Pinned the matching transition fields and the resolved or cancelled skip before pending lookup. Node.js v22.23.5 passed 139 offline tests. Signed cancelled-window behavior remains open.
- Next, trace the fixture source that sets reaction window status to cancelled.

## December 14, 2026 | Agent C reaction cancellation custody

- Started at `b5d449b774452e30e9018b98cbc13b798611df03`. Prior docs, preservation, and source contract passed in runs 49229605105, 49229605108, and 49229605106.
- Pinned the allowed cancellation state and the explicit resolution writes. Node.js v22.23.5 passed 140 offline tests. Cancellation authority remains open.
- Next, compare the pending-window uniqueness index with the archived Move lookup.

## December 14, 2026 | Agent C pending-window uniqueness

- Started at `98eca81f44d583ef733b247f915fe856573d199e`. Prior docs, preservation, and source contract passed in runs 49238318967, 49238318944, and 49238318988.
- Compared the migration index and archived pending lookup. Node.js v22.23.5 passed 141 offline tests. Signed competing fresh-request coverage remains open.
- Next, check whether the historical signed fixture installs the same index.

## December 14, 2026 | Agent C signed fixture uniqueness

- Started at `5739253c6551cf55e391b644514ee2d165266fbe`. Prior docs, preservation, and source contract passed in runs 49247611622, 49247611487, and 49247611588.
- Checked the inline table and included handler. Node.js v22.23.5 passed 142 offline tests. Signed enforcement of the migration index remains open.
- Next, compare the archived migration and fixture Move handlers’ checks before pending-window lookup.

## December 14, 2026 | Agent C pending Move gate

- Started at `210dc103bf99280a48fb0899737d56b164533070`. Prior docs, preservation, and source contract passed in runs 49256778418, 49256778435, and 49256778417.
- Compared the mover-wide gate and its position before lookup. Node.js v22.23.5 passed 143 offline tests. Signed fresh-request denial remains open.
- Next, check the signed fixture for a fresh Move denial while a window is pending.

## December 14, 2026 | Agent C fresh Move coverage

- Started at `ea3e17414dab67e20158ba2ecd0be587d2402d22`. Prior docs, preservation, and source contract passed in runs 49267661187, 49267661128, and 49267661030.
- Pinned the request IDs before and after Pass. Node.js v22.23.5 passed 144 offline tests. Signed fresh-request denial remains open.
- Next, compare the result fields checked by the signed first Move and its post-Pass resume.

## December 14, 2026 | Agent C signed Move response

- Started at `dd02dd47d4f4ec8252f75b0882873170572cf7f6`. Prior docs, preservation, and source contract passed in runs 49278928849, 49278928841, and 49278928898.
- Compared blocked-step and post-Pass response assertions. Node.js v22.23.5 passed 145 offline tests.
- Next, trace how the archived partial Move computes returned movement spent.

## December 14, 2026 | Agent C partial Move spend

- Started at `869d2ea50d75f31a28a53b209d51f5b4a3e34530`. Prior docs, preservation, and source contract passed in runs 49289907969, 49289907971, and 49289907992.
- Pinned the archived spend calculation and early return before the blocked step charge. Node.js v22.23.5 passed 146 offline tests.
- Next, trace how the handler counts completed steps for the partialMove flag.

## December 14, 2026 | Agent C partial Move flag

- Started at `fd84c40493f5a3f2e27e76c295137889a9ee9a76`. Prior docs, preservation, and source contract passed in runs 49312928638, 49312928768, and 49312928670.
- Pinned initialization, coordinate advance, and the interrupt flag expression. Node.js v22.23.5 passed 147 offline tests. Signed flag coverage remains open.
- Next, compare the archived and migration Move flag expressions.

## December 14, 2026 | Agent C partial Move source comparison

- Started at `490ec771dd0819642ec87bb8c27776566f91d6ff`. Prior docs, preservation, and source contract passed in runs 49325348946, 49325348909, and 49325348768.
- Extended the flag check to both source files. Node.js v22.23.5 passed 147 offline tests. Signed flag coverage remains open.
- Next, compare their terrain step-cost calculations.

## December 14, 2026 | Agent C terrain step cost

- Started at `d63a73cb051ee2d932ea1fd23ce8212b8e9caf8e`. Prior docs, preservation, and source contract passed in runs 49338833838, 49338833849, and 49338833676.
- Compared both terrain step-cost rules. Node.js v22.23.5 passed 148 offline tests.
- Next, check whether the historical signed fixture seeds a terrain override.

## December 14, 2026 | Agent C signed terrain coverage

- Started at `73138849310023b1e214c982a4523dbe7d5b7e34`. Prior docs, preservation, and source contract passed in runs 49375878938, 49375878949, and 49375879315.
- Pinned empty terrain setup and the five-foot signed assertion. Node.js v22.23.5 passed 149 offline tests.
- Next, check the order of terrain blocking and cost checks.

## December 14, 2026 | Agent C terrain provenance checkpoint

- Started at `05db6dc99ef6c0d7854a41fef21ed855375cf769`. Prior docs, preservation, and source contract passed in runs 49389517506, 49389517327, and 49389517451.
- Verified blocking-before-cost ordering in both sources. Node.js v22.23.5 passed 150 offline tests.
- Next, review the defensive acceptance contract for keeping cached results private after visibility changes.

## December 14, 2026 | Agent C synthetic visibility acceptance

- Started at `69d8a31e09e5c6200987e93771d7e0e4f20862ed`. Prior source contract, docs, and preservation passed in runs 49399799961, 49399799848, and 49399799795.
- Added fabricated denial, disclosure, and ledger-mutation observations to the offline suite. Node.js v22.23.5 passed 151 tests. The signed milestone remains open.
- Next, review the snapshot fields against the preserved fixture reads.
