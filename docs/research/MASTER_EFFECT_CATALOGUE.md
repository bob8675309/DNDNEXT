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
