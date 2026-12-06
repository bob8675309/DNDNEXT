# C33 / I2 — original privacy-source extraction (HOLD for release)

Owner's integration-first plan: preserve and integrate original #345 contributions on a clean main, with coordinated SQL/client rollout and separate approval for protected systems. This is a **draft source-and-test package**, not release authorization or a runtime feature delivery.

Base main: `28b11e4dc13b5fb7a1a257f350b70e87cbb0c73a`. Original held [PR #345](https://github.com/bob8675309/DNDNEXT/pull/345) head: `4f5f8ff7587aff1a68f21581ad68a4752789f54a`. Canonical integration checkpoint: `f1c65558eb050ef7e05704b7085d9b8aced9916c`. The eight SQL/fixture/test blobs below are identical to both original and canonical trees, and absent from pinned main. The ninth blob is the original local-only PR validation workflow from #345. No source text from private backups is copied; these are existing public repository blobs. No current production SQL or migration parity claimed.

| Original path | Git blob SHA |
| --- | --- |
| `sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql` | `9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3` |
| `sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql` | `afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac` |
| `sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql` | `01e48823ac3a46aa5880e98200e97c2595501ce7` |
| `scripts/fixtures/p1_3_npc_visible_sheet_original_functions_pg17.sql` | `9c479d3f044268f73da3a5515d229096ce03f94a` |
| `scripts/fixtures/p1_3_npc_safe_profile_local_auth_pg17.sql` | `2355ceaf306d6dde1ec90c634f71e919894d3859` |
| `scripts/fixtures/p1_3_npc_creator_replay_fixture_pg17.sql` | `7fc70929c7b7b21f836a8347139e356ed7e906dd` |
| `scripts/test_p1_3_npc_profile_safe_local_auth.mjs` | `949da8a7047db370e48bbf024d8acd89e89d26fa` |
| `scripts/validate_p1_3_npc_profile_rls_source.mjs` | `8d44b78b9e21184bd68884a86274bb736fceb618` |
| `.github/workflows/validate-p1-3-npc-profile-rls.yml` | `93f94bbb4d5debc59a682b2fa46bab8bf2fd2e20` |

## Dependency boundary

- Stage 1: original visible-sheet RLS and safe visible Profile/read serializer.
- Stage 2: original restricted narrative-column ACL and GM dossier/editor narrative readers.
- Stage 3: original creator attribution, creator Story, GM Secret separation, sanitized published clues, old reader restrictions and signed player creation wrapper.
- The scratch fixture includes the original source functions and reduced creator replay fixture. The static validator reads exactly these three SQL candidates, three fixtures and signed test source. The signed test uses existing @supabase/supabase-js dependency and local psql; original workflow pins Supabase CLI 2.120.0, PG17, loopback Auth/PostgREST and ordinary signed users. These are historical source-characterization cases V00–V24 plus V08A. V00 is an expected unsafe historical baseline, not approval of that baseline. Reduced creation fixture is not full Forge source.
- The original workflow is PR/dispatch-only; it has contents:read, local scratch services and cleanup. No new production migration path, app imports, secret use, paid AI workflow, release scripts or manual deployment. Exact-head CI and actual logs still need verification. Ordinary platform preview behavior is not controlled by this package.

## What is not in this PR

No runtime component, page, style, utility, map or town change. No new XP/milestone/audit implementation, no progression writer. No Stage4 inventory change, no immutable full Forge intent release, no original PR retirement. No production SQL activation. SQL is retained under sql/candidates, not supabase/migrations.

The canonical mounted path currently depends on a disposable-only flag in utils/c33ProfileCandidate.js (explicit loopback URL) plus research-only role and narrative RPCs; C33NpcProfileHost imports merchant, equipment, Class and Story components. The original Stage1–3 source is therefore an independent evidence package, not a sufficient production client contract. Do not enable the flag in production or simply rename research endpoints. Later joint release must reconcile full Forge creation intent, Stage4 inventory integrity, original/town/map consumers, role/Story/GM scope, safe legacy and print paths, source/ACL parity, browser tests, and independent DB+Storage restoration. Earlier official PDF contribution is already byte-identical on main; do not revert or duplicate it.

## Acceptance and release

This package isolates nine original blobs in a clean-main draft for exact-head CI. Verify full inherited diff, branch status, required checks, actual signed markers and cleanup; no auto-merge. Because it adds SQL candidates and a validation workflow and relates to held #345, explicit review remains required before merging. No production activation, migration, deployment, map changes or unrelated PR closure under this draft. Subsequent original contribution extraction should proceed independently of newly approved reward features.
