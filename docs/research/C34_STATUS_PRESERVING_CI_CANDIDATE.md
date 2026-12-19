# C34 status-preserving CI candidate for Issue #389

Lead review only. The proposed classifier is advisory. Every eligible event still runs the complete signed sequence. The classifier cannot publish signed acceptance, change workflow conclusions, cancel work, or authorize bypass. The research matrix sets `bypassAuthorized=false` on every case.

## Source evidence

- December 18 [PR #379](https://github.com/bob8675309/DNDNEXT/pull/379) head `97d1bb430eda3c8f213667a769b81e3f577bdf48`, tree `2bf1391704333b4b7cd6f60bd7ed094e51138147`, verified against the same signed workflow blob below.
- December 14 [PR #379](https://github.com/bob8675309/DNDNEXT/pull/379) head `80ddea260c2857d1714d66776d4c3847113dd023`, tree `6d00d991cdd13a1ea6bc00d3083ac49a08df7cbe`.
- The authenticated GitHub contents response at that commit returned blob `7343fcffdca0ee76c0785b6e9e341b48a7951d2e` for `.github/workflows/validate-c34-joint-local-auth.yml`. The local research fixture hashes to the same Git blob.
- Independent wiring baseline `e24d77e5bc1828cbb368d5a1e41902ca5ef0e3b7`, tree `4b21e13a43ec35f728316b1a77ebb69d1579e4d0`. The [wiring run](https://github.com/bob8675309/DNDNEXT/actions/runs/49396620214) exercised the four-case replay matrix and the manifest.
- Historical census custody commit `f3be2e3c71d2642ba054361c6a6461a90cbf156f`, tree `c850a1b7b63bcdcfc7143a5a88829e9419a4647a`. The exact 2,392-file comparison and batched type checks for 587 unique blobs are source evidence for that pinned snapshot.

## Event and step contract

Keep the exact workflow name, job key and check identity `signed-real-original-research`, event path lists, push branch, same-repository PR condition, manual dispatch, read-only contents permissions and 25-minute timeout. The original job remains the sole source of signed acceptance. Keep its source-provenance checks, lockfile install, disposable PG17 and GoTrue setup, signed SQL and browser/PDF steps, evidence handling and cleanup in their existing order and under their existing predicates.

A cheap, read-only classifier can report an observation separately. Keep its result outside the signed job's dependencies and status reporting. A failure to classify therefore leaves the signed job runnable. The matrix exercises decisions after the existing path trigger matches. The pinned fixture holds the exact trigger lists.

| Event or evidence | Observation | Signed behavior |
| --- | --- | --- |
| Same-repo PR or authorized push, eligible paths and matching synthetic closure evidence | Research candidate | Full signed sequence |
| Manual dispatch or rerun | Full validation | Full signed sequence |
| Missing or stale evidence, base drift, truncated diff, changed dependencies, runtime uncertainty or workflow drift | Full validation | Full signed sequence |
| Fork PR or other push ref | Existing trust or trigger restriction | Preserve existing gate and withhold privileged execution |
| Cancellation | No signed acceptance | Preserve cancellation semantics |

Run `node scripts/audits/test_c34_ci_status_candidate.mjs` on Node 22. The 16 cases use synthetic events. The pinned exact-byte fixture guards the model against accidental baseline substitution. No new job writes a status resembling the signed check.

## Evidence gaps, timing and review

The census receipts cover pinned paths and object identities. Runtime closure still needs evidence for dynamic imports, generated artifacts, subprocesses and their tools and fonts, runtime filesystem reads, browser and image setup, database fixtures and environment inputs, and merge-result dependencies. Until those are accounted for, a complete trusted diff and matching source inventory still lead to full signed validation.

The independent wiring job took **21 elapsed seconds** on [run 49396620214](https://github.com/bob8675309/DNDNEXT/actions/runs/49396620214). A prior successful signed job took **845 elapsed seconds** on [run 47641964401](https://github.com/bob8675309/DNDNEXT/actions/runs/47641964401) at `6182eb2c3a9a5687051ff1bee9577c852a0d7bcf`. These are different revisions and jobs. This package removes no signed steps, so its measured signed savings are zero. Any future savings estimate requires comparable runs with identical signed coverage. Elapsed seconds alone do not establish billable usage.

The owner reported that on Dec 14 Central, authenticated Settings showed no visible classic branch protection rules and no repository rulesets. The connector's HTTP 403 remains an access limitation. External enforcement is unresolved. For read-only review before any live proposal, verify the target branch under Settings → Branches and Settings → Rulesets, inspect applicable inherited rules and merge queue settings where visible, and compare the effective required status names and app identities against exact-head Checks. Record the branch, time, rule scope and check identity. The dated owner evidence can be reused unless the relevant configuration changes or an unresolved specific check needs verification.

The December 18 correction requires own data-property evidence with matching nonzero head and tree IDs, valid inventory, empty issues and proven closure before an advisory observation. Omitted evidence reproduced the false observation on `e34c63a07bd04838b9684607c11dd7ab696ec09f`, which preserves the original package and its CI receipt (run 49396942332). Explicit synthetic closure fixtures exercise only the advisory contract.

To roll back the December 18 correction in research, revert its commit to restore the December 14 preimage, which includes the advisory defect. Rollback for the underlying package is a normal revert of the package commit and, if needed, a separate revert of the adapter trigger wiring commit. The signed workflow requires no rollback for this package. For any separately authorized future rollout, discard the advisory integration if trigger parity, check identity, trust or result semantics drift and rerun full signed validation before accepting results.

## Extraction manifest for lead review

Each line below identifies an exact Git blob. Verify against the review commit using `git ls-tree <review-commit> -- <path>` and read with `git show <review-commit>:<path>`. The review document itself is addressed by the review commit and its path. Preserve the pinned object history for the historical manifest test. The independent workflow is research-branch wiring only. The signed workflow is referenced by the PR #379 commit and blob above.

```text
4bdfb10dc22dd94e3b4cbad47b0e7ef470e29818  .github/workflows/validate-c34-ci-efficiency-independent.yml
4d1d5b8f6caa4347105a74fb45bffa60770821a8  scripts/audits/c34_dependency_evidence.mjs
0406be9d232ee53b6a776845831887791f136ede  scripts/audits/test_c34_ci_filter_independent.mjs
6b26facc00890a259848a00253be8c33b2c01cf3  scripts/audits/test_c34_ci_filter_current_independent.mjs
f2b6a6f937b7ff0bac666194cb9e3d083f069fd1  scripts/audits/test_c34_dependency_manifest.mjs
3064feaa3faabf0e50b74bcec21ad245b5c8fa68  scripts/audits/test_c34_ci_status_candidate.mjs
7343fcffdca0ee76c0785b6e9e341b48a7951d2e  scripts/audits/fixtures/c34-current-signed-workflow.yml.txt
```
