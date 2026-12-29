# TC2 — Paused encounter reservation and resource policy

2026-12-26 Central · canonical parent `28918cb83a785e4c6a48d9ad50c30c69f64d7402` · reference-model research only

## Current evidence and approved direction

Main remains `53f70cc10a5f5b39067ac73deb7fdb383310eb51` (#426 research-only merge). The [prior TC2 surface inventory](https://github.com/bob8675309/DNDNEXT/blob/cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a/docs/research/TC2_GAMEPLAY_SURFACE_INVENTORY_2026-12-26.md) is preserved. The parent exact-head CI completed five applicable jobs, and actual signed Profile/Story logs included restoration and disposable teardown. No live schema claim is inferred from Git. No hosted SQL was executed.

The owner's December 26 decision is that active and paused encounters reserve canonical characters until encounter termination or explicit removal, and resume must revalidate current eligibility. Scoped automation and audited GM intervention are future separate acceptance requirements, not part of this executable reference.

## Source reconciliation

| Existing source | Observed behavior at the pinned source | TC2 consequence |
|---|---|---|
| `sql/20260727_03_live_encounter_sessions.sql` | Staging add/edit/remove limited to draft, ready and initiative. | Paused explicit removal needs a separate normal gameplay transition; do not repurpose staging or invent active roster edits. |
| `sql/20260730_08_tactical_durable_encounter_start.sql` and `sql/20260730_09_tactical_encounter_lifecycle_guard.sql` | Staged activation delegates to Start. Status transitions include pause/resume and resolved/archive. | Reservation policy must complement, not replace, the original lifecycle and turn initialization. |
| `pages/encounters/live.js` | GM lifecycle buttons expose start, pause, resume, resolve and archive; staging controls only before play. | Keep the current UI and turn selection; a future paused removal affordance requires coordinated source and acceptance. |
| `scripts/fixtures/tc1_admission_candidate.sql`, `scripts/fixtures/test_tc1_admission.py` | Existing disposable research proves active-only admission, with its original pause/release semantics. | Keep this historical baseline unchanged; new policy merits a separate fixture rather than redefining an accepted witness. |
| `sql/20260802_03_character_sheet_spell_resources.sql` | Persistent slot/use and rest paths, including slot synchronization. | Include ordinary slot use, restoration/reset, limited-use spell operations, rest and synchronization in full writer coverage. |
| `sql/20260802_04_tactical_character_resource_bridge_core.sql` | Activation snapshot refresh and active tactical slot mirroring. | No fresh resources on pause/resume; retain actual resource bridge and verify its refresh against the new rule. |
| `sql/20260802_05_tactical_character_resource_bridge_profile.sql` | Tactical profile reads synchronize persistent spell slots. | Profile refresh is a resource-related path, not assumed read-only for writer analysis. |
| `sql/20260802_06_character_resource_active_encounter_lock.sql` | Sheet-side guards and profile use active-encounter lookup; tactical mirror is active-only. | Ordinary sheet-side spend/restore/rest should remain held for reserved paused characters in the proposed reference. Tactical spending remains active-only. Do not broaden a shared helper blindly. |
| `components/CharacterSheetResourceTracker.js`, `components/TacticalCharacterResourceBridge.js` | Existing lock/read projections and persistent/tactical resource display. | Later changes must preserve lock feedback and realtime behavior; no UI changes in this checkpoint. |
| `scripts/validate_tactical_character_resource_bridge.mjs` | Existing source assertions protect bridge and tactical spell dispatch. | Preserve it unchanged; do not equate its static checks with new reservation acceptance. |

This is a bounded lifecycle/resource crosswalk. It does not cover every writer, permission decision, resource kind, effect or trigger; the pre-existing P1.3 signed fixtures and their historical evidence remain authoritative within their own limits.

## Executable reference

- [Reference model](../../scripts/fixtures/tc2_paused_reservation_policy.mjs)
- [Test suite](../../scripts/validate_tc2_paused_reservation_policy.mjs)
- [Dedicated read-only CI](../../.github/workflows/validate-tc2-paused-reservation-policy.yml)

The fixture derives ordinary reservations from encounter membership and status, not a separate persistent allocation store. It operates only on synthetic in-memory game data. It is intentionally excluded from application imports and SQL migrations. It exercises a representative spell-slot counter, not spell execution or all resource types. Input cloning makes rejected model transitions non-mutating; this is **not a database transaction or concurrency proof**.

Local Node 24.24.0 `node --test scripts/validate_tc2_paused_reservation_policy.mjs`: **16/16 tests passed (15 behavior cases plus 13 exact Git source identities in one test)**. Local additional temporary mutations rejected loss of paused reservation, source drift, and accidental round advance on pause. The pristine fixture was restored and rerun successfully. Workflow YAML was parsed and path sets checked locally. New workflow has read-only contents permission, no database or runtime credentials, no deployment, and no change to pre-existing CI.

## Decisions and limits

- Paused reservation holds ordinary sheet restoration in this fixture. This is the conservative application of the owner reservation decision to existing spell-resource ownership, not authority to change production. GM-authorized exceptional gameplay corrections remain separate audited work.
- The model explicitly releases a removed non-current-turn participant in a paused encounter. The existing staging removal API and UI do **not** support paused removal. Removing the current turn owner requires a defined continuation rule; the model does not select a replacement, consume or reset a turn, or silently resolve a session.
- Existing resume revalidation, resource mismatch handling and historical overlaps require actual source-backed acceptance. The model refuses mismatch or ineligible resume without changing state; it does not choose automatic recovery of historical data.
- No local PostgreSQL server/client or Docker was available in this execution environment. This checkpoint is **reference and source continuity only**, not a PG16/17 result, signed acceptance, full writer graph, or gameplay activation.

## Next bounded work

Use the existing TC1 and resource-bridge test lineage to prove pause reservation, competing activation, continuation, ordinary resource hold, release, and no partial state in a disposable PostgreSQL environment. Establish the current-turn removal policy first if that case is included. Keep existing signed regression evidence and 19 original spell adapters/48 pinned validator identities. No live SQL, map edits, agent activation, held PR closure or runtime promotion until independently approved.
