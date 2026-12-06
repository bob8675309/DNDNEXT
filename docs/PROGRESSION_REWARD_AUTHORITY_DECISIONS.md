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
