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
const base="scripts/integration/c34/.c33-combined-g2-host-on.mjs",out="scripts/integration/c34/.c33-checked-in-g2.mjs";
assert.equal(process.argv[2],"--write");
assert.ok(!fs.existsSync(base)&&!fs.existsSync(out));
execFileSync(process.execPath,["scripts/integration/c33/prepare_combined_g2_host_on.mjs","--write"],{stdio:"inherit"});
try {
 let runner=fs.readFileSync(base,"utf8");
 const replace=(a,b)=>{assert.equal(runner.split(a).length,2,"Checked-in G2 anchor drift: "+a);runner=runner.replace(a,b);};
 replace('NEXT_PUBLIC_C33_PROFILE_CANDIDATE:overlaid?"disposable":"0",','NEXT_PUBLIC_C33_G2_PROFILE_LISTING:overlaid?"disposable":"0",NEXT_PUBLIC_C33_PROFILE_CANDIDATE:overlaid?"disposable":"0",');
 replace('fs.writeFileSync(originalPanelPath,candidate);overlaid=true;','assert.equal(fs.readFileSync(path.join(root,"components/C33CombinedPlayerProfileCandidate.js"),"utf8"),candidate);overlaid=true;\n console.log("PASS C33G2-CHECKED-IN-MOUNT: exact checked-in successor selected by explicit local gate; original source not overlaid");');
 replace('if(overlaid)fs.writeFileSync(originalPanelPath,originalPanel);','// No original source overlay was performed.');
 replace('PASS C33G2-HOST-ON-BROWSER:','PASS C33G2-CHECKED-IN-HOST-BROWSER:');
 fs.writeFileSync(out,runner,{flag:"wx"});
} finally {fs.rmSync(base,{force:true});}
