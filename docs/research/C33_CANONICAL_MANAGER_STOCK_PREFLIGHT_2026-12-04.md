# Canonical manager stock integration — source preflight, not activation

2026-12-04 Central. Owner requested interactive continuation after Codex usage limit. Base 91dd40b40cee610f05de9aa794fd533447e2d9fb; accepted commerce executable 188471c7e2acfb30eeaa4edad06d6dcc2a175550. Main 28b11e4dc13b5fb7a1a257f350b70e87cbb0c73a. Exclusive primary branch; no Agent A writes. No hosted SQL, deployment, paid execution, protected map/Town or production migration.

## Independent evidence

- Combined Inventory and Commerce job [145307080260](https://github.com/bob8675309/DNDNEXT/actions/runs/47408979731/job/145307080260): all eight commerce markers and six Inventory markers, inherited 10D–10F, explicit cleanup inspected.
- Agent A head 4d6789f14d882ce8efa14a85bbcbf5c9abc9365b: [145289338459](https://github.com/bob8675309/DNDNEXT/actions/runs/47403926072/job/145289338459) actual signed log contains both ORIGINAL and GUARDED SET-CAS-SAME-MERCHANT markers (one POST, conflict shown, buyer effects preserved), both switched-merchant SET markers, delta/auth and reroll missing/role/switch markers, final B12-SIGNED. The job title is not a reliable description of executed steps. Same-merchant explicit subsequent refresh/retry remains a separate test.
- Separate [145289338729](https://github.com/bob8675309/DNDNEXT/actions/runs/47403926161/job/145289338729) failed T39 at "Starting equipment must reference the selected Background." Not a B12 failure. Two trusted audits returned startup_failure with no executed jobs. Agent A retains its branch; no entire-head green claim.
- Source pin ce2e0cee3b33fa2c665db96b24189debe0d1947b; Agent A B12 runner changed from 6cd8ce2f4d8a5b2598e6ec61a793b5ea69cf81bc to 09b7d0ae5845a5be01cb51399de94b207009991d. The B8, B9, B10 and B11/B12 overlay blobs below match both trees.

## Exact dependency crosswalk

| Contract | Original source blob | Integration requirement |
|---|---|---|
| B8 quantity SQL | f99b7f0dc3047b554d6c57fed6614fca7ed3feb8 | delta current locked qty; set qty + updated_at; seller SHARE then stock UPDATE; current exact manager role |
| B9 reroll extractor | 7e456d608e88fe7fd1b6fb68e53138d085ee62dc | Oct16 source c804ccd4ea3c1746ad114daa18af8f173bf02128, source selection helpers, seller UPDATE before shelf mutation; preserve explicit count and source default |
| B10 add/remove/dump SQL | 68475518e8aa870c4ef0d7415c7716b36c84bedb | complete whole-row and sorted full-shelf CAS, seller UPDATE first, no raw fallback |
| B10 bulk extractor | 1dfc592384d1d5fc97741c367bc9668b3cb70f96 | campaign-wide stable ID order and rollback; held separate |
| B11 stock overlay | 9622f33fb9f659be20a039c3a4723b18730873ea | original scoped manager commands and stale snapshot failures |
| B11 pending overlay | 7f7eced1288df0be762342205219008f5fd2aeb0 | pending action generation; no old response state publication |
| B12 quantity/reroll overlay | 14d1b2b6f38a6bee59f46dfc5f2c0035cca76f5f | original+guarded signed async boundaries; no PATCH, delete/insert fallback |
| T29 role candidate | c87a71603feb81a50886a5a59b9a0036206818f8 | exact live-role recheck; distinct wallet/stock permission |

## This increment

Add unmounted pure RPC command adapter utils/c33MerchantStockCommands.mjs and seven Node tests. Exact B8/B9/B10 arguments; JSON clones complete snapshots; binds row selection to merchant; validates response shapes; separates known server rejections from uncertainty; checks scope before dispatch and after response; no retry/fallback. Caller must supply verified actor-pinned client, serialize commands, ensure shelf is complete (not filtered), preserve uncertainty across relevant UI transitions. B8 server signature does not accept expected seller ID: client binding is not a new server guarantee. Snapshot cannot prove hidden rows absent; server full-shelf CAS authoritative. No permissions or SQL installation.

Existing Inventory/Commerce CI also runs focused Node tests; no existing assertions or signed gates removed. Five direct JS smoke checks passed before publication. Exact Node/CI results pending; no mounted manager or database acceptance claimed.

## Required next executable work

Compose original B8+B9+B10 in existing disposable commerce fixture, preserving exact source hashes, original negative controls, real role checks, selection/recipe and crafted-item helper provenance, B2 buyer and T29 wallet guard, all four Stage 4 policies and retained Forge/Inventory gates. B8 preflight expects private.test_admins and town-presence fixture; reconcile its fixture preconditions explicitly without stubbing false proof. B9 original helper dependencies and B10 bulk/cron compatibility remain held; no invented production body or protected map change. Then mount manager-only controls in canonical non-map Shop via pinned actor generation, one in-flight action, confirmed readback vs uncertain outcomes, explicit refresh after 40001, no automatic retries or raw DML. Run signed manager role/revocation/quantity/set/add/remove/dump/reroll and buyer contention witnesses. Manager stock read visibility, wallet administration, campaign bulk toggle and scheduler integration remain separate gates until proved. Do not enable adapter without composition.

Owner policy permits moving-merchant purchases; do not infer camping policy from historical comments. No production approval.

## Interactive continuation — canonical B8 quantity composition (validation pending)

Base 252855599fb865113ee17e5eba844ade61e2ec03. The [adapter workflow](https://github.com/bob8675309/DNDNEXT/actions/runs/47414205283/job/145325467075) executed all eleven Node tests (11 pass, 0 fail). Signed suite never reached PG17: Docker could not bind host 54322 (address already in use). Cleanup succeeded. Retained Forge, privacy, spell preservation and docs workflow conclusions were success. Do not label the new signed job green or terminate a listener of unknown ownership. No agent changes: A remains independent at 4d6789f14d882ce8efa14a85bbcbf5c9abc9365b, B at 471eea3fd769ec1e275e1ad76193f19bd6145ddd and C at 29600738c7f0219fda6552efd69f3b9983d84ca7 when checked.

The new merchant-stock-quantity-signed.mjs stages B8 only after the existing original 10D–10F, six mounted Inventory and eight Commerce markers. It checks the original held Git blob, substitutes ONLY the two historical scratch town/test_admins preflight sentinels with canonical 10F/four-policy, T31 and wallet preconditions, checks the reverse replacement and installed pg_proc.prosrc against the exact original body, retains original ACL/guard, and checks that B2 and T29 definitions are unchanged. This is a transparent source-derived preflight, not an unchanged execution of the original full B8 runner. No fake town or admin table. New independently signed actors exercise all three manager roles, player/anon/nonmerchant/invalid denials, raw PATCH denial, zero row, same-merchant buyer CAS rejection (one POST), deliberate fresh read and SET, concurrent buyer and delta, same-token GM demotion and protected-row preservation. The code uses the unmounted adapter against actual local PostgREST. Six new markers required; no UI activation, no B9/B10 installation, no hosted SQL. Exact-head CI remains pending.

B9/B10 follow separately: the historical B9 fixture uses a synthetic merchant_alchemy_crafted_payload_v1 fallback and its own items_catalog. Resolve original helper and catalogue dependencies without overwriting canonical fixture data or claiming synthetic parity. B8 function signature still lacks expected seller ID; browser binding is not server CAS on owner. A's original B12 job and separate T39 red remain preserved.

Next: read actual B8 workflow/markers. If red, fix only demonstrated cause without weakening checks. If green, compose original B9 and B10 with explicit dependency provenance and mounted controls; do not jump to production.

### B8 first exact-head failure and correction

Executable 72184a942e0458db24cdfa82323d1ad6020ccb2d, [job 145338982610](https://github.com/bob8675309/DNDNEXT/actions/runs/47418070364/job/145338982610): all 11 Node tests, source setup, PG17/Auth, original 10D–10F, six mounted Inventory and eight Commerce witnesses passed; B8 stopped before installation at its fail-closed preflight. Cleanup passed. Other four workflows green. Source comparison found the canonical replacement predicate incorrectly named the P14 batch dispatcher with five arguments instead of its actual six (uuid, uuid[], text, text, text, text), as independently pinned in both existing fixture and commerce installer. Correct that predicate only and add labeled prerequisite checks for all existing guard conditions; do not remove any prerequisite or alter original B8 function body, ACL or acceptance assertions. Other possible guard failures remain untested until new CI. No manager UI activation or B9/B10 expansion. Exact-head rerun pending.
