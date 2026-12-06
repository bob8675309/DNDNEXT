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
