// C33TX-210–229: proposed recipe revision contract, isolated T0 only.
// Synthetic values are NOT balancing decisions. No runtime import, authority, DB or writer.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function pin(path,sha){
 const bytes=readFileSync(new URL(path === "components/CraftingWorkspace.js" ? "./original/CraftingWorkspace.js.txt" : "../../../"+path,import.meta.url));
 const actual=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 if(actual!==sha)throw Error("Source drift "+path);
 return bytes.toString("utf8");
}
function testRevisionContract(original,prior){
 const start=prior.indexOf("function normalizeRecipeIdentity(entry)"),end=prior.indexOf("\nfunction resolveRecipeKnowledge",start);
 if(start<0||end<0)throw Error("identity anchor drift");
 const normalize=new Function(prior.slice(start,end)+"\nreturn normalizeRecipeIdentity;")();
 // Proposed canonical representation, NOT a trusted server store or gameplay formula.
 // Canonical object field order only; array order, values and types remain significant.
 function canonical(value){
  if(value===null||typeof value==="string"||typeof value==="boolean")return JSON.stringify(value);
  if(typeof value==="number"&&Number.isFinite(value))return JSON.stringify(value);
  if(Array.isArray(value)){
   if(Object.keys(value).length!==value.length||!Array.from({length:value.length},(_,i)=>Object.hasOwn(value,i)).every(Boolean))throw Error("Non-JSON array");
   return "["+value.map(canonical).join(",")+"]";
  }
  if(value&&typeof value==="object"&&Object.getPrototypeOf(value)===Object.prototype)
   return "{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonical(value[k])).join(",")+"}";
  throw Error("Non-JSON definition");
 }
 function revision(entry,revisionId,definition){
  const identity=normalize(entry);
  if(!identity||typeof revisionId!=="string"||!revisionId.trim()||!definition||typeof definition!=="object"||Array.isArray(definition))throw Error("Invalid revision input");
  // Full canonical bytes as comparison witness. Future DB must use trusted, persisted digest.
  const bytes=canonical(definition);
  return {identity:identity.canonical,revisionId,bytes};
 }
 function buildStore(rows,active){
  const records=new Map();
  for(const r of rows){
   const key=JSON.stringify([r.identity,r.revisionId]);
   if(records.has(key))throw Error("Duplicate revision identifier");
   records.set(key,Object.freeze({...r}));
  }
  const pointers=new Map();
  for(const [id,rev] of active){
   if(pointers.has(id)||!records.has(JSON.stringify([id,rev])))throw Error("Invalid active pointer");
   pointers.set(id,rev);
  }
  return {get:(id,rev)=>records.get(JSON.stringify([id,rev])),active:id=>pointers.get(id)};
 }
 function compare(store,receipt,selection){
  const hold=state=>({state,canSubmit:false,canComplete:false});
  if(!receipt||typeof receipt.identity!=="string"||typeof receipt.revisionId!=="string"||typeof receipt.bytes!=="string")return hold("legacy-review-required");
  if(receipt.identity!==selection)return hold("identity-mismatch");
  const stored=store.get(receipt.identity,receipt.revisionId);
  if(!stored||stored.bytes!==receipt.bytes)return hold("revision-mismatch");
  const current=store.active(selection);
  if(!current)return hold("no-active-revision");
  if(current!==receipt.revisionId)return hold("prior-revision-review");
  return hold("current-revision-reference");
 }
 const entries=[
  {sourceKind:"generated",sourceId:"dynamic-formula-source",discipline:"Alchemy",id:"alchemy:fixture"},
  {sourceKind:"generated",sourceId:"forge-catalog-source",discipline:"Smithing",id:"forge:fixture"},
  {sourceKind:"generated",sourceId:"variant-source",discipline:"Enchanting",id:"enchant:fixture"}
 ];
 const baseline={name:"Synthetic formula",dc:11,quantity:1,price:7,materials:[{key:"first",quantity:1},{key:"second",quantity:2}],effect:{duration:1,value:2}};
 const updated={...baseline,dc:12,quantity:2,price:9,materials:[{key:"first",quantity:2},{key:"second",quantity:2}],effect:{duration:2,value:3}};
 const one=entries.map(e=>revision(e,"fixture-v1",baseline)),two=entries.map(e=>revision(e,"fixture-v2",updated));
 const store=buildStore([...one,...two],two.map(r=>[r.identity,r.revisionId]));
 const check=(receipt,identity=one[0].identity,s=store)=>compare(s,receipt,identity);
 const throws=fn=>{try{fn();return false}catch{return true}};
 const exact=(a,b)=>canonical(a)===canonical(b);
 const cases=[];
 entries.forEach((e,i)=>cases.push(["stable identity survives synthetic "+e.discipline+" rebalance",()=>one[i].identity===two[i].identity&&one[i].bytes!==two[i].bytes&&check(two[i],two[i].identity).state==="current-revision-reference"]));
 cases.push(
 ["historical recipe content remains available after new revision",()=>store.get(one[0].identity,"fixture-v1").bytes===canonical(baseline)],
 ["historical revision needs explicit disposition, not automatic rewrite",()=>check(one[0]).state==="prior-revision-review"],
 ["changed DC changes revision bytes",()=>revision(entries[0],"x",{...baseline,dc:99}).bytes!==one[0].bytes],
 ["changed material quantity and order are retained",()=>revision(entries[0],"x",{...baseline,materials:[...baseline.materials].reverse()}).bytes!==one[0].bytes&&revision(entries[0],"x",{...baseline,materials:updated.materials}).bytes!==one[0].bytes],
 ["economic and effect changes are versioned",()=>revision(entries[0],"x",{...baseline,price:updated.price,effect:updated.effect}).bytes!==one[0].bytes],
 ["object property ordering does not create false revision",()=>exact(baseline,Object.fromEntries(Object.entries(baseline).reverse()))],
 ["source provenance remains part of identity",()=>revision({...entries[0],sourceId:"legacy-formula-source"},"x",baseline).identity!==one[0].identity],
 ["discipline remains part of identity",()=>one[0].identity!==one[1].identity&&one[1].identity!==one[2].identity],
 ["database bare and prefixed UUID retain one identity",()=>{const id="12345678-1234-4123-8123-123456789abc",e={sourceKind:"db",sourceId:"public.recipes",discipline:"Alchemy",id};return revision(e,"x",baseline).identity===revision({...e,id:"db:"+id},"x",baseline).identity}],
 ["same revision identifier cannot overwrite stored content",()=>throws(()=>buildStore([one[0],revision(entries[0],"fixture-v1",updated)],[]))],
 ["active pointer cannot reference missing revision",()=>throws(()=>buildStore(one,[[one[0].identity,"missing"]]))],
 ["tampered receipt content cannot pass comparison",()=>check({...two[0],bytes:one[0].bytes}).state==="revision-mismatch"],
 ["wrong recipe identity cannot pass comparison",()=>check(two[1]).state==="identity-mismatch"],
 ["legacy snapshots without trusted revision remain review-only",()=>check({recipe_id:entries[0].id,plan_payload:{recipe:baseline}}).state==="legacy-review-required"],
 ["no active revision remains held",()=>check(one[0],one[0].identity,buildStore(one,[])).state==="no-active-revision"],
 ["malformed non-JSON definition rejected",()=>throws(()=>revision(entries[0],"x",{dc:NaN}))&&throws(()=>revision(entries[0],"x",{dc:undefined}))],
 ["original plan stores recipe snapshots in both payloads; all revision comparison states hold writers",()=>{const a=original.indexOf("    result_item_payload: {\n      recipe,"),b=original.indexOf("    plan_payload: {\n      recipe,",a);return a>=0&&b>a&&[one[0],two[0],null,{...two[0],bytes:"forged"}].every(r=>{const out=check(r);return !out.canSubmit&&!out.canComplete})}]
 );
 return cases.map(([name,fn],i)=>({id:210+i,name,pass:fn()===true}));
}
const result=testRevisionContract(pin("components/CraftingWorkspace.js","e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba"),pin("scripts/integration/c33/test_canonical_recipe_knowledge_candidate.mjs","2d71d555fb953793b39b20a77fcea793773ef41e"));
for(const row of result)console.log((row.pass?"PASS":"FAIL")+" C33TX-"+row.id+": "+row.name);
console.log("C33TX-210–229: "+result.filter(r=>r.pass).length+"/"+result.length+" isolated revision-contract assertions");
if(result.length!==20||result.some(r=>!r.pass))process.exitCode=1;
