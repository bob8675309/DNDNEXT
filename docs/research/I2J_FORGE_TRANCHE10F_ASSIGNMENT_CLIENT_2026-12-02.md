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

## Mounted component fixture — follow-up, December 2 Central

The prior client-test commit `0e43c3c4972d8003c77038400b93c58599e0f504` received docs-only workflow [47033323204](https://github.com/bob8675309/DNDNEXT/actions/runs/47033323204), success. It did not run the assignment tests. Primary Forge remained `863529543fe16c896c3786df610ef05db15cc3d9` at review.

Added `scripts/browser/forge_10f_assignment_dom.jsx` (blob `93d9e07446870c38396f882713d6f6aeede67308`) and `scripts/browser/verify_forge_10f_assignment_dom.mjs` (blob `1cc2c8f973ae9b68f6c0ea13fc1ae1e63384a93f`). The harness mounts the original React component, checks its original blob, and replaces only its service import with a deferred fictional in-memory double. It needs no real database, server, application credentials or network during the test. No production application source or service was changed.

Six cases are authored: four recipient paths (NPC, merchant, explicit player, default player), and recovery after an ordinary save error and a rejected request. Each normal path checks loading, native disabled-button behavior, item metadata and callback completion; recovery checks error display, re-enablement, cleared error and subsequent success. These are client behavior checks, not authority or persisted inventory integration evidence.

**Actual local checks:** all eight prior Node handler cases passed again on Node 22.16.0. New runner passed `node --check`. TypeScript JSX transpilation reported no syntax diagnostics for the unchanged original component or new fixture. Exact authored blobs were verified. Mounted suite startup failed with MODULE_NOT_FOUND for esbuild before any of the six cases executed. React 19 is not installed locally; the normal npm registry lookup returned EAI_AGAIN. Do not count the authored cases as passes. No alternative runtime substituted.

Run in an approved checkout with lockfile dependencies and existing Forge browser tools:

```sh
FORGE_BROWSER_TOOL_ROOT=/absolute/path/to/forge-browser-tools \
FORGE_BROWSER_CHROME=/absolute/path/to/chromium \
node --test scripts/browser/verify_forge_10f_assignment_dom.mjs
```

The existing tools convention uses esbuild 0.25.12 and playwright-core 1.56.1. No new package, lockfile, workflow, deployment, automation or billing settings were committed. The research branch's own dossier is the continuation record; inherited ACTIVE_WORK and HANDOFF_LOG remain byte-identical to the primary base to preserve custody. Canonical handoff integration remains outstanding rather than risking another pinned-document regression.

**ONE NEXT:** execute all six mounted cases with the normal project dependencies, then review the result and record actual evidence before integrating the test-only contribution. P16–P19 integrated acceptance, original trade compatibility, and production release remain outstanding. No claim of full 10F completion.

## Owner-approved dedicated client CI

Base `ca89c99df81789f7e7272064ef58230b564807f9`; prior docs-only run [47034918302](https://github.com/bob8675309/DNDNEXT/actions/runs/47034918302) passed but did not execute either suite. The owner approved adding a dedicated branch-only workflow to run the eight handler tests and six mounted React/Chromium cases. Workflow: `.github/workflows/validate-forge-10f-assignment-client.yml`. It uses Node 22, the existing lockfile, esbuild 0.25.12, playwright-core 1.56.1 and the installed runner Chromium. Read-only repository access, a ten-minute job timeout, no deployment, no database service, no application credentials, no existing workflow or required-check change. The workflow runs automatically only on this research branch and relevant file changes. New run results are pending; do not infer a pass from workflow creation.

**ONE NEXT:** inspect actual job results and test counts, and record the exact executable commit and any failures. Keep P16–P19 integrated acceptance and trade compatibility outstanding.

## Executed mounted-client acceptance — December 2 Central

The dedicated [workflow 47045408444](https://github.com/bob8675309/DNDNEXT/actions/runs/47045408444), [job 144043844418](https://github.com/bob8675309/DNDNEXT/actions/runs/47045408444/job/144043844418), passed on its first attempt at exact executable commit `290f46a5dffef3954a8d4d766e3b26e8f014979b`. Independently inspected the job log: eight original handler cases passed and six mounted React/Chromium cases passed, zero failed or TODO in either suite. The dependency installation, browser tooling and original source hash checks all succeeded. Both error-recovery cases and all four fictional recipient paths ran. The local missing-dependency blocker is resolved for this test via normal hosted CI.

Scope: original component and mocked application service only. No database persistence, permissions, full P16–P19 composition, or original trade acceptance was exercised. This documents successful P19 client coverage, not full P19 or 10F release acceptance. No existing application or workflow changed, no deployment initiated, no private source used. The primary Forge branch remained `863529543fe16c896c3786df610ef05db15cc3d9` during review. This receipt-only successor does not retrigger the dedicated client workflow; the cited executable commit is the tested revision.

**ONE NEXT:** independently review the remaining P16–P19 application integration requirements against the accepted 10E fixture and the original source records. Preserve the test-only branch for coordinated integration; do not merge or modify the primary candidate without checking ownership and the applicable custody chain. Original trade, commerce, earned-item architecture, and production release remain held. Canonical handoff integration remains outstanding.

## Historical and successor crosswalk

The lead reopened all four original dossiers, inspected historical job markers and compared the actual Stage 4/10E source. See [10F integration crosswalk](I2J_FORGE_TRANCHE10F_INTEGRATION_CROSSWALK_2026-12-02.md). ONE NEXT: ordinary successful original item-assignment integration witness, then separate persisted item and manager display checks. No new runtime acceptance claimed.
