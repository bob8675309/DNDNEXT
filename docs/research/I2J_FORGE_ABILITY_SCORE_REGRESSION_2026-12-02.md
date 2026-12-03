# Character Forge ability-score regression

Baseline `4431364591aa388ccccf2e4bd1fb0247971d2364` on `agent/i2j-clean-main-forge-progression-20261127`. This independent assignment adds tests for the current runtime. Tranche 10F remains outstanding.

## Scope and test evidence

The existing creation tests cover the generic sheet builder, class defaults and background boosts. The existing Forge and realistic dice validators also check draft wiring, tray and drop hooks, artwork, CSS and the Ability Guide by source inspection. The added tests use fixed dice sequences in the actual utilities and drive current React components in Chromium.

| Method | Executed assertions |
| --- | --- |
| Standard 3d6 | Six exact totals, extrema 3 and 18, no dropped die, six unique allocations, guide and tooltip math, restored assignments after reload. |
| 4d6 drop lowest | Exact dropped index for ties and all-equal rolls, representative totals at both bounds, drag into a slot, swap assigned dice, move into an empty slot, return a die, and reset allocation, selection and die IDs on reroll. |
| Point Buy | All eight prices, legal 8–15 range, integer-only inputs, exact 27-point budget, overspend rejection, refund, ability-step gating and reload. |
| Standard Class Array | Known Wizard and Fighter spreads, read-only inputs, class change applying the correct spread, ability modifiers and derived sheet data. |
| Manual Assign | Valid scores 1–20, +2/+1 with distinct abilities, three distinct +1 choices, capped bonuses, restored entries and bonus choices, Bonus Feat routing and selected-feat restoration. See the manual maximum issue below. |

A full-motion Chromium case waits for the real dice animation to settle and assigns two identically scored dice by their distinct IDs. Reduced-motion cases use Playwright drag events and clicks against the same tray and assigned-die components. The suite compares the displayed guide and modifier to known fixture scores and checks the actual outgoing sheet for ability scores, HP, maximum HP, spell save DC and spell attack bonus. Draft checks cover full allocations, obsolete roll IDs and isolation between localStorage scopes. Browser sessions require zero page errors, external requests and failed HTTP responses.

The browser mounts the actual Ability Step, Ability Guide and Species Bonus panel with the actual controller and derived model. The loopback host supplies a fictional draft, two class catalog entries and one Lucky feat entry. Test class buttons call the actual controller because the enclosing Forge modal and class-selection pane are outside this fixture. The fixture drives the dice generator using scoped random draws and reads the generated sheet before submission. No database, signed authentication or saved-character UI is exercised.

Node.js 22.23.5 passed 7 new utility tests and 6 existing creation, draft, Forge and dice checks. Chromium 156.0.8078.79 with Playwright Core 1.56.1 passed all 12 top-level cases. Five nested assertions executed and reproduced the known discrepancies recorded below. They are reported as TODO in TAP. There were zero unexpected failures.

## Confirmed defects and proposed corrections

| Observed in Chromium | Minimal proposed correction |
| --- | --- |
| Manual Assign accepts 30 in the input. The guide and calculated sheet use 20. | Confirm the supported Manual Assign range and share it across the input, normalized base score, validation and sheet derivation. Apply the bonus cap as a separate rule. |
| A class change replaces a completed 27-point spread with the class array. It also replaces a manually entered Strength of 19 with 8. Both method labels remain selected. | Recompute base scores on class change only for Standard Class Array. Promote both regression assertions after correction. |
| A restored allocation can reuse one valid roll ID in all six slots and satisfy the rolled assignment check. The ordinary drag and select path keeps IDs distinct. | Reuse one strict allocation check in restoration and completion. Require one present, distinct ID per slot for completion and discard invalid restored assignments. |
| Reload hides all six revealed totals when the player has yet to assign one. The saved pool still contains the same dice. | Persist explicit reveal state with the current pool and clear it on initial method selection or full reset. |

The release-relevant components, rules, styling, artwork, SQL, workflows and dependencies were unchanged. Corrective application changes are deferred. **Next Forge task** · preserve Point Buy and Manual Assign entries when the player changes class, while keeping automatic Standard Class Array placement.

## Reproduction

Use locked application packages and the existing browser tooling. Run from the repository root with Node 22.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node --loader ./scripts/node_relative_js_loader.mjs --test \
  scripts/test_forge_ability_scores.mjs \
  scripts/test_character_creation.mjs \
  scripts/test_npc_forge_character_creation.mjs \
  scripts/validate_forge_review_draft_runtime.mjs
node --test scripts/validate_realistic_dice_core.mjs \
  scripts/validate_unified_character_forge.mjs \
  scripts/validate_character_forge_resilience.mjs
FORGE_BROWSER_TOOL_ROOT=/workspace/.dndnext-forge-browser-tools \
FORGE_BROWSER_CHROME=/usr/bin/chromium \
node --test scripts/browser/verify_forge_ability_scores_dom.mjs
```

## Class-selection correction

The original regression commit `37255e3c600bfd382726c85c39b6e07b30ebe219` retains the five original expected failures. Its successor limits base-score recalculation in the controller to Standard Class Array. The controller still clears prior class skills, expertise, spells, equipment, and the associated intermediate models. The browser checks preserved scores and both unspent and fully spent Point Buy budgets, preserved Manual Assign values, both rolled methods' exact pools and allocations, and the derived HP and spellcasting calculations after changing class. The prior class-choice data is a synthetic draft fixture. The unchanged signed Forge gates continue to cover the actual equipment authority.

The expanded browser suite reproduced two failures on the original controller, for Point Buy and Manual Assign. Both are now required assertions. The corrected local run passed all 15 top-level Chromium cases, and the seven utility tests and 11 existing checks passed. The three existing TODO assertions still address the Manual Assign upper bound, duplicate restored roll IDs, and hiding unassigned dice on reload.

The tranche 6 ledger verifies the original controller bytes and the exact successor hash. The paired handoff documents are archived at their regression-commit revision and the tranche 7 and 8 custody chains include both new revisions. Stage 4 still checks all protected sources against the 10C archive. Its controller comparison verifies the original archived bytes against 10C and verifies the corrected source through the same tranche 6 ledger. The 10B index verifier checks the exact successor row and recomputes the original protected digest with the archived controller row. The exact-head mounted CI job runs both ability suites with its existing browser tools.

**Next Forge task** · decide and enforce one Manual Assign range across the input, guide and generated sheet.

## Dice allocation consistency

The change starts from `f07c3f6ce8208f15c5a6ce10cabbeda0d36d692e`. Restoration keeps one assignment per existing die ID and skips missing, obsolete and repeated references. When slots claim the same ID, the first slot in the standard ability order keeps it. The controller preserves the original rolls and any still-valid selected die, keeps other valid assignments, and stores the corrected allocation in the existing draft format. The Ability Guide and sheet continue deriving scores through the same normalization, and the ability step requires six valid distinct IDs. Equal totals on independently generated dice remain legitimate. Swapping, returning, rerolling and class changes retain their existing behavior.

The expanded suite reproduced one affected utility failure and two affected Chromium failures before the fix. After the fix, nine utility tests and 17 top-level Chromium cases pass. The mounted cases verify the draft, displayed slots, outgoing sheet and ability-step gate; a repaired partial draft can finish using its original dice. The browser fixture continues to use fictional catalog data and inspect the sheet before submission.

The prior controller and guidance revisions are archived. Tranche 6 verifies the original and both controller revisions plus the guidance successor, tranches 7 and 8 verify the handoff successor chains, and tranche 10B reconstructs the original protected index digest using only the two verified historical runtime entries. The Stage 4 gate still compares its protected roots against the 10C archive and verifies both originals and their successors. The mounted exact-head job runs the full utility and Chromium suites using the existing tool setup.

Manual Assign limits and reloading a revealed pool with zero assignments remain separate outstanding defects and continue to reproduce in their existing TODO assertions. **Next Forge task** · decide and enforce one Manual Assign range across the input, guide and generated sheet.

## Dice tray visibility

Continued from `a2c84d9a5d925ea393705a90dee45ffced67c54a`. The version-1 controller draft stores `diceRevealed` with the existing pool and allocation. The ability step reads the flag from the existing controller context, so it survives unmounting and returning. The storage format and key are unchanged. For an older draft with a saved pool, valid assignments establish reveal state. A legacy pool with no valid assignments displays the Roll Dice prompt. Restoring any saved pool keeps its original die IDs and totals. The tray retains its existing visual settling and Roll Again animation path.

The before-fix Chromium run reproduced the reload and step-revisit failures. The corrected tests verify those cases, returning the last die, switching class and method, resetting, legacy drafts with and without valid assignments, and full-motion reroll. Existing coverage still verifies partially and fully assigned pools, swaps and distinct dice with equal totals. The fictional browser fixture uses the real controller and context provider and unmounts the ability step through its Class and Abilities controls.

The tranche 6 ledger preserves the previous controller and ability step, and tranches 7 and 8 preserve the previous handoffs. Tranche 10B verifies the three approved Forge runtime paths and reconstructs its original index digest. Stage 4 checks the same original application and SQL baseline and the pinned runtime successors. The existing held Story composition and signed NPC Escape-focus assertion are preserved.

**Next Forge task** · decide and enforce one Manual Assign range across the input, guide and generated sheet. The discrepancy between the input maximum of 30 and the guide and sheet maximum of 20 remains the suite's expected failure.

## Manual Assign consistency

Continued from `fec26d9afc5c54946e1a471df83e9921c24c4aee`. The shared controller normalizes Manual Assign edits and restored player drafts to the existing integer range of 1–30. The generic sheet builder and shared Forge model now use the same creation bonus rule. Positive increases apply through 20 and preserve an existing base of 20 or higher. Point Buy, Standard Class Array, the rolled methods, and the existing bonus eligibility and allocation rules keep their established behavior.

### Downstream source review

The inspected NPC and player creation RPCs validate the sheet object and store its ability entries in JSON. The creation sources inspected include [NPC creation](../../sql/20260725_02_portrait_sprite_asset_foundation.sql), [player creation and progression](../../sql/20260804_02_player_forge_progression_upsert.sql), and the [immutable creation wrapper](../../sql/candidates/20261105_player_creation_immutable_intent_v1.sql). The [character sheet](../../components/CharacterSheet5e.js), [printable sheet](../../utils/printableCharacterSheet.js), [equipment projection](../../sql/20260801_03_shared_equipment_effects_pipeline.sql), and [tactical spell score reader](../../sql/20260727_12_tactical_spell_foundation.sql) support 1–30. The [advancement effects](../../sql/20260808_10_level_up_advancement_effects.sql) enforce 20 for ordinary advancement increases and 30 for eligible boons. That is an increase restriction on a later transaction. The Forge's shared creation range uses the existing 1–30 contract for both modes. This source review checks repository definitions and the browser fixtures inspect generated payloads before submission.

### Regression and custody

The required tests cover bases 18, 19, 20, 24, and 30, the +2/+1 and three-+1 bonus paths, fractional and out-of-range input, normalized legacy drafts, and both creation contexts. At Intelligence 30 the actual Ability Guide and Review preview show a +10 modifier. For the test Wizards, Constitution 24 yields 35 HP at level three and 13 HP at level one, and Intelligence 30 yields spell save DC 20 and spell attack +12. The generated sheet uses the same scores and derived data. Player reload retains the normalized input. The previous class-change, allocation, and tray-visibility cases remain required. Before the correction, both added utility cases and three Manual Assign Chromium cases failed. The complete corrected local run passed all 11 ability utilities, 13 existing checks, 46 custody tests and 23 Chromium cases, with zero expected failures.

Tranche 6 verifies the archived controller, guidance and core normalization revisions. Tranches 7 and 8 verify their respective handoff chains. Tranche 10B verifies the approved runtime successors while reconstructing the protected original index digest. Stage 4 retains its original application and SQL baseline checks. Original dice and preview assets, held Story composition, and inherited NPC browser assertions remain intact.
