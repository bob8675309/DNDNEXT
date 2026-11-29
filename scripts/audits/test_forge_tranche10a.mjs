import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { guard, spliceManager } from "../integration/tranche10a/sources.mjs";
import { loadManifest, verifySources, verifyMarkers } from "./verify_forge_tranche10a.mjs";
const m=loadManifest();
test("exact source inventory and active pages",()=>verifySources(m));
test("rejects missing and falsely classified #345 contributions",()=>{
 const cut=structuredClone(m);
 cut.contributions.pop();
 assert.throws(()=>verifySources(cut));
 const fake=structuredClone(m);
 fake.contributions[0].startingDisposition="exact";
 assert.throws(()=>verifySources(fake),/Incorrect disposition/);
});
test("rejects active page drift",()=>{
 assert.throws(()=>verifySources(m,path=>path==="pages/npcs.js"?Buffer.from("modified"):readFileSync(path)),/pages\/npcs/);
});
test("default OFF, hosted and non-loopback activations refused",()=>{
 assert.equal(guard({}),false);
 assert.throws(()=>guard({DNDNEXT_TRANCHE10A_ROUTE:"1",VERCEL:"1"}),/Hosted/);
 assert.throws(()=>guard({DNDNEXT_TRANCHE10A_ROUTE:"1",CI:"true",GITHUB_ACTIONS:"true",PGHOST:"hosted"}),/PGHOST/);
});
test("original editor mount preserves selected ID and adds actor identity",()=>{
 const original=readFileSync("pages/npcs.js","utf8");
 const archive=readFileSync("docs/research/pr318-original/pages/npcs.js.txt","utf8");
 const derived=spliceManager(original,archive);
 assert.match(derived,/key=\{userId \+ ":" \+ String\(selected.id\)\}/);
 assert.match(derived,/characterId=\{selected.id\}/);
 assert.throws(()=>spliceManager("",archive),/source anchor/);
});
test("missing, duplicate and reordered executed markers fail",()=>{
 const log=["FORGE","DESTINATION","EDITOR","LATE-LOAD","LATE-SAVE","DENIAL"].map(id=>"PASS TR10-"+id+": signed");
 verifyMarkers(log.join("\n"));
 assert.throws(()=>verifyMarkers(log.slice(1).join("\n")));
 assert.throws(()=>verifyMarkers(log.concat(log[0]).join("\n")));
 assert.throws(()=>verifyMarkers(log.reverse().join("\n")));
});
