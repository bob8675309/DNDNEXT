# I2J Forge tranche 3 independent acceptance and tranche 4 Codex assignment — 2026-11-28 Central

## Completed tranche 3 independent review (source/research acceptance only)

User reports Codex task complete. Verified clean-main candidate `d45bcf704cd092183cdc538afb224fb5e040136d`, one fast-forward commit from 13f8bb307b149bbe6298d4bc87c58c1840bcc222, 23 changed paths, no app/migration/dependency changes. Compared all 32 original immediate file rows with manifest and actual nontruncated candidate tree: five original heads/bases match, 17/17 exact restored blobs, 10 original handoff refs verified, five combined regions retained (688 lines independently matched at predecessor and unchanged byte-identical runner 7efa461e82bc1f9ca5f933c4b17bee7e18d09c4c). Existing tranche 2 verifier unchanged. Reviewed actual workflow diff, new verifier and source manifest. Original and mounted profiles isolated deliberately: broader mounted catalog views/description column conflict with original I1J/K preconditions. No assertion rewrite.

Exact-head run [46173826150](https://github.com/bob8675309/DNDNEXT/actions/runs/46173826150), docs 46173826164 and tactical 46173826184 all SUCCESS. Raw logs independently fetched for all six executed signed jobs: 141067949271 original profile (all 60 I1C–H and 44 I1I–M numbered outcomes, including I1L-02 and I1M-02 historical RED and I1L-03/I1M-03 scratch GREEN; teardown); 141067949310 mounted profile (all 60 I1C–H, J169, MOUNT-01–05, LIFE-01–04, STORY-J168-01–03, teardown); 141067949081 historical I1B-03 RED and teardown; 141067949324 advancement bridge success and teardown; 141067949398 J164–168 and teardown; 141070727996 comparator STORY-J168-04 same-head equivalence. Original-pg17-replay 141067950223 skipped by existing guard, not counted as pass. Source retirement eligible for separate owner decision, not executed. Original branches/PRs #357–361 remain open. Main and tranche 1–2 archive unchanged. No full production or restore acceptance. Historical originals still RED; scratch changes not deployed.

## Bounded next assignment: #362–364

Base branch agent/i2j-clean-main-forge-progression-20261127 at exact `d45bcf704cd092183cdc538afb224fb5e040136d`; single coordinated assignment, owner reports previous complete, confirm no other active writer. Preserve 21 immediate original rows: 13 absent blobs, one already exact fixture, six historical handoff references, one retained combined runner revision. Original I1O body lines 1693–1815 (123 exact trimmed contiguous lines of 126 additions, uniquely matched); runner must remain byte-identical, including all prior validators. Original I1P standalone workflow references 12 dependencies: ten already exact (including original P1.3 runner/validator and all prerequisite fixtures), two missing I1P scratch candidate/runner. Restore exact public files, archive original standalone workflows inert under docs/research/forge-tranche4-workflows, preserve original heads and source fingerprints. No private Dropbox source transfers. Private snapshot comparison already documented separately; #362 census is historical, not live/current parity.

### #362 — original head `61f7e8f109f5327049cd1dc7f62322f13e891a2b`, base `99f8000994fd9194ebe21ab0801636ad24ad6760`

| Original path | Blob | Disposition |
|---|---|---|
| `.github/workflows/validate-i1n-legacy-sheet-census.yml` | `8609ca1fb610d8b8b6818c69a704292a517cc24e` | Exact inert workflow archive |
| `docs/ACTIVE_WORK.md` | `af974605a008c52c2c409270632376e141ee5b61` | Retain original head/ref |
| `docs/HANDOFF_LOG.md` | `ba09fe7d393cf8d5e10d05afc2c9fa00673b28b1` | Retain original head/ref |
| `docs/I1_N_LEGACY_PLAYER_SHEET_AUTHORITY_REVIEW_2026-11-11.md` | `2b4381055ba8db1cafd5f8c65bd4d25c4803bcc5` | Restore exact blob |
| `docs/I1_N_LEGACY_SHEET_LIVE_SOURCE_CENSUS_2026-11-11.json` | `f8d1d42b2e8f651027f27d416df6419b7b40f2c5` | Restore exact blob |
| `scripts/research/i1n_legacy_player_sheet_live_readonly_census.sql` | `49575c8c1ebaa9ea387773036ca9263da48848f8` | Historical source only; NEVER execute |
| `scripts/validate_i1n_legacy_sheet_census.mjs` | `d91b7894c2b57d3a2666b07835e9c53b4e6ad47c` | Restore exact blob |

### #363 — original head `0c413bc5b0d1378a55891f070f76e74394bd0044`, base `61f7e8f109f5327049cd1dc7f62322f13e891a2b`

| Original path | Blob | Disposition |
|---|---|---|
| `.github/workflows/validate-i1o-cross-family-legacy-local-auth.yml` | `ac02f800f8e14c3f5cdbe96261a6316dd8d2eccc` | Exact inert workflow archive |
| `docs/ACTIVE_WORK.md` | `8dfdf005c49feb9a89f9cae042ee50f00149ac0f` | Retain original head/ref |
| `docs/HANDOFF_LOG.md` | `9998baaef3462b1b2b115291294423f16572a8bd` | Retain original head/ref |
| `docs/I1_O_CROSS_FAMILY_SIGNED_LEGACY_SHEET_RESEARCH_2026-11-11.md` | `2b37fe455a169e90e725253d3d10f49bdbd817bb` | Restore exact blob |
| `scripts/fixtures/i1o_original_progression_hp_shared_forge_pg17.sql` | `3c34a06abd94d0044ecba9c77056bb5128ebf884` | Restore exact blob |
| `scripts/fixtures/i1o_progression_hp_legacy_mirror_candidate_pg17.sql` | `f604bbed76e48baa47be6bb31ecce03905a76708` | Restore exact blob |
| `scripts/test_i1g_warlock_original_guards_joint_local_auth.mjs` | `0bb0217682299fea8225b6480ef794eefbc61508` | Combined region preserved; execute |

### #364 — original head `f969af0a15cc8a7e517808cb2eeeefea3119f6fd`, base `0c413bc5b0d1378a55891f070f76e74394bd0044`

| Original path | Blob | Disposition |
|---|---|---|
| `.github/workflows/validate-i1p-earned-v5-rest-legacy-local-auth.yml` | `fd4b9b2228fdddbbc4e196e7b97c9f9d9027e3b0` | Exact inert workflow archive |
| `docs/ACTIVE_WORK.md` | `4b182335e1179229b9c6935923efa80e0569f2e1` | Retain original head/ref |
| `docs/HANDOFF_LOG.md` | `bf93a7753cc8518d1b4a2ed9d345a73463274b98` | Retain original head/ref |
| `docs/I1_P_EARNED_V5_REST_LEGACY_SHEET_RESEARCH_2026-11-11.md` | `44f2e8590e0d7399dcf2d63c061c364f89e7ce96` | Restore exact blob |
| `scripts/fixtures/i1p_earned_levelup_rest_mirror_candidate_pg17.sql` | `9e064ac60d1601411e566e9bdcee96f1e583f1ba` | Restore exact blob |
| `scripts/fixtures/i1p_original_rest_shared_p13_pg17.sql` | `039868c4ac5cdd62e0efc1e46f584df2bdc34a9c` | Already exact in candidate |
| `scripts/test_i1p_earned_rest_local_auth.mjs` | `4c9a0935cbfe7c979ff38eadd401d54a1213efb9` | Restore exact blob |

## Required execution

1. I1N: preserve historical 34-writer/3-inserter/6 database lookup/7 application identity-consumer inventory and original offline validator. Run static validator in candidate. Never run historical live-census SQL (including SELECT); review any reader tripwire failure against current actual source rather than weakening or changing app. Do not claim whole dynamic reader/writer coverage.
2. I1O: enable original I1O flag only in original-i1i-i1m isolated profile (rename descriptive profile if necessary; keep unique project identity). Restore two exact fixtures. Preserve all 104 I1C–M outcomes, original I1O-01–07 ordered unique markers, I1O-02/03 original RED and I1O-04/05 scratch GREEN, I1O-06/07 same-character and authorization cases. Existing tranche3 verifier explicitly rejects I1O in its log: preserve original verifier and existing profile or add separately guarded I1O extension profile; **prefer third isolated original profile for I1O, with prior 104 cases and independent teardown**, run old tranche 3 verifier on unchanged profile and new validator on I1O profile. Never silently remove the existing no-I1O assertion or weaken earlier gates.
3. I1P: add a separate branch-only disposable signed P1.3 job using original exact P1.3 setup and F06–F28 original runner BEFORE I1P original rest fixture and exact standalone I1P runner. Restore exact scratch candidate file and runner. Require all eight I1P markers exactly once in order, original earned-v5 and Rage-rest RED I1P-02/03, three scratch-only predicates I1P-04, GREEN I1P-05/06, same-character I1P-07 and negative I1P-08. Preserve P1.3 original source hash assertions and F06–28 markers. Independent teardown must fail closed if containers remain (do not rely on historical stop || true). Do not run I1P in the bridge DB or pretend locally seeded chars came from signed Forge.
4. Maintain all existing branch-only exact-head workflows, original 60 and 44 markers, mounted Story/J168/LIFE/MOUNT/J169, bridge comparator, historical I1B, separate guarded replay. Use existing node22, CLI2.120.0, loopback isolated PG17 GoTrue, pinned deps. No broad workflow admission or production environment. Add independent source custody manifest and fail-closed marker gates for new stages, keep prior source hashes. Return exact HEAD, changed paths, actual test logs and source crosswalk; if a conflict arises, smallest bounded source-preserving correction with evidence, no rewritten historical REDs.
5. Option A canonical character_sheets authority remains the chosen direction. I1N census, I1O and I1P scratch mirror predicates are bounded historical evidence, not general 34-writer policy or release fixes. Full original Forge/earned/rest co-residency, spell rest, production RLS, recovery and UI acceptance remain held. No #371 work in this assignment.

No production SQL, hosted reads, deployment, map changes, gameplay changes, agent changes, paid services, private source sharing, merges, retirement or branch deletion. Do not publish tokens or raw signed credentials. GitHub Actions is authoritative disposable signed test execution. Direct Codex Cloud launch unavailable from chat; owner submits prepared assignment. No project daily cap, one active task. Do not claim final success without actual exact-head CI evidence.
