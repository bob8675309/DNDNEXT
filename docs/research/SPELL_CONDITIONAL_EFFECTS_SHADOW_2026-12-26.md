# P2-MECH-17 — conditional dice, damage selection, bounded extra dice and rebound (2026-12-26)

Research-only successor to the [31-family / 39-spell crosswalk](SPELL_MECHANICS_RECONCILIATION_2026-12-25.md), M16 and M27. Prior P1 recipe schema, 19 deployed adapters, 48 original validator identities and historical expected REDs stay unchanged. No individual spell adapter, catalogue activation or generic user expression evaluator.

## Evidence boundaries

| Mechanic | Source status | Projection and remaining work |
|---|---|---|
| Missing-HP conditional dice | Original Toll the Dead SQL and reviewed 1K status/validator | Non-defeated trusted HP snapshot, full HP d8 vs missing HP d12, class-level tier 1/5/11/17, Wisdom save success zero, exact controlled faces. No Dodge or cover adjustment; effective save inputs trusted. Legacy class-level vs total character-level remains explicit. |
| Selected damage type | Original mechanics review marks Chromatic Orb and Sorcerous Burst held | Canonical type enumeration intersected with a distinct trusted allowlist. No source-specific type list inferred, no proof of either named spell. |
| Bounded extra dice | Original review: conditional extra dice / exploding dice, held | Synthetic maximum-face trigger, recursive extra die per maximum face, fixed cap and exact controlled faces; no critical/feature/source-specific cap implementation. |
| Conditional rebound | Original review: conditional leaps and rebound exclusions, held | Synthetic matching-face trigger only on a supplied successful hit, distinct eligible destinations, distance measured from last impact, capped hops, exact dice trace and explicit voluntary stop when another eligible target exists. Initial target and hit decisions supplied by trusted research context; no attack, path LOS, cover or resource authority. |

The archived classification establishes required mechanic families, not a complete executable 2024 rule definition for named spells. All caps, matching-face rules and selected type sets in synthetic fixtures are test policies rather than gameplay decisions. Actual spell-specific parameters, critical/feature handling, source selection, permissions, initial range, per-hop LOS and resource settlement require source-qualified signed acceptance. Existing typed vitality helper remains the downstream settlement reference, not duplicated here.

## Exact source identities

- `utils/encounterHex.js` — `4b806f55036410cb0da190af24d7ba25e5934f50`
- `sql/20260728_01_tactical_toll_the_dead.sql` — `49ce06f1f907c081a0e6e595480dddc2dea46258`
- `docs/Tactical_Encounter_Phase1K_Toll_the_Dead_Status.md` — `7e12d7f147cddda0833edcaf72f79c85cdd1dcf2`
- `scripts/validate_tactical_toll_the_dead.mjs` — `05af43b3b476b98563aa4c3a1fcf7661a32f25cb`
- `utils/tacticalSpellMechanicsReview.mjs` — `dd4bf8c2b67fab7fcfbd19c0e8ea4bd733a8f2a9`
- `docs/Tactical_Spell_Mechanics_Review_2026-10-31.md` — `f23c840aded6f5230c2d8bb5afa810d925dac947`
- `scripts/data/spell_mechanics_coverage.json` — `f3a9396d303ad4fb17772c644b10fe793fa50567`
- `utils/spellRecipes/validateSpellRecipe.mjs` — `7946af0e8aafca8ea15f5a0c08c8ae715b91ea39`
- `utils/spellRecipes/preflightSpellRecipe.mjs` — `67293267ea85196642e81b0e0e7bba2760620c0c`

## Verification

Local Node v24.24.0: 38 positive cases, 59 negative controls, nine exact source pins. Ten deliberately broken implementations rejected (wounded classification, damage on save success, tier threshold, type allowlist bypass, recursive die loss, cap bypass, repeated target, excessive range, continuation after miss/non-trigger, bypassed stop decision). Immutable inputs, sparse dice/type arrays, source allowlist and exact controlled trace checks. The read-only CI step verifies the new projection and retains all earlier suites. No SQL execution, signed casting, browser acceptance or actual settlement occurred.

## Next

Move from isolated projections toward combined signed disposable verification: recover original Eldritch Blast and P2 staging authority; compose validated target, roll, vitality and resource contracts, verify permission revocation, locks, retries/rollback, and compare exact source-qualified fixtures without installing hosted SQL. Full reaction continuation, condition immunity, movement and persistent targeting remain separate gaps. Preserve held #309/#312/#345/#379/#325 and avoid claiming source/recipe completeness.
