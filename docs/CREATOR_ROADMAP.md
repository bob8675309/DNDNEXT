# Spell and Item Creator roadmap

Owner direction, 2026-12-29. Resume from [active work](ACTIVE_WORK.md). Baseline reconciliation comes first. This plan records design direction and examples, not permission to deploy, execute hosted SQL, change maps or retire historical PRs.

## Material requirements

Owner decision, 2026-12-31. Keep verbal and somatic requirements. Two independent DM campaign settings should gate only materials. Unpriced through 100 GP defaults off and strictly over 100 GP defaults on. Preserve the source and review mixed prices individually. The [offline preview](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#material-switches-and-payment-review--audit-8) is session-only. Persist campaign settings and validate casting authority separately before applying them in gameplay.

## Delivery order

1. Reconcile remaining C33 source, authorization, browser and integration evidence on main. Preserve original work and review the actual diff before each release. Packages #427–431 cover reference policies, disposable reservation and clocks, signed combat fixtures, spell preservation and standalone C33 tests. Their results do not establish live gameplay acceptance.
2. Audit both creators before new implementation. Trace UI entry points, saved definitions, permissions, validation, catalog reads, item assignment and reload, character sheet and combat consumers. Cross-check [#309/#312](research/SPELL_PR309_PR312_RECONCILIATION_2026-12-26.md) and [equipment pipeline](Crafting_Equipment_CharacterSheet_Tactical_Pipeline.md). Record working behavior, disconnected code, missing functionality and evidence separately.
3. Preserve Admin → Build Magic Variant as the Item Creator foundation. Fix base selection first, with failing regression coverage before the change.
4. Cover existing variant behavior, then compare and reconcile competing calculations in MagicVariantBuilder, lib/variantEngine.js, utils/variantRules.js, utils/applyVariants.js, CraftingWorkspace and utils/enchanting.js. Preserve existing inventory overrides. Check equivalent items across admin creation, smithing, enchanting, equipment and combat.
5. Define shared effect inputs and review the existing preview contract before finalizing either editor.
6. Complete the catalog and effect review below. Feed discoveries into both creators before freezing their controls.
7. Complete the two editors together. Integrate Smithing, Enchanting, Alchemy and the remaining crafting workflow afterward.

## First regression and current boundaries

At 3be8d53e8fdbed926a26b2d05f6f43058f225cd2, pages/admin.js stages the generated item. The modal has its own base selection. The outer callback copies equipment fields from the underlying page selection. A synthetic callback test with an axe selected outside and a chakram inside produced a chakram labeled 1d6 with axe dice 1d12 and weight 7. The matching-selection control produced 1d6 and weight 1. No persisted player item was inspected.

Test mismatched and matching selections, modal reopen, category switch and unavailable base. Assert consistent base ID, nested base_item, dice, damage type, range, properties, mastery, cost, weight, image and source at preview, staging, assignment, reload and equip. Verify authorization with synthetic users before any inventory write. Check the variantCatalog prop versus the browser-global pack loader. Preserve materials, bonus, two variants, options, category restrictions, blended description, rarity and card preview.

AssignItemButton targets an inventory instance. Reusable catalog definitions need a distinct lifecycle. The items route renders CraftingWorkspace and the admin spells route supports imports. Neither establishes complete authoring. The recovered preview helper handles poisoned/restrained, light and reveal review only. Do not infer execution from display text.

## Step 6 — catalog review

Resume from the [full catalog workshop](research/SPELL_CREATOR_REFERENCE_SCREEN_2026-12-30.md). The initial handbook screening is historical. All 1,037 source keys have offline base plans. The [rule audit](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#rule-decisions--audit-6) separates unresolved wording from deliberate manual decisions. Windows browser verification and merges #475 and #476 are complete. See the [transfer baseline](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#transfer-baseline-after-476). Follow the [transfer audit](research/WORKSHOP_RULE_AUDIT_2026-12-31.md#material-and-transfer-fidelity--audit-7) to check embedded payments, recipient roles and expiry before integration.

- **6A Inventory.** Begin with the [39-key crosswalk](audits/CREATOR_SPELL_INVENTORY_2026-12-29.md). Obtain an authorized current metadata snapshot with spell_key, source, slug and name. Verify identity and duplicates before comparing exact edition-qualified keys against prior records. Retain missing historical keys for review. Prefer 2024 definitions. Only 2014-only spells qualify as Legacy, disabled by default and DM-controlled. Keep Future Tech off and Homebrew on by default, independent of ruleset selection.
- **6B Extract.** For every eligible spell, record source reference, existing family IDs and tests, targeting, costs, scaling, ordered operations and unresolved interactions. Distinguish parameter changes, combinations and genuinely new operations. Check the existing magic item catalog too, including curses, attunement, sentience, evolving items, recharge, destruction and equipment triggers.
- **6C Share.** Design reusable operations for activation and triggers, eligibility, range and areas, rolls and saves, success/failure branches, damage, healing, duration, repeat timing, stacking, immunity, resistance, dispelling, resources, scaling and secondary effects. Reuse them across spells and items, later crafting, abilities, feats, species, classes, creatures and hazards. Validate server permissions, atomic resource consumption and replay before execution.
- **6D Exercise interactions.** Compare Fireball with explosive ammunition, Magic Missile with multi-target wands, Chain Lightning with chained hits, Misty Step with teleport boots, Shield with reactive items, Spirit Guardians with moving auras, Heat Metal with recurring equipment effects, Polymorph with transformations, Mirror Image with redirection, Counterspell with interrupts, Contingency and Glyph of Warding with stored triggers, Animate Objects with controlled entities, Wall of Force with barriers and Vampiric Touch with damage-derived healing. These are review prompts, not support claims.
- **6E Report.** Keep one row per edition-qualified key. Record disposition, evidence commit, test, open gap and next action. Use Unreviewed, New mechanic required, Partially supported, Configurable, DM adjudication or Fully supported. Reserve Fully supported for verified end-to-end behavior. Track intentional adjudication separately from missing automation. Reconcile totals to the dated eligible catalog and record exclusions. Never overwrite historical evidence.

## Editor design targets

Retain quick variants. Evaluate mundane and magical creation, consumables, wondrous items, artifacts, cloning and versioned editing. Organize identity, base properties, materials, enchantments, effects, activation, charges, requirements, crafting and final preview. Separate draft, catalog publish, template, duplicate, inventory assignment, merchant stock, recipe generation and import/export permissions. Reconcile the two variant selections with Enchanting's tiered A/B/C slots and catalysts. Keep any authorized DM override explicit and auditable.

Use these synthetic acceptance examples, not canonical balance rules.

- Adamantine Enspelled Chakram of Flame Tongue — +2, attunement, 2d6 fire while ignited, linked Misty Step as a bonus action costing one of five charges, regain 1d4+1 at dawn capped at five. Verify the linked spell identity, not just level.
- Bloodfang — legendary +3 longsword, three enhanced strikes per long rest. On hit deal 2d6 necrotic, plus 1d8 below 25% target HP. Heal half actual necrotic damage except against constructs. Critical hits add a Wisdom save against frightened. Specify threshold timing, rounding, DC and duration before execution tests.

## 2026-12-29 — Owner decision and calculation review

A sole sword-family requirement permits any weapon satisfying the other restrictions. A slashing axe may qualify for Vorpal at +3. A bludgeoning mace fails the damage requirement. Keep narrower explicit lists such as Sylvan Talon. Do not remove armor-weight or option restrictions.

| Path | Behavior | Reconciliation boundary |
| --- | --- | --- |
| Admin and MagicVariantBuilder | Three packs (38 core, 39 homebrew, one Grim Hollow). Highest enhancement, material or property rarity wins. | Reuse resolveEnchantingRecipeRarity for each selected option. Keep the existing preview and stored descriptions. |
| utils/enchanting.js | Slot and smith-tier requirements, recipe rarity, family and damage checks. | Base restrictions shared with Admin. Keep catalyst and tier checks separate. |
| components/CraftingWorkspace.js | Smithing builds a product preview and records smithing_result including final damage. | Compare preview, crafted payload and equipped output with the same synthetic weapon. |
| lib/variantEngine.js | Explicit rarity and sequential bumps including Artifact. | Order matters. This is not equivalent to highest rarity. |
| utils/applyVariants.js | Numeric rarity deltas, additive attack, damage and AC fields. | Do not stack computed bonuses on top of preformatted preview values. |
| utils/variantRules.js | References a root magicvariants.json absent from the reviewed main tree. | Trace callers before adoption. Admin reads public/items packs instead. |

The browser fixture exercises the real builder and Admin callback in a disposable page. Staged data and serialized assignment payload checks do not prove persisted equipment effects, account authorization or tactical resolution. Keep existing inventory overrides untouched.

## Enchanting integration boundary, 2026-12-29

Only a sole sword family restriction is portable. Preserve other restrictions, including slashing for Vorpal. Unknown family and armor weight fail when required. Explicit damage codes take precedence over damage text. Item descriptions can mention resistances and cannot establish damage type.

To reproduce the workshop gap on main 0fdc4e8d7241c2fdd14bd55362ee5806c5cb3930, pass each raw catalog variant through variantRecipe and then isCraftBaseCandidate in CraftingWorkspace. Use +3 Plate (Armor, payload type HA) with mobility, +3 Relic (Weapon) with sylvan_talon and +3 Mace (Weapon, payload damageType B and item_description “Resists slashing damage”) with sharpness. All three currently pass the workshop candidate filter. The shared model rejects all three with the original variant. This was a function-level probe only.

Preserve blob e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba for original calculation tests, C33 shared scope and source recipe generation. Inventory all consumers before separating historical inputs from live UI. Keep source hashes intact. Test both candidate selectors and stale selection on recipe changes. Compare option-specific rarity, unavailable tiers, catalyst requirements and completion SQL independently before claiming end-to-end parity.

### Workshop follow-up, 2026-12-30

The original gap above is now a regression fixture in scripts/test_workshop_eligibility.mjs. Run it from the repository root. It extracts the workshop functions and uses real catalog rows with synthetic inventory. Both selectors derive the current item from allowed candidates. Recipe changes and refreshed inventory still need a mounted interaction test. Historical recipe recovery reads the archived Git blob without changing the logical source paths or original digests. Keep the archive immutable when editing the live component.

The C33 readers are themselves pinned. To repeat historical tests locally, create a detached worktree from the tested revision, copy scripts/integration/c33/original/CraftingWorkspace.js.txt over components/CraftingWorkspace.js only in that disposable worktree and verify git hash-object returns e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba before running the original scripts there. The live workshop test belongs in the unmodified checkout.

### Mounted selector validation, 2026-12-30

Run scripts/browser/verify_workshop_selection.mjs only in a disposable checkout as in validate-magic-variant-base.yml. The generated page mounts RecipePreview in craft mode and CraftBenchTab with the real variant projection. Exercise switching from Moon-Touched to Sharpness, removing and restoring a selected axe, and filtering Mobility. The draft writer, attempt RPC, actor permissions and persisted inventory remain outside this test.

### Enchanting draft and attempt contract, 2026-12-30

The browser fixture now replaces the Supabase import in its disposable copy with a synthetic recorder for craft_plans inserts. No real requests are authorized. Check result_item_payload.enchanting and plan_payload.enchanting against sql/20260617_01_enchanting_completion_v1.sql. Both must identify the same slot, tier, resolved variant and catalyst as the selected base and material. Common and Uncommon map to A, Rare to B and Very Rare to C. Preserve the model's unavailable spell-bound and higher-tier gates. Test server-side eligibility, quantity, ownership, slot replacement and rollback separately before claiming end-to-end completion.

### Offline completion regression, 2026-12-30

The Magic variant base selection workflow records three synthetic submissions from Chromium in a runner temporary file. scripts/test_enchanting_completion_pg17.sh accepts that file and runs the checked-in June SQL in a disposable PostgreSQL 17 container without network access. Use the workflow in a disposable checkout. Never point this fixture at a persistent database. The August normalization patch targets private.complete_craft_plan_v1_impl, a different path from the Enchanting branch.

The fixture supplies successful attempt reports, a player mapping and a simulated administrator flag. It does not validate authenticated submission, ownership of input materials, server recomputation of catalyst eligibility or production grants. Reconcile those boundaries before authorizing a live writer.

### Signed eligibility reference, 2026-12-30

The reduced C33 self-craft fixture requires character inventory linked to both the requesting user and the chosen crafter. An item on a sibling character or in account-wide player inventory does not satisfy that contract. The historical completion path can emit player-owned inventory under a user ID. Keep those contracts separate until delivery and transfer are explicitly reconciled.

The signed experiment reads immutable server recipe revisions and structured synthetic inventory fields for three catalog entries. The sole sword restriction allows other weapons. Sharpness still needs slashing. Zephyr needs armor. The result is a read-time check only. Revalidate locked inputs before consumption in any later transaction. No wider catalog, NPC delegation, live RLS or write authority is established here.

### Ownership and replacement, 2026-12-30

For self-crafting, keep the output under the original character ID and user ID. The immutable intent must match both input IDs and the recipient. An account, sibling, merchant or NPC inventory is a separate source. Require explicit transfer before use. No inferred transfer by matching name, controller, account or item metadata. A replacement gets a new item ID and needs a new plan.

The original June completion routes characters by kind and player rows by user ID. A player character represented by a tagged NPC row cannot be identified from kind alone. The offline fixture compares original account delivery to an isolated invoker-only candidate with a synthetic server binding. It does not replace the application function. Signed tests exercise eligibility separately with fixture-only item moves. The current inventory command helper has no character destination, so these tests do not demonstrate a user-facing account-to-character transfer. The historical owner constraints also need verification before a live change.

For commissioned work, keep delivery to the crafter until collection separate from recipient selection. Do not reuse this self-craft test as authorization for cross-character movement, material collection or fees.

### Signed self-craft transaction, 2026-12-30

Run only through the C33 recipe recovery workflow on its disposable PG17, GoTrue and PostgREST stack. The new fixture accepts only a plan ID, character ID and request ID. It locks the intent, permission, knowledge, active revision, approval and inventory rows. The existing signed read checks the locked inputs. The separate fixture approval records the exact base and catalyst and references a synthetic trusted attempt. One request can receive one output. Replays recheck authority and current output ownership.

Scope is single-unit character gear, one unequipped catalyst and three option-free reference variants. The test preserves unrelated card fields and equipment state and derives the selected slot from the stored definition. It does not implement full display text, price, rarity projection, actual roll issuance, production approval, cross-character transfer, NPC fees or live completion. Preserve the original offline June tests as independent controls. No direct inventory permissions are added.

## Creator integration after workshop

Audit 18 is the intended final standalone compatibility milestone, not proof that all catalog operations execute. The offline workshop is a development/DM testing laboratory: draft and scenario exploration, synthetic cost, linked limit, recharge, and transactional rollback checks without touching character inventory or combat. Keep its tests and source as reference. Do not expand the standalone simulator indefinitely.

Next bounded engineering work: inspect the current spells admin/import paths, Build Magic Variant foundation, shared effect preview and crafting contracts at the merged head; produce a non-executing versioned shared draft contract adapter and a synthetic mounted editor preview parity fixture. Keep raw private catalog/rule snapshots out of Git. Establish draft vs publish vs inventory assignment authority; distinguish configurable effect blocks, GM-adjudicated effects, and actual implemented server handlers. Reuse existing runtime mechanisms and preserve original protected adapters. Do not treat workshop JSON as trusted executable instructions. Recovered custom cards require manual review before adoption. Separate explicit approval before deployment of material gameplay or permission changes, any hosted SQL, and live publication or inventory writers. Then finish actual spell and item editors in bounded tested increments, before crafting integration.

### Initial shared preview candidate, 2027-01-01

[Creator draft integration](research/CREATOR_DRAFT_INTEGRATION_2027-01-01.md) records source crosswalk, format and gates. Audit 18 finished; default-off shared preview on actual spell admin and MagicVariantBuilder is next exact-head browser/approval gate. Editing, catalog definitions, permissions and execution remain separate. Do not feed workshop exports into the reviewed catalog writer or assign preview-only effects.


## Shared editable draft integration (2027-01-01)

#494 is merged, opt-in preview remains off. The next candidate introduces shared local authoring and canonical export/reopen, not database persistence or executable effects. All 552 existing operation labels can be authored; typed fields cover common families, advanced structured data remains editable and requires rule review. See [authoring dossier](research/CREATOR_DRAFT_EDITING_2027-01-01.md) for exact scope and pending checks. Next separate design stage: server-side persistence/publication contract, then independently validated effect execution and crafting consumption. Campaign material requirements remain separate.


## Private creator drafts and revision history (2027-01-01)

Owner approved private creation/saving for any permanent signed-in user, publication only by authorized DM/admin, and immutable history with restore as a copied new revision. #496 merged; next [persistence research](research/CREATOR_DRAFT_PERSISTENCE_2027-01-01.md) tests account-bound draft revisions without touching hosted data. Draft storage, publishing, execution and crafting are different gates. Operational retention, account erasure, quotas and release authorization remain unresolved until scoped production design.


## 2027-01-01 — Owner ruling: routine crafting is automatic, GM notification only

Once crafting rules and the server transaction can reliably determine the correct output and meet all eligibility conditions, **ordinary crafting should not require DM/GM approval**. A player who meets material, recipe, tool/proficiency, cost, time and other configured requirements may craft when the relevant crafting shop/workshop is open, or while in town crafting as part of a long rest. The completed/started routine operation should notify the DM/GM rather than create a blocking approval request. The server, not the client, must verify the applicable path and actual requirements. This supersedes the routine per-craft manual-approval expectation in prior C33 self-craft research; preserve historical tests and receipt evidence. Do not remove the approval gate until the replacement authoritative eligibility, action/time/location, payer/material, transaction/replay/rollback and notification tests pass and owner approves release.

**Not a publication change:** DM/admin authorization still governs publication of custom definitions and campaign content eligibility; an unpublished/unvalidated effect or recipe cannot become a craftable item just by bypassing approval. For exceptional/unresolved/manual-rule cases, fail closed or send for adjudication, not an automatic craft. Proposed design: durable non-blocking notification/receipt, explicit audited DM intervention, one output/notification per successful idempotent transaction, no notification-only permission bypass. Commissioned settlement, merchant/NPC control, precise shop opening/town-rest authority, interruption/time expenditure and notification presentation still require research. No change to world/town map behavior or hosted SQL authorized here.


## 2027-01-01 — Owner-confirmed creator lifecycle and publication boundaries

Owner approved #497 after all exact-head checks. Merged `7c8d96f5aaf373a671e111d49f04436e41ce8d23`; tree `60743101a542e423c2c7cef80c6de8e59e8937ac` equals validated candidate `c44e61b7a3b3ebb979c742a171373086194e0d7e`. Seven applicable checks successful, three expected skips, [signed PG17/Auth/PostgREST](https://github.com/bob8675309/DNDNEXT/actions/runs/53172986105/job/164659137013) emitted all 19 CDSTORE markers and stopped the disposable stack, 3,111 transport cases, Codex no findings. [Merge receipt](https://github.com/bob8675309/DNDNEXT/pull/497#issuecomment-8286739907). #497 is research only, no production migration or runtime activation. Main/Vercel post-merge verification in progress when this receipt was prepared.

Additional explicit owner decisions: 
- Private unpublished drafts: the owner can archive and deliberately permanently delete the draft **including all revisions**. Ordinary saved revisions are immutable; a restore appends a new copy. Deliberate, authenticated deletion of an eligible unpublished private draft is a separate guarded operation, not ordinary update/delete privileges or a history mutation loophole. Published definitions/revisions are distinct and protected. Do not allow deletion of published content through draft removal. Account erasure, retention of non-content audit metadata, and quota/default tuning remain implementation decisions; never retain deleted private content through a hidden copy.
- DMs may publish only to their own authorized campaigns. Site administrators may publish globally. No user-metadata-based authorization, cross-campaign authority, direct catalog overwrite or implicit ability to execute/publish from owning a draft. Apply campaign content/source rules and explicit review, semantic validation and versioned publication. 
- Future direction: community/discovery page where DMs can communicate and share custom creations. A shared copy/template or discovery listing is distinct from a private saved draft, campaign-local publication, global publication, or actual campaign activation. No current social feature, automatic cross-campaign access, or publication bypass authorized.
- Routine validated crafting follows the [owner notification-only rule](CREATOR_ROADMAP.md#2027-01-01--owner-ruling-routine-crafting-is-automatic-gm-notification-only), not a blocking per-craft DM approval. Publication of new definitions remains an independent gate.

**Next task:** implement archive/restore and explicit owner-only purge research plus full server-side structural parity or explicit quarantined-invalid recovery. Prove archived state, stale/conflicting deletion, cross-account/anonymous denial, permanent content deletion, replay and quota reuse, and independent immutable published definition preservation in disposable PG17 with signed sessions. Then design deployable migration and flag-gated saved-draft UI; separate review of actual publish permissions per campaign and global scope. Production SQL, feature activation, gameplay and paid work still require authorization.



## 2027-01-01 — Private creator lifecycle successor candidate

Follow [the lifecycle research dossier](research/CREATOR_DRAFT_LIFECYCLE_2027-01-01.md). Base main `2efb12f05e9483921aa3225eb46b3b138adaf6d5` from #498; main checks and exact Vercel deployment verified green. Bounded isolated successor only: v2 archive/unarchive with generation guards, guarded permanent owner purge, content-free retired ID, protected publication fixture, structural SQL parity/quarantine and signed transport. Original 19 CDSTORE cases remain unchanged. Local Node tests passed (3,111 prior transport cases and new lifecycle contract); 14 signed CDLIFE cases, CI and review require exact-head evidence.

**Next task:** validate the lifecycle branch under disposable PG17/Auth/PostgREST, resolve review findings, and obtain owner approval for the major research/CI merge. Then design deployable persistence migration and flag-gated private draft UI against current contracts; campaign/global publication authority and automatic validated crafting remain separate gates. No production migration, gameplay, deployment, or paid work authorized.



## 2027-01-01 — Owner-approved #499 merge and private creator SQL candidate; visual review gate

Owner approved #499 and instructed: pause before building the interface, present several mockups and iteratively refine the selected design before implementing it. Merged #499 at `b2d8f53b635a03249158c2ecaec3af76c44fe13b`, exact tree `76bb6e9fd0859acd4b45fe67e31781a82c51e147` equals validated PR head `b02141eef121c902be94a3cd3bb184968a6ba8b5`; [8 checks + 3 expected skips and 33 signed witnesses](https://github.com/bob8675309/DNDNEXT/actions/runs/53176267978/job/164669493322), Codex no findings. Main three checks green and exact Vercel READY; no hosted SQL.

[Additive candidate dossier](research/PRIVATE_CREATOR_DRAFT_SQL_CANDIDATE_2027-01-01.md): standalone default-OFF SQL candidate under sql/candidates, new private namespace, six narrow signed-user RPCs, deployment collision and Auth checks, no game-data or UI changes, content-free quota-bounded tombstones and reference-only protected publication hold. Metadata verified live PG17/Auth contracts; no creator-draft tables visible; no inferred campaign ACL. Preserve original 33 signed witnesses and add ten CDCAND cases with 3,111 canonical SQL validations. Major candidate merge requires explicit approval; production migration and enablement separate. Account erasure, receipt retention, quota tuning and real publication permission remain unsettled release gates.

**Next task:** verify exact-head CI and code review on the database candidate; request owner merge approval. Pause at the visual design gate, compare several original mockups using the same spell/item/potion creator requirements, and refine the chosen design with owner feedback before implementing or changing any UI. No hosted SQL, feature activation or publication/crafting execution authorized.

## 2027-01-01 — #500 merged; owner visual design selection HOLD

Owner explicitly approved #500. Merged candidate head `88a0da33cbf7f137b5b48ee79c37318a6223c3ee` into main `4f1e433409b5d41a6d6915d6e58b0b18bfe06e63`; tree `f357bbae49b9c2a2cca38632aa703245502b7001` equals the validated candidate. [Signed creator-store check](https://github.com/bob8675309/DNDNEXT/actions/runs/53211033102/job/164779684207) and all 11 applicable PR checks passed (3 expected skips); Codex review reported no findings. Main Supabase Preview, handoff-registry and preservation checks passed; [exact Vercel production build READY](https://vercel.com/pauls-projects-2016aa54/dndnext/C8xsZGbLFzPwnLpsBnvxUJCw2FQQ). SQL candidate remains unapplied and default OFF.

[Creator visual design review](research/CREATOR_VISUAL_DESIGN_REVIEW_2027-01-01.md): four standalone offline HTML concepts delivered for owner selection, using verified existing project artwork and synthetic spell/item/potion drafts. Node VM smoke tests passed for four layout render functions and mock editing/lifecycle interactions; **real Chromium rendering, responsive layout and browser accessibility remain unverified** because this execution environment's Chromium launcher points to a missing binary. User can open the standalone file in the verified Windows browser environment. No live interface changes, publication, actual save/restore or gameplay execution. Mock controls are not a backend proof.

**Next task:** STOP at the owner visual gate. Await selection or combination of A–D, iterate standalone concepts until the owner approves the intended design, then plan a default-OFF creator UI implementation with isolated signed-session browser evidence. Do not advance UI routing, styling, navigation, production SQL, publication or automatic crafting runtime until their respective approvals. Preserve prototype and research history.



## 2027-01-01 — Owner feedback: distinct creator workflows and balance economy HOLD

Owner prefers the original A (Arcane Workshop) and D (Grimoire & Forge) visual styling, but rejected four largely reskinned approaches: compare genuinely different creation workflows, choose preferred elements, and refine before interface implementation. Owner also requires a balanced power/bonus versus tradeoff economy across spells, items and potions; item power generally increases rarity, while spell balance is more complex. This establishes design direction, not approved formula weights, rarity thresholds, spell-level budgets, pricing, or gameplay authority.

[Second visual study and balance design principles](research/CREATOR_VISUAL_DESIGN_REVIEW_2027-01-01.md#second-design-study--owner-feedback-and-balance-economy): standalone offline mockup four structurally different authoring paths (guided wizard, budget ledger, modular rule graph, reference comparator) sharing synthetic spell/item/potion draft state; existing artwork and A/D styling. Local Node VM tests passed across all 12 kind/workflow pairs plus step navigation, edits, shared state, rank/target/frequency changes, add/reorder/remove, reference matching, reset, invalid restriction credit, cap, material exclusion and escaping. Static HTML parse and ID check passed. Real browser visual/responsive/accessibility testing remains unverified (Chromium executable absent in this executor). The score, 30% cap, sample reference definitions, hypothetical thresholds and example penalties are **demonstrations only**, not substantive D&D balance decisions.

Live main `eca86420ff938eba76b9281c3eaac63891cf2486` (#501 docs-only); all three main checks passed. Exact Vercel record absent for docs-only head at observation; prior validated #500 ready. No site code, hosted SQL, publication, rule execution, or crafting paths altered.

**Next task:** Await owner comparison and selection of workflow elements and iterate design. Keep all interface implementation and actual economic/ruleset calibration gated; use existing mechanical contracts and benchmark evidence before proposing a shared balance engine. Do not equate definition approval with routine validated crafting approval; retain notification-only crafting owner decision.

## 2027-01-01 — Shared effect catalogue research

Owner approved shared building blocks for spells, items and potions, with future reuse across classes, species, feats and monsters. [Inventory and balance evidence](research/MASTER_EFFECT_CATALOGUE.md) at base `cad89916391c6721b131020452e445d5c8b1f89b`. Local Node catalogue tests passed across 3,576 card references, 552 labels, 78 variants and 345 alchemy records. Existing workshop tests passed 1,037 plans and 445 paths. Research scripts only. UI selection remains pending. No new runtime or database authority.

**Next task:** review high-frequency unclassified operations by source context, map item/potion mechanics to typed effects and resolve the Physical Prowess rarity discrepancy before calibration. Preserve prior source versions and avoid assigning unverified weights.


## 2027-01-01 — Material-driven physical enhancement and enchanting potential

Owner wants physical enhancement separated from rarity, with exotic material potential, increasingly difficult successful smithing/tempering checks, intrinsic properties, and achieved +N gating enchantment potential. Weapons grant +N hit/damage, armor +N AC. [Design and pinned source review](research/SMITHING_MATERIAL_TIER_DESIGN_2027-01-01.md) at `61029eedbff87f7b5e3211bb5d7153846cc1301e` identifies existing temper floors/stages, material profiles and +3 enchanting limits in client and SQL. #503 catalogue rarity anchors remain reference evidence for existing definitions, not an immutable mapping for new smithables. Exact DCs, materials, capacity, failure/rework, stacking and rarity scoring are not approved. No gameplay, DB, UI, CI or production settings changed; no new runtime tests. Prior verified #503 is on main. Existing held PRs preserved.

Maintain a distinction between existing published/source-defined bonuses and new material-driven crafting. Do not assign new custom items' physical grade from rarity or magic effects. Final rarity considers physical, intrinsic and enchanting effects together; no hard new grading table yet. Preserve notification-only routine crafting and the creator interface hold. See the [design dossier](research/SMITHING_MATERIAL_TIER_DESIGN_2027-01-01.md) for the architecture, balance risks and dependencies.

## 2027-01-01 — Preserve the crafting workshop and source material library

The owner requests continuing from the refined existing CraftingWorkspace, extending rather than replacing it. [Video/source crosswalk](research/CRAFTING_WORKSHOP_REUSE_2027-01-01.md) records the source coverage, defects and next tasks, including 73 crafting enchanting projections of the already-indexed 78 total variant rows, 48 physical material profiles and their quality variants, shared elemental essences and alchemy inputs. Include them in shared effect research with explicit role and provenance, retain existing staged interactions, and defer +5. Keep new creator UI and gameplay changes on hold until approved. 

## 2027-01-02 — Crafting refinement and shared catalogue crosswalk

Owner approves preserving and improving existing workshop design; ask about meaningful compatibility, rules and workflow choices rather than assuming old UI is frozen. [Shared source crosswalk](research/MASTER_EFFECT_CATALOGUE.md#crafting-source-crosswalk--2027-01-02) indexes existing physical/quality, shared essence, enchanting and alchemy references without creating duplicate executable definitions. Reconcile same-name candidates and inconsistent dice aliases before normalization. Proposed explicit per-trade material roles and one customizable base pattern are awaiting owner decision. No runtime, schema, balance or creator interface change; keep +5 deferred.


## 2027-01-02 — Tradeskill substitution and balance characterization

Both pending #506 design choices are now **approved**: one canonical material with explicit trade-specific roles/effects; one pattern with compatible choices/live preview, retaining unique recipe knowledge, IDs and receipts. [Tradeskill audit](research/TRADESKILL_SUBSTITUTION_AUDIT_2027-01-02.md) documents exact snapshot and balance sensitivities. Alchemy's flexible family substitution is an existing distinguishing feature; retain formula, realized potency, rarity, batch value, craft DC and cost as independently inspectable axes. Smithing should reuse typed role selection rather than copy alchemical DC discounts; enchanting should preserve reference traits and slot budgets. Scribe is an unfinished workshop; first three trades remain the primary integration scope. Owner review of advanced formula requirements and catalyst benefit policy pending. No new UI, rule calibration or gameplay permission granted. +5 deferred.
