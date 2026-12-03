# Tranche 10F — original item assignment client contract

December 2, 2026 Central. Independent client-test contribution; full tranche 10F remains outstanding.

Base: `863529543fe16c896c3786df610ef05db15cc3d9`. Held C34 reference: `ce2e0cee3b33fa2c665db96b24189debe0d1947b`. Both non-truncated Git trees identify components/AssignItemButton.js as `dc09dc77c66896ed842d240c584225cde26581db`. The lead assistant copied the original file for local testing and verified exact Git blob identity before executing. The component is unchanged.

## New executable evidence

Run from repository root:

`node --test scripts/audits/test_forge_10f_assignment_client.mjs`

Node 22.16.0, eight passed, zero failed/skipped/TODO. The test file Git blob is `01e9b47b24fcbe1a7c00a8dcb97a25f9f2f3ee35`. Tests execute the original payload extraction and assignment event-handler functions, with an in-memory recording service double. No mounted React/Chromium test, network call or actual database request is involved.

| Contract | New client evidence |
| --- | --- |
| NPC, merchant and player targets | Exact ordinary request shape, item metadata, mechanical bonuses, and successful completion without a returned row |
| Default recipient | Existing current-player selection |
| Catalog metadata | Nested catalog fallback and preserved original metadata |
| Pending operation | Completion callback runs only after a successful response; loading state resets |
| Ordinary service failure | Error state populated, no success callback, loading resets |
| Rejected request | Error state populated, no success callback, loading resets |

## Integration disposition

This is new client-handler coverage for the original P19 interface, not acceptance of the entire original P19 fixture or the P16–P19 composition. See the held original [P19 dossier](https://github.com/bob8675309/DNDNEXT/blob/ce2e0cee3b33fa2c665db96b24189debe0d1947b/docs/research/C34_B14_P19_ORIGINAL_ASSIGNMENT_AND_FORGE_STAGE4_COMPATIBILITY_2026-11-22.md) and accepted [10E dossier](I2J_FORGE_TRANCHE10E_EXECUTION_2026-12-02.md). Real game-manager item assignment and persisted-row behavior, original consent integration and the remaining historical cases still require independent review and appropriate test evidence. Original signed trade compatibility, earned-item creation, commerce and production release remain separate holds.

This contribution is isolated on a research branch to avoid concurrent writes to the owner's active candidate. No existing workflow, handoff, application file, database permission, agent or production service is changed. No private recovered source used. No manual CI dispatch or merge. The tested base had seven successful exact-head workflows; those are base evidence only, not acceptance of this branch.

Next: review the mounted item-assignment UI and its ordinary completion behavior in a disposable fictional-character fixture. Keep the outstanding integrated requirements explicit. Do not infer database acceptance from this mock.
