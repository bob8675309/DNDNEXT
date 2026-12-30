# Spell and Item Creator reference review, 2026-12-30

## Evidence and limits

At main 0c0a65ec75dee869768d61928d94f718a2e5079a, the [December inventory](../audits/CREATOR_SPELL_INVENTORY_2026-12-29.md) reconciles 39 representative XPHB keys across 31 mechanic families. An independent 111-page Chapter 7 PDF supplied by the owner has 391 distinct normalized headings after OCR repairs. All 39 baseline names matched. This leaves 352 PDF entries outside that ledger. These are name comparisons within one edition. They do not establish current hosted spell keys or executable support. Keep the October 1,037-row multi-source count historical.

Run `python scripts/review_spell_inventory.py <private-pdf-path>` with PyMuPDF 1.26.6 in a private environment. Keep source files outside Git. The script checks the reference fingerprint before using column layout and heading corrections. It prints only aggregates. Every entry has a casting-time marker and range signal. OCR corrupts punctuation, numbers and line breaks, so verify original pages before encoding rules.

The scan screened all 352 descriptions. Overlapping text matches included 32 zero-HP signals, 23 turn limits, 17 reaction mentions, 15 later-action phrases, 13 equipment phrases, 8 recast phrases and 8 resource phrases. These counts measure matching strings. A reaction mention could forbid a reaction or require one. Absence of a phrase proves nothing. Do not sum these numbers.

## First ten additional design reviews

References use PDF page numbers. Family IDs refer to the immutable [ledger](../../scripts/data/spell_mechanics_coverage.json). These are proposed extensions or combinations for testing, with no new runtime authorization. The rows identify specific interactions and do not certify full spell recipes.

| Reference | Reuse | Rule to model and regression case |
|---|---|---|
| Arcane Vigor, 8 | M13 M15 M29 | Spend a selected pool of available Hit Dice and add the casting modifier once. Scaling raises the selectable count. A retried heal must never spend dice twice. |
| Contingency, 22 | M24 M25 M29 | Pay for two casts up front, then release the stored effect on the caster once. Test replacement on recast and expiry when the required object is lost. |
| Counterspell, 24 | M07 M10 M29 M30 | On an eligible interrupted cast, distinguish spending the action from spending the slot. Failed Constitution save cancels the effect and preserves the slot. Test a non-slot source separately. |
| Death Ward, 27 | M10 M24 M25 | Intercept a zero-HP transition or a non-damage instant kill. Consume one ward before unconsciousness and death-save scheduling. A second lethal event must resolve normally. |
| Glyph of Warding, 45 | M01 M03 M24 M26 | Bind a trigger to an anchored object or surface. Movement beyond the allowed distance breaks the glyph. Rebind stored targeting on activation and handle duration independently of ordinary concentration. |
| Heat Metal, 50 | M01 M07 M24 M25 | Bind to the metal item, reevaluate range and current contacts on each pulse, then resolve dropping and penalties. Test an item passed to a different holder. |
| Mirror Image, 65 | M06 M10 M12 M25 | Resolve redirection after a hit with one die per remaining duplicate. Multiple qualifying dice still consume just one image. Test bypass senses. |
| Spirit Guardians, 85 | M04 M07 M18 M26 | Track exclusions and a moving area. Entry by either side and ending a turn inside share a once-per-turn save limit. Test two turns in the same round. |
| Tasha’s Bubbling Cauldron, 96 | M25 M26 M29 M30 | A finite source creates temporary potion instances. Track each withdrawal by caster and casting. Separate depletion of the source from recast cleanup of unused potions. Test two allies requesting the last dose. |
| Warding Bond, 106 | M11 M24 M25 | Link two wearers and propagate damage actually taken. Test post-resistance amounts, termination on distance or recast and prevention of repeated propagation of the same event. |

## Creator implications

Start with event timing, resource accounting, source identity and lifetime. A reactive item can use a pre-damage replacement rule. A charged object can reuse stored targeting without assuming that charges follow spell-slot cancellation. A generated consumable must retain origin even after transfer. Review stacking, permissions, expiry and retry behavior independently for each.

Next action — 342 entries outside the original crosswalk still lack this first-pass design review in this batch. Continue by mechanic, beginning with recast and zero-HP interactions. Verify source-qualified keys against an authorized database snapshot separately. Retain the 39-key historical ledger unchanged. Each design still needs complete targeting, cost, scaling, branch, lifecycle and test evidence before promotion.
