# C33 original four-stage atomic rehearsal extraction — HOLD for release

Stacked source/test-only draft on [#395](https://github.com/bob8675309/DNDNEXT/pull/395) at `bde2e44021e3fdddff7caaa620d43e447bb478ff`, itself one commit on `28b11e4dc13b5fb7a1a257f350b70e87cbb0c73a`. Original source [#345](https://github.com/bob8675309/DNDNEXT/pull/345) at `4f5f8ff7587aff1a68f21581ad68a4752789f54a`. Parent passed four workflows and actual 26 signed markers ([job](https://github.com/bob8675309/DNDNEXT/actions/runs/47627239687/job/146011379331)); that covers historical privacy fixture, not full Forge or release.

This child extracts four original fixture/composer/test blobs unchanged, plus the original #345 Forge replay bootstrap under an isolated new filename. Main's bootstrap differs by the original conditional creator-trigger bypass used only for Stage3 composition. Do not overwrite the main bootstrap or change its existing tests. All ten inherited dependency blobs verified identical to #345; notably Stage4 candidate already exists on main. New workflow adapts only the original disposable four-stage rehearsal: pins all 15 input blobs, preserves pre-stage setup and original atomic post-commit assertions, uses local PG17 and pinned CLI, removes generated SQL and verifies teardown. Production review composer, backup scripts and live diagnostics deliberately excluded, not discarded from original source. No runtime changes or newly requested reward work.

| Input | Original blob |
| --- | --- |
| `sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql` | `9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3` |
| `sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql` | `afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac` |
| `sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql` | `01e48823ac3a46aa5880e98200e97c2595501ce7` |
| `sql/candidates/20261105_inventory_character_owner_constraint_and_dml_review_v1.sql` | `4532ddb8db642d0d0ab14646a3e87c034d4134c6` |
| `scripts/fixtures/p1_3_npc_visible_sheet_original_functions_pg17.sql` | `9c479d3f044268f73da3a5515d229096ce03f94a` |
| `scripts/fixtures/forge_creator_trigger_original_stage3_pg17.sql` | `e31fff4ee3641cbf5388950d486ca5bf50bd2c96` |
| `scripts/fixtures/forge_creation_original_functions_pg17.sql` | `6c64683e14ee148daf5c874a7e6e3c7ff606138c` |
| `scripts/fixtures/forge_materializer_local_auth_extension_pg17.sql` | `dad4f97a1a9ba8a2ed99b8ba8b6ac6cdd534103e` |
| `scripts/fixtures/forge_materializer_original_functions_pg17.sql` | `d6f5ac4f0cfd571edaa926b4168847eb85e18640` |
| `scripts/fixtures/forge_owner_constraint_original_inventory_handlers_pg17.sql` | `aafbfea03d565dfaa1599875ab49c3c485611c51` |
| `scripts/fixtures/c33_forge_privacy_original_policy_join_pg17.sql` | `12612c4acbe861817037e1ab5a79ddb7c40a55e9` |
| `scripts/fixtures/c33_atomic_preprivacy_inventory_pg17.sql` | `bab4b9f1ae5f923fcbebbe23d7ebd5df87b8387d` |
| `scripts/release/c33_compose_disposable_joint_sql.mjs` | `1c677929faebf9fb31fbdacdde790ab2b63ee26c` |
| `scripts/release/test_c33_compose_disposable_joint_sql.mjs` | `d97b31e3f05bbbe13124626d3bc9f02ac7756f62` |
| `scripts/fixtures/c33_atomic_original_forge_replay_local_auth_pg17.sql` | `aa701c679712475cd4f04d4e0a01fedc4616bafa` |

## Concrete current-main client blockers (source reviewed)

- components/PlayerCharacterProfilePanelUnified.js (8a561e51eafd9e8507db7a4d3f15fd4699d6d1b8) characterSelectColumns at 27–34 includes all five Stage2 revoked narrative fields; fallback paths around 127/140 use it. Stage2 cannot be activated independently.
- components/NpcPanel.js (e4cde1ae8bf8d9bb7b03fdf855cdb0ef9e6cb1db) direct character read still exists; original #345 safe replacement and world-map/town entrypoint coordination are held for actual owner-reviewed presentation and source-safe client contract.
- pages/npcs.js (7fc00b9b3ace6233d1648a3d017f8a05e072d722) still uses direct character reads, update and legacy secret save; source-aware narrative and role/permission guard needed. Preserve existing unrelated sprite/location/storefront behavior.
- components/NewNpcModalV3.js (8ee2f30ed5ad98c33bacab5b6c2f22a422cc48c1) invokes create_player_character_v3 around line 307, not the original creator-private Story wrapper. Stage3 changes must coordinate Forge and immutable complete request intent.
- Current canonical client remains loopback-only and calls research role/narrative RPCs. Not a production release. Neither new research rewards nor milestone settings belong in this original release package.

## Acceptance boundary

Original four-stage composer pins three privacy SQL candidates plus original Stage4 inventory candidate and constructs one transaction, with synthetic existing merchant stock, character-owned item and GM secret preservation. The source baseline includes original materializer and two crafting trigger bodies, plus reduced fixture tables. This is atomic schema/source rehearsal only, NOT signed application/Forge parity or production source completeness. Required evidence: actual C3ATOMIC00, C3ATOMIC01, C3ATOMIC02 and C3ATOMIC-CLEANUP; check job logs before accepting. Next reconcile original immutable creation intent and current client/consumer contracts in a compatible nonmap release packet. Keep existing main workflow/test paths unchanged. No live SQL, world/town map edits, deployment, auto-merge or original PR closure. Both parent and child require protected-scope merge review. Parent stays at its independently accepted head.
