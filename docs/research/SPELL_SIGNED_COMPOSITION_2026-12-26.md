# P2 signed execution recovery — 2026-12-26

This is a CI-only recovery, not a runtime merge or approval of an RPC. Original draft heads #309 `a24006624380570bd693a768e97a0c689f1d42b5` and #312 `26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254` have 17 identical source blobs. A narrow, credential-free historical checkout is used only in disposable jobs; no held SQL, UI or grant is copied into main. Main's previously landed signed assertion helper is byte-identical and checked against the original. Genuine local GoTrue/PostgREST acceptance is distinct from PG16 mock-claim tests.

| Gate | Intended witness |
|---|---|
| PG16 original | Atomic executor, competing lock orders, pending request timeout, identical retry/race, role bridge negative cases; synthetic claims are explicitly not signed Auth. |
| PG17 original | Two real signed users, denial, exact replay and changed intent, permission grant/revocation with unchanged JWT, repeated-beam equipment resistance/flat reduction/vulnerability/immunity, cover/LOS and profile recomputation. |
| Current shared projection | After original PG17 harness succeeds, one read-only local receipt query compares registered ward and immunity casts (four beams) to current vitality projection with independently known fixture HP, temp HP and force-affinity inputs. Command result equals combat-log receipt; sequential HP/temp HP, resistance, flat reduction and vulnerability agree. The historical reduced fixture lacks max HP; 200 is only the known seed and projection bound, not a canonical max HP assertion. |

## Exact held source identities

- `scripts/fixtures/generate_eldritch_blast_local_auth_fixture.mjs` — `068915cbb42ec53a238b7b8782171d4cea70fbd6`
- `scripts/test_eldritch_blast_local_auth.mjs` — `18a1add79e10876332ecb7febd39085dabce42ea`
- `scripts/lib/eldritchBlastSignedInAssertions.mjs` — `ac8243452d2d880f4274744316d81ee7beaa4034`
- `scripts/fixtures/eldritch_blast_candidate_pg16.sql` — `847bceefaf32c7160a9bb8f56b693c390bda2214`
- `scripts/fixtures/eldritch_blast_production_damage_pg17.sql` — `46651a2fc13b0b5471d58b57ef9ce654611da7c2`
- `scripts/fixtures/eldritch_blast_production_targeting_pg17.sql` — `3d862dd2d13207dcc953698fc9b32bff2889655e`
- `scripts/fixtures/eldritch_blast_production_profile_pg17.sql` — `bfb719792e36729d4693de33f77011f9eaec8773`
- `scripts/fixtures/eldritch_blast_activate_profile_pg17.sql` — `e9a17e5a053ef90337160495f08b4e00404022d2`
- `scripts/fixtures/eldritch_blast_activate_targeting_pg17.sql` — `a6f4376c92eeb5945c545eef6896a4b1c51f2c77`
- `sql/candidates/20261029_eldritch_blast_atomic_candidate.sql` — `a41e34c545e7c84c607b383061847b048fa1a764`
- `sql/candidates/20261030_warlock_cantrip_damage_bonus_candidate.sql` — `6530385a146685bfd58bc1d2bf4659729d600dce`
- `sql/candidates/20261030_eldritch_blast_authenticated_bridge_candidate.sql` — `26f26401b7e2e0522f85b25e1293e00a252a0c7a`
- `sql/candidates/20261031_tactical_spell_profile_known_metadata_candidate.sql` — `c5eb49b26b1bc1b84f3a23f177d01e8998ef58e5`
- `scripts/fixtures/eldritch_blast_candidate_race.sh` — `cbdca229d49602c0f3b1e5fd6f020a266aa477bb`
- `scripts/fixtures/eldritch_blast_lock_contention.sh` — `94e1c0eb4aab4e59e0875c0d30dda2c9050344cf`
- `scripts/fixtures/eldritch_blast_pending_lock_timeout.sh` — `0bf7b5c619c8ceed487bfcfc59eeb7923d3c8cca`
- `scripts/fixtures/eldritch_blast_auth_bridge_pg16.sql` — `2da2d583243b662f9ea6d6f01a71a94cab66925c`

The fixture-only authenticated bridge grant occurs exclusively in the disposable database, not in the source bridge SQL. No external Supabase credentials, Vercel secrets, campaign data, production SQL, staging flag, or deployment changes are used. Only original historical fixture code and the current shared vitality helper are executed. Fresh databases and teardown required. The genuine signed harness has local endpoint and CI guards; the companion read-only query independently requires the exact disposable endpoint. Supabase CLI version matches the original workflow. PG16 service is a separate ephemeral job.

## Local verification and review boundary

Verified all 17 historical blobs, identical current assertion helper, source fixture generation, signed test syntax and companion self-test (two synthetic casts, six rejected receipt corruptions). Local executor has no Docker or psql; signed and mock-DB claims require actual exact-head GitHub runner logs. The synthetic verifier intentionally does not assert signed success.

Future work: source-qualified Fire Bolt/other route command authority and resource parity; general interpreter integration, actual signed contention and injected settlement failure cases beyond the original separate PG16 fixture; canonical permission/level/condition/reaction boundaries and independent recovery. #309/#312 remain open; historical negative controls and previous main-based 19 adapters/48 validator IDs unchanged. No new spell adapter.
