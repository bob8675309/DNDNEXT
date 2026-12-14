import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import {execFileSync} from "node:child_process";
import {buildC33PlayerProfileCandidate} from "../c34/candidates/c33_player_profile_candidate.mjs";
const read=p=>fs.readFileSync(p,"utf8");
const blob=p=>{const b=fs.readFileSync(p);return crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");};
test("checked-in combined G2 exactly equals accepted current derivation; original baseline intact",()=>{
 assert.equal(blob("components/PlayerCharacterProfilePanelUnified.js"),"40f0c1df5536bdd169758ec3ece5fd7e57d5a699");
 assert.equal(blob("components/C33PlayerProfileCandidate.js"),"84a0b1d5c4604c7329ddd1a3d247502003adf563");
 assert.equal(blob("pages/_app.js"),"ea3b5ecb041d26c2e4d8b416ae1e0273098b9204");
 const candidate=read("components/C33CombinedPlayerProfileCandidate.js");
 assert.equal(candidate,buildC33PlayerProfileCandidate(read("components/PlayerCharacterProfilePanelUnified.js")));
 for(const s of ['.from("characters")','.from("character_permissions")'])assert.ok(!candidate.includes(s));
 for(const s of ['<C33NpcProfileHost actorId={profileActorId}', 'PlayerCharacterCreator key={sessionUser.id}','Retry linked profiles','activeProfileUserIdRef.current === actorId && profileLoadRequestRef.current === requestEpoch'])assert.ok(candidate.includes(s));
 const wrapper=read("components/PlayerCharacterProfilePanel.js");
 const historical="scripts/integration/c33/legacy-profile-sources/components/PlayerCharacterProfilePanel.js";
 assert.equal(blob(historical),"647615f83d931e4878cd2fd6794d54bef5f83aa1");
 const reconstructed=wrapper.replace('import C33CombinedPlayerProfileCandidate from "./C33CombinedPlayerProfileCandidate";\nimport { c33G2ProfileListingCandidate } from "../utils/c33G2ProfileListingCandidate";\n',"").replace('// Keep the original global mount unchanged by default. The candidate is only\n// reachable under both explicit local research gates.\nexport default c33G2ProfileListingCandidate\n  ? C33CombinedPlayerProfileCandidate\n  : PlayerCharacterProfilePanelUnified;','export default PlayerCharacterProfilePanelUnified;');
 assert.equal(reconstructed,read(historical),"Only the explicit gate/imports may differ from the historical compatibility wrapper");
 assert.ok(wrapper.includes('export default c33G2ProfileListingCandidate\n  ? C33CombinedPlayerProfileCandidate\n  : PlayerCharacterProfilePanelUnified;'));
});
test("actual gate is OFF by default, without parent, for hosted/non-exact URLs; ON only for both disposable flags and exact loopback",()=>{
 const probe=(profile,listing,url)=>{
  const env={...process.env};
  for(const [k,v] of Object.entries({NEXT_PUBLIC_C33_PROFILE_CANDIDATE:profile,NEXT_PUBLIC_C33_G2_PROFILE_LISTING:listing,NEXT_PUBLIC_SUPABASE_URL:url})){if(v===undefined)delete env[k];else env[k]=v;}
  return execFileSync(process.execPath,["--input-type=module","-e",'import {c33G2ProfileListingCandidate as enabled} from "./utils/c33G2ProfileListingCandidate.js"; console.log(enabled);'],{env,encoding:"utf8"}).trim();
 };
 for(const row of [[undefined,undefined,undefined],["disposable",undefined,"http://127.0.0.1:54321"],["0","disposable","http://127.0.0.1:54321"],["disposable","disposable","https://example.invalid"],["disposable","disposable","http://localhost:54321"],["disposable","1","http://127.0.0.1:54321"]])assert.equal(probe(...row),"false");
 assert.equal(probe("disposable","disposable","http://127.0.0.1:54321"),"true");
});
