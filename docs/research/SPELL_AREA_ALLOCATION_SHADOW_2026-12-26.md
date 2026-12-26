# P2-MECH-16 — directional geometry, chosen emanation and auto-hit allocation (2026-12-26)

Research-only successor to the immutable [31-family / 39-spell crosswalk](SPELL_MECHANICS_RECONCILIATION_2026-12-25.md). M04, M05 and M08 gain bounded synthetic witnesses; M19 remains an explicit interruption gate, not implemented Shield. The 19 deployed adapters, historic REDs, P1 fixtures and previous validators stay unchanged. No new spell-specific executor.

| Source witness | Common mechanic | Evidence / held boundary |
|---|---|---|
| Burning Hands | Automatic caster-oriented 15-ft cone | All six directions, seven-cell original hex footprint, independent saves, shared 3–11d6 and floor-half. Encounter-wide defeated/conditioned/hidden save-modifier gate. |
| Lightning Bolt | Automatic caster-oriented 100-ft, 5-ft line | All six directions, twenty-cell centerline, shared 8–14d6 and floor-half, same eligibility gates. |
| Word of Radiance | Explicit chosen caster-centered 5-ft emanation | Unique selected visible targets, caster may be chosen, range/LOS, no Dex cover bonus on Con save, zero on success. Existing source classLevel tiers at 1/5/11/17; P1 labels character-level tiers. Preserve that distinction for multiclass source review, do not silently fix it. |
| Magic Missile | Repeat allocation -> auto-hit -> per-projectile dice | Exact positive grouped allocations at slots 1–9, 3–11 darts, independent 1d4+1, no d20 and no implicit attack. Only externally cleared reaction input accepted, never settles Shield or a pending response. |

## Source and scope

The original SQL, existing hex utilities, sphere membership, repeat helper, P1 recipe fixture/schema/preflight and reaction-window source are 11 exact Git-blob pins checked by the validator:
- `utils/encounterHex.js` — `4b806f55036410cb0da190af24d7ba25e5934f50`
- `scripts/lib/areaSaveShadow.mjs` — `22b62bd264a4fbc244d871f1e0f792fa67324339`
- `scripts/lib/repeatShadow.mjs` — `d1136d75e253433dd528d9c52f0dcc745ff826f1`
- `scripts/fixtures/spell_recipe_p1_examples.mjs` — `7f17794e64ed4e7fad868dbfdc6f22598d93cf2c`
- `utils/spellRecipes/validateSpellRecipe.mjs` — `7946af0e8aafca8ea15f5a0c08c8ae715b91ea39`
- `utils/spellRecipes/preflightSpellRecipe.mjs` — `67293267ea85196642e81b0e0e7bba2760620c0c`
- `sql/20260729_02_tactical_word_of_radiance.sql` — `bfd3cf798b46f35f5423925a5b1cd72f3dd89029`
- `sql/20260730_05_tactical_magic_missile.sql` — `bb596f17b649fba4c67f63a60a99a93b7f3e1a08`
- `sql/20260730_06_tactical_burning_hands.sql` — `49ff30e0941e866b4c7082f57867fca5f470467e`
- `sql/20260730_07_tactical_lightning_bolt.sql` — `b942f140de672d80ce5551e3b3a1142fd6bed986`
- `sql/20260727_10_reaction_opportunity_windows.sql` — `fe8f812d0a8f3bb11b9dfc22a239a2e2124aa18b`

For the two directional witnesses, tests copy the fixed P1 dice shape and add the original SQL's +1 die per higher slot; the historic P1 fixture stays byte-identical. The P1 schema does not encode automatic vs caster-selected membership or the reaction decision. The separate shadow contract uses geometry shape and explicit target input; do not construe either as general recipe authorization. Supported footprint sizes, 20-target bound and 256-operation ceiling are deliberately narrow research limits, not campaign rules. Defeated/conditioned or hidden-modifier flags conservatively reject unsupported cases; visible timed-modifier evaluation is not implemented. A trusted snapshot supplies positions, LOS (already excludes total cover), visibility and effective save bonuses. Hidden mandatory targets may appear only in the internal rows, never in the separately projected visible rows. Neither return object is a production API. Current SQL remains authoritative; the projection does not apply HP, damage mitigation, action/resource expenditure, condition consumption, reaction continuations, terrain, permission checks or database locks. Existing per-dart vitality mechanics must be composed, not duplicated.

## Verification

Local Node 24.24.0: 46 positive cases, 42 negative controls, 11 blob pins. Eight deliberate mutations rejected (cone vs line, LOS bypass, cover omission, half rounding, visibility leak, wrong level authority, reaction bypass, reused projectile die). Fixtures exercise exact orientation and allocation, shared rolls, all supported upcasts, five tier levels, geometry boundaries, input immutability, hidden-target filtering, malformed rolls/selection/allocation, caps, and reaction refusal before reading dice. CI adds one read-only step and source path filters. No production data, signed JWT, database or browser acceptance occurred.

## Next

Continue M16 conditional dice/damage-type branching and bounded extra rolls/chain (with source authority); then plan a combined signed disposable test of shared target/roll/vitality, permission revocation, turn/slot, replay, locks and rollback. M19 reaction events, conditions, canonical level choices and other P2/P3 gaps remain held. Preserve held #309/#312, #345/#379 and #325; no closure, activation, or hosted SQL without owner approval.
