# Forge core main consolidation

This is a partial Forge integration from main `be1b20d9cab2ce45205a4cbe8d25ac540fceebf0`, using accepted application source `b05e5af6d4baecc423c787de4c6144019c7e69f7`. The candidate is a direct main descendant. The complete research evidence remains at the canonical checkpoint and on its ancestors. [Canonical Forge](https://github.com/bob8675309/DNDNEXT/actions/runs/47175855000) · [Canonical Option A](https://github.com/bob8675309/DNDNEXT/actions/runs/47175854946)

## Exact application closure and preimages

Each candidate application blob matches the accepted canonical blob. Each main preimage remains in the immutable base tree. The canonical checkpoint retains the earlier tranche 5/6/7/8 and 10B archives and their successor chains for reviewers who need earlier revisions.

| File | Main preimage | Accepted blob | Reviewed behavior |
| --- | --- | --- | --- |
| `components/NewNpcModalV3.js` | `5b4f3cc4e56a0055b57d7ae792ed77c7d3fdcead` | `8ee2f30ed5ad98c33bacab5b6c2f22a422cc48c1` | Keys restored selections by class ID and source, checks catalogue registration at the current level, and projects earned options before checking completion or extending the sheet. |
| `components/NpcForgeAbilityStep.js` | `5aac02f7234591f79f6075fc835957d629286356` | `cafb86d1f37b992dadb225471c9dc85b5a6faf60` | Uses the shared controller reveal state for the mounted tray while retaining the same ability interaction and rendering. |
| `components/NpcForgeClassChoiceContext.js` | `8fc895b94da3b1dfcb7719712c1a698ca2e41fcc` | `92aeaf8280e20a0ea8584ad6d00bc63ba9ad92f5` | Projects level, subclass, option prerequisites and independent skill proficiency. Separates retained choices from active selections. |
| `components/NpcForgeClassGuide.js` | `4d9843c751f8b713be95c9817aa1a4c11adba3df` | `a83f9048b6f4be7ab91c550cc318109917d502d1` | Reports unavailable saved choices at their acquisition level. |
| `components/NpcForgeClassGuideModel.js` | `e01d61b8778bcab1124fe671bdf5cd2069e8bb5d` | `9d7dfae06d3e835705b10e33d7ddb4ed1d6d07ba` | Matches a saved subclass to the active class ID and source before making it available. Registration effects rerun with class, level and loaded catalogues. |
| `components/NpcForgeReviewPanel.js` | `3b8e9b591b1384448c2df71df11d9a10d16e4d78` | `8a479cd6574c79f1ea581a1deeb785b954ac7be6` | Includes source-owned trained skills in Review using the same skill eligibility state. |
| `components/NpcForgeTrainingStepPlayer.js` | `bd5245c89ef992fd0a91f323309e304163467e3a` | `8be9e8df283c36fdf1853b4c566819c5fea6b82b` | Uses the provider's proficiency set and preserves dormant Expertise instead of deleting it from the draft. |
| `components/useNpcForgeController.js` | `6d32e41935be570d1f52040ed3f8d6341cc9c2ed` | `83a42daf6a3932945e576af539dcc921bfbb8632` | Normalizes restored and edited levels and scores, preserves mode-specific allocations across class changes, owns dice reveal state and registers independent proficiency for player training. |
| `utils/characterCreation.js` | `cc34ebd68ec9cf446eb37bf1a61e0231cc3989bc` | `5d24f294bbcdeefd71b3698f462d8fbb371eadae` | Shares ordinary boost application and preserves a manual base already above the standard boost cap. |
| `utils/characterCreationGuidance.js` | `241b2acd61f36679bd4a7cb0fd87b27252c7329f` | `f0f775e721221d4cee904b66f5feee255f85753d` | Reuses the boost helper and rejects duplicate or obsolete roll IDs before deriving scores. |


The controller reads the existing versioned draft and adds an optional dice reveal flag. Older drafts follow their existing allocation-based fallback. Restoration removes stale and repeated die IDs. Changing classes retains purchased, manual and rolled scores. The standard array follows the new class. Player Expertise is derived from class/background proficiency and active Species and source choices. A temporary loss of the last qualifying grant removes Expertise from active completion and output while keeping the draft choice eligible for later restoration. Switching class or source clears prior class authority. The separate NPC base proficiency and explicit NPC Expertise fields are still read by shared assembly. The browser exercises actual player Class/Training/Review and the NPC ability controller, plus a direct shared NPC sheet projection, with loopback catalogues.

The RPC boundary remains `create_character_v1(p_payload)` for NPC creation and `create_player_character_v3(p_payload, p_spell_choices, p_magic_selections)` for player creation. The original call shapes, request identity, subclass name/source keys, serialized class and source choices, weapon masteries, spell/feat ownership and starting-magic argument flow remain intact. The shared projection changes which selected choices enter existing sheet fields such as `classFeatureChoices`, `classFeatureChoiceSummary`, `expertiseSkills` and `proficiencies.skills`. The canonical skill flags come from independent proficiency rather than Expertise. The creation callback checks the live class state and the outgoing projection before sending a player request. The existing supported v3 source and ACL migrations at `sql/20260808_47_player_forge_starting_magic_v3_completion.sql` and `sql/20260808_48_player_forge_v3_acl_cleanup.sql` are unchanged. No new query, RPC, privilege, migration or held reader/inventory overlay is a dependency. Compatibility evidence is repository source and disposable signed regression execution. Installed hosted function/ACL parity was outside this review.

## Supporting paths

- `scripts/test_forge_ability_scores.mjs` and `scripts/test_forge_class_progression.mjs`
- `scripts/browser/forge_ability_scores_dom.jsx` and `scripts/browser/verify_forge_ability_scores_dom.mjs`
- `.github/workflows/validate-forge-core-regressions.yml`
- `docs/ACTIVE_WORK.md`, `docs/HANDOFF_LOG.md` and this receipt

The model tests, mounted harness and existing loopback catalogue assertions are copied from the canonical checkpoint. The runner adds one NPC sheet regression after the inherited cases. Chromium/esbuild run from an isolated tools prefix with the established version pins. Existing assets, Node loader, package manifests and signed workflows stay byte-identical to main.

## Release and rollback

The original Forge, Story, Option A and 10A–10F fixtures remain available at the canonical checkpoint in their original scopes. #345 Profile and privacy cutover, #379 inventory and consent cutover, research SQL, signed join overlays, full Option A and multiclass remain held. The unpublished spellbook experiment was excluded. Main, protected maps, tactical, inventory, database migrations and dependencies have no changes from this PR.

The production build gate runs with a loopback placeholder locally and with the existing validation defaults in CI. A live Supabase read or hosted test was outside scope. Keep the PR in draft for independent owner review. Merging to main may automatically deploy. If approved and later reverted, revert the application commit as a unit and verify both Forge creation paths and older drafts on the resulting build. No database rollback is needed for this slice because it contains no migration.
