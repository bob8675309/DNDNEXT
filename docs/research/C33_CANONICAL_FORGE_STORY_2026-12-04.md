# C3.3 canonical Forge private Story

The starting branch was `a576ee885e576d5af08359de4ed0ff322b702fb8`. Live main independently advanced from the supplied `55429e3dba657120c7662bead6d7f8c117daeae5` reference to `28b11e4dc13b5fb7a1a257f350b70e87cbb0c73a` before implementation. GitHub reported original PDF PR #394 merged independently, with source head `dc5c9cdb59eb1aa673cb163099d791ac5db9f559`. This checkpoint is on `agent/c33-canonical-application-integration-20261203`.

## Application and authority

The current Forge drawer, controller, draft, validation, spell projection and source choices assemble the player request. The existing `create_player_character_v3(jsonb,jsonb,jsonb)` remains the default caller. The established `NEXT_PUBLIC_C33_PROFILE_CANDIDATE=disposable` plus exact loopback gateway `http://127.0.0.1:54321` selects `create_player_character_with_private_backstory_v1(jsonb,jsonb,jsonb,text)`. It sends the creator's Story as its own argument with `p_payload.secret` explicitly null. Existing NPC and GM creation still uses `create_character_v1`; its Secret field and normal GM handling are unchanged. The accepted footer pointer behavior avoids shifting Continue mid-click when completed details are open. The regular app enters player Forge through `PlayerCharacterProfilePanelUnified` and `PlayerCharacterCreatorV2`. The deprecated `PlayerCharacterForgeView` compatibility shim and the NPC `NewNpcModal` wrapper still call the same component with their original modes.

The Stage 3 creator trigger, current edit authority, creator-private row policy and same-transaction Story write are the original implementations. The request UUID is still allocated and reused by the existing Forge draft controller. Original #324's reservation and protected v2/v3 wrappers remain authoritative. The accepted I1C SQL pins an opaque complete-intent digest through that reservation and leaves later authorized Story edits intact on replay. The new client does not store a separate Story hash. The reader uses the existing Profile, canonical Sheet and CreatorBackstoryPanel. Private Story is excluded from the character DTO, Sheet payload, editor narrative, GM Secret and printable profile input.

## Source custody

The public research tree is pinned at `b05e5af6d4baecc423c787de4c6144019c7e69f7`. The #324 reservation candidate is blob `99bceee24c1718570237e70a65fe3172f4c9fbc9`; the I1C wrapper is `91f5fb918bf205f2d4462e2ff0089f656601328e`. Stage 3 and signed fixture joins retain their source preflights and installed function fingerprints. The source preparation script checks nine exact source blobs, including the original three-component Story diff `b07ce64f5c552344eca3084cb9b9008515e48512`, and retains the combined runner at `7efa461e82bc1f9ca5f933c4b17bee7e18d09c4c` in the disposable tree for the unchanged audit. The separately named runner copy changes only the checked loopback gateway port. The mounted adapter replaces the historical browser bootstrap with Next.js while keeping the original Forge traversal, assertions, v5 wire checks and J168 receipt producer.

The [94-row ledger](C33_CANONICAL_CONTRIBUTIONS_2026-12-03.tsv) records new dispositions for the three reconciled #345 components. All 188 original and canonical custody references resolved to their recorded Git blobs. The historical #345 component copies remain in their public original and archive commits. The three changed runtime files were patched from the existing #393-based application. The successor adds the private Story routing and field and preserves that base's mechanical corrections.

| Canonical destination | Base blob | Successor blob |
|---|---|---|
| `components/NewNpcModalV3.js` | `8ee2f30ed5ad98c33bacab5b6c2f22a422cc48c1` | `206ba1ffd5b61336e4870f1f3131caab559b2888` |
| `components/NewNpcModalV3Refined.js` | `1772c63392532cfde5661d5d7c5a95352bff25e6` | `9536bbb5aa698229488b886f6d0020fb2eb800f8` |
| `components/NpcForgeStepContent.js` | `c4899549592e898ebbf5f07a9627c9378afec446` | `ae2d2bc9f23c56ac6c34897a66e105dac7d8c05b` |
| `utils/c33ProfileCandidate.js` | `d21abbd4333b5a31cb0268666cd2753c8648b594` | `4c152ab4ab295177b30821b8813021dec0b0ad50` |

## Evidence and limits

The original J lane executes original signed immutable creation J00–J168 including the previous negative controls. The candidate lane runs source-pinned I1C–I1H, signed Story and v5 lifecycle, and the mounted starting-level-two Warlock scenarios. The Next route uses a hydrated fictional Forge draft, synthetic preferred catalog entries, actual GoTrue password sign-in, seeded XP and review sessions, real PostgREST and disposable PostgreSQL 17. It mounts the current checked-in Forge, progression and Profile components. The role and clue getters are extracted from the previously signed C3.3 fixture and run against the original Forge schema and existing synthetic role selection. The account panel reads a signed projection of the disposable locations table with only `id,name` granted. The route blocks shell telemetry and known CDN Bootstrap assets before network access. Character requests use the genuine local database. It is a temporary component host, so normal application entry navigation is not promoted to acceptance.

The four changed-intent cases replay an actual browser request with one mechanical change and compare reservation, character, Story, Sheet, grants, spells, progression, inventory, currency, account mirror and stock. The original signed suite owns the creation failure, authorization, concurrency and edited-Story replay assertions. Cross-lane equivalence compares same-head starting-level-two signed and mounted receipts.

Local verification ran the six-file Node command used in the Forge core workflow (26 passing), Chromium ability/progression (32 passing), J169 on the isolated browser choice surface, the immutable creation static validator and the archived tranche-two source verifier. On the managed cloud Docker 29.9.2 and Supabase CLI 2.120.0 were available. The unchanged command `supabase start -x realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor` exited 1 with `HealthCheckTimeoutError: supabase_auth_c33-forge-story-cloud-probe container is not ready: unhealthy`. Explicit `supabase stop --no-backup --project-id c33-forge-story-cloud-probe` and Docker queries confirmed removal of the scratch project and absence of retained containers or volumes. GitHub Actions is the signed authority.

The first mounted attempt sent the actual Story RPC and passed the original J lane. Its isolation assertion exposed unrelated Next shell dependencies: two 404 telemetry calls and a 400 from the account shell's location-name read. The successor blocks the telemetry request before transmission and supplies a schema-correct, read-only signed location projection. The original no-failed-reads check continues to cover all character and authorization traffic. [Initial signed attempt](https://github.com/bob8675309/DNDNEXT/actions/runs/47392055290)

## Signed execution at `f2c27bacb72aa17fe774c785673d46d2a6693bb5`

| Gate | Observed result |
|---|---|
| Original immutable creation | 169/169 unique ordered J00–J168 outcomes, original J79B and J166 rollback, the separate J156/J157 rejections and all three seeded cases. [Original signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47392704479/job/145250035863) |
| Original Story and Forge authorities | All 60 I1C–I1H markers passed. I1C-03 rejected changed-only Story with SQLSTATE 22023, and I1G-14 retained the expected missing-acquisition-trigger rollback. I1C retained exact retry, post-edit retry, actor and reserved-field checks, direct-vs-wrapped replay, concurrent same/conflicting intent and blank/absent/overlength handling. [Canonical signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47392704479/job/145250035243) |
| Canonical Next lifecycle | MOUNT-01–05 and LIFE-01–04 passed. Chromium created a source-qualified character, visited the authorized Profile and Sheet with Story confined to its private editor, earned Magic Initiate and Skilled through real v5 on the created ID, spent the limited-use assignment, and replaced Magic Initiate with Armor of Shadows through v5. The gate required all four distinct changed-intent rejections with rollback and no unexpected browser traffic or v4/v3 advancement. [Canonical signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47392704479/job/145250035243) |
| Starting-level-two Warlock | STORY-J168-01–03 passed and the same-head comparison passed STORY-J168-04, with the original child-choice negatives and identical three slot choices and five class spell assignments. [Equivalence job](https://github.com/bob8675309/DNDNEXT/actions/runs/47392704479/job/145252246338) |
| Retained C3.3 regressions | All 26 original signed privacy witnesses and 19 mounted browser witnesses, original PDF and browser isolation passed. [C3.3 run](https://github.com/bob8675309/DNDNEXT/actions/runs/47392704427) |
| Teardown | Both Forge signed jobs and the retained C3.3 job passed their explicit checks for removal of their temporary routes, source trees where applicable, containers and volumes. [Forge run](https://github.com/bob8675309/DNDNEXT/actions/runs/47392704479) · [C3.3 signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47392704427/job/145250035638) |

Installed signed fingerprints reported by the lifecycle were v5 `02d74b973a763c53c595be20e35e512f`, Story function `6e39477f971c9d40c6726c9f4dbc456e`, feat materializer `c27c4181a51cfd018bbb8244e9931550` and deferred validator `eb612ad057fb35d55d458377c9b2cd4a`. These are function definition fingerprints.

## Remaining release sequence

1. Integrate the original Inventory writer and consent paths with the checked-in Inventory boundary and reconcile Stage 4 direct DML, equipment and transfer gates.
2. Pair original merchant purchase, wallet and settlement with those Inventory ownership guarantees and the held #379 controls.
3. Complete account mirrors and canonical Sheet authority and consumer reconciliation.
4. Obtain separate review for protected World Map and Town consumers.
5. Coordinate original Stage 1–4 SQL permissions, readers, writers and UI activation as one reviewed cutover, with explicit fail-closed legacy fallback checks.
6. Rehearse database and Storage restore independently before release authorization.

The smallest reviewable change is the gated player Story client and the source-pinned acceptance fixture. Public activation remains coupled to Stage 3 creator attribution and the reviewed Stage 1–4 dependency sequence. No hosted validation follows from this disposable evidence.

**Next action** is a bounded signed reconciliation of the canonical Inventory writer and original transfer-consent contract before any activation.
