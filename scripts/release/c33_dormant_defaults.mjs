// Offline contract comparisons. Calls stop at recorded transport boundaries.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {runInNewContext} from "node:vm";

const head="4092a4b41b0d049a50826a7a4d5044a3f83246ae";
const base="8e10a92d4969a2352421e02d1f2b29eca6bb26d8";
const git=(...args)=>execFileSync("git",args,{encoding:"utf8"});
const source=(path,ref=head)=>git("show",ref+":"+path);
assert.equal(git("rev-parse",head+"^").trim(),base);
assert.equal(git("rev-parse",head+"^{tree}").trim(),"72d01ee9ff48c6a1847913457b7d54429d6e2b5c");
function section(text,start,end) {
  const i=text.indexOf(start),j=text.indexOf(end,i);
  assert.ok(i>=0 && j>i,start);
  return text.slice(i,j);
}

const flags=source("utils/c33ProfileCandidate.js").replaceAll("export const","const");
const local="http://127.0.0.1:54321";
for(const [url,value,enabled] of [
  [local,"disposable",true],[local,undefined,false],[local,"true",false],
  ["https://example.invalid","disposable",false],[local+"/","disposable",false],
  ["http://localhost:54321","disposable",false],[undefined,"disposable",false]
]) {
  const env={NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_C33_PROFILE_CANDIDATE:value};
  assert.equal(runInNewContext(flags+"\nc33ProfileCandidate",{process:{env}}),enabled);
}
assert.equal(runInNewContext(flags+"\nc33ProfileCandidate"),false);
console.log("PASS default-off and exact build URL/flag pair");

const npc=source("pages/npcs.js");
assert.match(npc,/return c33ProfileCandidate \? <C33NpcManagerReader \/> : <LegacyNpcManager \/>/);
assert.equal(npc.split("function LegacyNpcManager() {")[1],
  source("pages/npcs.js",base).split("export default function NpcsPage() {")[1]);
const edit=section(npc,"// Save narrative fields","setDetailsBase(deepClone(detailsDraft");
const writes=[];
await runInNewContext("(async()=>{"+edit+"})()",{
  canEditCharacter:true,selected:{id:"npc"},detailsDraft:{role:"new",secret:"private"},
  updated_at:"stamp",safeStr:v=>v,nextSheet:{},saveCharacterSecret:(_,id,value)=>writes.push([id,value]),
  supabase:{from:table=>({
    update:patch=>({eq:(key,id)=>{writes.push([table,key,id,patch.role]);return {};}}),
    upsert:row=>{writes.push([table,row.character_id]);return {};}
  })}
});
assert.deepEqual(writes,[["characters","id","npc","new"],["npc","private"],["character_sheets","npc"]]);
const columns=(ref,c33ProfileCandidate)=>runInNewContext(
  section(source("components/PlayerCharacterProfilePanelUnified.js",ref),"function characterSelectColumns()", "function isCurrentProfileLoadRequest")+
  "characterSelectColumns()",{c33ProfileCandidate});
assert.equal(columns(head,false),columns(base,false));
assert.notEqual(columns(head,true),columns(base,false));
console.log("PASS unchanged legacy manager, NPC narrative/secret/Sheet dispatch and roster projection");

function call(ref,playerMode) {
  const modal=source("components/NewNpcModalV3.js",ref);
  const body=section(modal,"if (!playerMode) return supabase.rpc(", "}, [playerMode]);");
  return runInNewContext(section(modal,"function playerPayload(", "export default function NewNpcModalV3")+
    "JSON.stringify((()=>{"+body+"})())",{
      c33ProfileCandidate:false,playerMode,tagSlug:s=>s,playerForgeProxySpellChoices:x=>x,
      payload:{name:"Default",creation_request_id:"nonce",sheet:{classKey:"fighter"}},
      spellChoices:[],supabase:{rpc:(name,args)=>({name,args})}
    });
}
for(const mode of [true,false]) {
  assert.equal(call(head,mode),call(base,mode));
  assert.equal(JSON.parse(call(head,mode)).name,mode?"create_player_character_v3":"create_character_v1");
}
console.log("PASS default player and NPC creation RPC and payload parity");
