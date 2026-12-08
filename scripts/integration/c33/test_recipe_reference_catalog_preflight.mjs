// Independent fixture input regression; does not establish signed acceptance.
import assert from "node:assert/strict";
import {prepareC33RecipeReferenceCatalog} from "./prepare_recipe_reference_catalog.mjs";
const rows=prepareC33RecipeReferenceCatalog();
assert.equal(rows.length,249);
assert.equal(new Set(rows.map(r=>r.profession+":"+r.legacy_key)).size,249);
assert.equal(rows.filter(r=>r.classification==="legacy-collision-held").length,18);
assert.equal(rows.filter(r=>r.classification==="generated-reference").length,231);
assert.ok(rows.every(r=>r.db_id===null&&r.legacy_key===r.canonical_key));
console.log("PASS C33-RECIPE-FIXTURE: same signed-runner catalog builder returns 249 unique generated keys from 267 original rows; 18 collisions held.");
