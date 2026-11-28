# Forge tranche 4 independent review and tranche 5 Codex task — 2026-11-28 Central

## Verified tranche 4
Candidate `c64a5f13944a5ce3c59216686faf7beadca09150`, one fast-forward commit after d45bcf704cd092183cdc538afb224fb5e040136d; 19 changed paths restricted to existing research workflow, docs, fixtures, offline validation, historical source script and signed test. Original heads/bases and all 21 immediate original file rows #362–364 independently compared with actual nontruncated candidate tree: 13 restored exact blobs, 1 already-exact fixture, 6 historical handoff refs and unchanged combined runner with 123-line I1O original region. All 13 I1P dependency blobs match original #364 tree and candidate. Prior tranche2/3 verifiers and combined runner byte-identical.

Exact-head three workflow successes: tactical 46177954063, docs 46177954042, signed [46177954081](https://github.com/bob8675309/DNDNEXT/actions/runs/46177954081). Raw logs of all nine executed jobs fetched independently: offline I1N 141080829071 (34 writers, 3 inserts, 6 DB identity lookups, 7 named app consumers; no live SQL); I1O 141080829085 (104 inherited markers + I1O-01–07, both source REDs and scratch GREENs, same-character and rollback, zero containers); I1P 141080829118 (23 F06–28 then eight I1P markers, earned v5/Rage RED, three scratch guards, GREEN and teardown); original I1I–M 141080829104 (104 markers and teardown); mounted 141080829090 (60 markers, J169, LIFE-01–04, MOUNT-01–05, STORY-J168-01–03, teardown); comparator 141083263883 (STORY-J168-04); historical I1B 141080828819 (I1B-03 expected RED and teardown); Forge creation 141080828968 (J164–168 and teardown); bridge 141080829100 (success and teardown). Original pg17 replay 141080830642 skipped by unchanged guard. P1.3 seeded specimens and reduced rest scope not modern Forge-to-rest acceptance. No production approval. #357–364 remain open; retirement requires separate owner approval and immutable archive.

## Next bounded assignment: Option A prerequisites I2B–F (before #371)
Owner reports prior Codex task complete. Confirm no other active coordinated writer. Use `agent/i2j-clean-main-forge-progression-20261127` at exact `c64a5f13944a5ce3c59216686faf7beadca09150`. Source of truth for inherited I2B–F is original #371 base `ea43938da626292cb7b3f8f8459955b426874f9d` (research/i2f-source-species-projection-option-a-freeze-20261111). #371 direct head 6db27e720d0c2788774cc37d2f85d14244e61b95 adds 24 rows, but its original workflow needs I2C–F and the Option A historical first slice I2B. Do not jump ahead into G/H/I. Both trees nontruncated; 35 specifically scoped I2B–F files absent. Do not blindly merge ancestral branch. Restore exact existing public source blobs, archive five workflow YAML files under docs/research/forge-tranche5-workflows (inert), preserve exact dossiers and coverage snapshots. Recheck complete inherited dependency closure and record additional required files, not an assertion this inventory covers every inherited difference. Existing I1N census and immutable intent candidate blobs match original.

| Original path at pinned I2F head | Git blob |
|---|---|
| `.github/workflows/validate-i2b-option-a-first-signed-slice.yml` | `9198cce0aa3968834bac84d54084d2e318d0c243` |
| `.github/workflows/validate-i2c-creation-signup-option-a-local-auth.yml` | `9098cb7f5d93c1264dc79977375ea31adcb2c35c` |
| `.github/workflows/validate-i2d-private-v3-story-option-a-local-auth.yml` | `d9dfb8ef4f343a4fc18dfed548a165462b70ce6e` |
| `.github/workflows/validate-i2e-hp-admin-rage-option-a-local-auth.yml` | `2b983deb3903909255abf0c9d0c5ecca51c0eb8d` |
| `.github/workflows/validate-i2f-source-species-option-a-local-auth.yml` | `19a8ea0d6432a7a13fbfc0838dcf87906874886d` |
| `docs/I2_B_OPTION_A_FIRST_SIGNED_FREEZE_SLICE_2026-11-11.md` | `8fe402a742745cf9ca6db4daa2e6292ccd62c98b` |
| `docs/I2_B_OPTION_A_SOURCE_WRITER_COVERAGE_2026-11-11.json` | `dee333f58f01df1ea08da01e7e6e8b3ded009617` |
| `docs/I2_C_OPTION_A_CREATION_SOURCE_WRITER_COVERAGE_2026-11-11.json` | `7b5867aba9cb6daf0f4f6ac0eee64735b99bb2c7` |
| `docs/I2_C_OPTION_A_CREATOR_SIGNUP_SIGNED_RESEARCH_2026-11-11.md` | `4287196fbcbc6241d9bded2d02c35e84db0acd9b` |
| `docs/I2_D_OPTION_A_CREATION_SOURCE_COVERAGE_2026-11-11.json` | `5848fd601f932da387f2fe119f1eaf3f988e44eb` |
| `docs/I2_D_PRIVATE_V3_STORY_OPTION_A_SIGNED_RESEARCH_2026-11-11.md` | `ac31f15b826459ba3cab2c3ba0a8388b816967ef` |
| `docs/I2_E_HP_ADMIN_RAGE_OPTION_A_SIGNED_RESEARCH_2026-11-11.md` | `356101659b7c2a069c1f97ae2042f5db27e8b952` |
| `docs/I2_E_OPTION_A_ACCOUNT_WRITER_COVERAGE_2026-11-11.json` | `fc78cb2883056da07d3f5399eca269e27aedaf4b` |
| `docs/I2_F_ACCOUNT_WRITER_COVERAGE_2026-11-11.json` | `5914cb954904e11f3b127cca5b20c422f1197dbc` |
| `docs/I2_F_SOURCE_SPECIES_PROJECTION_OPTION_A_SIGNED_RESEARCH_2026-11-11.md` | `fe089ca30cb74b231cbaaa291502a6d79ff3cd4d` |
| `scripts/fixtures/i2b_option_a_first_three_writers_scratch_pg17.sql` | `7d2ddf2c4bee60ba63f6b5eb3e00d97b4a79e623` |
| `scripts/fixtures/i2b_option_a_scratch_player_profile_acl_pg17.sql` | `d8f5cd251e4cd312815ab1e3864fefd8b62dff23` |
| `scripts/fixtures/i2c_option_a_creator_identity_only_scratch_pg17.sql` | `c9957a542055ba5aea6e28402c8bc8b6469dcfa7` |
| `scripts/fixtures/i2c_option_a_signup_profile_acl_scratch_pg17.sql` | `4a3b270b1f303698737d5bf2b321eb063a93c481` |
| `scripts/fixtures/i2c_original_creation_signup_shared_forge_pg17.sql` | `1717bbac40bb4f53c87857675bf70c7181982c34` |
| `scripts/fixtures/i2d_option_a_private_forge_source_scratch_pg17.sql` | `889b661aef1317ca91a44eeac2d2ef7238d8cad6` |
| `scripts/fixtures/i2e_option_a_hp_admin_rage_scratch_pg17.sql` | `e2fe6a15007b8db786c0f3dc04389630b5de04df` |
| `scripts/fixtures/i2e_original_hp_admin_rage_shared_forge_pg17.sql` | `1fc10f9ef53bf219ed42a2f8ec6d57de7c4899ea` |
| `scripts/fixtures/i2f_option_a_source_species_projection_scratch_pg17.sql` | `1719715b85f0c1f3f7fc8a99860e22cdda188ad7` |
| `scripts/fixtures/i2f_original_source_species_projection_shared_forge_pg17.sql` | `4662370011a7084a888a861f98f42daca7c689d0` |
| `scripts/test_i2b_option_a_first_slice_local_auth.mjs` | `dc9867cdce8df83678f7e9cb2ad982f486e01fc7` |
| `scripts/test_i2c_option_a_signed_creation_profile.mjs` | `4992c7b6d91b3f4682d31c61ad88071136dad298` |
| `scripts/test_i2d_private_v3_story_option_a_local_auth.mjs` | `ff6530fe32d6e64418e60e69b910a5ca7da4a3f4` |
| `scripts/test_i2e_signed_hp_admin_rage_option_a_local_auth.mjs` | `43e87b4de5ed368fd18a583f22187c23100cce52` |
| `scripts/test_i2f_source_species_projection_option_a_local_auth.mjs` | `e4ef3f7a0987ece78fe525740dc63ed961eff20d` |
| `scripts/validate_i2b_first_slice_scope.mjs` | `e31af69ed02596e7814cfbafca4f3cae7dfb503d` |
| `scripts/validate_i2c_creator_source_coverage.mjs` | `7e22c35f3b8d188c68327304ef037aff7555171d` |
| `scripts/validate_i2d_source_coverage.mjs` | `da3ab2fff3ee9e4a311e5ccce157e68a30c3c88b` |
| `scripts/validate_i2e_hp_admin_rage_scope.mjs` | `611edac587f4a9fcd390cd2ddef08c1abf0b4399` |
| `scripts/validate_i2f_private_projection_coverage.mjs` | `4cb9c3720797e1307353c3bda15c750a53c089cc` |

## Acceptance and execution
- Use original I2B dedicated workflow as blueprint for **separate fresh P1.3/I1P/I2B profile**: unchanged F06–F28 (23), I1P-01–08 (8), then I2B-01–08 (8). Preserve tranche4 standalone I1P profile and validator. Use full original test bodies, original source REDs before MD5-reversible scratch GREENs; preserve frozen legacy sheets and timestamps, including empty/matching-character rows. No replacing Option A with earlier conditional same-character mirroring.
- Use original I2F workflow as blueprint for **separate fresh signed original Forge I2C–F profile**: unchanged I1C–O predecessor suite (111 numbered markers), then I2C-01–10, I2D-01–11, I2E-01–11, I2F-01–11, exact order and once each. Original signed creation, Story/nonce, source-choice and species projection, HP/Admin/Rage, profile identity and denied legacy updates, source-fingerprint/rollback checks retained. Keep original 104/111 profiles and mounted profile independently green; do not reuse their mutated databases. I2F private helper calls are privileged-local on signed-created specimens, not signed helper RPC or source-authentic species trigger acceptance.
- Total new numbered original outcomes 51 (8+10+11+11+11). Run exact original five scope validators and new independent source/marker gate, including all original expected REDs and separate scratch GREENs. Historical ledger: 9/34 bounded Option A UPDATE writers, 25 untested, private copied v2 UPSERT tracked separately. Do not inflate coverage from prior I1 conditional-mirror tests. Preserve historical failed receipts. No full production RLS, all 31 triggers, recovery or browser release claim.
- **Known inherited UI guard dependency**: original I2F workflow invokes `scripts/validate_npc_private_profile_cutover.mjs` blob ee6915116ea49597449de4652b5f50f10450c90d, absent candidate; original NpcPanel and pages/npcs differ, CreatorBackstoryPanel absent, stage3 SQL exact. This guard belongs to held #345 Profile workstream, not Option A DB research. Retain it and its evidence at original source identity; if running, use separately pinned historical source-only checkout (no runtime/deployment or protected edits) and label historical-only. Do not remove/replace/claim candidate UI guard passed or import #345 app changes to satisfy it. Record current-candidate Profile gap as explicitly deferred. If historical checkout unavailable, record blocker, do not fake pass. Coordinate C34/owner before any Profile runtime work.
- Preserve all current signed jobs and exact source verifiers, historical I1B expected RED, J164–169, LIFE/MOUNT/Story-J168/comparator, 23 P1.3, 15 tranche4 outcomes, all teardown. Add only branch-scoped disposable test jobs, existing Node22/CLI2.120.0/loopback PG17 GoTrue, independent verified teardown, no new deps or external credentials. No original assertion rewrite or silent source normalization. Distinguish inherited test-source divergence from actual regressions; if a minimal compatibility fix needed, preserve original blob and provide exact diff and evidence.
- Return exact head, changed paths, 35-file custody and any additional dependency manifest, raw exact-head CI job references/counts and original RED/scratch GREEN evidence, all limitations. Next after independent acceptance: G/H/I #371 direct contributions (9+10+11 numbered cases), not this assignment.

No hosted SQL (including SELECT), production deployment, app/gameplay/maps, agent changes, paid services, private Dropbox export transfer, merges, closures or branch deletion. Dropbox is private reference only; use public Git source. Owner submission required, not a direct Cloud dispatch. One active assignment, no project daily cap. All release gates remain held.
