# C34 C2-B12 — PostgREST stale-CAS conflict and automatic retry release review

**2026-11-21 CST. Design review ONLY. No SQL applied. No runtime client upgrade. No hosted Supabase query, grant, deployment, release, or PR merge.** Draft PR #379 is held; exact full B12 signed browser result remains a separate acceptance gate.

## Observed source truth

1. The **accepted disposable B8/B10 server candidates** raise PostgreSQL SQLSTATE `40001` on a stale quantity, whole-row or whole-shelf snapshot. Signed local PostgREST returned JSON error `{"code":"40001",...}` and **HTTP 500**, which was verified in B11 run [#44887345533](https://github.com/bob8675309/DNDNEXT/actions/runs/44887345533). This is not proof of the unknown installed hosted function body.
2. The official Supabase [PostgREST error-code guide](https://supabase.com/docs/guides/api/rest/postgrest-error-codes) maps database `40*` (transaction rollback) to **HTTP 500**, authenticated `42501` to HTTP 403 and `PGRST202` missing RPC to HTTP 404. The signed local C34 tests validate the first two mappings and deliberately simulate PGRST202.
3. Actual connected GitHub branch `package-lock.json` Git blob `5eebe9b6be13f233a7d8c6311ed6e55aec57fa7a` locks **`@supabase/supabase-js@2.84.0`** and **`@supabase/postgrest-js@2.84.0`** (Next `16.1.6`). This is the pinned current app, not the latest public SDK.
4. The current Supabase guide [Automatic retries with supabase-js](https://supabase.com/docs/guides/api/automatic-retries-in-supabase-js) describes automatic PostgREST retries starting **supabase-js 2.102.0**, **enabled by default**, for HTTP **408, 409, 503, 504** and network failures, **including POST requests to PostgREST RPCs**, with jitter/backoff. This guide warns about exhausting connection pools with overly aggressive retries. **Do not infer that this default exists in the currently pinned 2.84.0 client.**
5. Consequently, a naïve `RAISE ... ERRCODE='PT409'` to change a stale-CAS error to HTTP409 **may trigger automatic duplicate RPC attempts after a future SDK upgrade**. This is especially sensitive for manual add, quantity delta, and randomly generated rerolls. Do not change B8/B10 SQLSTATE40001/HTTP500 or existing accepted RED/positive fixtures solely for cosmetic HTTP semantics.

## Owner-reviewed release design options, NOT decisions

- **Keep `40001` as implemented** until final integration: teach every relevant client and log layer to recognize exact `error.code === "40001"` as a stale snapshot requiring **refresh and deliberate user retry**, rather than interpreting generic HTTP500 as irreversible production failure. Preserve fail-closed UI state on missing/denied RPC. This is closest to tested source behavior, but a generic 500 may still be undesirable for telemetry.
- **Consider a versioned HTTP412 precondition-failed boundary**, not 409, only after confirming PostgREST `PT412` semantics and client retry behavior with the exact installed and anticipated upgraded SDK. Explicitly classify stale full-row/full-shelf revisions as precondition failures and do not auto-reissue non-idempotent writes.
- **Alternatively consider a discriminated typed RPC result** with explicit `ok:false,code:"stale_snapshot"`, but only if ALL readers explicitly check it. A 200 HTTP status otherwise risks silently displaying a rejected action as success; do not retrofit it into existing successful source contracts.
- If choosing **HTTP409**, prove explicit RPC-level retry disablement or robust idempotency keys across every call site and a real upgraded-SDK browser test. Repeated randomized rerolls or server-side stock adds must never commit twice without intentional user action. This proposal is not approved by owner and is not staged as SQL.
- Distinguish a client that received a late response **after a successful committed RPC** from a request revoked/denied **before reaching SQL**. Frontend epoch gating prevents stale painting; it does not abort a committed transaction or provide SQL-level deduplication.

## Mandatory future signed test matrix

Preserve the accepted source exactness and negative receipts. Test unchanged and upgraded lockfile SDKs, a real PostgREST API with intentional `40001` conflicts, network interruption, lost success response, authenticated role revoked mid-flight, moving/camping merchants, simultaneous buyer/delta/reroll and repeated HTTP POST. Capture **request count, transaction commit count, server stock/wallet/inventory hashes, error codes/status and UI refresh semantics**. Require no raw stock-table mutation fallback, no accidental client retry, no double stock addition/reroll, and valid final permission state.

**Boundaries:** All SQL experiments must be disposable PostgreSQL 17 with GoTrue/PostgREST. Hosted function body/grant inspection requires separate owner approval for read-only SQL, and a production change requires full original PR authorization/feature parity, independent encrypted PG17+all 340 Storage object bytes restore and owner release GO. No world-map or paid-agent changes.

### Existing B12 coverage and the next pinned-client case

The [B12 runner](../../scripts/integration/c34/run_t46_p3_p4b_c2b12_qty_reroll_signed.mjs) already holds the real signed stale SET response until after a merchant switch. It checks HTTP 500 and SQLSTATE `40001`, the buyer's single inventory and wallet effect, and suppression of the stale error in the new merchant view. This covers the switched-view outcome. The next distinct control is the same-merchant outcome under the pinned client.

Keep the original merchant selected after the competing buyer commits. Count POSTs to the precise SET RPC from the initial submit through the visible conflict and roster or stock refresh. Verify the stale SET leaves stock at the buyer's committed quantity, with one wallet debit and one inventory receipt. Capture whether the visible quantity reconciles and whether the user can retry deliberately. This tests the current UI without changing error codes, SDK versions or merchant writes. A lost successful response and a future client upgrade require separate evidence.

The B12 signed runner now keeps the merchant selected for a second stale SET and counts quantity POSTs through error publication and busy-state settlement. It checks the second purchase's stock, wallet and inventory effects. The source calls the stock refresh only after successful SET, so the new assertions cover conflict display and request count. Presentation after a deliberate refresh remains a separate check. Exact-head runtime is pending.

### Same-merchant runtime receipt

The [signed B12 job](https://github.com/bob8675309/DNDNEXT/actions/runs/47403926072/job/145289338459) passed at executable commit `4d6789f14d882ce8efa14a85bbcbf5c9abc9365b`. On December 4, 2026 UTC, ORIGINAL passed at `19:06:39.0289998` and GUARDED passed at `19:06:48.2954646`. Each mode displayed the stale SET error, observed one quantity POST through busy-state settlement, and preserved the competing buyers' committed stock, wallet and inventory effects. Teardown stopped the disposable stack at `19:07:36.3053591`.

The next test boundary is a deliberate stock refresh after the conflict. Check that it shows the committed quantity and issues no quantity POST before another explicit edit. The receipt covers the pinned client and the observed settlement window. Delayed retries outside that window and upgraded-client behavior remain unverified.

The signed runner now switches away and reopens the original merchant after the same-view conflict. Both modes must render the buyer's committed quantity of one, with the quantity RPC POST count still at one from the initial rejected attempt. Exact-head runtime verification is pending.

### Stock reload runtime receipt

The [signed B12 job](https://github.com/bob8675309/DNDNEXT/actions/runs/47458490058/job/145477852568) passed at `fa54b573a2d15aeea64138df48b0d33028b181b2`. On December 5, 2026 UTC, the ORIGINAL reopen marker passed at `01:06:57.5157144` and GUARDED at `01:07:08.9022057`. Both rendered the committed quantity of one after the merchant reopened and retained exactly one quantity POST from the original rejected SET. The disposable stack stopped at `01:08:04.8703308`.

The pinned-client evidence now spans conflict settlement and deliberate stock reload. The next distinct positive control is an explicit SET after reopening. Verify that it submits the refreshed quantity and revision, produces one additional POST, and updates stock without changing the buyer's wallet or inventory receipt totals.

The next signed case explicitly submits SET after reopening. It compares the request quantity and revision against the committed stock snapshot, requires one POST and a successful update to two, and checks that the buyer's wallet and inventory totals stay intact. Exact-head execution is pending.

### Explicit SET runtime receipt

The [signed B12 job](https://github.com/bob8675309/DNDNEXT/actions/runs/47487403117/job/145572124798) passed at `42b986483ce511bc522c399d9423e7c4d4c102ba`. On December 5, 2026 UTC, ORIGINAL passed at `06:14:53.7233445` and GUARDED at `06:15:05.6017348`. Each mode sent one deliberate SET with the refreshed quantity and revision, displayed the resulting quantity of two, and preserved the buyer's wallet and inventory totals. The disposable stack stopped at `06:16:02.6531083`.

This completes the pinned-client stale SET, reopen and deliberate retry sequence. The next distinct boundary is a successful stock update whose response is lost. Trace the existing B12 response gate to see whether it can model that case and measure request count and committed stock independently.

The B12 gate now supports dropping the browser reply after a genuine signed delta returns HTTP 200 and the stock increment is visible in the disposable database. The test observes browser error settlement, counts quantity POSTs and checks the final quantity for a duplicate increment. Signed runtime verification is pending.

### Lost delta reply runtime receipt

The [signed B12 job](https://github.com/bob8675309/DNDNEXT/actions/runs/47497379286/job/145603421218) passed at `5cdfdc1446920b244f3349aef743a6eec85b7819`. On December 5, 2026 UTC, ORIGINAL passed at `08:10:53.0621515` and GUARDED at `08:11:02.4095195`. Both observed an error in the browser after the signed increment committed and its reply was dropped. Each counted one quantity POST through error settlement and verified exactly one committed increment. The disposable stack stopped at `08:11:46.4425349`.

The pinned-client test covers request count through error settlement. The next distinct control is to reopen the merchant after the lost reply and confirm that it displays the committed quantity without sending a second delta. Later retries and upgraded-client behavior remain unverified.

The lost-reply case now switches away and reopens the merchant after browser error settlement. It requires the committed quantity of three to appear, verifies that stock remains at three, and extends the one-POST assertion through the reopen. Exact-head signed verification is pending.

### Lost reply and merchant reopen runtime receipt

The [signed B12 job](https://github.com/bob8675309/DNDNEXT/actions/runs/47507571183/job/145635236155) passed at `7769fe0fac84e5fd8a198decce26a08b8b0feeb6`. On December 5, 2026 UTC, ORIGINAL emitted its reopen marker at `10:12:15.6141518` and GUARDED at `10:12:29.1453409`. Both displayed the committed quantity of three after reopening and still counted one quantity POST. The disposable stack stopped at `10:13:32.1459592`.

This extends the pinned-client evidence through a deliberate reopen. A client upgrade and retry behavior outside the observed interval remain unverified. The next distinct B12 control is a request interrupted before reaching PostgREST. It should distinguish the same browser error from the committed case by verifying unchanged stock and counting requests through reopen.

The B12 gate now also aborts a separate delta attempt before forwarding it to PostgREST. The test checks browser error settlement, compares the persisted shelf before and after reopen, and requires one browser POST attempt through reopen. Exact-head signed verification is pending.

### Pre-dispatch interruption runtime receipt

The [signed B12 job](https://github.com/bob8675309/DNDNEXT/actions/runs/47517715838/job/145666876231) passed at `2dee5dd807ae88a993195d3a0897c57e858471b2`. On December 5, 2026 UTC, ORIGINAL emitted its pre-dispatch marker at `12:09:33.0170880` and GUARDED at `12:09:43.3666003`. Each reported a browser error, counted one browser attempt through reopen, and confirmed the persisted shelf and reopened quantity stayed unchanged. The disposable stack stopped at `12:10:31.9734105`.

The browser can report a transport error both when a delta commits and when its request never reaches PostgREST. The reopen checks distinguish the two using committed stock. This closes the paired interruption control for the pinned client. A future SDK upgrade still needs independent request-count and commit evidence. The next bounded control is a deliberate delta following pre-dispatch interruption and reopen, with one new POST and one committed increment.

The signed test now clicks Add one after reopening from the pre-dispatch interruption. It requires one new quantity POST with a delta of one, HTTP 200, and a change from three to four in both the browser and persisted stock. It also checks that the buyer wallet and inventory stay unchanged. Signed verification of the explicit action is pending in ORIGINAL and GUARDED modes.

### Explicit delta after interruption CI receipt

At `fa71283057132d2a55487b78ab5f783dc6f5b1ee`, the signed workflow and its browser step both succeeded. The workflow calls the signed guarded-buy entry point, which awaits the B12 runner containing the explicit-delta assertions. The teardown step also succeeded, but its shell command tolerates a failed Supabase stop. The Actions log download returned HTTP 403, so the two individual marker lines and the successful disposable stop line remain to be confirmed. [Signed job and step results](https://github.com/bob8675309/DNDNEXT/actions/runs/47528868280/job/145701390500)

The regression now reopens the merchant again after the explicit update. It requires the UI and persisted stock to remain at four and counts exactly two browser quantity POST attempts over the full sequence, including the interrupted attempt and the successful click. Signed verification of this second reopen is pending. The earlier marker and teardown log lines remain unavailable through the Actions log API.

### Second reopen CI receipt

The signed workflow and its browser step passed at `23594f4919c80ab26952b822748e2e0055148918`. The step awaits the B12 runner, which executes the second-reopen assertions in both ORIGINAL and GUARDED modes. Those assertions require four units in the browser and persisted stock and exactly two quantity POST attempts across the interrupted request, explicit increment, and second reopen. The teardown step also reported success. GitHub denied access to the raw log with HTTP 403, so the individual markers and the stack stop line remain unverified. [Signed job](https://github.com/bob8675309/DNDNEXT/actions/runs/47539633569/job/145734740898)
