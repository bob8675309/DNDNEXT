# Shared creator draft integration — initial read-only candidate

2027-01-01 Central, base 3ddb0f3cab4bb39c9c99039e2d7170a2584a92a3. This is the first implementation after Audit 18, not another standalone workshop feature. Source and DB contracts reviewed at the base, not claims of actual hosted grants.

## Existing source and preservation crosswalk

| Source | Base blob | Result |
| --- | --- | --- |
| pages/admin/spells.js | 1bb51402d8436ebd6397a18a7278adc8301713b2 | Admin checks is_admin, reads spells_catalog, displays SpellCard, has reviewed rows/effects/class progression import. Adds only opt-in preview; original selection/filter/import unchanged. |
| components/MagicVariantBuilder.js | 77d87780ce3c70e75e6db30e62588563faee7520 | Existing two variant slots, rarity, mundane base, material, enhancement, text, options and onBuild payload preserved; adds independent preview. |
| pages/admin.js | a3e31d0e71797696909852bd933d8f57b4385e98 | Exact copy, stages onBuild result with base item stats and transmits separately to AssignItemButton. |
| components/AssignItemButton.js | dc09dc77c66896ed842d240c584225cde26581db | Exact copy; preview cannot assign inventory. |
| utils/spellRecipes/previewCreatorEffect.mjs | c5baac123a35bebb4c43e22e3e105dc6dbfbb964 | Original helper unchanged; bounded condition, light and reveal previews reused. |
| utils/spellRecipes/validateSpellRecipe.mjs | 7946af0e8aafca8ea15f5a0c08c8ae715b91ea39 | P1 schema unchanged; no automatic translation or promotion of free-form creator cards to closed-vocabulary execution. |
| scripts/creator/workspaceFile.mjs | b5fa1f318bf0e26a1db9ecfd4b86d637624d08a6 | Audit 18 remains the private workspace/snapshot/scenario compatibility authority. |
| sql/20260706_01_spell_catalog_foundation.sql | 7efab442b46b0b055dfde6d197254c68c286d7b1 | Catalog and effect-row schema intact. |
| sql/20260706_02_spell_preview_import_rpc.sql | ddcd6a13793943ecd329f7705337bca9daa8e184 | Historical admin-only upsert by spell_key replaces related spell_effects rows. Not a safe draft writer. No call or change; live successor/ACL unverified. |

Held #309/#312 remain intact; deployed adapters, combat, maps and crafting untouched. No raw private catalog records committed. The user wants 2024 preferred and Legacy opt-in; this candidate preserves source-qualified IDs but does not determine campaign eligibility, verify an origin, promote a recovered source, or infer the current canonical edition.

## Authoring contract and surface

Read only a workshop Export draft JSON (not a private workspace with scenarios), or versioned DNDNext-creator-draft-1 with a draft field. Require draftOnly true, source-qualified or custom identity, kind spell/item/potion, bounded JSON structure and authored card shapes. Preserve operation, timing, params, cost, assignment, linked pool, source dependencies, manual review notes and historical custom snapshots; strip caller-supplied derived reports. Reject unknown root/card fields, unsupported version, wrong editor kind, malformed input, unsafe keys, excessive nesting/size and missing source card structure. The source link is syntactic, never authoritative. No persistence, import RPC payload conversion, ability grants, or gameplay.

Only the shared existing condition (poisoned/restrained), numeric bright/additional dim light and reveal review projections are offered. Potion inherits item *display* helper only. Any other effect, invalid preview data or recovered custom card needs manual review. Partial preview does not settle effect timing, immunity, geometry, cost, duration, stacking or authority. This is not a semantic validator of arbitrary params/terms. Duplicate/missing prerequisites prompt review, not automatic repair. Show all authored card data in details. Download normalized versioned draft, same draft-only data, no derived preview or state. No storage or server API call.

Client feature flag NEXT_PUBLIC_CREATOR_DRAFT_PREVIEW === "1" gates both entry points; default OFF. Testing it does not authorize a production flag/config change. Existing item Build Variant explicitly ignores preview file and states that in the UI. No attach/assignment yet. Actual UI candidate needs owner approval before merging even if default off.

## Validation

Run node scripts/validate_creator_draft.mjs and node scripts/validate_creator_effect_preview.mjs. Node v24.24.0 passed 3,111 full drafts, 10,728 prerequisite chains, 1,335 alternative paths, 10,728 full-draft card instances and 60 partial display projections. Exact private Audit 18 rows retained parity for 3,111 full drafts without copying private rows into the repo. Existing variant staging/assignment callback regression and workspace migration tests pass. New browser script syntax checks pass; not mounted in cloud because Chromium and app dependencies unavailable. Use scripts/browser/run_creator_draft_probe.mjs in a **clean detached linked worktree** at exact PR HEAD after npm ci. It generates a synthetic spell admin copy substituting only Supabase import, uses actual MagicVariantBuilder, replaces global _app in the disposable worktree to avoid tracking/auth/map/tactical overlays and binds loopback port 3189 with fake Supabase environment. It asserts shared browser display, normalized download/import, previous-preview preservation, non-admin hiding, wrong-kind rejection, unchanged Build Variant payload, and no external requests. No signed Auth/RLS or real application-shell acceptance from this fixture. Original CI workflows unchanged; variant browser regression should run automatically on this PR because component changed.

Rollback: revert isolated PR, no data migration, default-off until separately authorized. Next: explicit preview validation, then editable shared card controls and import-to-draft workflow; later reviewed persistent definitions and server execution in separately gated batches.
