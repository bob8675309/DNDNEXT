# Composable spell mechanics coverage — baseline v0.1 (2026-12-23)

**Purpose:** Resume the owner-approved October 31 architecture: identify each reusable mechanic/effect/condition once, compose source-qualified spells from those mechanics, and eventually expose a reviewed visual Admin Spell & Effect Creator. Do not make one new hardcoded RPC for every spell. This is a research/coverage ledger, not an executable catalogue, rule publication, or release.

## Source and scope

Verified GitHub main `1ead819fbd93542e1b72824a0f0adf346b09eb23`; owner canonical starting head `6914ca41846903dfb3d9eb70830c28b4642fee18`; open draft #309 `a24006624380570bd693a768e97a0c689f1d42b5` (47 immediate paths), #312 `26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254` (65 immediate paths; inherits #309). These counts are not full inherited-tree dispositions. No original retirement is authorized.

Authoritative design: [owner D1–D6](../SPELL_ENGINE_DECISIONS.md), [composable engine](../Composable_Spell_Engine_AI_Readiness_2026-10-31.md), [pre-pivot audit](../Spell_Engine_PrePivot_Audit_2026-10-31.md), [P1 schema](../Spell_Recipe_P1_Schema_2026-10-31.md), [October mechanics audit](../Tactical_Spell_Mechanics_Review_2026-10-31.md), [common character effects requirements](../Character_Effects_Cross_Conversation_Requirements_Audit_2026-10-24.md). Maintain the existing P0–P5 phase names: P0 inventory/decisions, P1 formal schema, P2 shadow planning/parity, P3 primitive proof/lifecycle, P4 guarded executor and incremental transition, P5 authoring/future Actor AI. Mechanics-first is a reaffirmation, not a new phase numbering or a new parallel engine.

Evidence inputs: [19-adapter manifest](../../scripts/data/tactical_spell_preservation_20261107.json), [deployed recovery](../Deployed_Tactical_Spell_Effects_Smoke_Recovery_2026-11-07.md), [historical exact-source manifest](../audits/SPELL_ENGINE_PR309_PR312_EXACT_SOURCE_MANIFEST_2026-11-12.json), [archived effects inventory](../audits/SPELL_EFFECTS_ARCHIVED_RESEARCH_MAIN_BLOB_PARITY_2026-11-12.json), [PR346 depth review](../audits/PR346_SPELL_ENGINE_REQUIREMENTS_NO_LOST_DEPTH_2026-11-15.md), original [P2 shadow parity](https://github.com/bob8675309/DNDNEXT/blob/26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254/docs/Spell_Recipe_P2_Shadow_Parity_2026-10-31.md) and original [transaction candidate](https://github.com/bob8675309/DNDNEXT/blob/26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254/docs/Spell_Recipe_P2_Transaction_Candidate_2026-10-31.md).

Historical catalog counts: 1,037 imported rows, 391 XPHB rows; 24 attack-type, 154 save, 34 area, 23 healing signals (overlap; missing values; not mutually exclusive). Historical `spell_effects` is descriptive (one broad row/spell), not executable recipes. No current catalog recount or hosted SQL was performed. This baseline indexes **39 distinct XPHB names**: the union of 24 historical attack entries (22 exceptional), eight separately classified nonattack exceptions and 19 existing tactical adapters. It is an initial **inventory**, not 39 reviewed rules-complete recipes, and does not classify the remaining catalog. The 12 P1 examples are a subset. Spell names represent source-qualified XPHB only; official source verification and content rights are independent release gates.

## Status legend

- **R** = documented/reference implementation in existing tactical authority; reuse after source/behavior comparison. Not a generic recipe operation release.
- **S** = P1 closed schema/preflight shape; pure structure, not executable. All 12 examples have approved=false/executable=false.
- **H** = original held research, candidate or historical classification only.
- **G** = gap: no reviewed generic implementation evidenced by this audit; investigation can find a reusable consumer, not necessarily new code.
- **C** = cross-cutting authority, required even when not a visible Creator block.

A row may have multiple labels. No row is "available for publishing/casting from Creator." Verify source grants, operation semantics, and signed parity before promotion. Do not derive executable payloads from imported prose, a metadata heuristic, or model output.

## Mechanics inventory (grouped by reusable operation, not spell)

| ID | Mechanic / parameters | Reference examples (XPHB) | Current evidence | Next acceptance / Creator need |
| --- | --- | --- | --- | --- |
| M01 | Target identity and selection: creature/self/object/point; eligible/friendly/chosen; count/repeated vs distinct | Fire Bolt, Healing Word, Word of Radiance, Steel Wind Strike | R/S; object shape only S; held distinct multiattack H | Source/participant/hidden eligibility, exact cardinality; no truncation of eligible area members |
| M02 | Range, LOS, cover and origin; caster/selected point/impact | Fire Bolt, Thorn Whip, Sacred Flame, Ice Knife | R/S, hybrid H | Authoritative hex targeting; distinct attack AC / Dex save / ignore-cover semantics, legal object and close-quarters handling |
| M03 | Point sphere, all eligible targets | Acid Splash, Fireball | R/S; Fireball S/H | Geometry membership + independent saves, hidden result masking; not limited selectable targets |
| M04 | Caster emanation, chosen targets | Word of Radiance | R/S | Selection vs automatic inclusion, origin and eligible member validation |
| M05 | Directional cone/line | Burning Hands, Lightning Bolt | R/S | Direction and distance/width, exact server-derived set, shared damage/half save |
| M06 | Ranged/melee spell attacks, attack bonus, crit, cover, advantage/disadvantage | Fire Bolt, Poison Spray, Shocking Grasp, Chill Touch | R/S | Use existing roll authority; controlled d20 and legal target checks; nearby-hostile limitations remain explicit |
| M07 | Saving throw: ability, DC, independent target outcomes, cover/advantage | Sacred Flame, Inflict Wounds, Toll the Dead | R/S | Six-ability support independently established; save profile and consumed modifiers; no duplicate calculation |
| M08 | Auto-hit / allocated projectiles (no attack roll) | Magic Missile | R/S; reaction gap | Exact allocation, repeated targets, resource spend and Shield interruption gate before full automation |
| M09 | Bounded repeat: independent attacks/dice, repeated/distinct targets | Eldritch Blast, Scorching Ray, Steel Wind Strike | S/H; #402 synthetic | One repeat contract, per-attack RNG/mitigation and sequential HP/temp HP; character vs slot count; no duplicate spend |
| M10 | Branch and sequence: onHit/onMiss/save success/fail; secondary area | Ice Knife, Sacred Flame, Inflict Wounds | R/S, Ice Knife shape S/H | Branch join, hit-or-miss explosion, per-target results, no duplicate execution |
| M11 | Typed damage and mitigation: dice, bonus, full/half/zero, critical, resistance/immunity/vulnerability/flat reduction/temp HP | Fire Bolt, Burning Hands, Lightning Bolt, Magic Missile | R/S | Existing damage and equipped mitigation authority; ordering/floor/overkill/zero HP; never implement rival damage engine |
| M12 | Roll scope/group: once per cast, target, attack, projectile | Word of Radiance, Acid Splash, Eldritch Blast, Magic Missile | R/S, H repeat | Actual cache, independent saves, shared cast rolls, compatible shape, no reroll on replay |
| M13 | Healing; target HP bounds, casting modifier, healing lock, damage-derived heal | Cure Wounds, Healing Word, Mass Healing Word, Vampiric Touch | R/S; mass and linked heal H/G | Actual healing helper and anti-heal gate; healing modifier and mass/linked behavior absent from P1 examples |
| M14 | Temporary HP grant/replacement (not healing) | False Life | R; G in P1 | Existing temp HP authority, replacement choice and upcast; separate typed operation |
| M15 | Scaling: fixed, total character level tiers, slot upcast, source/class-specific feature | Fire Bolt, Eldritch Blast, Scorching Ray, False Life, Fireball | R/S/H; Fire Bolt discrepancy | Distinguish character/class/slot, cap counts, spell-specific invocation entitlement, never copy legacy bug |
| M16 | Conditional dice type/count and damage type selection | Toll the Dead, Chromatic Orb, Sorcerous Burst | R wounded check; H/G chosen damage, conditional leaps/exploding dice | Server predicate allowlist and bounded extra rolls, not arbitrary user expressions; no inferred feature modifiers |
| M17 | Apply/remove named condition with source, immunity, stacking and expiry | Ray of Sickness, Grasping Vine | R shared condition infrastructure; G recipe nodes | Review actual mechanical condition consumers, apply/refresh/remove semantics, immunity and no mode bypass |
| M18 | Timed movement modifier (speed) | Ray of Frost | R; G in P1 | Source next turn start, effective speed, stacking/cleanup and revalidation of movement |
| M19 | Timed action/reaction restriction | Shocking Grasp, Magic Missile (Shield gap) | R suppression; G general reaction windows | Opportunity attacks only until target turn start; other reactions not disabled; event continuation |
| M20 | Timed healing denial | Chill Touch | R; G | Source next turn end; every healing path including 0 HP, expiry and restore |
| M21 | One-shot roll modification and consumption | Guiding Bolt, Vicious Mockery, Mind Sliver | R; G recipe | Ally/source scope; next qualifying roll only; advantage/disadvantage cancellation; distinct source/target expiry; save die penalty |
| M22 | Forced movement, teleport, grapple and position validation | Thorn Whip, Steel Wind Strike, Grasping Vine, Bigby's Hand | H/G spell composition; existing tactical position authority | Occupancy, distance/destination, size/legal movement and triggers; do not change map runtime in audit |
| M23 | Light/reveal/visibility and environmental effects | Starry Wisp, Produce Flame | H/G | Visibility and hidden-information filter, qualifying target, duration; ignition/objects require explicit review |
| M24 | Later-turn trigger/delayed damage and conditional repeat | Witch Bolt, Melf's Acid Arrow, Flame Blade | H/G; timed hooks R | Turn-event source/target, miss rider, later action cost, bounded persistent work |
| M25 | Concentration/duration/lifecycle (start, maintain, break, expire, source removal) | Witch Bolt, Spiritual Weapon, Vampiric Touch, Bigby's Hand | H/G; existing timed state R | Lifecycle and concentration authority incl. interruption, cleanup, recipe revision pinned; not a P1 operation |
| M26 | Persistent entity/zone/modes, summons, repeated actions | Spiritual Weapon, Bigby's Hand, Mordenkainen's Sword, Grasping Vine | H/G | Legal subsequent actions, ownership, spawn/cleanup, mode selection, ongoing events |
| M27 | Chain/rebound target eligibility, bounded extra dice | Chromatic Orb, Sorcerous Burst | H/G | Trigger condition, repeat cap, distance and target exclusions; no unbounded RNG |
| M28 | Source-qualified assignment, known/prepared, grant and feature filters | All; Warlock invocation vs Scorching Ray | C/R/H | Admin/GM/delegated authority and current availability; distinguish levels, source and entitlement; held #312 profile v1/v2 |
| M29 | Action/bonus/reaction, slot/charge, resource bridge | Healing Word, Magic Missile, Cure Wounds; later-turn casts | C/R/S limited cost shape/H | Server validates turn, slot pool and one slotted-spell rule, persistent ledger, no client resource spending |
| M30 | Atomic transaction, request identity/replay, locking, log/version/independent readback | All; #402 repeated-target assertions; #312 replay and locks | C/R/H | Same-token revocation, stale turn, cross-command contention, fail-closed replay, late-failure rollback, shared encounter-first lock contract and exact teardown |
| M31 | Legal-action discovery, presentation/visibility, versioning/review | All, future Creator and Actor AI | C/R limited controls; S fingerprint; H/G | Server-issued legal options, current authorization and feature flags; immutable published recipe ID + campaign overlay; no arbitrary SQL/JS, no AI rules authority |

Additional gaps beyond the indexed cohort (not estimated from catalog metadata): other save/attack/condition predicates, persistent zones and terrain, counter/reaction/interrupt, multi-mode utility, summons/transformation/illusion, ritual/component/consumable/Pact Magic/limited-use costs, noncombat rules and GM adjudication. Add rows only after source-backed analysis identifies a distinct reusable behavior. Numeric common-effects stacking and spell execution are separate authority layers; archived #251/#253/#255 are reference, not deployed general effects. Current P1 supports seven operations (attack, save, damage, heal, area, repeat, auto-hit), 32 step cap, bounded repeat/depth/256 operation preflight, stable SHA-256 recipe fingerprint. It does not implement actual RNG, graph execution, approval registry or advanced lifecycle.

## Initial source-qualified spell mapping (39 unique names)

All names below mean `spell-key|XPHB`. Shared M01/M02 where relevant and M28–M31 apply throughout; listed IDs emphasize distinguishing mechanics. **R** means present in the existing 19-key whitelist, **S** P1 synthetic shape, **H** historical audit or held candidate. Neither R/S/H implies full current browser acceptance or Creator support. Where catalog tags conflict with verified source, retain the discrepancy.

| Spell | Distinguishing mechanic IDs | Evidence |
| --- | --- | --- |
| Fire Bolt | M06 M11 M12 M15 | R/S; #403 controlled shadow and known class-level discrepancies |
| Poison Spray | M06 M11 M15 | R; ordinary attack in historical list |
| Sacred Flame | M07 M10 M11 M12 M15 | R/S; cover exception |
| Toll the Dead | M07 M11 M15 M16 | R; wounded predicate |
| Inflict Wounds | M07 M10 M11 M15 | R; touch/save half/upcast |
| Cure Wounds | M13 M15 M29 | R |
| False Life | M14 M15 | R |
| Healing Word | M13 M15 M29 | R/S (P1 omits casting modifier) |
| Mass Healing Word | M01 M13 M15 M29 | H; target/action/cost parity needed |
| Acid Splash | M03 M07 M11 M12 M15 | R/S/H; incorrect #309 limited-number tag preserved |
| Word of Radiance | M04 M07 M11 M12 M15 | R/S |
| Burning Hands | M05 M07 M10 M11 M12 M15 | R/S |
| Lightning Bolt | M05 M07 M10 M11 M12 M15 | R/S |
| Fireball | M03 M07 M10 M11 M12 M15 | S/H; catalog area metadata null; P1 fixed dice shape incomplete |
| Magic Missile | M08 M09 M11 M12 M15 M19 | R/S; Shield GM-assisted |
| Shocking Grasp | M06 M11 M19 | R; opportunity attack suppression, not blanket reaction denial |
| Ray of Frost | M06 M11 M18 | R |
| Chill Touch | M06 M11 M20 | R |
| Guiding Bolt | M06 M11 M21 | R |
| Mind Sliver | M07 M11 M21 | R |
| Vicious Mockery | M07 M11 M21 | R; hearing rule GM-assisted |
| Eldritch Blast | M06 M09 M11 M12 M15 M28 | S/H; held staged candidate, #402 synthetic only |
| Scorching Ray | M06 M09 M11 M12 M15 | S/H; slot-scaled, no inherited Warlock modifier |
| Steel Wind Strike | M06 M09 M11 M22 | H; distinct targets and teleport |
| Ice Knife | M03 M06 M07 M10 M11 M12 | S/H; explosion hit or miss |
| Chromatic Orb | M06 M11 M16 M27 | H |
| Sorcerous Burst | M06 M11 M16 M27 | H |
| Witch Bolt | M06 M11 M24 M25 | H |
| Melf's Acid Arrow | M06 M10 M11 M24 | H |
| Produce Flame | M06 M23 M24 M29 | H |
| Starry Wisp | M06 M11 M23 | H |
| Ray of Sickness | M06 M11 M17 | H |
| Thorn Whip | M06 M11 M22 | H |
| Flame Blade | M06 M24 M25 | H |
| Spiritual Weapon | M06 M24 M25 M26 | H |
| Vampiric Touch | M06 M11 M13 M24 M25 | H |
| Grasping Vine | M17 M22 M24 M25 M26 | H |
| Bigby's Hand | M06 M07 M22 M25 M26 | H |
| Mordenkainen's Sword | M06 M24 M25 M26 | H |

For each newly reviewed XPHB spell, add an edition-qualified identity and allowed-source citation, target/origin/range/eligibility, costs and scaling, ordered nodes/branches, roll scopes, conditions/events/expiry, unsupported requirements and evidence by tier. Review spells grouped by mechanics, not merely attack/save metadata. Track distinct mechanical primitives, reviewed recipes, fixture coverage, signed parity and enabled spells separately. No claim that all 391 rows have been reviewed. A local structural check passed: 31 unique mechanic IDs, 39 distinct spell-map entries and no dangling references. Do not prematurely implement every possible spell/condition at once.

## Original PR contribution alignment

| Group | Provenance / current location | Disposition |
| --- | --- | --- |
| P1 schema, preflight, 12 fixtures, two validators | Main exact original #309 blobs `7946af0...`, `6729326...`, `7f17794...`, `9f9a906...`, `096b5a9...`; #374 merged and #347 closed | No duplicate extraction; use as closed research grammar |
| Historical mechanics classifier + original validator | #309 `utils/tacticalSpellMechanicsReview.mjs` blob `dd4bf8c2b67fab7fcfbd19c0e8ea4bd733a8f2a9`, `scripts/validate_tactical_spell_mechanics_review.mjs` blob `cbc3fef651fb4581ab4cd107693a0bc34602ceee`; absent on main | **Next package**: preserve these exact historical sources and original assertions; independent main-side read-only coverage checker; explicit Acid Splash conflict, not executable classification |
| Eldritch Blast shared result assertions | #402 merged exact original shared blob `ac8243452d2d880f4274744316d81ee7beaa4034` plus validator `e107a6dbfb53bb32923b0bc84255e2683d95b380` | Reference for M09/M11/M30, not live cast |
| Fire Bolt P2 cases | #403 merged fixture `001ade5cab8248c5c63aac58371d17ada1096116`, validator `16e1c9344f61823dadf73164f4aca67a07f670f9` | Reference for M06/M15; preserve four level and three attack divergences |
| Seven-route P2 source validator | #312 `scripts/validate_spell_recipe_p2_shadow_contracts.mjs` blob `118b80aa27e1d1fb8a94f99a8a0bfdddda5d93b3` | Held original; main RED at missing EB staging flag. Run historical source input separately; do not "fix" by adding a combat flag. Independent read-only main successor can check only real main routes while asserting absence of candidate |
| Dormant EB planner, staging guard, known-spell adapter and original SQL/harness | #309/#312 and [16-file preview](../pr-integration/README.md#eldritch-blast-dormant-preview) | Preserve as repeat/authority golden reference, not direction for adding a new bespoke adapter per spell. Fresh isolated signed proof is not completed; defer UI mount and release |
| P2 transaction, command replay, nonledger resources, global/shared lock graph and core action candidate | #312 docs and tests, SQL candidates `20261031_fire_bolt_*_candidate.sql`, `20261101_core_action_encounter_first_private_candidate.sql` and held original fixtures | Essential M28–M30 cross-command authority work before generic executable recipes; keep original REDs; no installing source from file names |
| P2 delegated NPC control, indirect read/profile known+available visibility v1/v2 | #312 docs, candidates and fixtures | Required shared legal-action security, independently approved rollout; not dependent on individual spell names |
| Older effect calculator / physical specimen / atomic action research | Historical archive manifest and pre-pivot audit | Preserve source and original pass/fail witnesses; no duplicate modifier/HP/slot authority; broader effects deferred |
| #345/#379/#325 | Other held original workstreams | Keep privacy/inventory/Town gates independent; #325 last and OFF |

Existing historical full-tree inventory and disposition protocols remain mandatory before any PR retirement or actual draft preparation. This focused ledger does not replace the original 112 immediate-path inventory or its inherited-tree inventories, and does not re-verify every historical runner.

## Re-executed evidence, 2026-12-23

Isolated text inputs fetched from exact main/held commits and run with Node v24.24.0; no repo/production writes during these checks, no DB, no browser, no signed cast. Actual results:
- Main original P1 schema PASS (12 synthetic families, 34+ invalid inputs).
- Main original compiler preflight PASS (12 shapes; bounded operations, joins, fingerprints).
- Main #402 synthetic settlement/replay assertions PASS.
- Main #403 Fire Bolt projection PASS (12 level cases, 10 controlled attacks; four level and three attack divergences retained).
- Original #309 classifier validator with its exact original combat source PASS: 24 attack entries (22 special), 19 keys, no implicit enablement; with current main combat input RED at missing historic "Beam target preview available; automated casting remains disabled" marker; earlier whitelist and fixture checks ran. Classification and marker must be separated without weakening the original test.
- Original #312 source-contract validator PASS with exact original combat/candidate SQL and seven route SQL blobs (all seven match main); with current main combat/SQL input RED at missing NEXT_PUBLIC_DNDNEXT_EB_STAGING_CASTS after seven current-route source checks; no cast/writes. Preserve this witness.
- GitHub reported prior canonical checkpoint's three push workflows completed successfully (canonical application, tactical preservation, documentation); this is status metadata, not a new inspection of job logs.

## Next single bounded task — P2-MECH-01

Prepare one independently reviewable, main-based **read-only/test-only** candidate for an effect/mechanics coverage inventory. Import #309 classifier and validator unchanged as historical inputs, execute with exact original combat source in isolated worktree/fixtures, retain original RED on main with exact reason; create a current-main successor test that covers the actual 19-key whitelist, all 24 historical attack entries and eight nonattack exceptions, tests exact source editions, separates classifier labels from verified mechanic requirements, and rejects implicit executable approval. Add machine-readable mechanic IDs/mapping for this 39-spell cohort with traceable sources and known gaps. No copied spell descriptions, no arbitrary expressions, no new casting route or SQL. Require deterministic sorted IDs, duplicate/dangling-reference mutation controls, exact 19 original keys/48 validator identities, all existing P1, #402 and #403 regressions, explicit Acid Splash and total-level discrepancies, and handoff/CI/audit. Prioritize this package over an EB UI/SQL merge; preserve EB signed harness for a future composability proof with Scorching Ray and Ice Knife.

Stop at a draft review gate; do not merge, retire #309/#312, install SQL, activate gameplay or expand agents. After review, evaluate the next smallest mechanism group (repeat/roll-scope and secondary branch geometry) and prove it against multiple spell recipes, not one bespoke RPC. Broader catalog review can proceed in batches as new gaps surface; eventual Creator can expose only proven reviewed primitives. The trusted executor, publication registry and future Creator remain unfinished.
