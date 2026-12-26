# Spell transaction and encounter authority recovery — 2026-12-26

## Scope

CI-only successor to #423, direct main d06630c63d244d874fe72cfeb1e094d9b9fccb97. Original held #312 at 26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254 is sparse-checked-out in a separate directory with no credentials retained. All 26 byte identities are pinned by the validator; the historical input is not merged. The July Guiding Bolt SQL is shared with #309; the other 25 are #312 additions. No migration, public grants, mounted UI, or live database modifications.

## Differential acceptance (pending exact-head execution)

| Gate | Evidence type | Required behavior |
| --- | --- | --- |
| v11 original | PG16 mock identity | Preserve the two documented replay/grant weaknesses, no claim of security |
| Guarded transaction | PG16 mock identity | Reject foreign, changed, hidden, revoked, pending replay and malformed grant |
| Integrated transaction | PG16 mock identity | Fire Bolt, Poison Spray, Guiding Bolt; once-only action, slot, ledger, log/version; concurrent identical and competing request |
| Shared lock/resource model | PG16 miniature | Encounter-first serialization and two-encounter single persistent spend; losing snapshot rollback |
| Delegated control and core actions | PG16 mock identity | Explicit control, no ghost permissions, original actions, once-only replay, wrong owner/intent/revocation denial |
| NPC authority/core differential | PG17 genuine local JWT | Signed delegated cast contention, profile/secret/read RPC isolation, original unsafe core action replay reproduced, private candidate denies wrong owner/intent/revocation and untyped requests |

Both jobs run the original source, not a replacement model. Historical baseline GREEN is deliberately insecure behavior reproduced successfully. Auth and PostgREST are disposable, no external project binding. Require teardown markers on completion.

## Release blockers

The integrated spell candidate locks caster before encounter; core action uses encounter-first and a disposable typed request-intent column absent in the historical production schema. Mixed lock order remains unsafe. The 22 spell RPC census and non-ledger resource paths require coordinated review, canonical typed request intent, replay visibility and authorization, reaction timing, resource serialization and current live fingerprint verification separately. Single-class scaling is not total-character-level authority; no new level is inferred from sheet JSON. Signed reduced fixtures are not full production schema or generic spell interpreter acceptance. No grant or exposure authorized.

Original research: [Fire Bolt authority](https://github.com/bob8675309/DNDNEXT/blob/26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254/docs/Spell_Recipe_P2_Fire_Bolt_Authority_2026-10-31.md), [shared lock graph](https://github.com/bob8675309/DNDNEXT/blob/26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254/docs/Spell_Recipe_P2_Shared_Encounter_Lock_Graph_2026-10-31.md), [non-ledger resource audit](https://github.com/bob8675309/DNDNEXT/blob/26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254/docs/Spell_Recipe_P2_NonLedger_Resource_Audit_2026-11-01.md), [core action candidate](https://github.com/bob8675309/DNDNEXT/blob/26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254/docs/Spell_Recipe_P2_Core_Action_Candidate_2026-11-01.md).
