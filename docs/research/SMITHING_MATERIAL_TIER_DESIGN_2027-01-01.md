# Material-driven smithing and enchantment potential — design direction

Owner discussion 2027-01-01 Central. Source checkpoint: main `61029eedbff87f7b5e3211bb5d7153846cc1301e` (after #503). This is an architectural design record, **not an implementation, accepted numerical balance formula, migration, or release approval**.

## Owner direction

- Decouple physical enhancement (+N) from final item rarity. Enhancement contributes to rarity alongside all other powers, restrictions and material properties rather than uniquely determining it.
- Expand the custom smithing progression from +0 through +5. Exotic materials have higher enhancement potential and progressively harder base crafting DCs.
- Material selection and successfully achieved smithing/tempering checks are the source of +N, not a freely selected magical modifier, rarity assignment or enchantment. Weapons receive +N to hit and damage; armor receives +N AC. Correct forging and tempering can unlock additional material-specific properties.
- The achieved +N also determines potential for enchanting. Smithing and enchanting must be connected without counting the same bonus twice. The shared creator effect library should represent both material-granted and magical effects, distinguishing provenance.
- Continue the previously approved balance economy and notification-only routine validated crafting direction. Keep interface development paused pending owner selection; existing item and spell behavior remains unchanged until implementation and release gates.

## What exists today (pinned source, not a live database inspection)

| Source | Current behavior or constraint | Future design implication |
|---|---|---|
| `components/CraftingWorkspace.js` | Physical material profiles, weapon-family compatibility, elemental affinities, normal/high-quality material and Mote/Shard/Core essence qualities; initial recipe DC plus material and essence modifiers. Temper floors +0:10, +1:20, +2:25, +3:30; subsequent tempering plus essence DC. Stages presently cap at +3. | Preserve source, progression history and ingredient identity. Existing calculation is not a new unified tier table. Move toward versioned material potential and achieved quality; do not extend a single clamp in isolation. |
| Same component, physical/recipe tier and product preview | Existing helper recognizes a physical tier up to +4, while recipe rarity fallback maps to tiers and tempering caps at +3; previews adjust damage dice, riders, conversion, save DC and armor absorption. | Reconcile inconsistent ranges and eliminate inferred rarity as authority for new smithing. Review effect scaling, rounding and >100% absorption/healing separately; do not multiply all effects by grade or grant unchecked stacking. |
| `utils/enchanting.js` | A/B/C minimum physical tiers +1/+2/+3; current effect and catalyst rarity limits and slot unlock clamp at three; legacy naming fallback exists. | Retain legacy compatibility and existing A/B/C behavior during research. Define new upper tiers and explicit eligibility; client preview is not authority. |
| `sql/20260617_01_enchanting_completion_v1.sql` | Server-side completion validates relevant tiers, eligible slots, material/catalyst and effect rarity; locks base item. | A +5 UI selector alone cannot implement the proposal. Version the authoritative crafting/enchanting contract atomically, maintain authorization, lock/replay and resource invariants. |
| `sql/20260613_96_smithing_temper_v3.sql`, `sql/20260613_98_smithing_material_quality_v5.sql`, `sql/20260614_101_smithing_base_dice_scaling.sql` | Existing original temper/material/scaling source remains in Git. | Trace the actual source and runtime callers before selecting any implementation; never blindly restore older SQL. |
| `components/MagicVariantBuilder.js` and [master catalogue](MASTER_EFFECT_CATALOGUE.md) | Builder exposes current +N variant selection; catalogue records kind-specific +1 to +3 rarity as reference anchors. | Existing authored and imported definitions stay intact. Future smithable definitions compute grade through material and checks rather than manual enhancement selection. Reference rarity tables remain useful evidence, not hard mappings for new custom items. |

Existing source tests include `scripts/integration/c33/test_original_crafting_calculations.mjs` and `scripts/test_enchanting_model.mjs`. No new runtime tests were run for this documentation discussion. Hosted schema, inventory and player records were not queried or changed.

## Recommended architecture (requires calibration)

Keep distinct versioned fields for material potential, targeted smithing grade, achieved physical enhancement, unlocked intrinsic properties, available/spent enchantment capacity, active enchantments and calculated final rarity. A material profile also needs compatible item kinds, base crafting/tempering DC, scarcity, intrinsic effects with unlock criteria, ingredient/quantity recipes and source identity. These are conceptual names, not adopted schema.

For a new smithing recipe, choose compatible primary structural material and a target grade no higher than its potential. Multiple materials cannot simply add their grades; an alloy/composite requires an independently balanced material definition. A trusted successful craft/check establishes achieved grade and records the actual material and evidence. Tempering unlocks material properties or permits defined improvement within the original material potential. Neither enchantment nor manually changing the rarity increases physical grade. Handle a critical success within the material cap; do not infer a free +1. Current craft attempt bands distinguish mishap, failure, partial, success and critical success; failure/rework, partial grade and number of successful stages remain undecided. Costs and time need validation for each authorized attempt, including retries.

| Material potential | Possible achieved physical bonus | Illustrative enchantment progression |
|---|---|---|
| 0 | +0 | Mundane baseline; eligibility for minor effects needs a separate decision |
| 1 | Up to +1 | Entry capacity (legacy A comparison) |
| 2 | Up to +2 | Intermediate capacity (legacy B comparison) |
| 3 | Up to +3 | Advanced capacity (legacy C comparison) |
| 4 | Up to +4 | Exceptional capacity, not yet priced |
| 5 | Up to +5 | Highest material capacity, not unlimited |

Rows describe potential, not guaranteed bonuses, exact slots, point values, mandatory rarity or automatic eligibility. Suggested capacity design: finite budget based on achieved grade plus a maximum effect tier and compatibility checks. A strong effect may occupy more capacity than a minor one. Additional ability, attunement, usage, recharge and action constraints still apply. Avoid any entitlement to enchantment by merely labeling an item Legendary or supplying a high-tier catalyst. A lower-grade item with powerful permitted magical effects can be rarer than a higher-grade plain item. Broader non-smithable items, scrolls and potions need type-specific appropriate capacity models, not fictitious metal tiers.

### DC and material research

Inspect the full existing material inventory, current profession progression/modifiers, quality tiers and essence costs before naming or assigning all materials. Preserve historic profiles; use scarcity, skill, tool/facility prerequisites and progress to differentiate grades. Existing temper floors of 10/20/25/30 are examples, not proposed final base DCs. A mechanical extension to 35/40 for +4/+5 would be illustrative only: a check with +15 and d20 cannot reach DC40 without other permitted bonuses. Establish reachable target success rates for trained/master crafters, and compare the time/material cost of retries, resource consumption and partial outcomes. Don't use rarity or the numerical grade as additional DC penalties twice.

## Balance envelope

The effect catalogue supplies typed definitions and source context, but no universal cost formula has yet been approved. Score actual total power; distinguish innate material, physical grade, passive/activated enchantment, other item properties and restrictions. Record scarcity/economic value, rarity and supply/progression independently of combat performance. Ensure any scarcity floor or tradeoff is real, not double counted or an easy-to-bypass source of free power. Preserve 2024 reference items and legacy content as source-qualified cases and compare new craftables with them; do not retroactively alter imported definitions.

Synthetic standard-d20 illustration (fixed AC 16, +7 attack modifier excluding item, 1d8+4 damage, natural 1 miss and natural 20 critical, no advantage/resistance/riders):

| Physical enhancement | Hit probability (including crit) | Mean damage per attack |
|---|---:|---:|
| +0 | 60% | 5.325 |
| +3 | 75% | 8.850 |
| +5 | 85% | 11.700 |

+5 is about 32% stronger per attack than +3 in this example. For a fixed +7 attacker against AC18 before equipment enhancement, +3 armor reduces hit probability from 50% to 35%, and +5 armor to 25%. A second stacking +5 shield would reduce it to 5%, if allowed. These examples are analytical balance concerns, not a live combat or simulator result. Include combined armor/shield, weapon/ammunition, attack bonuses from spells and class features, multiple attacks, critical hits, damage dice, passive defense, resistance/absorption, action economy, save DCs, repeated riders, concentration, enchantment recharge and consumables in future test matrices. Decide distinct stacking rules and whether shield/ammunition get the same grades before introducing them. Track noncombat utility too. Avoid automatic +N to save DCs or unrelated rolls.

## Dependencies and next bounded task

Continue the #503 unresolved context audit (command, dismiss, restrict, grant, link: 155 uses / 66 parameter signatures), distinguishing effect recipients, cost vs benefit, timing and dependencies while adding provenance and material-grade concepts to the catalogue research. Incorporate the reviewed material/enchanting source as reference context before weighting effects. Next after this audit: inventory material profiles and actual profession/check reachability, propose grade DC/capacity thresholds and the appropriate limit on stacking for owner review. Build deterministic non-executing benchmarks in the offline simulator before designing a new SQL writer. Validate old +0 to +3 fixtures unchanged, new grades at boundaries and eligibility, failed checks/retries, unauthorized requests, material switching, double payment, replay, concurrency, rollback, persistence and equipment/combat consumption before any gameplay enablement. Legal validated crafting should notify the DM; publishing exceptional custom definitions remains authorized roles only.

No changes to user-facing creators, crafting, game inventory, SQL, maps, existing CI or release authority are authorized by this record. The original source and held PRs remain preserved.

## 2027-01-01 — Retain and extend existing workshop

[Owner recording and source inventory](CRAFTING_WORKSHOP_REUSE_2027-01-01.md) confirms reuse of the existing crafting workspace, material and enchantment libraries. The owner says not to worry about +5 for now: defer upper-tier design/implementation, retain +0–+3 and the material-derived grade/capacity direction. Separate material roles, qualities and typed effects; calibrate against existing content before new assignments. The recording also reveals material eligibility and DC arithmetic display defects, reproduced at isolated client-source level. No crafting authority or implementation change. See the linked review for scope and next task.
