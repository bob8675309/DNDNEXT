# Character Forge class progression review

Reviewed the clean-main candidate at `863529543fe16c896c3786df610ef05db15cc3d9`. This review adds regression tests and records a proposed correction.

## Existing coverage and new evidence

The existing class-progression validator inspects the class UI and transaction source contracts. The earlier signed Forge and earned-advancement runs cover actual source-owned selections and persistence. The added tests exercise the current shared model and the mounted Forge against small fictional catalog fixtures.

| Area | Executed regression |
| --- | --- |
| Proficiency, hit dice and HP | Rowan Flint's Fighter covers every integer level 1–20, all five proficiency bands, cumulative d10 hit dice, and HP based on Constitution 14. A frail level-20 Wizard checks the minimum HP gain. |
| Class and subclass features | A source-qualified Fighter fixture checks feature acquisition at levels 1, 2, 3, 5, 10 and 20. The mounted Cleric guide displays representative features on their catalog rows, marks integer starting levels through 20, and opens subclass selection eligibility at level 3. |
| ASI and feats | Fighter source rows open ordinary feat slots at 4, 6, 8, 12, 14 and 16, with an Epic Boon or qualifying General feat at 19. Wrong-source rows and Origin feats are excluded from those slots. |
| Navigation and Review | The mounted Forge opens a fictional Cleric draft with a saved Life Domain selection at level 17. Review shows +6 proficiency, 122 HP and 17d8. Navigating to Abilities and reloading retains class choice state and Constitution 14. The test starts with a hydrated draft and uses a read-only catalog fixture. A separate unit test verifies the eligible feature-choice summary and payload shape. |

The tests use the actual class guide, Forge wrapper, review components and choice helpers with local fixtures. The browser tests do not submit characters or query a live catalog. The inherited NPC Playwright routing and Escape-focus reliability review remains separate.

## Confirmed defect and proposed correction

Entering `4.5` in the player Class guide persists `4.5` in the draft and leaves every progression row unselected. The input's change handler bounds the value to 1–20 with `Math.min` and `Math.max` but keeps the fraction. The progression table marks a row current only when its integer catalog level equals the draft level exactly. The generic character sheet builder already normalizes levels to integers, while the shared Forge derived model writes the raw draft level into the generated level and hit-dice fields. The regression records the observed input, draft and table behavior.

**Next independent task.** Normalize starting levels at the shared Forge draft boundary with the existing `clampCharacterLevel` helper. Apply it consistently to level edits and restored drafts, then turn the fractional-level witness into a test of canonical integer behavior across Class, Review and the generated sheet. Preserve source-qualified eligibility and valid choices at the resulting level.

## Verification

Local Node 22 passed 4 progression tests, 11 ability utilities and 10 existing validators or model suites. Chromium passed all 26 cases, including the 23 inherited ability cases and the 3 mounted progression cases. The fractional-level case is a characterization of current behavior. Tranche 6–8 and 10B source custody and handoff validation passed.

Run the progression model with `node --loader ./scripts/node_relative_js_loader.mjs --test scripts/test_forge_class_progression.mjs`. The mounted progression cases run with the existing `scripts/browser/verify_forge_ability_scores_dom.mjs` suite and its documented Chromium and browser-tools environment variables.


## Starting-level consistency

The controller normalizes the saved draft at initialization and normalizes explicit level patches before updating state. The player Class guide and the NPC Class step already send level edits through that patch. The new-draft and reset defaults already use 1. Equipment responses, training grants, abilities, proficiency and unrelated edits preserve the current level. Existing level-dependent refresh behavior still applies to spell selections.

The prior `4.5` characterization now requires the input and current row to show 5, and the persisted draft to contain integer 5. It also covers `4.49`, empty input, below-range and above-range input, level 3 from `2.5`, and preservation of class, skills, ability scores and Story text. Restored fictional Cleric drafts verify the actual ASI and spell level filters, the starting-equipment RPC argument, Life Domain on Review, +3 proficiency, 38 HP and 5d8. These mounted reads use synthetic catalog data and a source-incomplete equipment response on loopback. No character is written. The generated sheet checks use the actual controller with restored Wizard drafts. Node model coverage includes true nonfinite values, half-up rounding, bounds, proficiency, HP, hit dice and level metadata.

The original defect evidence remains above and at the independently published review commit. The original controller and the two handoff files at that checkpoint have byte-exact archives in [forge-starting-level-prior-sources](forge-starting-level-prior-sources/). The tranche 6–8 custody manifests link these revisions to their successors. Existing ability, integer progression, class choice and restoration cases continue to run.

Local verification passed 20 Node tests across the ability, progression, character creation, review and nested-choice suites, six additional Forge validators, and all 28 Chromium cases with zero TODOs. Eight source verifiers and 46 custody tests passed. The mounted browser suite uses loopback fixtures and rejects unexpected HTTP responses, page errors and external requests.
