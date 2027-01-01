#!/usr/bin/env bash
# Keep the historical craft-receipt input out of the current application tree.
# The unchanged preparer verifies BOTH original pin sets. Its generated commerce
# runner is subsequently executed in the original, current application checkout.
set -euo pipefail
[[ "${CI:-}" == true && "${GITHUB_ACTIONS:-}" == true ]]
[[ "${VERCEL:-}" != 1 ]]
[[ "${DNDNEXT_C34_LOCAL_CONFIRM:-}" == DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY ]]
[[ "${DNDNEXT_C33_SCOPE_CONFIRM:-}" == C33_SHARED_SCOPE_LOCAL_ONLY ]]
[[ "$#" == 1 && ( "$1" == --check || "$1" == --commerce ) ]]
mode=$1
root=$(git rev-parse --show-toplevel)
[[ "$(pwd -P)" == "$(cd "$root" && pwd -P)" ]]
[[ "$(cd "$GITHUB_WORKSPACE" && pwd -P)" == "$(pwd -P)" ]]
head=$(git rev-parse HEAD)
craft=components/CraftingWorkspace.js
archive=scripts/integration/c33/original/CraftingWorkspace.js.txt
runner=scripts/integration/c33-canonical/.c33-checked-in-shared-commerce.mjs
historical=e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba
current=$(git rev-parse "HEAD:$craft")
[[ "$(git hash-object "$craft")" == "$current" ]]
[[ "$(git hash-object "$archive")" == "$historical" ]]
[[ ! -e "$runner" && ! -L "$runner" ]]
git diff --exit-code HEAD -- components pages styles utils scripts
[[ -z "$(git status --porcelain -- components pages styles utils scripts)" ]]

temp=$(mktemp -d "$RUNNER_TEMP/c33-shared-pins.XXXXXX")
fixture="$temp/fixture"
owned=0
cleanup() {
  local rc=$?
  trap - EXIT
  if [[ "$owned" == 1 ]]; then
    # Only the disposable checkout created by this invocation may be removed.
    git worktree remove --force "$fixture" || exit 1
  fi
  rm -rf -- "$temp"
  exit "$rc"
}
trap cleanup EXIT
git worktree add --detach "$fixture" "$head"
owned=1
[[ "$(git -C "$fixture" rev-parse HEAD)" == "$head" ]]
[[ -z "$(git -C "$fixture" status --porcelain)" ]]
cp "$archive" "$fixture/$craft"
[[ "$(git -C "$fixture" hash-object "$craft")" == "$historical" ]]
# No pin, derivation, negative assertion, or test source is replaced.
(
  cd "$fixture"
  node scripts/integration/c33/prepare_checked_in_shared_scope.mjs "$mode"
)
if [[ "$mode" == --commerce ]]; then
  [[ -f "$fixture/$runner" && ! -L "$fixture/$runner" ]]
  node --check "$fixture/$runner"
  cp "$fixture/$runner" "$temp/commerce.mjs"
  rm -- "$fixture/$runner"
else
  [[ ! -e "$fixture/$runner" ]]
fi
# The sole permitted fixture difference is the archived craft source.
expected=''
if [[ "$current" != "$historical" ]]; then expected="$craft"; fi
[[ "$(git -C "$fixture" diff --name-only HEAD)" == "$expected" ]]
git -C "$fixture" restore --worktree -- "$craft"
[[ -z "$(git -C "$fixture" status --porcelain)" ]]
git worktree remove "$fixture"
owned=0
# Prove no original checkout source was modified before publishing the
# generated script. The commerce runner rechecks its own immutable pins there.
[[ "$(git rev-parse HEAD)" == "$head" ]]
[[ "$(git hash-object "$craft")" == "$current" ]]
git diff --exit-code HEAD -- components pages styles utils scripts
[[ -z "$(git status --porcelain -- components pages styles utils scripts)" ]]
if [[ "$mode" == --commerce ]]; then
  (set -o noclobber; cat "$temp/commerce.mjs" > "$runner")
fi
echo "PASS C33SHARED-HISTORICAL-ISOLATION: $mode pinned archive $historical; current $current unchanged"
