import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { constants, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [fixture, application] = process.argv.slice(2);
assert.ok(path.isAbsolute(fixture) && path.isAbsolute(application) && fixture !== application);
const pins = {
  "scripts/browser/verify_i2j_mounted_lifecycle.mjs": "8c7171feb0a58ff608ac80a88cac4f97e5a0886d",
  "scripts/fixtures/c33_forge_privacy_original_policy_join_pg17.sql": "12612c4acbe861817037e1ab5a79ddb7c40a55e9",
  "scripts/integration/i2j/clean-main/forge-story-components.patch": "b07ce64f5c552344eca3084cb9b9008515e48512",
  "scripts/integration/i2j/mounted_starting_warlock.mjs": "8b945e5b0bc63dd3bb1cd7301d0ba05a72f5fecd",
  "scripts/integration/i2j/story_forge_lifecycle.mjs": "cb060e143008dac0daec5c301162ab42e21552af",
  "scripts/integration/i2j/story_forge_lifecycle_sources.mjs": "65521f9c35645bb6c6e802a3cb4858fbd8b71382",
  "scripts/test_i1g_warlock_original_guards_joint_local_auth.mjs": "7efa461e82bc1f9ca5f933c4b17bee7e18d09c4c",
  "sql/candidates/20261105_player_creation_immutable_intent_v1.sql": "99bceee24c1718570237e70a65fe3172f4c9fbc9",
  "sql/candidates/20261109_player_story_complete_intent_i1c_research.sql": "91f5fb918bf205f2d4462e2ff0089f656601328e",
};
for (const [file, hash] of Object.entries(pins)) {
  assert.equal(execFileSync("git", ["hash-object", path.join(fixture, file)], { encoding: "utf8" }).trim(), hash, file);
  console.log("Pinned " + hash + " " + file);
}

function replaceOnce(source, before, after) {
  assert.equal(source.split(before).length, 2, before);
  return source.replace(before, after);
}

const runner = path.join(fixture, "scripts/test_i1g_warlock_original_guards_joint_local_auth.mjs");
const runnerText = readFileSync(runner, "utf8");
// The checked-in application uses the established 54321 gateway. Keep the
// original runner's other disposable identity, transport and database checks.
writeFileSync(path.join(fixture, "scripts/test_c33_canonical_forge_signed.mjs"),
  replaceOnce(runnerText, "55621", "54321"), { flag: "wx" });

const browser = path.join(fixture, "scripts/browser/verify_i2j_mounted_lifecycle.mjs");
const browserText = readFileSync(browser, "utf8");
const start = browserText.indexOf("  async start(draft)");
const create = browserText.indexOf("  async create(", start);
assert.ok(start > 0 && create > start);
writeFileSync(browser,
  'import { startCanonicalForge } from "./mount-forge-next.mjs";\n' +
  browserText.slice(0, start) +
  "  async start(draft) { return startCanonicalForge.call(this, draft); }\n\n" +
  replaceOnce(replaceOnce(replaceOnce(browserText.slice(create),
    '    if(!startingWarlock) installMountedLifecycleReads(this.sql);',
    '    if(!startingWarlock && !this.characterizeTimeout) installMountedLifecycleReads(this.sql);'),
    '    let response;\n    try{',
    '    if(this.characterizeTimeout) return this.characterizeTimeout({modal,payload,story,stock});\n    let response;\n    try{'),
    '        if(step==="Training"){', `        if (step === "Class") {
          await modal.locator('.npc-forge-class-guide[data-class-catalog-ready="true"]').waitFor();
          await page.locator('.unified-player-character-forge[data-forge-class-ready="true"]').waitFor({ state: "attached" });
        }
        if(step==="Training"){`));
const lifecycle = path.join(fixture, "scripts/integration/i2j/story_forge_lifecycle.mjs");
const lifecycleText = readFileSync(lifecycle, "utf8");
const hook = '  console.log("PASS LIFE-01 ';
writeFileSync(lifecycle,
  'import { verifyCanonicalForgeProfile, verifyCanonicalForgeReplay } from "../../browser/mount-forge-next.mjs";\n' +
  'import { characterizeCanonicalForgeTimeout } from "../../browser/forge-timeout-acknowledgement.mjs";\n' +
  replaceOnce(replaceOnce(lifecycleText, '  mounted?.verify();', '  mounted?.verify();\n  if (mounted) await characterizeCanonicalForgeTimeout({ mounted, sql, creator, payload });'), hook, `  if (mounted) {
    await verifyCanonicalForgeReplay({ id, mountedRequest, rpc, creator, snapshot: () =>
      ({ counts: globalCounts(), character: canonical(id), creation: snapshotCreation(id), mirrors: mirrors() }) });
    await verifyCanonicalForgeProfile.call(mounted, { id, payload, story });
  }
` + hook));

for (const [name, destination] of [
  ["mount-forge-next.mjs", path.join(fixture, "scripts/browser/mount-forge-next.mjs")],
  ["forge-timeout-acknowledgement.mjs", path.join(fixture, "scripts/browser/forge-timeout-acknowledgement.mjs")],
  ["ForgeFixturePage.jsx", path.join(application, "pages/__c33_canonical_forge.jsx")],
]) {
  copyFileSync(new URL(name, import.meta.url), destination, constants.COPYFILE_EXCL);
}

// Reuse the original role and discovery readers from the retained privacy
// fixture. The original Forge fixture already supplies progression tables and
// its own signed, non-escalating Admin helper.
const source = readFileSync(new URL("profile-role-fixture.sql", import.meta.url), "utf8");
function excerpt(first, last) {
  assert.equal(source.split(first).length, 2, first);
  const start = source.indexOf(first);
  const end = source.indexOf(last, start);
  assert.ok(end > start, last);
  return source.slice(start, end);
}
const reads = [
  `BEGIN;
ALTER TABLE public.locations ADD COLUMN name text;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.locations FROM PUBLIC, anon, authenticated;
GRANT SELECT(id,name) ON public.locations TO authenticated;
CREATE POLICY canonical_forge_location_names ON public.locations
 FOR SELECT TO authenticated USING (true);
`,
  excerpt("CREATE TABLE public.user_profiles", "CREATE OR REPLACE FUNCTION private.current_user_is_admin"),
  "ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;\n" +
    "GRANT SELECT(id,role) ON public.user_profiles TO authenticated;\n" +
    "CREATE POLICY canonical_forge_own_role ON public.user_profiles FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));\n",
  excerpt("CREATE OR REPLACE FUNCTION public.c34_game_manager_capabilities_research_v1", "-- Minimal disposable read-side"),
  excerpt("CREATE TABLE private.c34_t46_progression_discoveries", "CREATE OR REPLACE FUNCTION public.c34_t46_set"),
  excerpt("CREATE OR REPLACE FUNCTION public.c34_t46_get_progression_discoveries_v1", "-- No direct visibility"),
  excerpt("REVOKE ALL ON FUNCTION public.c34_t46_get_progression_discoveries_v1", "COMMIT;"),
  "COMMIT;\nNOTIFY pgrst, 'reload schema';\n",
].join("");
writeFileSync(path.join(fixture, "canonical-read-side.sql"), reads, { flag: "wx" });
