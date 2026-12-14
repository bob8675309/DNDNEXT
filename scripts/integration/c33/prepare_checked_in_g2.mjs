// Run the accepted host-ON derivation, then replace only its scratch mount
// with the real checked-in wrapper and explicit local gate. Preserve RED,
// original signed role/retry/revocation/actor cases, and teardown.
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import {execFileSync} from "node:child_process";
import {buildC33PlayerProfileCandidate} from "../c34/candidates/c33_player_profile_candidate.mjs";
const blob=p=>{const b=fs.readFileSync(p);return crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");};
assert.equal(blob("scripts/integration/c33/prepare_combined_g2_host_on.mjs"),"81cb5903673c79d9b31fb3ca852937b799b9b33b");
const source="components/PlayerCharacterProfilePanelUnified.js";
const checked="components/C33CombinedPlayerProfileCandidate.js";
assert.equal(fs.readFileSync(checked,"utf8"),buildC33PlayerProfileCandidate(fs.readFileSync(source,"utf8")));
const historicalWrapper="scripts/integration/c33/legacy-profile-sources/components/PlayerCharacterProfilePanel.js";
assert.equal(blob(historicalWrapper),"647615f83d931e4878cd2fd6794d54bef5f83aa1");
const currentPins={
  "components/PlayerCharacterProfilePanel.js": "754a527251092249d6a44ace244bcab2e8f9ffdc",
  "components/PlayerCharacterProfilePanelUnified.js": "40f0c1df5536bdd169758ec3ece5fd7e57d5a699",
  "components/C33CombinedPlayerProfileCandidate.js": "bb9a849f1d6a4bdb7b06cedd90ca6f9a3d7820c3",
  "utils/c33G2ProfileListingCandidate.js": "7e214ebcbc63fefc84c467bc89c55e0df3bbf096",
  "pages/_app.js": "ea3b5ecb041d26c2e4d8b416ae1e0273098b9204",
  "components/MapPageClient.js": "61f8738da2ca3d8635b5a413bfdc18c094228a0a",
  "sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql": "9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3",
  "sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql": "afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac",
  "sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql": "01e48823ac3a46aa5880e98200e97c2595501ce7"
};
for(const [file,sha] of Object.entries(currentPins))assert.equal(blob(file),sha,"Current checked-in source drift: "+file);
const base="scripts/integration/c34/.c33-combined-g2-host-on.mjs",out="scripts/integration/c34/.c33-checked-in-g2.mjs";
assert.ok(["--check","--write"].includes(process.argv[2]));
assert.ok(!fs.existsSync(base)&&!fs.existsSync(out));
execFileSync(process.execPath,["scripts/integration/c33/prepare_combined_g2_host_on.mjs","--write"],{stdio:"inherit"});
try {
 let runner=fs.readFileSync(base,"utf8");
 const replace=(a,b)=>{assert.equal(runner.split(a).length,2,"Checked-in G2 anchor drift: "+a);runner=runner.replace(a,b);};
 // Preserve the old wrapper pin against the exact archive, and add a
 // separate pin for the intentionally changed current wrapper. No legacy
 // runner or source guard is deleted or relaxed.
 replace('"components/PlayerCharacterProfilePanel.js":"647615f83d931e4878cd2fd6794d54bef5f83aa1",',JSON.stringify(historicalWrapper)+':"647615f83d931e4878cd2fd6794d54bef5f83aa1",\n "components/PlayerCharacterProfilePanel.js":"754a527251092249d6a44ace244bcab2e8f9ffdc",\n "components/C33CombinedPlayerProfileCandidate.js":"bb9a849f1d6a4bdb7b06cedd90ca6f9a3d7820c3",\n "utils/c33G2ProfileListingCandidate.js":"7e214ebcbc63fefc84c467bc89c55e0df3bbf096",');
 replace('NEXT_PUBLIC_C33_PROFILE_CANDIDATE:overlaid?"disposable":"0",','NEXT_PUBLIC_C33_G2_PROFILE_LISTING:overlaid?"disposable":"0",NEXT_PUBLIC_C33_PROFILE_CANDIDATE:overlaid?"disposable":"0",');
 replace('fs.writeFileSync(originalPanelPath,candidate);overlaid=true;','assert.equal(fs.readFileSync(path.join(root,"components/C33CombinedPlayerProfileCandidate.js"),"utf8"),candidate);overlaid=true;\n console.log("PASS C33G2-CHECKED-IN-MOUNT: exact checked-in successor selected by explicit local gate; original source not overlaid");');
 replace('if(overlaid)fs.writeFileSync(originalPanelPath,originalPanel);','// No original source overlay was performed.');
 replace('PASS C33G2-HOST-ON-BROWSER:','PASS C33G2-CHECKED-IN-HOST-BROWSER:');
 // Check ALL inherited runner pins before starting Docker, not just the
 // newly introduced files. The generated runner repeats this at execution.
 const pinBlock=runner.match(/const pinned=(\{[\s\S]*?\n\});/);
 assert.ok(pinBlock,"Missing inherited pin block");
 const runnerPins=JSON.parse(pinBlock[1]);
 for(const [file,sha] of Object.entries(runnerPins))assert.equal(blob(file),sha,"Derived runner source drift: "+file);
 console.log("PASS C33G2-CHECKED-IN-PINS: historical wrapper archived; current wrapper, gate, candidate and every inherited runner pin verified");
 if(process.argv[2]==="--write")fs.writeFileSync(out,runner,{flag:"wx"});
 else execFileSync(process.execPath,["--input-type=module","--check"],{input:runner,stdio:["pipe","inherit","inherit"]});
} finally {fs.rmSync(base,{force:true});}
