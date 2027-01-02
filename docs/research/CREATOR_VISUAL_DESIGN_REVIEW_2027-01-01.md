# Creator visual design review — owner selection HOLD

2027-01-01 Central. See [active work](../ACTIVE_WORK.md), [creator roadmap](../CREATOR_ROADMAP.md) and [SQL candidate dossier](PRIVATE_CREATOR_DRAFT_SQL_CANDIDATE_2027-01-01.md).

The owner asked for multiple visual mockups, a selection step and iterative design refinement before the actual interface is built. This is a design-only checkpoint, not approval to alter the site. Exact base `4f1e433409b5d41a6d6915d6e58b0b18bfe06e63`, merged #500. Existing project art from that base, including arcane/crafting backgrounds, crest, library background, spellbook, crystal wand and elixir bottle, was recovered by GitHub connector and source blob verified; the copies embedded in the standalone preview are resized for display. The preview is a private standalone deliverable, not committed to the app. File: `DNDNext-Creator-Design-Review.html`, SHA-256 `a5fef738b080d94d3ec8643c467a0851a2ccb76c3cc8ae697a3bfdb52b8f9fba`.

## Concepts
- A — Arcane Workshop: dark fantasy, brass, hero art, three-column draft library/editor/preview.
- B — Creator Studio: compact slate/violet workspace, separate rule inspector plus compact overview.
- C — Effects Builder: dark teal palette, visual trigger and saving-throw paths, selected-effect inspector.
- D — Grimoire & Forge: ornate dark frame and parchment two-page authoring/reading layout.

All concepts use the same synthetic Stormglass spell, wand and potion, identical illustrative temporary-HP, save and damage cards, and shared private-draft sample interactions. Visual recommendation: A for styling, B for efficient editing, C optional for advanced rule chains, D can inform finished definition presentation. This recommendation is provisional; owner chooses.

## Evidence and limits
- Node VM, stubbed DOM: four render functions, kind switching, dice editing, mock revision save, archive/unarchive, blocked editing archived sample, input escaping, adding/reordering/removing effects, mock restore receipt and synthetic deletion; no network API calls. Passed.
- Chromium browser launch failed before rendering: the tool reports `/usr/lib/chromium/chromium: not found`. Browser layout, mobile overflow and real accessibility not validated here. Open locally with the owner's verified Chromium/Edge and compare the four buttons. Do not claim screenshots or actual browser test.
- Sample data is in memory and resets on reload. Restore is an illustrative receipt, not actual history recovery; import/export are labeled placeholders; no authentication, persistence, publishing, semantic validation, spell execution or crafting. No hosted SQL or production flag changes. No runtime files altered.
- When the owner selects/refines a design, validate the revised mockup at desktop and mobile widths before proposing real implementation. Preserve signed private draft access, revision immutability, archive/permanent deletion policy, campaign-local DM/global admin publication boundary, and notification-only valid crafting after rules are reliable. Continue the candidate SQL deployment and lifecycle gates independently; no publication or automatic application of mechanics from a mockup.

**Next task:** await the owner decision on the layout. Do not implement actual UI or route changes until the visual design is approved. No further hosted migration or activation is authorized by this checkpoint.


## Second design study — owner feedback and balance economy

The owner selected the original A and D aesthetic as best but wants genuinely different authoring workflows, not the same interaction model four times. Maintain the visual gate until the owner selects/refines. New standalone, private design artifact: `DNDNext-Creator-Design-Study-II.html`, SHA-256 `05a9ffb452ea17dbb5bcf6c70a417d17fbb062d167bdeab519d598c254dd9037`. Four independent information architectures:
* The Spellwright — guided intent → benefits → tradeoffs → review. Best for beginners.
* The Artificer's Ledger — interactive numerical budget table, benefits, restrictions, rarity/level ladder and constraints in one place. Best for rapid tuning.
* The Rune Loom — modular library, sequenced effect cards, selected-effect inspector and delivery/conditional rule ideas. Best for custom complex rules.
* The Grimoire — side-by-side synthetic reference and draft, mechanic differences, comparable demo calculation and match controls. Best for calibration.

Each uses the same mutable in-memory example per kind and existing project art. No persistence or execution. Node VM tests with stub DOM passed for all twelve workflow/kind pairs, navigation, shared edit state, benefit magnitude, target/frequency scaling, add/reorder/remove, reference tuning, resets, capped applicable restriction credits, optional material cost exclusion and escaped user input. Static HTML parsed without duplicate initial IDs. Chromium binary remains missing; real layout, mobile and assistive-technology tests not run.

### Owner-approved principle; proposed engineering safeguards (not rules or implementation approval)

Spell/item/potion authoring should expose benefits and real costs/tradeoffs, not arbitrary additive bonuses. Share canonical effect semantics and distinguish combat balance from acquisition and crafting cost; validate the mechanics before calibrating values. Existing source at main `eca86420ff938eba76b9281c3eaac63891cf2486`:
* `components/MagicVariantBuilder.js`: current highest enhancement/material/property rarity aggregation and option-sensitive rarity via `utils/enchanting.js`; `lib/variantEngine.js` has separate sequential rarity-bump behavior. Preserve and reconcile earlier semantics rather than quietly replacing them. Existing A/B/C enchant slots remain bounded; Legendary/Artifact workshop eligibility is deferred.
* `components/CraftingWorkspace.js`: distinct existing alchemy quality-step, ingredient budgets, tier/DC and smithing mechanics. Preserve independent recipe/time/proficiency/catalyst/DC relationships. Do not conflate potential power with prices or crafting scarcity.
* `scripts/creator/resourceReview.mjs`, `simulateCosts.mjs`, the 1,037-source-key workshop and signed creator-draft research are prerequisite mechanics/validation evidence, not calibrated power scores. Reuse typed effect grammar, verified ruleset provenance, lifecycle and resource contracts.

Proposed balance model for later review:
1. Spell framework: assess effect strength, range and targeting (including area/multiple creatures), action economy, save/attack reliability, duration/concentration, frequency, scaling/upcasts, control, mobility, summons, and permanent or repeated outcomes against same-tier/role/edition references. No single damage-equivalence score should certify unusual rules. Verbal/somatic survive material policy; ordinary materials disabled by default, costly (>100 GP) enabled; do not grant balance discounts for togglable or unenforced costs.
2. Item framework: shared effects plus base equipment floors, persistent/at-will vs charges, recharge frequency, attunement/slot occupation, actual limitations, stacked/synergistic properties and duration. Increasing total power should increase recommended rarity where warranted; retain existing rarity floors (do not lower intrinsic material/enhancement/property rarity via arbitrary drawbacks), separate price/recipe/DC/time, and do not assume rarity alone makes a pathological effect safe.
3. Potion framework: single-use/consumption is baseline, not a repeatedly credited drawback. Assess benefit amount, action economy, duration, targets, stacking, onset, enforceable aftereffects and rarity; cost/material sourcing and craft difficulty separate.
4. Distinct outcomes: explain recommended tier, comparative references, missing support, enforceable tradeoffs and manual review when mechanics cannot be trusted. Avoid cosmetic/irrelevant drawbacks, double-crediting, resource loopholes, stacking and repeated-trigger abuse. Validate worst-case and ordinary-case combinations, not just individual effects. Benchmark and calibrate against catalog mechanics per ruleset; provisional scoring values/30% cap in design study are arbitrary illustrations only, not owner-approved thresholds.
5. Define later signed/server-side semantic checks and audited publication decisions for custom definitions. Ordinary already-published and reliably validated crafting remains automatic under existing conditions with DM notification, as owner previously directed. No live SQL, data or publishing action now.

**Next task:** owner chooses/combines workflow elements; iterate standalone concepts, then propose real interface and balance-calibration plan as separate gates.
