import assert from "node:assert/strict";
import { c33PrintFingerprint, c33PrintProfile } from "../../../utils/c33ManagerWrite.js";

const snapshot = {
  profile: { name: "Synthetic NPC", description: "Public account", role: "Scout", portrait_url: "/portrait.png" },
  sheet: { abilities: { wis: 18 }, personality: { traits: "Careful" } },
  editorNarrative: { background: "Editor version", motivation: "Editor motivation" },
  dossier: { background: "GM background", motivation: "GM motive", quirk: "GM quirk",
    mannerism: "GM mannerism", voice: "GM voice", secret: "Separate GM secret" },
};
const exact = c33PrintFingerprint(snapshot);
for (const field of Object.keys(snapshot.dossier)) {
  const changed = structuredClone(snapshot);
  changed.dossier[field] += " changed";
  assert.deepEqual(changed.editorNarrative, snapshot.editorNarrative);
  assert.notEqual(c33PrintFingerprint(changed), exact, field + " must independently update print freshness");
}
assert.equal(c33PrintProfile({ ...snapshot, dossier: null }).secret, "");
assert.equal(c33PrintProfile(snapshot).backgroundNarrative, snapshot.dossier.background);
assert.notEqual(c33PrintFingerprint({ ...snapshot, sheet: {} }), exact);
console.log("PASS every GM dossier print field is independently covered by the export projection.");
