"""Offline review only. Emit a patch to stdout. Never alter the checkout or contact a database."""
import os
import subprocess
import sys
import tempfile
from pathlib import Path

MAIN = "8e10a92d4969a2352421e02d1f2b29eca6bb26d8"
READER = "d459b2f5a163e0c0f2fff08aaab880f12787a9ba"
SIGNED = "a3a735cdc7109ce7122b3c85d53da03fbf5fb5d0"
PR401 = "4092a4b41b0d049a50826a7a4d5044a3f83246ae"
REVIEW_HEAD = "9412350151866e3f2e33d0a96e28553abf4b4a71"
REVIEW_FILES = {
    ".github/workflows/validate-c33-player-profile-g2.yml",
    ".github/workflows/validate-c33-shared-scope.yml",
    ".github/workflows/validate-c33-story-actor-scope.yml",
    "scripts/browser/verify_c33_default_npc.mjs",
    "docs/ACTIVE_WORK.md", "docs/HANDOFF_LOG.md",
}
SOURCES = {
    READER: ["components/CharacterSheetPanel.js", "pages/npcs.js", "components/C33NpcManagerReader.js", "components/C33NpcProfileHost.js"],
    SIGNED: [
        "components/CreatorBackstoryPanel.js",
        "components/PlayerCharacterProfilePanelUnified.js", "components/c34/DiscoveredProgressionIntel.jsx",
        "components/NewNpcModalV3.js", "components/NpcForgeStepContent.js",
        "components/useNpcForgeController.js", "utils/c33ForgeAcknowledgement.mjs",
        "utils/c33ProfileCandidate.js",
    ],
}
CONTRACTS = [
    "20261104_npc_player_safe_profile_rls_v1", "20261104_npc_gm_dossier_column_acl_stage2",
    "20261104_gm_vs_player_backstory_secrets_stage3",
    "20261105_inventory_character_owner_constraint_and_dml_review_v1",
    "20261105_player_creation_immutable_intent_v1", "20261109_player_story_complete_intent_i1c_research",
]


def git(*args, **options):
    return subprocess.check_output(["git", *args], **options)


def check(condition, context):
    if not condition:
        raise ValueError(context)


def assemble():
    for name in CONTRACTS:
        path = "sql/candidates/" + name + ".sql"
        check(git("rev-parse", MAIN+":"+path) == git("rev-parse", SIGNED+":"+path), path)
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(tmp) / "index"))
        git("read-tree", MAIN, env=env)
        for ref, files in SOURCES.items():
            git("restore", "--staged", "--source="+ref, "--", *files, env=env)
        patch = git("diff", "--cached", "--no-ext-diff", "--full-index", "--binary", MAIN, env=env)
        paths = git("diff", "--cached", "--name-only", MAIN, env=env).decode().splitlines()
        check(sorted(paths) == sorted(sum(SOURCES.values(), [])), paths)
        check(b"c33InventoryCommands" not in patch and b"c33MerchantStockCommands" not in patch, paths)
        tree = git("write-tree", env=env).strip()
        check(tree == b"72d01ee9ff48c6a1847913457b7d54429d6e2b5c", "unexpected tree")
        git("read-tree", MAIN, env=env)
        git("apply", "--cached", "--whitespace=error", "-", input=patch, env=env)
        check(git("write-tree", env=env).strip() == tree, "candidate drift")
        git("apply", "--cached", "--reverse", "-", input=patch, env=env)
        check(git("write-tree", env=env) == git("rev-parse", MAIN+"^{tree}"), "reverse drift")
        print("PASS 12 paths, six contracts, exact reversal. Tree", tree.decode(), file=sys.stderr)
        return patch


# Same no-rename comparison boundaries as the original inventories.
DRAFTS = {
    345: ("9437b9d0a2bedc3ba78110c612543f6033674a72", "4f5f8ff7587aff1a68f21581ad68a4752789f54a", 94, 234),
    379: ("6637b14f807ebec79542deb7eef4b2bc3abfb5fd", "97d1bb430eda3c8f213667a769b81e3f577bdf48", 447, 521),
}


def inventory(ref):
    entries = git("ls-tree", "-r", "-z", ref).decode().split("\0")
    return {path: meta.split()[2] for meta, path in (e.split("\t", 1) for e in entries if e)}


def ledger():
    # File custody only. Behavioral acceptance is scoped separately in the crosswalk.
    main, signed = inventory(MAIN), inventory(SIGNED)
    git("merge-base", "--is-ancestor", PR401, REVIEW_HEAD)
    delta = git("diff", "--no-renames", "--name-only", "-z", PR401, REVIEW_HEAD)
    check(set(delta.decode().split("\0")[:-1]) == REVIEW_FILES, "review scope")
    candidate = inventory(REVIEW_HEAD)
    check(git("rev-parse", PR401+"^").strip().decode() == MAIN, "PR parent")
    scope = {path for files in SOURCES.values() for path in files}
    check({p for p in main.keys() | candidate.keys() if candidate.get(p) != main.get(p)} == scope | REVIEW_FILES, "scope")
    for ref, files in SOURCES.items():
        original_files = inventory(ref)
        for path in files:
            check(candidate[path] == original_files[path], path)
    print("draft", "comparison", "path", "original", "main", "signed", "disposition",
          "pr401_source_blob", "pr401_delta", "pr401_head", sep="\t")
    for number, (base, head, immediate, inherited) in DRAFTS.items():
        original = inventory(head)
        for label, ref, expected in [("base", base, immediate), ("main", MAIN, inherited)]:
            paths = git("diff", "--no-renames", "--name-only", "-z", ref, head).decode().split("\0")[:-1]
            check(len(paths) == expected, label)
            for path in paths:
                blob = original.get(path)
                if blob and blob in (main.get(path), signed.get(path)):
                    status = "exact_copy"
                elif path.startswith(("pages/town/", "components/town/", "components/MapPageClient.",
                                      "components/NpcPanel.", "sql/")) and blob:
                    status = "unresolved_blocker"
                else:
                    status = "deferred_preserved"
                print(number, label, path, blob or "-", main.get(path, "-"), signed.get(path, "-"), status,
                      candidate.get(path, "-"),
                      ("exact_copy" if candidate[path] == blob else "scoped_successor_review")
                      if path in scope else ("review_support" if path in REVIEW_FILES else "outside_delta"),
                      REVIEW_HEAD, sep="\t")


if __name__ == "__main__":
    if sys.argv[1:] == ["--ledger"]:
        ledger()
    elif len(sys.argv) == 1:
        sys.stdout.buffer.write(assemble())
    else:
        sys.exit("Expected no arguments or --ledger")
