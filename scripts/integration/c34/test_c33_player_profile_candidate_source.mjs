import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import {buildC33PlayerProfileCandidate} from "./candidates/c33_player_profile_candidate.mjs";
const source=fs.readFileSync("components/PlayerCharacterProfilePanelUnified.js");
const sha=crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob "+source.length+"\0"),source])).digest("hex");
test("C33 candidate is exact derived G2 successor, default remains original #345 safe-column intermediate",()=>{
 assert.equal(sha,"d4500ee5aacb11e69bb666b33d587fd8a4b4839a");
 const candidate=buildC33PlayerProfileCandidate(source.toString("utf8"));
 assert.equal(candidate,fs.readFileSync("components/C33PlayerProfileCandidate.js","utf8"));
 assert.ok(!candidate.includes('.from("characters")'));
 assert.ok(!candidate.includes('.from("character_permissions")'));
 assert.ok(candidate.includes('creatingCharacter || (!character && needsCharacter)'));
 assert.ok(candidate.includes('Retry linked profiles'));
 assert.ok(candidate.includes('PlayerCharacterCreator key={sessionUser.id}'));
 assert.ok(candidate.includes('activeProfileUserIdRef.current === actorId && profileLoadRequestRef.current === requestEpoch'));
 for(const p of ["pages/_app.js","components/PlayerCharacterProfilePanel.js","components/MapPageClient.js","pages/town/[id].js","components/character/CharacterInteractionPanel.js"])assert.ok(!fs.readFileSync(p,"utf8").includes("C33PlayerProfileCandidate"),"Candidate mounted: "+p);
});
