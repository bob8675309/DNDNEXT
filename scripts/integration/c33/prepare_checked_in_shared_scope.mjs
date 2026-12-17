// Source-locked checked-in shared Profile composition. Both signed suites
// keep their original fixtures and assertions; only the candidate mount changes.
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import {execFileSync} from "node:child_process";
import {deriveInventorySharedConsumer} from "./derive_inventory_shared_consumer.mjs";
import {deriveInventoryClassMount} from "./derive_inventory_class_mount.mjs";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",PGDATABASE:"postgres",DNDNEXT_C34_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY",DNDNEXT_C33_SCOPE_CONFIRM:"C33_SHARED_SCOPE_LOCAL_ONLY"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");
const read=p=>fs.readFileSync(p,"utf8");
const blob=p=>{const b=fs.readFileSync(p);return crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");};
const replace=(c,a,b)=>{assert.equal(c.split(a).length,2,"Shared checked-in source drift: "+a);return c.replace(a,b);};
const prior="scripts/integration/c33/prepare_combined_shared_scope.mjs",commerce="scripts/integration/c33-canonical/shared-profile-commerce-browser.mjs";
assert.equal(blob(prior),"8997d1721d509528eca5a491d90bca1563b29aaa");
assert.equal(blob(commerce),"88fd75a825292075dc32a87d120cb0c6b4097767");
const scratch=["components/C33CombinedSheetScratch.jsx","components/C33CombinedNpcScratch.jsx","components/character/C33CombinedInteractionScratch.jsx","scripts/integration/c34/.c33-combined-shared-scope.mjs"];
const outScope="scripts/integration/c34/.c33-checked-in-shared-scope.mjs",outCommerce="scripts/integration/c33-canonical/.c33-checked-in-shared-commerce.mjs";
const mode=process.argv[2];
assert.ok(["--check","--scope","--commerce"].includes(mode));
for(const p of [...scratch,outScope,outCommerce])assert.ok(!fs.existsSync(p),"Refuse existing "+p);
// Canonical editor authority is reused unchanged by the Inventory-only view.
for(const [p,s] of [["utils/c33ManagerWrite.js","c9aebc51aa75119d54b6e92c231fcaa70b692619"],["utils/c34/t31GameManagerRoleProfileCandidate.mjs","1ffba17d4fed9b6717e631dea07613487a6bd9ba"],["utils/c34/readNonMapNpcProfileCandidate.mjs","80501d106db9788c466ab39e63a2f6c062a9b0a7"]])assert.equal(blob(p),s,"Canonical narrative authority drift "+p);
// Preserve the existing scoped export guard and official renderer/model.
for(const [p,s] of [["utils/c33ScopedPrint.mjs","b757c0ca46f246d380ff741a19005a43768b5d85"],["utils/printableCharacterSheet.js","adbb1ca2a5482622711f0ec5601d42cd0d8bd7ae"],["utils/officialCharacterSheetPdf.js","c3ba3651e2e3d8aafbae3b4ad195d53ee25199f0"]])assert.equal(blob(p),s,"Official print authority drift "+p);
// Existing canonical discovery UI and signed fixture reader are source-pinned.
for(const [p,s] of [["components/c34/DiscoveredProgressionIntel.jsx","9dcb19a057680dc5b987449373185d4570d29bf6"],["scripts/integration/c33-canonical/inventory-writer-read-fixture.sql","28e45445e1cad51fe593160dc828f0e8c2b36d7f"],["sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql","01e48823ac3a46aa5880e98200e97c2595501ce7"]])assert.equal(blob(p),s,"Discovery authority drift "+p);
// Exact local-tested adapter and original guarded numeric authority.
for(const [p,s] of [["utils/c33SharedEquipmentSnapshot.mjs","ab616ed363ee2f578308057cb0262db4aa78e2bc"],["scripts/integration/c33-canonical/test-shared-equipment-snapshot.mjs","11bc71ee048a9fdbb6ee1a377238297541f46ccc"],["scripts/integration/c33-canonical/sheet-equipment-fixture.sql","67aa5aed428ac82bd680beedf068e4a9ba2ce3a9"],["utils/authoritativeEquipmentEffects.js","f1ec465172fbfcbd4d8188b5dd09afab80f1a43b"],["scripts/integration/c33-canonical/install-sheet-equipment.mjs","90d351c5447c1a63fac5b20851523ff36feeca99"]])assert.equal(blob(p),s,"Equipment authority drift "+p);
execFileSync(process.execPath,["--test","scripts/integration/c33-canonical/test-shared-equipment-snapshot.mjs"],{stdio:"inherit"});
// Source-locked Class display adapter; retain original signed reader tests.
for(const [p,s] of [["utils/c33InventoryClassDisplay.mjs","59bf8f9d3d53e7d2e37c3e7c44b9d4b531c3fdc3"],["scripts/integration/c33-canonical/test-inventory-class-display.mjs","7043f6c85f35725e8506dfd8193ff87b11404e93"]])assert.equal(blob(p),s,"Class display adapter drift "+p);
execFileSync(process.execPath,["--test","scripts/integration/c33-canonical/test-inventory-class-display.mjs"],{stdio:"inherit"});
const checked=["components/C33CombinedScopedSheet.jsx","components/C33CombinedScopedNpc.jsx","components/character/C33CombinedInteractionCandidate.jsx","components/character/C33SharedProfileHost.jsx","utils/c33SharedProfileCandidate.js"];
const expectedHost="import React from \"react\";\nimport CombinedInteraction from \"./C33CombinedInteractionCandidate\";\nimport { c33SharedProfileCandidate } from \"../../utils/c33SharedProfileCandidate\";\n\n// Checked-in local research host. Existing application consumers stay on\n// their accepted path until this composition passes its own signed tests.\nexport default function C33SharedProfileHost(props) {\n  if (!c33SharedProfileCandidate) return null;\n  return <CombinedInteraction {...props} />;\n}\n";
const expectedGate="// Explicit local-only shared Profile research switch. Commerce and stock\n// still require their independent existing parent/writer gates.\nexport const c33SharedProfileCandidate = (() => {\n  try {\n    return process.env.NEXT_PUBLIC_C33_SHARED_PROFILE === \"disposable\" &&\n      process.env.NEXT_PUBLIC_SUPABASE_URL === \"http://127.0.0.1:54321\";\n  } catch (error) {\n    if (error instanceof ReferenceError) return false;\n    throw error;\n  }\n})();\n";
assert.equal(read(checked[3]),expectedHost);
assert.equal(read(checked[4]),expectedGate);
// Evaluate the real switch with fresh module instances, including denial
// for hosted, missing, invalid and non-exact loopback configurations.
for(const [flag,url,expected] of [[null,null,"false"],[null,"http://127.0.0.1:54321","false"],["0","http://127.0.0.1:54321","false"],["disposable","https://example.invalid","false"],["disposable","http://localhost:54321","false"],["disposable","http://127.0.0.1:54321","true"]]){
 const e={...env};for(const [k,v] of Object.entries({NEXT_PUBLIC_C33_SHARED_PROFILE:flag,NEXT_PUBLIC_SUPABASE_URL:url})){if(v===null)delete e[k];else e[k]=v;}
 assert.equal(execFileSync(process.execPath,["--input-type=module","-e",'import {c33SharedProfileCandidate as enabled} from "./utils/c33SharedProfileCandidate.js";console.log(enabled);'],{env:e,encoding:"utf8"}).trim(),expected);
}
// Verify actual consumer gate and preserve the historical overlay exactly.
for(const [p,s,i,e,r,u,expected] of [
 [null,"disposable","disposable","0","0","http://127.0.0.1:54321","false"],
 ["disposable","disposable",null,"0","0","http://127.0.0.1:54321","false"],
 ["disposable","0","disposable","0","0","http://127.0.0.1:54321","false"],
 ["disposable","disposable","disposable","0","0","https://example.invalid","false"],
 ["disposable","disposable","disposable","0","0","http://localhost:54321","false"],
 ["disposable","disposable","disposable","disposable","0","http://127.0.0.1:54321","false"],
 ["disposable","disposable","disposable","0","disposable","http://127.0.0.1:54321","false"],
 ["disposable","disposable","equipment-disposable","disposable","0","http://127.0.0.1:54321","true"],
 ["disposable","disposable","equipment-disposable","0","0","http://127.0.0.1:54321","false"],
 ["disposable","disposable","equipment-disposable","disposable","disposable","http://127.0.0.1:54321","false"],
 ["disposable","disposable","equipment-disposable","disposable","0","https://example.invalid","false"],
 ["disposable","disposable","disposable","0","0","http://127.0.0.1:54321","true"]
]){
 const child={...env,NEXT_PUBLIC_C33_INVENTORY_WRITER:"disposable",NEXT_PUBLIC_C33_FORGE_EQUIPMENT:"0"};
 for(const [k,v] of Object.entries({NEXT_PUBLIC_C33_PROFILE_CANDIDATE:p,NEXT_PUBLIC_C33_SHARED_PROFILE:s,NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE:i,NEXT_PUBLIC_C33_SHEET_EQUIPMENT:e,NEXT_PUBLIC_C33_PROGRESSION_READER:r,NEXT_PUBLIC_SUPABASE_URL:u})){if(v===null)delete child[k];else child[k]=v;}
 assert.equal(execFileSync(process.execPath,["--input-type=module","-e",'import {c33InventorySharedProfileCandidate as enabled} from "./utils/c33InventorySharedProfileCandidate.js";console.log(enabled);'],{env:child,encoding:"utf8"}).trim(),expected);
}
assert.equal(execFileSync(process.execPath,["--input-type=module","-e",'import {c33InventorySharedProfileCandidate as enabled} from "./utils/c33InventorySharedProfileCandidate.js";console.log(enabled);'],{env:{...env,NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"disposable",NEXT_PUBLIC_C33_SHARED_PROFILE:"disposable",NEXT_PUBLIC_C33_INVENTORY_WRITER:"disposable",NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE:"equipment-disposable",NEXT_PUBLIC_C33_SHEET_EQUIPMENT:"disposable",NEXT_PUBLIC_C33_FORGE_EQUIPMENT:"disposable",NEXT_PUBLIC_C33_PROGRESSION_READER:"0",NEXT_PUBLIC_SUPABASE_URL:"http://127.0.0.1:54321"},encoding:"utf8"}).trim(),"false");
// The additional display switch must not activate the old mode or hosted URLs.
for(const [flag,url,mode,progression,expected] of [
 [null,"http://127.0.0.1:54321","equipment-disposable","0","false"],
 ["disposable","http://127.0.0.1:54321","equipment-disposable","0","true"],
 ["disposable","https://example.invalid","equipment-disposable","0","false"],
 ["disposable","http://127.0.0.1:54321","disposable","0","false"],
 ["disposable","http://127.0.0.1:54321","equipment-disposable","disposable","false"],
 ["0","http://127.0.0.1:54321","equipment-disposable","0","false"]
]){
 const child={...env,NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"disposable",NEXT_PUBLIC_C33_SHARED_PROFILE:"disposable",NEXT_PUBLIC_C33_INVENTORY_WRITER:"disposable",NEXT_PUBLIC_C33_FORGE_EQUIPMENT:"0",NEXT_PUBLIC_C33_SHEET_EQUIPMENT:"disposable",NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE:mode,NEXT_PUBLIC_C33_PROGRESSION_READER:progression,NEXT_PUBLIC_SUPABASE_URL:url};
 if(flag===null)delete child.NEXT_PUBLIC_C33_INVENTORY_CLASS_DISPLAY;else child.NEXT_PUBLIC_C33_INVENTORY_CLASS_DISPLAY=flag;
 assert.equal(execFileSync(process.execPath,["--input-type=module","-e",'import {c33InventorySharedClassCandidate as enabled} from "./utils/c33InventorySharedProfileCandidate.js";console.log(enabled);'],{env:child,encoding:"utf8"}).trim(),expected);
}
let oldOverlay=read("components/GlobalNpcProfileOverlay.js");
for(const [before,after] of [["import C33NpcProfileHost, { useC33Actor } from \"./C33NpcProfileHost\";","import { useC33Actor } from \"./C33NpcProfileHost\";\nimport C33InventoryProfileConsumer from \"./C33InventoryProfileConsumer\";"],["<C33NpcProfileHost actorId={actorId} characterId={request.characterId} readOnlyShop />","<C33InventoryProfileConsumer key={actorId + \":\" + request.characterId} actorId={actorId} characterId={request.characterId} />"]])oldOverlay=replace(oldOverlay,after,before);
assert.equal(blob("scripts/integration/c33/legacy-profile-sources/components/GlobalNpcProfileOverlay.js"),"f96f98dbc91b8e3fc445ff09368e39eb1d1da1ff");
assert.equal(oldOverlay,read("scripts/integration/c33/legacy-profile-sources/components/GlobalNpcProfileOverlay.js"));
console.log("PASS C33INVENTORY-SHARED-SOURCE: default canonical route retained, original modal exact, consumer gate matrix passed");
execFileSync(process.execPath,[prior,"--write"],{stdio:"inherit"});
try{
 let sheet=read(scratch[0]),npc=read(scratch[1]),wrapper=read(scratch[2]);
 npc=replace(npc,'import CharacterSheetPanel from "./C33CombinedSheetScratch";','import CharacterSheetPanel from "./C33CombinedSheetScratch";\nimport { c33CommerceCandidate, c33StockWriterCandidate } from "../utils/c33ProfileCandidate";');
 npc=replace(npc,'const isMerchantView = String(fullNpc?.kind || "").toLowerCase() === "merchant";','const isMerchantView = String(fullNpc?.kind || "").toLowerCase() === "merchant" && fullNpc?.storefront_enabled === true;');
 npc=replace(npc,'presentation="profile" readOnly onBackToProfile=','presentation="profile" readOnly commerceActor={c33CommerceCandidate ? scope.actorId : null} commerceStockWriter={c33StockWriterCandidate} onBackToProfile=');

 wrapper=replace(wrapper,'const hasShopCapability = isMerchantCharacter(panelCharacter);','const hasShopCapability = isMerchantCharacter(panelCharacter) && panelCharacter.storefront_enabled === true;');
 wrapper=replace(wrapper,'setScope({...result,client,isCurrent:current,recheck:','setScope({...result,actorId:actor.id,client,isCurrent:current,recheck:');


 sheet=replace(sheet,"function C33CombinedSheetScratch(","function C33CombinedScopedSheet(");
 npc=replace(npc,'import CharacterSheetPanel from "./C33CombinedSheetScratch";','import CharacterSheetPanel from "./C33CombinedScopedSheet";');
 wrapper=replace(wrapper,'import NpcPanel from "../C33CombinedNpcScratch";','import NpcPanel from "../C33CombinedScopedNpc";');
 // Verify exact historical accepted composition before adding consumer restrictions.
 const hashText=s=>{const b=Buffer.from(s,"utf8");return crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");};
 assert.equal(hashText(npc),"246744abe56f3c22f0e4a4f66c9c72a8defc3244");
 assert.equal(hashText(wrapper),"79657308703bbee3ad87ac16661b9c99e791900e");
 [npc,wrapper]=deriveInventorySharedConsumer(npc,wrapper);
 wrapper=deriveInventoryClassMount(wrapper);
 for(const [a,b] of [["  itemBonuses = null,\n  equipmentOverride = null,","  itemBonuses = null,\n  scopedEquipmentSnapshot = undefined,\n  equipmentOverride = null,"],["    if (!characterId) {","    if (scopedEquipmentSnapshot !== undefined || !characterId) {"],["  }, [characterId, effectsKey, printScope]);","  }, [characterId, effectsKey, printScope, scopedEquipmentSnapshot]);"],["    () => mergeAuthoritativeEquipmentEffects(itemBonuses, authoritativeEffects),\n    [itemBonuses, authoritativeEffects]","    () => scopedEquipmentSnapshot !== undefined\n      ? mergeAuthoritativeEquipmentEffects(null, scopedEquipmentSnapshot)\n      : mergeAuthoritativeEquipmentEffects(itemBonuses, authoritativeEffects),\n    [itemBonuses, authoritativeEffects, scopedEquipmentSnapshot]"],["  const resolvedEffectsKey = `${String(effectsKey || \"\")}|authority:${authoritativeEffectsRevision(authoritativeEffects)}`;","  const resolvedEffectsKey = `${String(effectsKey || \"\")}|authority:${authoritativeEffectsRevision(scopedEquipmentSnapshot !== undefined ? scopedEquipmentSnapshot : authoritativeEffects)}`;"]])sheet=replace(sheet,a,b);
 for(const [a,b] of [["  authorizePrint = null,\n  printProfile = null,","  authorizePrint = null,\n  printAuthorityReady = true,\n  printProfile = null,"],["    if (!printScope?.isCurrent?.()) { setPrintErr(PRINT_EXPIRED); return; }","    if (!printAuthorityReady || !printScope?.isCurrent?.()) { setPrintErr(PRINT_EXPIRED); return; }"],["            disabled={!!actionsLoading || printBusy}\n            title={actionsLoading ? \"Loading character features and inventory…\" : \"Generate the official three-page character sheet for printing\"}","            disabled={!printAuthorityReady || !!actionsLoading || printBusy}\n            title={!printAuthorityReady ? \"Waiting for authorized print data. Refresh the Profile if it remains unavailable.\" :\n              actionsLoading ? \"Loading character features and inventory…\" : \"Generate the official three-page character sheet for printing\"}"]])sheet=replace(sheet,a,b);
 for(const [i,expected] of [sheet,npc,wrapper].entries())assert.equal(read(checked[i]),expected,"Checked-in source must equal accepted composition: "+checked[i]);
 const added=Object.fromEntries([...checked,"utils/c33SharedEquipmentSnapshot.mjs","scripts/integration/c33-canonical/test-shared-equipment-snapshot.mjs","scripts/integration/c33/derive_inventory_shared_consumer.mjs","scripts/integration/c33/derive_inventory_class_mount.mjs","components/character/C33InventoryClassMount.js","components/C33ReadOnlyClassView.js","scripts/integration/c33-canonical/inventory-class-read-composition.mjs","scripts/integration/c33-canonical/inventory-class-display-browser.mjs","utils/c33InventoryClassDisplay.mjs","utils/c33InventorySharedProfileCandidate.js","components/C33InventoryProfileConsumer.jsx","components/GlobalNpcProfileOverlay.js","scripts/integration/c33-canonical/inventory-shared-consumer-browser.mjs","scripts/integration/c33/legacy-profile-sources/components/GlobalNpcProfileOverlay.js"].map(p=>[p,blob(p)]));
 const entries=Object.entries(added).map(([p,s])=>JSON.stringify(p)+":"+JSON.stringify(s)+",").join("\n ");
 const pin=(runner,key)=>replace(runner,"const "+key+"={","const "+key+"={\n "+entries);
 function verifyPins(runner,key){
  const match=runner.match(new RegExp("const "+key+"=(\\{[\\s\\S]*?\\n\\});"));
  assert.ok(match,"Missing pin block "+key);
  for(const [p,s] of Object.entries(JSON.parse(match[1])))assert.equal(blob(p),s,"Inherited source drift "+p);
 }
 let scope=read(scratch[3]);
 scope=pin(scope,"immutable");
 scope=replace(scope,'import("../components/character/C33CombinedInteractionScratch")','import("../components/character/C33SharedProfileHost.jsx")');
 scope=replace(scope,'NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"0",','NEXT_PUBLIC_C33_SHARED_PROFILE:"disposable",NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"0",');
 // Keep all original scope/print/craft assertions and original RED. The
 // only candidate import now resolves to the checked-in gated entry.
 let cm=read(commerce);
 cm=pin(cm,"pins");
 cm=replace(cm,'import assert from "node:assert/strict";','import assert from "node:assert/strict";\nimport {verifyInventorySharedConsumer} from "./inventory-shared-consumer-browser.mjs";');
 cm=replace(cm,"const scratch=[\n \"components/C33CombinedSheetScratch.jsx\",\"components/C33CombinedNpcScratch.jsx\",\n \"components/character/C33CombinedInteractionScratch.jsx\",\"scripts/integration/c34/.c33-combined-shared-scope.mjs\",\n \"pages/__c33_shared_commerce_probe.jsx\"\n];\nfor(const p of scratch)assert.ok(!fs.existsSync(p),\"Refuse existing scratch file \"+p);\n",'const scratch=["pages/__c33_shared_commerce_probe.jsx"];\nfor(const p of scratch)assert.ok(!fs.existsSync(p),"Refuse existing "+p);\n');
 cm=replace(cm," execFileSync(process.execPath,[\"scripts/integration/c33/prepare_combined_shared_scope.mjs\",\"--write\"],{stdio:\"inherit\"});\n let npc=fs.readFileSync(scratch[1],\"utf8\");\n npc=replace(npc,'import CharacterSheetPanel from \"./C33CombinedSheetScratch\";','import CharacterSheetPanel from \"./C33CombinedSheetScratch\";\\nimport { c33CommerceCandidate, c33StockWriterCandidate } from \"../utils/c33ProfileCandidate\";');\n npc=replace(npc,'const isMerchantView = String(fullNpc?.kind || \"\").toLowerCase() === \"merchant\";','const isMerchantView = String(fullNpc?.kind || \"\").toLowerCase() === \"merchant\" && fullNpc?.storefront_enabled === true;');\n npc=replace(npc,'presentation=\"profile\" readOnly onBackToProfile=','presentation=\"profile\" readOnly commerceActor={c33CommerceCandidate ? scope.actorId : null} commerceStockWriter={c33StockWriterCandidate} onBackToProfile=');\n fs.writeFileSync(scratch[1],npc);\n let wrapper=fs.readFileSync(scratch[2],\"utf8\");\n wrapper=replace(wrapper,'const hasShopCapability = isMerchantCharacter(panelCharacter);','const hasShopCapability = isMerchantCharacter(panelCharacter) && panelCharacter.storefront_enabled === true;');\n wrapper=replace(wrapper,'setScope({...result,client,isCurrent:current,recheck:','setScope({...result,actorId:actor.id,client,isCurrent:current,recheck:');\n fs.writeFileSync(scratch[2],wrapper);\n",' assert.equal(env.NEXT_PUBLIC_C33_SHARED_PROFILE,"disposable");\n');
 cm=replace(cm,'fs.writeFileSync(scratch[4],','fs.writeFileSync(scratch[0],');
 cm=replace(cm,'import("../components/character/C33CombinedInteractionScratch")','import("../components/character/C33SharedProfileHost.jsx")');
 cm=replace(cm,'generated sources and route removed, original pinned source intact','temporary route removed, checked-in and original pinned sources intact');
 cm=replace(cm,"  console.log(\"PASS C33SHARED-COMMERCE-PRESERVATION: exact five mutation requests, no raw browser DML, protected rows and original server function fingerprints unchanged\");","  console.log(\"PASS C33SHARED-COMMERCE-PRESERVATION: exact five mutation requests, no raw browser DML, protected rows and original server function fingerprints unchanged\");\n  if(env.NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE===\"disposable\") await verifyInventorySharedConsumer({browser,next,origin,buyer,gm,seller,sellerName,other,otherName,otherItem,otherItemName,closed,closedName,qty,wallet,protectedRows,functionPrints,sql,q});");
 cm=replace(cm," server=spawn(process.execPath,[\"node_modules/next/dist/bin/next\",\"dev\",\"--webpack\",\"-H\",\"127.0.0.1\",\"-p\",\"3179\"],{env,cwd:process.cwd(),detached:true,stdio:[\"ignore\",\"pipe\",\"pipe\"]});"," const mountedEnv=env.NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE===\"disposable\"?{...env,NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE:\"equipment-disposable\",NEXT_PUBLIC_C33_SHEET_EQUIPMENT:\"disposable\",NEXT_PUBLIC_C33_INVENTORY_CLASS_DISPLAY:\"disposable\"}:env;\n server=spawn(process.execPath,[\"node_modules/next/dist/bin/next\",\"dev\",\"--webpack\",\"-H\",\"127.0.0.1\",\"-p\",\"3179\"],{env:mountedEnv,cwd:process.cwd(),detached:true,stdio:[\"ignore\",\"pipe\",\"pipe\"]});");
 verifyPins(scope,"immutable");verifyPins(cm,"pins");
 for(const runner of [scope,cm])execFileSync(process.execPath,["--input-type=module","--check"],{input:runner,stdio:["pipe","inherit","inherit"]});
 console.log("PASS C33SHARED-CHECKED-IN-SOURCE: actual checked-in Sheet/NPC/interaction exactly match accepted derived composition; gated host and both runner pin sets verified");
 if(mode==="--scope")fs.writeFileSync(outScope,scope,{flag:"wx"});
 if(mode==="--commerce")fs.writeFileSync(outCommerce,cm,{flag:"wx"});
}finally{for(const p of scratch)fs.rmSync(p,{force:true});}
