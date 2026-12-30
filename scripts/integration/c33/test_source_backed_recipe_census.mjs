// C33TX-150–169: source-backed generated recipe census and proposed scope classification, T0 only.
// Exact original helpers; alchemy/DB identity expressions only. No DB data, runtime import or writer.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const pins={
  "components/CraftingWorkspace.js": "e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba",
  "public/items/all-items.json": "9d2a7b70d29997e73a2d60dbde58dcf91fe768a8",
  "public/items/magicvariants.json": "472ef3778563ba56f572ca034ce4e237f559d6c0",
  "public/items/magicvariants.hb-armor-shield.json": "3da9b60c81b338252f6b8d54d8b01cbe081f3d16",
  "sql/20260630_01_npc_known_recipes.sql": "bdc67681c8d81b99bc9d83f1d367dc931a9c9ef1",
  "sql/20260630_02_npc_known_recipe_keys.sql": "69317a4195fbe50abb989442febf4f132fc0c84b",
  "sql/20260619_02_recipe_purchase_unlocks_and_reroll.sql": "e5d724a7915f5d52be10c07f72517b901ca1996e"
};
function examine(inputs) {
 const source=inputs["components/CraftingWorkspace.js"], lines=source.split(/\r?\n/);
 const extract=n=>{const a=lines.findIndex(x=>x.startsWith(`function ${n}(`));const b=lines.findIndex((x,i)=>i>a&&x==="}");if(a<0||b<0)throw Error("Missing source function "+n);return lines.slice(a,b+1).join("\n")};
 const names=["tag","rows","magicSignals","isForgeItem","typeFromCode","familyFromItem","flattenForgeEntries","forgeCostGp","forgeRecipe","temperRecipes","variantRecipe","titleCase","rarity","canonicalAlchemyRecipeName","isDeprecatedAlchemyRecipe","crafterRecipeKey"];
 const constants=["FORGE_CODES","PHYSICAL_VARIANTS","FUTURE_RE","FORGE_DAMAGE_TYPE_LABELS","FORGE_PROPERTY_LABELS","COMPACT_ALCHEMY_RECIPE_NAMES","DEPRECATED_ALCHEMY_RECIPE_NAMES","ALCHEMY_DYNAMIC_FORMULAS"];
 const defs=constants.map(n=>{const l=lines.find(x=>x.startsWith(`const ${n} = `));if(!l||!l.endsWith(";"))throw Error("Missing original constant "+n);return l});
 const p=lines.findIndex(x=>x.startsWith("const ALCHEMY_POTION_FORMULAS = ")),q=lines.findIndex((x,i)=>i>p&&x==="];");if(p<0||q<0)throw Error("Missing original potion list");
 defs.push(lines.slice(p,q+1).join("\n"));
 const alchemy=extract("alchemyFormulaRecipe"),db=extract("dbRecipe");
 // Only the original identity fields are exercised for alchemy and DB, not the full calculation functions.
 const aId=alchemy.split("\n").find(l=>l.trim()==="id: raw.id,");
 const dbName=db.split("\n").find(l=>l.trim().startsWith("const name ="));
 const dbDisc=db.split("\n").find(l=>l.trim().startsWith("const disciplineValue ="));
 const dbId=db.split("\n").find(l=>l.trim().startsWith("id: `db:"));
 if(!aId||!dbName||!dbDisc||!dbId)throw Error("Identity expression drift");
 const f=new Function(defs.concat(names.map(extract),`return {${names.join(",")},dynamic:ALCHEMY_DYNAMIC_FORMULAS,potions:ALCHEMY_POTION_FORMULAS,compact:COMPACT_ALCHEMY_RECIPE_NAMES,alchemyId:raw=>({${aId} name:raw.name,discipline:"Alchemy",kind:"alchemy"}),dbId:row=>{${dbName}${dbDisc}return {${dbId}name,discipline:disciplineValue,kind:row.recipe_type||row.kind||"recipe"}}};`).join("\n"))();
 const paths=["public/items/all-items.json","public/items/magicvariants.json","public/items/magicvariants.hb-armor-shield.json"];
 const inputsByPath=paths.map(path=>f.rows(JSON.parse(inputs[path])));
 const [items,core,hb]=inputsByPath;
 const candidates=[];
 const add=(origin,raw,recipe,index)=>{if(recipe&&!f.isDeprecatedAlchemyRecipe(recipe))candidates.push({origin,ordinal:index,source:String(raw?.source||recipe.source||"Herbal Formula"),discipline:recipe.discipline,kind:recipe.kind,name:recipe.name,key:f.crafterRecipeKey(recipe),id:recipe.id});};
 items.forEach((r,i)=>{if(f.isForgeItem(r))add(paths[0],r,f.forgeRecipe(r),i)});
 f.temperRecipes().forEach((r,i)=>add("CraftingWorkspace:temperRecipes",r,r,i));
 [core,hb].forEach((arr,k)=>arr.forEach((r,i)=>add(paths[k+1],r,f.variantRecipe(r),i)));
 f.dynamic.forEach((r,i)=>add("CraftingWorkspace:ALCHEMY_DYNAMIC_FORMULAS",r,f.alchemyId(r),i));
 f.potions.forEach((r,i)=>{if(!f.compact.has(r.name))add("CraftingWorkspace:ALCHEMY_POTION_FORMULAS",r,f.alchemyId(r),i)});
 const groups=new Map(),displayGroups=new Map();
 for(const row of candidates){
  if(!groups.has(row.key))groups.set(row.key,[]);groups.get(row.key).push(row);
  const k=[row.discipline.toLowerCase(),row.kind.toLowerCase(),f.canonicalAlchemyRecipeName(row.name).toLowerCase().replace(/^craft\s+/i,"").trim()].join("::");
  if(!displayGroups.has(k))displayGroups.set(k,[]);displayGroups.get(k).push(row);
 }
 const ambiguous=[...groups].filter(([,r])=>r.length!==1);
 const counts=Object.fromEntries([...new Set(candidates.map(r=>r.origin))].map(o=>[o,candidates.filter(r=>r.origin===o).length]));
 const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const provider="12345678-1234-4123-8123-123456789abc",other="12345678-1234-4123-8123-123456789abd",recipeId="12345678-1234-4123-8123-123456789abe";
 const fixtureDb=f.dbId({id:recipeId,name:"Fixture DB",discipline:"Smithing",recipe_type:"forge"});
 // Scope/row classifier for proposed server-side projection. No actual auth or catalog DB query.
 // A legacy account purchase is never a canonical grant; absence of rows is not a configured flag.
 function classify(scope,receipt){
  const hold=state=>({state,canSubmit:false,canComplete:false});
  const validId=x=>typeof x==="string"&&UUID.test(x);
  if(!scope||scope.current!==true||scope.authorized!==true||!validId(scope.providerId)||!validId(scope.actorId)||typeof scope.requestId!=="string"||!scope.requestId.trim()||!["alchemy","smithing","enchanting"].includes(scope.profession)||!Array.isArray(scope.craftProfessions)||!scope.craftProfessions.includes(scope.profession))return hold("scope-denied");
  if(!receipt||["actorId","providerId","profession","requestId"].some(k=>receipt[k]!==scope[k]))return hold("stale-scope");
  if(receipt.status!=="ready")return hold(["error","loading"].includes(receipt.status)?receipt.status:"invalid-receipt");
  if(!Array.isArray(receipt.rows))return hold("invalid-receipt");
  for(const row of receipt.rows){
   if(!row||row.character_id!==scope.providerId||Object.hasOwn(row,"player_id"))return hold("unbound-knowledge");
   if(typeof row.recipe_key!=="string"||!row.recipe_key.trim())return hold("invalid-knowledge");
   if(row.recipe_id!=null&&!validId(row.recipe_id))return hold("invalid-knowledge");
  }
  if(!receipt.rows.length)return hold("configuration-undetermined");
  // Even well-formed NPC rows still need actual DB/catalog closure and trusted current scope.
  return hold("requires-catalog-resolution");
 }
 const scope={actorId:other,providerId:provider,profession:"smithing",requestId:"request-1",current:true,authorized:true,craftProfessions:["smithing"]};
 const receipt=(rows,extra={})=>({actorId:other,providerId:provider,profession:"smithing",requestId:"request-1",status:"ready",rows,...extra});
 const grant={character_id:provider,recipe_key:fixtureDb.id,recipe_id:recipeId};
 const s1=inputs["sql/20260630_01_npc_known_recipes.sql"],s2=inputs["sql/20260630_02_npc_known_recipe_keys.sql"],purchase=inputs["sql/20260619_02_recipe_purchase_unlocks_and_reroll.sql"];
 const checks=[
 ["original smithing filter and identity use actual item rows",()=>counts[paths[0]]>0&&candidates.filter(r=>r.origin===paths[0]).every(r=>r.key.startsWith("forge:"))],
 ["original temper identity retained",()=>counts["CraftingWorkspace:temperRecipes"]===1&&candidates.some(r=>r.key==="temper:progression")],
 ["actual core variants retained",()=>counts[paths[1]]>0&&candidates.filter(r=>r.origin===paths[1]).every(r=>r.key.startsWith("enchant:"))],
 ["actual homebrew variants retain separate provenance",()=>counts[paths[2]]>0&&candidates.filter(r=>r.origin===paths[2]).every(r=>r.key.startsWith("enchant:"))],
 ["physical variant exclusions executed",()=>f.variantRecipe({key:"adamantine",name:"Adamantine"})===null&&candidates.every(r=>r.key!=="enchant:adamantine")],
 ["actual dynamic formulas preserve original IDs",()=>counts["CraftingWorkspace:ALCHEMY_DYNAMIC_FORMULAS"]>0&&candidates.filter(r=>r.origin==="CraftingWorkspace:ALCHEMY_DYNAMIC_FORMULAS").every(r=>r.id===f.dynamic[r.ordinal].id)],
 ["compact potion and deprecated exclusions retained",()=>candidates.filter(r=>r.origin==="CraftingWorkspace:ALCHEMY_POTION_FORMULAS").every(r=>!f.compact.has(r.name)&&!f.isDeprecatedAlchemyRecipe(r))],
 ["legacy key census preserves every candidate including duplicates",()=>[...groups.values()].reduce((a,r)=>a+r.length,0)===candidates.length],
 ["display dedup census separate from knowledge key census",()=>[...displayGroups.values()].reduce((a,r)=>a+r.length,0)===candidates.length&&ambiguous.every(([,r])=>r.length>1)],
 ["original DB identity uses UUID prefix and discipline",()=>fixtureDb.id==="db:"+recipeId&&fixtureDb.discipline==="Smithing"],
 ["legacy account purchase source is not character entitlement",()=>purchase.includes("public.player_recipes(player_id, recipe_id)")&&classify(scope,receipt([{player_id:other,recipe_id:recipeId}])).state==="unbound-knowledge"],
 ["NPC source grant uses canonical character and optional UUID",()=>s1.includes("character_id uuid not null references public.characters(id)")&&s2.includes("alter column recipe_id drop not null")&&classify(scope,receipt([grant])).state==="requires-catalog-resolution"],
 ["original public SELECT is not signed provider authority",()=>s1.includes("to anon, authenticated")&&s1.includes("using (true)")&&classify({...scope,authorized:false},receipt([grant])).state==="scope-denied"],
 ["empty result does not establish configuration",()=>classify(scope,receipt([])).state==="configuration-undetermined"],
 ["loading/error do not become empty knowledge",()=>["loading","error"].every(status=>classify(scope,receipt([],{status})).state===status)],
 ["foreign character row rejected",()=>classify(scope,receipt([{...grant,character_id:other}])).state==="unbound-knowledge"],
 ["stale request, provider and actor denied",()=>["requestId","providerId","actorId"].every(k=>classify(scope,receipt([grant],{[k]:"different"})).state==="stale-scope")],
 ["profession revocation denied",()=>classify({...scope,craftProfessions:[]},receipt([grant])).state==="scope-denied"],
 ["malformed grant rejected",()=>classify(scope,receipt([{...grant,recipe_id:"not-uuid"}])).state==="invalid-knowledge"],
 ["well-formed grants cannot submit or complete",()=>{const r=classify(scope,receipt([grant]));return !r.canSubmit&&!r.canComplete&&r.state==="requires-catalog-resolution"}]
 ];
 const results=checks.map(([name,test],i)=>({id:150+i,name,pass:test()===true}));
 return {results,counts,rawCounts:inputsByPath.map(r=>r.length),candidates:candidates.length,distinctKeys:groups.size,ambiguous:ambiguous.map(([key,rows])=>({key,origins:rows.map(r=>[r.origin,r.source,r.ordinal])})),displayCollisions:[...displayGroups.values()].filter(r=>r.length>1).length};
}
const inputs={};
for(const [path,sha] of Object.entries(pins)){
 const bytes=readFileSync(new URL(path === "components/CraftingWorkspace.js" ? "./original/CraftingWorkspace.js.txt" : "../../../"+path,import.meta.url));
 const actual=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 if(actual!==sha)throw Error("Original blob mismatch "+path+": "+actual);
 inputs[path]=bytes.toString("utf8");
}
const receipt=examine(inputs);
for(const row of receipt.results) console.log(`${row.pass?"PASS":"FAIL"} C33TX-${row.id}: ${row.name}`);
console.log("C33TX generated census: "+JSON.stringify({...receipt,results:undefined}));
console.log(`C33TX-150–169: ${receipt.results.filter(r=>r.pass).length}/${receipt.results.length}`);
if(receipt.results.length!==20||receipt.results.some(r=>!r.pass))process.exitCode=1;
