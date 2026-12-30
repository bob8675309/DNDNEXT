import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
const local="http://127.0.0.1:54321";
const keys=["CANONICAL_ROUTES","PROFILE_CANDIDATE","PROGRESSION_READER","INVENTORY_WRITER","COMMERCE","STOCK_WRITER","SHEET_EQUIPMENT","FORGE_EQUIPMENT","SHARED_PROFILE","G2_PROFILE_LISTING","INVENTORY_SHARED_PROFILE","INVENTORY_CLASS_DISPLAY"];
const all=Object.fromEntries(keys.map(k=>["NEXT_PUBLIC_C33_"+k,"disposable"]));
const probe=`
  import * as routes from "./utils/c33CanonicalRoutes.js";
  import * as core from "./utils/c33ProfileCandidate.js";
  import * as shared from "./utils/c33SharedProfileCandidate.js";
  import * as listing from "./utils/c33G2ProfileListingCandidate.js";
  import * as inventory from "./utils/c33InventorySharedProfileCandidate.js";
  console.log(JSON.stringify({...routes,...core,...shared,...listing,...inventory}));
`;
function evaluate(url, flags) {
  return JSON.parse(execFileSync(process.execPath,[...(process.allowedNodeEnvironmentFlags.has("--experimental-default-type") ? ["--experimental-default-type=module"] : []),"--input-type=module","-e",probe],{
    env:{NEXT_PUBLIC_SUPABASE_URL:url,...flags},encoding:"utf8"
  }));
}
for(const [url,flags] of [["",{}],[local,{}],[local,{NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"true"}],["https://example.invalid",all],[local+"/",all],["http://localhost:54321",all]]){
  const result=evaluate(url,flags);
  assert.equal(Object.keys(result).length,13);
  for(const [key,value] of Object.entries(result))assert.equal(value,false,key+" enabled outside opt-in");
}
const profile=evaluate(local,{NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"disposable"});
assert.deepEqual(Object.keys(profile).filter(k=>profile[k]),["c33ProfileCandidate"]);
const enabled=evaluate(local,all);
for(const key of ["c33CommerceCandidate","c33StockWriterCandidate","c33G2ProfileListingCandidate","c33ForgeEquipmentCandidate"])assert.equal(enabled[key],true,key);
assert.equal(enabled.c33InventorySharedProfileCandidate,false);
assert.equal(enabled.c33CanonicalRoutes, true);
const routeFlag = { NEXT_PUBLIC_C33_CANONICAL_ROUTES: "disposable" };
assert.equal(evaluate(local, routeFlag).c33CanonicalRoutes, false);
assert.equal(evaluate(local, {...routeFlag, NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"disposable"}).c33CanonicalRoutes, true);
assert.equal(evaluate(local, {...all, NEXT_PUBLIC_C33_CANONICAL_ROUTES:"true"}).c33CanonicalRoutes, false);
const shared=evaluate(local,{...all,NEXT_PUBLIC_C33_PROGRESSION_READER:"",NEXT_PUBLIC_C33_SHEET_EQUIPMENT:""});
assert.equal(shared.c33InventorySharedProfileCandidate,true);
const equipment=evaluate(local,{...all,NEXT_PUBLIC_C33_PROGRESSION_READER:"",NEXT_PUBLIC_C33_FORGE_EQUIPMENT:"",NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE:"equipment-disposable"});
assert.equal(equipment.c33InventorySharedEquipmentCandidate,true);
assert.equal(equipment.c33InventorySharedClassCandidate,true);
const orphan=evaluate(local,{...all,NEXT_PUBLIC_C33_INVENTORY_WRITER:""});
for(const key of ["c33InventoryWriterCandidate","c33CommerceCandidate","c33StockWriterCandidate","c33SheetEquipmentCandidate","c33ForgeEquipmentCandidate"])assert.equal(orphan[key],false,key);
const read=p=>readFileSync(p,"utf8");
assert.match(read("pages/_app.js"),/c33ProfileCandidate && <GlobalNpcProfileOverlay/);
// Substitute component identities only. Evaluate the checked-in selector with real gate results.
const entry = read("components/PlayerCharacterProfilePanel.js")
  .replace(/^import .*;$/gm, "")
  .replace("export default ", "");
const listingOnly = evaluate(local, {NEXT_PUBLIC_C33_G2_PROFILE_LISTING:"disposable"});
const both = evaluate(local, {NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"disposable", NEXT_PUBLIC_C33_G2_PROFILE_LISTING:"disposable"});
for (const [gates, expected] of [
  [evaluate(local, {}), "unified"], [profile, "unified"], [listingOnly, "unified"],
  [evaluate("https://example.invalid", all), "unified"], [both, "combined"]
]) {
  assert.equal(runInNewContext(entry, {
    c33G2ProfileListingCandidate: gates.c33G2ProfileListingCandidate,
    C33CombinedPlayerProfileCandidate: "combined",
    PlayerCharacterProfilePanelUnified: "unified"
  }), expected);
}
assert.match(read("pages/npcs.js"),/c33ProfileCandidate \? <C33NpcManagerReader \/> : <LegacyNpcManager \/>/);
console.log("PASS 13 gate exports, isolated opt-ins, wallet writer dependencies and original default hosts");

// Run the actual wallet functions with a fresh, single-render hook harness.
// No React installation, browser session, credentials or network access needed.
import { runInNewContext } from "node:vm";
async function walletProbe(userId, options) {
  const calls = [];
  const effects = [];
  const supabase = {
    auth: { async getSession() { calls.push(["session"]); return {data: null}; } },
    async rpc(name, args) { calls.push([name, args.p_user, args.p_amount]); return {data: -1}; }
  };
  const source = read("utils/useWallet.js")
    .replace(/^import .*;$/gm, "")
    .replace("export default function useWallet", "function useWallet");
  const hook = runInNewContext(source + "\nuseWallet", {
    supabase, useState: initial => [initial, () => {}],
    useMemo: compute => compute(), useEffect: effect => effects.push(effect)
  });
  const wallet = hook(userId, options);
  for (const effect of effects) effect();
  await new Promise(resolve => setImmediate(resolve));
  const refreshed = await wallet.refresh();
  const result = await wallet.set(12);
  return { calls, refreshed, result };
}
const disabled = await walletProbe("other", {enabled:false});
assert.deepEqual(disabled.calls, []);
assert.equal(disabled.refreshed, null);
assert.match(disabled.result.error.message, /unavailable/);
for (const id of [undefined, "selected"]) {
  const {calls, refreshed, result} = await walletProbe(id);
  assert.equal(refreshed, -1);
  assert.equal(result.data, -1);
  const target = id ?? null;
  assert.deepEqual(calls, [
    ["session"], ["wallet_get", target, undefined],
    ["wallet_get", target, undefined], ["wallet_set", target, 12]
  ]);
}
console.log("PASS disabled wallet isolation and default RPC routing");

assert.ok(read("pages/npcs.js").includes('const C33NpcManagerRoute = dynamic(() => import("../components/C33NpcManagerRoute"), { ssr: false });'));
assert.ok(read("pages/npcs.js").includes("if (c33CanonicalRoutes) return <C33NpcManagerRoute />;"));

assert.ok(read("pages/inventory.js").includes('const C33InventoryRoute = dynamic(() => import("../components/C33InventoryRoute"), { ssr: false });'));
assert.ok(read("pages/inventory.js").includes("if (c33CanonicalRoutes) return <C33InventoryRoute />;"));
assert.ok(read("pages/inventory.js").includes("return <LegacyInventoryPage />;"));
