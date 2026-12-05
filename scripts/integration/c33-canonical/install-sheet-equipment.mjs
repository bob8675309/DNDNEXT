import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

for (const [key, value] of Object.entries({
  CI: "true", GITHUB_ACTIONS: "true", PGHOST: "127.0.0.1", PGPORT: "54322", PGUSER: "postgres",
  PGDATABASE: "postgres", DNDNEXT_TRANCHE10D_CONFIRM: "DISPOSABLE_10D_PG17_ONLY",
  DNDNEXT_TRANCHE10D_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_C33_SHEET_EQUIPMENT: "disposable",
})) assert.equal(process.env[key], value, key);
assert.ok(!process.env.PGSERVICE && !process.env.PGHOSTADDR);

function source(path, blob, start, end) {
  const bytes = readFileSync(path);
  assert.equal(createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex"), blob);
  const text = bytes.toString("utf8");
  const from = text.indexOf(start), to = text.indexOf(end, from);
  assert.ok(from >= 0 && to > from, path);
  return text.slice(from, to);
}
const original = source("sql/20260801_03_shared_equipment_effects_pipeline.sql",
  "ff0e68e4872954eb79581be23fe7262c40eee34e", "create or replace function private.character_equipment_effects_v1",
  "create or replace function public.character_equipment_effects_v1");
const unarmored = source("sql/20260802_01_player_character_inventory_and_sheet_actions.sql",
  "e5117b7fda6b42d92fcbef850e65eeaeb92389f8", "do $patch_character_unarmored_defense_v1$", "\ncommit;");
const boundary = readFileSync("scripts/integration/c33-canonical/sheet-equipment-fixture.sql", "utf8");
execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1"], {
  input: ["BEGIN;", boundary, original, unarmored, "NOTIFY pgrst, 'reload schema';", "COMMIT;"].join("\n"),
  stdio: ["pipe", "inherit", "inherit"],
});
console.log("PASS C33-SHEET-SOURCE original resolver and class correction pinned, no public legacy reader or writer installed");
