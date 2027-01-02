# Master effect catalogue research

Run `node scripts/creator/testMasterCatalogue.mjs` and `node scripts/creator/masterCatalogue.mjs` from the repository root. Use --full for a local JSON inventory. Keep generated source-level reports outside public Git. The index joins the existing authoring vocabulary to source-qualified plan keys, zero-based card positions, timing, dependency references and observed parameter names. Retrieve the actual parameters from plans[key][index][2]. Parameter names are a union across uses. Required fields and compatible combinations still need review.

## Coverage

All 1,037 plans yield 3,576 card references and 552 labels. First-pass search categories cover 170 labels and 2,177 card uses. The remaining 382 labels and 1,399 uses stay explicitly unclassified. First review command (51), dismiss (29), restrict (28), grant (24) and link (23). Context matters even for categorized labels. Damage may be paid by a caster or applied to an enemy. A category alone grants no permission or execution support.

Three variant packs contribute 38 core, 39 homebrew and one Grim Hollow row. Preserve pack and index even for overlapping names. Alchemy contains 345 records including 34 potions and 26 elixirs. Ingredients are separate from finished effects. These are parallel reference indexes pending semantic links. They exclude the wider equipment inventory. Catalogue presence alone does not establish current hosted availability.

## Balance controls

- XPHB fireball and lightning-bolt both use 8d6, half on a successful Dexterity save, and +1d6 per higher slot. Mean failed-save damage is 28 per target. The sphere and line need separate target counts, ally exposure and placement tests. Do not apply a second area multiplier after counting affected creatures.
- XPHB cure-wounds uses 2d8 plus modifier at touch range and healing-word uses 2d4 plus modifier. Mean dice contributions are 9 and 5. Treat action cost and reach as joint differences. This pair cannot determine a universal bonus-action price.
- XPHB shield grants +5 AC through the triggering attack until the start of the next own turn and has a separate Magic Missile protection. Compare prevented hits across several attacks and reaction availability. Permanent armor bonuses require a separate benchmark.
- XPHB armor-of-agathys links 5 temporary HP to 5 cold retaliation with separate scaling. Test replacement pools, repeated melee hits, ranged hits and expiration. Do not assume one retaliation per cast.
- Core +N maps +1/+2/+3 to Uncommon/Rare/Very Rare for weapons, shields and ammunition. Armor overrides those values with Rare/Very Rare/Legendary. The research helper optionRarity accepts explicit numeric options and supported kinds only. Runtime builder parity remains unverified. Core Enspelled Weapon and Armor map spell levels 0–1 to Uncommon, 2–3 Rare, 4–5 Very Rare, 6–8 Legendary. Level 9 is unspecified. These are option-specific anchors. Retain material and property floors, attunement, charge limits and existing enchanting eligibility separately.
- Alchemy Healing Potion is Common at 50 GP with 2d4+2 (mean 7 before ingredient changes). Fire Breath is Uncommon with up to three bonus-action cones of 3d6 over an hour. At one failed save per use the three-use mean totals 31.5 across three actions. Estimate targets and opportunity cost per use. Invulnerability is Legendary with a day of all-damage resistance in this source. Treat project-specific versions separately.
- Physical Prowess is Common in the repository alchemy snapshot. Prior owner direction specifies Rare. Exclude from calibration pending reconciliation with authorized hosted evidence. No hosted query or modification performed.

## Next validation

Keep effect identity independent of delivery. For each typed effect record recipient, timing, magnitude, damage type, duration, stacking, expiry, cancellation, save outcomes, resource owner, scaling, edition and evidence. Evaluate one activation, typical encounter, maximum legal repetition and cross-effect interactions. Count only enforceable costs once. Test material toggles, unavailable reactions, save immunity, concentration loss and resource recovery. Keep manual review for loops, permanent control, extra turns and unsupported combinations. Separate rarity, crafting DC and price from battlefield power. No numerical weights approved.

## Context audit

The full export groups 155 source uses by sorted top-level field names. These 66 signatures organize review only. Values, timing, recipients and dependency chains still determine the effect.

| Label | Uses | Signatures | Balance question |
|---|---:|---:|---|
| command | 51 | 13 | Does commanding consume an action, and what happens without orders? |
| dismiss | 29 | 5 | Is dismissal automatic expiry, a paid choice, or a damaging burst? |
| restrict | 28 | 14 | Does the limitation constrain the user or impair an enemy? |
| grant | 24 | 21 | Is the benefit an action, a recurring heal, a defense or a choice? |
| link | 23 | 13 | Does the link share damage, transmit information or connect locations? |

Keep these labels in the unresolved count. For each signature inspect source card values before treating any restriction as a credit. A transformation gear limit and an enemy reaction lock have opposite balance implications.

## Owner direction: material-derived enhancement (2027-01-01)

The +1/+2/+3 option-specific mappings above are historical reference anchors for existing source definitions. For future custom smithing, the owner wants +0 through +5 derived from material potential and successful crafting/tempering checks. Achieved physical grade contributes to final rarity (not a one-to-one mapping) and determines enchantment potential. Keep innate material properties and magical effects distinct in the shared vocabulary and do not count base +N twice. Existing items, tables and tests are preserved; no numerical weights or additional enchantment slots are approved. See [material design](SMITHING_MATERIAL_TIER_DESIGN_2027-01-01.md). This does not resolve the context audit above.

## Crafting source crosswalk — 2027-01-02

Owner confirmed that existing crafting workshops should be refined and tightened rather than either replaced wholesale or frozen as-is. Ask about meaningful player-facing/rule changes during development. [Prior video/source review](CRAFTING_WORKSHOP_REUSE_2027-01-01.md) remains the original evidence. Main source base `cb9e4cd6f263dbe44cf11da1d1e890db90f78647` verified; exact #505 Vercel READY.

Run:
- `node scripts/creator/testCraftingCatalogue.mjs`
- `node scripts/creator/testMasterCatalogue.mjs`
- `node scripts/creator/masterCatalogue.mjs` (summary includes a new crafting section; `--full` provides source references for local research only; do not commit generated outputs).

`scripts/creator/craftingCatalogue.mjs` reads the existing source declarations as data (no imported React/Supabase workspace, no eval, no new dependency, no gameplay execution). The narrow literal reader accepts only the audited grammar and explicit dragon-template substitutions; unknown expressions, duplicate/unsafe object keys, missing source anchors and changed projection shape fail closed. It is not a general JS parser and intentionally requires review if the source structures change. References carry source path/declaration/zero-based index/key, normalized data/source fingerprints, present rule fields and selected structured metadata. These IDs are research references, not persistent canonical material IDs. The source data remains authoritative. Nothing is licensed for gameplay simply because the index can locate it.

| Reference group | Count and status |
|---|---|
| All variants | 78 = 73 static enchant references + 4 excluded physical definitions + 1 separately loaded third-pack reference. Both builder and crafting identities preserved; no newly craftable definitions. |
| Smithing | 48 declared profiles and 96 Normal/HQ references. Preserve material class, compatibility, affinities, source DC modifiers and quality model; no assigned +N grade. |
| Essences | 30 source references with both smithing-temper and alchemy-modifier declared roles, not two separately counted items. |
| Admin virtual stock | 9 references; never player ownership or permission. |
| Alchemy | 162 ingredients + 69 modifiers (231 input references); 114 crafted product references. Products do not become ingredients by being in the source catalogue. Source family, slot, tags, bonuses, DC contribution, template and original metadata kept without guessing the effect. |

All variant, material, essence and alchemy semantics remain unreviewed as typed shared effects; existing spell plan/effect and context inventories remain unchanged. Preserve option-specific rarity and requirements, charges, recharge metadata, original provenance, source-only options and modifier fields; do not copy source prose into new runtime definitions, assign inferred weights, or treat static projections as server eligibility.

### Concrete refinement findings

- Exact-name comparison surfaced two candidates: Force Shard (generated essence reference vs alchemy input), Alchemical Salt (admin test-stock reference vs alchemy input). They remain two source references each; explicitly reconcile canonical identity and per-trade roles instead of merging by name or guessing quantities. The 73 static enchantment recipe IDs have zero collisions in the two indexed packs; a synthetic duplicate is preserved and reported, not overwritten.
- Potion of Diminution has three pairs of inconsistent base-dice aliases: camel-case values null, snake-case count 1, die size 4, flat bonus 0. Keep both; determine authoritative meaning from source and intended rule before balance or normalization. Physical Prowess Common vs owner Rare remains a separate open issue.
- Ruidium Shard is an explicit smithing profile, yet the original name-based `materialCompatibleWithSmithingTarget` rejection regex contains `shard`. This is a source-visible conflict candidate to reproduce with the real profile alongside the previously reproduced Explorer's Pack false acceptance and missing DC modifier. Generic name/description search is useful for browsing but should not grant crafting eligibility. 
- Ask owner whether materials may have explicit role-specific permissions across trades (recommended) vs broad category/affinity or separate stocks; ask whether compatible materials/traits should be selected under a single base pattern with result preview (recommended) vs separate recipes. Do not select either design until answered. Existing reference patterns, known recipes and receipt identity must survive any consolidation; no runtime UI changes in this batch.

### Validation and evidence boundaries

Used an isolated local scratch source mirror, verified 89 unchanged captured blobs against the live pinned main tree. Node v24.24.0: new test source-reference projection/role/option parity, quality, essence, alias and collision reporting, JSON round-trip, fail-closed parser mutations and synthetic unknown alchemy role passed. Original testMasterCatalogue passed unchanged spell counts and context references; workshop tests passed 1,037 plans/445 paths; material policy, transfer (10,116 transfers / 24,246 blocks), dice (180 chains / 44 drafts), resource (15,174), assignment/consent/limits (10,728), shared costs/simulation/staged activation (3,111 each), workspace and changed-source recovery passed. No mounted browser, local PostgreSQL, hosted SQL, live craft, new runtime or CI workflow changes. CI existing checks are preservation not live acceptance. Source fingerprints in the local report guard provenance, not semantic approval. No additional content tier or numerical balance decision.

**Next bounded task:** distinguish the 155 ambiguous spell-operation uses / 66 signatures by semantics and map existing enchanted item options to source-qualified effect references, before approving weights, then compare material eligibility/authoritative DC source-original regression cases once the owner's role and recipe choices are available. Keep UI hold, +5 deferral and notification-only validated crafting direction.


## 2027-01-02 — Owner material-role and pattern decisions

Owner approves the proposed explicit multi-trade role model and single customizable base pattern with compatible choices and preview. Preserve authored formula/recipe identities, discovery, receipt provenance and actual source behavior. [Tradeskill audit](TRADESKILL_SUBSTITUTION_AUDIT_2027-01-02.md) maps current input grade to alchemy quality/DC/actual bonuses, physical stock/temper/affinity, enchant slots/catalysts, acquisition and progression. Separate source-defined power, realized output, rarity, capacity, craft difficulty, time, component cost and batch economy. No catalogue weights or canonicalization, no runtime/UI schema change, no +5. Resolve previously documented collisions and five ambiguous effect contexts before balancing.
