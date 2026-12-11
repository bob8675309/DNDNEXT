# C33 primary ancestry reconciliation — December 10 Central

HOLD for release. Exact parent 6eb9dc7d7308e2af26658d9f53f13e717f1fbb4e; main 45892492da7ffde91ef573a5c04defaa56e34043; common ancestor 55429e3dba657120c7662bead6d7f8c117daeae5. Non-force two-parent update to primary only. No source acceptance is inferred from a merge commit.

## Dispositions

- 60 main-only blobs exact, 148 primary-only preimages preserved except explicit joined test successor, 12 common changed blobs exact, 4 divergent paths resolved. No deletions. World, town, tactical paths unchanged.
- Player Profile: main d4500ee5aacb11e69bb666b33d587fd8a4b4839a, primary 1a0c93215d763678f545c1a2e02bc21ae83cced7, combined 40f0c1df5536bdd169758ec3ece5fd7e57d5a699; only replace fallback selector with main safe-column selector plus original primary loopback branch. Retain actor-scoped primary host, default behavior and #398 narrower fallback.
- Story: main 17a3dc048bbf3ff697b0a986f8fc15851c7c731f, primary c579ee29816336f1a405c92152f4180cd1dec0e1, combined ae8a35a9f249472df3b913c5f40011f66fb2892f. Retain #398 actor epoch, token-scoped client and current authority checks. Restore per-instance useId for simultaneous same-character editor labels (existing C33-READ-03). Original legacy exact at scripts/integration/c33/legacy-profile-sources/components/CreatorBackstoryPanel.js, #398 exact at scripts/integration/c33/shared-profile-sources/components/CreatorBackstoryPanel.js; neither historical source rewritten.
- Joined test f9bd8706a846225cc6c6a06276fea1bad9f1bc9e keeps original manager, sheet, wrapper, source and all C33JOIN cases pinned. Only active Story preimage changes to combined source; original archived #398 composition and cleanup remain. The previous absence-tolerant test was green on pre-merge primary but had not exercised present destinations.
- Main ACTIVE_WORK copied unchanged to docs/archive/2026-12-10__MAIN_ACTIVE_WORK_BEFORE_C33_RECONCILIATION.md; primary active history retained. Full primary log remains byte prefix; main-only suffix appended from exact common ancestor. All original main workflows retained unchanged.

## Explicit known compatibility blockers (not bypassed)

| Historical gate | Exact baseline expected | Combined source |
|---|---|---|
| G2 source, signed and workflow teardown / Story workflow | PlayerCharacterProfilePanelUnified.js d4500ee5aacb11e69bb666b33d587fd8a4b4839a | 40f0c1df5536bdd169758ec3ece5fd7e57d5a699 |
| G2 workflow | pages/_app.js e5f68c0abb293089d6ad09d4e3e4035612eac598 | ea3b5ecb041d26c2e4d8b416ae1e0273098b9204 |
| Shared scope workflow and runner | CharacterSheetPanel.js cb3511bf25a97be3a07c6e5d93ee62bb16570327 | b757003cfed1c7646e3d6c1bc32211a38545fa3d |
| Shared scope runner | MerchantPanel.js 22e4d0810603bc0322904573cb5fe0c14bad1f88 | 448f8e06172b889201239ae84c84983098b449f4 |
| Shared scope runner | CreatorBackstoryPanel.js 17a3dc048bbf3ff697b0a986f8fc15851c7c731f | ae8a35a9f249472df3b913c5f40011f66fb2892f |

Main source-pin workflows are pull_request/path or manually dispatched, not the primary push workflow. They must not be silently skipped, relabelled green, or have their assertions updated to new SHAs without proving behavior. Next: inspect actual canonical push results and preserve exact historical baseline execution using isolated source snapshots, then add current-source behavioral successors for G2 and shared scope, testing actual primary host, commerce and print. Atomic original and I1C literal shell pins compared against proposed tree without mismatch; this is static only. No primary PR or release until incompatible gate resolution and actual regression execution.

Prior primary CI exact 6eb9dc7d7308e2af26658d9f53f13e717f1fbb4e: canonical 48684479270, tactical 48684479237, docs 48684479255 success; 166 source and 120 signed C33TX markers, C33JOIN-01–04 and cleanup, official PDF. Fresh combined validation pending. No hosted SQL, map/town/tactical edits, main merge, deployment, agent or paid changes.
