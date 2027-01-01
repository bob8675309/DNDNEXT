# Shared creator draft authoring — first editable integration candidate

Date: 2027-01-01. Base: `6ad8170e8662e690d12df2dd59c4fe4af4f5d242`. Previous milestone: [#494](https://github.com/bob8675309/DNDNEXT/pull/494), preview only, default off. This candidate extends that exact common UI instead of building parallel spell and item editors. See [prior integration research](CREATOR_DRAFT_INTEGRATION_2027-01-01.md).

## Scope and preservation

- Create blank spell, item, or potion draft using the editor's allowed kinds. Potion defaults to drink/one dose/drinker; item starts with unresolved trigger/charge choices. No game-state assumptions or gameplay actions.
- Edit name, activation, targeting and lifecycle; select an existing operation label or author a custom label; edit trigger/branch, parameters, assignment, terms, links and extra costs. 13 templates and 12 sets of typed common parameter controls; advanced JSON remains available with original structured values intact. Vocabulary covers all 552 distinct operation labels in the checked-in plans, not 552 verified executable handlers.
- Reorder cards one position, remove or append a custom card, undo one committed change, export and reopen the canonical draft. Preserve source-qualified identities, prerequisite references, historical snapshots and canonical limits. Reject newly broken prerequisites or duplicate identities; existing review issues are not certified as valid. Unknown structured semantics remain manual review. JSON with unsafe keys, overflow or over-limit input is refused; invalid edits retain prior committed draft.
- Source snapshots remain unverified in the editor. No catalog rows, review import, item builder save/build payloads, inventory, map, campaign data, hosted SQL, permissions, feature default or live execution are changed. This is not persistence, semantic rule validation, authority, payments, or publishing. All drafts require review; no automatic effect activation.
- Original draft reader is the sole canonical validation boundary. Each edit is pure and recomputed from canonical input, with no execution callback. No new npm dependencies in the application. The proposed independent same-repository PR workflow uses pinned external Playwright Core and runner Chrome in a temporary detached linked worktree; it leaves the original application sources and existing workflows unchanged. This CI change is subject to separate owner approval together with the runtime candidate.

## Evidence at preparation

Scratch, 88 verified exact-base file blobs (not a complete application checkout), Node 24.24.0: `node scripts/validate_creator_draft_edit.mjs` passed 3,111 full drafts, 21,777 edit transitions, 1,656 operation/kind and 39 template/kind combinations and unsafe input/dependency/history guards. Existing `validate_creator_draft.mjs`: 3,111 full drafts, 10,728 chains/cards, 1,335 paths, 60 partial display projections; existing preview test passed. Existing Magic Variant base test passed. Browser script syntax passed. No claim of new mounted browser success until the exact-head check reports results.

Browser probe mounts both actual host surfaces with synthetic auth/catalog data, no external requests, and tests blank drafts, typed edits, dependency refusals, malformed input retention, undo, export/reimport, spell/item/potion parity, non-admin and wrong-kind isolation, unchanged Build Variant payload. CI installs only locked app packages and external pinned Playwright Core, runs in temporary detached checkout and deletes only that checkout. Existing Windows runner remains available.

## Next gates

CI exact-head and review, owner major/runtime+CI approval, then main verification. Further independent stage: define server-side creator persistence/publish contract, source eligibility/provenance, versioning, access control, immutable review receipts, idempotency and campaign material switches. Validate in disposable local database, not hosted SQL. Preserve legacy source and build payloads; introduce execution capability only per validated operation family later. Crafting will consume the shared validated published effect contract, not this draft JSON directly.
