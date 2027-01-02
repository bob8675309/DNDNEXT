## 2027-01-02 — Tradeskill substitution and balance characterization

Owner accepts canonical material identity with explicit multi-trade roles and one customizable base pattern with compatible choices/live preview, preserving source-specific recipe/discovery IDs and receipts. Requests examination of every trade, especially higher-grade reagent substitutions. [Detailed audit](research/TRADESKILL_SUBSTITUTION_AUDIT_2027-01-02.md) records current exact workshop, alchemy, smithing, enchanting, Scribe/foraging/mastery and future-only trades. Local Node v24.24.0 pinned `testTradeskillCharacterization.mjs`: 625 synthetic formula/core grade triplets, 342 static core slots across 114 guide formulas, explicit catalogue examples, smith/temper DC and absorption/rider preview witnesses, enchantment catalyst recheck seam, professions. All passed, plus existing catalogue/master tests. Actual alchemy allows *lower* as well as higher core grade; 225 at-or-above-formula triplets DC16–20 (all-grade DC16–40), all three same-grade DC16 per tier, 393/510 upward changes in that subset do not increase DC, 303 slots have higher grade candidates; strict formula-grade minimum would empty nine positions in three Legendary formulas. These are isolated preview calculations, not hosted availability or runtime acceptance. Rarity, realized potency, batch economy and craft difficulty need separate scoring. Smithing uses deliberately different escalating work difficulty. Enchant catalysts currently affect resonance text, not effect/DC; direct helper truthy catalyst seam separately recorded, no exploit claim. Scribe is registered but full profile Craft tab excludes it; old town modal retired. Keep maps, runtime, hosted SQL, new creator UI, upper tiers and paid work untouched. Latest verified base #506 `806eabbcc437153a7e56c74024489157eeab25b3`.

**Next task:** build original RED and isolated GREEN fixtures for explicit role/material eligibility, shared stack quantity and DC consistency (include approved alchemy grade flexibility decisions once received and catalyst recheck), then continue five ambiguous spell-operation semantic contexts (155 uses / 66 signatures) before assigning balance weights. Owner questions pending regarding advanced formula lower-grade/special signature gates and higher-grade enchant catalyst benefits. Preserve #506 and original C33 source evidence.

## 2027-01-02 — Shared crafting-source crosswalk and workshop refinement

Owner confirms preserve and refine the established workshops, not freeze them; surface improvements for decision before changing rules or workflow. [Crafting catalogue crosswalk](research/MASTER_EFFECT_CATALOGUE.md#crafting-source-crosswalk--2027-01-02) extends the existing non-executing master inventory directly from source: 73 enchanting references, four physical exclusions, one third-pack reference; 48 smithing profiles, 96 quality references, 30 shared essences, nine virtual test-stock references, 231 alchemy input and 114 output references. Keep identifiers/roles/quality/source separate from actual eligibility, weight or power. Two exact-name reconciliation candidates (Force Shard, Alchemical Salt); three conflicting dice-field pairs on Potion of Diminution; Ruidium Shard source profile conflicts with name filter; Physical Prowess rarity discrepancy remains. No automatic canonicalization. Existing spell index unchanged (1,037 plans, 3,576 cards, 552 labels, 382 unresolved labels). Local Node v24.24.0 testCraftingCatalogue, testMasterCatalogue and workshop/dice/transfer/material/resource/assignment/payment/simulation/staging/workspace regressions passed using 89 unchanged local source blobs verified against main `cb9e4cd6f263dbe44cf11da1d1e890db90f78647`. Three research scripts changed only; no runtime/UI/DB/CI changes. #505 exact deployment READY.

**Next task:** review the five unresolved high-frequency spell-operation contexts (155 uses / 66 signatures) for typed semantic distinctions and crosswalk existing enchantment use cases against those operations; before material-picker/authoritative DC changes, obtain owner choices on explicit multi-trade roles and one customizable base pattern vs separate recipes, then build source-original RED/isolated GREEN fixtures. Retain creator UI hold and +5 deferral.

## 2027-01-01 — Owner crafting workshop reuse and material/trait inventory

Owner video confirms existing crafting UI is the preferred foundation; preserve layout/staged recipe/material/temper/enchant flows and reuse the material and enchantment libraries. Do not prioritize +5; retain current +0–+3 contracts pending later calibration. [Video/source review](research/CRAFTING_WORKSHOP_REUSE_2027-01-01.md) at `dedf31b6e2e841ceb056121fae0edbb89a2de524`: visual samples across 113 seconds (audio not perceptible); 48 physical profiles × 2 qualities, 30 shared essences, 231 alchemy input-category rows/114 product-category rows; 73 static enchanting traits projected from two packs, 78 total original variant rows across three packs. Duplicate identity/role must be reconciled, not added. Isolated exact-source helpers reproduce Explorer's Pack eligibility and generic material DC mismatch; no successful craft shown and no production authority inferred. Map permission error noted separately, no map work. #504 Vercel READY, preserved prior checks. No runtime/SQL/UI changes.

**Next task:** build a non-executing crosswalk of the existing crafting enchantment projections, material roles/quality and source-qualified catalogue references; preserve five ambiguous spell-operation contexts for continued semantic review before weighting; follow with material eligibility/DC regression fixtures before routine crafting automation. Keep new creator UI paused.

## 2027-01-01 — Owner material-driven +0 to +5 smithing and enchantment direction

Owner wants physical enhancement separated from rarity, with exotic material potential, increasingly difficult successful smithing/tempering checks, intrinsic properties, and achieved +N gating enchantment potential. Weapons grant +N hit/damage, armor +N AC. [Design and pinned source review](research/SMITHING_MATERIAL_TIER_DESIGN_2027-01-01.md) at `61029eedbff87f7b5e3211bb5d7153846cc1301e` identifies existing temper floors/stages, material profiles and +3 enchanting limits in client and SQL. #503 catalogue rarity anchors remain reference evidence for existing definitions, not an immutable mapping for new smithables. Exact DCs, materials, capacity, failure/rework, stacking and rarity scoring are not approved. No gameplay, DB, UI, CI or production settings changed; no new runtime tests. Prior verified #503 is on main. Existing held PRs preserved.

**Next task:** Continue #503 semantic context review of the five ambiguous operations (155 uses / 66 signatures), distinguishing recipients, cost/benefit, timing, dependencies and provenance before weighting effects; retain material-grade direction for subsequent material/DC/capacity calibration. Keep creator interface paused.

## 2027-01-01 — #503 rarity correction and context inventory

Review of 27621885ea649b90544d67045e707e14fdb9a621 identified missing armor overrides. Preserve options and kind-specific tables. Local catalogue tests passed 12 enhancement and 18 spell-bound options plus unsupported cases. Five ambiguous operations span 155 uses and 66 field signatures. Workshop tests passed 1,037 plans and 445 paths. No live changes.

**Next task:** verify the revised PR checks and review, then separate semantic roles inside these signatures before weighting them. Keep the creator interface paused.

## 2027-01-01 — Shared effect catalogue research

Owner approved shared building blocks for spells, items and potions, with future reuse across classes, species, feats and monsters. [Inventory and balance evidence](research/MASTER_EFFECT_CATALOGUE.md) at base `cad89916391c6721b131020452e445d5c8b1f89b`. Local Node catalogue tests passed across 3,576 card references, 552 labels, 78 variants and 345 alchemy records. Existing workshop tests passed 1,037 plans and 445 paths. Research scripts only. UI selection remains pending. No new runtime or database authority.

**Next task:** review high-frequency unclassified operations by source context, map item/potion mechanics to typed effects and resolve the Physical Prowess rarity discrepancy before calibration. Preserve prior source versions and avoid assigning unverified weights.

## 2027-01-01 — Owner feedback: distinct creator workflows and balance economy HOLD

Owner prefers the original A (Arcane Workshop) and D (Grimoire & Forge) visual styling, but rejected four largely reskinned approaches: compare genuinely different creation workflows, choose preferred elements, and refine before interface implementation. Owner also requires a balanced power/bonus versus tradeoff economy across spells, items and potions; item power generally increases rarity, while spell balance is more complex. This establishes design direction, not approved formula weights, rarity thresholds, spell-level budgets, pricing, or gameplay authority.

[Second visual study and balance design principles](research/CREATOR_VISUAL_DESIGN_REVIEW_2027-01-01.md#second-design-study--owner-feedback-and-balance-economy): standalone offline mockup four structurally different authoring paths (guided wizard, budget ledger, modular rule graph, reference comparator) sharing synthetic spell/item/potion draft state; existing artwork and A/D styling. Local Node VM tests passed across all 12 kind/workflow pairs plus step navigation, edits, shared state, rank/target/frequency changes, add/reorder/remove, reference matching, reset, invalid restriction credit, cap, material exclusion and escaping. Static HTML parse and ID check passed. Real browser visual/responsive/accessibility testing remains unverified (Chromium executable absent in this executor). The score, 30% cap, sample reference definitions, hypothetical thresholds and example penalties are **demonstrations only**, not substantive D&D balance decisions.

Live main `eca86420ff938eba76b9281c3eaac63891cf2486` (#501 docs-only); all three main checks passed. Exact Vercel record absent for docs-only head at observation; prior validated #500 ready. No site code, hosted SQL, publication, rule execution, or crafting paths altered.

**Next task:** Await owner comparison and selection of workflow elements and iterate design. Keep all interface implementation and actual economic/ruleset calibration gated; use existing mechanical contracts and benchmark evidence before proposing a shared balance engine. Do not equate definition approval with routine validated crafting approval; retain notification-only crafting owner decision.

## 2027-01-01 — #500 merged; owner visual design selection HOLD

Owner explicitly approved #500. Merged candidate head `88a0da33cbf7f137b5b48ee79c37318a6223c3ee` into main `4f1e433409b5d41a6d6915d6e58b0b18bfe06e63`; tree `f357bbae49b9c2a2cca38632aa703245502b7001` equals the validated candidate. [Signed creator-store check](https://github.com/bob8675309/DNDNEXT/actions/runs/53211033102/job/164779684207) and all 11 applicable PR checks passed (3 expected skips); Codex review reported no findings. Main Supabase Preview, handoff-registry and preservation checks passed; [exact Vercel production build READY](https://vercel.com/pauls-projects-2016aa54/dndnext/C8xsZGbLFzPwnLpsBnvxUJCw2FQQ). SQL candidate remains unapplied and default OFF.

[Creator visual design review](research/CREATOR_VISUAL_DESIGN_REVIEW_2027-01-01.md): four standalone offline HTML concepts delivered for owner selection, using verified existing project artwork and synthetic spell/item/potion drafts. Node VM smoke tests passed for four layout render functions and mock editing/lifecycle interactions; **real Chromium rendering, responsive layout and browser accessibility remain unverified** because this execution environment's Chromium launcher points to a missing binary. User can open the standalone file in the verified Windows browser environment. No live interface changes, publication, actual save/restore or gameplay execution. Mock controls are not a backend proof.

**Next task:** STOP at the owner visual gate. Await selection or combination of A–D, iterate standalone concepts until the owner approves the intended design, then plan a default-OFF creator UI implementation with isolated signed-session browser evidence. Do not advance UI routing, styling, navigation, production SQL, publication or automatic crafting runtime until their respective approvals. Preserve prototype and research history.

## 2027-01-01 — Owner-approved #499 merge and private creator SQL candidate; visual review gate

Owner approved #499 and instructed: pause before building the interface, present several mockups and iteratively refine the selected design before implementing it. Merged #499 at `b2d8f53b635a03249158c2ecaec3af76c44fe13b`, exact tree `76bb6e9fd0859acd4b45fe67e31781a82c51e147` equals validated PR head `b02141eef121c902be94a3cd3bb184968a6ba8b5`; [8 checks + 3 expected skips and 33 signed witnesses](https://github.com/bob8675309/DNDNEXT/actions/runs/53176267978/job/164669493322), Codex no findings. Main three checks green and exact Vercel READY; no hosted SQL.

[Additive candidate dossier](research/PRIVATE_CREATOR_DRAFT_SQL_CANDIDATE_2027-01-01.md): standalone default-OFF SQL candidate under sql/candidates, new private namespace, six narrow signed-user RPCs, deployment collision and Auth checks, no game-data or UI changes, content-free quota-bounded tombstones and reference-only protected publication hold. Metadata verified live PG17/Auth contracts; no creator-draft tables visible; no inferred campaign ACL. Preserve original 33 signed witnesses and add ten CDCAND cases with 3,111 canonical SQL validations. Major candidate merge requires explicit approval; production migration and enablement separate. Account erasure, receipt retention, quota tuning and real publication permission remain unsettled release gates.

**Next task:** verify exact-head CI and code review on the database candidate; request owner merge approval. Pause at the visual design gate, compare several original mockups using the same spell/item/potion creator requirements, and refine the chosen design with owner feedback before implementing or changing any UI. No hosted SQL, feature activation or publication/crafting execution authorized.

## 2027-01-01 — PR #499 signed lifecycle evidence

Exact implementation head `12b4fe4dc889b3b055177e6c440b1864a2da58dc`, parent main `2efb12f05e9483921aa3225eb46b3b138adaf6d5`. [Signed exact-head PG17/Auth/PostgREST job](https://github.com/bob8675309/DNDNEXT/actions/runs/53175970971/job/164668541384) completed successfully: all 19 CDSTORE markers and all 14 CDLIFE markers, 3,111 existing transport round trips, 3,111 canonical SQL structural parity drafts, intentional malformed v1 quarantine and recovery, concurrent signed save vs archive, genuine anonymous/outsider denial, revoked session replay denial, explicit deletion of all four revisions including restores, protected publication fixture, no content copied to tombstones, confirmed slot reuse, no game tables, disposable teardown. Codex code review completed with no findings on that implementation head. Initial continuity and written-scope governance checks failed; the PR body now includes all required sections and this appended receipt supplies the required next action. All source/test bytes unchanged by this documentation-only successor; full final-head checks must rerun before merge.

**Next task:** verify the final documentation-only head, obtain explicit owner approval, merge only if all applicable checks and review pass, then prepare an isolated actual-schema migration rehearsal and default-off signed private saved-draft UI plan. Publication authority (campaign-local DM/global admin), semantic validation, production SQL and gameplay remain separate gates. No release authorization supplied by this research.

## 2027-01-01 — Private creator lifecycle successor candidate

Follow [the lifecycle research dossier](research/CREATOR_DRAFT_LIFECYCLE_2027-01-01.md). Base main `2efb12f05e9483921aa3225eb46b3b138adaf6d5` from #498; main checks and exact Vercel deployment verified green. Bounded isolated successor only: v2 archive/unarchive with generation guards, guarded permanent owner purge, content-free retired ID, protected publication fixture, structural SQL parity/quarantine and signed transport. Original 19 CDSTORE cases remain unchanged. Local Node tests passed (3,111 prior transport cases and new lifecycle contract); 14 signed CDLIFE cases, CI and review require exact-head evidence.

**Next task:** validate the lifecycle branch under disposable PG17/Auth/PostgREST, resolve review findings, and obtain owner approval for the major research/CI merge. Then design deployable persistence migration and flag-gated private draft UI against current contracts; campaign/global publication authority and automatic validated crafting remain separate gates. No production migration, gameplay, deployment, or paid work authorized.

## 2027-01-01 — Owner-confirmed creator lifecycle and publication boundaries

Owner approved #497 after all exact-head checks. Merged `7c8d96f5aaf373a671e111d49f04436e41ce8d23`; tree `60743101a542e423c2c7cef80c6de8e59e8937ac` equals validated candidate `c44e61b7a3b3ebb979c742a171373086194e0d7e`. Seven applicable checks successful, three expected skips, [signed PG17/Auth/PostgREST](https://github.com/bob8675309/DNDNEXT/actions/runs/53172986105/job/164659137013) emitted all 19 CDSTORE markers and stopped the disposable stack, 3,111 transport cases, Codex no findings. [Merge receipt](https://github.com/bob8675309/DNDNEXT/pull/497#issuecomment-8286739907). #497 is research only, no production migration or runtime activation. Main/Vercel post-merge verification in progress when this receipt was prepared.

Additional explicit owner decisions: 
- Private unpublished drafts: the owner can archive and deliberately permanently delete the draft **including all revisions**. Ordinary saved revisions are immutable; a restore appends a new copy. Deliberate, authenticated deletion of an eligible unpublished private draft is a separate guarded operation, not ordinary update/delete privileges or a history mutation loophole. Published definitions/revisions are distinct and protected. Do not allow deletion of published content through draft removal. Account erasure, retention of non-content audit metadata, and quota/default tuning remain implementation decisions; never retain deleted private content through a hidden copy.
- DMs may publish only to their own authorized campaigns. Site administrators may publish globally. No user-metadata-based authorization, cross-campaign authority, direct catalog overwrite or implicit ability to execute/publish from owning a draft. Apply campaign content/source rules and explicit review, semantic validation and versioned publication. 
- Future direction: community/discovery page where DMs can communicate and share custom creations. A shared copy/template or discovery listing is distinct from a private saved draft, campaign-local publication, global publication, or actual campaign activation. No current social feature, automatic cross-campaign access, or publication bypass authorized.
- Routine validated crafting follows the [owner notification-only rule](CREATOR_ROADMAP.md#2027-01-01--owner-ruling-routine-crafting-is-automatic-gm-notification-only), not a blocking per-craft DM approval. Publication of new definitions remains an independent gate.

**Next task:** implement archive/restore and explicit owner-only purge research plus full server-side structural parity or explicit quarantined-invalid recovery. Prove archived state, stale/conflicting deletion, cross-account/anonymous denial, permanent content deletion, replay and quota reuse, and independent immutable published definition preservation in disposable PG17 with signed sessions. Then design deployable migration and flag-gated saved-draft UI; separate review of actual publish permissions per campaign and global scope. Production SQL, feature activation, gameplay and paid work still require authorization.

## 2027-01-01 — #497 exact-head signed persistence result and crafting owner clarification

Candidate `68b589737c028da8c54c8942000a600576efc209`, base `9cec554e413bf3616cae0e923c38da596efd29a3`, [PR #497](https://github.com/bob8675309/DNDNEXT/pull/497). [Exact-head signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/53172541877/job/164657744284) emitted all 19 CDSTORE-01–19 witnesses, 3,111 transport round trips, clean disposable Supabase teardown. Account and anonymous isolation, genuine session revocation, retry/conflict/concurrent successor, restore and quotas passed. Seven applicable checks passed, three expected skips. Codex code review completed with no findings at source head; dedicated security-review wording was requested but integration reports code review only, no separate security result claimed. Only documentation changes in this refresh.

## 2027-01-01 — Owner ruling: routine crafting is automatic, GM notification only

Once crafting rules and the server transaction can reliably determine the correct output and meet all eligibility conditions, **ordinary crafting should not require DM/GM approval**. A player who meets material, recipe, tool/proficiency, cost, time and other configured requirements may craft when the relevant crafting shop/workshop is open, or while in town crafting as part of a long rest. The completed/started routine operation should notify the DM/GM rather than create a blocking approval request. The server, not the client, must verify the applicable path and actual requirements. This supersedes the routine per-craft manual-approval expectation in prior C33 self-craft research; preserve historical tests and receipt evidence. Do not remove the approval gate until the replacement authoritative eligibility, action/time/location, payer/material, transaction/replay/rollback and notification tests pass and owner approves release.

**Not a publication change:** DM/admin authorization still governs publication of custom definitions and campaign content eligibility; an unpublished/unvalidated effect or recipe cannot become a craftable item just by bypassing approval. For exceptional/unresolved/manual-rule cases, fail closed or send for adjudication, not an automatic craft. Proposed design: durable non-blocking notification/receipt, explicit audited DM intervention, one output/notification per successful idempotent transaction, no notification-only permission bypass. Commissioned settlement, merchant/NPC control, precise shop opening/town-rest authority, interruption/time expenditure and notification presentation still require research. No change to world/town map behavior or hosted SQL authorized here.

**Next task:** verify refreshed head applicable CI/review and obtain owner approval before merging research-only #497. Next separately implement production-safe draft persistence lifecycle and scoped publication flow (including archive/deletion and campaign scope decisions when owner confirms). Later replace routine craft approval with validated automatic transaction plus notification, retaining old baseline and exceptional DM intervention. No hosted SQL, gameplay deployment or publication approved.

## 2027-01-01 — Creator persistence research after #496

#496 merged at `9cec554e413bf3616cae0e923c38da596efd29a3` after owner responded "proceed" to the conditional major/CI merge question. Exact candidate db9ab5af4a5cd8ade4b083d0b72608b1dcd2fb5f: ten applicable checks green, three expected skips, [actual creator Chromium](https://github.com/bob8675309/DNDNEXT/actions/runs/53170474839/job/164651206363), no Codex findings, merge tree equality. Main three checks succeeded, Vercel READY exact merge SHA. [Merge receipt](https://github.com/bob8675309/DNDNEXT/pull/496#issuecomment-8286441822).

Owner rulings today: any permanent signed-in (non-anonymous) user may create and save their own private spell/item/potion drafts. Only authorized DM/admin may publish; publishing is a distinct future permission and campaign-scope decision. Retain immutable revisions and restore by creating a copy as a new revision. No authorization for hosted SQL or publication granted.

Next candidate `creator/private-draft-store-research-20270101`: isolated PG17/GoTrue/PostgREST research, no application imports or migration. Reuse shared canonical JS contract and existing C33 revision encoding pattern. Server binds authenticated account and active session, private tables no client grants/RLS enabled, invoker wrappers with fixed private scoped helpers, immutable revision history, per-account lock and expected revision, exact request replay, conflicting request refusal, copy-as-new restore, bounded account list and history. Candidate test-only limits: 100 drafts, 100 revisions per draft, 256 KiB PG JSONB and 16 MiB account quota; conservative 200 KiB client wire cap. Future retention/deletion/quota UX and publication semantics still need design. Metadata indicates DnDWeb PG17 healthy, RLS-enabled spell catalog/effects and no creator storage table observed; no hosted SQL. 82 existing checked-in source blobs matched exact base; pure transport 3,111 draft/kind combinations green (Node 24.24.0). Signed disposable CI and review pending. [Persistence dossier](research/CREATOR_DRAFT_PERSISTENCE_2027-01-01.md).

**Next task:** verify signed research witnesses and CI/review at exact head. Hold major additive CI/DB research merge for explicit approval. After research acceptance, design production migration/release separately, with account erasure/retention, per-campaign publisher authorization, current grant verification and default-off browser save/reopen integration; no direct catalog import or gameplay execution.

## 2027-01-01 — #496 exact-source authoring browser receipt

Source candidate `7a9ef7a0c3e1b7d23ff3c2539b3cf1cd4de38efd`, base `6ad8170e8662e690d12df2dd59c4fe4af4f5d242`: [PR #496](https://github.com/bob8675309/DNDNEXT/pull/496). Exact-source [Chromium CI](https://github.com/bob8675309/DNDNEXT/actions/runs/53170237760/job/164650464763) PASS on Node 22.24.0: 3,111 round trips, 21,777 transitions, 1,656 operation/kind and 39 template/kind combinations, existing draft/preview checks, actual mounted admin/item probes, typed edits, dependency refusals, malformed input retention, undo, export/import, kind and non-admin isolation, original build payload equality, zero external requests. Temporary detached worktree cleanup passed. [Continuity job](https://github.com/bob8675309/DNDNEXT/actions/runs/53170237416/job/164650463823) failed because the previous heading was not date-first and the explicit next task label was absent. This append corrects the receipt, not the gate. No material files change in this closeout.

**Next task:** verify refreshed head and check/review statuses; hold for owner approval of the runtime and additive workflow before merge. No deployment or hosted SQL authority. After merge and post-main verification, research authenticated draft persistence/publication separately; do not execute authoring data.

## 2027-01-01 — Shared creator draft authoring candidate after #494

#494 merged at `6ad8170e8662e690d12df2dd59c4fe4af4f5d242` after conditional owner approval, 11 successful applicable checks, three expected skips, no Codex findings, validated tree equality, all three main checks successful and Vercel READY at the exact merge SHA. The signed/mounted job completed [here](https://github.com/bob8675309/DNDNEXT/actions/runs/53159034800) for #495 baseline repair; #494 merge evidence and its own check links are in the [PR receipt](https://github.com/bob8675309/DNDNEXT/pull/494#issuecomment-8286034512). Owner's Windows Chromium PASS was at acb6d305; original application sources remained unchanged during the baseline refresh.

Next candidate: `creator/shared-draft-editing-20270101`, based on the exact #494 merge. Extends the opt-in, local, non-executing spell/item/potion draft preview to authoring: blank drafts, typed common fields, all existing operation labels, advanced JSON, append/reorder/remove with source prerequisite guards, one-step undo, canonical draft export/reimport. 3,111 full draft round trips, 21,777 edit transitions, 1,656 operation/kind and 39 template/kind combinations passed in scratch Node 24.24.0; existing contract and preview tests passed. Actual mounted Chromium validation and exact-head CI/review pending. A separate additive exact-head browser workflow is proposed; major change and CI approval required before merge. No hosted SQL, publication, gameplay, maps, dependency/lockfile, feature-flag default or existing build/save behavior changed. See [authoring dossier](research/CREATOR_DRAFT_EDITING_2027-01-01.md).

Next gate: validate actual editors in exact-head browser, review diff and CI/Codex evidence, ask owner for merge. Then design explicit persistence and publication contract independently (identity, ACL, validation, provenance, rollback, idempotency, feature flags and live acceptance); do not treat a downloadable draft as executable or published.

## 2027-01-01 — Creator preview refreshed after verified baseline repair

#495 exact 4ebcf8b686ce236bd9e58d2722cf1212e6214a81 merged at 6220fea0f67fb7c10b00c6bda06d67de7e305a44 after owner agreed with conditional merge plan, seven successful applicable checks and three expected skips, Codex no findings; exact tree match. [CI job 164615151910](https://github.com/bob8675309/DNDNEXT/actions/runs/53159034800/job/164615151910) completed both isolated historical checks and all original signed and mounted stages, all ten commerce markers, scoped Inventory witnesses, and teardown. Branch protection API 403; no override. Main post-merge checks/deployment still being verified. [Receipt](https://github.com/bob8675309/DNDNEXT/pull/495#issuecomment-8284538791).

#494 old head acb6d305476553e1835d691c1150c29c623753dc held for inherited baseline failure. Owner Windows actual-component Chromium PASS and Codex no findings at that old head. Refresh by merging the exact repaired main into its own branch; only workflow, isolated fixture wrapper and these merged documentation receipts differ from the tested candidate. Retain the original #494 receipt verbatim below/at end of handoff and preserve every original source blob, including both editor components, shared adapter, tests, dependencies and default-OFF gate. Windows evidence is source-equivalent, not a new exact-head Windows run; new exact-head Actions and review required, with the independent signed tests in the repaired baseline. No production flag, hosted SQL, manual deployment, gameplay or publication authority. No runtime changes from the refresh itself.

Next action — verify exact refreshed #494 source parity, CI and Codex, then merge the default-OFF preview only if eligible under owner agreement. After main verification, build interactive shared effect-card editing with no persistence or execution.

## 2027-01-01 — Shared creator draft preview candidate

#493 head a3e140d1e550baa14e836c0f34a0adedf747879d merged at 3ddb0f3cab4bb39c9c99039e2d7170a2584a92a3 under standing low-risk authority, offline only. Owner Windows Node v22.24.0 Audit 18 standalone passed all suites and actual Chromium. Nine paths, no inherited edits, six applicable green checks and three expected skips, Codex no findings; main tree matched, three post-merge checks passed and Vercel READY at exact SHA. Branch protection inspection 403; no override. [Merge receipt](https://github.com/bob8675309/DNDNEXT/pull/493#issuecomment-8276665623). Standalone workshop milestone complete.

[Shared draft integration](research/CREATOR_DRAFT_INTEGRATION_2027-01-01.md) adds an opt-in, default-OFF local-file preview and versioned draft download on the actual spell admin and Build Magic Variant surfaces. Existing spell import RPC and variant staging/assignment remain unchanged. Draft data never executes or publishes; partial condition/light/reveal display projections use the original preview helper. Node v24.24.0 passed 3,111 full drafts, 10,728 prerequisite chains, 1,335 paths, 10,728 full-draft cards (60 partial projections), private 3,111 draft parity, old preview, original variant staging and workspace recovery regressions. Source-only candidate with a synthetic mounted Pages Router browser probe; cloud Chromium remains absent and app dependencies not installed. No hosted SQL, storage, inventory writes, production or CI configuration changes. The runtime-facing candidate requires explicit owner merge approval after browser evidence.

Next action — run the exact-head Windows isolated creator probe, inspect CI and Codex; hold the candidate for approval. Then extend the shared editor from preview to editable draft cards (without publishing), using actual existing admin interfaces.

## 2027-01-01 — Canonical inventory CI historical-source isolation (candidate)

PR #494 exact acb6d305476553e1835d691c1150c29c623753dc passed owner Windows Node v22.24.0 actual mounted spell admin / Magic Variant Builder synthetic probe, including 3,111 drafts, 10,728 chains, 1,335 paths, item/potion parity, wrong kind and non-admin isolation, original build payload, no external requests. Ten successful exact-head checks including variant-base, default-application and disposable-real-auth, three expected skips; Codex no findings. The one failing stage4-and-mounted job 164467183060 is inherited: base 3ddb0f3cab4bb39c9c99039e2d7170a2584a92a3 and PR have identical live CraftingWorkspace blob 34c929b2503472c0de20443445531630756f4c84 and checked-in preparer blob 95eceeca9566a25152ffc871e5e404b1bb34af5d. Historical archive e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba already preserved by earlier workshop work (prior commit 393ab308ce7066e8bf336d3cb1e334afcd44d647 for recipe recovery, existing shared-scope isolation). See [owner receipt](https://github.com/bob8675309/DNDNEXT/pull/494#issuecomment-8284281357). #494 remains held; no source edits to the tested head.

Independent main-based CI repair candidate: run the unchanged checked-in shared-scope preparer in a temporary detached worktree at the exact current head with only the immutable archived CraftingWorkspace copied into that tree. Verify all original pins and derive both runner sources. For --commerce, carry only the generated script into the unchanged actual application checkout; the original signed/browser runner still rechecks its own pin set there. No replacement of the application CraftingWorkspace, no modified historical assertions, and no skipped acceptance stage. Local Node v24.24.0 exact-byte partial fixture reproduced the original fingerprint RED and passed both isolated --check and --commerce derivations, original two Node test suites, unchanged successor fingerprint, syntax and teardown. Negative tests rejected non-CI, wrong mode, changed archive, preexisting output, dirty successor and independently drifted authority source (including cleanup on failure). This is not full signed DB or mounted commerce acceptance; exact-head Actions is required. No production SQL, configuration, application source, paid work or merge. CI workflow changes require explicit owner approval.

Next action — validate the independent CI repair on exact head, confirm all signed/mounted markers and no review findings, request owner authorization to merge. Refresh #494 against the repaired main and repeat the gates before separately authorized merge; then shared card editing.

## 2027-01-01 — Explicit workspace source recovery

#492 head 1802dcb826ced420ce61a58436c1a262a8733d00 merged at 66ec0f6538ae7a37e39422d584d1752f53049a51 under standing low-risk authority. Owner Windows Node v22.24.0 Audit 17 standalone passed all checks including Chromium. Eight files, no inherited edits, six successful exact-head checks and three expected skips; Codex found no issues. Main tree matched; three main checks passed and Vercel READY at exact SHA. Protection inspection 403; no override used. [Merge receipt](https://github.com/bob8675309/DNDNEXT/pull/492#issuecomment-8275290475).

[Audit 18](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#explicit-workspace-recovery) inspects changed card snapshots and offers explicit custom recovery for every card from an affected source. No position remapping or automatic adoption of new definitions. Keeps customized effect, cost, timing, assignment, related scenario positions, original snapshot and material switches. Keep original saves. Node v24.24.0: 3,111 migration drafts plus source/invalid-input cases, 3,111 workspace and 3,111 legacy round trips, all previous Node checks and synthetic build passed. Private rebuild kept the 1,037 keys and 8,779 annotations; embedded migration parity passed 3,111 drafts. Cloud Playwright launch failed because its Chromium binary is missing; owner Windows Audit 18 browser evidence required. No live gameplay, hosted SQL, production configuration, CI or private source disclosure. Revert isolated PR for rollback.

Next action — hold for Windows Audit 18 Chromium evidence, review exact head and CI, then merge if eligible. Pivot from standalone workshop to [creator integration](CREATOR_ROADMAP.md#creator-integration-after-workshop). First bounded task is the non-executing shared draft contract adapter and existing-editor preview parity. No runtime release until separately approved.

## 2026-12-31 — Portable workshop saves

#491 head f5788e7cf778347050be7740fb80f174a037f430 merged at 5a1734b995a1d2753c5abef3439c728601d90efc under standing low-risk authority for offline tools. Owner Windows Node v22.24.0 confirmed Audit 16 standalone Chromium previews and exports. Eight files, no inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Codex found no issues and Vercel reported successful deployment. Protection inspection returned 403. No override used.

[Audit 17](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#portable-workshop-saves) adds versioned saves, named scenario recovery and earlier draft imports. Node workspace, stages, simulation, shared costs, terms, assignment, resource, dice, vitality, goods, slot, transfer, workshop, material and synthetic build checks passed. Offline only. No hosted storage, gameplay, SQL or CI changes. Revert the isolated PR for rollback.

Next action — hold for Windows Audit 17 Chromium evidence. Recheck exact head and CI before merge. Then assess intentional migration of saves when source definitions change. Never silently remap by card position.

## 2026-12-31 — Reusable workshop scenarios

#490 head bf75de6393877021065a57609c64da2e9f63a959 merged at 7c32306331793f64f7c64f8f419a043eb7471cc4 under standing low-risk authority for offline tools. Owner Windows Node v22.24.0 confirmed Audit 15 standalone Chromium previews and exports. Eight files, no inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Codex found no issues and Vercel reported successful deployment. Protection inspection returned 403. No override used.

[Audit 16](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#reusable-workshop-scenarios) adds named scenarios, queue editing and shared use across payment phases. Node stages, simulator, shared costs, terms, assignment, resource, dice, vitality, goods, slot, transfer, workshop, material and synthetic build tests passed. Offline only, no live gameplay, database or CI changes. Revert the isolated PR for rollback.

Next action — hold for Windows Audit 16 Chromium evidence. Recheck head and CI before merging. Then review draft round-trip and scenario portability with validation against changed source cards.

## 2026-12-31 — Staged activation and synthetic balances

#489 head 0b568318b06084bab285773968bb9d7db097e4fe merged at 3725ec70e094038c584d58ebcbb91ad17220426a under standing low-risk authority for offline tools. Owner Windows Node v22.24.0 confirmed exact Audit 14 standalone Chromium previews and exports after a missing-script error from the ZIP launcher. Prefer the standalone launcher. Eight files, no inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Codex found no issues and Vercel reported successful deployment. Protection inspection returned 403. No override used.

[Audit 15](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#staged-activation-and-synthetic-balances) adds payment phases, balances, restoration and queued activations. Node stages, simulator, shared costs, terms, assignment, resource, dice, vitality, goods, slot, transfer, workshop, material and synthetic build tests passed. Offline only, no live gameplay, database or CI changes. Revert the isolated PR for rollback.

Next action — hold for Windows Audit 15 Chromium evidence. Recheck head and CI before merging. Then review scenario reuse and linking several payment phases to a single usage event.

## 2026-12-31 — Offline activation simulator

#488 head 3b0fbd1bed2b26a4624b1fa40824c0efc678d68d merged at cd19f8222708de7618ba5aea0bd75c80c48647ac under standing low-risk authority for offline tools. Owner Windows Node v22.24.0 confirmed Audit 13 Chromium previews and exports. Eight files, no inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Codex found no issues and Vercel reported successful deployment. Protection inspection returned 403. No override used.

[Audit 14](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#offline-activation-simulator) adds selectable activations, scaled spending, limits, recharge, reset and undo. Node simulator, shared costs, terms, assignment, resource, dice, vitality, goods, slot, transfer, workshop, material and synthetic build tests passed. Offline only, no billing, live gameplay, database or CI changes. Revert the isolated PR for rollback.

Next action — hold for Windows Audit 14 Chromium evidence. Recheck head and CI before merging. Then investigate timing-specific activation phases and optional synthetic starting balances for non-pool costs.

## 2026-12-31 — Shared costs and linked limits

#487 head 0ec57b6e0f3426c3aa61f07690a6e1407fc2afb8 merged at 2b3474843984fb4fb724dce7b1a586b1ef4a2bf6 under standing low-risk authority for offline tools. Owner Windows Node v22.24.0 confirmed Audit 12 Chromium previews and exports. Eight files, no inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Codex found no issues and Vercel reported successful deployment. Protection inspection returned 403. No override used.

[Audit 13](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#shared-costs-and-linked-limits) combines multiple costs, shared payments, pools, linked limits and base totals. Node shared costs, terms, assignment, resource, dice, vitality, goods, slot, transfer, workshop, material and synthetic build tests passed. Offline only, no billing, runtime, database or CI changes. Revert the isolated PR for rollback.

Next action — hold for Windows Audit 13 Chromium evidence. Recheck head and CI before merging. Then add selectable activation scenarios, scaling inputs and simulated use and reset events without touching live balances.

## 2026-12-31 — Workshop resource terms

#486 head 1498b88c5be627bffc70266a16c917ac994c2598 merged at d4262de42603f8c38beb20763003d94f5f376f72 under standing low-risk authority for offline tools. Owner Windows Node v22.24.0 confirmed Audit 11 Chromium previews and exports. Eight files, no inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Codex found no issues and Vercel reported successful deployment. Protection inspection returned 403. No override used.

[Audit 12](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#workshop-resource-terms) combines optional cost, units, scaling, caps, consent and usage limits. Node terms, assignment, resource, dice, vitality, goods, slot, transfer, workshop, material and synthetic build tests passed. Offline only, no billing, runtime, database or CI changes. Revert the isolated PR for rollback.

Next action — hold for Windows Audit 12 Chromium evidence. Recheck head and CI before merging. Then review multi-resource effects and shared usage pools before expanding single-cost drafts.

## 2026-12-31 — Optional effect assignments

#485 head f7f1b0736c079f64be16150fde3ee8e82b9e0787 merged at d61d78ac8f01c031facd453990c46a7665c17734 under standing low-risk authority for offline tools. Owner Windows Node v22.24.0 confirmed Audit 10 Chromium previews and exports. Eight files, no inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Codex found no issues and Vercel reported successful deployment. Protection inspection returned 403. No override used.

[Audit 11](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#optional-effect-assignments) adds per-card payer, recipient, timing and advisory validation. Node assignment, resource, dice, vitality, goods, slot, transfer, workshop, material and synthetic build tests passed. Offline only, no billing, runtime, database or CI changes. Revert the isolated PR for rollback.

Next action — hold for Windows Audit 11 Chromium evidence. Recheck head and CI before merging. Then address cost amounts, units and scaling alongside explicit consent and per-use limits in offline drafts.

## 2026-12-31 — Combined workshop resource guidance

#484 head 84cf23406b0ba455c28d0762d10a95acda24f260 merged at d7220f875832195437afa64fb43b431c9ceada88 under standing low-risk authority for offline tools. Owner Windows Node v22.24.0 confirmed Audit 9 Chromium previews and exports. Seven files, no inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed and Vercel reported successful deployment. Protection inspection returned 403. No override used.

[Audit 10](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#combined-workshop-resource-guidance) groups related work per owner request. Node resource, dice, vitality, goods, slot, transfer, workshop, material and synthetic build tests passed. Offline only, no automatic charges, runtime, database or CI changes. Revert the isolated PR for rollback.

Next action — hold for Windows Audit 10 Chromium evidence before merge. Verify exact head and checks. Next combined batch should address configurable payer and recipient choices together with cost timing and draft validation.

## 2026-12-31 — Workshop dice guidance

#483 head 4f2ec0d72fec0ee10a927226cf80019c43e0aef4 merged at 513358c6107a2a508664c389e9120b6897d7d9b0 under standing low-risk authority for offline checks. Five files, zero inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Vercel reported deployment complete and Codex review completed without findings. Branch protection inspection was unavailable (403), no override.

[Audit 9](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#workshop-dice-guidance) shows review messages and exports advisory diceReview alongside dependencyWarnings. Node dice, vitality, goods, slot, transfer, workshop, material and synthetic build checks passed. Embedded comparison passed 10,728 cases. Offline only, no automatic payments, runtime, database or CI changes. Revert the isolated PR for rollback.

Next action — hold for owner Windows Audit 9 Chromium evidence before merge. Recheck exact head and CI, then extend review to non-reservation Hit Dice costs.

## 2026-12-31 — Reserved dice and partial copies

#482 head dd51a140c9a622a423555fd785cf4b23aec6af11 merged at 3ddc4e22696b1b4519804e600b262809e203caba under standing low-risk authority for offline checks. Five files, zero inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Vercel reported deployment complete and Codex review completed without findings.

[Dice chain review](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#dice-chain-review) tested 180 chain copies and 44 full drafts. Node dice, vitality, goods, slot, transfer, workshop, material and synthetic build tests passed. Isolated offline inspection and tests only. No UI, workflow, database or runtime changes. Revert the isolated PR for rollback.

Next action — design workshop guidance for partial copies and repeated reservations, preserving intentional independent casts. Keep browser validation for interaction changes.

## 2026-12-31 — Vitality transfer review

#481 head 7d73e78f209e7f4af5de0215ab0e905a0e5431fa merged at d160d22e600a64eaa263c21bd4c8f8d5865b9041 under standing low-risk authority for offline checks. Five files, zero inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Vercel reported deployment complete and Codex review completed without findings.

[Vitality review](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#vitality-transfer-review) covers 93 cards and 186 item and potion transfers. Node vitality, goods, slot, transfer, workshop, material and synthetic build tests passed. Offline report and tests only. No UI, CI, database or runtime change. Revert the isolated PR to roll back.

Next action — trace dependencies between reserved dice and later effects on copied paths, including individual cards. Flag missing inputs before considering automatic resource mapping.

## 2026-12-31 — Offline goods and consumption review

#480 head 6407ad3823881ac01deea38b36b2d164b4d90d65 merged at 396e437e841e6c12b80586e498c3108d084425a7 under standing low-risk authority for offline checks. Five files, zero inherited edits, six successful checks and three expected skips. Main tree matched, three main checks passed, Vercel reported successful deployment and Codex review completed without findings.

[Goods review](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#goods-and-consumption) covers 27 flagged cards and 54 item and potion transfers. Node goods, slot, transfer, workshop, material policy and synthetic build tests passed. Offline reports and tests only, no UI, workflow, database or runtime change. Revert the isolated PR for rollback.

Next action — inspect the 68 vitality matches, separating voluntary Hit Dice, target dice and damage or sacrifice from scaling and temporary HP. Keep billing disabled.

## 2026-12-31 — Windows material checks passed and slot payments reviewed

Owner Windows Node v22.24.0 PASS for Audit 8 including Chromium previews and exports, material policy, 10,116 transfers, 24,246 blocks, 1,037 keys and 445 paths. Synthetic build runs before the separate browser step. #479 head 1739e5007f12b3f33617e59f2b199d3ffc1ebf58 merged at dc060623dc0177385188b19ade0d08efc5a064a2 under standing low-risk authority for isolated offline tooling. Eleven files, zero inherited changes, six successful checks, three expected skips. Branch protection inspection returned 403. No override used. Main tree matched, three main checks passed and Vercel reported deployment completed. The offline switches have no live casting or campaign authority.

[Slot payment review](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#slot-payment-review) covers 49 cards including all 12 expiry overlaps. Offline audit and regression fixtures only. Node slot, material, transfer, draft and synthetic build checks passed. No UI, CI, runtime, private source, SQL or deployment change. Revert the isolated PR to roll back.

Next action — inspect the 27 goods candidates for initial materials versus later consumption, beginning with both Forbiddance and Cordon of Arrows editions. Preserve timing and payer on transfer and leave automatic charges disabled.

## 2026-12-31 — Material switches and payment review

#478 head f306d661690102176fe38c7f8076e0e97080d555 merged at 61928c24123dbfc5939997d5a8ae527bbd332074. Six applicable checks passed, three skipped. Three main checks passed and Vercel was READY.

Owner decision — keep verbal and somatic requirements. Default to waiving unpriced materials and those worth up to and including 100 GP. Independently require materials worth more than 100 GP by default. [Audit 8](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#material-switches-and-payment-review--audit-8) implements session preferences and preview-only spell JSON in the offline workshop. Campaign storage and enforcement remain future work. No inventory changes, gameplay activation, hosted writes or CI changes.

Node material, transfer, workshop and synthetic build tests passed. Private verification preserved all 1,037 records under four settings combinations. Local Playwright lacks its Chromium executable. Hold merge for Windows Chromium interaction and export evidence on this head. Roll back by reverting the offline package.

Next action — run the matching portable workshop test, verify CI and review the diff. Separate explicit slot payments from scaling, starting with the 12 cards matching slot and expiry. Inspect deferred consumption and repeat casts before any item or potion conversion.

## 2026-12-31 — Offline material and transfer fidelity

#477 head b7f01045436961c089bd6a2accabb7ea88b0c82f merged at 73fcd53cca6947c20cf964d01bfda372dc1f3fef. Six applicable PR checks passed, three expected skips. Verified six files, no inherited changes, identical main tree, three successful main jobs and Vercel READY. Branch protection details returned 403. No override used.

[Audit 7](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#material-and-transfer-fidelity--audit-7) recovered 174 material review flags and the modern Hunter's Mark retarget restriction. All 1,037 keys matched catalogue targeting and duration fields. Draft, transfer and synthetic build checks passed. No browser template or interaction changes. Chromium executable absent here. Prior owner evidence covers #475 and #476 only. Routine offline tooling, reversible by reverting the package. No hosted writes, runtime or CI changes.

Next action — inspect embedded payment and expiry requirements together. Separate action costs, Hit Dice and secondary slot payments before proposing any automatic conversion. Never charge from the material tag.

## 2026-12-31 — Browser holds cleared and transfer baseline verified

Owner Windows PASS on Node v22.24.0 for both exact heads including Chromium previews and exports. The fixture-only step intentionally skipped the browser. A separate browser invocation succeeded on each. These receipts supersede the audit 5 and 6 holds.

| PR | Tested head | Main merge | Files |
| --- | --- | --- | ---: |
| #475 | 4f758e4ca7fe962224c8dbccc3ffbc9ee1adc02e | 3bda50f4832341fb3684ae4dbf497f2d99f56c4a | 14 |
| #476 | ef23fb44e969353dea43a621f0b767a91e0fa0bb | d584e1de89f0c1570986830e0c7a4e4ac2c24fc4 | 23 |

Merged in order under standing routine authorization. Scope was offline templates, examples, tests and documentation. Each main tree matched its tested head. Six applicable PR jobs passed per head plus successful inventory and continuity reruns. Two event self-tests and the disabled Supabase preview skipped on the initial PR runs. Retargeted #476 to main after #475. All 23 files matched the intended comparison and inherited count fell from four to zero. Three main jobs passed per merge and Vercel reported READY for both matching commits. The protection detail endpoint returned 403. No overrides, live rules, hosted writes or manual deployments. If both need rollback, revert #476 first and #475 second.

The offline transfer baseline covers 1,037 keys, 10,116 item and potion transfers and 24,246 block occurrences across whole drafts, chains and paths. Local draft and fixture checks passed. No live activation or semantic certification.

Next action — check source fidelity for unflagged templates, especially embedded casting costs, target roles and effect expiry before item or potion integration. Keep the 13 manual decisions visible.

## 2026-12-31 — Offline workshop rule audit 6

Stacked on #475 at 4f758e4ca7fe962224c8dbccc3ffbc9ee1adc02e. Main remains 53407c7956048e286bdb641a50cb12de4728d529. Parent had six applicable passes and three skips. The browser gate is open. Do not merge into the parent or bypass it. Collect separate Chromium results for both heads, merge #475 only after all gates, then retarget this branch to main and verify the new comparison and checks.

[Rule decisions](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#rule-decisions--audit-6) covers 26 changed offline templates. No text markers remain. Thirteen decisions are explicitly tracked. Draft and synthetic checks passed. The private comparison preserves 1,011 other plans and 8,779 annotations. Cloud Chromium launch failed before page load. Isolated tooling only, rollback by reverting this package together. No SQL writes, UI template, gameplay, maps or deployment changes.

Next action — verify both browser results and PR boundaries. Then sample unflagged templates for fidelity and safe transfer into item and potion drafts. Zero text markers does not establish full functional acceptance.

## 2026-12-31 — Offline workshop rule audit 5

#474 head c8f205c336132910b2a5a3f9e393d1c31b318cb6 merged at 53407c7956048e286bdb641a50cb12de4728d529. Verified tested tree and 14-file boundary. Six applicable checks passed, two event self-tests and Supabase preview skipped. Three main checks passed and Vercel was ready. Detailed protection access returned 403. No bypass used.

[Owner rulings and staged curses](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#owner-rulings-and-staged-curses--audit-5) updates 16 offline source keys. Draft checks and synthetic build passed. Private comparison preserved 1,021 other plans and 8,779 annotations. The offline cumulative-save preview now begins at one failure without a ruling dropdown for these three records. Cloud Chromium executable absent. Obtain updated portable browser evidence before merging under the low-risk policy. Revert this package together. No live gameplay, database, UI template or CI changes.

Next action — verify Chromium against this head, then inspect 12 rule clarification keys. The audit branch has 26 flagged records, 20 with direct fields.

## 2026-12-31 — Offline workshop rule audit 4

#473 head 0e46cad1d4efa12db7277e4cac9603c50852f476 merged at 2ccf5e507306b31e22e917463ce4dc3aac0ae21e. The tested tree and eight-file boundary matched. Six applicable checks passed, two event self-tests and Supabase preview skipped. Three main checks passed and Vercel was ready. Detailed protection access returned 403. No bypass used.

[Timing audit](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#timing-and-lifecycle--audit-4) examined all 12 timing records and resolved five flags. Seven remain pending. Draft checks and synthetic build passed. Private comparison preserved 1,025 other plans and 8,779 annotations. Cloud Playwright lacked Chromium. Offline maintenance only, reversible by reverting the package. No browser UI, live rules, database or CI changes.

Next action — incorporate any confirmed timing decisions and check the ten curse stage records. The queue has 42 records, including 33 direct fields.

## 2026-12-31 — Offline workshop rule audit 3

#472 head 0763952ae36492398103a01f95a5819a28bb05c5 merged at 521c593f77c5bbe216d6665c26edddb4e9b01f0e. Verified the tested tree and nine-file boundary. Six applicable checks passed, two event self-tests and Supabase preview skipped. Three main checks passed and Vercel was ready. Branch protection details returned 403. No bypass used.

[Revival audit](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#revival-eligibility--audit-3) covers ten source keys. Offline templates and tests distinguish consent, timing, body availability and edition rules. Legacy Revivify remains flagged pending general-rule verification. Draft tests and synthetic build passed. Private comparison preserved 1,027 other plans and 8,779 annotations. Cloud Chromium binary absent. Routine offline maintenance only. Revert the package together. No runtime or database changes.

Next action — check the 12 timing and lifecycle records, beginning with both Flesh to Stone and True Polymorph editions. The queue has 47 flagged records, including 38 with direct review fields.

## 2026-12-31 — Offline workshop rule audit 2

#471 head c1af846dfdf97b9f95413f6d4b06f873a8a2f3b6 merged at 96bd27b0ae92f63dfb103ed8e08574fc7c2130f5. The main tree matched the tested tree. Six applicable checks passed, two event self-tests and Supabase preview skipped, three main checks passed and Vercel was ready. The earlier continuity failure was corrected in the log. Branch protection details returned 403. No bypass used.

[Feedback and stacking](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#feedback-and-stacking--audit-2) covers seven source keys. Owner chose one temporary HP offer per Circle of Scarlet cast and repeat Shroud Blood offers on distinct losses with an available reaction. Draft tests and synthetic build passed. Private comparison preserved 1,030 other plans and 8,779 annotations. Cloud browser executable absent. Owner browser result still applies to #470. Routine offline maintenance only, reversible by reverting the package. No live or database changes.

Next action — verify the ten revival eligibility records by edition, starting with consent, time limits and body requirements. There are 56 flagged records, including 38 with direct review fields.

## 2026-12-31 — Offline workshop rule audit 1

#470 head 45b0af46f38dbc57436cfffe8133926fecbceae6 merged at 307b6bf20526227891100498bd296406e8be1e3f. Six checks passed and three were inapplicable (two event filters and disabled Supabase preview). Three main checks passed and Vercel was ready. Owner confirmed Chromium previews and exports on the portable 1,037-key build with Node 22.24.0.

[Rule audit](research/WORKSHOP_RULE_AUDIT_2026-12-31.md) covers 25 changed templates and 1,012 preserved plans. Draft and fixture checks passed, including 3,111 full exports, 10,728 chains and 1,335 path exports in the private rebuild. No new Chromium run. Routine offline maintenance only. Revert the package together to roll back. No runtime, database or gameplay changes. Next review the seven feedback and stacking records before any integration.

## 2026-12-31 — All catalogue keys mapped to offline draft plans

Standing routine approval covered #469 at e171f3c2f45ade780e11ef7d5cab27d656724b22. Main 8d452ba828b32fc7919f74db8531f132293dc6e3 matched its tested tree. Six applicable checks passed, three skipped. Three main checks passed and Vercel was ready.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 46 plans and 44 paths. All 1,037 keys matched a fresh read-only catalogue inventory. Node tests, synthetic build and draft comparisons passed. The Windows screenshot shows a missing script before browser startup. Cloud Chromium still absent. See [workstation check](LOCAL_WINDOWS_DEVELOPMENT.md#offline-workshop-browser-check). Revert the isolated offline records and tests together. No UI code, live gameplay, SQL writes, CI or map changes.

Next action — audit rule fidelity beginning with 62 sources carrying explicit review fields. Confirm browser behavior with the portable synthetic test. Coverage measures draft presence only.

## 2026-12-31 — Mind, perception and final XPHB base plans

Standing routine approval covered #468 at 74f14c2bf1349d44cd9766fafa485da1cef76759. Main 7d57476857d0ecdf62e5411fa240140fb8e08045 matched the tested tree. Six applicable checks passed, three skipped. Three main checks passed and Vercel was ready.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 51 offline plans and 42 paths. All 391 XPHB keys now have base plans. Node suite, synthetic build, preservation and JSON checks passed. Cloud Chromium executable missing, official installer blocked. See [workstation check](LOCAL_WINDOWS_DEVELOPMENT.md#offline-workshop-browser-check). Revert the batch together. No UI code, gameplay integration, hosted writes or CI changes.

Next action — complete the 46 remaining supplement records, then audit incomplete rule data and review draft fidelity before integration.

## 2026-12-30 — Portals, travel, shelters and wards

Standing routine approval covered #467 at 087b55c492ef4c528398303237fcf42a25897eb9. Main 6e5e6aee34957266d88d94f9527ad6cb954f8f57 matched the tested tree. Six applicable checks passed, three skipped. Three main checks passed and Vercel was ready.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 43 offline plans and 74 paths. Node suite, synthetic build, prior plan comparison and JSON export checks passed. Chromium unavailable for browser testing. Revert this batch together. No UI code, map or gameplay changes, SQL writes or CI changes.

Next action — review mind control, memory, perception and illusions among 97 remaining records. Prioritize the remaining 14 XPHB entries. Keep probability units and cross-spell precedence under review.

## 2026-12-30 — Magical weapons, remote manipulation and persistent objects

Routine #466 at dcd6dce1c69450a5e8cada0971d7af8d7468301a merged to f051cdcd49388f3f97f8f6e5ee80d55a6f19fc42. Correcting the PR headings cleared the inventory failure. Six applicable checks passed and three skipped. Main matched the validated tree, three checks passed and Vercel was ready.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 45 plans and 44 paths in offline definitions, registry, tests and records only. Node, synthetic build and private comparison passed. Browser binaries unavailable. Revert this incremental batch together. No UI changes, gameplay integration, SQL writes, maps or CI changes.

Next action — review portals, teleportation, planar travel, extradimensional shelters and wards among 140 remaining source records. Check the missing probability unit for Secret Chest before any automation.

## 2026-12-30 — Companion and summon control

Standing routine approval covered #465 at 0385d05778e0b64750b14cd8511d4095abd38532. Six checks passed and three skipped. Main 41260e103f3650893020b88b81c9c45b55150676 matched its tree. Three main checks passed and Vercel was ready.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 43 source plans and 31 paths. Offline definitions, tests and records only. Revert the batch together. Node suite, synthetic build and private snapshot comparison passed. Browser launch blocked by missing Chromium. No gameplay activation, hosted writes or CI changes.

Next action — review magical hands, weapons, remote manipulation and persistent objects among the 185 outstanding sources. Keep missing lesser demon roll bands under review.

## 2026-12-30 — Weather, water and multi-round hazards

Standing approval covered routine PR #464 at 5698c4612e6ace11c07a273eb3dcc9ff5c72c040. Six checks passed and three skipped. Main 9faef1234549d722887d7ab5372bcc88df6cc8f1 matched its tree. Three main checks and Vercel succeeded.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 54 plans. Routine scope covers offline cards, registry, tests and evidence only. No new UI, live combat, maps, database, CI or production configuration changes. Revert this incremental batch together. Node and synthetic fixture tests passed. Chromium unavailable for browser acceptance.

Next action — continue the 228 remaining entries, starting with summoning, companion command limits and concentration loss. Verify circle costs and unresolved weather units before runtime use.

## 2026-12-30 — Barriers, terrain and material constraints

Routine PR #463 at e7070b07fc464af7189cf67bd5cecaae0489ac31 merged under standing approval. Six checks passed and three skipped. Main d32fe203f4be5ee42538466743b20d1e0e92769b had the identical tree. Three main checks and Vercel succeeded.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 63 plans for 755 total. Routine offline data, registry, tests and evidence only. No runtime, map, crafting, UI, database or CI changes. Revert the incremental files together. Node and synthetic build passed. Real browser acceptance blocked by missing Chromium.

Next action — continue the remaining 282 keys with weather, water, multi-round hazards and other environmental effects. Keep placement, control and collision separate from drafting.

## 2026-12-30 — Sensory effects, communication and divination

Standing approval covered routine PR #462 at eea2d38de52fcb36145c8a91d41baeb1225b4846. Six checks passed, three skipped. Main aa44b055331baebb93df4def038af0f9b9768ccc matched its tree. Three main checks and Vercel succeeded.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 84 source plans. Routine scope under the owner's standing approval covers offline data, registry, tests and evidence only. No permission, visual, runtime, CI or database changes. Revert the incremental batch together. 692 plans, 113 paths. Node and synthetic build checks passed. Chromium executable missing, no browser acceptance.

Next action — continue 345 unplanned keys, starting with barriers, concealment and environmental control. Preserve uncertain probability units for review.

## 2026-12-30 — Conditional damage, movement and merge authorization

Owner approved #461 at 270eeaa2c2693d9cdc90052757fe01de16f7959c. Six checks passed and three skipped. Merged at 890e9e80e0b4e8343f92b030f4cd50e521a72189 with identical tree. Three main checks and Vercel succeeded.

Owner grants standing approval for future non-major merges. Follow [merge review](LOW_RISK_MERGE_POLICY.md). Retain explicit review for major changes and all existing holds. This incremental batch qualifies as routine because only offline draft data, its registry, tests and handoff documents change. No visual, production, map, gameplay, CI or database changes. Revert this batch together if necessary.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) now contains 608 plans. Node tests, synthetic build and simulated DOM passed. Browser acceptance remains pending. Next action — review 429 remaining keys, starting with detection, communication and divination.

## 2026-12-30 — Staged curses and delayed effects

Owner approved #460 at 1447f31fbe1603de922ed4331fba22713c816f60. Six checks passed and three skipped. Merged at b9914d66a66c8ae261d944f730b95e8281df6491 with identical tree. All three main checks and Vercel ultimately succeeded.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 53 plans and 30 choices. 531 of 1,037 keys have plans. Node tests, synthetic browser fixture build and simulated DOM passed. Browser launch blocked by missing Chromium executable. No Windows run, hosted writes or gameplay changes.

Next action — run the external Playwright test and review curse progression rules before automation. Continue 506 unplanned keys, including concentration, movement and conditional damage. This branch needs separate merge approval.

## 2026-12-30 — Revival, healing and wards

Owner approved #459 at 858a2beab6ef69ac8d882574889cb338b1f93a4c. Six checks passed and three skipped. Merged at d9cfa8190697268a27b5abed61c0e808d08c45a8 with identical tree. Three main checks and Vercel succeeded.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) adds 48 plans and eight healing previews. All previous 430 plans unchanged. 478 of 1,037 source keys now have plans. Node tests passed and simulated DOM exercised 3,111 drafts and 1,730 chains. No browser acceptance, hosted writes or gameplay activation.

Next action — verify cumulative saves and healing in a browser. Continue the 559 remaining keys including death-triggered and delayed effects. Separate approval required for this branch.

## 2026-12-30 — Cumulative saves and recovery choices

Owner approved #457 at a999aeca31b002284faf3204cb154a144d99d8b5 and #458 at 412e83825d7832a6b91f2071e02478c6f598c063. Merged to main at 8c7626ae1ce1e2eaea5ff9ad138ab829ae5dc7a4 and 08f512e36c6c001553b9e3a31abd0327c4f7cc17 respectively. Each merge matched its reviewed tree. Each PR had twelve passes and nine skips including reruns. Three main checks and Vercel succeeded for each.

[Workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) now has 430 plans, 1,607 cards and 50 paths. Node tests passed. A Node DOM harness tested 3,111 drafts and 1,607 chains against the previous private catalog snapshot with refreshed plans. Chromium unavailable after workspace reset. No hosted writes or runtime activation.

Next action — verify cumulative saves in a browser, review cure and immunity exceptions and continue the 607 remaining keys. Separate merge approval required.

## 2026-12-30 — Conditions and recovery preview

Owner approved #456 at c4f2a5ac633860b1bb077135aa14ffca03f3841b. Merged with identical tree at 12bebcc89d31a7a8ac156b0bf42fe49aadaec5af after six checks passed and three skipped. Three main checks and Vercel succeeded. Retargeted #457 to main with the same eleven file hashes. Ready for review at a999aeca31b002284faf3204cb154a144d99d8b5, twelve checks passed and nine skipped including repeated runs. This branch depends on #457. Keep both merges separately approval-gated and recheck live refs before retargeting.

[Workshop record](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) — 99 additional plans. Now 400 of 1,037 keys (239 slugs, 169 XPHB), 1,496 cards, 63 recovery previews and 637 keys without plans. Approved read-only catalog fields only. Offline tests passed. No private catalog or runtime changes.

Next action — cover staged saves, cumulative outcomes, immunity windows and cures. Keep ambiguous source details unresolved pending review. Preserve independent testing for both creators.

## 2026-12-30 — Area timing and environmental effects

Based on open #456 at c4f2a5ac633860b1bb077135aa14ffca03f3841b with six checks passed and three skipped. Main observed at 69f0a67ce341e62da6afee31c1848a6d1f4f8534. This follow-up depends on #456. Confirm both live refs and separate approvals before merging. Integrate #456 first, then target main and validate the remaining diff.

[Workshop record](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) — 81 additional plans, 301 of 1,037 source keys (188 slugs, 121 XPHB), 1,126 cards, 72 records with timing previews, 736 keys without plans. Verified using approved read-only spells_catalog fields. Offline Node tests and Chromium passed. No private catalog committed or gameplay changes.

Next action — review ongoing conditions, repeated saves, granted escape actions and source-specific cleanup. Carry timing examples into editor tests. Preserve the distinction between timing review and combat resolution.

## 2026-12-30 — Transformation paths and equipment effects

Owner approved #455 at 88ef69254d87a97aa45bfeab4e4887c94b25d470. Merged with identical tree at 69f0a67ce341e62da6afee31c1848a6d1f4f8534 after six successful checks and three skips. Three main checks passed and Vercel status succeeded.

[Workshop record](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) — 94 additional base plans. Now 220 of 1,037 source keys (141 slugs, 83 XPHB), 742 cards, 22 selectable paths, 817 keys without plans. Owner-authorized read-only catalog verification only. Node and Chromium covered all 3,111 draft combinations and 742 card chains. Private data and generated workshop remain outside Git. No gameplay activation.

Next action — cover recurring zones, entry and turn boundaries, including damage, terrain, obscurity and safe removal. Keep reviewing edition differences and validating the shared effects before integrating the editors. Separate owner approval required for merge.

## 2026-12-30 — Linked effects and authoring dependencies

Owner approved #454 at dc7b337429b6bc934d961a2cea23a53c0ea086c7. Merged with identical tree at 43e6111c7aeb1a25295b12a615482794edd8c675 after eight successful checks and five skips. Three main checks passed and Vercel status succeeded.

[Workshop record](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) — 78 additional base plans. Now 126 of 1,037 source keys (59 XPHB), 404 cards, 911 keys without plans. Rechecked with owner-authorized read-only spells_catalog fields. No data export committed. Local Node tests and headless Chromium checked all 3,111 draft combinations and 404 card chains. Draft-only, no gameplay changes.

Next action — continue source-specific plans for transformation, pool replacement and reversion. Preserve alternate printings. Verify dependencies after customization and keep unresolved source gaps visible. Separate owner approval required for merge.

## 2026-12-30 — Full catalog analysis and offline effect workshop

Owner clarified the priority after the initial #454 screen at e3677f16f4ce5fc8bc5f9716bf39fc5906b7f6ce. Continue breaking down the entire catalog into editable spell, potion and item effects before resuming crafting. On main 0c0a65ec75dee869768d61928d94f718a2e5079a the owner approved read-only spells_catalog queries. Inspected spell definitions only. No writes or deployment.

[Workshop record](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md) — 1,037 distinct source keys, 18 sources, 658 slugs. Matched all 39 historical keys. All entries have clause analysis. 48 have hand-authored base plans containing 110 operation cards. 989 remain unreviewed at this depth. Node tests and offline Chromium export passed. No gameplay or site integration claimed.

Next action — expand the unreviewed set by mechanic, verify dependencies, costs, lifecycle and scaling against the source and test both creators. Preserve the difference between a candidate, a base plan and verified execution. No merge without separate approval.

## 2026-12-30 — Creator catalog screening

Owner approved #453 at 0fa66d671c41f62d9c3215cfba9c7c44d3d4a604. Merged with identical tree at 0c0a65ec75dee869768d61928d94f718a2e5079a after ten checks passed and five skipped. Job 163438436343 passed A/B/C signed transaction cases and cleanup. Three main checks passed and Vercel reported READY.

The owner-provided Chapter 7 reference yielded 391 normalized spell headings. All 39 December ledger names matched. Screened 352 other entries and reviewed ten interactions in [the research record](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md). The local PyMuPDF 1.26.6 run confirmed the counts. No source PDF, full rules text, hosted query or runtime changes.

Next action — review the remaining 342 reference entries by mechanic, reconcile actual catalog keys separately and keep full Enchanting output projection pending.

## 2026-12-30 — Signed self-craft transaction experiment

Owner approved #452 at 39dbdef4aec0b986feb53631c210846092e7ef52. Merged with identical tree at b1f86d501da5e7bbf4379ad0980218b4f42b2a03 after eleven successes and five skips. Jobs 163426622638 and 163426621232 verified offline character delivery and separate signed eligibility. Three main checks passed and Vercel reported READY.

Combine eligibility and consumption inside a new disposable-only C33 transaction. Require immutable intent, fixture approval bound to a successful attempt and both approved input rows, current permission and recipe revision. Check signed concurrent retry, competing plan denial, stale input and authority, replacement identity and rollback after a late receipt collision. Both Node scripts passed syntax checks. No runtime files, hosted SQL or production grants changed.

Next action — verify signed-recipes and cleanup on the exact head. Review the reduced result against full June metadata before considering any writer proposal. See CREATOR_ROADMAP.md for limits.

## 2026-12-30 — Character delivery boundary

Owner approved #451 at a94a916eefc87cb071ba4aec27b8045f45f40e39. Merged at 17044b5994ca01308f1534031a3701e3f5aeb8b7 with identical tree after ten successful checks and five skips. Signed job 163409159373 passed all three slots and cleanup. Main checks passed and Vercel reported READY.

The June implementation routes character rows by NPC or merchant kind, or players by account. Preserve that control and test an isolated self-craft alternative in pg_temp with bound actor, crafter, base and catalyst. Signed eligibility independently checks new item references after fixture ownership changes. Node syntax passed locally. Job 163425586477 on 58ae4ed4fa4ff6d011c7462f0faf246c1f43bb64 passed original controls then exposed malformed dollar quoting in the additional fixture. Restore both delimiter pairs. No hosted SQL or live writer changes.

Next action — review both PostgreSQL and signed tests. Connect the signed identity and current eligibility to locked completion inputs in one disposable transaction before any production proposal. Preserve separate transfer and commissioned delivery rules.

## 2026-12-30 — Signed Enchanting eligibility research

Owner approved #450 at 90c08a9d7073289ecf4d98fff22c99e3d53cd14f. Merged at 2b676b8f37b00bbd1d8986dd3587036ffb550a30 with identical tree after nine successes and five skips. Job 163403297111 verified all three offline replacement and rollback cases. Three main checks passed and Vercel reported READY.

Extend the disposable C33 signed recipe workflow with a read-only self-craft eligibility query for Moon-Touched, Zephyr and Sharpness. Reuse current requester, revision, character and inventory checks. Test item and catalyst rules, overlap, transfers, revoked permissions and unchanged inventory. Node syntax passed locally. This does not change production SQL or authorize any submission, reservation, consumption or completion.

Next action — verify signed-recipes and cleanup on the exact head. Keep account-owned player inventory and character-scoped inventory distinct. Document the transfer boundary before connecting a writer.

## 2026-12-30 — Browser plans through offline Enchanting completion

Owner approved #449 at 2b9fe6cf8c04c39b077f0281004d4a616bded829. Merged with identical tree at f7bbaf16f18886604b98e49075c69f3701c20bc8 after 14 successes and five skips. Three main checks passed and Vercel reported READY.

Extend the browser fixture to carry synthetic A/B/C submissions into PostgreSQL 17 with networking disabled. Install the original June completion SQL verbatim over minimal table contracts with simulated auth. Check admin denial, failed attempts, missing snapshots, late material rollback, stack quantities, slot preservation, player output, completion receipt and replay rejection. Local Node fixture preparation and bash syntax passed. Initial job 163402547481 on 5b61d9b17d085064a0f1640009809e109e27c4b8 found two matching Slot A catalyst cards. Select the Rare card explicitly and retain strict matching. No hosted access or runtime changes.

Next action — verify GitHub Actions for the exact branch. Review remaining server-side authority and input validation separately. The fixture does not prove signed identity, RLS, production constraints, concurrent edits or live deployment of the function.

## 2026-12-30 — Enchanting plan serialization

Owner approved #448 at 9f552597808d078c31c54c1ea9867dfc455ffcf8. Merged with identical tree at b2f41d38ca3433de190d835a9e0eb5526abbd0dd after 14 checks passed and five skipped. Three main checks passed and Vercel reported READY.

Build complete Enchanting snapshots from live base, option and inventory catalyst using the existing A/B/C model. Preserve both JSON plan envelopes and selected material identity for the checked-in June completion contract. Draft saving now calculates preview variables in scope. Incomplete drafts omit the snapshot. Rolled Enchanting attempts require one. No SQL, map or completion authority changes.

Local Node 24 passed workshop eligibility, A/B/C cases, catalyst and option negatives, model tests and fixture generation. The disposable browser uses a synthetic insert recorder. No hosted access, authenticated persistence or completion claim.

Next action — verify the mounted draft and attempt payloads and signed controls on the exact branch head. Test the contract in isolated PostgreSQL before enabling any completion changes.

## 2026-12-30 — Mounted Enchanting selection

Owner approved #447 at 4f0630c07d40fe6d9fd435d413a57a10d6129eb4. Merged with identical tree at 518841120a0ab61ec7ef4304ef9e7792b3e368f0 after 13 successes and five skips. Three main checks passed and Vercel reported READY.

Clear stale Enchanting base IDs on inventory changes in both selectors. Require a compatible base before submitting a rolled Enchanting attempt. Keep draft behavior separate. Browser fixture uses a disposable module copy with internal exports and synthetic inventory. It never submits. Local Node 24 passed fixture generation and the workshop eligibility suite.

Next action — verify the mounted browser job and signed controls at the branch head. Review draft saving separately. CraftBenchTab references finalOutputQuantity and alchemyProductPreview outside RecipePreview scope. Do not infer successful persistence from selector checks. Continue option rarity, catalyst and completion comparison.

## 2026-12-30 — Workshop base eligibility

Only #446 was open in the approved 446–450 range. Merged 74a79c97fe3f84e998c2a8ea3adfa52eb7e4341f at 6bd2cd51b201c7e92713541f5d4c24e7a0804041 with identical tree, thirteen checks passed and five skipped. Main checks passed and Vercel reported READY.

Both workshop selectors now filter projected catalog recipes through the shared base rules. Database duplicates retain catalog restrictions alongside database requirements. Unavailable candidates resolve to null and the selection displays empty. Preserve original C33 input e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba in scripts/integration/c33/original/CraftingWorkspace.js.txt with unchanged source identities and hash checks. Both recovery workflows use isolated worktrees. Initial job 163351948567 at d9ee51e580983f65e1d84233a5e2886eb80553a3 rejected a modified recipe census reader. Restore all historical readers unchanged and preserve both catalog and reader hashes. Add conflicting category regressions for database duplicates. Verify cleanup by absolute path after the teardown changes directories.

Node 24 passed the new workshop function test and 30 original calculations, 12 authority characterizations and 26 alchemy collision checks. No mounted browser or server enforcement claim. No changes to SQL, maps, tiers, catalysts or production data.

Next action — verify exact branch checks and review the diff before merge approval. Exercise mounted recipe switching and compare option-dependent rarity, catalysts and completion rules.

## 2026-12-29 — Shared item property eligibility

Owner approved #445 at 87ef9c4508992eb9d8c7da5e12458c8dcc2323e3. Merged at 0fdc4e8d7241c2fdd14bd55362ee5806c5cb3930 with identical tree after nine successes and five skips. Signed job 162990865253 passed twelve staged profiles, generated hit with HP loss and replay, and a separate miss. Main checks passed and Vercel reported READY.

The builder and standalone Enchanting model share family, damage and armor weight checks. Local Node 24 passed the model suite and 78 variants with 72 option and rarity pairs. Extracted original workshop functions still offered Mobility on heavy armor, Sylvan Talon on a weapon of unknown family and Sharpness on a bludgeoning mace. The original variantRecipe drops requires. No claim of workshop enforcement or server validation.

Next action — verify branch CI and preserve the C33 reference before wiring live recipe selection. See CREATOR_ROADMAP.md. No hosted SQL, map or crafting completion changes.

## 2026-12-29 — Generated weapon combat compatibility

Owner approved #444 at ff11cc1a46f1cf62bf92d3859c0f1dd0415c8394. Merged at 8ebbe9ae28329f441135337df81ed2446f9149cb with identical tree after 22 checks passed and seven skipped. Signed equipment job 162976304187 verified assignment, eligibility, stale rejection and cleanup. PR #445 retargeted to main. Extend the disposable signed TC2 weapon receipt test only. Compare twelve Admin callback payloads against the source weapon profile and character sheet for bonuses 0 through 3. Compare attack modifiers separately from proficiency. Initial run 162988193784 on 1dcfde76f951f790d1e2cc8bb48af4c4d7eb15c5 passed all 12 profiles and recorded a miss against AC 100. Add a separate AC 5 encounter phase with bounded full turns to verify HP loss. Exercise generated +3 melee attacks with real local JWTs and verify outsider denial, HP accounting, replay and log count. Original profile and attack SQL remain unchanged.

Local Node syntax passed. The harness captures the assignment payload and seeds an NPC fixture in isolated PostgreSQL. Character stats and mitigation are fixture inputs. This does not prove direct player inventory use, production gameplay, catalog proficiency or every random hit branch. No hosted SQL or map changes.

Next action — verify exact-head signed run and hit or miss outcome. Verify the retargeted head and keep the creator roadmap open for crafting parity.

## 2026-12-29 — Variant equipment projection and signed persistence

Owner approved PR #443 at 306a40ec298f844186bdc6ac9b18cc9b00fbc8e5. Merged at 27cf9a83c8d173852235f3a74991ace5de9456f5 with identical tree after 13 successes and seven skips. PR #444 retargeted to main. Prior head 9ca267594590c9e8eab8d667c7c3626a4448b28c passed 18 checks, including signed job 162970696654 with VARIANT and restoration markers. Verify the retargeted head separately. Local Node 24 reproduced a missing shield in deriveEquippedItemEffects because the Admin callback overwrote type S with the label Shield. Preserve S, LA, MA and HA source codes including suffixes for matching categories while retaining readable item_type. Existing rows and server policies are unchanged.

Additional regression on ccb625c7de63f4ee9e3168910b8a4b6d1e73e68a — a +1 melee attack with a +2 ability modifier produced +2 instead of +3. Admin now projects positive weapon enhancements into bonusWeapon on staged and nested payloads. Base dice stay unchanged. Local character sheet attack and damage checks passed for melee, ranged and both thrown modes with bonuses 0–3. The repository encounter_weapon_profile_internal_v1 reads this field. Tactical SQL was inspected only. Forge character equipment uses a separate character-scoped command and revision guard. Do not substitute account inventory for character authorization evidence.

Local synthetic assignment serialization passed for a +1 shield and all three armor weights. Extend the disposable P20A restrictive INSERT window to verify owner reload, unauthorized assignment and equipment denial, weapon_2 equip, stale rejection, AC projection, unequip and cleanup. The test uses a player account inventory, not Forge character equipment or tactical resolution. No hosted SQL or manual deployment.

Next action — inspect the signed VARIANT marker and restoration checks, then recheck against main and obtain separate approval. Review AC and equipment parity for existing inventory overrides before expanding scope.

## 2026-12-29 — Variant catalog and option compatibility

PR #442 at 99c3395b5068a4712820f89c4fa7030e84fab290 merged at 046440368bf378654e660efd3417cdd299964ddc with identical tree. Eleven checks passed and five skipped before merge. All three observed main checks passed. No hosted item assignment inferred.

Use the Admin catalog prop reactively, keep the global fallback only for callers omitting it, surface missing packs and retain first-key precedence. Require valid options and recheck the +3 threshold before staging. The owner explicitly permits any weapon for sword-only properties when all other requirements pass. Enforce damage, explicit family lists and armor weight in the builder. Local Node 24 verified all 78 rows and 72 option/rarity pairs, plus base and assignment serialization. PR #443 initial head a8ab80b58e3da1fced0d5af27406b95f65f1fa47 passed Chromium job 162964923953 and default build. Job 162964924318 expected the old inline pack URL. Verify the Admin-to-loader connection and actual Hunter's Armor eligibility on the revised head.

Next action — review exact checks and obtain separate merge approval. Complete signed synthetic assignment/reload/equip tests and compare actual effects before changing crafting calculations. Existing shared and historical behavior is documented in CREATOR_ROADMAP.md. No hosted SQL or manual deployment.

## 2026-12-29 — Creator baseline and Admin variant selection

PR #441 approved at 73ee27ca84d15ec06b6a14f8ba6e27b5f115bb66, merged at f9cbb30e49ae8b608fd0a237c8ed4d04ac970dc9 with matching tree. 21 PR checks passed, five skipped. Main preservation, handoff registry and Supabase Preview passed. Vercel reported production READY for this merge. Default synthetic NPC and inventory tests passed in job 162890345870, mounted commerce and cleanup in 162890345616. The 26 pinned sources are integrated behind local gates. No hosted progression remediation or gameplay activation inferred. Keep #309, #312, #325, #345 and #379 as historical drafts.

Creator audit — pages/admin/spells.js reads spells_catalog and invokes import RPCs. Do not treat imports as a finished editor. Admin Build Magic Variant still receives variantCatalog but loads window.__MAGIC_VARIANTS__. Defer pack reconciliation and calculations to the roadmap. AssignItemButton builds an inventory_items instance from the staged item and card_payload. It is not a reusable definition store.

First regression — Node 24 on main staged axe 1d12 instead of chakram 1d6 using the actual builder and admin callbacks. Pass the current modal base directly, reject a stale catalog object, reset selection on reopen and resolve eligible items before preview. Local Node tests passed after the change including serialization, matching and mismatched choices, duplicate names and numeric ID zero. Require CI browser and default build results before approval. No database writes. Signed assignment, reload, equipment and combat still need separate tests.

Next — inspect exact-head evidence. Follow CREATOR_ROADMAP.md for catalog and material compatibility, then shared effects. Preserve original tradeskill code and existing overrides.

## 2026-12-29 — C33 NPC and inventory route reconciliation

Owner approved #440 at da9eab0346073819b25079086da487d0339446b6. Merged at 89023af24bce6904b51a7908164c67ba37154d1b with identical tree, 29 PR checks passed, seven skipped and all seven observed main checks passed. Job 162840386186 verified mounted commerce. Job 162840387059 reproduced historical progression exposure and verified the disposable reader fix. Hosted status remains unverified.

Keep the default inventory, trades, wallet and NPC manager and the prior Profile-only reader. Mount exact #436 NPC and inventory modules through dynamic imports only with NEXT_PUBLIC_C33_CANONICAL_ROUTES=disposable plus NEXT_PUBLIC_C33_PROFILE_CANDIDATE=disposable and NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321. Other writer gates remain independent. Set before starting the disposable build. No hosted activation.

Five Actions steps now verify the 26 modules against pinned originals without replacing routes or staging files. Local Node probe passed 13 exports, gate isolation and mocked wallet checks. Local module hashes matched the GitHub tree. Require exact-head signed suites and default build. The default NPC browser probe also checks a synthetic non-admin inventory, wallet balance, trade panel and absence of wallet editing controls. At 88dc932e0510b460f7226fa000decc8ffd48ac9d job 162887976690 found the character name in both an inventory h1 and equipment h2. Scope the wallet assertion to the inventory h1 parent. Job 162889024346 on b5796c4f7ebc945906b57b2b21acad4acc6fcffc confirmed the wallet and reached a hidden legacy grid. Check the visible EquipmentDiagram backpack instead. The probe checks rendering only. Keep both implementations isolated pending acceptance, then review consolidation. No SQL, map changes or manual deployment.

Next action — review browser, cleanup, permissions and preservation evidence before separate owner approval. Confirm main after merge and review remaining acceptance gaps before creator work.

## 2026-12-29 — C33 merchant, wallet and print compatibility

Owner approved PR #439 at b6c5a34611a3e43852042a5a74ce846b0a335b5a. Merged at 2614c4df34a8240a05eea8ca77371841c9c47f3b with identical tree. GitHub reported 24 successes and seven skips before merge, including mounted job 162827354002 passing. Three checks passed on main at inspection.

Build on that merge with five exact #436 sources (player Profile entry, MerchantPanel, C33NpcProfileHost, CharacterSheetPanel and useWallet). Preserve historical merchant and sheet inputs only inside the shared-scope control worktree. Check both current and historical hashes. PR #440 head e858bfa0e4711189f68d6d1423745cf392bb993a exposed a second literal export assertion in NPC sheet selection. Updated that check to enforce the same gated fallback. Unified Forge, NPC sheet selection, five selector scenarios, 12 gate exports and mocked wallet routing passed locally on Node 24. Require CI for signed access, purchase, stock, print, equipment and browser behavior. This does not establish live acceptance.

Next action — inspect checks before separate approval. Two disposable replacements remain (NPC manager and inventory). The Forge validator now checks the gated selector and its unified fallback. Exercise both gates independently and together. Preserve the unified Forge default behavior and existing roster, item and trade behavior. No hosted SQL, map edits or manual deployments. Finish baseline before creator work.

## 2026-12-29 — C33 application integration, first 19 paths

PR #439 initial head 20de0f08af2c325c4b85ae8811037c5f35e5ebd8 exposed the existing Forge default export contract and the shared Profile sheet source pin. Preserve both originals. Test mutually exclusive local inventory modes separately.

PR #437 merged at eba4244a538d9daa10ce04bbf5d74a8f5d6e394e and #438 at c7defc561b0ffa1f37e78d8fd00451a207584d4d. Both trees matched approval. Retargeted PR checks included creation comparison 162806641232 and commerce 162803956614. Preserve the original NPC manager and inventory routes. Integrate the other 19 exact #436 application blobs. Local research features still require explicit flags and the exact loopback URL. Head 86fa5afd862e6864c8ce8acd2d2da5eb6b6471af passed default build 162825403557 but shared scope 162825404026 pins MerchantPanel. Preserve it together with its NPC host and wallet. Original-J 162825404235 hit runner port 54322 contention before tests. Require fresh results.

The signed jobs now verify the 19 integrated blobs without copying over them. Only the NPC and inventory pages, player Profile entry and Sheet plus the merchant panel, NPC host and wallet use temporary substitutes. Run the separate unmodified-checkout build and gate tests. Passing signed jobs cannot establish production behavior of the seven substitutes.

Next action — inspect default and signed checks and obtain owner approval before merging. Reconcile all seven remaining files against default behavior, including wallet, roster, permissions and trade. No hosted writes, new grants or map changes## 2026-12-29 — C33 Forge and progression recovery

Stacked on PR #437 at 7f4fedfb891eafb059b27d7633056789524dbf0b. Verify live merge status before retargeting. Preserve 23 canonical files from cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a and test against the isolated #436 application overlay. Job 162727313654 validated the parent inventory and commerce package. No runtime, hosted SQL, map or production changes.

Next action — compare both creation receipts, progression permissions, XP and review browser results and cleanup. Verify the final base and recheck CI before separate owner approval. Default application behavior remains a separate reconciliation step.

## 2026-12-29 — C33 inventory and commerce validation

PR #436 merged at fb66b7adba2b382d36d1cad1aa2fe2cf27ecba90 with the approved tree. Job 162707779303 passed 26 role and 21 mounted checks in the isolated application. Recover 38 exact harness and reference files from cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a. Run the original inventory, equipment, merchant and shared Profile sequence against the #436 overlay in a disposable Actions runner. Stage only the pinned overlay in the runner index to check subsequent drift, then restore. No runtime wiring or production SQL.

Next action — verify every signed and mounted stage, shared Profile commerce, cleanup and source restoration on the proposed head before separate approval. Reconcile default application behavior separately before any activation.

## 2026-12-29 — C33 application compatibility review

PR #435 merged at d2c44906c8a45f163ddd8cd24308a47b80edc3fa with the approved tree and six green post-merge checks. The canonical branch cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a replaces the current NPC manager split and changes inventory routing. Preserve the eight overlapping main paths. Stage all 26 candidate UI files from scripts/integration/c33-canonical/application in disposable Actions only. Check both original and candidate identities before overlay. Six original harness files cover Profile, Story, inventory, manager and print. Keep the official PDF job separate. No production wiring, hosted changes, map changes or merge approval.

Next action — inspect the role and mounted browser results, isolation and teardown on this head. Before wiring any UI, reconcile default behavior with main and verify the separate inventory writer and commerce gates. Preserve historical drafts and the creator roadmap.

## 2026-12-29 — C33 Forge footer and class readiness

PR #434 merged at 3d9a3a925dcf3040a0a6e7bf32eeb7a9785a3cd2. Tree, preservation, registry and preview verified. Port only the three Forge components from cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a. Reviewed all three against main. Footer pointerdown preserves completed species choices so Continue stays under the pointer. The class guide exposes selection-specific readiness for browser checks.

Next action — check the isolated Chromium regression, readiness cases and existing checks before separate merge approval. This fixture exercises the source handler in synthetic geometry, not the full signed Forge. Continue Profile, inventory and merchant comparisons separately. No database or map changes.

## 2026-12-29 — Prototype priorities and C33 review

DNDNext is a prototype. Prioritize working systems, reusable architecture and the integrity of relationships. Current characters, inventory entries, locations and individual associations have low preservation priority. Avoid compatibility code solely for sample rows. Use replaceable synthetic data in disposable environments. This does not authorize deleting hosted records, running hosted SQL, changing maps or discarding source work.

PR #433 merged at 17670d483f93f2208847e212696fec35701b4368 with the approved tree. Jobs 162636656480 and 162636656808 covered C33TX 78–363 plus 26 role checks. Material availability alone grants no consumption or completion authority.

Next action — use the [application review](audits/C33_APPLICATION_REVIEW_2026-12-29.md) to compare the 11 existing paths before integrating their dependent modules. Keep the [creator roadmap](CREATOR_ROADMAP.md) after baseline validation.

## 2026-12-29 — C33 recipe recovery

PR #432 merged at 6e9df9748d0805e5b38c54e590047dce023fb3e0 with the approved tree. Preservation, registry and preview passed. Keep the [creator roadmap](CREATOR_ROADMAP.md) after baseline work.

Recover 28 original C33 research files from cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a. Isolate the source and signed recipe portions of validate-c33-canonical-application.yml for PR validation. Install the original profile role fixture after the signed V00–V24 matrix without mounting Story. Require local PG17, GoTrue and PostgREST, isolated historical replay and cleanup. No hosted writes, application changes, browser acceptance, crafting activation or balance signoff.

Next action — inspect C33TX-78 through 363 and teardown on the proposed head. Hold for separate owner approval. Reconcile remaining application and browser evidence independently, preserving current workflow coverage.

## 2026-12-29 — C33 baseline first, then both creators

PR #431 merged at 3be8d53e8fdbed926a26b2d05f6f43058f225cd2 with the approved tree. Job 162623884472 passed 140 standalone tests. Continue C33 reconciliation before feature work. Hold historical drafts.

Next action — verify remaining C33 dependencies and signed/browser evidence. Read the [creator roadmap](CREATOR_ROADMAP.md) and [Step 6A inventory](audits/CREATOR_SPELL_INVENTORY_2026-12-29.md) before repeating research. Preserve Admin Build Magic Variant, test the differing base selections first and finish shared effects before crafting. The 39 mapped spells are a starting set only.

## 2026-12-29 — Baseline 5, isolated C33 helpers and tests

PR #430 merged at d0874905780e13f6f5ead91c480f7a099cd1c7e8. Tree equality and preservation, handoff and Supabase Preview verified. Recover twelve Node suites with their supporting modules from cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a. No page wiring, database connection, hosted changes or runtime activation. Unit tests use fixtures and mocks. Keep signed acceptance and browser testing separate.

Next action — verify the twelve suites, scope and continuity before requesting merge approval. Continue C33 reconciliation. After baseline, start Item Creator with Admin Build Magic Variant and test mismatched modal versus outer selection. For shared effects, cross-check the 39 XPHB mappings and 31 mechanic families against prior audits and the current catalog. Identify unreviewed spells, distinguish new operations from parameters and keep legacy definitions separate.

## 2026-12-29 — Baseline recovery package 4

PR #429 merged at 3e04541cfa9bd4aa7c88c16c4f3b4452884a9900 with the approved tree. Disposable JWT job 162598330346 passed through authenticated heartbeat and service teardown. No hosted SQL. Restore eight original blobs from cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a including the #309/#312 ledger, spell coverage notes, preview and recovery helpers, validators and extended preservation workflow. Both historical draft heads still matched the ledger during package 3 review. Keep them on hold. Local Node 24 preflight passed both new validators against matching coverage and shadow dependencies. Check Node 22 CI on the proposed head separately.

Creator audit starting points on this main commit — pages/items.js renders CraftingWorkspace in page mode. pages/admin/spells.js reads spells_catalog and calls import_spell_preview_batch. Neither route, components/CraftingWorkspace.js nor components/MagicVariantBuilder.js directly references previewCreatorEffect. Trace actual editor entry points, callbacks, storage, authorization and round trips before adding UI. The recovered helper only previews poisoned/restrained, light and reveal review. Existing coverage notes are historical, not a complete catalog audit.

Next action — verify preservation, negative controls and both projections in CI before separate approval. Reconcile remaining C33 work before creator development. No campaign activation or draft retirement.

## 2026-12-29 — Baseline recovery package 3

PR #428 merged at ad2261339ca51f72e815f7de103625ae52fb56db with the approved tree. Both disposable PostgreSQL versions passed reservation, bridge and clock checks including cleanup. Seven gameplay files passed inventory checks and five negative controls.

Recover seven local JWT suites, six SQL fixtures, the due-save worker and four historical notes from cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a. Preserve main's PR and manual triggers, include worker changes in PR coverage and run after the existing P1.3 suite. Keep all signed tests in the disposable local GoTrue environment. No hosted SQL, runtime activation or deployment approval.

Next action — inspect exact-head signed results including heartbeat, recovery and teardown, then seek separate merge approval. Keep historical PRs on hold. Reconcile remaining C33 and spell preservation work before auditing both creators.

## 2026-12-29 — Baseline recovery package 2

PR #427 merged at cd00ab4c0495e47701b96847408dd081a8103595 with the approved tree, passing preservation, handoff registry and Supabase Preview. Source cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a remains frozen. This package combines disposable PG16/17 reservation, bridge and clock tests with the seven-file gameplay inventory. Fifteen of nineteen distinct pinned dependencies were already present, four travel with the tests. The two signed SQL fixtures supply source fragments only. Historical signed receipts do not certify this head. No runtime or production migration changes.

Next action — check both PostgreSQL jobs including cleanup, inventory negative controls, scope and continuity before separate owner approval. Reconcile the signed JWT harness next. Keep historical holds and audit both creators after baseline recovery.

## 2026-12-29 — Main baseline recovery, package 1

Owner priority is baseline recovery before new features. Main `53f70cc10a5f5b39067ac73deb7fdb383310eb51` and canonical `cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a` differ at 292 paths (274 additions, 18 edits, zero deletions). [Frozen inventory](audits/BASELINE_20261229.json) assigns each original path a preliminary review group. These groups do not authorize release. Reconcile shared documents by hand. Preserve original drafts #345, #379, #309, #312 and #325 (last and inactive). All five head hashes matched the existing disposition ledger.

This package brings forward only two historical TC2 policy models, their tests, read-only workflow and two research notes. All 21 source pins matched the proposed tree. Historical cross-package links point to the frozen source. The policy examples predate later DM approval rules. No gameplay, migration, production permission or feature activation changes. Check PR scope and CI on this head before owner merge approval. After merge, reconcile back to canonical without replacing the historical handoffs. Next review disposable reservation dependencies separately from signed combat and gated C33 application changes.

After baseline recovery, audit actual Spell Creator and Item Creator UI, persistence, shared effect preview, validators, spell coverage and prior #309/#312 ledger before implementing missing capabilities. Prioritize these creators together, then crafting.


## 2026-12-26 — TC1 source-backed admission candidate

Canonical checkpoint `5793f41c2b302c4083ac343727ea633531f74a5b` passed all five applicable jobs, Supabase Preview skipped. Main base `d58a3e155fd5abf5c01d8b80da7ef45f08879f3a`. Research only: private scratch wrappers call historical Start/Status and exact Add/Remove/Staging source, four pinned files, explicit mock-role admission; no live SQL or runtime changes. [TC1 candidate](research/TC1_ADMISSION_CANDIDATE_2026-12-26.md) defines PG16/17 differential, actual blocking, rollback, staged roster/activation, mock revocation and bypass refusal. Python compilation and YAML parse passed locally (no local PG). Matrix exact-head acceptance pending. **Next task:** inspect actual matrix and preservation logs, then resolve all-writer lock graph and versioned typed command envelope; no production or original PR retirement.

## 2026-12-26 Central — P1.3 reaction and shared authority composition

Owner-approved #424 merged into main `9d52380a2fb1acde67a771428dc660f5d370d0e0`, exact tree `da4717c192bc4c47655d43a4dbb16ae75a35bc99`, seven paths / 312 additions / zero deletions, ten PASS / three skips. Canonical reconciliation `e9b3edffedcd3d00e0b3c3729cd167bc189c65c5`. No live change.

Prior #343 already retained the original P1.3 tests from #317. Do not duplicate them or port a spell-specific reaction route. This direct-main research-only candidate adds read-only independent receipt crosschecks after the existing signed unarmed reaction suite, runs the original PG16 command/lock regressions, pins ten original reaction fixture blobs, and compares the current shared vitality primitive with exactly six resolved and two denied windows (controlled attack roll and stats). Synthetic verifier passed ten negative controls locally; signed acceptance pending exact-head CI.

**Next task:** inspect exact-head PG16/PG17 and scope logs; if successful seek separate owner merge approval. TC1 Option A (one canonical character per active encounter), complete compatible lock discipline, typed intent migration, real full-schema permission/resource parity, rollback/recovery and activation remain held.

## 2026-12-26 Central — P2 Fire Bolt and shared encounter authority recovery

Owner-approved #423 merged normally into main `d06630c63d244d874fe72cfeb1e094d9b9fccb97`; exact reviewed tree `a8261ea2d22bba41ef2b6d3a9ed4943e71dcd090`. Canonical reconciliation `2afb78a59c99948d64ace9e92499167691e4b4e1`. No runtime or SQL change.

Direct-main draft recovers 26 exact original #312 fixture blobs in two isolated CI jobs. PG16 executes original v11 insecure baseline, guarded and integrated private candidate, duplicate and competing requests, shared resource/lock miniatures, delegation and core actions using mock identities. PG17 runs original three-account local GoTrue signed NPC/Fire Bolt/core-action differential and visibility suite. Both require actual exact-head logs; no acceptance claimed before execution. No SQL or fixture bytes copied to main, no hosted operation. Historical REDs remain required.

**Next:** verify logs, retain the original unsafe baseline, and stop for owner review. Full-schema lock-order convergence, cross-encounter resource concurrency under genuine Auth, total-level authority, reactions, typed intent and runtime activation remain held.

## 2026-12-26 Central — P2 signed execution recovery

Owner-approved #422 merged normally into main `a46f635c74fa82de59e479affa2ebe64c8d86205`, exact tree `607c4cc7d5200881541d54220a8f6351fb9f2648`, seven paths, 281 additions, zero deletions, eight PASS/three skips. Canonical reconciliation `804e091c8559e489ae419122afa24d1f3c28e892`. No runtime or SQL change.

Direct-main candidate restores disposable original signed and mock-claim contention regression through a pinned 17-file historical checkout plus [signed composition review](research/SPELL_SIGNED_COMPOSITION_2026-12-26.md). Original SQL and grants are not added to the reviewed tree. Current assertion helper is byte-identical; fixture generation and synthetic receipt validation pass locally. CI compares real signed damage receipts against the current shared vitality primitive after original harness acceptance. No local database test claimed, exact-head job evidence required. Original 19 adapters, 48 validator identities and held PRs preserved.

**Next task:** inspect both disposable workflow logs, resolve any setup or behavioral blockers without weakening checks, obtain owner approval before source-only integration, then qualify the next source-bound route and resource authority.

## 2026-12-26 Central — P2-MECH-17 conditional effects

Owner-approved #421 merged normally into main `6c3d7a5f8c68e4314ec1123463f87c1072ce9ade`, exact tree `44fe7e7e505ccd961178d48e4ec9673edb690a75`, seven paths, 354 additions, zero deletions, eight PASS/three conditional skips. Canonical reconciliation `98edac6faaf39440124da57e98c572f71f86367b`. No runtime/SQL changes.

Direct-main candidate groups M16/M27 in one pure module, validator, read-only workflow and [source review](research/SPELL_CONDITIONAL_EFFECTS_SHADOW_2026-12-26.md). Local 38 positive cases, 59 negative controls, nine exact pins, ten mutations rejected. Toll the Dead historical class-level and wounded-state source semantics are projected. Selected damage, recursive extra dice and bounded rebound are synthetic research policies only; Chromatic Orb/Sorcerous Burst source-qualified casting remains held. Prior 19 adapters, 48 original validator identities and historic REDs preserved. No signed settlement, production SQL, feature activation or original draft closure.

**Next task:** exact-head CI and owner review, then prepare coordinated disposable signed acceptance of validated mechanics using original held source/authority before any runtime promotion.

## 2026-12-26 Central — P2-MECH-16 directional/chosen area and auto-hit allocation

Owner-approved #420 merged normally into main `53c91850b7d9b31121f6c28419d8a55f09e7d478`, exact tree `117546cb75bf6c2b13178e771e1f608a2a9eda4d`, seven paths, 303 additions, zero deletions, eight PASS/three conditional skips. Canonical `9d501fb6a451107a9c207e8be15122b7cda2d9fe`. Post-merge main tactical preservation and handoff registry passed; no runtime or SQL change.

This direct-main candidate groups M04/M05/M08 and explicit M19 refusal in one pure module, validator, read-only workflow and [source review](research/SPELL_AREA_ALLOCATION_SHADOW_2026-12-26.md), with 46 positive cases, 42 negative controls, 11 blob pins and eight mutations rejected locally. All six cone/line directions, chosen emanation, shared saves and damage, exact allocation and independent projectile rolls. P1 fixed directional dice corrected only in copied fixtures; Word of Radiance class-level versus character-level distinction documented, not changed. No signed casting, actual settlement, Shield automation, SQL, gameplay changes, original closures or additional agents. Original 19 adapters, 48 validator identities, historic REDs and dated 45-draft register preserved.

**Next task:** exact-head CI and owner review; source-qualified bounded conditional dice/type/branch and chain, then combined signed authority preparation, not new per-spell adapters.

## 2026-12-25 Central — P2-MECH-15 shared vitality projection

Owner-approved #419 merged normally into main `046d47ba46187c2919fb3367340300ab95aa8c32`, exact tree `73aadc3e5692b52cde7e877ffa31eb9f74dfc1ed`, six paths, 213 insertions, zero deletions, eight PASS/three skips. Canonical `f9a45793a7a490033e968cb5fa587982610d5b40`. No runtime or SQL changed; prior source and dated 45-draft register through #375 preserved.

Direct-main candidate [vitality source review](research/SPELL_VITALITY_SHADOW_2026-12-25.md) groups M11/M13/M14/M20 and partial M15 in one pure test module, validator, original read-only CI and this handoff. Eleven exact source pins, all nine slot levels, distinct structured healing/temp HP/damage, source-end heal block, positive zero-HP recovery, keep/replace without stacking, corrected resistance-before-flat campaign order, overkill, repeated damage and immutable input. Local Node v24.24.0 PASS; nine deliberately broken implementations rejected. Existing 19 tactical adapters, 48 pinned validators, P1 and historic REDs untouched. Source-level zero-unblocked-healing defeat flag discrepancy retained, not yet a database witness or patch; legacy occupied-temp-HP False Life remains GM-assisted. No signed cast, actual database, runtime, production configuration, original draft retirement or additional agents.

**Next task:** exact-head CI and owner review, then common directional/chosen-area/auto-hit proofs and original authority preparation for a signed vitality acceptance; do not build a second damage engine. Explicit signed/rollback/permission and source-qualified parity remain release gates.

## 2026-12-25 Central — P2 mechanics-first coverage reconciliation (post-#418)

Owner-approved #418 merged normally into main `5113f289ea4b61d5d6a11fab9958763bc46b745f`, exact approved tree `a256d0e9bd6ac11291105d1ac8ff2d21d5ff70d8`, seven paths, 187 additions, five deletions; 8 PASS / 3 conditional skips. Canonical reconciliation `496f377b416c74000fedb25056c6908189761f2b`. Post-merge main tactical and handoff checks PASS. Existing original #309/#312 source and evidence remain held; original 19 adapters, 48 pinned validator identities, historic REDs and dated 2026-11-12 45-draft register through #375 remain preserved.

The direct-main review adds [complete 31-family / 39-spell crosswalk](research/SPELL_MECHANICS_RECONCILIATION_2026-12-25.md), plus read-only validator and CI. Baseline inventory and all 15 witness validators are byte-pinned. Local validation PASS: all baseline family IDs/labels/gaps, spell keys/mappings/labels, 15 evidence pins, seven absence/substitution/promotion mutation controls. No existing assertions, runtime, SQL or baseline is altered. Historical signed fixture evidence is separate from current synthetic projection; no newly approved spell or catalog completion percentage. The current persistent zone work is partial, not a general combat executor.

**Next task:** exact-head CI and owner review. Prioritize shared healing/temp HP source consumers and typed plan proof, then missing P2 geometry/auto-hit/branch/conditions, while recovering original #309/#312 permission/lock and signed evidence on a fresh disposable runner. Group related proofs; no new spell-specific executor, production activation, held original draft retirement, Town changes or new agent activation.

## 2026-12-25 Central — P2-MECH-14 ordered movement paths and trigger frequency

Owner-approved #417 merged normally into main `f4d64fe39b6390680b39c903008065d01d7b4fee`, exact reviewed tree `6dd7027afe5126824b4881924e5c19472cba2315`, six paths, 176 additions and nine deletions without inherited extras. Canonical reconciliation `d8b53b872568b5358e0a8c3eb852a51d5a44a171`; preceding canonical application, tactical and documentation passed including signed cleanup. Direct-main executable `721637134a4fb63e12e236767770e7e0027834e4` evolves pure persistent-area repeat scope, adds path composition and validator plus read-only CI. Exact successor blobs `1ccd1d259f560f1ee765dbd7e28a401dcbecd4bd`, `8729cf6f1fb9cdf4e7b248e9cf8326be82d619f6`, `b3f45e17bf606db3475f520bf46c9fc2ac70684c`.

Node 24.24.0 PASS: ordered adjacent hex paths for actors and moving areas reuse existing step projection; attached anchors move through each step; crossing counted even with outside final endpoint; per-step candidate/roll matching; once-per-turn, each-event and once-per-zone-lifetime (per bearer, shared across enabled triggers, successful save consumes trigger allowance); same-cast separate zones remain independent. Voluntary actor fixture turn and forced movement during open turn explicitly distinguished; teleport rejected. Whole-path preflight bounds 32 steps, 2048 geometry work units and 256 trigger candidates (synthetic guards), replay/out-of-order rejection, late missing/extra rolls fail without mutating input state, no inferred traversal, concentration teardown before candidates, geometry equality across preflight and resolved projection. All five preceding zone validators unchanged and PASS. Eight deliberate mutants rejected: lifetime reset/gate, voluntary turn, teleport denial, step/work/candidate caps and per-step save binding. Preserve P1, 19 original adapters, 48 pinned validators, historic REDs and dated 2026-11-12 45-draft register through #375.

Pure synthetic fixture, not authoritative movement or a database transaction. Per-zone-lifetime is NOT cast-wide or independent per-trigger allowance; spell-specific policy and source qualification required. Forced/voluntary marker is trusted fixture context and not proof of cause or rule-specific trigger filtering. No teleport path projection, speed/action cost, pathfinding, cover/obstacle checks, continuous sweep, dynamic concentration failure from damage within a path (single snapshot), reaction interruption, live roll or permission settlement. No hosted SQL, runtime route, feature activation, private lab, additional agent, or held original draft retirement.

**Next task:** exact-head CI and owner review. Reconcile the 31-family/39-spell reference coverage against the merged shadows, then prioritize movement-mode-specific triggers, cast-wide/independent trigger scopes where sources warrant, and movement interruption/cascade settlement gaps before attempting signed runtime authority.

## 2026-12-25 Central — P2-MECH-13 moving and attached zone geometry

Owner-approved #416 merged normally into main `d763333165e958b12206225906251a1849097c31`, reviewed tree `4c77631703e4dbd0cd75e05964f978316c674174`, 8 paths, 148 additions and 31 deletions, zero inherited extras. Canonical reconciliation `e41ae48b6b256c7d541291e7bac6008fd81dd0be`; preceding canonical application signed regression and all other checks passed, including source cleanup. Direct-main executable `5d8441ac6a8e75a567a63c82597a5cb1a0d10d9e` evolves only the pure persistent area shadow and adds a validator and read-only CI. Source before `6728872241d7a42cad1b4adf3178b3e3f2074c8b`; successor `f92ae341e28a610f644a3c23041b035762b54fb8`, validator `fde0266f8efafd087721dac9f166e0464438a357`.

Local Node 24.24.0 PASS: fixed geometry unchanged; attached caster or target anchor movement simultaneous with zone origin; actor movement enter/exit separate from explicit zone-enter/zone-exit triggers; no false anchor exit or entry; independently movable zone restricted to exact cast/caster and caster fixture turn; adjacent hex only, stale or foreign event denial; deterministic membership and once-per-turn suppression, hidden/excluded bearer filtering, overlap with fixed sources, concentration and duration removal, member cap failure leaves inputs unchanged. Existing condition-only saves and while-inside grant projection compose on the changed geometry; missing roll rejected without projected state, only swept eligible target receives failed-save grant, independent source survives exit. All four predecessor zone validators pass unchanged. Eight intentional mutants rejected: anchor movement, sweep trigger type, caster turn, cast identity, repeat suppression, adjacency, member cap and concentration cleanup. Maintain P1 and 19 original adapters, 48 pinned validators, historic REDs and dated 2026-11-12 45-draft register through #375.

This is a synthetic hex membership transition, not source-qualified spell movement or live tactical authority. A single step compares endpoint membership; multi-step path sequencing, continuous swept geometry, teleport distinctions, forced movement/voluntary semantics, action costs, speed budgets, obstruction/cover, range and targeting requirements, anchor death/removal and independent movement on non-caster turns require explicit future contracts. No new scan of real campaign data. No runtime mount, hosted SQL, feature flag, private lab access, paid agent or held original PR retirement.

**Next task:** exact-head CI and owner review, then source-qualified per-cast trigger budget and movement path semantics; reconcile outstanding P2 mechanics coverage and signed authority before live gameplay. Do not treat adjacent fixture motion as complete movement or spend resource authority.

## 2026-12-25 Central — P2-MECH-12 common zone saving throws and condition-only effects

Owner-approved #415 merged normally into main `7b653d4ed43cd03ce6df85f1823ce99cb9c8249a`; exact reviewed tree `7819098e2191aecc497c968f6a79714f5c8e9229`, six paths, 225 additions, zero deletions. Canonical reconciliation `71054fb1222037d9c7b510ecc431ed7bae14600b`. Prior canonical application, PDF, crafting research, documentation and tactical jobs passed. #415 source audit initially rejected incomplete PR headings; fixed metadata only and rerun passed. Direct main-based executable `181a26c991fc4d03599e0b92468d84a8bc2567c7` adds `scripts/lib/zoneSaveShadow.mjs` and `scripts/validate_zone_save_shadow.mjs`, adjusts the two existing pure recurring/lingering shadows and read-only CI. Exact successor blobs `d471186d1060fb4fb4574e7241546ae8fdf5b2dd`, `f803173bcc11552b0c97a5cddb0acb642e9bf288`, `bea69082b81feb0b8fe5f1773f5c21aca6baa80a`, `2535bd67af356097f4df80ef1a1bb138a6740002`.

Node 24.24.0 local PASS: resolved normal/advantage/disadvantage saves with exact ability and DC; natural die face alone does not force result in this fixture; no damage roll for condition-only policy; failed-save grants only, same-turn suppression, re-entry, recovery and concentration cleanup; independent save keys for two zones affecting the same bearer on one event; all-success no grant; old damage-save full/half/zero/no-save branches and prior validators PASS. Five meaningful mutants rejected (condition-only save omission, unconditional grant allowance, failed-save gate, disadvantage, modifier arithmetic). Removing the redundant missing-effect early guard alone survived because end-state invariant independently denies the same request; no distinct failure claimed for that mutant. Original validation files unchanged. Preserves P1, 19 tactical adapters, 48 pinned validators, original PR source pins, RED witnesses and dated 2026-11-12 45-draft register through #375.

Synthetic trusted fixture projection only. The condition-only policy excludes damage and unconditional grants and requires a linked effect policy in the composition. Damage save and condition-only save are mutually exclusive within one zone; combined damage and differently gated conditions, multiple condition choices per policy, full immunity/mitigation/timing and source qualification, real encounter save authority, durable rolls/replay, cascade ordering and runtime permission settlement remain open. No runtime mount, protected gameplay, SQL, feature activation, private lab or original PR retirement.

**Next task:** exact-head CI and owner approval, then moving/attached zone geometry and sweep behavior as separately bounded mechanics; reconcile source-specific trigger/timing semantics and signed authority prior to gameplay integration.

## 2026-12-25 Central — P2-MECH-11 lingering zone condition projection

Owner-approved #414 merged normally into main `169a30f19c6b64e72dd600113c9311071d43d185` (reviewed head `189302425595377aaf63764169462c7418275f10`, six paths, 218 additions, no deletions); exact reviewed tree `89e542541bc031c7d94280d1d18d27d953a8ed9c`. Canonical reconciled checkpoint `572fb8610dde013a398f21b3c26e59d83a9972a9`. Direct-main executable `5ec38cb454dcd2f83f38ecd07ea771291cde1364` adds only a pure lingering condition shadow, validator and read-only CI wiring. Exact blobs `d14486be15e8cf5337345b3c4dca82de10f7bc28` and `cabdc397818ededefcdb92a86c046c2199ed1ef0`.

Local Node 24.24.0 PASS: reuse #414 exact candidate-bound damage saves; failure-only application, exit persistence, per-source overlap with while-inside flags, explicit remove/retain on zone ending, independent bearer start/end duration, final expiry before recovery, normal/advantage/disadvantage repeat recovery, keep/refresh, successful trigger not refreshing, immutable projections, exact recovery identity/cardinality, stale sequence and foreign source denial. Five deliberate mutants rejected (save gate, zone cleanup, duration decrement, refresh, source identity). Prior persistent zone and recurring effect validators PASS. Preserve P1, 19 tactical adapters, 48 pinned validators, historical REDs, and the dated 2026-11-12 45-draft register through #375.

This is a synthetic single-condition-per-policy proof with trusted inputs and bounds, not source-qualified spell rules, a production condition service or signed execution. Zone-end retain and expiry/recovery-before-application are explicit fixture policies, not universal concentration or timing rules. Recovery input is pre-resolved context; no permissions, immunity, mitigation, external condition reconciliation, HP changes, or actual condition writes are implemented. Condition-only saves require separate common-save extraction; moving/attached zones, source-qualified duration/stacking/refresh/recovery and concentration cascade ordering remain open. No production SQL, feature activation, protected runtime, private lab or original draft changes.

**Next task:** exact-head CI, owner review, then common save-only condition path and moving/attached-zone geometry as independently bounded mechanics; reconcile the original P2 coverage and signed authority gaps before runtime routing.

## 2026-12-25 Central — P2-MECH-10 recurring zone effect projection

Main `c778a7f46b217e8c63b0aca372bd37a9f636dff8` includes owner-approved #413; canonical reconciliation `324718565767a507c1287c1a0afa20ad09fa2cee`. Direct main-based executable `c807140575ec4b2094815ff31a9fc6ae14d0b16a` adds pure `scripts/lib/recurringZoneEffectShadow.mjs`, `scripts/validate_recurring_zone_effect_shadow.mjs`, and read-only CI wiring. Exact source blobs `e1d9905c90510004dbdc1b24e142170152de9ede` / `987bc6b78fc6b5e6d69aedb9becb84259a1de193`. Reuses #413 applyPersistentAreaEvent (exact blob 6728872241d7a42cad1b4adf3178b3e3f2074c8b), sphereMembers and controlledRolls, rather than accepting independently fabricated trigger candidates. Preserve P1, prior shadows, 19 tactical adapters, 48 pinned validators, historic REDs and dated 2026-11-12 45-draft register through #375.

Node 24.24.0 local PASS: policy identity fixed per zone, candidate-bound exact save/damage inputs, normal/advantage/disadvantage resolved contexts, full/half/zero damage with floor rounding, no-save, per-zone-event shared vs per-target-event independent rolls, fresh event roll scopes, while-inside grants independent of damage repeat policy, overlap/source-specific exit, concentration and duration cleanup, invalid/foreign/missing/duplicate inputs and sequence denial, immutable state. Five disposable mutations rejected (identity match, half rounding branch, independent dice grouping, grant source identity, expired policy cleanup). Damage is raw projection only; no HP, mitigation, save riders, reactions, real conditions, terrain or database changes.

Four unconditional while-inside condition flags and fixed dice are bounded synthetic proof, not general rule coverage. Save-gated or lingering effects, condition immunity/stacking by spell name, cross-source aggregate consumers, linked terrain, moving zones, cover, teleportation/movement authority, authoritative turn order/time, initiative and damage-induced concentration cascades (including multiple simultaneous candidates), trusted recipe compiler binding and durable ordered atomic receipts remain open. Explicit roll scopes and repeat policies must be derived from a reviewed source-qualified spell recipe at runtime, never client inputs. Failed projection returns no state; live integration needs a separate authoritative event flow to avoid rollback of accepted movement due to missing roll data. No production SQL, protected runtime, private lab, paid agents or original PR retirement.

**Next task:** exact-head CI and owner merge review, then source-specific recurring/lingering condition rules and moving/attached zone semantics as bounded follow-ups. Before live execution reconcile the full prior persistent-area gap register and test loop prevention/idempotent settlement and concentration cascade ordering.

## 2026-12-25 Central — P2-MECH-09 persistent fixed-area trigger shadow

Main `2cc89acc52a50e8fe393c61fe78c8b3eb37bd8bb` includes owner-approved #412; canonical reconciliation `37b8d171e8bfb2c9c4f5de21dd128a055adc68c8`. Direct main-based executable `15f0b0c3be910d80f54e3b48aadd633951d23f6b` adds `scripts/lib/persistentAreaShadow.mjs`, `scripts/validate_persistent_area_shadow.mjs`, and read-only CI wiring. Exact source blobs `6728872241d7a42cad1b4adf3178b3e3f2074c8b` / `cbea9bee410922c31c6ebf9bb6cabb741933350b`. Reviewed existing areaSaveShadow, encounterHex, timedEffectShadow, effectApplicationShadow, concentration shadows, decisions D9 and spell mechanics coverage. Reuse sphereMembers/hexDistance rather than duplicate geometry. Preserve original P1, prior shadows, 19 tactical adapters, 48 pinned validators, historical REDs and 2026-11-12 dated 45-draft register through #375.

Node 24.24.0 PASS: fixed sphere membership, creation/entry/exit/turn-start/turn-end candidate projection, explicit each-event vs once-per-target-per-turn policy, overlapping zones, exclusions/nonmembers, same-cast identity, adjacent synthetic movement, independent duration, exact concentration loss before trigger, no zone ID reuse within fixture, strict sequence, invalid/foreign tick denial, pre-output capacity rejection without truncation and immutable input. Five disposable mutations rejected (cleanup, repeat guard, member cap, sequence, exclusion). Local geometry source reused exact area helper blob 22b62bd264a4fbc244d871f1e0f792fa67324339. The bounds 128 participants, 16 zones, 256 zone-participant product and 256 historical zone IDs are fixture limits, not game caps.

Gap register: moving/attached zones, elevation/volumes and other shapes, line/cover and source-specific selection, forced movement/teleport/path traversal and occupancy, zone-on-target movement, turn order and out-of-combat time, per-spell trigger variants and stacking by spell name, recurring dice/save/mitigation, persistent per-zone conditions/terrain and exact exit/expiry teardown, actual authority/auth/RPC, ordered event receipts/recovery and concurrent settlement all remain open. The trusted synthetic concentration snapshot may be stale in live use; no server revision or durable replay authority is claimed. Zones emit candidates only; no damage or effect rows are written. Tick-zone is explicit abstract time and does not automatically follow turns. Missing concentration prunes before accepted events; invalid events return no state and require a separate valid sync. Source-qualified spell recipes must eventually pin trigger/geometry/eligibility and stacking rather than allow client-supplied choices. No runtime, SQL, agent, feature activation, private lab, or original PR retirement.

**Next task:** exact-head CI and owner merge review; introduce persistent per-zone effects and recurring damage/save projection separately with event/source-specific policy and safe cleanup; before live settlement reconcile the entire gap register.

## 2026-12-25 Central — P2-MECH-08 concentration casting initiation shadow

Main `e3ca92448e585fd53142029266d1d7e56cf39998` includes owner-approved #411; canonical reconciliation `a98a47d3b8ee13ecbdfb29049d8ab5d1b2bd818c`. Direct main-based executable `9151271daa6d3e8907239b1c48e5f4cd67528cbb` adds `scripts/lib/concentrationCastingShadow.mjs`, `scripts/validate_concentration_casting_shadow.mjs`, and read-only CI wiring. Exact source blobs `d50dfb443e788625896cc6e992a6d868e66ee230` / `ed272c8e9f733bb836198c795df69a2a94c62d6f`. Original P1, prior shadows, 19 tactical adapters, 48 pinned validators and historical RED discrepancies preserved. Historical 2026-11-12 register of 45 open drafts through #375 remains dated accounting.

Node 24.24.0 local PASS: accepted cast initiation immediately ends only old cast-bound effects, completion materializes pinned new cast, cancellation does not revive old concentration, independent casters remain isolated, failed completion preserves pending state, identity and stale settlement guards deny, fixture attempts bounded and inputs immutable. Four disposable mutations rejected (omitted cleanup, duplicate preflight, cancelled terminal state, settlement identity). Source: [2024 Basic Rules Concentration glossary](https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary).

This is a deterministic state-machine fixture, not live casting. The accepted-initiation and completion signals must come from an eventual authoritative server; action/slot economics, long casting concentration while pending, damage interruption, targeting, ordering, durable replay and actual zone expiry remain separate. Reject a second same-caster pending attempt until the prior is explicitly settled or cancelled (provisional fail-closed fixture policy); attempt history capacity 128 is synthetic, not an in-game limit. Prior history before fixture initialization is unknown. No runtime, SQL, role, feature flag, private laboratory or paid agent changes.

**Next task:** exact-head CI and owner merge review. Then design persistent area ownership and membership/trigger timing as separate source-only proof; pair pending-cast interruption with authoritative event processing before gameplay activation.

## 2026-12-25 Central — P2-MECH-07 concentration damage-check shadow

Main `0a354f30e7eb034d7db45913ef0ca788a0c8317a` includes owner-approved #410; canonical checkpoint `5cae46391b3f706600111c248aa21dca37040123`. Direct main-based executable `9a0b5d27f5603edd02266b08d3f3ec7368b7e8e8` adds a pure `scripts/lib/concentrationCheckShadow.mjs`, `scripts/validate_concentration_check_shadow.mjs`, and read-only CI wiring. Source blobs `b5518431a8f85b4c2dce7d8cac0350defceabbc2` / `9900318d6e44622ea9b20392bc748686b91f3523`. Node 24.24.0 local PASS: zero damage no check, floor 10, floor division, cap 30, normal/advantage/disadvantage controlled d20, resolved save bonus, natural extremes not automatic, exact cast failure cleanup, stale/foreign pre-roll denial, immutable input. Disposable mutation checks rejected missing cap, automatic natural 20, and omitted foreign guard. Preserve original P1, 19 tactical adapters, 48 pinned validator identities, prior shadows and historic RED discrepancies.

Source: [2024 Basic Rules, Concentration glossary](https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary). A further rule distinction requires a separate cast-initiation boundary: old concentration ends when a new concentration spell starts casting, not only when its effects materialize. #410 models completed synthetic starts only; it is not full cast timing. Require failed/interrupted new casting to never revive the old session. No live migration or gameplay changes.

The new check expects already-resolved damage taken and resolved synthetic save bonus/roll mode, not raw HP loss, user authority, RNG, mitigation, additional dice modifiers, ordered damage receipts, or persistent replay. ±100 bonus is a synthetic bound, not a game rule. No actual server-authoritative casting or persistent zone activation. Historical 2026-11-12 register of 45 open drafts through #375 remains dated accounting. Next: exact-head CI and owner review; separately model cast initiation/cancellation, then recurring/persistent zones and trusted combat event sequencing. No original PR retirement, production changes or private lab access.

## 2026-12-25 Central — P2-MECH-06 concentration lifecycle shadow

Main `9b63986e19082b60b7dadf63555bec2c48006fdb` includes merged #409 (bounded area correction). Canonical reconciliation checkpoint `97d61ef876bb5361d3dfe36d109b7636ce305e70`. The new executable `0b9eea0a5a8a879387ebefd787e340f4f1be4525` is a directly main-based, test-only contribution: `scripts/lib/concentrationShadow.mjs`, `scripts/validate_concentration_shadow.mjs`, and read-only preservation workflow path/step wiring. Source blobs `db44f69e7fbd82166dd45a4f80e2a070e6572089` and `f1cbbaf79bb356833baf9cc84a4d788f66f1ed02`.

Local Node 24.24.0 validation PASS: unique active concentration per caster and active cast identity, pinned recipe identity, replacement, interruption, cast-scoped cleanup, independent timed effect expiry, stale and foreign event handling, conflicts and immutable input. Disposable mutation controls rejected caster-wide cleanup, absent foreign-event guard, and duplicate active cast acceptance. Limits (32 sessions, 128 effects, 1–32 abstract ticks) are provisional fixture bounds, not gameplay rules. Damage-save outcome is a trusted synthetic input; no real roll/DC, authorization, event ordering, ever-unique cast receipt, recurring/persistent areas, or mounted/signed execution is established. No gameplay, SQL, RPC, feature activation, protected runtime, paid agents or original PR retirement. Preserve P1 and all original regression witnesses, 19 tactical adapters and 48 validator identities. Historical 2026-11-12 register of 45 open drafts through #375 remains dated accounting.

**Next task:** verify exact-head CI and owner review before merge. Then model authoritative concentration check policy and recurring/persistent area lifecycle as separate test-only slices. Production activation and original PR retirement remain held.

## 2026-12-25 Central — P2-MECH-03 bounded sphere correction

Main `aca7e14a87da0286b2a44f4fd92306cfb3c87527` includes #407/#408. Executable `4aa1908e3e784452eb2adddc608c9612837827fb` changes only `scripts/lib/areaSaveShadow.mjs` and `scripts/validate_area_save_shadow.mjs`; blobs 22b62bd264a4fbc244d871f1e0f792fa67324339 / ec9219d39dfa781d3a3b969ecefc7fd79ca96ef0. Original P1 schema, compiler, fixtures, repeat/timed/effect shadows, 19 tactical adapters, 48 pinned validators, and historic Fire Bolt/Acid Splash discrepancies remain preserved. No new workflow change: existing preservation job covers the area validator.

The new regression reproduced the original RED (over-cap recipe reached controlled dice access). The successor enforces authored point-area maxTargets before rolling, preserves Ice Knife's one selected primary and separate research-only 20-member secondary splash ceiling (P1 has no secondary max field), rejects rather than truncates, and validates the graph worst-case count before deriving an expanded per-member budget at compile time. One save plus at most one damage visit/member, shared raw dice do not remove work. Point cap 20 => 41 operations; impact cap 20 => 43 including primary hit path; capped point 2 => 5; global 256 candidate/operation guard retained. No gameplay balance/cap decision implied. Future generalized recipe schema should distinguish selected vs affected caps.

Local exact-main input materialization (14 Git blob hashes checked) and Node v24.24.0 RED/GREEN: area exact/over-cap cases, both impact paths, no dice access on rejection, ineligible/out-of-area exclusion, 256/257 candidate boundary, graph/expanded budget and empty damage branch passed. P1 schema/preflight (12 synthetic families), repeat, timed, application regression validators passed locally. CI on final branch pending; no signed casts, DB, RPC, production activation or original PR retirement. Historical 2026-11-12 register of 45 open drafts through #375 remains dated accounting.

**Next task:** verify final exact-head preservation, scope and handoff gates then owner review; after accepted integration, proceed to concentration/persistent effect lifecycle design with selected/affected budget distinction preserved.

## 2026-12-25 Central — #408 P2-MECH-05 effect application shadow, reconciliation

Main `f694cda48b55340ea4b26c205a8a57ebedcf3e68` includes #407. #408's reconciled executable `68366bb599c98ec9a787c6a75fca67855840b42d` retains exact tree `e3dcafc173982efd64a3d3356cbebfb59479cb16` from the reviewed head `c1a8c2569a767b4a16ba0998e76d93e26b64a7ff`. Three executable paths, 73 additions, zero inherited extras; [source job](https://github.com/bob8675309/DNDNEXT/actions/runs/51862754564/job/160341334229) passed source-scoped application, refresh, rejection, hypothetical cross-source replacement, removal, idempotent absence, 128-effect capacity and immutable mechanical identity. Original 19 tactical adapters and 48 pinned validators preserved.

The fresh source inventory and handoff gates rejected missing PR body sections and fresh handoff documents; this receipt and the written scope fix those process omissions only. Final exact-head CI remains pending. No authorization surface, gameplay, SQL, hosted data, activation, signed cast or original PR retirement. Keep the historical 2026-11-12 register of 45 open drafts through #375 as dated accounting, not a live count.

**Next task:** verify every exact-head check on #408, then normal owner-authorized source/test-only merge if all applicable gates pass; reconcile canonical records before the separate area cap/operation-budget correction and concentration research.

## 2026-12-24 UTC — P2-MECH-03 area and saving throws

The dependent shadow uses the existing tactical hex helpers and P1 recipes.
Acid Splash includes eligible creatures automatically in the selected sphere.
Ice Knife resolves the same impact area on hit and miss. Controlled saves
share damage rolls and exercise full, zero and Fireball's rounded-down half
damage. Boundary, empty area and invalid target cases passed locally.

Next task — review alongside #405, then review signed parity separately.
The historical 2026-11-12 register of 45 open drafts through #375 remains
the reference for accounting across the original PRs.

## 2026-12-23 UTC — P2-MECH-02 repeat and roll scopes

The [repeat shadow](pr-integration/README.md#p2-mech-02) passed locally for
20 character levels and eight slot levels. D7 gives 2024 definitions priority,
D8 separates ruleset selection from content eligibility and D9 shares mechanics
across creators and combat. Original scope accounting follows the 2026-11-12
register of 45 open drafts through #375. #404 remains independently gated.

Next task — review deterministic traces before extending impact geometry.

## 2026-12-23 UTC — P2-MECH-01 read-only inventory

The [#309 contribution ledger](pr-integration/README.md#p2-mech-01) records
the 31 families and 39 XPHB examples from canonical checkpoint 44837f8e.
The original audit passes on its own combat text and reaches the expected
RED on main at the historical beam preview marker. The independent check
verifies the 19 adapter keys and keeps the Acid Splash and Fire Bolt gaps
visible. The 2026-11-12 register of 45 open drafts through #375 remains
the historical accounting baseline.

Next task — review this draft before a synthetic repeat and roll-scope proof
across Eldritch Blast and Scorching Ray. Hold activation and original retirement.

## 2026-12-23 UTC — #312 Fire Bolt shadow validation

Executable d5575a68af3bc3eebf514d9b324c75ddf446553d reproduced the approved
preview tree 783094d78f6bdb79f41eb13b5f38d8810f6ce1c9 on ea05a235. The
source-original fixture and validator passed 12 level cases and 10 controlled
attacks, retaining four level and three damage discrepancies. The broader
seven-route test passed on #312 and failed on main at the held Eldritch Blast
staging flag assertion. See the [contribution ledger](pr-integration/README.md#p2-fire-bolt-shadow-contribution).

The historical 2026-11-12 register of 45 open drafts preserved through #375
continues to account for the original #312 contribution.

**Next task** — review the test-only draft and its read-only preservation job.
Keep the original #312 staging dependencies held. Gameplay acceptance remains separate.

## Eldritch Blast assertion package pending owner review

From main 39b39adf, preserve the [two shared #309 and #312 test files](pr-integration/README.md#pending-partial-extraction-from-309-and-312)
identified at canonical checkpoint a588c249. Run
`node scripts/validate_eldritch_blast_signed_in_assertions.mjs` in the existing
read-only preservation workflow. Synthetic records exercise repeated targets,
temporary HP, Action, version, log identity, replay and corrupted results.
No signed cast, gameplay change, database access or activation is included.

For scope accounting, #309 and #312 belong to the 20 original drafts in the
2026-11-12 register of 45 open drafts preserved through #375. These historical
counts predate this extraction. Credit the shared pair once and retain both
original head inventories for the remaining work.

**One next task** — review the draft diff and preservation job with the owner.
Keep both originals open. Reverting the test package requires no data changes.

> **2026-12-20 Central — draft #401, dormant application only.** The 12 application files at 4092a4b41b0d049a50826a7a4d5044a3f83246ae are unchanged from [signed review](https://github.com/bob8675309/DNDNEXT/actions/runs/50715047037). Original G2, Story and shared regression inputs are isolated from the signed successor reader. Default /npcs editing passed locally with synthetic transport. Exact-head CI pending. No production activation or database change.
>
> **One next task** — verify the final #401 checks and retain the draft for owner approval. Do not merge or activate.

> **2026-12-13 Central — resume primary engineering, not workstation setup:** observed main `c712b4627b9879319eb0bb91098c6fea8bfb12dc`; owner primary [C33 canonical application integration](https://github.com/bob8675309/DNDNEXT/tree/agent/c33-canonical-application-integration-20261203) at `70afcc868ac7d5adffd5db857cf6234c2109cbe5` (no open PR on that branch). Verified exact-head 12 successful checks, one skipped Supabase Preview; actual [inventory/shared commerce job](https://github.com/bob8675309/DNDNEXT/actions/runs/48822492021/job/150114830424) emitted all ten C33SHARED-COMMERCE markers including PRESENTATION, BUY, SELECTION, MANAGER, ACTOR, UNKNOWN, PRESERVATION, CLEANUP, and stopped disposable Supabase. This resolves the Dec 11 pending test-only reduced-motion correction, not release acceptance. **Next engineering task:** reconcile checked-in G2 and shared Profile host composition with explicit default-OFF activation gates and preserve historical baseline/current successor validation routing; review current main ancestry first, then branch-local handoff and original tests. Do not repeat the completed commerce investigation without drift. Original #345/#379/#309/#312/#325 remain held; #325 last. No production SQL, gameplay activation, map/town/tactical changes, PR retirement, other-agent writes or paid work. Re-fetch live refs before use.

> **2026-12-13 Central — owner clarified migration complete for normal development:** GitHub and connected cloud services remain authoritative; the old PC and backups remain available, historical local checkout was behind, no previous VS Code configuration or active Blender/sprite work needs migration. The new Windows workstation is an optional additional execution environment, not a database recovery project or prerequisite for development. See [Windows development](LOCAL_WINDOWS_DEVELOPMENT.md), [hybrid workflow](CONNECTED_DEVELOPMENT_WORKFLOW.md), and [copy-ready takeover prompt](DEVELOPMENT_TAKEOVER_PROMPT.md). Local schema/catalog restoration passed; signed Auth, Storage/Realtime and full external network isolation remain unverified. Keep the persistent sandbox stopped when not needed; no further reconstruction unless a concrete task requires it. No new production, agent, private-source transfer or release authority.

> **2026-12-08 Central — #398 ancestry-only reconciliation onto current main; exact original executable tree preserved.** Prior exact draft head 77e0393ee09762df3caef635c2c1d073c22fc24c, actual signed jobs 146337626176 (30 shared NPC/metadata/print/shop/crafting-recipient markers), 146337626129 (11 I1C and seven Story markers), 146337626115 (original global G2 source/role/focus/actor/retry browser), verified original restore and disposable cleanup. Main 03fe687acbdbcc6e5ba5f905c9a4f9ba830428d9, common ancestor 73bccd166d0b602de15e683be350527552d24710; six newer main commits changed only seven docs, exactly two overlapping handoff files. The owner directed continuing integration/closure, and this ancestry refresh is on the existing owner-authorized isolated #398 branch only, not merge to main or rebase/retirement. Original 43 non-handoff #398 paths retained byte-for-byte; five nonoverlapping main policy/docs blobs adopted exactly; ACTIVE_WORK retains full current main plus prior #398-specific prefix, HANDOFF_LOG retains full current main prefix followed by every original #398-specific appended receipt and this exact reconciliation receipt. The current Dec 2 exclusive-branch policy remains binding. No gameplay/SQL/runtime change from prior executable draft, no source rewrite, no new feature or full application acceptance; all held client/role/Stage4/Forge and crafting transaction gates remain. Primary research now 0b9ab8c9d1f3e1247a6f9da37ba46ec1db5e9a49 exact C33TX-332–347 passed; not a release prerequisite for independently accepted Profile presentation. **Next task:** verify fresh exact-head ordinary and trusted PR checks and actual signed jobs, then reconcile application activation dependencies and manager/draft preservation; request separate approval for material merge or production release. No hosted SQL, production deployment, map/town edits, other agent work, billing changes, or original PR retirement.

> **2026-12-06 Central — selected metadata accepted; scoped read-only crafting recipient candidate prepared.** Parent 4bdb59994f7cb300ca77eb562ed0dfb7093090a9 actual job 146327350188 all 24 C33META/NPC/PRINT/SHOP markers and cleanup; 12 applicable checks green, 3 skips. New local-only canonical recipient projection uses current selected provider service and inventory permission; no raw Sheet/tags/accounts, no legacy fallback. Unmounted candidate has explicit error/empty/Retry and refuses original unsafe workspace unless source-pinned read-only scratch transform present. Original 822KB workspace preserved unchanged, original recipe UI in scratch uses static catalog and no global DB client or writers, exact restore. [Dossier](research/C33_CRAFT_RECIPIENT_READ_BOUNDARY_2026-12-06.md). C33CRAFT-01–06 and inherited signed cases pending. Delivery remains held: original June account and August canonical character ownership differ; no original completion/attempt/plan writer acceptance. **Next:** actual exact-head signed test logs/cleanup, then source-original canonical delivery and writer review. No hosted SQL, protected app/map/town, deployment, main merge, agent or paid changes.

> **2026-12-06 Central — isolated selected metadata/craft capability prepared.** Parent 4d8a3edc20c3b9cdba408f29b3806d0a5cb93dbf actual signed 19 markers and teardown accepted. New guarded research-only selected RPC and current scope/wrapper use server allowlist + canonical explicit service precedence; disabled merchant metadata, visible last-seen, no raw tags/Sheet. Extend existing signed test C33META-01–05, 13 parity specimens, anonymous guest, focus revoke and delayed response. Original CraftingWorkspace broad characters SELECT still present and pinned; no actual craft entry or commerce acceptance. [Dossier](research/C33_SELECTED_PRESENTATION_AND_CRAFT_SCOPE_2026-12-06.md). New CI pending; no active application, hosted SQL, map/town, deployment, main merge or agent changes. **Next:** inspect actual signed markers and inherited gates, then scoped nested crafting reader.

> **2026-12-06 Central — merchant navigation test syntax correction.** Exact-head 4f215d9faaa9c7e15cc8e38f2154d6f5438b1999 failed actual job [146317530114](https://github.com/bob8675309/DNDNEXT/actions/runs/47723872540/job/146317530114) during Node22 syntax validation: extra closing parenthesis in new C33SHOP-01 assert.equal call at line 70. Database/browser steps skipped; teardown passed. Correct only the extra parenthesis, preserve all assertions/markers, original source and candidate blobs. Fresh signed execution required; no runtime or release acceptance. **Next:** inspect fresh C33SHOP and inherited signed markers/teardown, then selected metadata/craft authority. No hosted SQL, protected changes or merge.

> **2026-12-06 Central — isolated merchant Return navigation prepared.** Parent 86087adb7b4cb990cde8ab07503fe72398384880: actual C33NPC-01–07, C33PRINT-01–10 and cleanup reverified. Exact historical P4A/P4B blobs recovered; unmounted C33MerchantReturnCandidate equals current original MerchantPanel plus historical return control, imported only by isolated NPC candidate. Fresh C33SHOP-01/02 source-equivalence and signed navigation tests pending; no commerce acceptance. [Dossier](research/C33_ISOLATED_MERCHANT_RETURN_2026-12-06.md). **Next:** verify exact-head inherited and C33SHOP markers/teardown, then selected safe metadata and canonical craft capability contract. No hosted SQL, protected map/town edits, activation or merge.

> **2026-12-06 Central — shared scope signed accepted; isolated fresh Print composition prepared.** Parent ff34e2aef0ae90443d479b34b06960975a26e8d2: C33NPC-01–07 and teardown actual [146283764418](https://github.com/bob8675309/DNDNEXT/actions/runs/47713297668/job/146283764418), all 14 exact-head runs green. New scoped print candidate preserves current original renderer, two current-authority + source-freshness guards, pending-popup invalidation; extends shared signed browser with ten real Print cases. [Scope](research/C33_SCOPED_OFFICIAL_PRINT_COMPOSITION_2026-12-06.md). **Next:** verify actual composed exact-head C33NPC and C33PRINT evidence, resolve failures before metadata/tab/draft/manager integration. No production SQL, protected map/town edits, activation or merge.

> **2026-12-06 Central — isolated shared NPC scope prepared.** G2 688765f9667650a483e66fb605f623cd6586a28e signed green; new unmounted #345-derived NPC/interaction scope, exact historical roles/source custody, signed same-mounted original raw-prop RED vs candidate GREEN pending. [Scope](research/C33_ISOLATED_SHARED_NPC_SCOPE_2026-12-06.md). No changes to active map/town/wrapper/NpcPanel or SQL. **Next:** actual signed markers and cleanup; fresh Print, merchant/craft metadata and manager compatibility remain held.

> **2026-12-06 Central — isolated G2 successor prepared.** Original #398 PC fallback and prior Story executable preserved unchanged; exact historical G2 generator/static/browser archived, checked-in unmounted C33 candidate with authoritative roster, no raw fallback and visible retry vs Forge on failed RPC. [Scope](research/C33_ISOLATED_G2_PLAYER_PROFILE_2026-12-06.md). New actual signed local Next/Chromium test pending. **Next:** verify signed intermediate RED, new Retry, inherited role/focus/actor cases and teardown; do not mount until coordinated shared Profile/role cutover. No protected changes or hosted SQL.

> **2026-12-06 Central — owner-authorized isolated shared Profile compatibility.** Main `73bccd166d0b602de15e683be350527552d24710`, original #345 `4f5f8ff7587aff1a68f21581ad68a4752789f54a`. First slice exact original Player Profile safe fallback plus unmounted actor-scoped creator Story successor, original RED and mounted signed successor browser rehearsal, no protected map/town/shared wrapper/manager change or hosted SQL. [Source scope](research/C33_SHARED_PROFILE_FIRST_SLICE_2026-12-06.md). **Next task:** verify actual new exact-head signed original RED and successor GREEN, preserve all inherited checks, then reconcile NpcPanel and manager separately. No merge or gameplay release authorized.

> **2026-12-06 Central — #392 documentation reconciliation, not a domain handoff.** Owner directed proceeding with the reviewed documentation-only reconciliation. The November 27 cap removal and December 2 bounded parallel development policy apply; earlier single-slot restrictions are historical. The owner-selected current C33 primary branch is `agent/c33-canonical-application-integration-20261203` at observed `f64f5c45ff8336e4d12025d797532c5a0e7628db`; draft #398 observed `77e0393ee09762df3caef635c2c1d073c22fc24c` remains HOLD. Main `73bccd166d0b602de15e683be350527552d24710`. This documentation change does not move the domain task, change role ownership or authorize private source transfer, hosted SQL, held feature merge, or gameplay. **Next task for #392:** inspect fresh exact-head documentation and trusted source/continuity checks, then evaluate ordinary low-risk merge gates. Domain task remains private crafting transaction rehearsal subject to authorization and verified private execution. December 1 Forge 10E and November 27/December 2 task snapshots below are historical; the latter policy remains binding. No reset or agent action taken.

> **2026-12-06 Central — #396 merged by explicit owner approval; #397 retarget/revalidation.** Main `555218ea421b4dd4cc1eb544a3dd6f01e7d745af` exact tree `fd4d809a242cd2009bf59f27dd4291a5e0d1e72f` identical to prior #396 `ab0aa6d6bd5177d4b1aa1a0e7aefbb046e8d91e0`; #397 retains original three signed source blobs and unchanged seven-path immediate boundary. Prior #397 head `98bc91c4e72405eaebbeb3ed9dd9d465d152e6db`; this child ancestry refresh records main as second parent and updates only two handoff docs, triggering fresh ordinary signed and trusted checks. Original I1C signed run 47690142842 passed 11 markers and cleanup at previous head; no new target-specific claim yet. **Next task:** inspect fresh exact-head signed and trusted jobs, then seek separate #397 source/test-only merge approval. No runtime or production SQL activation, protected map or agent changes.

> **2026-12-06 Central — original I1C Story-intent source/test extraction.** This is a held draft stacked on #396 `ab0aa6d6bd5177d4b1aa1a0e7aefbb046e8d91e0`, not a runtime branch. Original historical signed SQL/test/dossier exact three blobs from `3a71ba7ea03ef98a868994eb56f686819398190d`; independent local-only workflow pins twelve inherited inputs and three new sources, uses original alternate bootstrap, explicitly defers original UI guard with held client files. Canonical `196b15c0d89b7a4c8a17b2fd5d6cd4b8fa8d05a9` signed mounted four acknowledgement successors and all five workflows passed. New child CI pending. **Next task:** verify actual original eleven I1C signed markers, cleanup, full inheritance and trusted gates; coordinate client/SQL review separately. #396 remains held; no production SQL/deploy/merge or map/agent changes.

> **2026-12-06 Central — #396 source-slice closeout / validation HOLD.** Original child `9ee2938bbc5173d4994ecaab2f8e3fda2e4694fe` has seven additions only against main `aa8aa093cbc49bfd5c2cf2236a0d6019c1f05cbd`; complete nontruncated trees 2106 vs 2099 blobs, former parent and main tree `ce04f3f11be4deac4a6a555d437fbcb627618fb3` identical. Prior exact-head atomic run 47629578263 passed C3ATOMIC00/01/02 and cleanup; post-retarget trusted audit and handoff runs 47668998011/47668996521 failed before creating jobs. Both workflows enabled; same startup pattern across recent #379/#395/#396 pull_request_target runs; cause unresolved. Correct missing five-section PR body and authored branch-local receipt without changing seven original package blobs or checks. **Next task:** verify exact new head ordinary and trusted CI; resolve startup blocker and obtain separate source-package merge approval. No hosted SQL, gameplay activation, map change or retirement. Primary integration continues on its separately owned canonical branch.

> **2026-12-03 Central — C3.3 independent PDF consolidation.** Exact original PDF layout and visual regression, based on merged Forge main. [Source custody and review](research/C33_PDF_CONSOLIDATION_2026-12-03.md). **Next action** is draft review of the PDF-only slice after exact-head visual and production build checks.

> **2026-12-03 Central — PR #393 conditional merge approval.** Independent review confirmed the ten exact accepted Forge blobs and actual signed evidence at `62c189c2`. The owner approved merge after remaining gates. Documentation-only receipt corrects explicit next-action wording. **Next action:** verify revised exact head and trusted continuity/source gates before normal merge. #345 and #379 remain held.

> **2026-12-03 Central — Forge core main-based consolidation.** Exact ten-file Forge corrections and their focused regression closure extracted from canonical research onto current main. [Scope, preimages and release review](research/I2J_FORGE_CORE_MAIN_CONSOLIDATION_2026-12-03.md). **ONE NEXT** · independent owner review of the draft and exact-head checks before any merge.

> **Historical #392 policy receipts (November 27–December 2; task pointers superseded, policy as clarified above).**

> **2026-12-02 Central — owner-authorized bounded parallel development:** The global one-active-Codex-assignment rule and global unknown-activity veto are superseded. Existing A/B/C and the primary owner workstream may work concurrently on their exclusive branches with isolated mutable resources. One writer per branch/worktree; verify own identity, live HEAD, clean state, pinned objects, resource isolation and ownership; stop on actual or uncertain same-resource conflict. Unknown global activity alone is not a blocker. Use non-force expected-head updates. Shared integration changes, production and releases retain prior coordination/approval gates. D supervises independently, no dispatch. No schedule, role, permissions, billing, or scope expansion; included capacity only. All previous records are historical where inconsistent. [Current policy](CODEX_DELEGATION_WORKFLOW.md#10-owner-approved-bounded-parallel-development--december-2-central). **ONE NEXT:** owner Forge tranche 10E, separate from A/B/C. Source-only preflight, signed integration pending.

> **2026-12-01 Central — Cloud engineering workflow documentation:** A/B/C replacements configured, B actual scheduled commits and CI verified, A/C first delivery acceptance pending. D remains ChatGPT independent supervisor. Registry `8d35b5637b302ab630bc3a78377e0fb4513f7e1e`; same config, three distinct executors/threads, original prompts/schedules preserved. Main observed `be1b20d9`; six open PRs (#309/#312/#325/#345/#379/#392). Owner Forge candidate `6784dd80` four exact-head workflows green; next domain work tranche 10E equipment/controlled transfers. **ONE NEXT for this docs PR:** exact-head checks and low-risk merge review, no gameplay merge. [10E source preflight](HANDOFF_LOG.md#2026-12-01-central--owner-forge-continuation-preflight-read-only-not-10e-acceptance) records actual pinned source and distinct P7 equipment-management dependency. No task, production, billing or protected source changes in this amendment.

> **2026-11-27 Central — latest owner Codex authorization, no daily cap:** [policy](CODEX_DELEGATION_WORKFLOW.md). All four active role prompts updated and verified, schedules and ownership unchanged; prior SIX/TWO caps superseded, one active coordinated task, up to two existing included resets authorized (none redeemed here), no purchases. PR #391 merged to main be1b20d; 31 held original PRs after merge. Owner-submitted Magic Initiate Cloud task verified historical signed 20/20, separate research branch. **ONE NEXT for this docs change:** exact-head CI and normal low-risk merge gates; domain work and PR consolidation continue in parallel. No runtime or release change.

> **2026-11-27 Central — Codex manual review verified; active efficient usage:** [policy and exact receipt](CODEX_DELEGATION_WORKFLOW.md#7-verified-integration-receipt--november-27-central). PR #391 exact 14a4322 manual request completed no major findings, seven CI runs successful. Four live prompts verified updated, SIX/day shared, ONE active, original schedules unchanged. D reconciles pilot and coordinates next useful assignment; direct Cloud launch unverified. **ONE NEXT:** exact-head documentation validation/normal merge gates. No production, paid service, private transfer or domain changes.

> **2026-11-27 Central — owner increases shared Codex allowance to SIX/day:** [delegation policy](CODEX_DELEGATION_WORKFLOW.md). Four active agent prompts updated and read back; all enabled states, schedules and role boundaries preserved. Retired tasks remain disabled. Owner settings screenshot confirms repository listed and inherited automatic review on PR open, not an actual connector-triggered review receipt. ONE active, no new billing; direct launch/pilot unverified. Prior docs head 60fa209 six distinct workflow names green (seven runs); new docs checks pending. **ONE NEXT:** verify exact-head documentation checks and low-risk merge gates; coordinate first useful review pilot within known allowance. No domain task change.

> **2026-11-27 owner-directed Codex workflow documentation — not a domain task change:** [CODEX_DELEGATION_WORKFLOW.md](CODEX_DELEGATION_WORKFLOW.md) records the published private environment and selective delegation. Four live role prompts amended and verified, schedules/ownership unchanged; no attached environment or direct launch/review verified. **Next single documentation action:** verify this docs-only PR's exact head and normal merge gates. Domain work continues independently. No protected changes, hosted SQL, new billing, launch or deployment.

> **2026-11-26 docs gate repair — historical evidence only:** the 2026-11-12 register of 45 open drafts (pre-#375 merge) remains immutable; #375 safely merged source-preservation docs/CI later. This historical anchor is retained for the existing static register gate, not current PR counts or priorities. **Next single action:** revalidate PR #390 after documentation-only evidence-order correction, merge only after checks under LOW_RISK_MERGE_POLICY.md. Domain work stays independent.

> **2026-11-26 later owner direction — low-risk merge exception:** [LOW_RISK_MERGE_POLICY.md](LOW_RISK_MERGE_POLICY.md) records standing authority for verified minor non-disruptive merges, not protected systems or scheduled agents. This docs-only PR #390 is a candidate for that exception. **Next single action:** verify exact revised HEAD, full docs-only diff and relevant checks; merge only if all standing-policy gates pass, then verify target and ordinary Vercel auto-deployment. No domain task change. Follow [NEXT_CHAT_START_HERE.md](NEXT_CHAT_START_HERE.md) and [PHASED_DEVELOPMENT_CHECKLIST.md](PHASED_DEVELOPMENT_CHECKLIST.md).

> **2026-11-26 docs-only onboarding refresh — not a domain task change:** [NEXT_CHAT_START_HERE.md](NEXT_CHAT_START_HERE.md) and [CONNECTED_DEVELOPMENT_WORKFLOW.md](CONNECTED_DEVELOPMENT_WORKFLOW.md) route to the owner-selected branch and actual workstream. This branch is the documentation candidate only. **Next single action:** verify this docs-only diff and exact-head checks; await separate merge approval. Independent I2J, C34 and other research priorities are unchanged; no production or agent changes. Historical main task below is not the live domain queue; retain [PHASED_DEVELOPMENT_CHECKLIST.md](PHASED_DEVELOPMENT_CHECKLIST.md) and old phase records.

> **NOVEMBER 15, 2026 — MAIN SOURCE-ONLY T28-P0 MERGED, T28-P1 SIGNED RESEARCH GREEN; T28-P2 NEXT (C34 HELD):** [PR #387](https://github.com/bob8675309/DNDNEXT/pull/387) **merged main `4e3530ae3e16ded1e069614181410513d86bd8c1`** after its dedicated original 7/7 Node22 actor/merchant request epoch source tests [#43741813984](https://github.com/bob8675309/DNDNEXT/actions/runs/43741813984), tactical/Class/registry, corrected full inherited source audit [#43741930842](https://github.com/bob8675309/DNDNEXT/actions/runs/43741930842) and handoff checks PASS. Initial PR heading-completeness audit #43741813692 RED was preserved and **corrected**, not bypassed. Source-only original blob parity checked main for `utils/c34/actorRequestEpochCandidate.mjs` `0ec38f07...` and `test_t28_actor_epoch_candidate.mjs` `96fd56e9...`; current original MerchantPanel `22e4d081...`, useWallet `f34b99f1...`, protected MapPageClient `61f8738d...` unchanged, helper **NOT imported by gameplay**. Vercel auto `dpl_CHaEmXChRCD7N379idrZJjDijVYT` READY at exact matching main SHA. [Verified complete extraction decisions](research/T28_P0_MAIN_SOURCE_ONLY_EXTRACTION_2026-11-15.md). Held [#379](https://github.com/bob8675309/DNDNEXT/pull/379) genuine signed research T28-P1 #43740525687 passed real local original mounted unsafe scratch RED vs separate guarded GREEN, actual GM GP 79, account/merchant switching, true original PDF; **not a deployed UI leak**. #379 remains OPEN/DRAFT (along with original #309/#312/#318/#321); 42 live open PRs. **ONE NEXT DOMAIN TASK T28-P2:** non-map isolated source-authentic real original MerchantPanel and useWallet guard candidate with true signed mounted consumer/role/purchase integrity, no world map, hosted Stage1–3 SQL or merchant/GP production write. **ONE NEXT CONSOLIDATION TASK:** file-by-file verify other original PRs and merge only independently source-complete slices. This new docs-only closeout's CI is PENDING separately. Preserve all older main handoffs below as dated history.

> **NOVEMBER 15, 2026 — CLEAN-MAIN SAFE T28-P0 SOURCE-ONLY EXTRACT CANDIDATE, OWNER-PRIORITY OPEN-PR CONSOLIDATION:** The owner wants small fully reviewed original PR slices merged and source-complete originals retired, never a wholesale risky #379/#345 SQL/World Map merge. On held draft [#379](https://github.com/bob8675309/DNDNEXT/pull/379), T28-P1 **genuine signed persistent nonmap** original MerchantPanel/useWallet RED vs guarded scratch GREEN, same-actor merchant switch and outsider identity, all original T1–T27 + PDF PASS at executable `a0bb5a0990a1a4c5edb25a1aee2245a985e5dbf5`, [true signed CI #43740525687](https://github.com/bob8675309/DNDNEXT/actions/runs/43740525687), [source-negative #43740525703](https://github.com/bob8675309/DNDNEXT/actions/runs/43740525703). **This was intentionally unsafe persistence in disposable test; not evidence production currently leaks.** A [fully source-pinned independent pure T28-P0 epoch guard candidate](research/T28_P0_MAIN_SOURCE_ONLY_EXTRACTION_2026-11-15.md) now proposes **only two original identical research blobs** `utils/c34/actorRequestEpochCandidate.mjs` and seven-case `scripts/integration/c34/test_t28_actor_epoch_candidate.mjs` plus free Node22 CI and current handoff/audit docs onto CLEAN main `8787d5c3dc11a4871985cea8a8dcbe16fa33102e`. This source is **UNMOUNTED** (no production import) and CANNOT secure live merchant/wallet until separately scoped original-component patch. Original main MerchantPanel/useWallet/owner-protected MapPageClient SHA pinned unchanged. **P0 clean-main PR exact-head source/CI/merge PENDING at authoring.** Original source-only #347/#349 fully retired through main #384, historic spell depth corrected and merged through main [#386](https://github.com/bob8675309/DNDNEXT/pull/386), held #309/#312 remain OPEN; 42 open PRs at last live check. **ONE NEXT PR TASK:** validate source-only PR and merge if original source/Node/Tactical/PR audit tests pass, then record exact main SHA/Vercel READY, no production feature claims. **ONE NEXT DOMAIN TASK:** held C34 T28-P2 nonmap original merchant/wallet source guard and signed browser; hosted SQL/map/real buyers/backup restoration all HOLD. Older historical main entries preserved below.

> **NOVEMBER 15, 2026 — OWNER-REQUESTED #346 SPELL DEPTH CROSSCHECK (MAIN DOCS-ONLY REVIEW):** The already **merged** original [#346](https://github.com/bob8675309/DNDNEXT/pull/346) `8e4c4ca55d69...` changed **11 documentation/AGENTS/registry paths**, no cast implementation. Direct inspection of all original patch files and 2026-11-07 full phase/dependency docs uncovered a deeper source-preservation obligation: **19 deployed 2024 XPHB adapters and 48 validator paths** are existing reference behavior; held original #309's **391 XPHB catalogue rows, 24 attack-field spells/22 special cases and 8 nonattack cases** are taxonomy only; #309's inaccurate Acid Splash limited-target tag and 2024 cantrip total-character-level vs original `classLevel` source need explicit release tests; #312 holds **seven deployed spell shadow references plus held Eldritch Blast**, auth, replay/locks, NPC delegation and private spell visibility. Already closed original #347 covers only six exact-main **nonexecuting P1** source paths; do **not** retire or wholesale merge #309/#312. [Full source-linked #346-to-#309/#312 mechanics audit](audits/PR346_SPELL_ENGINE_REQUIREMENTS_NO_LOST_DEPTH_2026-11-15.md) and [entire 47/65 original files audit](audits/SPELL_ENGINE_AND_ORIGINAL_PR_NO_LOST_WORK_AUDIT_2026-11-12.md). This audit fixes **documentation emphasis**, no new backend spell implementation or new production test. **MAIN DOCS-ONLY PATCH/CI IS PENDING** at authoring; earlier main merges #384/#385 source-only and exact T28-P0 `26c2a5...` six workflows remain independently verified. **ONE ACTIVE DOMAIN TASK STILL C34 T28-P1** genuinely signed persistent nonmap merchant stock/wallet; protected world map/Stage1–3 SQL/actual Spell Engine and independent Postgres+340 Storage restore HOLD. Preserved original older main entries below.

> **NOVEMBER 15 — ORIGINAL SOURCE-ONLY PR BACKLOG: VERIFIED TWO CLOSED, MAIN SOURCE MERGED:** [#384](https://github.com/bob8675309/DNDNEXT/pull/384) completed the safe independent integration of **seven exact original #349 offline Forge trigger-ledger/receipt/CI source files** while preserving the main handoff; [#347](https://github.com/bob8675309/DNDNEXT/pull/347) **six original P1 spell-recipe source blobs already identical on main**, old task docs correctly superseded. Both original drafts **closed, not falsely marked GitHub-merged**; live open count **42**. Main commit `5400bc8496bf1461b85d6a45a504ed4a50973ab4`, original #384 **8/8 GitHub workflows GREEN**, auto Vercel `dpl_FbT16AdveMYBEch11gCN2Zwx3Fzg` **READY**. See [all eight/nine original changed-file dispositions and held future work](audits/SOURCE_ONLY_PR_347_349_CONSOLIDATION_2026-11-15.md). Forge ledger scanner **17/31** is dated fixture text, **NOT** later C34 co-resident 29/31 or production restore; #309/#312 live Spell Engine and other feature PRs remain open. **ONE DOMAIN NEXT TASK C34 T28:** actual mounted NON-MAP manager/town/inventory Profile→shop→wallet actor/request lifecycle and original held #345 compatibility; owner-protected world map/hosted SQL/independent Postgres+340 Storage restore HOLD. **This docs-only reconciliation's exact HEAD CI/auto deploy have not yet run; claims above are for merged #384 `5400...`.** Historical candidate notes below preserved.

> **2026-11-15 — SOURCE-ONLY OPEN-PR CONSOLIDATION CANDIDATE (NOT GAME RELEASE):** Owner directed progress toward merging and retiring existing PRs **only after full source preservation**. [Full #347/#349 source disposition](audits/SOURCE_ONLY_PR_347_349_CONSOLIDATION_2026-11-15.md) checked original draft #347 all eight paths: **six** pure spell-recipe/schema/preflight source files already **exact Git blob copies on main**, including its Node22 workflow; two historical `ACTIVE_WORK`/`HANDOFF_LOG` source snapshots are superseded by current task handoff and preserved by immutable PR commit reference. Original held #309/#312 Spell Engine gameplay remains unreleased. Original #349 nine paths: **seven offline Forge source/diagnostic/docs files** absent on main and proposed as original exact blob copies, while both historical handoff snapshots must not replace newer main data. These seven contain no runtime map/gameplay, SQL execution, paid AI or hosted calls; their real 31-trigger source coverage and three JWT receipts are historic evidence, not full trigger acceptance. **PENDING exact-head source/CI and reviewed scoped merge; do not label PR #349 integrated or close either original PR until verified.** C34 [#379](https://github.com/bob8675309/DNDNEXT/pull/379) **T28 next** nonmap mounted Profile/shop/wallet actor/race research, signed T27 at `a4d5cd9...` succeeded; protected world map/hosted SQL/DB+340 Storage recovery/feature PR merges remain HOLD. All old main handoffs preserved under this overlay.

> **NOVEMBER 15, 2026 — MAIN PERMANENT HANDOFF ROUTER RECONCILIATION (DOCS-ONLY):** The [canonical new-chat entry](NEXT_CHAT_START_HERE.md) is now an evergreen **LIVE PR → ACTIVE BRANCH → latest `ACTIVE_WORK.md`/append-only `HANDOFF_LOG.md` → exact source/CI** protocol. Older main-file T27 pointers were historical and became stale after held C34 #379 T27 completed. At this exact checkpoint C34 [T27 original-vs-held #345 matrix](https://github.com/bob8675309/DNDNEXT/blob/research/c34-clean-main-privacy-forge-joint-source-20261112/docs/research/C34_T27_SHARED_PROFILE_SHOP_STOCK_WALLET_CONSUMER_MATRIX_2026-11-15.md) is green in disposable signed source: executable `a4d5cd9bd6f27d07fddb9ef16c4d3539ba38cc25`, genuine PG17/GoTrue/Next/Chrome/PDF [#43731000556](https://github.com/bob8675309/DNDNEXT/actions/runs/43731000556) and all five other exact-source workflow checks succeeded. C34 draft branch docs-only receipt head `95263d7387ecd2db00f218bb19c5f5eef54ee5e5` itself passed six process/source checks. The metadata index lists 44 PRs at dated 2026-11-15 UTC capture; not their feature/CI acceptance. **ONE NEXT DOMAIN TASK:** T28 source-authentic NON-MAP mounted Profile/town/inventory/shop/wallet actor and delayed-response readiness; owner-protected world map, hosted SQL, full PR dispositions, independent Postgres+340 Storage restore and production release HOLD. **This process-only main documentation change has no app/runtime/SQL/map code. Its own exact-head CI/production docs-only deployment are PENDING at authoring.** Follow live branch evidence, not this dated snapshot.

> **NOVEMBER 15 — VERIFIED CONTINUITY PROCESS CLOSEOUT (CURRENT MAIN):** Docs/CI only: #380→`8470683cd71a`, #381→`d164d46a0dc4`, #382→`c3101a019a1c0a6a5c0191b05ee36cc7c456d2fc`, production Vercel `dpl_FMKRz2wPKnQSN3pi41CfT5uqrK7h` **READY**. Real C34 owner-push commit `244ec59c20c830610c4794ac905d1ca94585c0e0` generated [all 44 open PR metadata entries](https://github.com/bob8675309/DNDNEXT/blob/docs/agent-status/docs/OPEN_PRS.generated.md) at 2026-11-15T15:24:23Z, with source-matched [Project Health](https://github.com/bob8675309/DNDNEXT/blob/docs/agent-status/docs/PROJECT_HEALTH.generated.md) and [C34 research status](https://github.com/bob8675309/DNDNEXT/blob/docs/agent-status/docs/research-status/research-c34-clean-main-privacy-forge-joint-source-20261112.generated.md). Both real [publisher 43729672932](https://github.com/bob8675309/DNDNEXT/actions/runs/43729672932) and trusted legacy [handoff 43729675361](https://github.com/bob8675309/DNDNEXT/actions/runs/43729675361) **PASS**; all full inherited audit/tactical checks passed. Index is only timestamped open-PR HEAD/base/draft metadata; does NOT establish their CI, correctness or deployed feature. New-after-cutoff PR enforcement still needs future first-event observation; full historical PR/feature preservation and independent recovery gates remain. **ONE NEXT PROCESS task:** only routine per-PR handoff maintenance and future new-PR event/metadata freshness checks; no new agent workstream. **ONE NEXT DOMAIN task:** C34 #379 **T27**, as defined on the **active research branch's** `ACTIVE_WORK` and last `HANDOFF_LOG`: current/held #345 Profile/town/shop/stock/wallet compatibility + delayed stock after logout signed scratch negative. No world-map code, production SQL, game release, original PR retirement or paid agent.

> **2026-11-15 — REAL FULL-PR PUBLISHER VALIDATION / SHELL BUG (process-only fix):** After #380 and historical base correction #381 merged to main (`d164d46a0dc48b69ea66adadee67cfb9bb335908`), old-C34 branch #379 received exact-main publisher files and owner-push run [43728713385](https://github.com/bob8675309/DNDNEXT/actions/runs/43728713385). GitHub API pagination/read-only JSON extraction **PASSED** and identified **44 currently open PRs** at capture time, but archive publication **FAILED** with a bash syntax error: `openprs_old="$(...)""` has one extra quote. Proposed correction removes only that quote, adds actual `bash -n` lint of the publisher shell body and an intentionally malformed-quote negative regression; no change to source acquisition, archive expected-head atomicity, existing four-PR CI or historical results. **One next process task:** CI-review and integrate this precise workflow/validator fix, then backport exact blobs to #379 and observe real three-file archive publish. **One domain task unchanged:** C34 T27 signed stock-after-logout and Profile/town/shop/wallet compatibility research; production SQL/maps/paid agent unchanged.

> **NOVEMBER 15 — PR #381 TEST-HARNESS CORRECTION:** New source fixture/CI run 43728156074 failed because one stale static test still required the known-invalid event-base/current-tip equality, contradicting the new negative guard. Removing the stale *positive* assertion only; preserve all negative tests and source review. Recheck fresh HEAD before merging. C34 T27 and production boundaries unchanged.

> **2026-11-15 REAL POST-MERGE CONTINUITY TEST — STALE PR BASE REF FALSE FAILURE:** Source-only #380 landed on `main` at `8470683cd71ac7ee35a3756b230b965732f5cf33`, Vercel production `dpl_8m8ZRsHBpq8SqWR1Z15LYY6m9zpv` READY. Its first real trusted PR audit on held C34 #379 [run 43727483864](https://github.com/bob8675309/DNDNEXT/actions/runs/43727483864) **FAILED** because #379's GitHub event `base.sha=6637b14f` was correctly the previous main ancestor, but the workflow compared it to the now-advanced `main=8470683c` head as though they must be equal. The proposed narrowly scoped process correction preserves exact event PR base SHA and head history, removes that wrong moving-tip equality assumption, adds an isolated Git regression that advances `main` while the PR's event base stays older, and keeps fail-closed head pinning/role restrictions. **ONE next PROCESS task:** exact-head validate, integrate and retest the real old PR audit only if safe. #379 T27 is still the domain task; no world-map, SQL, gameplay, paid AI or source PR retirements. The new all-open-PR archive was **not produced by this first C34 push**: research branch still carries older two-file publisher; qualified activation requires a separate, source-verified process backport or a reviewed main-origin dispatch path.

> **2026-11-15 — NEW CHAT ROUTING AND WORKFLOW TRUST SOURCE CORRECTION (PR #380):** Canonical entry: [NEXT_CHAT_START_HERE.md](NEXT_CHAT_START_HERE.md). Actual source inspection found that the proposed `validate-handoff-continuity.yml` still checked out a stacked PR's base SHA rather than the trusted default branch, and it failed to pass the timestamp required by the validator. **Previous green CI only tested fixtures, not this inactive `pull_request_target` path.** This correction pins the trusted `main` checkout, verifies exact parent+head refs, sends `PR_CREATED_AT` and adds a static workflow-contract test; all changes remain on #380, not on main. **One next process task:** verify corrected exact-source head with full CI and PR inheritance, then integrate only if reviewer approval and safety hold; verify actual default-branch activation and Vercel SHA separately. **One domain next task unchanged:** C34 #379 T27 current/held Profile/town/shop/stock/wallet integration matrix and scratch delayed stock-response-after-logout negative. No world map, hosted SQL, player data or paid-agent changes.

> **NOVEMBER 15, 2026 — SOURCE-HEAD #380 CI VERIFIED (DRAFT, UNMERGED):** PR #380 at `8901cccb9480b4a0bcd9b5b89e59d2d13a697926` passed **all seven exact-source workflows**: [continuity](https://github.com/bob8675309/DNDNEXT/actions/runs/43725879434), [free publisher](https://github.com/bob8675309/DNDNEXT/actions/runs/43725879444), [full PR review](https://github.com/bob8675309/DNDNEXT/actions/runs/43725876570), [handoff registry](https://github.com/bob8675309/DNDNEXT/actions/runs/43725879373), Class and both tactical preservation runs. Local Git and 215-synthetic-PR tests verify only their described fixtures. **Required production gate still OPEN:** default-branch `pull_request_target` deployment, real paginated archive publication, historical stack compatibility and GitHub required-status configuration have not been acceptance-tested. **ONE process next:** owner review this bounded 13-file candidate then, only if approved, verify activation and actual archive freshness. C34 #379 T27 remains the one **domain** task; no gameplay/SQL/map/paid-agent release.

> **NOVEMBER 15 — SECOND BOUNDED TEST DIAGNOSTIC REPAIR:** Full continuity Git fixtures now pass; an independent malformed-metadata test exposed a generic error string mismatch at `860f753f` (run 43725742323). The renderer is amended only to label invalid main/source SHA failures explicitly. **New exact-head CI remains pending.** Do not infer this changed the gate, original PR preservation, C34 T27 scope or any production state.

> **NOVEMBER 15 — EXACT-HEAD CI CORRECTION (PR #380 draft):** The amended workflow passed the existing free publisher and registry but the newly expanded local test failed because its Git fixture did not provide the now-required `PR_CREATED_AT` value (run 43725506080). The production-facing checker correctly failed closed. A follow-up bounded test-harness correction supplies deterministic timestamps and adds legacy examples; **the old failed run remains preserved**. Confirm the new SHA and new CI before declaring process acceptance. No change to C34 #379 T27, world map, SQL or deployment authority.

> **NOVEMBER 15, 2026 — PR #380 CONTINUITY REVISION (DRAFT, NO MAIN OR RUNTIME CHANGE):** Previous no-model #327 health automation captured only four old PRs despite updating its date; the new candidate adds a **separate all-open-PR paginated metadata-only index**, preserving the historical four-PR CI report and atomic archive. New `pull_request_target` handoff gate reads trusted **default/main** script and verifies exact PR head/base Git refs; new PRs from **2026-11-16T00:00:00Z** are enforcing, older #345/#379/other stacked PRs are explicitly ADVISORY (not blocked). Offline regressions now cover past-vs-new PR creation, missing/broken logs, reordered code and stacked parent branches. [Full exact limits](HANDOFF_CONTINUITY_GUARD_2026-11-15.md). **ONE process next task:** verify the revised draft #380 exact-head self-tests, archive publisher contract and full inherited-PR audit; do not merge without owner review. **Unchanged domain task:** C34 #379 T27 current/held Profile/town/shop/wallet consumer audit plus signed delayed stock-after-logout scratch negative. No prod SQL, maps, NPC runtime, Vercel commands, paid agent or original PR closure.

> **2026-11-15 — PROCESS-ONLY CONTINUITY HARDENING PROPOSAL (NOT RELEASED):** Owner described the prior #325–#327 continuity system drifting as source work outpaced authored handoffs. A single isolated review proposal adds a read-only PR continuity gate, with local source-history regressions, without changing #327's free archive publisher, existing gameplay/SQL or the protected world map. [Implementation contract](HANDOFF_CONTINUITY_GUARD_2026-11-15.md). This process-only proposal does **not** replace the branch-local C34 #379 current T27 task or grant main merge/deployment/paid-agent authorization; preserve original 20 PR dossiers and their complete inherited source tests. **ONE process next action:** inspect the exact continuity PR HEAD, local/Actions tests and interaction with stacked research PRs; require owner approval before any integration. C34's next domain task remains T27 Profile/town/merchant stock and wallet consumer matrix plus signed delayed stock-after-logout test.

> **NOVEMBER 12, 2026 — CURRENT EXACT-HEAD PR AUDIT ACCEPTANCE (supersedes older dated pointers below).** Owner-directed no-lost-work audit: original 20 priority PRs plus newer research stack are preserved; current **43 open drafts** (verified after #375 audit/docs and #373 research and #377 audit-fix merges). [#376](https://github.com/bob8675309/DNDNEXT/pull/376) merged the trusted-base *future* PR full-source/head/base/main inventory, five-section PR template, dated 45-PR source snapshot and exact source-blob crosswalk into `main` at `c52f8573ba9bec48371588d960fe2c65a6fdd708`. [#377](https://github.com/bob8675309/DNDNEXT/pull/377) then safely merged **only** the audit scope-claim script fix at `3af259305379f00d1bbafb430327d5cadc7903a2` after both exact-head CI checks succeeded. The original source-only/title and historical other-PR docs-only tests remain enforced. **Live trusted-base retest** [run #43330658792](https://github.com/bob8675309/DNDNEXT/actions/runs/43330658792) on still-held original Forge #349 passed: **9 actual PR paths, 10 inherited HEAD/main differences, no false docs-only claim**, JSON artifact retained; this is read-only source metadata, NOT 31/31 Forge acceptance. Earlier failing #377 run #43329910191 and first mistaken #349 scope warning retained as negatives. [#373](https://github.com/bob8675309/DNDNEXT/pull/373) merged into held research parent [#371](https://github.com/bob8675309/DNDNEXT/pull/371) **only**; bounded original Option A `players.sheet` writer ledger is **12/34 locally tested, 22 untested**, not deployed SQL. [#375](https://github.com/bob8675309/DNDNEXT/pull/375) spell/full-original-PR audit and #374 pure P1 parser are on `main`, but #309/#312 comprehensive engine and #317/#345 rights/locks remain held. **One next action:** perform manual feature-by-feature disposition and source-authentic signed/browser/role review for the highest dependency PRs before *any* additional production gameplay/SQL merge; treat automated blob audits as inventory only. **Protection limitation:** GitHub branch protection read returned 403; ruleset listing was empty, so mandatory required-status enforcement is NOT verified. Maintainer must set/verify required checks; do not claim the workflow prevents every unsafe merge. No gameplay/maps/DB/roles/cast execution/paid agents changed in this documentation handoff.

> **NOVEMBER 12, 2026 FINAL GIT INTEGRATION CORRECTION:** The 45-open-PR register in this research snapshot was captured BEFORE two verified scoped merges: source-only #375→production `main` docs/CI at `cd87af6a95a94196f0db68e5d5a44a3ece489745`, and signed Admin #373→**held research parent #371 only** at `6db27e720d0c2788774cc37d2f85d14244e61b95`. **43 drafts remain open after both merges** (20 original, 23 newer); the 45-PR original register is retained as an immutable dated preservation sample and must NOT be treated as a live list. Research #373's 12/34 bounded source writer result is preserved, but **22 untested** and complete original Forge/ACL/browser/restore/prod cutover remain blocked. Audit [#376](https://github.com/bob8675309/DNDNEXT/pull/376) adds future full-PR HEAD/base/main inheritance checks; trust results only after its own final-head CI and activation. P1 #374 still is NOT the complete #309/#312 Spell Engine. Read [future review protocol](PR_FULL_SCOPE_REVIEW_PROTOCOL.md) and [current detailed source report](audits/RECENT_PR_NO_LOST_WORK_REVIEW_2026-11-12.md) before any PR merge.

> **CURRENT November 12, 2026 — full-PR preservation/inheritance review, replacing outdated #374-pending and I2-I 11/34 statements below.** The owner explicitly requires inspecting **ALL** source and inherited behavior in every recent/future PR, not title-only narrow extractions. At audit-capture time main was `00c5c4416b99ac256913b48ef96387f3eabfde44`: docs-only #348 and P1-only #374 merged/READY but NOT full #309/#312. **After audit #375 source/evidence-only merged**, main is `cd87af6a95a94196f0db68e5d5a44a3ece489745` (no gameplay/SQL). Safe #372 merged only to research #371. [Source audit #375, now merged docs/CI only](https://github.com/bob8675309/DNDNEXT/pull/375) maps all original 20 PRs and full P1/P2/older effects work; its three exact-head checks passed but it is NOT main. **Historical pre-#375 snapshot: 45 open drafts** = **20 original** plus **25 additional** (44 after #375 merge) I1/I2/audit PRs, now [all source/parent indexed](audits/ALL_OPEN_PR_REGISTER_2026-11-12.json) with [recent file-level review](audits/RECENT_PR_NO_LOST_WORK_REVIEW_2026-11-12.md). Newly verified [#373](https://github.com/bob8675309/DNDNEXT/pull/373) final source head `b1b6a5179aee3bb27a0bf534c3e001b4222ba642` passed all six checks, including original signed Admin I2I-01..11; **12/34 legacy account UPDATE writers locally bounded-tested, 22 untested**, no production release. Earlier #373 final-head CI failed a stale report-string assertion; exact-head pass was subsequently achieved without weakening RED/GREEN. Existing main handoffs below are historical, including references to #348/#374 as pending. **One NEXT action:** validate source-audited inherited PR completeness evidence and new [future PR review protocol](PR_FULL_SCOPE_REVIEW_PROTOCOL.md) in this docs/test-only research PR; safe merge of process/docs requires exact-head green, and later source-original Admin/Forge/Spell Security candidate reviews remain separate. Preserve originals/negative tests; no production database, client, maps, paid AI, or release permission.

> **2026-11-12 — clean-main source-only C4 P1 preservation candidate (not executing/deploying spells).** The user authorized safe merges and continued test research. [Original draft #347](https://github.com/bob8675309/DNDNEXT/pull/347) became unmergeable after docs-only #348 reached main. We have copied its EXACT six original non-document source/workflow blobs, SHA-identical, onto a clean `main` branch, with no existing source overwritten. They implement a data-only closed recipe schema validator, compiler preflight, synthetic fixtures and Node-only tests; they **do not** execute a recipe, authorize spells, touch DB/actor/slots, or alter the deployed 19 tactical spell adapters. The old #347 docs history stays preserved in Git. This extraction is pending exact-head CI and must not be merged until all checks pass. Separately, Option A I2-I [draft #373](https://github.com/bob8675309/DNDNEXT/pull/373) remains a held research branch at **11/34** original account writers tested, **23 untested**. **Next single action:** verify exact-head #374 C4 source-only CI, merge to main only if all green and no runtime/import/release changes, then finish signed I2-I Admin writer original RED/scratch GREEN research without changing production SQL or grants. No main gameplay code change, production DB, maps, paid agent, or server-executed spell recipes.

# DNDNext — Active Work (owner-approved bounded integration)

> **November 12, 2026 — current priority, superseding the historical November 9 next-task recommendations below.** The owner now expressly directs **merge what is safe and continue testing**. [PR #372](https://github.com/bob8675309/DNDNEXT/pull/372) has **merged into research parent #371 only**, merge commit `6abb8d9957834a2fd8198b274e24a7d5bb0aea64`; this preserved the original Tough signed RED and scratch GREEN. The last pre-merge exact source/test head passed **I2H-01–10** plus inherited I2-F/I2-G and five workflows. The original player-sheet writer ledger is **11/34 bounded tested, 23 untested** (not full original 31-trigger Forge or production integration). This documentation-only #348 is being corrected for clean-main merge; previous original PRs remain preserved.

**Active phase / subphase:** `P1 / P1.3` — I2 original source writer compatibility research within the owner [I0–I6 integration-first plan](PR_INTEGRATION_PRIORITIZED_PHASED_PLAN_2026-11-09.md), not deployed application functionality.

**Next single action:** Verify docs-only PR #348 exact-head CI and safely integrate its unique original-PR dossier/phase-plan documentation to `main` if all checks pass, without changing runtime; then continue one source-original `private.sync_admin_feature_array_v1` / signed `public.grant_character_option_v1` research writer with genuine signed original overwrite RED and source-locked reversible scratch Option A GREEN. Keep the latest accepted **11/34** coverage unchanged until another original RED/GREEN passes. Avoid merging #345's client before coordinated privacy SQL, do not release P1.3 global lock/authorization SQL, alter world map/town/tactical maps, enable paid #325, or claim production role/browser/backups are verified. **A documentation-only Git merge does not authorize any hosted Supabase SQL, production gameplay code cutover or Vercel operations.** Read [NEXT_CHAT_START_HERE.md](NEXT_CHAT_START_HERE.md), [PHASED_DEVELOPMENT_CHECKLIST.md](PHASED_DEVELOPMENT_CHECKLIST.md) and [HANDOFF_LOG.md](HANDOFF_LOG.md) before changing subsystems.

---

## Historical November 9 branch snapshot (source evidence retained; its next task is superseded)

# DNDNext — Active Work (one executable task; owner integration-first)

**Current owner direction (2026-11-09, reaffirmed): integrate ALL outstanding PRs' unique functionality, original tests and source evidence into `main` in staged dependency order before unrelated new development. This includes #325 LAST as a disabled-by-default agent integration, with paid use separately gated.** Full decisions, 20 individual exact source-head file inventories and important cross-links: [PR catalog](pr-integration/README.md). Ordered acceptance and release program: [I0–I6 phased plan](PR_INTEGRATION_PRIORITIZED_PHASED_PLAN_2026-11-09.md). Previous C3.3-only task and evidence preserved verbatim in [historical archive](archive/ACTIVE_WORK_C3_3_PRE_OWNER_OVERRIDE_2026-11-09.md); never follow it as current priority.

**Active phase / subphase:** `P1 / P1.3` — I1 preservation-first integration, starting with original Forge/security source-test compatibility; the I0–I6 integration sequence spans P1/P2 and supersedes a C3.3-only queue. This identifier is retained for the existing S0–S7 handoff-registry contract, not permission to release P1.3 SQL.

Canonical resume and policy: [NEXT_CHAT_START_HERE.md](NEXT_CHAT_START_HERE.md) → [PHASED_DEVELOPMENT_CHECKLIST.md](PHASED_DEVELOPMENT_CHECKLIST.md) → [PR Integration Phase Plan](PR_INTEGRATION_PRIORITIZED_PHASED_PLAN_2026-11-09.md) → [HANDOFF_LOG.md](HANDOFF_LOG.md).

## Current result and verified limits

- **I0 preservation documentation prepared on a DRAFT branch only:** `docs/pr-preservation-integration-order-20261109`, based on unchanged `main` `9437b9d0a2bedc3ba78110c612543f6033674a72`. 20 exact-head PR dossiers, 584 total immediate PR changed-file entries (some repeated paths), full source blob SHA and feature/test/role/release gates. PR #345 current head `4f5f8ff7587aff1a68f21581ad68a4752789f54a` has 27 successes + 1 skipped, and #347 head `18e889ffc668ee9af45d04b6faf24d93f2d9f8ae` has 6 successes + 1 skipped. All 20 inspected heads had no failing checks. **PR #348 original head CI verified: five successes, one skipped. Verify this amended head's CI separately; prior checks do not automatically carry forward.**
- Owner selected: **INTEGRATE** #309/#312/#317/#318/#320–#325/#328–#335/#345/#347. #325 is **INTEGRATE LAST (I6)**; no paid activation, key/budget, or agent execution approved. Delegated combat permission does not imply sheet, inventory or GM/creator Story; tactical spell visibility only known/currently available through both v1/v2. World-map centered Profile design retained for **visual review before permission to release**.
- Backup **local capture and SHA-256 inventory COMPLETED** (341 files / 469,857,682 bytes, including 340 Storage files) on private Windows machine `C:\PrivateDNDNextBackup`. Encrypted second copy and isolated DB + Storage object-byte restore are **not yet verified** and gate production-changing SQL. Never upload credentials, production private Story data or dump to Git.
- #345 Stage1–3 privacy reader/creator Story and Stage4 inventory CHECK+RLS candidates are not installed live; #324 immutable complete nonce is separately held; #312 can_control and public profile filter are not installed; #317 global replay/locks not installed; #347 is research-only, not live Spell Engine.
- Original live spell/item catalogs, merchant stock, inventory, recipes, asset storage and deployed 19 XPHB spell adapters must remain intact. No `main` merge, Supabase SQL, Vercel production deployment, world-map source editing, paid agent invocation or PR close occurred from this documentation branch.

## ONE next executable engineering task

**Next single action — I1-H: compose source-original XPHB Warlock Invocation acquisition together with BOTH already signed I1-G safeguards, before the FIRST signed character creation.** Original `private.validate_and_materialize_player_forge_class_options_v1()` (source MD5 `6df5aee6f0519c9c77758d6e887ed8e4`), original `private.xphb_warlock_invocation_slot_level_v1(integer)` (MD5 `942dd3a4e08b8874f3e42cbbb8323038`), and original AFTER INSERT DEFERRABLE `character_progression_validate_player_forge_class_options_v1` acquisition trigger have been captured read-only in draft #355's `i1g_warlock_original_acquisition_pg17.sql` and existing Forge-original source fixtures. Use original `sourceChoices.warlock-invocation-slot-1/2/3` structure from previously passing J109–J116, source-qualified live XPHB options, true spell/feat/catalog dependencies; never synthesize original handlers. Add genuine signed level1 and level2 **single-transaction creation + Grant + private Story + nonce** tests, invalid/duplicate/illegal child and legacy/level-up rollback, immutable replay and old I1C–G regression. No world-map behavior, hosted SQL, `main` merge or paid activation.

**I1-G VERIFIED for bounded safeguard integration — not new Warlock acquisition:** [held draft #355](https://github.com/bob8675309/DNDNEXT/pull/355), tested commit `480b8be8f148b201c08a0aef3d408d8bdd09554b`, [signed run 42767468308](https://github.com/bob8675309/DNDNEXT/actions/runs/42767468308) **four SUCCESS, one skipped preview**. Actual original `private.reject_unmarked_legacy_warlock_invocations_v1()` MD5 `631fbb585f47e71a619ca8ac8e212407` and `private.validate_existing_normalized_warlock_invocations_v2()` MD5 `4f1752db655b6ba490113f604c7583ef` installed in the same disposable GoTrue/PG17 after two signed pre-acquisition baseline characters. I1G-01–13 PASS: fresh illegal legacy creation blocked, privileged scratch canonical level1/2 grants validated at COMMIT, normalized count, duplicate, illegal level/prerequisite, repeatable cantrip child, owned Origin feat, server-only historical legacy marker, class switch, outsider/no direct grant permissions. All I1C/I1D/I1E/I1F signed source regressions still PASS. **I1G-14 RED RELEASE GATE PASS:** genuine newly signed Warlock creation with both safeguards active but without original acquisition **fails closed**, and character/Story/nonce rolls back. It is NOT a successful new-character Warlock acquisition, nor a production-ready source-complete graph. Original failed receipts from intermediate test fixtures remain distinct.

**Original 31-trigger accounting:** #349 historic `forge_*.sql` scan still 17 DDL staged in separate fixture files /14 not staged there. Across held I1-D through I1-G, **eight of the historical 14** now have additional bounded source-original signed evidence (3 original C3.3, 1 Wizard, 2 Battle Master, 2 Warlock safeguard triggers). Two historically missing world-map movement/rest handlers are protected from changes; **four other non-map original handlers remain uncomposed**. This does NOT mean 25/31 triggers tested simultaneously or that original source-owned Warlock acquisition, full feats/production preferred catalogs, current Auth/RLS, CP/CS/G/I cross-nonce lock ordering, browser Forge or backup restore is complete. Explicit owner release go/no-go, encrypted second backup and full isolated PostgreSQL+340 Storage byte recovery are still OPEN.

## Release and closeout gates

Existing S0–S7, PR write procedure and owner approval boundaries still apply. The 20 historical drafts stay OPEN until each original unique asset is retained and owner separately approves retirement. A green disposable fixture proves its own limited case, not production Auth/RLS/complete source rules or a recoverable backup. Production release requires verified recovery, dependency-complete migrations, role/browser and game content preservation, paired client compatibility and explicit separate user go/no-go.