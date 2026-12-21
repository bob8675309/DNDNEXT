// Preserve exact original Story RED/negative tests; verify the checked-in editor.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const base = "45892492da7ffde91ef573a5c04defaa56e34043";
const historicalWorkflow = ".github/workflows/validate-c33-story-actor-scope.yml";
const story = "components/CreatorBackstoryPanel.js";
const unified = "components/PlayerCharacterProfilePanelUnified.js";
const hash = bytes => execFileSync("git", ["hash-object", "--stdin"], { input: bytes }).toString().trim();
const fromBase = file => execFileSync("git", ["show", base + ":" + file]);
const pins = {
  "components/CreatorBackstoryPanel.js": "ae8a35a9f249472df3b913c5f40011f66fb2892f",
  "components/PlayerCharacterProfilePanelUnified.js": "40f0c1df5536bdd169758ec3ece5fd7e57d5a699",
  "scripts/browser/verify_c33_story_actor_scope.mjs": "dfe8e649f0cd8a4e04f43c22cd4e6a55caf987c5",
  "scripts/browser/c33_story_actor_scope_dom.jsx": "1364e057e1e1675decd74907b6cb3e4add299d73",
  "utils/supabaseClient.js": "13b3339c4c99702bc667f1a1bc9b2ea36a70b18b"
};
for (const [file, expected] of Object.entries(pins)) {
  assert.equal(hash(readFileSync(file)), expected, "Current source drift: " + file);
}
const historicalWorkflowPin = "3f2c174f02665dc12d22972272826abce85017cc";
const mergedSuccessorWorkflowPin = "406889eed5b9e4da1d7ce39b7b077f18fecb2645";
assert.equal(hash(fromBase(historicalWorkflow)), historicalWorkflowPin, "Pinned original Story workflow drift");
assert.ok([historicalWorkflowPin, mergedSuccessorWorkflowPin].includes(hash(readFileSync(historicalWorkflow))), "Current Story workflow must be the pinned original or its reviewed merged successor");
assert.equal(hash(fromBase(story)), "17a3dc048bbf3ff697b0a986f8fc15851c7c731f");
assert.equal(hash(fromBase(unified)), "d4500ee5aacb11e69bb666b33d587fd8a4b4839a");
for (const file of ["scripts/browser/verify_c33_story_actor_scope.mjs", "scripts/browser/c33_story_actor_scope_dom.jsx", "utils/supabaseClient.js"]) {
  assert.equal(hash(fromBase(file)), pins[file], "Historical test/client drift: " + file);
}
const anchors = [
  [
    "useEffect, useId, useLayoutEffect",
    "useEffect, useLayoutEffect"
  ],
  [
    "  // The manager and unified Profile can mount the same character simultaneously.\n  const fieldId = useId();\n",
    ""
  ],
  [
    "htmlFor={fieldId}",
    "htmlFor={\"creator-backstory-\" + characterId}"
  ],
  [
    "id={fieldId}",
    "id={\"creator-backstory-\" + characterId}"
  ]
];
function reversePresentationOnly(source) {
  for (const [before, after] of anchors) {
    assert.equal(source.split(before).length, 2, "Missing or duplicate anchor: " + before);
    source = source.replace(before, after);
  }
  return source;
}
const current = readFileSync(story, "utf8");
const original = fromBase(story).toString("utf8");
assert.equal(reversePresentationOnly(current), original, "Non-presentation Story source drift");
assert.throws(() => reversePresentationOnly(original));
assert.throws(() => reversePresentationOnly(current + anchors[0][0]));
assert.notEqual(reversePresentationOnly(current + "\n// unexpected edit\n"), original);
console.log("PASS C33STORY-CHECKED-IN-SOURCE: original Story workflow/runner/client preserved; current workflow is an approved successor; editor differs only by unique field ID");
