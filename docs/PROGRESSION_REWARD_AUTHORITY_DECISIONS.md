# Progression reward authority — owner decisions, 2026-12-05 Central

Status: explicit product decisions; implementation and production activation not approved by this receipt alone. Applies to the canonical character progression workstream. Supersedes earlier proposals to restrict XP awards to campaign managers or negative XP to administrators only.

## Owner-approved requirements

- Administrators, authorized GMs/DMs, and character owners/editors may award XP.
- The same authorities may remove XP.
- Character owners or authorized editors complete earned level-up.
- Support both XP and milestone advancement.
- Support party-wide and individual XP rewards.
- Timestamp XP and rewards, track who awarded them, and send the records to the admin tracker, analogous to crafted-item tracking.

Scope must remain tied to existing server-validated permissions: ownership/edit access is not global authority over other characters. Inventory-only or combat-only delegation does not implicitly confer progression authority. Explicit GM/DM authorization must be resolved from authoritative campaign permissions, not from client UI labels. These are implementation safety constraints, not evidence that the existing roles schema already supports them.

## Proposed engineering contract (not additional owner decisions)

Use the existing canonical progression and event history as the balance and acquisition authority. Design a separately versioned reward operation rather than silently altering the original signed XP RPC. The historical RPC's admin-only negative restriction and GM/DM denials remain valid historical regression evidence, not the desired final contract.

- Server-issued or client-generated durable logical request identity with server-side uniqueness, payload binding and consistent acknowledgement; a deliberate new reward receives a new identity. Keep identity design pending acceptance; do not use amount/reason deduplication.
- Individual and party rewards share one authoritative operation and per-recipient records. Proposed default: preview explicit recipients, authorize every recipient, reject the entire batch if any recipient is unauthorized; no party membership expansion from a character edit grant. Amounts per recipient vs total split and party recipient selection require owner confirmation.
- Proposed audit record: server timestamp, verified awarding account ID, recipient character ID, award/removal/milestone kind, signed delta, reason, previous and resulting XP, request/batch identity and relevant event links. Preserve original history; corrections are new events rather than overwrites. Server audit record and balance changes must share a transaction. No direct client writes to audit records. Existing zero floor/no automatic delevel behavior preserved pending explicit contrary decision.
- Admin tracker must show actor, timestamp, recipient, amount/reason, group association and outcome. Existing pages/admin/activity.js reads get_recent_site_activity_v1 and currently represents account/visitor activity, not a confirmed gameplay reward or crafted-item ledger. Do not repurpose that privacy-minimized visitor tracker without identifying the intended gameplay tracking surface and compatible access contract. Investigate actual crafting receipts and existing tracker before deciding whether to extend a shared projection or add an admin-only gameplay tab. No new UI is approved merely by this design.
- Milestone advancement should reuse canonical level-up review and acquisition authority, not direct level overrides. Milestone award authority, campaign mode switching, coexistence of XP and milestone eligibility, and duplicate milestone identity need design/owner confirmation. No automatic encounter XP or milestone mechanics are implied.
- Actor identity and timestamps are derived server-side. Track party operation and per-recipient records together without leaking private character data to unrelated users. Real-world timestamp required; optional campaign-world timestamp is a proposal.
- No mounted XP or milestone controls until authority, transaction, audit and downstream acceptance gates are met. No production SQL, protected map/combat changes, paid services or deployment under research authorization.

## Acceptance and open questions

1. Retain original July/August lifecycle, original XP historical tests, full source import, guarded Class and all protected-state regressions.
2. Reconcile recovered persistent-choice wrapper and current completion authority separately; historical public review is not current production parity.
3. Establish actual party/campaign permission and gameplay audit source contracts; determine admin tracker target.
4. Resolve durable request identity, concurrency/revocation and failure handling through approved defensive design and ordinary authorized tests; do not repeat declined reproduction.
5. Clarify party distribution (per-recipient amount or divided pool), whether owners/editors may award milestones as well as XP, and intended admin gameplay tracker surface. Until confirmed, these are held policy choices.
6. Signed disposable acceptance for each final authority, individual and party accounting, immutable actor/time audit, denied normal unauthorized requests, protected sibling state and canonical level-up parity before any release decision.

## Additional owner selections — 2026-12-05 Central

Confirmed in the follow-up (both distribution methods selected; same milestone authority selected; unified tracker selected):

- Party rewards support per-character awards and split XP pools.
- Milestone grants use the same authority as XP awards: administrators, authorized GMs/DMs, and character owners/editors within their authorized scope.
- Unified administrative gameplay tracking with separate categories for XP, crafting, item grants, currency and other gameplay transactions. Preserve the existing privacy-minimized account/visitor activity view.

These choices supersede the earlier open questions about distribution mode, milestone grant authority and tracker organization. They do not approve deployment or imply global character control.

Source investigation: existing AdminCharacterPermissionsPanel and July 21 RLS distinguish can_edit, can_inventory and can_convert. The June crafting hardening source records craft_plans creator/completion attribution and crafting_attempts; these are source records for a future audit projection, not yet proof of a shared gameplay ledger. The account activity page is not that ledger. Repository filename and code searches did not establish canonical party_id, party_members, campaign_id or campaign_members tables. This is a search result, not proof of hosted schema absence. Use explicit recipient selection in the research candidate, never infer party membership from active accounts.

New pure allocation research candidate: exact signed integer requested deltas, canonical UUID recipients, duplicate rejection, per-character and split conservation, JSON-safe bigint strings. Proposed bounded batch cap 100; reject pools smaller than recipient count; distribute remainder one XP at a time in explicit previewed recipient order. These are provisional engineering defaults, not additional owner decisions. A deduction's requested delta is not its actual committed delta after the zero floor. No authorization, database, request ledger or milestone completion behavior is implemented by the arithmetic helper.

Remaining decisions: how a milestone interacts with XP already earned or pending at the same threshold (including whether multiple milestone entitlements may queue); remainder/recipient ordering and selection UX; whether to capture a campaign-world timestamp as well as the real server timestamp. Existing request identity, recovered helper discrepancy and release gates remain.

## Further owner decisions — separate modes and queued milestones

Explicit owner choices: separate campaign XP or milestone modes; allow multiple queued milestone rewards; record real-world and in-game world time; allocate split XP remainder in previewed recipient order. These supersede the earlier held milestone/rounding/time choices. Prior authority and unified gameplay tracker decisions remain binding.

Proposed implementation: milestone entitlements are individually identifiable and durable, with one earned level per entitlement. Queue ordering uses server-assigned durable sequence, not real or campaign time (either clock can have ties or corrections). No XP mutation on milestone grant. Review binds one pending entitlement; opening, rereading or cancelling cannot spend it. Consume only alongside successful canonical level-up transaction. No automatic level skips. Proposed capacity limit current level + pending count <= 20, reject entire excess grant rather than silently discard. XP mode uses XP thresholds, milestone mode uses entitlements; no automatic conversion between modes. Existing XP is retained. Switching modes with pending or open reviews requires separate design/owner decision, not implemented. Explicitly decide how to handle milestone removal/correction and dormant XP/queued entitlements before activating controls.

Source evidence: hooks/useWorldClock.js (4584ed65a7f06ee179b24ce69955869fd3cee61c) reads public.world_state id=1 and interpolates client render time; audit captures authoritative stored world_time, not that display extrapolation. Real timestamp and world snapshot must be captured by the server, not provided by reward client. No world clock edits. Missing world clock behavior remains a design choice. Original August review checks pending_level_up and retained historical v5 completion source checks XP against next threshold and recalculates pending based on XP; shared mode-aware eligibility/consumption must be reconciled in both, including existing invalid-review trigger. Do not set synthetic XP solely to bypass those checks.

Pure research candidate projects mode-aware eligibility, next entitlement binding, capacity and requested milestone grant accounting from hypothetical validated snapshots. It does not create ledger records or spend entitlements. Tests pin the original XP threshold schedule, assert independent modes, queue order, nonmutation, multiple rewards, level-20 ceiling and input integrity. No application import, hosted SQL, mode switch or completion activation. Remaining server design: campaign settings and authorization source, durable request identities, immutable audit projection with both timestamps, atomic queue grant/consumption and existing release holds.

## Owner decisions — campaign settings and corrections

- Administrators and authorized GMs/DMs may manage campaign advancement mode.
- On mode change preserve XP and unused milestone entitlements, deactivate the inactive method, and require open reviews to be resolved first.
- Authorized reward managers may revoke unused milestones, but completed levels are not automatically reversed.
- If authoritative world time is unavailable, allow reward with server real timestamp and explicit unavailable world timestamp.

These supersede earlier open choices. Campaign membership/GM authorization source is still not established; do not invent global GM authority. The mode setting must be server managed. Proposed technical issue: XP advancement while milestones are dormant can leave more unused entitlements than remaining levels. Do not discard or silently consume them; decide whether to suspend excess or block reactivation until corrected. The earlier pure projection assumes no surplus; it is not sufficient to handle all mode switches. Proposed correction behavior for entitlement bound to open review is to require review cancellation or transactionally invalidate it; no implementation yet.

Rollback-only persistence candidate in scripts/integration/c33-canonical/reward-persistence-research.sql: separate private research schema for actor-scoped request identities, per-recipient XP accounting, individual grant identities and single terminal disposition rows. Both clock states are constrained, server-default real timestamp; receipt references are historical IDs pending deletion/retention policy. Original grants retained when a terminal resolution is recorded. No callable RPC, server authority, immutable writer enforcement, request replay result, canonical completion/XP balance mutation, real clock read or actual mode switch. A test in existing disposable Forge fixture uses synthetic privileged storage writes in one transaction and rolls back schema, then checks canonical character/session snapshots. This is a storage contract, not signed reward writer acceptance. No deployment.

Next: verify PG17 storage constraints in actual CI; decide dormant surplus policy and explicit campaign-manager grants; design transaction authority and mode settings, durable request binding/acknowledgement and audit projection. Cross-row totals, grant counts, FIFO consumption, permission checks, actor derivation, timestamps, event binding, terminal transition and concurrency still require actual server writer acceptance. Preserve prior historical evidence and recovered wrapper hold.

## Owner decisions — explicit campaign grants and atomic rewards, 2026-12-06 Central

Owner confirms: administrator explicitly grants campaign-management permission through permissions panel; retain surplus dormant milestones including at maximum level; revoking a milestone bound to an open review automatically cancels that review and notifies the character owner; all recipients in a party reward must pass validation or none is rewarded.

These supersede prior open choices. Preserve all entitlement records and cap advancement at 20; accepted initial pure milestone projection still rejects surplus snapshots and needs a narrowly updated regression. No global GM/DM permission based on role. Repository searches did not establish a general notification inbox or canonical campaign membership; trade requests are not a confirmed general notification service. Notification must be durably enqueued with the cancellation/revocation, with verified owner recipients, and delivered through a subsequently accepted channel. No silent notification success claim.

New signed research XP writer is restricted to the already-established admin/edit predicate, fixed XP-mode fixture; ordinary owner/editor deductions are the new approved behavior, and party split uses ordered allocation. It inserts request, recipient and linked canonical XP event records and reads authoritative world clock if present; server identity/time and zero floor. All recipients are checked before writes. The request identity is unique but repeat submissions are rejected rather than acknowledged with a stored receipt; replay reconciliation and shared permission/mode synchronization remain release gates. No GM/DM grant activation or milestone writer, no notification implementation, no mounted controls. Existing original XP RPC remains unchanged. Disposable SQL only; synthetic storage witness remains separate.

Previous 9822bef6ec55 storage witness passed in six green Forge jobs. Overall 4/5 workflows; canonical application signed-profile job failed at local port 54322 bind before signed test execution, all source tests green. Record this as infrastructure failure, not full acceptance; do not edit other-agent CI scope. Exact new CI pending.

## 2026-12-06 — surplus projection implemented in research

The previous rejection of surplus snapshots is superseded by the owner's explicit retention policy. Projection now retains all supplied unused entitlement records, reports surplus count, clamps capacity for new grants to zero and exposes no next-level binding at level 20. This is a pure projection only; no grant/consumption writer changed. Three new positive tests replace one obsolete rejection (34 milestone tests total), pending CI. New rewards remain separate from already accepted original-PR integration slices; see [release boundary](https://github.com/bob8675309/DNDNEXT/blob/cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a/docs/research/C33_MAIN_INTEGRATION_RELEASE_BOUNDARY_2026-12-06.md).
