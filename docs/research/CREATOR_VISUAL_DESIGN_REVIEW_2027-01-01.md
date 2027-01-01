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
