# C33 original I1C complete Story intent extraction — HOLD

Parent is draft [#396](https://github.com/bob8675309/DNDNEXT/pull/396) exact `ab0aa6d6bd5177d4b1aa1a0e7aefbb046e8d91e0` on main `aa8aa093cbc49bfd5c2cf2236a0d6019c1f05cbd`. Do not merge until parent and child independently satisfy trusted gates and owner approvals. Original signed source is [historical I1C #351](https://github.com/bob8675309/DNDNEXT/pull/351) at exact `3a71ba7ea03ef98a868994eb56f686819398190d`, [historical signed run 42753688755](https://github.com/bob8675309/DNDNEXT/actions/runs/42753688755). Three original blobs extracted without modification. Existing main nonce implementation and Stage1–3 are byte-identical to original; the parent's isolated alternate bootstrap and policy join are also exact original bytes. No app files, automatic migration, production access or new reward work.

## Source custody and dependency pins

| Path | Blob |
| --- | --- |
| `sql/candidates/20261109_player_story_complete_intent_i1c_research.sql` | `91f5fb918bf205f2d4462e2ff0089f656601328e` |
| `scripts/test_i1c_forge_private_story_nonce_local_auth.mjs` | `90fb3058bc1c93ef72a331bad0747920c3c1202e` |
| `docs/I1_C_FORGE_STORY_COMPLETE_INTENT_RESEARCH_2026-11-09.md` | `32afa948f8f456efca998cd9a7b18267937748a2` |
| `scripts/fixtures/c33_atomic_original_forge_replay_local_auth_pg17.sql` | `aa701c679712475cd4f04d4e0a01fedc4616bafa` |
| `scripts/fixtures/c33_forge_privacy_original_policy_join_pg17.sql` | `12612c4acbe861817037e1ab5a79ddb7c40a55e9` |
| `scripts/fixtures/forge_creation_original_functions_pg17.sql` | `6c64683e14ee148daf5c874a7e6e3c7ff606138c` |
| `scripts/fixtures/p1_3_npc_visible_sheet_original_functions_pg17.sql` | `9c479d3f044268f73da3a5515d229096ce03f94a` |
| `scripts/fixtures/forge_creator_trigger_original_stage3_pg17.sql` | `e31fff4ee3641cbf5388950d486ca5bf50bd2c96` |
| `sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql` | `9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3` |
| `sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql` | `afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac` |
| `sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql` | `01e48823ac3a46aa5880e98200e97c2595501ce7` |
| `sql/candidates/20261105_player_creation_immutable_intent_v1.sql` | `99bceee24c1718570237e70a65fe3172f4c9fbc9` |
| `package-lock.json` | `5eebe9b6be13f233a7d8c6311ed6e55aec57fa7a` |
| `package.json` | `36ece2419cb3647051b9e3fe24ce60e51f0b10c0` |
| `scripts/validate_forge_immutable_creation_replay.mjs` | `00d85baf34bac0813036724dfe57d29c32b712ad` |

Original workflow blob `d2287a9bc689018bb54c1f484b65d68b1ebbbe6e` remains at the signed source ref; new scope-specific workflow uses parent's renamed original bootstrap, verifies all 15 pins, uses main's existing immutable guard, verifies all eleven actual signed markers and teardown. The original UI cutover static validator `scripts/validate_npc_private_profile_cutover.mjs` blob `ee6915116ea49597449de4652b5f50f10450c90d` remains with original client sources; it is not on main and would require held Profile/Admin/Story changes. This rehearsal does not run or claim that UI gate, nor alter any existing workflow or guard. Original historical dossier is copied exactly; its status, links and limitations are historical, not a claim about the current main.

## Runtime coordination remains held

Canonical research exact `196b15c0d89b7a4c8a17b2fd5d6cd4b8fa8d05a9` [actual signed browser job](https://github.com/bob8675309/DNDNEXT/actions/runs/47688091624/job/146204114760) emitted ACK-CONTROL, CHANGED-STORY, FRESH-EDIT, REVOKED, BOUNDED with all original LIFE/MOUNT/J168 retained. Eight helper tests passed; source-equivalence comparison passed. Original timeout RED remains preserved. This is bounded disposable research, not a production client or SQL release. Current main Forge still calls direct v3; mixed direct-v3 and Story nonces fail closed. The earlier #396 client blockers and source completeness gaps remain. Review private bridge exposed-schema/EXECUTE, historical nonce/backfill and coordinated client cutover; no widening of nonce ACLs, no automatic fresh nonce. No production SQL or data migration, no world/town/tactical map changes, no reward activation.

## Validation and rollback

Exact-head CI pending. Inspect eleven actual I1C markers and teardown; no acceptance from a green badge alone. Parent trusted startup failures are unresolved and not waived. Revert this isolated commit if later approved and merged; no live data changes implied. No original PR retirement or merge. Next task: verify actual child signed run and inherited full diff, then assemble client/DB cutover review separately.
