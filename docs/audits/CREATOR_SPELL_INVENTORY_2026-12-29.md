# Step 6A — first spell inventory, 2026-12-29

Source commit 3be8d53e8fdbed926a26b2d05f6f43058f225cd2. Repository evidence only. The [October audit](../Tactical_Spell_Mechanics_Review_2026-10-31.md) counted 1,037 rows from 18 sources including 391 XPHB spells. A current complete catalog was not available in these inputs. No hosted query was run. Do not calculate a remaining count by subtraction.

## Reproduction

- [scripts/data/spell_mechanics_coverage.json](../../scripts/data/spell_mechanics_coverage.json) at blob f3a9396d303ad4fb17772c644b10fe793fa50567
- [scripts/data/tactical_spell_preservation_20261107.json](../../scripts/data/tactical_spell_preservation_20261107.json) at blob f843976924897aff8aa75f4f53245269bcc1f745
- [utils/tacticalSpellMechanicsReview.mjs](../../utils/tacticalSpellMechanicsReview.mjs) at blob dd4bf8c2b67fab7fcfbd19c0e8ea4bd733a8f2a9

Compare full spell keys case-insensitively, retaining source suffixes. Join the coverage file's spells to the preservation spells by key and to literal XPHB keys in the classifier exception tables. The 39 distinct mappings reference a ledger of 31 families. All 19 preservation keys match the coverage R marker. Of 30 exception keys, 10 overlap preservation. The union matches all 39 mappings with no unmatched keys. An exception records research, not a failed test. Neither column certifies full rules support.

| Source key | Families | Preserved | Exception |
|---|---|---|---|
| acid-splash\|XPHB | M03, M07, M11, M12, M15 | Yes | Yes |
| bigbys-hand\|XPHB | M06, M07, M22, M25, M26 | — | Yes |
| burning-hands\|XPHB | M05, M07, M10, M11, M12, M15 | Yes | Yes |
| chill-touch\|XPHB | M06, M11, M20 | Yes | Yes |
| chromatic-orb\|XPHB | M06, M11, M16, M27 | — | Yes |
| cure-wounds\|XPHB | M13, M15, M29 | Yes | — |
| eldritch-blast\|XPHB | M06, M09, M11, M12, M15, M28 | — | Yes |
| false-life\|XPHB | M14, M15 | Yes | — |
| fire-bolt\|XPHB | M06, M11, M12, M15 | Yes | — |
| fireball\|XPHB | M03, M07, M10, M11, M12, M15 | — | Yes |
| flame-blade\|XPHB | M06, M24, M25 | — | Yes |
| grasping-vine\|XPHB | M17, M22, M24, M25, M26 | — | Yes |
| guiding-bolt\|XPHB | M06, M11, M21 | Yes | Yes |
| healing-word\|XPHB | M13, M15, M29 | Yes | Yes |
| ice-knife\|XPHB | M03, M06, M07, M10, M11, M12 | — | Yes |
| inflict-wounds\|XPHB | M07, M10, M11, M15 | Yes | — |
| lightning-bolt\|XPHB | M05, M07, M10, M11, M12, M15 | Yes | Yes |
| magic-missile\|XPHB | M08, M09, M11, M12, M15, M19 | Yes | Yes |
| mass-healing-word\|XPHB | M01, M13, M15, M29 | — | Yes |
| melfs-acid-arrow\|XPHB | M06, M10, M11, M24 | — | Yes |
| mind-sliver\|XPHB | M07, M11, M21 | Yes | — |
| mordenkainens-sword\|XPHB | M06, M24, M25, M26 | — | Yes |
| poison-spray\|XPHB | M06, M11, M15 | Yes | — |
| produce-flame\|XPHB | M06, M23, M24, M29 | — | Yes |
| ray-of-frost\|XPHB | M06, M11, M18 | Yes | Yes |
| ray-of-sickness\|XPHB | M06, M11, M17 | — | Yes |
| sacred-flame\|XPHB | M07, M10, M11, M12, M15 | Yes | — |
| scorching-ray\|XPHB | M06, M09, M11, M12, M15 | — | Yes |
| shocking-grasp\|XPHB | M06, M11, M19 | Yes | Yes |
| sorcerous-burst\|XPHB | M06, M11, M16, M27 | — | Yes |
| spiritual-weapon\|XPHB | M06, M24, M25, M26 | — | Yes |
| starry-wisp\|XPHB | M06, M11, M23 | — | Yes |
| steel-wind-strike\|XPHB | M06, M09, M11, M22 | — | Yes |
| thorn-whip\|XPHB | M06, M11, M22 | — | Yes |
| toll-the-dead\|XPHB | M07, M11, M15, M16 | Yes | — |
| vampiric-touch\|XPHB | M06, M11, M13, M24, M25 | — | Yes |
| vicious-mockery\|XPHB | M07, M11, M21 | Yes | — |
| witch-bolt\|XPHB | M06, M11, M24, M25 | — | Yes |
| word-of-radiance\|XPHB | M04, M07, M11, M12, M15 | Yes | Yes |

Next action — reconcile the next approved catalog snapshot against this list and the [December mechanics review](../research/SPELL_MECHANICS_COVERAGE_2026-12-23.md). Prioritize previously unclassified operations and retain supporting evidence using the [roadmap](../CREATOR_ROADMAP.md).
