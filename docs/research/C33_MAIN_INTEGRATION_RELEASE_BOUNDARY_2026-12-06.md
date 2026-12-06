# C33 integration-first release boundary — 2026-12-06 Central

Owner reiterated the objective of merging open PR work into main. The original November 9 I0–I6 integration-first plan remains controlling, subject to the later bounded-parallel directive and the narrow November 26 low-risk merge policy. Integrating behavior does not authorize a wholesale merge or protected production release.

## Verified inputs

- Main `28b11e4dc13b5fb7a1a257f350b70e87cbb0c73a`.
- Primary canonical research checkpoint `69926144de508b609a4ca741e6bc890c696ebe39`: five exact-head workflows green, all six Forge jobs and both application jobs green. [Signed genuine Forge job](https://github.com/bob8675309/DNDNEXT/actions/runs/47623087961/job/145998390003) records all five new XP writer witnesses. Previous application port 54322 bind failure did not recur at this head.
- Live open PRs, immediate base and head checked:
  - #392 coordination, head 552b438d9357e04f98151356b303420c4ba6a51c, main target, seven files, dirty/conflicted. Reconcile current owner policy on clean main; do not merge stale branch wholesale.
  - #379 joint nonmap research, head d6ef1ed5d504102447acc12c0548d7f0f84c84fe, main target, 445 files/1205 commits, dirty, held draft. Agent A owns its source custody and staged extraction.
  - #345 secure profile/Story/Forge, head 4f5f8ff7587aff1a68f21581ad68a4752789f54a, main target, 94 files/77 commits, dirty, held draft. Integrate with C33 canonical work rather than bulk merge.
  - #309 head a24006624380570bd693a768e97a0c689f1d42b5, 47 files/24 commits, mergeable only against archived immediate base work/consolidated-encounter-research-20261030; #312 head 26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254, 65 files/170 commits, mergeable only against #309 immediate base, unstable. Both held draft. Agent C preserves spell/tactical depth; do not merge into main by relying on stacked mergeability.
  - #325 head 449f6871a1d2f630355a1d1f2d8cb9ba46060a3c, main target, 27 files/24 commits, dirty, held draft. I6 last, paid execution off.

## Actual main-to-primary tree boundary

Compared complete nontruncated Git blob trees at the two pinned SHAs; 116 paths differ. This is tree comparison, not full diff/dependency/merge readiness review. Directory totals: .github 4, components 15, docs 15, pages 3, utils 11, scripts 64, sql 3, styles 1. Runtime and candidate paths include pages/_app.js, pages/inventory.js, pages/npcs.js, CharacterSheetPanel, MerchantPanel, Forge step/class guide components, unified PlayerCharacterProfile, C33 profile/merchant/Class hosts, AdminCharacterPermissionsPanel, global overlay, CreatorBackstoryPanel, c34 DiscoveredProgressionIntel, shared wallet/commerce/reader/writer helpers, three privacy SQL candidates and global overlay CSS. This is not a minor source-only merge. Map-adjacent overlay and shared application paths remain protected.

## Release separation and next executable integration objective

1. Preserve historical tests and signed evidence; isolate NEW reward/milestone work as research-only. Owner-approved new requirements are not automatically required to land earlier independently accepted original-PR slices. Do not make new rewards a blanket prerequisite to earlier privacy/Forge/commerce integration.
2. Next interactive task: clean-main extraction review for the smallest compatible original C33/I2 Profile/Story/Forge slice, beginning with the actual dependency/consumer and source contract crosswalk. Identify runtime modules and SQL that must release together, test-only packages eligible for independent low-risk PRs, and explicit exclusions (new reward endpoints, mode/milestone prototype, new audit tracker, protected map/overlay behavior unless separately approved). Do not select an isolated UI patch that requires absent server contracts.
3. For any bounded source-only package, establish full inherited diff, original source custody, exact-head tests, branch ownership, branch-protection/ruleset evidence where accessible, and rollback before using standing low-risk authority. For any material application/database change, present exact reviewed PR and coordinated rollout/rollback and obtain explicit release approval. No hosted SQL (including SELECT), production cutover, map changes, merges of held originals, paid usage or agent-scope changes authorized by this note.
4. Keep #392 docs reconciliation as a small separate clean-main scope, not an excuse to bulk merge a conflicted branch. Original PR retirement requires separate owner review of preservation and actual integration. #325 remains last.

No PR created, closed, merged or retargeted by this checkpoint. New reward research is retained on its current primary branch, not discarded. Main unchanged. The next extraction review is prioritized ahead of unrelated feature expansion.

## Clean-main extraction checkpoint — December 6

Accepted prior surplus correction (`f1c65558eb050ef7e05704b7085d9b8aced9916c`), [actual 72 source tests](https://github.com/bob8675309/DNDNEXT/actions/runs/47625141101/job/146004799517), three workflows. Reviewed all #345 changed-path identities against main and canonical, original source test dependency closure and current runtime entrypoint contracts. Original PDF implementation and visual test are already exact on main. Current canonical path is explicitly disposable/loopback-only and additionally relies on research role/narrative RPCs; Profile host imports other candidate subsystems. Do not blindly port the runtime branch or enable it against hosted DB.

[Draft #395](https://github.com/bob8675309/DNDNEXT/pull/395) is the first bounded original-source extraction in this checkpoint. Head `bde2e44021e3fdddff7caaa620d43e447bb478ff`; exact pinned main parent `28b11e4dc13b5fb7a1a257f350b70e87cbb0c73a`; compare verified one commit ahead, none behind, ten additions only. Nine exact original #345 blobs, eight of those also equal canonical, plus scope/provenance note. No app imports, new reward work, runtime changes, automatic migration path, map/town changes or release. CI and protected merge approval pending. Next verify actual PR results; then map coordinated nonmap client/Stage1–4/immutable Forge intent boundaries, rather than duplicate original PDF or activate incomplete UI. Original #345 still held; no retirement.
