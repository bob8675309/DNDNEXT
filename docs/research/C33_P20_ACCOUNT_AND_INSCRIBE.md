# Account issuance and atomic Inscribe review

Owner branch `agent/c33-canonical-application-integration-20261203`, starting at `c684bab9c56c03a074aee5159b6fcf7557c1c383`. Main `8e10a92d4969a2352421e02d1f2b29eca6bb26d8` is an ancestor (192 ahead, zero behind, 208 changed paths). Only ACTIVE_WORK, HANDOFF_LOG and LOCAL_WINDOWS_DEVELOPMENT differ from the previous executable checkpoint.

## What the composition proves

At `465f3748dafdaedaa7b998d016b6ea751a1b36f9`, [Inventory job 156011257675](https://github.com/bob8675309/DNDNEXT/actions/runs/50560984181/job/156011257675) emitted P18-DIRECT, P20A-EXPECTED-RED, CONSENT, BROWSER-PDF, Class DISPLAY-CONTRACT/MOUNT/COMPOSITION-RESTORE, shared commerce PRESERVATION/CLEANUP and actual Supabase stop. The signed ordinary player could create an unearned account item under Stage 4, P16 and P18. The exact read/delete and selected snapshots passed. **Release hold remains.** This supersedes the pending probe in the [P19/P20 crosswalk](C33_P19_P20_PRIMARY_COMPOSITION_CROSSWALK_2026-12-18.md).

At `bfaf9870ec83baf035f81b00ec642217e093d942` the Inventory job retains that witness before exercising a temporary restrictive INSERT overlay. The test compares the same direct operation, then a card containing actual receipt identifiers, with a locked server claim. Only postgres seeds synthetic loot. A consumed receipt still names the original item after deletion. The original narrow signed Inscribe runner uses a different seeded input for each scenario. Neither path implements an issuer. The runner checks source text and calls RPCs, without mounting Town. The overlay is removed **before** downstream browser/commerce tests. They cannot establish compatibility under the overlay.

### Source custody

[Held #379 tree](https://github.com/bob8675309/DNDNEXT/tree/97d1bb430eda3c8f213667a769b81e3f577bdf48) and the existing CI worktree `ce2e0cee3b33fa2c665db96b24189debe0d1947b` share these blobs. The primary fixture remains `b05e5af6d4baecc423c787de4c6144019c7e69f7`.

| Source under scripts/integration/c34 | Git blob | Use |
|---|---|---|
| P20A earned receipt SQL | 0e70e5271b16bf573103f0e71ece1f0e7383768c | exact_copy in held fixture |
| Original P20A signed runner | 578e7f8967356af5d0ab6278c1991d22bbf79e2a | deferred_preserved. Its manager phase installs historical P19. Primary instead uses independent Stage 4 assignment/readback and selected P20A checks. |
| P20B inscribe SQL | 300db43749faa6910aa058c9f32daf42d825abf8 | exact_copy in held fixture |
| P20B signed runner | 80b882c575a6ea8da852a270315d550de898045a | exact_copy. Reuse C2B location 81247 only in an empty slot. P19 confirmation is required by this runner, no P19 SQL. |
| P20C intent and offline preflight | c422aeed0d84136163d811c35e890363c606043b and b1e4263d25b5a28fe8c1396471e694ea9a54d373 | deferred_preserved. Shape validation and synthetic recovery negatives only. |

The Town page differs between held `c66508b798645e189bb900e63bc17b85b8662e10` and primary `a4e790e5941afb16660a112ee9189e4a84d4afb7`. Extracted buildCraftedResult and handleCraftWorkshop match. TownSheet `5399097e48f548956807cd93476fefe03e4dee28`, town/TownCrafterInteractionPanel `345629409b45cd5da5bf305a8124fbbe46ec0d15` and CraftingWorkspace `e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba` are unchanged. See [original research](https://github.com/bob8675309/DNDNEXT/tree/97d1bb430eda3c8f213667a769b81e3f577bdf48/docs/research) C34_B14_P20, P20A, P20B and P20C.

## Creation boundary and dependent callers

The temporary policy affects **every authenticated direct INSERT owner type**. Keep it out of migrations. Source trace covers checked-in application writers and available SQL. Missing restored routines, external clients and effective deployed grants remain unresolved.

| Path | Authority required before any cutover |
|---|---|
| pages/admin.js → AssignItemButton.js | Explicit manager reward to player, merchant or NPC needs live manager authorization, target validation, audit and independent readback. Empty selection defaults to self. Decide whether managers may self-award and require explicit intent. No ordinary catalogue self-grant. Repeat Admin/GM/DM, observer, revocation with unchanged token and blank-target mounted checks while restrictive overlay is active. |
| pages/town/[id].js → TownSheet and crafter panel | DELETE at 1043 precedes result INSERT at 1049 and compensating INSERT at 1053. Both inserts would fail for a player. Never enable a gate while this sequence can commit the debit. Replace only with approval, using one atomic server completion or one durable receipt issued in the same debit transaction. No browser rollback grant. |
| forge_mundane, reforge, imbue, brew, inscribe, socket | Server must verify actor, crafter presence/service, recipe/discovery, template, tier, permitted materials, inventory and plant quantities, wallet, output and provenance. Lock resources consistently, reject changed nonce intent and duplicate ingredients, roll back debit and output together. Current plant selection and price previews provide no debit evidence. P20B covers one plain gear row only. No stacks, scroll/book parity, optional inputs, full Smithing, Alchemy or Enchanting acceptance. |
| /items CraftingWorkspace | Direct plan insert and submit_craft_plan fallback, attempt report and Admin/service completion remain distinct. June 17 SQL dispatches Enchanting to private.complete_enchanting_craft_plan_v1_impl with player or NPC/merchant delivery. General private.complete_craft_plan_v1_impl was recovered privately and remains outside public Git. June wrappers, v6 amendments, virtual stock hotfix and August normalization do not supply it. Require signed plan ownership, GM reason, recipe, material, plant, wallet, attempt, normalization and duplicate completion tests. |
| Merchant buyer and shared Profile | buy_from_merchant derives buyer, debits wallet/stock and inserts goods or records recipe discovery. Preserve that single settlement. Verify effective definer grants, eligibility, hidden seller denials, concurrency, retry and no double delivery under the overlay. Keep manual stock and quantity commands distinct. |
| Forge v3, starting market, homebrew budget and equipment projection | Character destination with deferred materialization, currency, nonce, creator and rollback is separate from account loot. Preserve P18 denial and direct package proof, owner equipment, sheet effects, Class, private Story and PDF. No second claim for already materialized goods. |
| Loot, quest or other asynchronous award | Trusted event must fix recipient, unique source identity, quantity and authoritative item snapshot before claim. Require issuer retries, recipient isolation, immutable consumed mapping and no remint. No verified general issuer in this slice. |
| Existing ownership and consumers | Inventory realtime, equip/slot/delete, NPC view, trade requests and accept_trade, P3 projection, P6/P7 equipment, P8 consent, P14 single/batch status and cancel, character effects and tactical equipped readers must retain identity and visibility. Transfers move existing items. Verify restored trade body for any implicit writes. Preserve P16 column limits and negative owner changes. Recheck structured traits, smithing polish, owner constraints, role ACLs and triggers with restored schema. |

### Reconciliation with later primary evidence

The November P20C search predates [private recovery](C33_CRAFT_RECIPIENT_ACCEPTANCE_AND_PRIVATE_SOURCE_RECOVERY_2026-12-06.md), [owner-run PG17.4 characterization](C33_PRIVATE_LOCAL_CRAFT_TRANSACTION_CHARACTERIZATION_2026-12-06.md) and the December 7 [receipts](../HANDOFF_LOG.md). Do not request source recovery again. The owner verified 550 manifest entries and 545 installed definitions and owners. This was a schema lab without campaign data. Full ACL equivalence and disaster recovery remain separate.

* Preserve C33TX-01–19 original atomicity and replay evidence alongside client outcome acceptance, foreign material/base/catalyst use, legacy CHECK and surrogate delivery REDs. C33TX-20–23 subsequently accepted rollback-only Enchanting ACL rehearsal. C33TX-24–32 input validation, 33–52 Stage 4 completion/projection and 53–77 original profession calculations are owner-reported local evidence with synthetic fixtures. Do not reclassify those as signed HTTP evidence or ship the temporary projection.
* Reuse the scoped craft recipient reader, profession and PC knowledge, immutable recipe revision, self intent, attempt and material reference tests through C33TX-363. In particular scripts/integration/c33/c33_craft_material_availability_pg17.sql rejects an existing quantity column and adds an integer default. The Inventory fixture already has nullable quantity. Do not transplant that fixture or infer that a material read reserves or consumes stock.
* Before a general writer, privately bind the verified functions to current players, player_plants, plants, player_wallets, player_recipes, recipes, inventory_items, craft_plans and crafting_attempts, with canonical owner resolution and effective ACLs. Prove real signed completion, concurrency and rollback without publishing source. Resolve trusted rolls, legacy player-to-PC recipe mapping, provider eligibility, numeric GP or explicit DM adjudication, payer, overrides, gifting and material ownership with the owner. No assumed free craft, client result or automatic same-account sharing. The offline preflight alone cannot establish lineage. No hosted lookup or recovered material in Git.

## Extraction order and retirement

Re-fetched five open drafts. GitHub paginated paths matched the merge-base diffs, including rename sides. Counts below are paths, with renames split. Direct comparisons use live base tips, including current main for the three main-based PRs. Main-only changes are not deletion instructions. The inventory is source accounting. Broader semantic and release review remains open.

| PR and pinned HEAD | Immediate / live base / main | Disposition and exit dependency |
|---|---|---|
| [345](../pr-integration/PR-345.md) 4f5f8ff7587aff1a68f21581ad68a4752789f54a | 94 / 234 / 234 | behavioral_successor_verified for bounded Stage 4 assignment/readback. Preserve Stages 1–3, reveal-only Profile, creator/GM private Story, signed-out clearing, sheet and PDF negatives. Freeze global role readers, protected routing and rollback before paired release. |
| [379](https://github.com/bob8675309/DNDNEXT/pull/379) 97d1bb430eda3c8f213667a769b81e3f577bdf48 | 447 / 521 / 521 | P19 temporary policy superseded_with_source_test for covered assignment only. Keep historical manager read hold. Preserve original expected REDs, Forge, consent, merchant, stock and equipment evidence. P20 issuer and general completion unresolved_blocker. |
| [309](../pr-integration/PR-309.md) a24006624380570bd693a768e97a0c689f1d42b5 | 47 / 47 / 440 | deferred_preserved against c0a498a9121b317440804a40189ee885c830842d. Reconcile P1 contract, Eldritch Blast planner, directional LOS, source eligibility, server rolls, action costs, locks and replay independently of inventory. Preserve all 19 deployed XPHB adapters. |
| [312](../pr-integration/PR-312.md) 26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254 | 65 / 65 / 502 | deferred_preserved atop #309. Require P2 shadow parity, per-attack results, delegated can_control, known/available-only v1/v2 profiles, hidden participants, conflicting controllers and same-token revocation. |
| [325](../pr-integration/PR-325.md) 449f6871a1d2f630355a1d1f2d8cb9ba46060a3c | 27 / 401 / 401 | deferred_preserved last. Extract useful static audit, sanitization and patch restrictions separately. Keep opt-in paid workflows and automated agents off. |

No gameplay slice is ready for main. Before retiring any draft, reconcile each remaining changed or excluded path with original positive and negative intent, run applicable signed, mounted and full-app gates, prove independent DB and 340-object Storage recovery, obtain owner release and separate retirement decisions. No wholesale merge.

## Explicit manager compatibility under the restrictive overlay

[Executable 4e19ba22](https://github.com/bob8675309/DNDNEXT/commit/4e19ba22d5dc2b23712295cfa6c9115cf3e6e92f) supersedes the explicit manager test gap above. [Inventory job 156096124592](https://github.com/bob8675309/DNDNEXT/actions/runs/50588218892/job/156096124592) ran between the P20A consumed-claim check and original P20B. No SQL source or policy changes.

* Reused [10F assignment](https://github.com/bob8675309/DNDNEXT/blob/b05e5af6d4baecc423c787de4c6144019c7e69f7/scripts/integration/tranche10f/assignment.mjs) blob `2b66263e0f325d327d1b96aa5eed12c6381bb259` as the contract. Its standalone four-policy assertion stays intact. The new harness executes the same extractCardPayload and handleAssign source from AssignItemButton.js blob `dc09dc77c66896ed842d240c584225cde26581db`. It records the original PostgREST response before the component converts errors to messages. No mock authorization or UI mount.
* Three distinct synthetic GoTrue sessions temporarily take one manager role each. The receiving player is separate. Compare each saved row, card and ownership tuple with an independent signed Inventory SELECT. Player rewards use the recipient session and both account identifiers. NPC and merchant reads use the respective assigning manager session and owner filters with null user_id. No INSERT RETURNING shortcut.
* Require four existing policies plus the authenticated restrictive INSERT policy referencing the P16 role helper. Three destinations each for an ordinary player and observer and for each manager after demotion to player must yield 42501 with no callback or item. Each manager's session token is compared before promotion and after denied writes. Invalid owner type must yield 23514 for each authorized role. This does not establish existence or kind validation for arbitrary UUIDs within allowed types.
* Remove only the nine recorded row IDs. Compare complete inventory and user_profiles and all inventory policies while P20A remains active. Outer checks cover selected rows, functions, triggers, guards and the four original policies after removal. Retain #379 P19 runner `b476b93918c249ddba74304627d7e73f85f8c4bf` and its strict-admin assignment RED and read hold. No historical permissive policy installation.

### Remaining cutover dependencies

The existing merchant test runs after cleanup. Next, use a separate temporary P20A window once install-merchant-source.mjs has installed the original guarded buyer. Verify a single settlement across stock, wallet, goods or recipe and recipient readback. Distinguish duplicate retries from distinct purchases. Keep the original merchant RED and existing downstream gates. Do not issue a second receipt for settled goods.

Still held are manager blank/self targets and destination validation, protected Town replacement before any restrictive rollout, trusted asynchronous loot issuance, general and Enchanting completion with owner-approved economic and resource rules, and coordinated Forge starting package, market and homebrew delivery under the restriction. Confirm any implicit trade writes privately. Existing signed evidence outside the restricted window cannot close these dependencies.

## Guarded merchant settlement under temporary P20A — 2026-12-20 Central

[Executable 4942ca87](https://github.com/bob8675309/DNDNEXT/commit/4942ca8768ba90d91af5648267b772c33748d2b8) closes the bounded purchase gate above. [Inventory job 156101626929](https://github.com/bob8675309/DNDNEXT/actions/runs/50589992472/job/156101626929) preserved the original hidden-seller RED before the eligibility guard. The unchanged installer at blob `0aecb3c5465c487da5cbbc6f473be26dd1c948e5` uses held tree `ce2e0cee3b33fa2c665db96b24189debe0d1947b`.

| Held source | Git blob |
|---|---|
| Original buy_from_merchant | 72fd9f0f80a83adaec67caf80a762e238f1dcd8c |
| C2B eligibility preface | bde3cb3bd79a20fa2777a902c8e091d591d56f28 |
| Wallet source | 8928aaf6c90ce10cd2fad84d1bd1fae2a33b07f4 |
| T29 wallet authorization | c87a71603feb81a50886a5a59b9a0036206818f8 |
| Same P20A SQL as earned-inscribe-signed.mjs | 0e70e5271b16bf573103f0e71ece1f0e7383768c |

The commerce browser opens a separate window after the guarded buyer and T29 are installed. The original four policies must match alongside the authenticated restrictive INSERT check referencing the P16 manager helper. Policy snapshots, enabled P16/P18 triggers and an empty earned ledger are checked repeatedly through the final contention case. A player direct INSERT with merchant and stock metadata failed with 42501 both before and after settlement. No historical P19 policy.

* **DENY** — hidden and disabled merchants failed with 42501. Wrong merchant-stock association, insufficient funds and insufficient stock failed with the original P0001 messages. Each denial preserved the entire selected state.
* **ROLLBACK** — a disposable AFTER INSERT trigger raised the expected exception only on seeing the buyer at 27 GP, stock at five and the inserted row present. The failed signed RPC restored all selected rows, including the initial 30 GP, six units, inventory and recipe state. The trigger and function were removed before successful orders.
* **MOUNT** — actual Profile → Shop double-click made one purchase request. The first order left 27 GP and five units. An intentional second order left 24 GP and four units. Distinct rows matched player ownership, item, rarity, price, total, quantity, merchant and stock provenance. The recipient read through signed PostgREST and the unrelated player saw no matching IDs.
* **RECIPE** — the unlimited buyer retained the exact wallet row at −1 and received one item. The finite buyer discovered one recipe for 4 GP, leaving 20 GP and one recipe stock. A duplicate failed without another debit or delivery. Discovery was checked in the fixture database because direct recipe access is revoked. This covers legacy player_id delivery only.
* **LAST** — two signed buyers submitted concurrently for one unit. One paid 1 GP, the other retained their balance and received Stock not found. The stock row disappeared. Only the winner read the delivery. Four total new goods, zero earned receipts.
* **RESTORE** — removed scoped goods, discovery and stock, restored the three synthetic wallet records, then compared wallets, stock, inventory, recipes, profiles, characters, four policies, public/private functions and noninternal triggers. The ledger was absent. Original mounted readback, lost-response, session, shared commerce and stack teardown passed separately.

The RPC takes merchant, stock and quantity without a request key. A second accepted call is a second purchase. Do not automatically retry an uncertain response. Existing mounted lost-response handling is evidence outside this window. No general server idempotency, production eligibility or traveling merchant policy decision follows.

Next verify the original Forge v3 direct package and deferred materialization inside a separate restrictive window with invalid-choice rollback, creator, currency, signed ownership, direct mint denial and restoration. Starting market and homebrew variants remain distinct gates. Preserve Town, trusted issuance, trade, manager default, recovery and release holds.

## Direct Forge v3 package under temporary P20A — 2026-12-20 Central

[Executable ab386176](https://github.com/bob8675309/DNDNEXT/commit/ab3861762a11c1b635de0b81a1216bcb1de33ced) and [Inventory job 156106636988](https://github.com/bob8675309/DNDNEXT/actions/runs/50591635672/job/156106636988) close the bounded starting-package gate. The baseline P18-DIRECT and P20A-EXPECTED-RED and the earlier earned, assignment and Inscribe restore precede a fresh window. Baseline unearned account creation remains open.

The P18 request builder from forge-equipment-signed.mjs blob `2e64cbc2194ea69256bbc152d51d8b4b446d9050` now accepts an independent actor. Its default caller and payload are unchanged. The existing 10D fixture at `b05e5af6d4baecc423c787de4c6144019c7e69f7` composes pinned originals from `ce2e0cee3b33fa2c665db96b24189debe0d1947b` and the preserved #345 preprivacy setup. This is a direct signed RPC with a reduced Fighter catalog and helper stubs. The Story-aware wrapper and mounted regressions remain separate.

| Source | Git blob |
|---|---|
| PR351 replay fixture | aa701c679712475cd4f04d4e0a01fedc4616bafa |
| #345 atomic preprivacy inventory | bab4b9f1ae5f923fcbebbe23d7ebd5df87b8387d |
| Immutable intent, v3 wrapper and private source | 99bceee24c1718570237e70a65fe3172f4c9fbc9 |
| Materializer local auth extension | dad4f97a1a9ba8a2ed99b8ba8b6ac6cdd534103e |
| Original materializer, trigger and Sheet sync | d6f5ac4f0cfd571edaa926b4168847eb85e18640 |
| Shared P20A receipt SQL | 0e70e5271b16bf573103f0e71ece1f0e7383768c |

Actual C33-FORGE-EQUIP-P20-PACKAGE markers in order

* ACTIVE — matched all four prior policies, authenticated restrictive INSERT referencing the P16 manager helper, both active guards, enabled DEFERRABLE INITIALLY DEFERRED progression trigger and original trigger and materializer fingerprints. Verified the new player had no prior character permissions.
* ROLLBACK — option B failed at the original source-backed package validation with P0001. All selected rows matched the pre-call snapshot and no intent survived.
* CREATE — corrected option A used the same request ID. One completed player-v3 intent, hidden tagged player character, creator, XPHB Fighter level 1 at zero XP, creation event, matching Sheet selection and summary. Exactly one unequipped character-owned Training Dagger with quantity one and class A provenance. Currency was zero copper, class, background and higher-level contributions zero, roll null and magic guide empty. Signed owner read matched and outsider read was empty.
* REPLAY — identical request returned the original ID. Changed selection returned 22023 and another account received 42501. Both direct character and player INSERTs failed with 42501. Snapshots matched, the ledger stayed empty and no second claim was needed.
* RESTORE — removed request-bound character records, synthetic player, profile, auth user, temporary policy, claim function and ledger. Compared selected rows including currency, stock, Sheet, Story, attribution, progression, grants, wallets, locations and intent, four original policies, public/private functions and noninternal triggers. Subsequent mounted equipment, PDF, commerce, Class, shared cleanup and disposable stop passed.

### Separate market and homebrew gates

Reuse scripts/test_forge_immutable_creation_replay_local_auth.mjs (primary blob `0535c5d1d5a60ca5b027b3cd3b7e36f19b7e51bf`) for J94–J102 and J105/J108 contracts. The Inventory stack already has the deferred materializer and Sheet sync. Its cash helper returns null, the reduced class data lacks the cash option and the option-grant table is a placeholder. Package success cannot substitute for the fuller J-series setup.

1. Before installing P20A, verify J93 prerequisites including the four-policy count, removed legacy constraint and original materializer fingerprint. Use the J17 Soldier XPHB background (ID ending 9150), matching Sheet background/source and the original deferred equipment validator from forge_equipment_validator_local_auth_extension_pg17.sql and forge_equipment_validator_original_pg17.sql. Isolate these changes because the validator requires a background absent in the reduced package request. Respect the existing J-series order and restore prior helpers, catalog and trigger state.
2. J94 forge_v3_market_source_local_auth_extension_pg17.sql (`7b592be1c2f177c15051e9c2156c865ddb20902d`) loads forge_market_cash_original_functions_pg17.sql (`6cf2e51820166bc88bb24ee544a8bb1403a6ea41`) and Fighter option C worth 15,500 copper. Its four-policy preflight must precede the restrictive window. Verify vanilla separately using marketDraft with explicit vanilla, J101 over-budget denial, J96–98 replay/stock cases and J100 recipe denial. Two 9 GP ropes would leave 13,700 copper. This is a prediction awaiting signed acceptance.
3. J95 defaults to dndnext-homebrew. Its 30,000-copper floor leaves 28,200 after two ropes, one quantity-two character row and stock 3→1. Retain J99 over-budget denial and J102 separate account purchase. J105 authoritative pricing and J108 replay require J103 additional class and magic triggers. Prove these separately under restriction. Do not infer general grant or trigger parity from placeholder tables.

Both market variants rely on locked merchant stock and character currency inside the deferred materializer. They do not use the account shop wallet RPC. Keep the merchant eligibility and economic policy holds separate.

## Vanilla and homebrew starting markets — 2026-12-20 Central

[Executable e2bb0133](https://github.com/bob8675309/DNDNEXT/commit/e2bb0133e570825ccdb2d1c683c7904abaacec4b) closes both bounded market gates above. [Signed Inventory job 156273539318](https://github.com/bob8675309/DNDNEXT/actions/runs/50645016516/job/156273539318) emitted each of the seven markers once for each prefix, C33-MARKET-VANILLA and C33-MARKET-HOMEBREW. Vanilla completed restoration before homebrew began. Both used separate synthetic actors, genuine GoTrue sessions, PostgREST and the existing create_player_character_v3 on disposable PG17. The market tests use direct signed calls after the existing Shop browser closes. They do not exercise the mounted Forge market UI.

### Source and fixture order

The Inventory job retains the Stage 4, P16/P18, immutable-intent and original materializer pins recorded above. The new runner verifies the following Git blobs before either setup. Paths are relative to scripts.

| Original | Git blob |
|---|---|
| test_forge_immutable_creation_replay_local_auth.mjs, original Fighter, J94 seed and marketDraft excerpts | 0535c5d1d5a60ca5b027b3cd3b7e36f19b7e51bf |
| fixtures/forge_equipment_validator_local_auth_extension_pg17.sql, J17 Soldier | ef7c25d2bb3c83708e80eed0b244ded500f78772 |
| fixtures/forge_equipment_validator_original_pg17.sql | 01c0a4e5f7ff48266e3e41c3a500de4592d122fe |
| fixtures/forge_v3_market_source_local_auth_extension_pg17.sql | 7b592be1c2f177c15051e9c2156c865ddb20902d |
| fixtures/forge_market_cash_original_functions_pg17.sql | 6cf2e51820166bc88bb24ee544a8bb1403a6ea41 |
| Held P20A SQL through loadP20Gate | 0e70e5271b16bf573103f0e71ece1f0e7383768c |

Each window temporarily renames the two reduced helpers to preserve their identities and grants, then installs the unchanged J17 and J94 fixtures transactionally. J94 validates the original materializer and cash/formatter fingerprints under four policies. After checking the deferred progression and Sheet triggers and Fighter cash option C, the harness installs the restrictive overlay. ACTIVE verifies all four original policies alongside the authenticated restrictive INSERT predicate, enabled P16/P18 guards and empty ledger. Repeated checks cover creation, contention and the separate shop settlement.

### Observed settlement

| Rule set | Vanilla source | Active budget | Stock | Actual cost | Character remainder |
|---|---:|---:|---|---:|---:|
| vanilla | 15,500 cp | 15,500 cp | 3 → 1 | 1,800 cp | 13,700 cp |
| dndnext-homebrew | 15,500 cp | 30,000 cp floor | 3 → 1 | 1,800 cp | 28,200 cp |

* DENY — 350 GP armor, missing stock, ordering four of three, recipe stock and disabled storefront each failed with the corresponding original P0001 message and unchanged selected state. Disabled storefront is the suspension case. No additional merchant eligibility rule was introduced.
* ROLLBACK — a temporary AFTER INSERT currency trigger observed the expected balance, quantity-two delivered row and decrement to one before raising its specific exception. The signed request rolled back, including the reservation. The harness removed the trigger and function and used the same request for the successful order.
* CREATE — a zero client quote still paid 9 GP per rope. Verified one unequipped character-owned row, creator and completed request, merchant and stock identifiers, ruleset, quantity, price, Sheet summary, currency owner and full breakdown. Owner read succeeded and unrelated read returned no rows. Exact replay returned the original ID. Changed intent failed with 22023, foreign replay and both direct mint attempts with 42501. Selected state stayed identical.
* LOCK — a separate transaction held one stock row until PostgreSQL reported both signed requests blocked in its lock chain with RowShareLock on character_stock. Releasing the lock yielded one delivery, deletion of depleted stock and one unavailable-stock denial. No losing character or intent survived. The complete account wallet snapshot remained unchanged.
* WALLET — the separate J102 control used the existing guarded buy_from_merchant to acquire the remaining rope for the account. Only that purchase debited 20 → 11 GP. Character gear and currency were rechecked. No earned receipt was issued.
* RESTORE — each window compared selected data across 20 tables including catalogs, stock, wallets, characters, roles, permissions, intents, creator, Story, progression, Sheet and inventory. It verified removal of its auth users and ledger, exact four policies, public/private functions and noninternal triggers. The downstream shared Profile cleanup and Supabase stop passed.

### Remaining integration dependency

Next reconcile J103–J108 original class-option, source-magic and starting-magic exactness triggers with the restricted Inventory fixture. The J103 installer (forge_high_risk_progression_local_auth_pg17.sql blob 27345348ff4587e7dbd8b26f4e3e7c6f3cc8f8bb) expects four policies and unused catalog names. Resolve the reduced option-grant schema against the original J-series grant prerequisites before installation. Retain J104–105 positives, J106–107 rollback negatives and J108 replay. Current market evidence covers the price and settlement behavior without asserting those three additional triggers or full production parity.

Baseline unearned INSERT and historical hidden-merchant REDs remain preserved. Protected Town, trusted issuance, general crafting, trade, manager defaults, production eligibility, independent recovery and release approval remain held.


## December 20 Central — original J103–J108 under P20A

From `10f6a6a6efb57173a3a0056ed36aedc02be730f7` to executable `9f4327be9b960aa28d38c98f201259ce34e5915c`, [Inventory job 156473125510](https://github.com/bob8675309/DNDNEXT/actions/runs/50708404863/job/156473125510) emitted all nine required markers between 01:40:36 and 01:40:41 UTC December 21. The first run passed. Earlier package, vanilla and homebrew, manager, consent, Inscribe, merchant and expected RED controls stayed in place. Later Class and shared commerce cleanup and Supabase stop passed.

The new forge-j103.mjs pins all ten prerequisites including nested originals. J17/J94 and the runner blob `0535c5d1d5a60ca5b027b3cd3b7e36f19b7e51bf` remain pinned in forge-market-p20-signed.mjs. Only the Sheet guard, tag sync and fingerprint checks precede the original progression authority installer. The historical reduced Sheet permission section is excluded. The empty ID-only grant table is renamed until teardown. Original feat installer `e6d574baa68dea6ad93f997941b3f062a234ff98` supplies the complete grant tables, keys, RLS, revocations and six triggers. Verified creator seed `ecddcd514917a4d379d14b02477dfb41dbf44f29` binds both grants. J103 installer `27345348ff4587e7dbd8b26f4e3e7c6f3cc8f8bb` includes original functions `9da41b637b077ce5ab3f80e6308e0ca9b91fd002` and requires four policies. No production migration.

* C33-J103-ACTIVE and J103 verified the unchanged four-policy baseline followed by one restrictive authenticated INSERT overlay, original function fingerprints and three enabled initially deferred triggers. Policy equality, both guards and zero receipts were checked around each signed RPC.
* J104 committed a v2 Fighter with one XPHB Lucky grant and matching origin-lucky-1 Soldier background instance, one dagger and currency row. J105 committed a v3 Fighter with a separate two-unit stock row reduced to one, server price 800 copper against a zero quote, 29,200 copper remaining and one rope. The old J102 sold-out condition was seeded separately. No account wallet change, class grants or spells.
* J106 rejected an Invocation on a Fighter. J107 rejected alchemy as a spell owner. Both matched the original handler messages and left selected data including intents unchanged. J108 returned both original IDs with unchanged complete selected rows, including grants, stock, equipment and currency.
* C33-J103-ACCESS checked creator and grant attribution, owner and unrelated signed inventory reads and denied grant-table privileges. Grant contents were verified by the disposable SQL harness. C33-J103-RESTORE followed removal of temporary catalogs, fields, grants, triggers, functions and P20A, restoration of the placeholder, selected row equality, function and trigger snapshots, four policies and synthetic user cleanup.

This covers the two Fighter paths. Positive Warlock and species magic in the original J lane do not establish full catalog or trigger parity in this window. See the [engineering crosswalk](C33_P19_P20_PRIMARY_COMPOSITION_CROSSWALK_2026-12-18.md) for the remaining cutover boundary.


## December 20 Central — coordinated source review

The [12-path candidate and dependency order](C33_PRE_MAIN_345_379.md) supersede earlier next steps and pending owner questions. Explicit audited manager self-awards are allowed. Blank targets are denied. Materials transfer first and completion reserves output with the crafter until collection. The owner record at 513d7c5a governs payer, pricing and world time. Keep P20A disposable. The mixed source tree requires its own signed acceptance before main review. Existing RED evidence stands.
