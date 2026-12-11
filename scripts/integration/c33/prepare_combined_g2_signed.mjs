// C33 combined G2 source-derived successor; never imported by application.
// Keep historical #398 generator/runner exact and exercise the combined shell
// with the loopback Profile host explicitly OFF. The host-ON join is separate.
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import {buildC33PlayerProfileCandidate} from "../c34/candidates/c33_player_profile_candidate.mjs";
const pinned={
 "scripts/integration/c34/candidates/c33_player_profile_candidate.mjs":"541923087969b00d1c210d07829354d4774b712b",
 "scripts/integration/c34/candidates/t46_global_g2_player_profile_overlay.mjs":"eb6558a181c563c707440df83a06edc8c8b66c40",
 "scripts/integration/c34/test_c33_player_profile_candidate_signed.mjs":"ea3820fc338840e8623de43e54c979cb0824b1f1",
 "components/C33PlayerProfileCandidate.js":"84a0b1d5c4604c7329ddd1a3d247502003adf563",
 "components/PlayerCharacterProfilePanelUnified.js":"40f0c1df5536bdd169758ec3ece5fd7e57d5a699",
 "pages/_app.js":"ea3b5ecb041d26c2e4d8b416ae1e0273098b9204",
 "components/CreatorBackstoryPanel.js":"ae8a35a9f249472df3b913c5f40011f66fb2892f",
 "components/CharacterSheetPanel.js":"b757003cfed1c7646e3d6c1bc32211a38545fa3d",
 "components/MerchantPanel.js":"448f8e06172b889201239ae84c84983098b449f4"
};
const gitBlob=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
function verify(b,sha,path){assert.equal(gitBlob(b),sha,"Source drift: "+path);return b.toString("utf8");}
const sources=Object.fromEntries(Object.entries(pinned).map(([p,sha])=>[p,verify(fs.readFileSync(p),sha,p)]));
const profile=sources["components/PlayerCharacterProfilePanelUnified.js"];
const candidate=buildC33PlayerProfileCandidate(profile);
for(const s of [
 'c33ProfileCandidate ? null : supabase.rpc("is_admin")',
 'open && !showCreator && profileActorId === sessionUser.id',
 '<C33NpcProfileHost actorId={profileActorId} characterId={character.id} onClose={closePanel} />',
 'PlayerCharacterCreator key={sessionUser.id}',
 'activeProfileUserIdRef.current === actorId && profileLoadRequestRef.current === requestEpoch',
 'creatingCharacter || (!character && needsCharacter)',
 'if (listResult?.error) throw listResult.error;',
 'Retry linked profiles'
])assert.ok(candidate.includes(s),"Combined G2 lost "+s);
for(const s of ['.from("characters")','.from("character_permissions")','function characterSelectColumns()'])assert.ok(!candidate.includes(s),"Combined G2 retained "+s);
assert.ok(sources["pages/_app.js"].includes("c33ProfileCandidate && <GlobalNpcProfileOverlay />"));
assert.throws(()=>verify(Buffer.from(profile+"\n"),pinned["components/PlayerCharacterProfilePanelUnified.js"],"changed fixture"),/Source drift/);
assert.throws(()=>buildC33PlayerProfileCandidate(profile.replace("const normalized = uniqueCharacters(rows);","const normalized = rows;")),/drift/);
console.log("PASS C33G2-COMBINED-SOURCE: exact original transform on current source preserves primary host/actor/Forge, eliminates both raw fallbacks; source drift rejects");
let runner=sources["scripts/integration/c34/test_c33_player_profile_candidate_signed.mjs"];
function replace(from,to){assert.equal(runner.split(from).length,2,"Inherited G2 runner anchor drift: "+from);runner=runner.replace(from,to);}
replace('"components/PlayerCharacterProfilePanelUnified.js":"d4500ee5aacb11e69bb666b33d587fd8a4b4839a",','"components/PlayerCharacterProfilePanelUnified.js":"'+pinned["components/PlayerCharacterProfilePanelUnified.js"]+'",\n "pages/_app.js":"'+pinned["pages/_app.js"]+'",');
replace('NEXT_PUBLIC_C34_T28_P2_TOWN_SHOP:"0",','NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"0",NEXT_PUBLIC_C34_T28_P2_TOWN_SHOP:"0",');
replace('const candidate=fs.readFileSync(path.join(root,"components/C33PlayerProfileCandidate.js"),"utf8");\n assert.equal(candidate,buildC33PlayerProfileCandidate(originalPanel.toString("utf8")));','const candidate=buildC33PlayerProfileCandidate(originalPanel.toString("utf8"));\n assert.ok(candidate.includes("<C33NpcProfileHost actorId={profileActorId}"));\n assert.ok(!candidate.includes(\'.from("character_permissions")\'));');
replace('#398 safe-column correction still issues direct tagged-character fallback','combined safe-column baseline still issues direct tagged-character fallback');
replace('PASS C33G2-CHECKED-IN: exact isolated successor passed inherited signed role, focus, name and actor tests','PASS C33G2-COMBINED-BROWSER: source-derived combined successor passed inherited signed role, focus, name and actor tests with loopback host OFF');
const output="scripts/integration/c34/.c33-combined-g2-signed.mjs";
assert.ok(!fs.existsSync(output),"Refuse existing derived runner overwrite");
if(process.argv[2]==="--write"){
 assert.equal(process.env.CI,"true");assert.equal(process.env.GITHUB_ACTIONS,"true");
 assert.notEqual(process.env.VERCEL,"1");
 fs.writeFileSync(output,runner,{flag:"wx"});
}else assert.equal(process.argv[2],"--check");
