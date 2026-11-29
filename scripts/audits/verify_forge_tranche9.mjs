import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { gitBlob, originalDirectory, pairedPage, pairedSql } from "../integration/pr318/paired_sources.mjs";

const manifestPath = "docs/research/I2J_FORGE_TRANCHE9_SOURCE_2026-11-29.json";
const dossierPath = "docs/pr-integration/PR-318.md";
const workflow = ".github/workflows/validate-admin-character-creation-notices.yml";
const pages = new Map([
  ["pages/admin/activity.js","47fe5943e6e0f7f0759016125c6100f671a0c732"],
  ["pages/npcs.js","7fc00b9b3ace6233d1648a3d017f8a05e072d722"],
]);
const panel = "components/character/AdminCharacterPermissionsPanel.js";
const markers = ["N01","N02","N03","N04","N05","N06","N07"];
const requiredDeps = [
  ...pages.keys(), "pages/_app.js","utils/supabaseClient.js","components/SiteVisitTracker.js",
  "components/PlayerAccountPanel.js","components/AppNavbar.js","pages/login.js",
  "sql/20260921_01_admin_site_activity_v1.sql","sql/20260921_02_admin_site_activity_acl_fix.sql",
  "sql/20260921_03_admin_site_activity_retention_v1.sql","sql/20260921_04_admin_site_activity_hardening_v1.sql",
  "scripts/validate_auth_nav_admin_activity.mjs","package.json","package-lock.json",
];
export const loadManifest = () => JSON.parse(readFileSync(manifestPath,"utf8"));
const checkBlob = (read,path,blob) => {
  const content = read(path);
  assert.equal(gitBlob(content),blob,`Source drift for ${path}`);
  return content.toString("utf8");
};
export function verifyCustody(manifest, read = readFileSync) {
  assert.deepEqual([manifest.pr,manifest.base,manifest.head,manifest.candidateBase], [
    318,"51c351a142d03378dff8e47e05182afe21a15622","ec741eca901aef062f3d472b33c5a8b451cec299","b78c25876de7a05304536e05edf74022004e8790",
  ]);
  assert.deepEqual(manifest.historical,{run:41931586012,simulatedJob:126929542566,signedJob:126929543173,markers});
  assert.deepEqual(manifest.dossier,{path:dossierPath,blob:"b9e00ecf330f344defd601bcfba0eaeaa9ef3a2d"});
  const dossier = checkBlob(read,dossierPath,manifest.dossier.blob);
  const original = new Map([...dossier.matchAll(/^\| `([^`]+)` \| \w+ \| \d+\/\d+ \| `([a-f0-9]{40})` \|$/gm)].map(m => [m[1],m[2]]));
  assert.equal(original.size,11);
  assert.equal(manifest.contributions.length,11,"Missing contribution");
  const rows = new Map(manifest.contributions.map(row => [row.path,row]));
  assert.deepEqual([...rows.keys()].sort(),[...original.keys()].sort(),"Missing, duplicated or unrecognized contribution");
  for (const [path,blob] of original) {
    const row = rows.get(path);
    assert.equal(row.originalBlob,blob,path);
    assert.equal(row.preservedBlob,blob,path);
    assert.equal(row.startingBlob,pages.get(path) ?? null,path);
    const expected = path === workflow ? "inert workflow archive" : pages.has(path) || path === panel ? "inert UI archive" : "exact restoration";
    assert.equal(row.disposition,expected,"Incorrect source classification");
    const target = expected === "exact restoration" ? path : `${originalDirectory}/${path === workflow ? path.split("/").at(-1) : path+".txt"}`;
    assert.equal(row.archiveOrCandidate,target);
    const contents = checkBlob(read,target,blob);
    const refs = contents.match(/(?:pages|sql|docs|scripts|components|\.github\/workflows)\/[\w./-]+\.(?:js|mjs|sql|md|yml)\b/g) ?? [];
    assert.deepEqual(row.dependencies,[...new Set(refs.filter(ref => original.has(ref) && ref !== path))].sort(),"Original workflow or source dependency changed");
    assert.ok(row.behavior.trim(),path);
  }
  assert.deepEqual(manifest.dependencies.map(row => row.path),requiredDeps,"Required paired dependency missing");
  for (const {path,blob} of manifest.dependencies) checkBlob(read,path,pages.get(path) ?? blob);
  assert.equal(manifest.independentEvidence.length,6);
  const role = manifest.independentEvidence.find(row => row.path === "scripts/fixtures/pr334_role_current_policy_candidate_pg17.sql");
  assert.equal(role.ref,"760256d9823e468b0a870606efb5519140102aeb");
  checkBlob(read,`${originalDirectory}/pr334-role-current-policy.sql`,role.blob);
}

function originalValidators(manifest) {
  const scratch = mkdtempSync(join(tmpdir(),"pr318-original-validators-"));
  try {
    for (const row of manifest.contributions) {
      if (row.path === workflow) continue;
      const target = join(scratch,row.path);
      mkdirSync(dirname(target),{recursive:true});
      copyFileSync(row.archiveOrCandidate,target);
    }
    for (const validator of ["validate_admin_character_creation_notices_candidate.mjs","validate_npc_character_permission_editor.mjs"]) {
      execFileSync(process.execPath,[join(scratch,"scripts",validator)],{cwd:scratch,stdio:"inherit"});
    }
  } finally { rmSync(scratch,{recursive:true,force:true}); }
}

export function verifyMarkers(original, paired) {
  assert.deepEqual([...original.matchAll(/^PASS (N\d+):/gm)].map(m=>m[1]),markers);
  assert.deepEqual([...paired.matchAll(/^PASS PR318-PAIR-([A-Z]+(?:-[A-Z]+)?):/gm)].map(m=>m[1]),
    ["SQL","MOUNT","STALE-ACTIVITY","STALE-NOTICE","STALE-BOTH","REVIEW","REVOKE","MISSING","ROLLBACK"]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length === 4) {
    verifyMarkers(readFileSync(process.argv[2],"utf8"),readFileSync(process.argv[3],"utf8"));
    console.log("::notice title=PR318 signed paired results::Original 7/7 signed N01–N07 and 9/9 paired SQL/Chromium/rollback markers passed in order.");
  } else {
    const manifest = loadManifest();
    verifyCustody(manifest);
    originalValidators(manifest);
    pairedSql();
    assert.match(pairedPage(),/Character creation notices/);
    console.log("::notice title=Tranche nine PR318 custody::All 11 original contributions, original validators and current page hashes verified.");
  }
}
