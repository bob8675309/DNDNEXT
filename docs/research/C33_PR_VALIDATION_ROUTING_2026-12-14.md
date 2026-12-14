# C33 historical PR validation routing — source trace and current Story successor

2026-12-14 Central. Reviewed exact primary 09b50b4a805ad0f56cfa4dd773d40902d167d42c, main 8e10a92d4969a2352421e02d1f2b29eca6bb26d8 (ancestor; 164 ahead, zero behind). No primary PR yet; all five original PRs remain held.

## Actual evidence
All five parent push runs succeeded: 49352004569 shared, 49352004837 Inventory, 49352004606 canonical, 49352004814 tactical, 49352004687 docs. Actual shared 151875517372: NPC 01–07, META 01–05, PRINT 01–10, CRAFT 01–06, SHOP 01–02, SOURCE and CHECKED-IN-CLEANUP. Actual Inventory 151875517617: all ten commerce markers and five Inventory markers (SOURCE/MOUNT/BUY/ACTOR/PRESERVATION), readback, five separate commerce mutations and one Inventory purchase, no raw browser DML, teardown. Canonical 151875518817: V00–V24 including V08A, 120 C33TX, C33JOIN-01–04 and cleanup. Historical G2 signed job 151416523741 at 822fd058295f0527d7cb46edf64627fb15025ef0 remains accepted, not rerun by parent. Package and lockfile equal main.

## Historical PR workflow trace
All six inherited workflow blobs remain identical to immutable #398 merge 45892492da7ffde91ef573a5c04defaa56e34043. Historical baseline run 48697037557 jobs 149686786509 (G2), 149686786872 (Story), 149686786985 (shared) actual logs rechecked: inherited signed cases and original RED passed; Supabase stopped. Do not relabel historical execution as current-head success.

| Original workflow (under .github/workflows) | Blob | Disposition |
| --- | --- | --- |
| validate-c3-3-npc-pdf-visual.yml | 9f828f5dc80bcd9e405b774d8a3b7e2c62bfdf16 | No changed literal trigger path; canonical PDF invokes same visual runner. Preserve. |
| validate-c33-original-atomic-rehearsal.yml | 78044eb0a61d4201b1a613faf6315678159511f5 | 15 direct pins; no changed literal trigger or pinned path. Preserve. |
| validate-c33-original-i1c-story-intent.yml | 15275ea73c263dc85e72b9a1ebdf4ad87cd7d77b | 15 direct pins; no changed literal trigger or pinned path. Preserve. |
| validate-c33-player-profile-g2.yml | 82cb6c202944c12adc77f113444cbb2f5fd22a0f | Unified Profile trigger matches; historical _app pin fails before browser; Unified/wrapper pins also differ. Preserve baseline plus checked-in G2. |
| validate-c33-story-actor-scope.yml | 3f2c174f02665dc12d22972272826abce85017cc | Story/Unified paths match; Unified pin fails. Current canonical Story/manager tests do not alone replicate all original actor negatives. New successor below. |
| validate-c33-shared-scope.yml | 1abce9dd755f4e6896fb4c8d43bb95fe501d5a5d | Sheet/Story/Merchant trigger paths match; historical Sheet pin fails and runner pins old Merchant/Story. Preserve baseline plus checked-in shared and Inventory/commerce. |

| Path | Historical blob | Current blob |
| --- | --- | --- |
| pages/_app.js | e5f68c0abb293089d6ad09d4e3e4035612eac598 | ea3b5ecb041d26c2e4d8b416ae1e0273098b9204 |
| components/PlayerCharacterProfilePanelUnified.js | d4500ee5aacb11e69bb666b33d587fd8a4b4839a | 40f0c1df5536bdd169758ec3ece5fd7e57d5a699 |
| components/PlayerCharacterProfilePanel.js | 647615f83d931e4878cd2fd6794d54bef5f83aa1 | 754a527251092249d6a44ace244bcab2e8f9ffdc |
| components/CharacterSheetPanel.js | cb3511bf25a97be3a07c6e5d93ee62bb16570327 | b757003cfed1c7646e3d6c1bc32211a38545fa3d |
| components/MerchantPanel.js | 22e4d0810603bc0322904573cb5fe0c14bad1f88 | 448f8e06172b889201239ae84c84983098b449f4 |
| components/CreatorBackstoryPanel.js | 17a3dc048bbf3ff697b0a986f8fc15851c7c731f | ae8a35a9f249472df3b913c5f40011f66fb2892f |

## New checked-in Story actor suite
Original runner dfe8e649f0cd8a4e04f43c22cd4e6a55caf987c5 aliases actual checked-in editor for GREEN; DOM 1364e057e1e1675decd74907b6cb3e4add299d73 and Supabase client 13b3339c4c99702bc667f1a1bc9b2ea36a70b18b unchanged. Original #345 RED blob 23b0e86aab7a80b7243365ba107c1d37a5ec5812 retained. Seven cases: signed creation/role isolation, original stale text RED, creator save, four denied roles, GM edit/selection/logout, genuine delayed prior-actor reply, revoked save. Stage3 creator attribution/RLS and I1C nonce original contracts inspected; no SQL or app edits. New .github/workflows/validate-c33-checked-in-story-actor.yml derives original workflow with owner-only push/dispatch; all original I1C-01–11 and C33STORY-01–07 assertions and teardown retained. scripts/integration/c33/verify_checked_in_story_actor_source.mjs independently pins historical/current source, reverses exactly four presentation anchors to byte-identical #398 editor, rejects missing/duplicate/drift. Actual connector JS reversal passed against exact live blobs. New Node preflight and signed execution pending.

## Next PR routing contract
Before changing PR routing, verify the new actual Story run. Then preserve historical immutable baseline lanes and require distinct exact-current G2, Story, shared/commerce suites, same-repo primary PR identity and exact head/base ancestry. Current G2/shared/Inventory/Forge successors are push/dispatch only; canonical application has PR trigger but its primary-specific push-only steps/source job require review. Do not replace a failed historical check by a skip or stale green badge. Preserve other PR behavior and original atomic/PDF/I1C tests. No new PR, release, hosted SQL, map/town/tactical, agent or paid work. Canonical remains default and #325 last.

## 2026-12-14 subsequent verified result and hold

2026-12-14 Central — owner-approved agent delivery reset; current Story signed GREEN, routing implementation HOLD. Primary executable 94505b3999ea92d1cfa7984465c85b2ee73fd170; main 8e10a92d4969a2352421e02d1f2b29eca6bb26d8 unchanged. All four primary runs 49356099520/49356099934/49356099303/49356099349 success. Actual Story job 151890203466: source pin, I1C-01–11, C33STORY-01–07 incl original actor leak RED, denied roles, delayed genuine response, revoked save; stopped disposable Supabase, checked-in cleanup PASS. Owner authorized revised A/B/C deliverables; all three existing Cloud prompts updated and independently read back, complete prior prompts preserved, schedules/environments unchanged; D remains disabled. A recover stalled executor then P18 original materializer/trigger and genuine signed creator plus extraction crosswalk. B finish practical CI-only package incl dependency-helper path triggers; full signed fallback, bypassAuthorized=false. C transition to public-source isolated signed combat security regressions, no protected runtime edits. Lead owns integration; no agent branch edits. Read-only main required-status endpoint 403 again; rulesets list empty, branch rules endpoint unavailable. Routing design reviewed but workflow write operation blocked by safety checks; primary executable ref confirmed unchanged; no routing source committed or actual PR event validated. **Next:** owner obtain read-only required-check/rules information; lead complete scoped routing after authorized normal workflow access, then canonical parity and selected agent extraction. No main merge, hosted SQL, gameplay release, paid actions, PR retirement, registry/schedule or protected source changes. See docs/research/AGENT_DELIVERY_RESET_2026-12-14.md.
