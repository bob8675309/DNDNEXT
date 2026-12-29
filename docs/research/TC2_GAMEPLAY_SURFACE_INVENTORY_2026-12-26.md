# TC2 — Gameplay surface inventory and command contract continuation

2026-12-26 Central · source-only research · owner canonical branch

## Checkpoint

Main `53f70cc10a5f5b39067ac73deb7fdb383310eb51` (normal #426 research-only merge); canonical parent `9a4939dde1b5598af3bccae7d77df70e15e13f42`, zero behind main. Current production build metadata points to main and is READY; this is not gameplay acceptance. The canonical parent completed five applicable push jobs: [signed Profile/Story](https://github.com/bob8675309/DNDNEXT/actions/runs/52003086054/job/160787677527) (actual joined cleanup and disposable stop), [crafting source](https://github.com/bob8675309/DNDNEXT/actions/runs/52003086054/job/160787677724), [PDF](https://github.com/bob8675309/DNDNEXT/actions/runs/52003086054/job/160787677795), [tactical preservation](https://github.com/bob8675309/DNDNEXT/actions/runs/52003086070/job/160787677480), [documentation](https://github.com/bob8675309/DNDNEXT/actions/runs/52003086102/job/160787677692). Main post-merge handoff and tactical preservation checks also completed. Earlier #423–426 evidence remains authoritative for its exact tested source and fixture limits; no repeat execution absent drift.

## Reuse the contract, do not create a competing ledger

The [existing P1.2 command contract](../P1_2_Command_Replay_Contract_2026-11-01.md), [TC1 admission research](TC1_ADMISSION_CANDIDATE_2026-12-26.md), [transaction recovery](SPELL_TRANSACTION_AUTHORITY_RECOVERY_2026-12-26.md), [reaction composition](SPELL_REACTION_AUTHORITY_COMPOSITION_2026-12-26.md) and [source reconciliation](https://github.com/bob8675309/DNDNEXT/blob/cbe28b8c6eae7ce9a3c906fc8d2a9085e7bb053a/docs/research/SPELL_PR309_PR312_RECONCILIATION_2026-12-26.md) govern. This checkpoint adds a bounded source-literal inventory, deliberately **not** a new runtime command format, migration, second ledger, or adapter.

Source references below were inspected from the canonical parent, and the nonexecuting inventory validator was run against copies of those seven files in an isolated Linux workspace with Node 24.24.0.

| Surface | Versioned literal names |
|---|---:|
| `pages/encounters.js` | 4 |
| `pages/encounters/combat.js` | 26 |
| `pages/encounters/play.js` | 5 |
| `pages/encounters/live.js` | 6 |
| `pages/encounters/multiplayer-smoke.js` | 5 |
| `pages/encounters/smoke.js` | 7 |
| `components/TacticalCharacterResourceBridge.js` | 1 |

[Machine-readable inventory](../../scripts/fixtures/tc2_gameplay_surface_inventory.json) classifies 40 unique names, of which 25 are gameplay command names (18 spell RPC names and seven other command names), six lifecycle/staging names, four excluded map workshop names, and five read/profile names. Repeated names across surfaces are deduplicated in the classification. This is lexical scanning of double-quoted versioned names, not an AST call graph; dynamic server dispatch, other client files, database writers, aliases, triggers, and historical Admin effect entry points are not exhaustively mapped. Map workshop entries are recorded only to distinguish scope, not changed.

Local command: `node scripts/validate_tc2_gameplay_surfaces.mjs`. PASS: seven surfaces, 40 distinct names, 15 categories; five intentional drift controls passed (duplicate category, unclassified name, absent surface literal, duplicate surface and renamed literal). No network, DB, React mount, permission evaluation or production interactions are required by this test. Source scripts are not imported into runtime.

## Planned coordinated acceptance

| Domain | Current direction and next witness |
|---|---|
| Core actions, attacks, saves and movement | Retain original P1.3 and existing command APIs; exact schema-bound gameplay operands and outcome parity. Verify ordinary action/turn advancement and no partial state under rejected commands. |
| Spell and resource composition | Retain all 19 original adapters and 48 pinned validators; assignment/source qualification, selected spell slot, distinct targeting modes and action economy belong to the existing P1.2 contract. Keep selection and actual settlement separate. |
| Reactions | Preserve the one-window resolution semantics and original Pass/Attack, movement continuation and turn-end baselines. |
| Encounter lifecycle | Apply owner decision that paused encounters keep reservations. Existing TC1 active-only fixture does not yet establish this policy. Verify pause/continue/termination/removal and resource consistency before any candidate promotion. |
| Automated actions and GM interventions | Explicit authorized scope and accountability; ordinary gameplay constraints apply except explicit GM gameplay overrides. No autonomous actor or credential activation. Keep identity, campaign boundary, transaction integrity and audit requirements. |
| Current application and storage | Preserve the shared Profile/Story and resource bridge behavior; no source replacement or new production grants. |

The inventory is an initial TC2 source-preflight slice. It does not prove a complete writer graph, signed command acceptance, full-schema transactional behavior, production schema parity or deployed changes. Further work should extend this evidence into the current writer and resource coverage before a coordinated disposable test candidate. Use the existing P1.2 contract and existing real signed suites instead of inventing a separate authority system.

## Next bounded task

Reconcile the existing gameplay family inventory with the already-preserved P1.3 fixtures and resource-bridge sources; design and test paused-reservation lifecycle behavior in an isolated fixture without changing checked-in runtime SQL or UI. Record explicit outstanding coverage rather than claiming the full TC2 package has passed. Production activation, hosted SQL, changes to protected maps, agent activation, held PR closure, and merges remain outside this checkpoint.
