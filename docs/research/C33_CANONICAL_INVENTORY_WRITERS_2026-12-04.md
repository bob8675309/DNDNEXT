# C3.3 canonical Inventory writers and transfer consent

The authorized branch is `agent/c33-canonical-application-integration-20261203`, starting at `fafb6675bcea2f21d9241d520253e4c528426c2c`. Live main was `28b11e4dc13b5fb7a1a257f350b70e87cbb0c73a`. Original Forge research remains `b05e5af6d4baecc423c787de4c6144019c7e69f7`; original C34 accepted source remains `ce2e0cee3b33fa2c665db96b24189debe0d1947b`. PR #379 was open at `c1bdd0a3a2cf42dbac82adf0b32bb59f96a43147`. Its active B12 merchant conflict assignment is independent. PRs #393 and #394 were already on main.

## Application and contract crosswalk

The canonical writer activation requires the current C3.3 disposable Profile flag, the exact loopback Supabase gateway and the additional `NEXT_PUBLIC_C33_INVENTORY_WRITER=disposable` build switch. The Stage 1–3 Privacy and Forge jobs still exercise the existing reader configuration. The Equipment Workbench remains in place. The writer build renders the existing item list in its own section so the original sibling styles do not hide bulk and delete controls. The list stays in its original placement outside writer activation. The Inventory view keys the writer to actor and owner selection. Operations use the signed actor's verified token when dispatching. An obsolete view drops subsequent response state. Read revalidation uses fresh current permission from the backend.

| Existing Inventory caller | Canonical path | Scope and preserved evidence |
|---|---|---|
| Account equip, unequip and slot change | Original equipment fields allowed by P16, with exact item/owner/account and expected slot/state filters | Own account. Zero rows fail rather than updating a replacement item. P16 permits only `is_equipped,equip_slot,updated_at` through the consolidated DML route. Account DML lacks P7's database-wide occupied-slot serialization. |
| NPC equip, unequip and slot change | P6 scoped equipment capability plus P7 signed equipment command | A true NPC and a distinct P7 equipment grant or current manager. A generic inventory, edit, conversion or control grant never supplies equipment authority. P7 retains its lock order, slot enum, occupied-slot and expected-state checks. The Inventory surface additionally requires its existing Stage 4 read gate. |
| Canonical character and merchant equipment | Separate mechanical authority remains held | P7 is scoped to NPC rows. Forge character grants and merchant stock are independent. |
| Direct item deletion | Original Stage 4 DELETE with exact persisted ownership/account tuple and returned-row check | Own account and the current manager path. Ordinary canonical character mint/delete remains held by the source policy. |
| Item assignment | Actual existing `pages/admin.js` caller of unchanged original `AssignItemButton.js` `dc09dc77c66896ed842d240c584225cde26581db` | Original direct manager inserts retain the Stage 4, P16 and P18 gates. The 10F signed and mounted assignment witnesses separately exercise NPC and player receipt, merchant insert and all nine earlier outcomes. No generic character assignment was added. |
| Quantity, metadata and owner updates | Held after P16 | Historical 10D manager metadata was accepted before the P16 column cutout. Post-cutout `UPDATE` admits the three equipment fields only. No new policy or general row-field editor. |
| Transfer targets | P3 safe projection from the signed actor's account | App filters account vs character source and restricts targets to the accepted player/NPC contract. Forge-to-NPC send and accept enforce live P16 companion control/edit on the server. Merchant destinations, hidden or Forge-tagged NPCs, and character-to-player are excluded by their respective source contracts. |
| Single, batch and retry | P8 typed single intent and P14 atomic batch, current receipt and status | Stable request identity is reused after an uncertain result within the mounted view. Original P14 covers stale owner, revocation, concurrent finality, no-change rejection, idempotence, mixed status and complete rollback. The page never falls back to old June/P2/raw ownership writers when these commands fail. |
| NPC consent | P8 manager pending queue and accept/decline, original P6 sender cancel, P14 sender status | The current app displays the scoped NPC queue. Cancellation is single-offer only. P14 reads a redacted parent status while the manager acts on authorized child requests. |
| Existing trade, merchant purchase/wallet and Stock, Town crafting | Held | Existing default client code remains in place. The candidate does not activate trade, wallet reads that can initialize state, merchant checkout, commerce settlements, map/Town or crafting. |

## Source custody and release disposition

The original Stage 4 inventory candidate is blob `4532ddb8db642d0d0ab14646a3e87c034d4134c6`. Its four policies, validated owner CHECK, and C34 role projection run through the original 10D gate. The 10E and 10F runners execute in detached trees at the exact archived commits, including blob preflight and originals' policy and data assertions. P14 batch/status remains blob `2805cd107b3fc1964946e4deaffe1ed03ffcc779`, P8 dispatch `5a19e580f988a4dc3500e9811683c861bb5e0e91`, and P8 GM settlement `37b560b08d3824cee9415456d5229b1d74c98495`. The original historical P17/P19 expected-RED cases and fifth-policy experiment stay in source custody. The newly mounted job supplies only Next shell read compatibility and leaves all four inventory policies intact.

| Original dependency | Git blob at the pinned source |
|---|---|
| P3 target projection | `c7c8153d875db815be686668d2396855fa1d95a7` |
| P7 equipment | `4b8723735bcf9ad57b1c5b88d52ad90c510f0b84` |
| P16 column ACL and consent cutover | `4aafcb071d21573e2f2f193bfa57eca931ca945c` |
| P18 character item creation | `55b2efbf51da14ee3cb39eec03aee498b0e93386` |
| Original signed 10D | `e7d9645f849093754c79277fd6ad9b618305c86f` |
| Original signed 10E | `3e33ac98202d9137274a598104c2a654ab9107f0` |
| Original 10F P14 status runner | `c9bb79869504d499751b4225a7806e1bcb6c4b04` |
| Original 10F P16/P18 joint runner | `d4d9ec8965b74549b64f7c546d94b9702221e677` |

- Already merged source includes the existing legacy Inventory and assignment UI and the #393 and #394 application contributions. It is independently distinct from the held 10D–10F database authority.
- Canonical candidate source adds an actor-bound coordinator to the existing Inventory view. It retains the global Profile host and previously accepted Story command.
- Accepted research covers original Stage 4 ownership, legacy and manager CRUD, P2–P7 equipment and grants, P14 current status, and P16/P18 co-residency with original Forge and assignment. Historical P2/P4 and June client EXECUTE paths stay revoked within the P16 disposable composition only.
- Preserved original source still outside this activation includes full nonmap caller cutover, equipment authority for character-owned gear, item metadata updates after P16, manager mass assignment, queued consent navigation across sessions, existing trade, original commerce/wallet and Town.
- A usable production slice needs the reviewed Stage 1–4 ownership and ACL transition, reviewed P8/P14/P16/P18 and caller ordering, legacy endpoint closure, canonical account/Sheet compatibility and restore rehearsal. The disabled client by itself has no production feature benefit. No merge candidate is opened.

The preserved [source ledger](C33_CANONICAL_CONTRIBUTIONS_2026-12-03.tsv) has an updated disposition for the canonical Inventory page. All 94 contribution rows and both immutable Git references in every row were checked. The actual Inventory page moved from blob `48a4f3ff1a1a127fe8bb95af1f558375a754bef0` to `197ae0b2e0d220c7b0ff21ad05dc09c10267b614`. The existing assignment button has the same blob at the starting and candidate commits.

## Signed Inventory results at `01888b5494ee7a322e3b42e16a580f50c29251ea`

[Inventory job 145282623658](https://github.com/bob8675309/DNDNEXT/actions/runs/47402017869/job/145282623658) passed the exact source gates, the unchanged 10D–10F sequence, the actual Next page and the explicit mounted marker gate. 10D passed all ten ownership, Forge, privilege and rollback witnesses. The 10E source reran P2/P3/P4/P6/P7, including old direct-transfer denial, owner/state checks, occupied and invalid slots, overlapping writes and complete bulk rollback. 10F reran nine original assignment/reward outcomes, two original mounted assignments, original gift cancellation/decline, all eleven P14 outcomes, and five P16/P18 joint results. That chain retained the old expected rejections, status idempotence, concurrent terminal decisions and four-policy check.

| Mounted witness | Observed result |
|---|---|
| ORDINARY | Account equipment round trip and account and merchant delete refreshed the actual visible list and persisted exactly. |
| FORGE | The original Story-wrapped creation RPC materialized starting gear. The browser opened its canonical Profile, dispatched a Forge-owned item to an eligible controlled NPC, observed pending consent, and the independent GM accepted and equipped it through P7. |
| CONSENT | Decline and cancellation reached their original terminal states and preserved the two source rows. |
| BATCH | P14 moved two account-owned items together. A separately authenticated destination browser displayed both. |
| REVOCATION | Inventory visibility without independent P7 authority exposed no equipment control. The active browser's stale P7 request was rejected after same-session revocation and left the item unchanged. |
| ISOLATION | An actual P7 response was held during the browser's actor and owner switch. The committed change applied to its original item, recipient view stayed scoped, and logout evicted inventory. Protected Forge, ownership, currency, stock, progression and reservation rows and all four policies matched. No legacy transfer request or unexpected browser origin was observed. |

The original 10F co-residency witnesses use signed requests and synthetic data. The new browser enters through a temporary fixture sign-in route and then the actual `/inventory` page. Its Forge source is created through the real signed Story RPC with fictional package selections; the separately retained Forge workflow mounts the full Forge and progression form. Local checks passed four command tests, 26 Forge Node tests and 32 Forge Chromium cases. Both temporary source trees, the auth export, synthetic database, containers, volumes and the browser sign-in route were discarded and checked in teardown.

### Retained exact-head gates

The [signed Forge workflow](https://github.com/bob8675309/DNDNEXT/actions/runs/47402018756) passed original J00–J168, all 60 I1C–I1H, LIFE-01–04, MOUNT-01–05, all four changed-intent failures and same-head J168 equivalence. The [retained C3.3 workflow](https://github.com/bob8675309/DNDNEXT/actions/runs/47402017708) passed all 26 signed privacy, 19 mounted and PDF witnesses. Both workflows passed their teardown checks. The accepted original Forge and reader gates use the separate pre-writer fixture, so their results complement the 10D–10F co-resident mounted job.

## Harness evidence

Earlier signed runs verified the original 10D–10F chain while exposing fixture dependencies in the new mount. The P14 source checkout needed the installed lockfile dependencies to be reachable. The mounted PostgreSQL fixture needed the four explicit permission booleans and original T31 public role projection. Next then rendered the account equipment stage and performed signed Inventory and P3 reads successfully. The legacy list remained hidden by the original Equipment Workbench sibling rule. A local Chromium check using the exact stylesheet confirmed that the ordinary list is hidden and the writer-scoped list is visible. The retained Forge harness also now waits for the source Class guide to finish loading and its existing choice validator to report ready, including on draft hydration. No completion or negative assertions were relaxed.

**Next action** is to reconcile merchant purchase, wallet and settlement dependencies against these exact writer gates once Agent A's independent B12 work is available, then sequence the coordinated cutover.
