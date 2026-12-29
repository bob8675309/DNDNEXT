// Disposable shared Profile join: retain exact historical RED/GREEN runner,
// original wrapper, current Merchant and both Sheet print safeguards.
// No default route, application import, production SQL or writer activation.
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import {buildMerchantReturnToProfile} from "../c34/candidates/t46_p3_p4a_composed_overlays.mjs";
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",PGDATABASE:"postgres",DNDNEXT_C34_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY",DNDNEXT_C33_SCOPE_CONFIRM:"C33_SHARED_SCOPE_LOCAL_ONLY"}))assert.equal(process.env[k],v,k);
assert.notEqual(process.env.VERCEL,"1");
const runnerPath="scripts/integration/c34/test_c33_shared_scope_signed.mjs";
const oldMerchant="scripts/integration/c33/legacy-profile-sources/components/MerchantPanel.js";
const pins={
 [runnerPath]:"fe4b34bdfc76b0abb41f3870565edf3353e5de17",
 [oldMerchant]:"22e4d0810603bc0322904573cb5fe0c14bad1f88",
 "components/MerchantPanel.js":"448f8e06172b889201239ae84c84983098b449f4",
 "components/CharacterSheetPanel.js":"b757003cfed1c7646e3d6c1bc32211a38545fa3d",
 "components/CreatorBackstoryPanel.js":"ae8a35a9f249472df3b913c5f40011f66fb2892f",
 "components/C33MerchantReturnCandidate.js":"259455d50c064179e4d81d65223f10d1655ba5db",
 "components/C33CharacterSheetPrintCandidate.js":"7390ccbab7b5ed320525b57a55aa22e5892c81c3",
 "components/C33NpcPanelCandidate.js":"f0d0fcd02318876ea113372f93c63c9b5ae32789",
 "components/character/C33CharacterInteractionCandidate.js":"578fb81a030ee61ad58f16417ba07887b18a0f99",
 "utils/c33InteractionScope.mjs":"f7a4560fd685af76ae2f38d7d99875e5d7268950",
 "utils/c33ScopedPrint.mjs":"b757c0ca46f246d380ff741a19005a43768b5d85",
 "utils/c33ManagerWrite.js":"c9aebc51aa75119d54b6e92c231fcaa70b692619",
 "utils/useWallet.js":"a46640373f7041e525d645e024e8ad5fcc6ce763",
 "utils/useC33MerchantCommerce.js":"e234c13de0c40928e70f0048a899731449dc4e36",
 "scripts/integration/c34/candidates/t46_p3_p4a_composed_overlays.mjs":"c7d56259e89be5759ecb6db31de71dfd1be2ea76"
};
const hash=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const sources=Object.fromEntries(Object.entries(pins).map(([p,s])=>{const b=fs.readFileSync(p);assert.equal(hash(b),s,p);return [p,b.toString("utf8")]}));
function replace(c,a,b){assert.equal(c.split(a).length,2,"Combined source anchor drift: "+a);return c.replace(a,b);}
function section(c,a,b){assert.equal(c.split(a).length,2,a);assert.equal(c.split(b).length,2,b);const i=c.indexOf(a),j=c.indexOf(b,i);assert.ok(j>i);return c.slice(i,j);}
const merchant=sources["components/MerchantPanel.js"];
assert.equal(buildMerchantReturnToProfile(sources[oldMerchant]),sources["components/C33MerchantReturnCandidate.js"]);
assert.ok(merchant.includes('presentation === "profile" && typeof onBackToProfile === "function"'));
assert.ok(merchant.includes("const canBuy = !readOnly || Boolean(commerceActor);"));
assert.ok(merchant.includes("useWallet(undefined, { enabled: !readOnly })"));
assert.ok(merchant.includes("if (commerceActor) return commerce.purchase(card.id);"));
const primary=sources["components/CharacterSheetPanel.js"],historic=sources["components/C33CharacterSheetPrintCandidate.js"];
let sheet=primary;
sheet=replace(sheet,'import { useEffect, useMemo, useRef, useState } from "react";','import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";');
sheet=replace(sheet,'import { supabase } from "../utils/supabaseClient";','import { C33PrintRefusal, PRINT_EXPIRED, PRINT_CHANGED, printFingerprint, verifyC33ScopedPrint } from "../utils/c33ScopedPrint.mjs";');
sheet=replace(sheet,"export default function CharacterSheetPanel({","export default function C33CombinedSheetScratch({\n  printScope,\n  printSourceProfile,");
sheet=replace(sheet,"loadAuthoritativeEquipmentEffects(supabase, characterId)","loadAuthoritativeEquipmentEffects(printScope.client, characterId)");
sheet=replace(sheet,"if (!cancelled) setAuthoritativeEffects(result);","if (!cancelled && printScope.isCurrent()) setAuthoritativeEffects(result);");
sheet=replace(sheet,"}, [characterId, effectsKey]);","}, [characterId, effectsKey, printScope]);");
const start="  // Keep the original model and official renderer.";
const end="  async function toggleEditOrSave() {";
const historicalPrint=section(historic,start,end);
let print=replace(historicalPrint,"      await verifyC33ScopedPrint(printScope, { profile: printSourceProfile, sheet, draft, isCurrent });","      if (authorizePrint) await authorizePrint();\n      await verifyC33ScopedPrint(printScope, { profile: printSourceProfile, sheet, draft, isCurrent });");
print=replace(print,"if (!(error instanceof C33PrintRefusal))","if (!(error instanceof C33PrintRefusal) && !(error instanceof CharacterSheetPrintRefusal))");
sheet=replace(sheet,section(primary,"  async function openOfficialPrintableSheet() {",end),print);
// Independently derive from the historical successor, proving the only
// difference is the primary callback contract and function identity.
let expected=replace(historic,"export default function C33CharacterSheetPrintCandidate({","export default function C33CombinedSheetScratch({");
expected=replace(expected,'import { C33PrintRefusal, PRINT_EXPIRED, PRINT_CHANGED, printFingerprint, verifyC33ScopedPrint } from "../utils/c33ScopedPrint.mjs";','import { CharacterSheetPrintRefusal } from "../utils/c33ManagerWrite";\nimport { C33PrintRefusal, PRINT_EXPIRED, PRINT_CHANGED, printFingerprint, verifyC33ScopedPrint } from "../utils/c33ScopedPrint.mjs";');
expected=replace(expected,"  printProfile = null,","  authorizePrint = null,\n  printProfile = null,");
expected=replace(expected,historicalPrint,print);
assert.equal(sheet,expected,"Current and historical Sheet changes do not commute");
let npc=sources["components/C33NpcPanelCandidate.js"];
npc=replace(npc,'import CharacterSheetPanel from "./C33CharacterSheetPrintCandidate";','import CharacterSheetPanel from "./C33CombinedSheetScratch";');
npc=replace(npc,'import("./C33MerchantReturnCandidate")','import("./MerchantPanel")');
npc=replace(npc,'<MerchantPanel merchant={view} isAdmin={isAdmin} locations={locations} showTravelTools={false} onBackToProfile={() => setPanelView("profile")} />','<MerchantPanel merchant={view} isAdmin={false} locations={locations} presentation="profile" readOnly onBackToProfile={() => setPanelView("profile")} onClose={() => setPanelView("profile")} />');
const interaction=replace(sources["components/character/C33CharacterInteractionCandidate.js"],'import NpcPanel from "../C33NpcPanelCandidate";','import NpcPanel from "../C33CombinedNpcScratch";');
console.log("PASS C33SHARED-COMBINED-SOURCE: exact primary Merchant, independently derived two-source scoped Sheet and reconciled Story; originals unchanged");
let runner=sources[runnerPath];
const rep=(a,b)=>{runner=replace(runner,a,b);};
for(const [p,old] of [["components/MerchantPanel.js","22e4d0810603bc0322904573cb5fe0c14bad1f88"],["components/CharacterSheetPanel.js","cb3511bf25a97be3a07c6e5d93ee62bb16570327"],["components/CreatorBackstoryPanel.js","17a3dc048bbf3ff697b0a986f8fc15851c7c731f"]])rep('"'+p+'":"'+old+'"','"'+p+'":"'+pins[p]+'"');
rep('assert.ok(!original["components/MerchantPanel.js"].includes(">Return to Profile</button>"));','const oldMerchantBytes=fs.readFileSync(path.join(root,'+JSON.stringify(oldMerchant)+'));\nassert.equal(gitBlob(oldMerchantBytes),"'+pins[oldMerchant]+'");\nassert.ok(!oldMerchantBytes.toString("utf8").includes(">Return to Profile</button>"));');
rep('buildMerchantReturnToProfile(original["components/MerchantPanel.js"])','buildMerchantReturnToProfile(oldMerchantBytes.toString("utf8"))');
rep('PASS C33SHOP-01: original MerchantPanel preserved and candidate exactly equals historical P4A navigation transformation','PASS C33SHOP-01: historical MerchantPanel archived exactly, original P4A candidate unchanged; actual combined mount uses current Merchant');
rep('import("../components/character/C33CharacterInteractionCandidate")','import("../components/character/C33CombinedInteractionScratch")');
rep('NEXT_PUBLIC_SUPABASE_URL:env.DNDNEXT_C34_LOCAL_URL,','NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"0",NEXT_PUBLIC_C33_INVENTORY_WRITER:"0",NEXT_PUBLIC_C33_COMMERCE:"0",NEXT_PUBLIC_C33_STOCK_WRITER:"0",NEXT_PUBLIC_C33_SHEET_EQUIPMENT:"0",NEXT_PUBLIC_SUPABASE_URL:env.DNDNEXT_C34_LOCAL_URL,');
rep(' await selected.getByRole("button",{name:"Let me browse your wares."}).click();\n await returnToProfile.waitFor',' const shopStart=requests.length;\n await selected.getByRole("button",{name:"Let me browse your wares."}).click();\n await returnToProfile.waitFor');
rep(' await returnToProfile.click();',' assert.equal(await selected.getByRole("button",{name:"Merchant tools"}).count(),0);\n assert.equal(await selected.getByRole("button",{name:/^Buy for /}).count(),0);\n await returnToProfile.click();');
rep(' console.log("PASS C33SHOP-02:', ' assert.ok(!requests.slice(shopStart).some(r=>/\\/rpc\\/(wallet_get|wallet_set|buy_from_merchant|stock_merchant_item|reroll_merchant_inventory_v2)/.test(r.url)||(/\\/character_stock\\?/.test(r.url)&&r.method!=="GET")));\n console.log("PASS C33SHARED-READONLY-SHOP: actual current Merchant Profile return without wallet, purchase or stock mutations");\n console.log("PASS C33SHOP-02:');
const outputs={
 "components/C33CombinedSheetScratch.jsx":sheet,
 "components/C33CombinedNpcScratch.jsx":npc,
 "components/character/C33CombinedInteractionScratch.jsx":interaction,
 "scripts/integration/c34/.c33-combined-shared-scope.mjs":runner
};
for(const p of Object.keys(outputs))assert.ok(!fs.existsSync(p),"Refuse existing scratch path "+p);
if(process.argv[2]==="--write"){
 const created=[];
 try{for(const [p,c] of Object.entries(outputs)){fs.writeFileSync(p,c,{flag:"wx"});created.push(p)}}catch(e){for(const p of created)fs.rmSync(p);throw e;}
}else assert.equal(process.argv[2],"--check");
