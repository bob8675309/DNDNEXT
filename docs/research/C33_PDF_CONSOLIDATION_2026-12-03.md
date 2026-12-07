# C3.3 official PDF layout consolidation

This independent slice is based on merged Forge main `55429e3dba657120c7662bead6d7f8c117daeae5`. The renderer and visual regression are exact original [PR #345](https://github.com/bob8675309/DNDNEXT/pull/345) files at `4f5f8ff7587aff1a68f21581ad68a4752789f54a`. The original CI workflow has a branch trigger and adds a production build with loopback placeholders.

The renderer reserves a continuation label for dense features and a separate final row for spell overflow. Its drawing bounds leave room for the two labels on the existing official three-page form. The original test creates public, GM-authorized and dense synthetic models, parses all three PDFs and rasterizes five pages. It asserts the GM sentinel appears only in the GM document and tests the dense overflow labels. This checks model-to-PDF presentation. The existing `CharacterSheetPanel` consumer, printable model, template, data selectors and export permissions remain at main's bytes. No privacy SQL or Profile activation is required.

Rollback is a client revert. Historical [C3.3 acceptance](https://github.com/bob8675309/DNDNEXT/actions/runs/47248487164) remains linked alongside the new branch checks. The remaining #345 visibility, lifecycle and authorization work stays on the separate coordinated branch.

| Path | Main preimage | Original #345 blob |
| --- | --- | --- |
| `utils/officialCharacterSheetPdf.js` | `a11c3432b40aa938c572d543ecb2e9316878cce2` | `c3ba3651e2e3d8aafbae3b4ad195d53ee25199f0` |
| `scripts/browser/verify_c33_npc_pdf_visual.mjs` | `absent` | `1ee0f29a5c017906f2029eff25a9b1c1b88c5760` |
| `.github/workflows/validate-c3-3-npc-pdf-visual.yml` | `absent` | `5d72663fff20556cb7a5a1909b5e6b902cbfefe0` |
