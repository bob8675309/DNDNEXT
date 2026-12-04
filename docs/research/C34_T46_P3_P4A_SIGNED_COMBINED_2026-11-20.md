# C34 T46-P3-P4A — Combined signed real NPC manager, held #345 Profile, Print, Intel and merchant return

**2026-11-20 America/Chicago. Signed disposable integration ACCEPTED for the enumerated P4A test cases. Production HOLD.**

[Draft PR #379](https://github.com/bob8675309/DNDNEXT/pull/379) on `research/c34-clean-main-privacy-forge-joint-source-20261112`. Executable P4A commit **`1e8968d597d210f16882b74b1fd77b082fd13c46`**, [GitHub Actions run #44796089920](https://github.com/bob8675309/DNDNEXT/actions/runs/44796089920), job `136495875700`, **SUCCESS**. This result is specific to the exact executable commit, not automatically to later documentation-only commits. `main` remains `bb3939eeb9a38cf416996a1dca3b196b156b2915` at the post-run check.

## What ran (no application source committed)

The P4A signed runner mounts the **actual current `pages/npcs.js`** in a temporary Next Pages Router route. In a disposable Next/Chromium and **PostgreSQL 17 + GoTrue/PostgREST** environment, it installs the original held #345 **Stage 1→2→3 SQL bytes** and the separately validated T46 player-scoped discovery and manager roster/authority/GM-alias functions. It temporarily composes:

- P3-P3B's exact-original current-manager overlay: signed server-assembled NPC/merchant roster, on-demand per-selected-character Sheet with signed authorization before and after the fetch, no all-Sheet preload, server-derived `admin/gm/dm` identity and focus/12-second actor/grant scrub.
- Byte-exact held #345 `NpcPanel.js` and `CreatorBackstoryPanel.js` as source-preserved input to an opt-in research compositor. The Profile keeps the original GM Dossier vs player public projection and Profile-first selection. On the **Profile** view only, the unmounted-original `DiscoveredProgressionIntel.jsx` is displayed using its existing per-user server projection and the separately GM-published Stage3 clue (not source GM Secret).
- The **same** double server/actor revalidation PDF-onClick candidate in **both** real `CharacterSheetPanel` consumers: manager Sheet and held #345 Profile Sheet. Authorization occurs before creating a printable model and again before exposing PDF Blob bytes. The research candidate handles expected denials as normal UI without producing a new PDF.
- The current manager's previous private-Sheet-error-only state gains a public **Open public Profile** route without granting `can_edit`; the merchant's manager shortcut is **Profile-first**. Original `MerchantPanel` accepts an `onBackToProfile` callback but did not display it; the **CI-only** candidate exposes the existing callback as **Return to Profile** without removing stock/action code.

The runner verifies exact original Git blobs **before** transformations and restores all modified temporary checkout files in `finally`: `pages/npcs.js`, `components/NpcPanel.js`, `components/CharacterSheetPanel.js`, `components/MerchantPanel.js`; removes the temporary `components/CreatorBackstoryPanel.js` and test Next route. The original `MapPageClient.js` never changes.

## Original and signed positive/negative evidence

| Gate | Actual signed P4A outcome |
|---|---|
| GM real manager PDF | **PASS**: clicks actual Sheet Print, captures original pdf-lib Blob and Chromium popup, validates `%PDF-`, exactly 3 pages, correct signed character title |
| GM held #345 Profile PDF | **PASS**: opens actual NPC Profile from manager, clicks original Profile's `Sheet & Rolls`, captures and validates another independent 3-page PDF with current actor |
| GM role demotion, same JWT | **PASS**: NEW PDF denied even with stale Sheet still mounted; focus-triggered manager check clears GM secrets/hidden roster/private Sheet/Print without page reload or remount |
| Narrow editor grant and revocation | **PASS**: authorized editor can print original PDF; same-JWT `can_edit=false` rejects NEW PDF; focus removes cached Sheet and Print. `can_edit` never promotes user to GM dossier |
| Public class-only disclosure | **PASS**: outsider opens actual player-safe Profile via denial fallback; sees only GM-adjudicated **Fighter** class and independent GM-published safe clue, not level, XP, private Sheet, private Story or level event |
| Merchant navigation | **PASS**: actual merchant roster → held NPC Profile → Talk's **Let me browse your wares** → real merchant Shop → **Return to Profile**, with no prior NPC GM secret retained. **No stock purchase or inventory transfer verified.** |
| Signed viewer switch | **PASS**: another player receives `t46-undiscovered` for unrevealed class but the same public clue, without inheriting the first viewer's discovered Fighter class |
| Invariants | **PASS**: canonical Sheet + progression fingerprints unchanged, no protected map trigger introduced, no unexpected runtime page errors or unapproved off-loopback browser requests, exact original source restored in CI |

The prior original RED for unauthorized raw Sheets and same-JWT export (#44673071627, #44673900655) and separately signed P3-P2 Print and P3-P3 server/manager studies remain preserved. They are **not** superseded or deleted.

## Failed original P4A attempts — retain, do not silently claim green

The following runs failed at distinct **test control/fixture** boundaries; source-original privacy checks were not weakened: [#44793160678](https://github.com/bob8675309/DNDNEXT/actions/runs/44793160678) (unscoped Profile heading selector), [#44793835321](https://github.com/bob8675309/DNDNEXT/actions/runs/44793835321) (actual NPC vs persistent hidden Forge shell shared class), [#44794291945](https://github.com/bob8675309/DNDNEXT/actions/runs/44794291945) (Profile Print readiness mistakenly inferred from manager Print), [#44794855452](https://github.com/bob8675309/DNDNEXT/actions/runs/44794855452) (merchant return/intel assertion), [#44795388765](https://github.com/bob8675309/DNDNEXT/actions/runs/44795388765) (merchant Profile reappearance assertion). Later test-only changes scoped the actual NPC modal, awaited the exact Profile Print control, removed disposable Next development portal interference, and checked merchant Profile reentry by its native content. Only **#44796089920 on `1e8968d597d210f16882b74b1fd77b082fd13c46`** is the full P4A **SUCCESS**.

## Exact original source custody

| Original path | Git blob (unchanged on current research branch) |
|---|---|
| `pages/npcs.js` | `7fc00b9b3ace6233d1648a3d017f8a05e072d722` |
| `components/NpcPanel.js` | `e4cde1ae8bf8d9bb7b03fdf855cdb0ef9e6cb1db` |
| `components/CharacterSheetPanel.js` | `cb3511bf25a97be3a07c6e5d93ee62bb16570327` |
| `components/MerchantPanel.js` | `22e4d0810603bc0322904573cb5fe0c14bad1f88` |
| Protected `components/MapPageClient.js` | `61f8738da2ca3d8635b5a413bfdc18c094228a0a` |
| Held original #345 `NpcPanel.js` (test-only fixture) | `606db96649dcdf6646afbd4d24f67a6fc54426eb` |
| Held original #345 `CreatorBackstoryPanel.js` (test-only fixture) | `23b0e86aab7a80b7243365ba107c1d37a5ec5812` |

P4A research paths only: `scripts/integration/c34/candidates/t46_p3_p4a_composed_overlays.mjs`, `scripts/integration/c34/test_t46_p3_p4a_real_manager_profile_print_intel_signed.mjs`, `.github/workflows/validate-c34-t46-p3-p4a_combined-npc-profile-print-browser.yml`, and this document / branch handoff. No live client import or game-route feature flag changed.

## Still NOT approved or demonstrated

- The **real town** `pages/town/[id].js` remains on its existing default-off T28/T33 research flags; the active town merchant/profile panel and shopper identity/ACL require signed source-exact browser parity. No protected `MapPageClient.js` or either protected world-map Forge trigger may be changed without separate owner discussion.
- P4A tested a **bounded NPC/merchant fixture**, not full original manager feature equivalence: creation/delete, GM narrative and personal creator Story editing, hidden inventory, merchant stock/buy/return, notes, equipment, portraits, sprites, locations, route controls, sheet mutations, all class/features/spells/account tabs, multi-controller and all race/permission permutations remain separate gates.
- Existing official PDF downloads cannot be revoked. The manager checks grant on focus and at 12-second intervals, **not instant server-push**; an open private DOM can remain visible before it revalidates. The fresh Print action prevents NEW export during that window in tested cases. Other print/export pathways must be audited.
- The current public T46 GM adjudication RPC accepts `dialogue` and `ability_check` metadata from a signed GM only; it **does not prove** an actual rolled check or trusted game event, and no automatic dialogue publisher has been activated.
- Supabase source-schema/ACL/role dependency drift against hosted PG17 has not been accepted. The candidate uses existing scratch source constructs, including `auth.role()`, which require current API/security review before any production migration.
- **Hard HOLD:** original `players.sheet` writer ledger **22/34 unresolved**, **29/31** nonmap Forge trigger coverage plus **two separately protected world-map triggers**, independent encrypted PG17 restore and **all 340 Storage object bytes** verified, full original PR/consumer parity/rollback, and explicit owner GO/NO-GO. No hosted SQL/RLS/Storage change, production deployment, main merge, original PR closure, paid agent activation or paused automation restart.

## ONE NEXT T46-P3-P4B

Signed disposable **town/merchant/creator and source-complete consumer parity**, preserving unchanged original T28/T33 defaults. Compare current `pages/town/[id].js` actual NPC/shop entrypoints and held original #345 Profile/Creator source, scoped nonmap-only permissions and role revocation (including `admin/gm/dm`), source-qualified GM Story and curated clue, merchant stock/buy/back, inventory-only and delegated control restrictions, and trusted GM adjudicated roll/dialogue origin. Test full original NPC editor/Sheet/saving, class/features/spells and browser/Print negatives; then propose atomic reviewed migration+rollback **only after all release gates**, never silently cut over production.

## Manager delete source preservation

The original preflight `d93f72405f53537715b5e714fea695545537dc5b`, historical P4A executable `1e8968d597d210f16882b74b1fd77b082fd13c46` and #379 parent `26aec9cd30dd880ab72f3479e06deeca10ad71f3` share manager blob `7fc00b9b3ace6233d1648a3d017f8a05e072d722` at `pages/npcs.js`. The existing P3-P0 static test already enforces this identity.

The original selected Sheet passes its character ID to `handleDeleteNpc`. The handler exits on a missing ID or failed client capability check, offers browser confirmation, and calls `delete_character_v1` only after confirmation. On an RPC error it reports the error and returns before clearing state. On success it clears the selection, Sheet, detail drafts, notes and equipped rows, then reloads NPCs, merchants, merchant profiles and locations. Preserve both the error and success transitions in future manager compositions.

P4A covers merchant return to Profile and authenticated Sheet/Print. The later B12 stock and reroll receipts and B14-P4 inventory acceptance cover separate operations. The matching base manager blob establishes original delete source custody. Candidate parity still needs source review of the temporary manager overlays and separate confirmation, failure and success cases in a disposable browser. The client capability check alone supplies no evidence about the RPC's server authorization.

### P4A delete overlay source comparison

The two overlay modules match their bytes at P4A executable `1e8968d597d210f16882b74b1fd77b082fd13c46`. Running the manager transforms in the historical runner's order in memory preserved the entire original delete handler and selected-character callback at both stages. The guarded Sheet transform also preserved the original `onDelete` default, edit-mode condition and click binding. The static source gate now checks these comparisons against the pinned original files.

This proves source retention of the handler, conditional branches and UI wiring. Changes to enclosing capabilities or called helpers may affect behavior. Confirmation cancellation, server denial, and authorized success with state refresh still require disposable runtime evidence.

### Selection reset after delete

The source gate compares the full `selectCharacterKey` callback after each P4A manager transform. The secure transform deliberately forces `hasCachedSheet` to false. The rest of the callback is identical, including the same-key early return, the Sheet, equipment and notes request invalidation, and the clearing of the draft, edit state, equipment, notes and last roll. With a previously selected character, the delete handler's `selectCharacterKey(null)` call clears the selection and makes the loading expression false in both versions. This test checks the transformed source in memory. The roster reload and a signed delete with in-flight requests remain separate verification gaps.

### Default selection during the post-delete reload

The default-selection effect is byte-identical before and after both manager transforms. After the delete handler clears selection, a render with a nonempty roster can choose an existing URL `focus` match or the first merged roster row. An empty roster leaves selection unset. The replacement row need not be the same in the two versions because the overlay reloads NPCs and merchants together from its role-scoped projection, whereas the original uses separate loaders.

The effect has no reload-completion guard. A render before the updated roster arrives can still see pre-reload rows, potentially including the deleted row. This is a source-derived timing possibility. The static comparison does not establish whether the browser selects that row or how a fresh roster response affects it. A disposable browser case should delay the roster reply after success and observe both selection and pending Sheet state.

### Selection when the refreshed roster omits the deleted row

At #379 parent `5214be717444e7464a75ccb42b68796799eb3ace`, the original and P4A manager loaders replace roster data without clearing the selected key on a successful response. If the default effect reselected the deleted row before that response, the refreshed roster makes the derived `selected` value null and the details effect clears both detail states. The stale `selectedKey` can still remain set, so the existing default-selection effect returns before it can choose a surviving row.

The research overlay separately clears its manager state when actor or capability revalidation fails or changes. The successful roster response itself does not call that reset. The source trace therefore establishes a conditional gap between clearing the derived row and clearing its key. It does not establish the actual browser render order, the authority RPC response for a missing character, or how long the stale key could persist.

A bounded disposable test can hold the refreshed roster response after a successful delete with the deleted row as the original URL focus, then release a roster containing only a surviving row and check the key, details and private Sheet state independently.

### Delayed-roster fixture

The source suite now executes the transformed manager's selection memo and default effect with synthetic rows. The fixture supplies an old roster at the first render after the delete clears the key. The original URL focus restores that key. After the synthetic roster response omits the row, the memo returns null while the key stays set. An independent check runs the actual Sheet request guard and confirms that the earlier request generation is stale even when its key matches again.

The fixture imposes the render order and request generations. It does not mount React, execute the delete RPC or evaluate the authorization outcome and Sheet state for a new request started after reselection.

### New Sheet request after reselection

A separate in-memory test executes the transformed Sheet loader for the stale key with a new request generation, a synthetic positive initial capability response and an empty Sheet read. The new request leaves the key intact, clears Sheet and draft content, exits edit and loading state, and records the missing-Sheet error. It stops before the second authority lookup. This test fixes the response sequence locally. Signed missing-character authority behavior and browser timing remain open.

The same fixture now covers an initial capability response with `can_edit: false`. It records entry into the table API separately from query execution, and the denial case reaches neither. It clears the Sheet and draft, exits edit and loading states, and reports the authorization error while preserving the stale key. The authorized empty-read case remains covered separately.

The fixture also covers a grant that changes between the initial check and final revalidation. It returns a synthetic Sheet between two authority replies, first allowing edit and then denying it. The expected trace includes both checks and the read, with no publication to permissions, Sheet or draft state. After denial the loader reports expired authorization and exits loading. The mock verifies loader behavior under a prescribed reply sequence. Signed RPC behavior and React scheduling remain separate gaps.

The matching positive control uses the same synthetic Sheet, grants edit access in both checks and returns the same actor at both identity reads. The call trace places permission, Sheet and draft publication after the second grant. The loader returns the response and publishes independent Sheet and draft copies, exits loading, and leaves the error clear. This establishes the positive branch of the in-memory loader fixture.

The actor-switch control uses the same synthetic Sheet and two positive grants as the positive control, with distinct actors returned before and after the read. Both authority checks complete, then the loader reports expired authorization and clears its local Sheet state without publishing permissions, Sheet or draft data. This checks the loader's identity comparison under synthetic replies. Actual Auth transitions and browser or signed RPC behavior remain unverified by the fixture.

A two-request fixture holds both synthetic reads, then releases the older one with an error while the newer selection is loading. The older catch and cleanup leave every tracked field intact. The newer request then succeeds and publishes its Sheet. The test controls the reply order in memory, without exercising React scheduling or signed RPCs.

A second case completes the newer synthetic read first and confirms its Sheet and draft publication. The older read then completes with a different Sheet and positive authority responses. The older loader returns null and the complete tracked state remains equal to the snapshot after the newer publication. The controlled reply order tests the in-memory loader. Signed browser behavior remains open.

The overlap fixture also runs two reads for the same character key and actor. Both receive positive authority responses. After the newer request publishes, the older response cannot replace the Sheet or draft even though the active key still matches. This isolates the request generation check in the in-memory loader.

### Signed browser case for a same-character reload

The existing signed runner can exercise the overlap within its initial GM session, before the first manager Print assertion. The mounted roster button calls `retrySelectedSheet` when its row is already active and the Sheet is loading. Clicking the active row after loading completes takes the selection path and does not provide the required retry. The retry clears the selected cache entry, increments the request generation and advances the reload token that drives the existing Sheet effect.

1. Before GM login, register a page route matching only GETs to the disposable PostgREST Sheet endpoint whose `character_id` equality filter names the fixture NPC. Let all other traffic use the existing routes and origin allowlist. Fetch the first matching response from the permitted local origin and hold delivery after checking that it is successful. Keep the signed response body intact.
2. Wait for the active NPC row while the first response is still held. Click that row, wait for the second matching GET and let its real response complete. Assert that the row is still active and the existing private Sheet marker and enabled Print control are visible.
3. Release the first response. Require evidence that the older loader has settled before repeating the assertions. Because both responses can contain identical data, visibility alone cannot prove that the stale result was rejected. A temporary probe on the transformed loader can record each request generation and whether it reaches the Sheet publication setter. Require two settled generations and publication only from the newer one.
4. Release any held route in a nested cleanup block and remove the narrow route. Reuse the runner's existing teardown and source restoration. Keep the existing GM, role-revocation, Profile and PDF assertions in the same workflow.

This is a fixture design based on the current manager and P4A runner. The signed browser case and its test-only observation point have yet to be implemented or run.

The signed runner now includes this case. The temporary manager records start, publication and settlement by key and generation. The runner holds the first successful fixture Sheet response from the local origin and releases it after the retry publishes. Existing teardown restores the original manager bytes. The signed case is pending exact-head CI.

### Signed same-character reload receipt

[Push run 47025013788, job 143975659833](https://github.com/bob8675309/DNDNEXT/actions/runs/47025013788/job/143975659833) succeeded at executable HEAD `21faf3ee84273d6ee5414b534904df15bc9b2248`. Decoded job output emitted the standalone `PASS T46-P3-P4A-SAME-CHARACTER-RELOAD: only the newer Sheet request published` at `2026-12-03T03:08:12.9414499Z`. The combined GM marker followed at `03:08:23.5576846Z`; the disposable cleanup step succeeded and emitted `Stopped supabase local development setup.` at `03:08:39.6109071Z`.

This establishes the same-character retry in the signed disposable browser with the first response held while the retry publishes. It leaves the separate post-delete roster race and production release open. The exact executable HEAD also had four other successful workflows. Two auxiliary pull-request-target workflows, handoff continuity (47025019432) and full source inheritance (47025017644), reported startup failure. Their cause has not been determined.

### Auxiliary workflow startup evidence

GitHub recorded both auxiliary failures at executable HEAD `21faf3ee84273d6ee5414b534904df15bc9b2248` on the first `pull_request_target` attempt. The Actions jobs endpoints returned zero jobs and the corresponding check suites returned zero check runs, leaving no test output or check annotation to explain startup. Both base-branch workflow definitions subscribe to this event. The same pair recurred with zero jobs at docs-only HEAD `c406bcf0431d9e0475e1477752bb9be0a880be84`, where the independent push-triggered docs and preservation workflows succeeded. [Handoff continuity](https://github.com/bob8675309/DNDNEXT/actions/runs/47025019432) · [Source inheritance](https://github.com/bob8675309/DNDNEXT/actions/runs/47025017644)

GitHub also reported draft #379 as nonmergeable with state `dirty` during the inspection. That observation does not identify the startup failure's cause. The evidence establishes that these auxiliary runs stopped before any job was created. The successful signed P4A push receipt remains a separate result. No retry or workflow change was made.

### Disposable post-delete fixture scope

The existing runner compares canonical Sheet and progression snapshots for every ID in its shared fixture at the end. A successful delete must therefore use a separate synthetic NPC outside that snapshot set, and it must leave the existing Arcane Scholar and merchant available as controls. The manager exposes Delete from the actual Sheet in edit mode. The checked-in delete function in `sql/20260617_02_npc_forge_foundation_v1.sql` requires its character-admin helper and includes inventory and location-roster cleanup. The current signed workflow's explicit install list does not name that foundation file. Before any signed delete, verify the function and its dependencies in the disposable fixture only. Preserve the original function and use a separately authorized synthetic actor whose role satisfies its server check.

The bounded browser case should preserve all current PDF, actor-switch and canonical snapshot assertions. Open the disposable target with URL focus, enter Sheet edit mode and confirm the UI delete. Hold delivery of the first post-delete roster response until the manager has handled delete success. Record only the selection key, whether details or Sheet state is populated, and request generations. Release the real roster response after verifying it excludes the target. Observe stale selection and private Sheet state independently, then select the surviving control and require normal Sheet loading. Cleanup must release any held response and preserve the runner's original-file restoration checks.

A browser case using a stubbed delete response could establish the UI ordering separately if the original server dependency is missing. Such a result would leave signed delete authorization and database effects open. This scope review did not execute deletion or alter the signed fixture.

### Delete RPC fixture dependency trace

At `584c021949ecbc4fd4f50a4d5b15440ac0072df0` the five explicit P4A `psql -f` inputs reach eight distinct SQL files through three literal includes. The checked-in setup defines the location-roster ID helper in `forge_creation_replay_local_auth_pr351_pg17.sql` and the character-admin helper in `c33_forge_privacy_original_policy_join_pg17.sql`, after the earlier fixture helper. The runner then installs its role predicate and manager roster contract. Neither the eight-file include graph nor the runner's explicit installs defines `public.delete_character_v1(uuid)`. Its checked-in definition remains in `sql/20260617_02_npc_forge_foundation_v1.sql`.

This is an installation-source trace. Availability, schema compatibility, and actor authorization remain unverified at runtime. Keep the existing signed P4A result scoped to its exercised paths. The next bounded signed step is a disposable catalog prerequisite check for the delete RPC and helpers before selecting between an isolated original-source install and a browser-only fixture.

The guarded disposable runner now records a read-only catalog observation after installing its manager contract. The `T46-P3-P4A-DELETE-CATALOG` line contains only presence booleans for the delete RPC and its two helpers. It does not assert an anticipated catalog result or inspect function bodies, privileges or user data. Runtime evidence for this observation is pending exact-head CI.

### Delete catalog runtime receipt

The [P4A push job](https://github.com/bob8675309/DNDNEXT/actions/runs/47072884819/job/144136532170) succeeded at executable HEAD `63a15b8053a3cf46db8f8119f374341b2d97567b`. At `2026-12-03T09:09:20.3263675Z` its catalog observation reported `{"deleteRpc":false,"characterAdminHelper":true,"locationRosterHelper":true}`. The same-character reload marker followed at `09:09:34.4144868Z`. The disposable stop message appeared at `09:09:58.2492928Z` and the cleanup step succeeded.

The existing runtime fixture therefore lacks the original delete RPC. For the next browser case, use a separate synthetic target and stub its delete response and subsequent roster reply inside the disposable runner. This permits an observation of UI ordering without changing fixture SQL. Signed delete effects and authorization require separate original-source setup and evidence. The two auxiliary pull-request-target workflows continued to report startup failure at this executable HEAD (47072892504 and 47072890574).

The existing runner now seeds a separate synthetic NPC after its original browser cases. For that target it stubs delete success and the post-delete Sheet response, delays the filtered local roster reply, and checks the original UI for stale reselection, empty details/Print, and recovery by selecting the surviving NPC. No rows are deleted. The canonical snapshots for the original four IDs are still checked, and the new marker labels the case as stubbed UI evidence. Browser execution is pending exact-head CI.

### Post-delete browser stub receipt

The [P4A push job](https://github.com/bob8675309/DNDNEXT/actions/runs/47092466880/job/144204709298) succeeded at executable HEAD `56f5367c49b02201fb3adee36c77b92aaab7410d`. The decoded log emitted the same-character reload PASS at `2026-12-03T11:07:47.5135888Z` and `PASS T46-P3-P4A-POST-DELETE-UI-STUB: stale selection left no Sheet and the surviving NPC reopened` at `11:08:09.9859316Z`. The disposable stop message followed at `11:08:12.9643600Z`, and the cleanup step succeeded.

This establishes the observed browser ordering with a stubbed delete reply and scoped roster and Sheet responses. It leaves signed delete authorization and database effects open. The two auxiliary workflows continued to report startup failure (47092474703 and 47092472473).

### Original delete RPC compatibility with the disposable fixture

Compared the checked-in foundation blob `76b57620d3dfcc5b91b6983f5e838df1c97f2377` with the disposable setup at `251af1df7764dba6d7881ae2fda383439281d1ea`. The RPC uses the character-admin helper, deletes matching inventory ownership rows, removes matching entries from JSONB location rosters, then deletes the character. The fixture supplies a UUID character ID and JSONB location roster. The traced setup has no explicit `inventory_items` table definition, so its runtime presence and ownership columns still need a disposable catalog check.

The fixture roster helper extracts an object ID only. The original also accepts string entries and normalizes empty values. A signed case that reuses the fixture helper would miss that original coverage. Separately, the fixture declares non-cascading character references from Sheet, permissions, progression and level events. Its standard seed creates dependent rows in three of those tables. Installing the RPC alone would leave those references in the way of an ordinary seeded delete. The stubbed browser result leaves both dependency differences open.

A bounded first signed database case can use a synthetic character without those child rows and separate synthetic inventory and roster controls once the catalog prerequisites are verified. A browser case with an actual Sheet requires separate evidence for the intended child-row lifecycle. This review used checked-in source only.

The disposable runner now emits a separate `T46-P3-P4A-DELETE-SCHEMA` receipt. Its read-only catalog query reports inventory table presence, declared types of the two ownership columns, and delete actions for foreign keys from the four tracked child tables to characters. Missing objects are represented by false or empty collections. The observation reads no application rows and leaves the schema intact. Exact-head runtime output is pending.

### Delete schema runtime receipt

The [P4A push job](https://github.com/bob8675309/DNDNEXT/actions/runs/47123382209/job/144313072778) succeeded at executable commit `06efd1dc9e78a25800f6d0a13978e13046be2f94`. At `2026-12-03T14:10:50.2795102Z` the disposable catalog reported no `inventory_items` table and an empty ownership-column map. It returned one `NO ACTION` character foreign key from each of `character_level_events`, `character_permissions`, `character_progression` and `character_sheets`. The stubbed post-delete case passed at `14:12:15.9982151Z`, and disposable cleanup succeeded.

The minimum separate database case needs synthetic inventory ownership rows, the original roster helper and a synthetic character without dependent child rows for its success path. A second target with a child row can check rollback without weakening existing constraints. The catalog receipt leaves installation, signed authorization and database effects open. The two auxiliary workflows again reported startup failure (47123396594 and 47123393264).

### Synthetic inventory fixture for a separate signed delete case

Compared the following checked-in fixture definitions at `1ce5def83fcfe81c021e1f646e1d7fa7b186c67d`.

| Existing fixture | What it contributes |
| --- | --- |
| [T46 P4B C2 merchant buy](../../scripts/integration/c34/candidates/t46_p3_p4b_c2_merchant_buy_pg17.sql) | Synthetic inventory with a UUID primary key and text `owner_type` and `owner_id`. Enables RLS and revokes direct access from public API roles. The same script also installs wallet, recipe and merchant-buy support. |
| [Forge materializer extension](../../scripts/fixtures/forge_materializer_local_auth_extension_pg17.sql) | Uses the same ownership column types. Its broader setup includes character currency and simplified materializer helpers. |
| [P1.3 original merchant inventory extension](../../scripts/fixtures/p1_3_original_merchant_inventory_extension_pg17.sql) | Preserves two ownership checks. The older `NOT VALID` check still applies to new rows, and the fixture explicitly verifies rejection of a new `character`-owned item. |

Use the P4B inventory definition and access restrictions as the reference for a standalone disposable delete fixture. Seed `npc` and `merchant` rows for the target, a `player` row with the same owner ID, and an `npc` row for another owner. These controls distinguish the delete predicate's owner-type filter from its owner-ID filter. Keep a synthetic `character`-owned row as a separately labeled predicate case if needed. Its insertion uses the reduced fixture shape, and the P1.3 source independently records the legacy insertion constraint.

Keep the four P4A foreign keys as observed. For the rollback case, seed a tracked child row and verify that the blocked character delete leaves both the inventory and roster intact. Use the checked-in original roster helper and cover string and object entries. This receipt is a source comparison. Signed delete authorization, effects and rollback still require an executable disposable case.

### Signed delete runner source boundary

At `b62fba83ea1953d25a5710a4003da2fdef952d3d`, the P4A GitHub Actions job already owns disposable PostgreSQL 17 startup, original fixture installation, local Auth configuration and teardown. The signed runner has a Git blob guard, a function extractor and a signed actor factory. These provide an entry point for a database-only assertion block within P4A. Run that block after the stubbed browser work has finished so its additional roster entries cannot change the existing browser inputs. Use the existing job-local database and test identities, with no second service startup.

Pin the [foundation source](../../sql/20260617_02_npc_forge_foundation_v1.sql) to blob `76b57620d3dfcc5b91b6983f5e838df1c97f2377`. Install only the exact `private.require_character_admin_v1`, `private.location_roster_character_id_v1` and `public.delete_character_v1` definitions and the original delete RPC revoke/grant statements. Reuse the fixture's `private.current_user_is_admin()` prerequisite. This avoids installing the foundation create/edit RPCs and global trigger. The delete body has its own protected-character check. Trigger behavior would require separate coverage.

| Signed call | Assert after the call |
| --- | --- |
| Non-admin on an otherwise deletable target | SQLSTATE `42501` and identical character, roster and inventory snapshots. |
| Admin on a target with one synthetic `character_sheets` row | SQLSTATE `23503` and identical character, Sheet, roster and inventory snapshots. The original body modifies inventory and rosters before attempting the character delete, so checking both snapshots verifies statement rollback. |
| Admin on a target without child rows | Exact success receipt with two inventory deletions and one affected location, even if the location contains both target roster representations. Verify character absence, both inventory controls, and the order and contents of the surviving roster entries. |

Use distinct synthetic targets for rollback and success and read postconditions through the runner's existing disposable PostgreSQL helper after each signed RPC returns. The scoped source comparison leaves installation and all three runtime assertions pending.

The runner now registers the pinned public RPC before browser startup so PostgREST can refresh its schema cache. It installs the original helpers and synthetic rows after the browser assertions. The inventory fixture uses only the ID and ownership columns consumed by this RPC. The signed success assertion uses the existing `ADMIN` account, and the rollback and denial assertions compare complete fixture snapshots. Exact-head signed execution is pending.

The [P4A run at `c7d01876`](https://github.com/bob8675309/DNDNEXT/actions/runs/47191680203/job/144558584534) stopped in the same-character reload browser case at the immediate `print.isEnabled()` assertion. It never reached the signed delete block. Disposable teardown succeeded. The browser test now waits for the Print button to become enabled after the older request settles, then checks that only the newer request published and that selection remains singular. This accommodates the render timing while retaining the enabled-state assertion and subsequent PDF check. The cause of the observed disabled state and the signed delete outcome still depend on the next exact-head run.

### Signed delete runtime receipt

The [P4A push job](https://github.com/bob8675309/DNDNEXT/actions/runs/47203711571/job/144602012427) passed at executable commit `931270a6acbbc8c00b1071983929f46e724a0e89`. The decoded log contains these UTC markers on December 3, 2026.

| Time | Observed result |
| --- | --- |
| 21:12:22.7266070 | Same-character reload published only the newer Sheet request. |
| 21:12:40.2988976 | The stubbed browser delete cleared the stale Sheet and reopened the surviving NPC. |
| 21:12:40.7055842 | Signed non-admin denial, foreign-key rollback and admin inventory/roster cleanup passed against the pinned original delete RPC. |
| 21:12:42.2674213 | The disposable stack stopped. The cleanup step concluded successfully. |

The signed success target had no child rows. The rollback target had a Sheet row and retained its original character, Sheet, inventory and roster state. The catalog confirmed the four tracked foreign keys, and the rollback exercise covered the Sheet reference. The inventory assertions exercised NPC, merchant and player owner types. They leave the legacy `character`-owned predicate case open. The signed RPC and stubbed browser results provide evidence for separate paths. A browser delete backed by the original RPC for an NPC with dependent records still needs an approved lifecycle contract. Production and release remain on hold.

The next bounded signed control is the original RPC's protected-name guard. Use a synthetic childless target, call as the existing signed Admin, require SQLSTATE `42501` with the protected-character message, and compare the same pre/post snapshots. Trigger-level protection remains outside the installed RPC source slice. Auxiliary workflow runs 47203719723 and 47203722608 reported startup failure.

The disposable test now exercises the protected-name guard with a randomly identified, childless NPC named `  mOg  `. A signed Admin call must return SQLSTATE `42501` and the original protected-character message, with character, inventory and roster snapshots unchanged. The mixed-case, space-padded name exercises the original normalization. Exact-head signed execution is pending.

### Protected-name runtime receipt

The [P4A push job](https://github.com/bob8675309/DNDNEXT/actions/runs/47224656480/job/144675662448) passed at executable commit `873f2b78d0e960e81c81058b7ac17a25301ccee2`. On December 3, 2026 at `23:12:18.9264568Z`, the protected-name marker confirmed denial with unchanged fixture state for the signed Admin. The general signed delete marker followed at `23:12:19.0086625Z`. The local stack stopped at `23:12:22.4224129Z`, and teardown concluded successfully.

The synthetic target used a random UUID, so this run exercises the normalized name check independently of the fixed-ID check. A separate fixed-ID control can seed the checked-in protected UUID with a neutral synthetic name, assert absence before insertion, and require the same denial and unchanged snapshots. The table trigger and the browser workflow against dependent records remain outside this receipt.

The signed runner now also exercises the fixed-ID guard with a neutral name. It verifies that the disposable database has no row at the protected UUID before seeding a childless NPC with synthetic inventory and a roster entry. The signed Admin call must return the original protection message and SQLSTATE `42501`, with the fixture snapshots intact. Exact-head signed execution is pending.

### Protected-ID runtime receipt

The [P4A push job](https://github.com/bob8675309/DNDNEXT/actions/runs/47242232107/job/144735732192) passed at executable commit `fdb144dc4bb2907bae9e741c043e4b2185576357`. On December 4, 2026 UTC, the protected-name marker passed at `01:21:09.9411417` and the fixed-ID marker passed at `01:21:09.9868842`. The latter confirmed signed Admin denial and intact fixture state for the protected ID with a neutral name. The general signed delete marker followed at `01:21:10.0693581`. The local stack stopped at `01:21:12.5703267` and the cleanup step succeeded.

This verifies both independent protection conditions in the signed RPC. Direct table-trigger protection remains outside the installed source slice. The next bounded predicate control is a synthetic `character`-owned inventory row on the deletable target, using the reduced disposable inventory shape and checking the returned delete count and surviving controls. The legacy P1.3 insertion-check evidence remains separate.

At this executable head, exact-source integration and tactical spell preservation workflow runs 47242232050 and 47242231999 were cancelled. Handoff continuity and full source inheritance runs 47242235106 and 47242232970 reported startup failure.

The signed success case now seeds a synthetic `character`-owned row for the deletable target. It expects three inventory deletions and compares the remaining rows against the original snapshot, including the same-owner `player` row and other-owner controls. This exercises the delete predicate under the disposable inventory shape. The P1.3 legacy insertion-check result still governs the separate fixture that preserves both ownership checks. Exact-head signed execution is pending.

### Character-owned inventory CI startup failure

The [P4A push job](https://github.com/bob8675309/DNDNEXT/actions/runs/47264511769/job/144811754050) at executable commit `5b69de25c68d344dc9714ba3b93850e8f38abd9b` failed on December 4, 2026 at `04:10:34.5334436Z`. Docker reported that host port `54322/tcp` was already in use while starting the disposable database container. The cleanup step succeeded. The job stopped before fixture installation and signed assertions, and its log did not identify the port owner.

The last verified signed delete remains executable commit `fdb144dc4bb2907bae9e741c043e4b2185576357`, which covered the two protection guards, rollback and deletion of NPC and merchant inventory. The character-owned row and three-row delete count at `5b69de25` still need signed execution. At that head, exact-source integration, tactical spell preservation, docs and signed Story/inventory passed. Handoff continuity and the full source inheritance audit reported startup failure.

The workflow sets `54322` in the job environment, the generated Supabase config and its shell guard. The signed runner checks the same port independently. Reconcile the CI port conflict before another signed attempt. Any port change must account for all four locations while retaining the disposable loopback checks.

The existing P4A job now uses dedicated database port `55462`. No other checked-in workflow or script in the research checkout referenced that port before this change. Its startup step checks for an existing TCP listener before invoking Supabase. The generated database config, shell connection guard and signed runner agree on the port and retain their existing loopback and disposable checks. The port owner in the failed job is still unknown. Exact-head signed verification is pending.

### Character-owned inventory runtime receipt

The [P4A push job](https://github.com/bob8675309/DNDNEXT/actions/runs/47311998415/job/144969409139) passed at executable commit `3eef3eb97449cf156f4e0a751c2adc4d1cce9928`. On December 4, 2026 UTC, the disposable stack started on the revised database configuration at `10:03:08.8873307`, the signed-delete marker passed at `10:04:06.4897310`, and the stack stopped at `10:04:08.6393947`. The cleanup step succeeded.

The marker follows an exact check for three deletions, covering matching NPC, merchant and character inventory, and a full comparison of surviving inventory against the pre-call snapshot. The same-owner player row and other-owner rows survived. The separate signed protection markers also passed. This supplies runtime evidence for the delete predicate under the reduced fixture. The legacy insertion checks remain covered by P1.3's separate fixture.

The remaining T46 delete boundary is the browser flow for an NPC with dependent records. Trace the active browser action and candidate route to identify the first observable behavior when the signed RPC rejects that delete. The existing browser stub receipt covers a successful reply, and the signed rollback receipt covers database effects.

### Browser outcome when a dependent row blocks delete

At `003ea3e5`, [the NPC manager](../../pages/npcs.js) passes the selected character ID from the Sheet Delete action to `handleDeleteNpc`. After confirmation it invokes `delete_character_v1`. An RPC error logs `Delete NPC error`, raises an alert with the returned message (or the generic fallback), and returns before any selection, Sheet or draft reset or roster reload. The P4A manager overlays leave this delete handler in place while supplying the research roster and Sheet loaders.

The existing success stub intercepts the delete endpoint and drives roster replacement. The signed database case calls the original RPC and verifies `23503` and rollback, but its synthetic target is installed after browser assertions. A bounded browser regression can instead select the already seeded NPC with a Sheet, allow the original RPC request through, accept the confirmation, and capture the subsequent alert and RPC response. Assert the response code, that the same NPC and Sheet remain selected, and that the rejection causes no roster refresh. The runner should account for the single expected browser error report while preserving its check for unexpected errors. Install the reduced inventory and original helpers before this case so the RPC can reach the child constraint, then retain the separate snapshot-based rollback assertions.

The disposable runner now exercises the browser rejection against the original RPC after removing the success stub. It checks the signed response code, the alert, the retained selection and Sheet, the unchanged database snapshot and the lack of a roster request during rejection. The standalone signed rollback checks remain in place. Exact-head browser execution is pending.

### Signed browser rejection runtime receipt

The [P4A push job](https://github.com/bob8675309/DNDNEXT/actions/runs/47341035547/job/145068640517) passed at executable commit `254c245058851b782bcff2ee22d456393b4b6c1b`. On December 4, 2026 UTC, the signed browser rejection marker passed at `13:12:24.8580998`. The original RPC returned `23503`, the browser displayed the matching alert, and the NPC selection and Sheet remained visible. The canonical database snapshot matched and the rejection issued no roster refresh during the observed interval. The standalone signed delete marker followed at `13:12:25.3495985`, and the disposable stack stopped at `13:12:28.2775618`.

The signed browser rejection establishes behavior for an NPC with a dependent Sheet. The stubbed browser success and the signed database success on a childless target remain separate evidence. A successful browser delete of an NPC with dependent records requires an approved lifecycle contract. The next independently scoped source task is to trace the original table-level protected-character trigger and identify a disposable regression that distinguishes it from the already verified RPC guards.

### Existing table trigger coverage

The [June foundation](../../sql/20260617_02_npc_forge_foundation_v1.sql) installs a row-level `BEFORE DELETE` trigger on `public.characters`. The [July replacement](../../sql/20260710_01_mog_delete_session_override.sql) updates the handler while retaining the fixed-ID and normalized-name checks on ordinary deletes. The joint PG17 suite includes the [C33 local trigger fixture](../../scripts/fixtures/c33_forge_original_mog_guard_local_pg17.sql), which carries the July handler. P4A instead installs the original RPC and its two helpers. Its signed protection markers exercise the RPC's early checks.

The [joint PG17 job](https://github.com/bob8675309/DNDNEXT/actions/runs/47341035564/job/145068640309) at `254c245058851b782bcff2ee22d456393b4b6c1b` emitted `PASS C34-T3-05` at `2026-12-04T13:11:31.3549786Z`. In [the runner](../../scripts/integration/c34/test_joint_pg17_local_auth.mjs), a direct delete rejects a synthetic row named Mog with a random UUID and preserves that row. A direct delete of an ordinary synthetic NPC succeeds. This is separate disposable SQL evidence for the table trigger's name branch. The fixed-ID branch with a neutral name remains the missing ordinary-delete control. Add it alongside T3-05 in the joint runner, where the trigger is already installed.

The joint runner now checks that the original protected UUID is absent before seeding a neutral-name synthetic NPC. It requires SQLSTATE `42501` and preservation of the row after a direct delete. The existing name guard and ordinary-delete control remain in place. Exact-head joint CI is pending.

The [joint PG17 job](https://github.com/bob8675309/DNDNEXT/actions/runs/47371691418/job/145175966775) passed at executable commit `9940b6337370e60bef852af64ca7a809981202af`. On December 4, 2026, the existing name guard and ordinary-delete control passed at `16:05:29.7486504Z`, followed by the direct-delete fixed-ID marker at `16:05:29.8479931Z`. The latter verifies SQLSTATE `42501` and retention of the neutral-name synthetic row. The disposable stack stopped at `16:16:40.2743938Z`.

The table trigger and signed RPC now each have independent name and fixed-ID denial evidence. The joint test covers ordinary direct deletes under the July handler. A successful browser delete with dependent records still requires an approved lifecycle contract. For the next C34 slice, review the branch contribution ledger for the highest-priority unverified non-delete path.
