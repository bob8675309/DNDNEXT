# Crafting and item authority — owner decisions, 2026-12-20 Central

Status: **owner-approved gameplay decisions; implementation and release not authorized by this record.** Capture on an independent documentation-only branch based on main `8e10a92d4969a2352421e02d1f2b29eca6bb26d8` to avoid competing with the active canonical integration writer. Applicable primary checkpoint at capture: `203d257bd8d33cf7da0c7a48ca485bfef75d3c53`. On integration handoff, cite this document and update branch-local ACTIVE_WORK and append HANDOFF_LOG without overwriting earlier evidence. This governs future relevant acceptance, not a new implementation assignment during Forge market testing.

## Owner-approved decisions

| Subject | Rule |
| --- | --- |
| Manager self-awards | Admin/GM/DM self-awards allowed with an explicit target and audited reason. No implicit blank-target self-award. |
| Material sharing | Transfer materials first. No automatic account-wide or cross-character borrowing. |
| Craft payer | Commissioning character by default; an authorized alternative payer is allowed. |
| Crafting fees | Configured server-validated prices, with manager overrides. |
| Delivery | Completed crafted goods remain in the crafter's inventory until collected. |
| Duration | Craft time varies with the item. Keep most crafts at one in-game day or less (owner requests a materially faster pace than standard D&D). Consider instant, short-rest length, long-rest length, and days. Owner suggests longer crafting times lowering DC and shorter times increasing DC; exact tiers, modifiers and exceptional durations remain for approval. |

## Acceptance implications (engineering interpretation; no new release consent)

- Self-award: verify current role on the server (including same-token revocation), explicit valid target, recorded actor/recipient/item/reason and outcome; missing target/reason or unauthorized caller must not create an item. Keep arbitrary destination existence/kind checks and mounted Admin UI gates open. Do not weaken P20A or install historical P19 policy.
- Material use: source inventory and canonical ownership must match the authorized craft attempt. A donor transfers material through the existing authorized transfer route before it is eligible; no read permission or same-account relationship grants consumption authority. Validate aggregate quantities and prevent reuse across competing attempts. For NPC commissions, settle how the transferred materials are reserved and when consumed (not an approval to debit a browser or use unrestricted NPC inventory).
- Payment: bind exact commissioning-character identity, cost and payer to immutable accepted terms. Alternative payer authorization must be server-verified and specific to the charge; failure must not debit either party. Existing account wallet and character currency are distinct; no fallback or automatic same-account borrowing. Manager override must be role-validated, recorded, and not bypass recipe/material/attempt authority. Exact currency route, tariff fields, overrides and payment timing still require source/owner verification.
- Delivery: completion and collection are distinct server-authoritative transitions. Output must be created exactly once into authorized crafter custody, not silently delivered to the payer or purchaser. It must be distinguishable from freely usable stock/inventory so unauthorized sale, transfer, equip or duplicate collection cannot occur. Bind original intended recipient and job identity; collecting should transfer the existing physical item or quantity without reminting. Collection authorization, pickup location/presence, optional third-party collection, player self-craft behavior, and treatment of moving/hidden/removed crafters require owner decisions or source-verified rules. Test completion and collection replay, concurrency, rollback, cross-character isolation and provenance.
- Time and DC: persist server-authoritative start time, duration and due time, same immutable recipe revision and selected timing/DC rules, and completion status. Do not trust client clocks or client-supplied attempt outcomes. No new time worker, cron, schema, runtime or production changes authorized. Preserve separate recipe/material/fee and trusted attempt validation.

## Historical initial balancing proposal (partially superseded by owner confirmation below)

Use recipe-specific baseline duration independent of base DC/rarity; sample tiers are instant, one short-rest length (~1 in-game hour), one long-rest length (~8 in-game hours), one in-game day (24h), exceptional multi-day. Most recipes should fit within the first four tiers. Treat these as elapsed campaign time, not a requirement that a character actually rest, pending owner clarification. One adjacent timing tier faster could add +2 DC, one adjacent tier slower could subtract 2 DC; no unlimited time stacking, and a recipe can set minimum time. Instant recipes need no rush option. Multi-day duration reserved for exceptional crafts; maximum/defaults and modifier caps await owner approval. Example: a base DC 15, 8-hour craft could be attempted in one hour at DC 17 or 24 hours at DC 13. These numbers are proposals, not established game rules. No assumption about whether a day means a working day vs elapsed 24 hours, whether rush spends extra materials/fees, whether time progresses during travel/offline, whether failure consumes materials or time, or when a trusted roll is made.

## Integration routing

Continue the already authorized vanilla/homebrew Forge market acceptance as separate gates. Do not expand that assignment into crafting. See the primary branch-local `docs/research/C33_P20_ACCOUNT_AND_INSCRIBE.md`, `docs/research/C33_CRAFT_RECIPIENT_ACCEPTANCE_AND_PRIVATE_SOURCE_RECOVERY_2026-12-06.md`, ACTIVE_WORK and HANDOFF_LOG for prior source, private-source custody and current acceptance. The decisions above supersede conflicting historical pending-decision wording only, not any completed evidence, source security constraints, release gates, or protected Town runtime hold. No source, production data, hosted SQL, paid service or agent changes. No release, main merge or held-PR retirement authorized.

## Owner-confirmed timing and collection decisions — 2026-12-20

These decisions supersede conflicting pending wording and the historical ±2 DC example above.

| Subject | Owner-approved rule |
| --- | --- |
| Crafting clock | In-game world time, with GM adjustments. |
| Multi-day crafts | Exceptional projects only; keep most crafts within one in-game day. |
| Collection | Interact with the crafter at an appropriate in-game location to collect the finished item. |
| Time/DC tradeoff | Initially +5 DC per timing-tier reduction (faster), −5 DC per timing-tier increase (slower). |

### Recommended initial balancing (not additional owner approvals)

Use recipe-specific baseline duration and DC, with instant, short-rest-length (~1 hour), long-rest-length (~8 hours), one in-game day (~24 hours), and exceptional multi-day as candidate tiers. Example: a base DC 15, eight-hour craft would be DC 20 at the one-hour tier or DC 10 at the one-day tier. A ±5 modifier changes the chance of success by 25 percentage points on an ordinary d20 check when neither probability is capped. Historical recommendation (superseded by the owner refinement below): allow at most one adjacent tier adjustment in either direction initially, with per-recipe minimum duration and DC limits; multi-day tiers should not become routine exploits. Exact tier lengths, allowed tier steps, caps, minimums, exceptional-project eligibility and actual rest requirements remain balancing decisions rather than approved implementation details.

### Engineering acceptance considerations (proposed)

- Derive start/due/eligibility from authoritative campaign world time (not client or wall clock). GM world-time adjustments must be reflected without duplicate completion, premature delivery or reversal of a settled transaction. Forward/backward jumps and pauses need explicit acceptance; due time alone is not authorization to mint.
- Collection requires server-validated intended recipient, appropriate location/presence, and interaction with the actual crafter. Do not grant remote pickup merely because a record or profile is visible. Preserve reserved crafter inventory custody until the authorized collection atomically transfers existing output; test lost/repeated requests, concurrent pickup and location changes.
- Preserve the five prior owner-approved rules. Self-crafting, third-party pickup, moving/unavailable crafters, failure consequences, payment/material reservation timing, and authority for the actual attempt and roll are still to be reconciled with source and owner intent. 
- This is an owner-decision documentation update only; do not expand the ongoing Forge market assignment, change runtime/schema, activate production, merge main or retire held PRs.

## Owner refinement — unrestricted timing choice, difficulty floors, artisan individuality

The owner rejects the previous proposed one-adjacent-tier cap. Players should be free to slide across the available timing range for the recipe/project, subject to the existing exceptional-only multi-day rule and recipe eligibility. Longer work reduces difficulty by the previously approved initial −5 DC per timing-tier increase, and shorter work adds +5 per reduction, but **each item/recipe requires a minimum effective crafting DC**. A legendary item must not become trivial merely by extending the job to six days. Exact floor values, tier mapping, supported duration ranges, rounding, and order of other modifiers remain balancing decisions. Do not treat a universal floor or the earlier adjacent-tier recommendation as approved. Example for illustration only: base DC 30, recipe floor 20, three slower tiers gives raw DC 15 but effective DC 20. Use a server-enforced floor, not merely a client slider limit; distinguish the difficulty floor from artisan skill bonuses.

The owner is interested in material inputs and savings as additional tradeoffs and a reusable bank of crafter/merchant quirks or talents to make individual artisans and merchants feel distinct, analogous to combatant differentiation. These examples are design directions, not finalized trait definitions, prices, quantities, probabilities or approvals to implement:
- Rush specialist: charges less for rushed work and suffers less of the rush penalty.
- Efficient artisan: uses fewer materials.
- Signature artisan: chance/ability to add a random free embellishment to crafted items; the owner's example envisages a free embellishment on any item they craft. Exact result pool, frequency and cosmetic/mechanical scope are open.
- Night artisan: shop open only at night; example +4 crafting skill while working at night (world-time schedule).
- Elf-friendly artisan: discounts for elves, plus a dialogue/check-gated quest for a legendary sword hilt long lost.

Proposed future model: reusable, configurable traits with profession/recipe/character/location/time eligibility, typed effects (DC/rush, skill, fees, materials, embellishment, availability, dialogue/quest unlock), visible vs discoverable behavior and per-NPC assignment. Use canonical character identities, world time and existing NPC/Profile/dialogue and commerce paths; do not create competing simulations or quest systems. Preserve server-validated prices, authorized payer, material transfer-first rule, one-time trusted outcomes and crafter custody. Any material savings must respect reserved quantities, minimum required components, transaction atomicity and provenance; no negative charges, item duplication, rerolls via retry or arbitrary output minting. Authoritative recipe/trait snapshot, stacking and refund rules still require design and acceptance. The examples do not establish new gameplay data or content.

### Delivery priority

Owner explicitly prioritizes integration of the remaining held PRs over expansion of crafting design. Retain this as a future design/backlog item. Add only what is indispensable to safely reconcile original source and close existing release blockers; verify source contracts and use bounded acceptance against already authorized integration gates. Do not redesign or build the new time-slider, resource tradeoffs or artisan-trait bank during the current integration unless a concrete integration dependency is demonstrated and scope is separately agreed. Do not hold independently releasable work on new gameplay balance. Keep distinct vanilla and homebrew Forge starting-market gates, then reconcile remaining original writer/recovery and PR disposition evidence. No merge, runtime, production, scheduling or agent changes authorized by this documentation.

## Owner direction — independent crafting discipline progression and dual trait banks

- Each crafting discipline should have its own class-like progression, comparable in structure to a character class (e.g. Wizard or Fighter), with a dedicated leveling table, discipline abilities, automatically earned features, and selectable traits/abilities as the crafter advances. Alchemy, Smithing and Enchanting are examples of distinct disciplines; reconcile the full existing profession catalog before future design.
- Maintain crafting-discipline level and experience separately from normal character/adventuring XP. Earn discipline XP through actual relevant crafting activities; progress in one discipline should not automatically improve all other disciplines or raise the character's general proficiency bonus. Ordinary character proficiency may remain relevant where existing rules require it, but it is not a substitute for specialized progression.
- Maintain two reusable trait banks: positive talents and negative quirks/drawbacks. Allow selection or assignment at creation and at appropriate level-up milestones. Owner's suggested initial balance is two positive traits for every one negative trait (a proposed 2:1 allocation, not a finalized mandatory distribution at every level). Preserve the earlier merchant/artisan individuality examples and eligibility-based effects.
- Future design should define discipline-specific skill growth, XP thresholds, legitimate practice/achievement sources, anti-repeat/exploit controls, level cap, feature/choice milestones, trait eligibility, stacking and allocation, and how crafting progression relates to existing proficiencies and NPC/merchant generation. These are open design/balancing choices; do not infer a 20-level cap, XP formula, automatic double awards, or an existing runtime implementation.
- Owner directs that this concludes the feature-design detour. Record only; return to original held-PR integration. No new crafting progression implementation, migration, release, agent activation or expansion of the active Forge assignment is authorized here.

## Owner-approved Town completion authority — 2026-12-21 Central

Applicable canonical checkpoint: `06f41d60c39505fcf535e3f1c3f0d8f7b7c87d8f`; see [Town atomic completion candidate](https://github.com/bob8675309/DNDNEXT/blob/06f41d60c39505fcf535e3f1c3f0d8f7b7c87d8f/docs/research/C33_TOWN_ATOMIC_COMPLETION_CANDIDATE_2026-12-21.md). Owner confirms the following, superseding those three pending questions:

| Subject | Approved rule |
| --- | --- |
| Attempt authority | Server-generated rolls with audited manager overrides. |
| Crafting fees | Configured fees charged upon successful completion. |
| Completion dispatcher authority | Admin/GM/DM with permission checks. |

Engineering interpretation for the bounded candidate (not additional gameplay approvals): bind one authoritative roll to the immutable accepted plan/attempt and its validated DC; retries cannot re-roll. Manager overrides require verified current role and applicable scope, explicit attempt/target, auditable reason and before/after values; never trust a browser result or role claim. Require exact configured server price, default commissioning-character payer or charge-specific authorized alternative, and atomic single debit on successful completion alongside material consumption, reserved output and immutable receipt. Missing fee configuration fails closed; explicitly configured zero is distinct from missing pricing. Confirm real fee and currency sources, permissions and semantics against the existing contracts. Dispatcher role labels alone do not grant arbitrary other-character authority; reject revoked, unauthorized and mismatched requests, and keep direct private executor grants constrained. An ordinary player's request pathway is distinct from privileged completion and is not newly authorized by this record.

Previous transfer-first materials, crafter custody, location-bound collection, world time, explicit audited manager self-awards and recipe-specific DC floor decisions remain unchanged. A failed database transaction must leave no partial debit, consumption, output or receipt; the cost/material consequences of a legitimately failed crafting roll, exact reservation timing, recipe tariff data and other outstanding balancing details are not decided here. No feature activation or production implementation is approved.

The original private executors must be recovered and bound in an authorized isolated PG17 laboratory before signed completion acceptance. Preserve private custody, do not publish raw private bodies or campaign data, and do not substitute synthetic stubs or a competing engine for exact-source acceptance. Document the new owner approval in the active branch handoff through its existing authorized writer; leave that branch untouched by this independent decision commit. Keep P20A production rollout, original PR retirement, main merge, and unrelated progression/trait work held.

## Local private-source recovery receipt — 2026-12-21 Central

Owner-supplied Windows PowerShell and Docker terminal results, reviewed in conversation (not independently executed by the assistant), establish the following for the Town blocker at canonical checkpoint `55a60ab2bf7e643e079b64588e8b8fc516afbff9`:

- The existing private source archive and its 550-entry SHA256 manifest were found locally; owner reported 550/550 size and SHA256 checks passed, zero failures. The original schema and ACL laboratory containers remained stopped, separate persistent volumes, network mode none, no published ports, restart disabled.
- A new working volume was copied from the stopped schema lab with the original volume mounted read-only. Both reported 73 MB; PG_VERSION present. A separate working container started without networking, TCP listening or preloaded libraries, default_transaction_read_only=on. Reported server version PostgreSQL 17.12. Original laboratories and existing local Supabase stack were not changed by these commands.
- The restored schema database contains public.complete_craft_plan_v1(uuid,uuid), private.complete_craft_plan_v1_impl(uuid,uuid), and private.complete_enchanting_craft_plan_v1_impl(uuid,uuid). Initial Windows shell text capture mismatched the two private definitions; an encoding-safe Base64 transport decoded as UTF-8 resolved the mismatch. All three installed definitions matched the verified archived files case-sensitively after CRLF normalization and trimming trailing whitespace, with equal character counts. This is definition equivalence for those three functions, not byte-for-byte identity of the complete database, not a full restore/recovery test, nor signed Town transaction acceptance.
- Exact executor source is therefore available in owner custody. The local copy is an inspection environment, not an active signed Supabase test stack. Keep private source, credentials, raw hashes, campaign data and local paths out of public artifacts and cloud model/tool output. A separately authorized writable disposable environment with synthetic data and genuine signed sessions is still needed. A local agent must be qualified before granting private access or autonomous writes; do not automatically reactivate agents or expose the lab over the network. Continue the approved bounded Town assignment using private-local execution and sanitized evidence. No Town runtime or SQL changes, fee/roll implementation, production activation, main merge, complete recovery rehearsal or PR retirement claimed.
