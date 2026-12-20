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

Use recipe-specific baseline duration and DC, with instant, short-rest-length (~1 hour), long-rest-length (~8 hours), one in-game day (~24 hours), and exceptional multi-day as candidate tiers. Example: a base DC 15, eight-hour craft would be DC 20 at the one-hour tier or DC 10 at the one-day tier. A ±5 modifier changes the chance of success by 25 percentage points on an ordinary d20 check when neither probability is capped. Recommend allowing at most one adjacent tier adjustment in either direction initially, with per-recipe minimum duration and DC limits; multi-day tiers should not become routine exploits. Exact tier lengths, allowed tier steps, caps, minimums, exceptional-project eligibility and actual rest requirements remain balancing decisions rather than approved implementation details.

### Engineering acceptance considerations (proposed)

- Derive start/due/eligibility from authoritative campaign world time (not client or wall clock). GM world-time adjustments must be reflected without duplicate completion, premature delivery or reversal of a settled transaction. Forward/backward jumps and pauses need explicit acceptance; due time alone is not authorization to mint.
- Collection requires server-validated intended recipient, appropriate location/presence, and interaction with the actual crafter. Do not grant remote pickup merely because a record or profile is visible. Preserve reserved crafter inventory custody until the authorized collection atomically transfers existing output; test lost/repeated requests, concurrent pickup and location changes.
- Preserve the five prior owner-approved rules. Self-crafting, third-party pickup, moving/unavailable crafters, failure consequences, payment/material reservation timing, and authority for the actual attempt and roll are still to be reconciled with source and owner intent. 
- This is an owner-decision documentation update only; do not expand the ongoing Forge market assignment, change runtime/schema, activate production, merge main or retire held PRs.
