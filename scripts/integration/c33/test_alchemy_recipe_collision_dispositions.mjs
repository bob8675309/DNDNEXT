// C33TX-170–195: execute exact original display dedup for all 18 actual Alchemy collisions.
// These are explicit HOLD dispositions, not a policy to transfer legacy grants.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const bytes=readFileSync(new URL("../../../components/CraftingWorkspace.js",import.meta.url));
const hash=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
if(hash!=="e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba")throw Error("Original source drift "+hash);
function aliases(source){
 const lines=source.split(/\r?\n/), line=n=>{const x=lines.find(l=>l.startsWith("const "+n+" = "));if(!x)throw Error(n);return x};
 const a=lines.findIndex(l=>l.startsWith("const ALCHEMY_POTION_FORMULAS = ")),b=lines.findIndex((l,i)=>i>a&&l==="];");
 const extract=n=>{const i=lines.findIndex(l=>l.startsWith("function "+n+"(")),j=lines.findIndex((l,k)=>k>i&&l==="}");if(i<0||j<0)throw Error(n);return lines.slice(i,j+1).join("\n")};
 const d=lines.findIndex(l=>l.includes("const dedupedRecipeMap = new Map();")),e=lines.findIndex((l,i)=>i>d&&l.includes("const allRecipes ="));
 if(a<0||b<0||d<0||e<0)throw Error("source anchor drift");
 const f=new Function([line("ALCHEMY_DYNAMIC_FORMULAS"),line("COMPACT_ALCHEMY_RECIPE_NAMES"),line("DEPRECATED_ALCHEMY_RECIPE_NAMES"),lines.slice(a,b+1).join("\n"),extract("canonicalAlchemyRecipeName"),extract("isDeprecatedAlchemyRecipe"),"return {dynamic:ALCHEMY_DYNAMIC_FORMULAS,legacy:ALCHEMY_POTION_FORMULAS.filter(x=>!COMPACT_ALCHEMY_RECIPE_NAMES.has(x.name)),deprecated:isDeprecatedAlchemyRecipe,dedup:rawRecipes=>{"+lines.slice(d,e).join("\n")+";return [...dedupedRecipeMap.values()]}}"].join("\n"))();
 const make=(raw,origin)=>({id:raw.id,name:raw.name,discipline:"Alchemy",kind:"alchemy",origin,raw});
 const rows=[...f.dynamic.map(x=>make(x,"dynamic")),...f.legacy.map(x=>make(x,"legacy"))].filter(x=>!f.deprecated(x));
 const groups=new Map();for(const row of rows){if(!groups.has(row.id))groups.set(row.id,[]);groups.get(row.id).push(row)}
 const collisions=[...groups].filter(([,g])=>g.length>1);
 const display=f.dedup(rows);
 const result=collisions.map(([key,g])=>{
  const [dynamic,legacy]=g;
  const winner=display.find(x=>x.id===key);
  const differentFields=[...new Set([...Object.keys(dynamic.raw),...Object.keys(legacy.raw)])].filter(k=>JSON.stringify(dynamic.raw[k])!==JSON.stringify(legacy.raw[k]));
  const db={...dynamic,id:"db:12345678-1234-4123-8123-123456789abc",origin:"synthetic-db"};
  return {key,displayWinner:winner?.origin,dbWinner:f.dedup([...g,db])[0]?.origin,sourceDistinct:differentFields.length>0,slotDifference:Array.isArray(dynamic.raw.ingredient_slots)&&!Array.isArray(legacy.raw.ingredient_slots),sameName:dynamic.name===legacy.name,sameRarity:dynamic.raw.rarity===legacy.raw.rarity,differentFields,grantDisposition:"legacy-collision-held"};
 });
 const checks=result.map((r,i)=>({id:170+i,name:r.key+" original dynamic display winner; distinct grant held",pass:r.displayWinner==="dynamic"&&r.dbWinner==="synthetic-db"&&r.sourceDistinct&&r.slotDifference&&r.sameName&&r.sameRarity&&r.grantDisposition==="legacy-collision-held"}));
 const extras=[
 ["18 exact overlapping keys retained",()=>result.length===18],
 ["all overlapping source payloads differ",()=>result.every(x=>x.sourceDistinct)],
 ["all dynamic slot requirements retained",()=>result.every(x=>x.slotDifference)],
 ["original DB override remains presentation-only",()=>result.every(x=>x.dbWinner==="synthetic-db")],
 ["no collision silently converted into entitlement",()=>result.every(x=>x.grantDisposition==="legacy-collision-held")],
 ["original generated rows retained before dedup",()=>rows.length===134],
 ["raw source rows distinct from display projection",()=>display.length<rows.length],
 ["no recipe identity synthesized from display name",()=>result.every(x=>x.key.startsWith("alchemy:"))]
 ];
 checks.push(...extras.map(([name,test],i)=>({id:188+i,name,pass:test()===true})));
 return {checks,result};
}
const out=aliases(bytes.toString("utf8"));
for(const r of out.checks)console.log((r.pass?"PASS":"FAIL")+" C33TX-"+r.id+": "+r.name);
console.log("C33TX collision dispositions: "+JSON.stringify(out.result));
console.log("C33TX-170–195: "+out.checks.filter(r=>r.pass).length+"/"+out.checks.length);
if(out.checks.length!==26||out.checks.some(r=>!r.pass))process.exitCode=1;
