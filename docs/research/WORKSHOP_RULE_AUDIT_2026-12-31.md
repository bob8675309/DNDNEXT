# Offline creator rule audit 1 — 2026-12-31

Baseline #470 at 307b6bf20526227891100498bd296406e8be1e3f. The generator produces private, editable draft data. It does not roll dice, change gameplay or authorize transfer to any live item.

## Evidence and corrections

Read-only inspection of spells_catalog structured entries recovered 19 percentage tags across ten spell families. Flattened text had lost numbers and some table rows. Preserve each source key independently. Compare [2014 rules](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/spells), [SRD 5.1](https://media.wizards.com/2016/downloads/SRD-OGL_V1.1.pdf) and [2024 rules](https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions) for context. Keep source prose and private builds outside Git.

- Augury, Commune, Divination and Secret Chest record cumulative chance and timing. Preserve edition-specific outcomes even when a generic tag label differs from the surrounding description.
- Control Water, Guards and Wards, Gust of Wind, Sending, Slow (XPHB) and Wish now retain the probabilities on the affected cards. Duplicating a spell with Wish excludes the stress risk.
- Restore Reincarnate tables independently for PHB and XPHB, PHB Confusion bands and direction die, Summon Lesser Demons counts, Chaos Bolt damage choices and scaling, and Air Bubble shared breathing.

## Reproduce the review queue

Run `node scripts/creator/auditWorkshop.mjs` from the root. Each result locates a source key, one-based card number and parameter path. The scanner follows nested values and review fields and looks for review, unspecified, unresolved and missing in strings. Classification is a triage aid. Manually assess false positives and unmarked gaps.

| Decision | Keys | Direct review field |
| --- | ---: | ---: |
| Curse stages | 10 | 10 |
| DM or controller decision | 12 | 11 |
| Feedback and stacking | 7 | 6 |
| Revival eligibility | 10 | 0 |
| Rule clarification | 12 | 8 |
| Timing and lifecycle | 12 | 9 |
| Total | 63 | 44 |

The original 62 direct records fell to 44. Nineteen more records are visible through other fields. Start with feedback loops and stacking, including reflected damage and repeated triggers. Then verify revival eligibility, soul consent and time limits per edition. Preserve unresolved DM judgments.

## Validation

Run `node scripts/creator/testWorkshop.mjs` and `node scripts/creator/testWorkshopBrowser.mjs --fixture-only`. Both passed. The private rebuild compared 1,037 keys (658 slugs, 391 XPHB) against the prior export and identity inventory. Exactly 25 plans changed, with 8,779 annotations intact. Embedded export parity, JSON round trips and dependency checks passed for spells, items and potions across 3,576 cards and 445 paths. Totals were 3,111 full drafts, 10,728 chains and 1,335 path exports. Browser evidence applies to #470 only.

## Feedback and stacking — audit 2

On 2026-12-31, the seven feedback and stacking records were checked against the structured catalogue entries. The earlier table is the audit 1 baseline. The scanner now reports 56 records, 38 direct and 18 from other fields.

### Owner decisions

- Circle of Scarlet offers one pool of 10 temporary HP per failed save. Three failures offer 30. The recipient can retain existing temporary HP or replace them. Zero failures give no offer.
- Shroud Blood can trigger on the loss of invisibility it granted. A distinct loss while the parent spell is active can offer the target a new reaction if available. Losing invisibility alone does not end the parent spell.

### Offline modeling decisions

- Warding Bond (both editions) uses damage taken and copies from target to originator only. Tether Essence copies damage taken and HP actually restored in either direction. Its two endpoints are peers.
- Each preview copy adds the link instance ID to the current branch. Reject a second traversal of that link. A separate hit or restoration starts fresh. The mixed-link test allows a return via a distinct link and stops the next traversal. The rule prevents infinite recursion but does not deduplicate converging branches.
- Dark Sacrament adds a radiant component only to qualifying radiant damage. Mortality adds a necrotic component to qualifying damage. Neither component starts a separate event.

Run `node scripts/creator/testWorkshop.mjs` to exercise the exported parameters in all three draft kinds. The pure examples in `previewFeedback.mjs` take resolved inputs and active links. Callers supply distinct link IDs, current eligibility, recipient mitigation or healing caps between hops and reaction availability. They must handle expiry, simultaneous zero HP and copy ordering, duplicate delivery, and authoritative resource spending before runtime integration. No preview controls or live handlers were added.

The private audit 2 build changed exactly the seven intended plans against audit 1. All 3,111 full drafts, 10,728 chain exports and 1,335 path exports passed parity, dependency and serialization checks. Synthetic build passed. Browser launch failed before page load because the cloud Playwright executable was absent. Windows evidence remains specific to #470.

## Revival eligibility — audit 3

Compared ten PHB and XPHB spell entries from the authorized catalogue read. The [2024 Dead glossary](https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary#Dead) supplies caster awareness and refusal across modern revivals. The draft also records persistent effects subject to duration and spell-specific removal, loss of attunement and a one-level reduction for existing exhaustion. These are descriptive parameters.

Four legacy entries explicitly require a free and willing soul. The legacy Revivify entry does not state a consent rule. The original 2014 general text was inaccessible through the publisher link. Keep this record flagged until checked. Its conservative preview requires willingness and DM confirmation. This is a provisional engineering choice. No automatic acceptance on silence.

| Spell | Window | Distinct checks |
| --- | --- | --- |
| Revivify | 1 minute | Exclude old age. No limb replacement. |
| Raise Dead | 10 days | Vital parts required. Exclude undead. |
| Reincarnate | 10 days | Humanoid body or fragment. Retain independent species tables. |
| Resurrection | 100 years | Exclude old age and undead. Restore parts. Keep legacy year and modern 365-day strain thresholds separate. |
| True Resurrection | 200 years | Exclude old age. If the original body no longer exists, require a spoken name and an unoccupied destination within 10 feet. |

For Raise Dead and Resurrection, use undead status at death for XPHB and current status for PHB. The preview treats the time limits as inclusive. Supply elapsed time in the stated unit after any applicable preservation. Calendar conversion, spell costs, caster authority, spirit identity, external prohibitions, and survival after revival remain outside the helper. A positive preview neither spends resources nor changes state. The helper is exercised from tests only.

Draft tests and synthetic build passed. The private comparison changed only the ten planned keys. Embedded draft parity, dependency and JSON checks passed for 3,111 full exports, 10,728 chains and 1,335 path exports. Browser launch stopped before page load because Playwright lacked its Chromium executable. No new browser acceptance. The scanner now reports 47 records including 38 direct fields.

## Timing and lifecycle — audit 4

Read the twelve flagged catalogue entries and applicable slot scaling. The offline examples in previewLifecycle.mjs are exercised from testWorkshop.mjs. They do not execute combat, consume inventory, add browser controls or change hosted data.

### Five resolved flags

- Wall of Thorns in both editions separates the piercing save at appearance from recurring slashing. Retain the legacy first-entry and end triggers. Apply the modern once-per-turn cap across recurring events.
- Flame Arrows closes the quiver to new draws at its limit. The preview interprets a projectile already drawn as retaining its charge through its own hit or miss, including the final draw. Exercise independent IDs, repeated outcomes and slot scaling.
- Creeping Death increments the threshold before ending on the third nonconsecutive success. The example rounds half down. It checks death on actual HP loss only, so raising the threshold alone cannot cause a death.
- Modern True Polymorph records destruction or death on the object-to-creature branch. The legacy text specifies zero HP or death. Keep destruction without a zero HP event flagged for the legacy branch.

### Seven open records

Preserve both opening-failure choices for Flesh to Stone (two editions) and Arboreal Curse. Test target-only and spell-wide expiry for Consumption, automatic damage alone or plus a save on a restrained 2014 Black Tentacles start, and pre-cast, maximum or DM-supplied ghost HP for Little Death. These examples require explicit input pending decisions. Legacy True Polymorph is the seventh.

The queue has 42 records (33 direct). All three draft kinds passed focused tests. The private comparison changed exactly 12 keys, preserved all 8,779 annotations and passed embedded parity, dependency and serialization checks on 3,111 full drafts, 10,728 chains and 1,335 path exports. The synthetic fixture passed. The browser attempt stopped before page load due to the absent headless executable.

## Owner rulings and staged curses — audit 5

The owner confirmed that the opening failure counts toward three for both Flesh to Stone editions and Arboreal Curse. The existing preview starts at one failure. Two further failures petrify. Consumption targets roll independently and a success frees only its target. Little Death uses the character's remaining HP immediately before the spell sets HP to zero. The owner delegated 2014 Black Tentacles. We retained it and chose automatic damage once with no additional start save for creatures restrained by that instance. Preserve the normal save for others.

### Curse checks

Compared the ten catalogue entries with the shared Shadowsteel progression and cure sections in [Grim Hollow chapter 7](https://forge.ecrooks.net/codex/sources/GrimHollowPG24/8). The general failed-save pattern and the explicit rest trigger support treating Insatiable Greed as dormant on failure. This is an inference. The initial damage and conditions are separate from staged effects.

- previewCurse.mjs replays one subject and supplied events. A failed initial save leaves the curse dormant until its own trigger. The published worked example counts ties as escalation. The check threshold starts at one, increases each non-escalating dawn and resets on stage change.
- Preserve ordered effect layers, giving later stages precedence where they contradict earlier effects. The helper does not adjudicate free text. Model the entire cure as one simultaneous group with distinct casters and components. Culmination replaces the earlier layers, stops checks and requires exceptional reversal.
- These are draft metadata and test examples. The existing browser stage cursor stays manual. No caster costs, inventory consumption, NPC control transfer, secret disclosures, world clock or spell execution are wired. Verify the general source against the licensed edition before live adoption.

Draft and fixture checks passed. Exactly 16 keys changed. Private embedded export parity, dependency and JSON checks passed on 3,111 full drafts, 10,728 chains and 1,335 paths. Browser launch failed before page load because the cloud Playwright binary is absent. Updated browser test checks the opening count and export, undo, both endpoints, and manual stage navigation. Windows evidence for #470 predates this change.

Remaining flags are 12 rule clarifications, 12 controller decisions, legacy True Polymorph destruction and legacy Revivify consent.

## Rule decisions — audit 6

Base #475 at 4f758e4ca7fe962224c8dbccc3ffbc9ee1adc02e. Compare raw catalogue tags, spell metadata and scaling before relying on flattened text. DNDNext owner rulings apply to these drafts. Preserve the printed variants for historical comparison.

| Source | Draft interpretation |
| --- | --- |
| Magic Missile, both editions | Separate d4 plus one per dart. Impacts remain simultaneous even on a repeated target. |
| Legacy Tiny Hut | Caster plus nine other creatures. Keep the Medium limit. |
| Theft of Vitae | Spend one Hit Die. Only the temporary HP cap scales by slot. |
| Earth Worm | Total cover from outside while swallowed. Confirmed by the raw display label and owner. |
| Maelfa’s Quickened Class | Slots 3–4, 5–6, 7–8 and 9 give one day, ten days, thirty days and one year. The printed first tier said thirty days despite the 24-hour base. |
| Dirge | Successful save halves speed through the end of the target’s next turn. |
| Somnolence | Exempt nonsleepers and exhaustion-immune creatures before comparing HP. Maximum HP takes priority on a tie. |
| Investiture of Venom | Caster chooses one defense the target actually has. |
| Legacy Revivify | Owner requires a free and willing spirit. Refusal blocks return. |
| Legacy True Polymorph | Destruction ends the transformation even without a recorded zero-HP event. DM adjudicates survival after reversion. |

Additional interpretations inferred during the audit. Flense uses CON on the initial hit based on its save tag and repeated save. Legacy Hunter’s Mark follows the triggering weapon damage type. Modern force remains separate. Suffocate retains the printed rounds formula and rounds the 30-second minimum up using the [six-second combat round](https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game). These are offline assumptions. Keep damage-type selection for mixed hits outside the helper.

Run `node scripts/creator/auditWorkshop.mjs` for text markers and add `--decisions` for 13 manual decisions. Six Dominate records describe temporary orders without ownership transfer. Two Move Earth records require DM judgment for unstable structures. Both Zone of Truth drafts preserve silence and evasion. Modern Imprisonment requires DM approval of a likely observable release trigger, with no automatic decade timeout. Modern custom Wish keeps regional and divine consequences with the DM. Legacy True Polymorph adds the survival decision. These are metadata, never permissions.

The unchanged scanner returned no remaining wording markers. This does not detect omitted rules or certify live use. TestWorkshop and the synthetic build passed. Private embedded comparison changed exactly 26 keys. All 3,111 complete drafts, 10,728 chains and 1,335 path exports passed dependency and serialization checks. The new calculations are pure examples in tests. No new browser controls. Playwright could not find Chromium here.

## Transfer baseline after #476

Windows Chromium evidence for both audit heads is recorded in [workstation recovery](../LOCAL_WINDOWS_DEVELOPMENT.md). Both PRs merged. From the repository root run `node scripts/creator/testWorkshopTransfers.mjs` with Node 22. No database or browser required.

Each whole plan, source chain and named path is forked as a spell, item and potion. The test verifies block order, parameters, provenance, dependencies, JSON round trips and independent editing. Spell activation, targets and duration stay with the spell. Potions default to one dose and the drinker. Items require a trigger, charge policy and recipient. Both transfers clear the top-level duration and concentration.

The private audit 6 comparison and synthetic checks each covered 10,116 transfers and 24,246 block occurrences. Counts include overlapping selections. Preserving blocks can retain spell-specific instructions inside them. Inspect those separately before using these drafts in gameplay.

## Material and transfer fidelity — audit 7

The read-only catalogue comparison matched 1,037 keys, material flags, range, area shape and size, duration and concentration to audit 6. This tests field parity. A point range may still produce an area described inside a card. The 75 explicit area records are not a full area-effect census.

### Material evidence

Of 569 material spells, 395 had nonempty flat material text. Another 174 had only structured material evidence (165 priced). Spell drafts now flag all 569. The private input accepts material_component or raw_payload.components.m with material_text as fallback. Prefer the narrow projection. Original material descriptions are omitted from the generated data. The 188 structured cost tags are preserved as catalogue copper values, independently of the currency amounts recognized in 192 descriptions. Twenty records had quantity or multiple-price cues. Consumption tags included 93 true and three optional. No tag means unknown. A tag can apply to only part of a component set.

Never sum or bill from these hints. Warding Bond can specify a per-ring price. Astral Projection scales by recipient. Legend Lore combines consumed and retained materials. The price matcher recognizes integer currency markers only. Quantity detection is heuristic. Item and potion activations do not inherit spell material fields.

### Transfer triage

Run `node scripts/creator/auditTransfers.mjs PRIVATE_INPUT.json` on the same private array used by buildWorkshop. Keep the output private. The report names source keys and zero-based block indices without returning catalogue prose. Full-plan keyword matches overlap. Payment 242, recipient or source role 768, expiry 663, scaling 407. They are candidates for inspection, not defects or a cleared list. Payment includes action costs and expiry includes references to turns.

Compared eight XPHB entries against their source rules. Cure Wounds and Revivify require touch, Misty Step requires a visible vacant destination, Spirit Guardians follows the bearer, and Warding Bond has link termination conditions. Glyph of Warding carries an embedded up-front payment on the stored-spell path. Hex defers retargeting to a later turn. Hunter's Mark now explicitly requires the new target to be visible and in range. The legacy plan and Hex are unchanged.

Private rebuild preserved 8,779 annotations, 1,036 unchanged card sequences and 445 named paths. Embedded parity and dependency checks passed for 3,111 full drafts, 10,728 chains and 1,335 path exports. The separate synthetic transfer test covered 10,116 transfers and 24,246 blocks. Chromium was unavailable. The report does not mutate any draft or grant gameplay authority.

## Material switches and payment review — Audit 8

The offline session has two independent switches. The owner selected ordinary off (including unpriced and exactly 100 GP) and over 100 GP on. V and S remain as authored. Switching drafts retains the settings until reload. JSON exports preserve activation and add componentPreview only for spells. Item and potion drafts remain isolated. No automatic charge, focus substitution, component consumption or change to embedded effect costs.

Prices use integer copper equivalents per listed amount, falling back to the catalogue tag if no amounts were extracted. Keep quantities, alternatives and source ambiguities for human review. No summing across components. A missing description without price and differing switches needs review. These are extracted price hints, so check the actual rule before enforcing any requirement. A mixed spell retains M with separate decisions. Defaults across 1,037 records gave 468 without materials, 454 waived, 109 required and six mixed. All original rows and 8,779 annotations survived unchanged. Verified 4,148 policy projections, 3,111 drafts, 10,728 chains and 1,335 named path exports.

Run node scripts/creator/testMaterialPolicy.mjs and node scripts/creator/testWorkshopTransfers.mjs. Run node scripts/creator/auditPayments.mjs PRIVATE_INPUT.json privately for a card index. Preserve the original transfer report. Its 242 payment candidates contain 316 flagged cards. Of these, 126 cards across 117 keys also mention expiry. Overlapping text matches include action 179, movement 84, vitality 68, slot 49, explicit zero 41, pool 38, goods 27, dice 24, injury 1 and examination 1. These categories prioritize review only. Distance may be range, points may be HP, a slot may only scale an effect, and zero action cost does not clear other expenses.

Legacy Hallucinatory Terrain uses careful examination. Forbiddance defers material consumption to the last cast of a sequence. Cordon of Arrows spends ammunition per shot, and a spent ward can end protection without any gold transaction. Keep these distinct from initial spell requirements. Next action — inspect the 12 slot and expiry overlaps, including both Glyph of Warding paths, and record which costs survive transfer.

## Slot payment review

Run `node scripts/creator/auditSlotPayments.mjs` and `node scripts/creator/testSlotPayments.mjs`. This reviews the existing plan fields in the intersection of payment and slot flags, without requiring a private export. It does not certify the completeness of those flags or enforce any costs.

Of 49 cards on 45 source keys, 38 use slot information only as a scaling parameter (including zero increments). They may still cost actions, Hit Dice or other resources. Preserve scaling inputs for copied effects. Never infer another slot payment from scaling. Twelve of the 49 cards also match expiry.

- Secondary casters on circle paths require minimum slots of 4 for Dirge, 2 for Songal's Elemental Suffusion, and 3 for Doomtide and Spellfire Storm. Keep these conditions on the group path. Require explicit participant and resource mapping before item reuse.
- Both Glyph of Warding stored-spell paths represent prepayment. Preserve that prerequisite and avoid a second charge at release.
- Counterspell (XPHB) preserves the interrupted slot. Antimagic Field (PHB) retains the expenditure. Seal Spellcasting combines normal expenditure on failure with separate scaling. Bind these rules to the affected cast.
- Simbul's Synostodweomer uses the triggering slot level to size target Hit Dice. Weave Numen spends a thread for an effective level increase. Keep the actual resource and owner distinct from the level input.

Unknown slot fields should stay under review. No inference here changes a plan, issues a roll, authorizes billing or converts an effect automatically.

## Goods and consumption

Run `node scripts/creator/auditGoods.mjs` and `node scripts/creator/testGoods.mjs`. These cover the goods subset of the payment heuristic, not a guarantee of catalogue completeness. Both transfer types preserve the original card parameters and trigger without inheriting the donor activation material. No automatic inventory changes or adjudication.

- Both Cordon of Arrows versions spend one piece per shot regardless of save. Flame Arrows counts new draws. Both Forbiddance versions defer consumption until the last cast in the same place over 30 days.
- The three staged curses tie components to simultaneous curing casters. Avoid billing the initial attacker. Heroes' Feast requires a completed meal. Planar Ally suggests negotiable service prices.
- Spellfire Storm's sapphire belongs on the circle path. Steal Immortality combines a reaction material with nine Hit Dice. Reconcile these against activation evidence before any deduction to prevent duplicate charges.
- Create Spelljamming Helm consumes the rod. Consume Mind and Phoenix Flames involve remains or sacrifice. Extract Iron produces material.
- Six action cards, an animation target budget, a climbing exemption and a ghost form change are unrelated to goods expenditure. Unknown patterns remain under review.

## Vitality transfer review

Run `node scripts/creator/auditVitality.mjs` and `node scripts/creator/testVitality.mjs`. Supplementing the 68 payment matches with explicit fields and temporary HP operations found 25 more cards across the catalogue. The union contains 93 cards on 80 source keys. This is a review of plan metadata, not a complete source-text audit. The 186 checks compare full item and potion forks with their source cards. Individual copied chains and live execution remain separate.

- Distinguish 22 reservations, eight caster dice cards, two target dice cards and optional healing. Burst Forth and Sanguine Fusillade require seven dice before optional increases. Reusing spent dice for darts must not bill them again. Keep target choice separate from original caster modifiers.
- Preserve 26 temporary HP cards. Circle of Scarlet offers one keep-or-replace pool of 30 for three failures. Theft of Vitae spends one die while slot scaling raises only the cap.
- Legacy Sleep and Color Spray allocate a spell pool by current HP. Do not debit creature HP. Zero-HP triggers, ward replacement, form snapshots, maximum changes and actual sacrifice need separate handling. A blood material is not a Hit Die.
- Keep staged effects under review. No automatic choice of payer, inventory debit, damage application or healing occurs.

## Dice chain review

Run `node scripts/creator/auditDiceChains.mjs` and `node scripts/creator/testDiceChains.mjs`. Scope is the 22 plans opening with reserve dice. Of 90 selectable chains, 64 include that card exactly once, including the reservation cards themselves. The remaining 26 across 11 keys omit the casting cost. This is a review queue. Circle of Scarlet's temporary HP chain depends on the area and saves but its amount does not read the reserved dice. Automatically charging for that standalone copy would impose a rule on the new item.

inspectDiceChains accepts draft blocks and preserves the existing dependency warnings alongside separate findings. Tests remove prerequisites, move a reservation after its consumer, substitute another source, edit parameters and repeat reservations. Duplicate source identities cannot establish which independent cast was intended. The utility flags ambiguity without deduplicating, spending or rewriting. It does not validate arbitrary custom card semantics or other payment shapes. Workshop UI and exports are unchanged.

## Workshop dice guidance

Audit 9 reuses the standalone checker with a lookup of the workshop source rows. JSON comparisons ignore property order. Valid edits, removals, moves and copies refresh guidance. Spell, item and potion JSON include diceReview entries with source key, zero-based source index and draft position, reason and message. Visible card numbers start at one. Original dependencyWarnings remain separate. Export stays available for intentional customizations. The checker neither assigns independent cast identities nor enforces payments. Scope remains the 22 plans beginning with reserve dice.

Private rebuild preserved 1,037 records and 8,779 annotations. Embedded guidance matched the standalone checker for all 3,576 item chains intact, without the first block and duplicated. The synthetic browser test edits and restores a reservation, removes it, exports the partial potion and appends duplicate reservations. Require Windows browser evidence for the new interaction.

## Combined workshop resource guidance

Audit 10 adds advisory resourceReview to spell, item and potion JSON and renders the same guidance in the draft. Covers 38 cards in 15 categories including direct and optional Hit Dice, target spending, damage, maximum HP transfers, death, sacrifice, ammunition, deferred consumption, simultaneous cures, service negotiation, circle participation and stored spells. Existing diceReview and dependencyWarnings remain independent. Edited cards retain clearly labeled original terms. Repetition is a prompt to check independent uses. No payer is assigned, no current cost is inferred from custom text and no resource is spent. This is targeted coverage only.

Run node scripts/creator/testResourceReview.mjs for 15,174 full, chain and named path drafts. Private Audit 10 preserved all 1,037 records, 445 paths and 8,779 annotations. Embedded and standalone results matched across 10,728 item selections including shortened and repeated copies. Synthetic browser coverage includes target spending in a potion, damage and maximum transfer in an item, and edited and repeated sacrifice in a spell. Audit 9 evidence does not cover this UI.

## Optional effect assignments

Audit 11 adds block.assignment to explicitly customized cards. Payer and recipient options reflect spell, item or potion context. Timing can represent preparation, activation, trigger, use, turn, final cast, expiry or no payment. Restore source rules deletes the assignment only. Original parameters, trigger and source guidance stay independent. Reordering keeps the same override with its card. Unconfigured cards retain existing behavior.

The export includes assignmentReview with zero-based card positions and issues. Partial choices, inconsistent no-payment choices and secondary casters outside spell drafts prompt review. Warnings allow unfinished draft export. They do not authorize charging, validate player control, resolve a specific actor or enforce gameplay. An empty review list means no assignments. Test with node scripts/creator/testAssignments.mjs.

Checked 10,728 card instances and embedded validation in 3,111 full drafts, preserving 1,037 records and 8,779 annotations. Browser test covers editing, partial export, movement and reset for all three kinds. Audit 10 evidence predates these controls.

## Workshop resource terms

Audit 12 adds optional block.terms with raw strings for correction and termReview with zero-based positions, issues, summaries and numeric preview examples. A card can specify one cost in whole units, an increase per higher slot, additional target or additional use, and a maximum. The preview shows the base plus the first two increases. CP supports smaller currency values. Consent and maximum uses with reset intervals can be configured separately. Blank controls preserve source rules. Reset clears both terms and assignment. Invalid drafts remain exportable with warnings. No consent is collected, counters tracked or costs charged.

Run node scripts/creator/testDraftTerms.mjs. Checked 10,728 card instances and embedded previews in 3,111 drafts. Private rebuild preserved 1,037 records and 8,779 annotations. Synthetic browser test covers incomplete terms, capped scaling, consent, use limit, movement and reset across all three draft types. Audit 11 evidence predates this UI.

## Shared costs and linked limits

Audit 13 adds optional block.links, block.extraCosts and an advisory sharedCosts export. Additional fixed costs inherit payer, timing and consent. Names ignore case and outer whitespace. Matching payment names count once per preview if cost, scaling, pool, payer, timing and consent agree. Blank payment names are independent across cards. Repeated identical costs within a card require explicit names. Pool names group Charges with a matching payer and capacity. Shared use limit names require matching counts and reset periods. Restore source rules clears the entire override.

Combined totals group base amounts by payer, timing, unit and pool. The preview assumes full pools and one use of every configured card together, including alternatives. It excludes scaling, implicit source costs and actual actor resolution. Conflicts, invalid costs and overdraws suppress combined totals. Linked limits do not enforce live counters.

Run node scripts/creator/testSharedCosts.mjs. Checked 3,111 drafts, including duplicate payment conflicts, pool capacity and linked limits. Private rebuild preserved 1,037 records and 8,779 annotations. Browser coverage adds a second cost, checks the pool balance and validates movement, removal and reset. Audit 12 evidence predates these controls.

## Offline activation simulator

Configure terms on one or more cards. Choose the cards to simulate together, enter whole scaling steps above base and explicitly assume consent when required. Preview does not commit. Activation applies selected configured payments across all timings at once. Shared names count once per run. Named pools start full and reject overdrafts. Other resource types accumulate spend without inventory checks. Limits are per card or shared group. Only the selected interval resets matching counters. Never limits survive interval resets. Manual recharge is separate and capped. Undo restores a prior successful event. Restart and draft edits clear simulation state. The ledger is not exported.

Run node scripts/creator/testSimulation.mjs. Checked 3,111 drafts, including separate embedded verification, plus focused consent, duplicate selection, scale, recharge, atomic failure, linked limits and reset cases. The private rebuild preserved 1,037 records and 8,779 annotations. Browser coverage adds preview, activation, consent gate, recharge, undo, reset and export isolation. Audit 13 evidence predates these controls.

## Staged activation and synthetic balances

Audit 15 filters selected cards by assignment timing, with all timings as the default. Each queued stage snapshots card choices, phase, scaling steps and assumed consent. Each stage is a separate use. Preview and failed sequences commit nothing. Successful sequences are one undo event. Draft edits and restart clear simulation state. The last eight events appear in the ledger. No simulation history goes into draft JSON.

Choose an explicit payer and unit account before spending to set a starting amount and ceiling. Named pools use the draft capacity. Unconfigured non-pool balances remain unbounded spending records. Restore increases the selected balance up to its ceiling without erasing spending history. Accounts represent roles, not resolved players. Units are independent without currency conversion.

Run node scripts/creator/testStages.mjs. Fixed reset on an uninitialized ledger. Checked 3,111 synthetic scenarios and embedded phase and rollback behavior in 3,111 full drafts. Private rebuild preserved 1,037 records and 8,779 annotations. Windows test adds insufficient funds, restoration, sequence preview, activation, undo and export isolation. Audit 14 evidence predates this interaction.

## Reusable workshop scenarios

Audit 16 saves independent copies of named queues within the current draft session. Duplicate, remove or move stages earlier. Load replaces a nonempty queue only after confirmation. Saved stages retain simulated consent and scaling inputs, never balances. Restart clears the ledger and queue but preserves saved scenarios. Draft edits or page reload clear them. Draft exports remain unchanged.

Blank use names preserve independent activations. Within one sequence a shared name (trimmed and case insensitive) links distinct explicit phases. Each named group counts once for that use. Separate costs, consent and per-card limits still apply. Repeated phases and payment names crossing linked phases require correction before running. A failed stage rolls back the entire sequence. Replaying a scenario starts a new use.

Run node scripts/creator/testStages.mjs for 3,111 synthetic scenarios and focused linked-use regressions. Embedded linked run passed. Private rebuild preserved 1,037 records and 8,779 annotations. Browser tests cover save, queue changes, duplicate phase rejection, reload, restart and deletion. Audit 15 evidence predates these controls.

## Portable workshop saves

Save workspace exports DNDNext-workshop-1 JSON containing editable draft, source card snapshots, material preferences and saved scenarios with simulated consent. Active queues, ledger and history remain ephemeral. Save before editing or closing. Keep files private. Export draft JSON remains separate. Open workspace or draft JSON validates before confirmation and recalculates derived guidance. Original source steps are checked separately from editable fields. Changed snapshots require the original workshop. Legacy draft JSON lacks original snapshots and saved scenarios, so the import warns about limited compatibility checks. Source records and scenario references are checked, not author authenticity or rule correctness.

The reader limits input to five million characters, 500 cards, 100 additional costs per card, 100 named scenarios and 200 stages each. Save validates with the same reader. Node testWorkspaceFile.mjs exercised 3,111 workspace and 3,111 legacy round trips plus rejected inputs. The private rebuild passed 3,111 embedded restores and preserved all 8,779 annotations. Browser tests exercise save, malformed JSON rejection, restoration, scenario reuse and draft export parity. Audit 16 evidence predates these controls.

## Explicit workspace recovery

Audit 18 retains the original version-one workspace format. Normal imports remain strict. Inspect validates historical snapshots separately from current catalog lookups. If any card from a source has a changed/unavailable snapshot, all saved cards from that source require explicit custom recovery together (including cards whose own snapshots still match). Compare saved and current snapshots, or cancel to keep the current draft and use the original workshop. Never silently relink by index. Recovery preserves customized parameters, operation, trigger, cost overrides, terms, assignments, linked pools, material settings and named scenario card positions. Historical origins become previousSource on custom cards; active source indexes, paths, clause offsets, topics and prerequisite indexes are removed. The old snapshot remains visible and exportable, not authoritative. Review dependencies, implicit costs and rules manually before any use. The primary source must still exist; legacy files without original snapshots cannot use recovery. Card snapshots do not establish a complete source revision, authenticity, spell envelope changes, or compatibility of unsaved prerequisites. Keep original saves.

Node testWorkspaceFile.mjs covers 3,111 migrated spell/item/potion drafts and 3,111 each unchanged workspace/legacy imports, transferred sources, missing sources, shifted index, repeated clauses, invalid snapshots, incomplete/duplicate approvals and re-save. Actual private catalog rebuilt unchanged with embedded parity across 3,111 drafts. All existing offline Node regression suites and synthetic build passed. Browser test adds explicit cancellation, confirmation dismissal, custom recovery, scenarios and re-open. Cloud browser executable absent; require exact-head Windows standalone evidence. No runtime or hosted persistence.
