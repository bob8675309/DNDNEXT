import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { deriveOverlay, deriveInventory, replaceOnce } from "../integration/tranche10c/sources.mjs";
import { loadSource, verifySource, verifyMarkers } from "./verify_forge_tranche10c.mjs";

test("source custody and exact overlay and inventory transformations", () => {
 const m = loadSource();
 verifySource(m);
 const archived = name => readFileSync(m.original.find(row => row.path === name).archive, "utf8");
 const overlay = deriveOverlay(archived("components/GlobalNpcProfileOverlay.js"));
 assert.doesNotMatch(overlay, /\.rpc\("is_admin"|from\("characters"\)/);
 assert.match(overlay, /__tranche10a_npcs/);
 assert.match(overlay, /event.key === "Escape"/);
 const inventory = deriveInventory(archived("pages/inventory.js"));
 assert.doesNotMatch(inventory, /\.rpc\("is_admin"|location_id,state/);
 assert.match(inventory, /\.rpc\("get_npc_profile_visible_v1"/);
 assert.match(inventory, /openNpcProfile\(ownerMeta.profileCharacterId\)/);
 assert.match(inventory, /<InventoryPage key=/);
});
test("altered original archive is rejected", () => {
 const m = loadSource();
 assert.throws(() => verifySource(m, undefined, path => path === m.original[0].archive ? Buffer.from("drift") : readFileSync(path)), /Original archive drift/);
});
test("deleted or substituted C34 dependency is rejected offline", () => {
 const m = loadSource();
 m.dependencies[0].blob = "0".repeat(40);
 assert.throws(() => verifySource(m), /Held dependency pin drift/);
 m.dependencies.pop();
 assert.throws(() => verifySource(m), /inventory incomplete/);
});
test("source anchor drift and omitted acceptance fail closed", () => {
 assert.throws(() => replaceOnce("x x", "x", "new"), /source anchor/);
 assert.throws(() => verifyMarkers("PASS TR10C-GLOBAL:\n"), /deep-equal/);
});
