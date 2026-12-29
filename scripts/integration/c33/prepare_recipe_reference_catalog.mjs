// Research-only: exact previous source census, independent of DB or auth.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function pinned(p,sha){
 const b=readFileSync(p),actual=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
 assert.equal(actual,sha,p);return b.toString("utf8");
}
export function prepareC33RecipeReferenceCatalog(){
// Execute exact previous source census function with one in-memory output extension.
// No edits to the original harness; its 20 assertions still run independently.
const prev=pinned("scripts/integration/c33/test_source_backed_recipe_census.mjs","c204a747ccddbc4db6a7512ab65ed3f8eacaebe6");
const pa=prev.indexOf("const pins="),pb=prev.indexOf("function examine(inputs)"),pe=prev.indexOf("\nconst inputs={};",pb);
assert.ok(pa>0&&pb>pa&&pe>pb);
const pins=new Function(prev.slice(pa,pb)+"return pins;")();
const inputs=Object.fromEntries(Object.entries(pins).map(([p,h])=>[p,pinned(p,h)]));
const oldReturn="return {results,counts,rawCounts:",replacement="return {candidateRows:candidates,results,counts,rawCounts:";
const examineSource=prev.slice(pb,pe);assert.equal(examineSource.split(oldReturn).length,2);
const census=new Function(examineSource.replace(oldReturn,replacement)+"\nreturn examine;")()(inputs);
assert.equal(census.results.length,20);assert.ok(census.results.every(x=>x.pass));assert.equal(census.candidates,267);assert.ok(Array.isArray(census.candidateRows));assert.equal(census.candidateRows.length,census.candidates);
const groups=new Map();
for(const r of census.candidateRows){if(!groups.has(r.key))groups.set(r.key,[]);groups.get(r.key).push(r)}
assert.equal(groups.size,249);
const catalog=[...groups].map(([key,rows])=>{
 const professions=[...new Set(rows.map(r=>r.discipline.toLowerCase()))];assert.equal(professions.length,1);
 return {legacy_key:key,profession:professions[0],canonical_key:key,db_id:null,classification:rows.length===1?"generated-reference":"legacy-collision-held"};
});
assert.equal(catalog.filter(r=>r.classification==="legacy-collision-held").length,18);
 return catalog;
}
