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
