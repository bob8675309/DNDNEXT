import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { rpcs } from "../pr318/paired_sources.mjs";
import { setup, db, lit } from "./fixture_setup.mjs";
import { guard } from "./sources.mjs";
import { runBrowser } from "./browser.mjs";

process.on("uncaughtExceptionMonitor",error=>{
 const frame=error.stack?.match(/(tranche10[abc]\/[\w.-]+\.mjs:\d+:\d+)/)?.[1] ?? "setup";
 const category = error.name==="TimeoutError" ? "browser timeout" : error.code ? String(error.code) : error.name;
 const hint = String(error.message).split("\n",1)[0].replace(/[^a-zA-Z0-9 ._:-]/g," ").slice(0,140);
 console.log(`::error title=Tranche 10A ${category}::${frame} ${hint}`);
});
assert.ok(guard());
const root=process.env.TR10_NEXT_ROOT;
assert.ok(root?.startsWith(process.env.RUNNER_TEMP + "/tranche10a-"));
setup(root);
const url=process.env.DNDNEXT_ADMIN_NOTICE_LOCAL_URL, key=process.env.DNDNEXT_ADMIN_NOTICE_LOCAL_ANON_KEY;
assert.ok(key);
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const users={};
const password=`Tr10-${randomUUID()}-Q7!`;
for(const [name,role] of Object.entries({admin:"admin",gm:"gm",dm:"dm",creator:"player",editor:"player",inventory:"player",target:"player",unknown:"unknown",upper:"GM",outsider:"player"})){
 const api=client(), email=`tr10-${name}-${randomUUID()}@example.invalid`;
 assert.ifError((await api.auth.signUp({email,password})).error);
 const login=await api.auth.signInWithPassword({email,password});
 assert.ifError(login.error);
 const id=login.data.user.id;
 assert.equal((await api.auth.getClaims()).data.claims.sub,id);
 users[name]={api,id,email};
 db(`INSERT INTO public.user_profiles VALUES(${lit(id)},${lit(role)});`);
}
const name="10A Source Forge Hidden";
const requestId=randomUUID();
const args={
 p_payload:{creation_request_id:requestId,name,secret:null,
  sheet:{classKey:"fighter",level:1,marker:"TR10_CANONICAL_SHEET"}},
 p_spell_choices:[],p_magic_selections:[],p_private_backstory:"TR10_CREATOR_PRIVATE_STORY",
};
let result;
for(let attempt=0;attempt<30;attempt++){
 result=await users.creator.api.rpc("create_player_character_with_private_backstory_v1",args);
 if(result.error?.code!=="PGRST202") break;
 await sleep(300);
}
assert.ifError(result.error);
const character=result.data;
assert.match(character,/^[0-9a-f-]{36}$/i);
const events=()=>db(`SELECT id FROM public.character_level_events WHERE character_id=${lit(character)} AND event_type='player_character_created' AND created_by=${lit(users.creator.id)};`);
const event=events();
assert.match(event,/^[0-9a-f-]{36}$/i);
assert.equal(db(`SELECT is_hidden FROM public.characters WHERE id=${lit(character)};`),"t");
const replay=await users.creator.api.rpc("create_player_character_with_private_backstory_v1",args);
assert.ifError(replay.error);
assert.equal(replay.data,character);
assert.equal(events(),event);
const altered=await users.creator.api.rpc("create_player_character_with_private_backstory_v1",{...args,p_private_backstory:"modified"});
assert.equal(altered.error?.code,"22023");
for(const who of ["admin","gm","dm"]){
 const listed=await users[who].api.rpc(rpcs.notices,{p_limit:80});
 assert.ifError(listed.error);
 assert.deepEqual(listed.data.map(row=>[row.event_id,row.character_id]),[[event,character]]);
 assert.equal(Number(listed.data[0].unread_total),1);
 assert.doesNotMatch(JSON.stringify(listed.data),/TR10_CREATOR_PRIVATE_STORY|TR10_CANONICAL_SHEET|details|secret/);
}
const denied=await users.creator.api.rpc(rpcs.notices,{p_limit:80});
assert.equal(denied.error?.code,"42501");
assert.ok((await users.creator.api.from("character_level_events").select("id")).error);
console.log("PASS TR10-FORGE: original signed Forge committed one hidden character/event and original notice projection preserved one notice after immutable replay.");
const other=randomUUID();
db(`
 INSERT INTO public.characters(id,name,kind,is_hidden,description,secret)
 VALUES(${lit(other)},'10A Other NPC','npc',false,'10A Other description','TR10_OTHER_PRIVATE');
 INSERT INTO public.character_sheets(character_id,sheet)
 VALUES(${lit(other)},'{"level":1,"marker":"TR10_OTHER_SHEET"}');
 INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert) VALUES
   (${lit(character)},${lit(users.editor.id)},true,false,false),
   (${lit(character)},${lit(users.inventory.id)},false,true,false),
   (${lit(other)},${lit(users.outsider.id)},false,false,true);
`);
const getFlags=(id=character)=>db(`SELECT concat(can_edit::int,can_inventory::int,can_convert::int)
 FROM public.character_permissions WHERE character_id=${lit(id)} AND user_id=${lit(users.target.id)};`);
const changeFlags=async flags=>{
 const result=await users.admin.api.from("character_permissions")
  .update({can_edit:flags[0],can_inventory:flags[1],can_convert:flags[2]})
  .eq("character_id",character).eq("user_id",users.target.id).select("user_id").single();
 assert.ifError(result.error);
 assert.equal(result.data.user_id,users.target.id);
};
for(const who of ["editor","inventory","outsider","upper","unknown"]){
 const write=await users[who].api.from("character_permissions").insert({
  character_id:character,user_id:users.target.id,can_edit:true,can_inventory:false,can_convert:false,
 });
 assert.equal(write.error?.code,"42501");
}
const denyDirectory=await users.editor.api.from("user_profiles").select("id").eq("id",users.target.id);
assert.ifError(denyDirectory.error);
assert.deepEqual(denyDirectory.data,[]);
const current=await users.admin.api.rpc("get_npc_dossier_admin_v1",{p_character_id:character});
assert.ifError(current.error);
assert.equal(current.data.id,character);
for(const who of ["editor","inventory","outsider","upper","unknown"]){
 const dossier=await users[who].api.rpc("get_npc_dossier_admin_v1",{p_character_id:character});
 assert.equal(dossier.error?.code,"42501");
}
for(const who of ["editor","inventory"]){
 const sheet=await users[who].api.from("character_sheets").select("sheet").eq("character_id",character).maybeSingle();
 assert.ifError(sheet.error);
 assert.equal(sheet.data?.sheet?.marker,who==="editor"?"TR10_CANONICAL_SHEET":undefined);
}
function verifyOriginalFinalState() {
 assert.equal(events(),event);
 assert.equal(db(`SELECT secret_text FROM public.character_backstory_secrets WHERE character_id=${lit(character)};`),"TR10_CREATOR_PRIVATE_STORY");
 assert.equal(db(`SELECT sheet->>'marker' FROM public.character_sheets WHERE character_id=${lit(character)};`),"TR10_CANONICAL_SHEET");
}
const coordinated = process.env.DNDNEXT_TRANCHE10B_CONFIRM === "DISPOSABLE_10B_PROFILE_ONLY"
 ? await import("../tranche10b/signed.mjs") : null;
const globalProfile = process.env.DNDNEXT_TRANCHE10C_CONFIRM === "DISPOSABLE_10C_GLOBAL_PROFILE_ONLY"
 ? await import("../tranche10c/signed.mjs") : null;
assert.ok(!globalProfile || coordinated, "10C requires inherited 10B acceptance");
await runBrowser({root,users,password,character,name,other,getFlags,changeFlags,
 demote:()=>db(`UPDATE public.user_profiles SET role='player' WHERE id=${lit(users.dm.id)};`),
 preparePages:coordinated ? async (root, pages) => {
  const profilePages = coordinated.injectProfile(root, pages);
  return globalProfile ? await globalProfile.injectGlobalProfile(root, profilePages) : profilePages;
 } : undefined,
 afterAcceptance:coordinated ? async browser => {
  verifyOriginalFinalState();
  const context = { ...browser, users, character, name, other, args,
   event, events, anonymous:client(), workdir:root };
  await coordinated.runProfileAcceptance(context);
  if (globalProfile) await globalProfile.runGlobalAcceptance(context);
 } : undefined,
});
if(!coordinated) verifyOriginalFinalState();
