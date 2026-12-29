import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
const local="http://127.0.0.1:54321";
const keys=["PROFILE_CANDIDATE","PROGRESSION_READER","INVENTORY_WRITER","COMMERCE","STOCK_WRITER","SHEET_EQUIPMENT","FORGE_EQUIPMENT","SHARED_PROFILE","G2_PROFILE_LISTING","INVENTORY_SHARED_PROFILE","INVENTORY_CLASS_DISPLAY"];
const all=Object.fromEntries(keys.map(k=>["NEXT_PUBLIC_C33_"+k,"disposable"]));
const probe=`
  import * as core from "./utils/c33ProfileCandidate.js";
  import * as shared from "./utils/c33SharedProfileCandidate.js";
  import * as listing from "./utils/c33G2ProfileListingCandidate.js";
  import * as inventory from "./utils/c33InventorySharedProfileCandidate.js";
  console.log(JSON.stringify({...core,...shared,...listing,...inventory}));
`;
function evaluate(url, flags) {
  return JSON.parse(execFileSync(process.execPath,["--experimental-default-type=module","--input-type=module","-e",probe],{
    env:{NEXT_PUBLIC_SUPABASE_URL:url,...flags},encoding:"utf8"
  }));
}
for(const [url,flags] of [["",{}],[local,{}],[local,{NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"true"}],["https://example.invalid",all],[local+"/",all],["http://localhost:54321",all]]){
  const result=evaluate(url,flags);
  assert.equal(Object.keys(result).length,12);
  for(const [key,value] of Object.entries(result))assert.equal(value,false,key+" enabled outside opt-in");
}
const profile=evaluate(local,{NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"disposable"});
assert.deepEqual(Object.keys(profile).filter(k=>profile[k]),["c33ProfileCandidate"]);
const enabled=evaluate(local,all);
for(const key of ["c33CommerceCandidate","c33StockWriterCandidate","c33G2ProfileListingCandidate","c33ForgeEquipmentCandidate"])assert.equal(enabled[key],true,key);
assert.equal(enabled.c33InventorySharedProfileCandidate,false);
const shared=evaluate(local,{...all,NEXT_PUBLIC_C33_PROGRESSION_READER:"",NEXT_PUBLIC_C33_SHEET_EQUIPMENT:""});
assert.equal(shared.c33InventorySharedProfileCandidate,true);
const equipment=evaluate(local,{...all,NEXT_PUBLIC_C33_PROGRESSION_READER:"",NEXT_PUBLIC_C33_FORGE_EQUIPMENT:"",NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE:"equipment-disposable"});
assert.equal(equipment.c33InventorySharedEquipmentCandidate,true);
assert.equal(equipment.c33InventorySharedClassCandidate,true);
const orphan=evaluate(local,{...all,NEXT_PUBLIC_C33_INVENTORY_WRITER:""});
for(const key of ["c33InventoryWriterCandidate","c33CommerceCandidate","c33StockWriterCandidate","c33SheetEquipmentCandidate","c33ForgeEquipmentCandidate"])assert.equal(orphan[key],false,key);
const read=p=>readFileSync(p,"utf8");
assert.match(read("pages/_app.js"),/c33ProfileCandidate && <GlobalNpcProfileOverlay/);
assert.match(read("components/PlayerCharacterProfilePanel.js"),/export default PlayerCharacterProfilePanelUnified;/);
assert.match(read("pages/npcs.js"),/c33ProfileCandidate \? <C33NpcManagerReader \/> : <LegacyNpcManager \/>/);
console.log("PASS 12 gate exports, isolated opt-ins, wallet writer dependencies and original default hosts");
