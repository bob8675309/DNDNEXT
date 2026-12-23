> **VERIFIED 2026-11-15 SOURCE-ONLY CLOSURE OVERRIDE:** The following “20 original open PR” table is a **dated 2026-11-09 inventory, not live status**. In the 2026-11-15 owner-directed safe merge/retirement, source-only [#347](https://github.com/bob8675309/DNDNEXT/pull/347) **closed** after all six original P1 code/test/workflow blobs were independently confirmed byte-identical on main; source-only [#349](https://github.com/bob8675309/DNDNEXT/pull/349) **closed** after exact original seven-file Forge evidence integration by [merged successor #384](https://github.com/bob8675309/DNDNEXT/pull/384), main SHA `5400bc8496bf1461b85d6a45a504ed4a50973ab4`. Both original historic draft branches/comments retained. **42 PRs live open** at that dated check, including **19 of the 20 catalogued original PRs**; current PR counts must be fetched live. [Full file-by-file dispositions](../audits/SOURCE_ONLY_PR_347_349_CONSOLIDATION_2026-11-15.md). No #309/#312 Spell Engine or #345 privacy/Forge production release/feature acceptance is implied. Do not close other original PRs on file metadata alone.

# DNDNext — Full open-PR preservation catalog

## Landed partial extraction from #309 and #312

[PR #402](https://github.com/bob8675309/DNDNEXT/pull/402) landed on main at
`ea05a2353372c152ab410193c4d5eb83ed904ec3`. [Source audit](https://github.com/bob8675309/DNDNEXT/actions/runs/51232255083/job/158280367992)
confirmed six paths and zero inherited files. Main [tactical preservation](https://github.com/bob8675309/DNDNEXT/actions/runs/51242063738/job/158280650676)
passed 19 adapters, 48 pinned identities and mutation controls. [Registry](https://github.com/bob8675309/DNDNEXT/actions/runs/51242063695/job/158280650538)
passed 19 systems. [Vercel](https://vercel.com/pauls-projects-2016aa54/dndnext/7MQNLp9P8vs3oUEypU8WfGd74LSv)
reported successful automatic deployment. Reversing the six-path diff in an
isolated index reproduced the exact first-parent tree.

Both heads carry the same two mode 100644 files. Count each contribution once.
The historical inventory and preservation manifests below remain unchanged.

| Source | Commit |
| --- | --- |
| #309 | `a24006624380570bd693a768e97a0c689f1d42b5` |
| #312 | `26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254` |

| Shared file | Git blob |
| --- | --- |
| scripts/lib/eldritchBlastSignedInAssertions.mjs | `ac8243452d2d880f4274744316d81ee7beaa4034` |
| scripts/validate_eldritch_blast_signed_in_assertions.mjs | `e107a6dbfb53bb32923b0bc84255e2683d95b380` |

The two-file preview on main `39b39adfb34ac0aa530f6e2a828fd6256acdc1e8`
reproduced tree `77f23183a7fc9ad10adfa4576d7826f449deff1b` before CI and documentation.
The validator checks synthetic before/after records. Live RPC authorization,
signed reads, concurrent casting, damage resolution and rollback remain separate
gates. Hold #309 planner and executor integration and #312 P2 shadow work,
delegated control and encounter permissions. Neither draft is retired.

## P2 Fire Bolt preview

Source is #312 at `26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254`. Only the first
two original files below belong in the next package.

| Path | Git blob | Disposition |
| --- | --- | --- |
| scripts/fixtures/fire_bolt_p2_shadow_cases.mjs | 001ade5cab8248c5c63aac58371d17ada1096116 | Exact synthetic inputs |
| scripts/validate_spell_recipe_p2_fire_bolt_shadow.mjs | 16e1c9344f61823dadf73164f4aca67a07f670f9 | Exact validator |
| scripts/validate_spell_recipe_p2_shadow_contracts.mjs | 118b80aa27e1d1fb8a94f99a8a0bfdddda5d93b3 | Hold original intact |

On ea05a235 the two files produce tree `279f472d396bf6e709d7d2d9d2c2f96e8d915ce8`.
The proposed read-only preservation workflow step and eight path filters
produce tree `783094d78f6bdb79f41eb13b5f38d8810f6ce1c9` before handoff docs.
Run `node scripts/validate_spell_recipe_p2_fire_bolt_shadow.mjs`. Existing
P1 examples and preflight/validation modules are identical to #312. The
validator reads combat.js and the 20260729_04 guiding bolt and 20260730_01
legacy hardening SQL as text. No UI import, SQL execution, authorization,
network client, credentials, RNG or resource writes are required.

Isolated source and main runs passed 12 level and 10 controlled attack cases.
Preserve four multiclass tier and three attack damage divergences between
character-level expectations and class-level SQL projection. No rules change.
The broader seven-route validator passed on original inputs. Main passed the
seven static checks then failed at line 48 on the absent EB staging flag.
The EB candidate RPC route and 20261029 atomic and 20261030 bridge SQL
candidates are held. Do not add those dependencies or remove the assertions.
Keep that test on its historical tree pending coordinated EB review. These
source checks do not prove server permissions, replay or signed casts.


> **2026-11-09 original PR integration continuation — I1-G:** The 20 dossiers below correspond to **20 original PR heads**, not newer source-only research. Retain distinct drafts #349 original 31-trigger ledger, #350 signed old Story nonce failure, #351 corrective nonce, #352 signed Stage4, #353 signed Wizard, and [#354 signed original Battle Master I1-F](https://github.com/bob8675309/DNDNEXT/pull/354). #354 source-tested head `95d7c97da8062b933ef77bc9d06fe9e69935a695` passed I1F-01–10 and old I1C–E in [run 42762833077](https://github.com/bob8675309/DNDNEXT/actions/runs/42762833077), but full 31-trigger/true catalogs/browser/backup is OPEN. Historical 17 Forge DDLS staged across separate files/14 unstaged, six additional source-tested, two world-map protected, six other non-map missing. [ACTIVE_WORK I1-G](../ACTIVE_WORK.md) next original Warlock paired safeguards and real signed child/grant checks. [I0–I6](../PR_INTEGRATION_PRIORITIZED_PHASED_PLAN_2026-11-09.md) holds #325 LAST, paid OFF; no original PR closure, production SQL or main merge.


**Owner-locked November 9, 2026.** Current documentation-only draft, not a merge, production migration, or release authorization. Every dossier is sourced from the exact original PR head and its immediate-base PR Files API; it lists *every changed file*, Git blob SHA, feature/test contents, cross-system links, unique evidence and blockers. Reverify live heads and checks before copying.

## Approved decisions

- Integrate Spell Engine #309/#312/#347; NPC/familiar/sidekick independent shared control in #312; global security/concurrency #317 and #312; Admin notices/rights #318; NPC Profile/privacy #320–#323/#345; and immutable Forge/original source tests #324/#328–#335.
- Integrate #325 developer-agent research **last in I6**, not discard it; no paid API calls, model-key setup, or AI activation without separate owner approval.
- Delegation-only NPC tactical spell visibility: **known and currently available only**, in both spell profile RPC v1 and v2. No unprepared/unknown/GM secrets or other source permissions.
- Centered NPC Profile design is retained, **world-map backdrop/visual behavior must be reviewed before actual production approval**.
- Owner policies TC1 one active encounter/character; R1 fail-closed unverifiable replay; R2 current-authority recheck for cached results; concealment wording Unknown Events; no GM approval for player creation, informational Admin notice; creator-only private Story with active edit/GM and separate GM Secret.

## All 20 open PRs — independent detailed dossiers

| PR | Document | PR-scoped changed files | Distinct contribution | Owner disposition |
| --- | --- | ---: | --- | --- |
| [#309](https://github.com/bob8675309/DNDNEXT/pull/309) | [PR-309.md](PR-309.md) | 47 | Spell P1 and Eldritch Blast | INTEGRATE |
| [#312](https://github.com/bob8675309/DNDNEXT/pull/312) | [PR-312.md](PR-312.md) | 65 | Spell P2, shared NPC controllers, replay, known/ready visibility | INTEGRATE |
| [#317](https://github.com/bob8675309/DNDNEXT/pull/317) | [PR-317.md](PR-317.md) | 138 | Cross-command authorization, concurrency and original source regressions | INTEGRATE |
| [#318](https://github.com/bob8675309/DNDNEXT/pull/318) | [PR-318.md](PR-318.md) | 11 | Admin post-create notices and GM right editor | INTEGRATE |
| [#320](https://github.com/bob8675309/DNDNEXT/pull/320) | [PR-320.md](PR-320.md) | 13 | Centered Profile UX (preserve via secure integrated successor) | INTEGRATE / world-map visual review |
| [#321](https://github.com/bob8675309/DNDNEXT/pull/321) | [PR-321.md](PR-321.md) | 10 | Original unsafe baseline and NPC privacy Stages 1-3 | INTEGRATE revised source only |
| [#322](https://github.com/bob8675309/DNDNEXT/pull/322) | [PR-322.md](PR-322.md) | 10 | Safe NPC client and creator Story access | INTEGRATE |
| [#323](https://github.com/bob8675309/DNDNEXT/pull/323) | [PR-323.md](PR-323.md) | 15 | Secure centered Profile reconciliation | INTEGRATE via #345 |
| [#324](https://github.com/bob8675309/DNDNEXT/pull/324) | [PR-324.md](PR-324.md) | 77 | Immutable Forge requests, grants, materials, merchant/inventory proof | INTEGRATE |
| [#325](https://github.com/bob8675309/DNDNEXT/pull/325) | [PR-325.md](PR-325.md) | 27 | Developer AI agent and in-game AI concept | INTEGRATE LAST (I6); paid activation separate |
| [#328](https://github.com/bob8675309/DNDNEXT/pull/328) | [PR-328.md](PR-328.md) | 8 | Deterministic Forge signed seed harness | INTEGRATE |
| [#329](https://github.com/bob8675309/DNDNEXT/pull/329) | [PR-329.md](PR-329.md) | 10 | Original starting-spell deferred validation | INTEGRATE |
| [#330](https://github.com/bob8675309/DNDNEXT/pull/330) | [PR-330.md](PR-330.md) | 10 | XPHB Wizard source-valid spell counts | INTEGRATE |
| [#331](https://github.com/bob8675309/DNDNEXT/pull/331) | [PR-331.md](PR-331.md) | 10 | Nested feature-choice source dependencies | INTEGRATE |
| [#332](https://github.com/bob8675309/DNDNEXT/pull/332) | [PR-332.md](PR-332.md) | 10 | Warlock Invocation child source validation | INTEGRATE |
| [#333](https://github.com/bob8675309/DNDNEXT/pull/333) | [PR-333.md](PR-333.md) | 6 | Warlock source-shaped signed Forge request | INTEGRATE |
| [#334](https://github.com/bob8675309/DNDNEXT/pull/334) | [PR-334.md](PR-334.md) | 8 | Production client choice serializers into signed v3 | INTEGRATE |
| [#335](https://github.com/bob8675309/DNDNEXT/pull/335) | [PR-335.md](PR-335.md) | 7 | Real Chromium option clicks and old owner-CHECK negative | INTEGRATE |
| [#345](https://github.com/bob8675309/DNDNEXT/pull/345) | [PR-345.md](PR-345.md) | 94 | Integrated secure NPC/Forge/Print/inventory & backup candidate | INTEGRATE / coordinated release |
| [#347](https://github.com/bob8675309/DNDNEXT/pull/347) | [PR-347.md](PR-347.md) | 8 | Clean-main non-executing Spell P1 extraction | KEEP / INTEGRATE |

**Source completeness:** 20 full dossiers; **584 changed-file entries across the immediate PR diffs**, including repeat paths across stacked PRs. This is **not 584 distinct files**. Every inspected exact-head check-run had no failures on November 9; this is a dated result, not proof of production release. Original negative-control failures and their corrective tests remain preservation assets.

## Branch relationships and precedence

- Held encounter archive → #309 → #312; #347 is a narrow main-based source-only extraction of only five #309 P1 blobs, not its Eldritch Blast/P2 functionality.
- Old main → #317 (separate security research); old main → #318 (Admin); old main → #325 (optional agent).
- Old main → #320 (centered UX); old main → #321 (original privacy) → #322 (revised story/client) → #323 (combines secure reader with centered UX); current-main-based #345 further integrates newer tests/SQL/Forge/PDF.
- #321 → #324 → #328 → #329 → #330 → #331 → #332 → #333 → #334 → #335. Terminal #335 inherits the **older** #321 Stage3, not #322/#345 revisions; it must not be wholesale merged onto #345.
- Important overlaps: #312 and #318 both change GM access management; #345/#324 both touch Forge nonce/creator but protect **different** contracts; #317 security must precede delegated battle actions and any new executable Spell Engine.

## Rules for preservation and future retirement

1. Compare source blobs, imported helpers, original SQL/fixtures, workflow steps and exact-head results against current main and chosen integrated successors. Mark each item copied unchanged, behaviorally ported, superseded with evidence, or retained as deferred research.
2. Separate original live source, source-only assertion, reduced SQL fixture, real local GoTrue JWT, component browser, full application browser, and actual deployed behavior. Never claim a branch test installs an RPC or verifies source rules.
3. Preserve all positive/negative tests, historic failures, original GM/creator permission design, developer visual controls, 19 deployed XPHB adapters and sensitive spells/items/inventory/merchant-stock/crafting/Storage data.
4. Do not close any original draft just to reduce PR count. PR retirement, main merge, live SQL/grants/Storage mutation, Vercel promotion, paid agent activation and world-map UI release each require explicit owner approval.

**Current execution order:** [PR Integration-First Phased Plan](../PR_INTEGRATION_PRIORITIZED_PHASED_PLAN_2026-11-09.md).