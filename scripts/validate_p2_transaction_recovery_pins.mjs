import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

const pins = {
  "scripts/fixtures/fire_bolt_p2_disposable_pg16.sql": "441f85d9b333f03a673e0766a4b940ef14e353f3",
  "scripts/fixtures/fire_bolt_p2_disposable_pg16_checks.sql": "a202e715a1e302ece658b5302cc68f2b0ca2bce3",
  "scripts/fixtures/fire_bolt_p2_guarded_candidate_pg16_checks.sql": "2afdc25efc27d65f6eff5ecceb224c3a5f9cbfd3",
  "scripts/fixtures/fire_bolt_p2_transaction_candidate_pg16_checks.sql": "199d565642eadcb5c9dc7796c9675a6b6476cf0b",
  "scripts/fixtures/fire_bolt_p2_transaction_candidate_race.sh": "dbdd94d42dad60d447aa2b341ace8d6663c1259e",
  "scripts/fixtures/encounter_global_lock_order_p2_pg16.sh": "b7054b3cbd05c3b4dd6402e7ee28b8aba3864766",
  "scripts/fixtures/encounter_shared_character_slot_p2_pg16.sh": "8b2ed3c4ec7ad88a5ba6fb00243fdb91bfe49627",
  "scripts/fixtures/npc_delegated_control_p2_pg16_checks.sql": "160755cd4c80a4520336eff434efd8b2d86d3087",
  "scripts/fixtures/npc_delegated_control_attack_race_p2_pg16.sh": "5554f4b26e27ca753111122fe35026eaa9d4ec96",
  "scripts/fixtures/encounter_core_action_candidate_pg16_checks.sql": "66d6d086682412cfccf3cf2ec10e99c8aa858ad4",
  "sql/20260729_04_tactical_guiding_bolt.sql": "f9eedc520b168012e4caf62ab2e2b9dc0f33f694",
  "sql/candidates/20261031_fire_bolt_guarded_replay_candidate.sql": "a6967455c624a27a169bb20bda5668ce217ae2e6",
  "sql/candidates/20261031_fire_bolt_transaction_integrated_candidate.sql": "51294cae75e8fe6a80cd886ecb307398561b04a6",
  "sql/candidates/20261101_npc_delegated_control_candidate.sql": "29e700c8bf2008c1b46abc5dc74a266547473cf7",
  "sql/candidates/20261101_core_action_encounter_first_private_candidate.sql": "e15c237fbfa379ef790e703c65f405e943874702",
  "scripts/fixtures/generate_npc_delegated_local_auth_fixture.mjs": "61bc735a790cef13ca40c786a3ba1c310d708815",
  "scripts/test_npc_delegated_control_local_auth.mjs": "f01e440479492faaeb67580eaf347843168b6c12",
  "scripts/fixtures/npc_control_source_visibility_pg17.sql": "18fa277b98c62a91f0a75b012112edce844717a1",
  "sql/candidates/20261101_npc_spell_profile_visibility_candidate.sql": "d63c75adc6682963d1f8900ca21afd626c53e95e",
  "sql/candidates/20261101_npc_spell_profile_v2_visibility_candidate.sql": "ea7067fe22b6997cd9f600d2ecd6d7e2d682b73f",
  "scripts/fixtures/npc_spell_profile_v2_source_shape_pg17.sql": "619e042ce0485ad8865ec8e618bd235433544ce5",
  "scripts/fixtures/npc_source_read_rpc_parity_pg17.sql": "f6df66b1c6ca921ab37abba0beb0300d4b78e58e",
  "scripts/fixtures/npc_indirect_resource_read_rpc_parity_pg17.sql": "73626ea3b5a228a6be1babeefc00e4fd258a68df",
  "scripts/fixtures/encounter_core_action_live_replay_pg17.sql": "f57ff5e0db3f2547c666b712aaea389d909854a1",
  "scripts/fixtures/encounter_core_action_candidate_pg17.sql": "4f97578c0a3b16dbb1108ec506590505dc424eeb",
  "scripts/fixtures/npc_spell_profile_source_shape_pg17.sql": "b2b3699cab33bae6e46050029540ba08c585644d"
};
const root = resolve(process.argv[2] || "historical-312");
assert.equal(execFileSync("git", ["-C", root, "rev-parse", "HEAD"], {encoding:"utf8"}).trim(), "26d2f278b9e85e8fc0b0c04307b7a87bdd2e8254");
for (const [path, expected] of Object.entries(pins)) {
  const bytes = readFileSync(resolve(root,path));
  const sha = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
  assert.equal(sha, expected, path);
}
console.log("PASS all 26 exact historical #312 Fire Bolt, shared resource, NPC and core action fixture blobs");
