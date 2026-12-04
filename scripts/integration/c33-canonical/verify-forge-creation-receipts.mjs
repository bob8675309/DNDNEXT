import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const [original, mounted] = process.argv.slice(2).map(file => JSON.parse(readFileSync(file, "utf8")));
assert.match(process.env.GITHUB_SHA ?? "", /^[a-f0-9]{40}$/);
assert.equal(original.sha, process.env.GITHUB_SHA);
assert.equal(mounted.sha, process.env.GITHUB_SHA);
assert.equal(original.kind, "creation");
assert.equal(mounted.kind, "mounted-j168");
assert.deepEqual(mounted.sourcePins, original.sourcePins);
assert.deepEqual(mounted.canonical, original.startingJ168);
assert.equal(mounted.replay, "same-nonce-inert");
assert.deepEqual(mounted.rejections, [
  "changed-story-22023", "outsider-42501", "missing-child-P0001", "invalid-child-P0001",
]);
assert.deepEqual(mounted.fingerprints, {
  storyHash: "6e39477f971c9d40c6726c9f4dbc456e",
  optionHash: "6df5aee6f0519c9c77758d6e887ed8e4",
  validatorHash: "4f1752db655b6ba490113f604c7583ef",
});
console.log("::notice title=Canonical Forge equivalence::STORY-J168-04 passed. Same-head original signed and mounted creation persisted identical starting Warlock choices and spell identities.");
