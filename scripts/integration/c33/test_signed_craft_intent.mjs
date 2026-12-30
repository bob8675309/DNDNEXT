// C33TX-316–331: disposable server-persisted self-craft intent, signed read only.
// No real plan writer, automatic migration, fee/DC/roll policy or material validation.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {execFileSync,spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_ONLY",DNDNEXT_NPC_PROFILE_LOCAL_URL:"http://127.0.0.1:54321"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");assert.ok(env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY);
const psql=["-X","-h","127.0.0.1","-p","54322","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1"];
const sql=q=>execFileSync("psql",[...psql,"-qAt","-c",q],{encoding:"utf8",timeout:30000}).trim();
const rejects=(q,code)=>{const p=spawnSync("psql",[...psql,"-v","VERBOSITY=verbose","-qAt","-c",q],{encoding:"utf8",timeout:30000});assert.ok(p.status===1||p.status===3,String(p.stderr));assert.ok(p.stderr.includes("ERROR:  "+code+":"),String(p.stderr))};
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const id=x=>{assert.match(x,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);return lit(x)+"::uuid"};
const mark=(n,s)=>console.log("PASS C33TX-"+n+": "+s);
const pins=[
 ["components/CraftingWorkspace.js","e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba"],
 ["sql/20260612_90_patch0_crafting_authorization_hardening.sql","d60b0ded3f94cd9f7db9aa687e72ee0fc589c416"],
 ["sql/20260618_03_recipe_catalog_items.sql","06fee389dbc9ade1898d8b577ac628ccbccccccc"],
 ["sql/20260619_02_recipe_purchase_unlocks_and_reroll.sql","e5d724a7915f5d52be10c07f72517b901ca1996e"],
 ["sql/20260804_01_multi_player_character_forge_v2.sql","84bae166ca2e6332cf40b57e60b039cd7a3a7181"],
 ["scripts/integration/c33/c33_recipe_revision_store_pg17.sql","77e6e53fe4952107d6422bbe3c8fea7bb39ddb12"],
 ["scripts/integration/c33/c33_generated_source_archive_pg17.sql","b0b1c34e0036d2cb5ba8614dca30bea455aee3d2"]
];
const source=pins.map(([p,sha])=>{const b=readFileSync(p === "components/CraftingWorkspace.js" ? new URL("./original/CraftingWorkspace.js.txt", import.meta.url) : p);assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha,p);return b.toString("utf8")});
assert.ok(source[0].includes("result_item_payload: {\n      recipe,")&&source[0].includes("plan_payload: {\n      recipe,"));
assert.ok(source[1].includes("'created_by', caller")&&source[1].includes("RETURN private.submit_crafting_attempt_report_impl(safe_attempt)"));
assert.ok(source[2].includes("'recipe_id', r.id")&&source[3].includes("public.player_recipes(player_id, recipe_id)"));
assert.ok(source[4].includes("on conflict (user_id) do update")&&source[4].includes("insert into public.character_permissions(character_id"));
mark(316,"seven exact source pins: old purchase identity is account-row based; old plan includes client snapshots");
assert.equal(sql("SELECT current_database()"),"postgres");assert.match(sql("SHOW server_version"),/^17\./);
execFileSync("psql",[...psql,"-f","scripts/integration/c33/c33_craft_intent_pg17.sql"],{encoding:"utf8",timeout:30000});
const client=()=>createClient(env.DNDNEXT_NPC_PROFILE_LOCAL_URL,env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email="c33-intent-"+randomUUID()+"@example.invalid",password="Disposable-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);assert.equal(verified.data.user.id,signed.data.user.id);
 return {who,id:verified.data.user.id,token:signed.data.session.access_token};
}
const [actor,editor,outsider,gm]=await Promise.all(Array.from({length:4},()=>account()));
sql("INSERT INTO public.user_profiles(id,role) VALUES("+id(gm.id)+",'gm')");
const pc=randomUUID(),sibling=randomUUID();
for(const cid of [pc,sibling])sql("INSERT INTO public.characters(id,name,kind,is_hidden,tags) VALUES("+id(cid)+",'Synthetic intent PC','npc',true,ARRAY['player-character']); INSERT INTO public.character_sheets(character_id,sheet) VALUES("+id(cid)+",'{}'::jsonb); INSERT INTO public.character_permissions(character_id,user_id,can_edit) VALUES("+id(cid)+","+id(actor.id)+",true)");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit) VALUES("+id(pc)+","+id(editor.id)+",true)");
const identities="private.c33_pc_recipe_identity_research",revisions="private.c33_recipe_revision_research",active="private.c33_recipe_active_revision_research",knowledge="private.c33_pc_recipe_knowledge_research",intent="private.c33_craft_intent_research";
const records=["alchemy","smithing","enchanting"].map(p=>{
 const key=sql("SELECT canonical_key FROM private.c33_recipe_reference_catalog WHERE profession="+lit(p)+" AND classification='generated-reference' ORDER BY canonical_key LIMIT 1");
 const i=randomUUID(),v=randomUUID(),plan=randomUUID(),nonce=randomUUID(),material=[{slot_key:"synthetic-slot",inventory_item_id:randomUUID(),quantity:1}];
 sql("INSERT INTO "+identities+" VALUES("+id(i)+",'generated','fixture:intent-source',"+lit(p)+","+lit(key)+"); INSERT INTO "+knowledge+" VALUES("+id(pc)+","+id(i)+",'synthetic-explicit-character-grant'); INSERT INTO "+revisions+" VALUES("+id(i)+","+id(v)+",'{}'::jsonb,'ignored'); INSERT INTO "+active+" VALUES("+id(i)+","+id(v)+")");
 return {p,i,v,plan,nonce,material,actor:actor.id,crafter:pc,recipient:pc,base:null};
});
const [a,s,e]=records;
const fp=t=>sql("SELECT md5(coalesce(string_agg(row_to_json(x)::text,'|' ORDER BY row_to_json(x)::text),'')) FROM "+t+" x");
const preserved=[knowledge,"private.c33_legacy_purchase_probe","public.npc_known_recipes","private.c33_generated_source_archive_research"];
const before=preserved.map(fp);
const insert=q=>"INSERT INTO "+intent+" VALUES("+[id(q.plan),id(q.actor),id(q.nonce),id(q.crafter),id(q.recipient),lit(q.p),id(q.i),id(q.v),lit(JSON.stringify(q.material))+"::jsonb",q.base?id(q.base):"NULL","'caller-forged'"].join(",")+")";
records.forEach(q=>sql(insert(q)));
const digest=q=>sql("SELECT intent_digest FROM "+intent+" WHERE plan_id="+id(q.plan));
const exactDigest=q=>sql("SELECT encode(sha256(convert_to(jsonb_build_object('version',1,'plan_id',p.plan_id,'actor_id',p.actor_id,'request_id',p.request_id,'crafter_id',p.crafter_id,'recipient_id',p.recipient_id,'profession',p.profession,'identity_id',p.identity_id,'revision_id',p.revision_id,'revision_digest',r.content_digest,'material_intent',p.material_intent,'base_item_id',p.base_item_id)::text,'UTF8')),'hex') FROM "+intent+" p JOIN "+revisions+" r USING(identity_id,revision_id) WHERE plan_id="+id(q.plan));
for(const q of records){assert.match(digest(q),/^[0-9a-f]{64}$/);assert.equal(digest(q),exactDigest(q))}
mark(317,"PG17 computes immutable intent commitment from persisted typed fields and exact revision digest");
const rpc="c33_get_craft_intent_research_v1";
const args=(q,cid=pc)=>({p_plan_id:q.plan,p_character_id:cid,p_request_id:randomUUID()});
const ok=async(who,x)=>{const res=await who.rpc(rpc,x);assert.ifError(res.error);assert.ok(res.data);for(const k of ["catalog_closed","materials_validated","can_submit","can_attempt","can_complete"])assert.equal(res.data[k],false,k);return res.data};
const denied=async(who,x)=>{const res=await who.rpc(rpc,x);assert.ok(res.error||res.data===null)};
sql("NOTIFY pgrst,'reload schema'");
for(const q of records){const req=args(q),out=await ok(actor.who,req);
 assert.equal(out.plan_id,q.plan);assert.equal(out.actor_id,actor.id);assert.equal(out.original_request_id,q.nonce);assert.equal(out.request_id,req.p_request_id);
 assert.equal(out.crafter_id,pc);assert.equal(out.recipient_id,pc);assert.equal(out.profession,q.p);assert.equal(out.identity_id,q.i);assert.equal(out.revision_id,q.v);
 assert.equal(out.intent_digest,digest(q));assert.deepEqual(out.material_intent,q.material);assert.equal(out.base_item_id,null);assert.equal(out.state,"current-revision-reference");
}
mark(318,"signed self-craft intent read binds actor, character, recipient, profession, recipe and original request in all three professions");
await denied(actor.who,args(a,sibling));await denied(actor.who,args({...a,plan:randomUUID()}));mark(319,"different selected PC or unknown plan UUID cannot attach receipt");
for(const who of [editor.who,outsider.who,gm.who,client()])await denied(who,args(a));
mark(320,"another editor, outsider, GM and anonymous cannot replay an actor's private intent read");
rejects(insert({...a,plan:randomUUID()}),"23505");rejects(insert({...a,plan:randomUUID(),material:[]}),"23505");
mark(321,"duplicate actor/request nonce cannot create a second intent, even with altered selections; replay writer remains unimplemented");
const fresh=q=>({...q,plan:randomUUID(),nonce:randomUUID()});
rejects(insert(fresh({...a,v:s.v})),"23514");rejects(insert(fresh({...a,p:"enchanting"})),"23514");rejects(insert(fresh({...a,recipient:sibling})),"23514");
mark(322,"wrong revision, wrong profession and cross-character delivery cannot enter self-craft fixture");
const intentBefore=fp(intent);
rejects("UPDATE "+intent+" SET material_intent='[]'::jsonb WHERE plan_id="+id(a.plan),"55000");
rejects("DELETE FROM "+intent+" WHERE plan_id="+id(a.plan),"55000");
rejects("TRUNCATE "+intent,"55000");assert.equal(fp(intent),intentBefore);
mark(323,"persisted intent cannot be edited, deleted or truncated through ordinary trigger-enforced SQL paths");
const alternate=fresh({...a,material:[{slot_key:"different",inventory_item_id:randomUUID(),quantity:2}],base:randomUUID()});
sql(insert(alternate));const alt=await ok(actor.who,args(alternate));assert.deepEqual(alt.material_intent,alternate.material);assert.equal(alt.base_item_id,alternate.base);
assert.equal(digest(alternate),exactDigest(alternate));assert.equal(alt.materials_validated,false);
mark(324,"selection/base IDs preserved as unvalidated intent; no invented ownership, stock or quantity authority");
sql("DELETE FROM "+knowledge+" WHERE character_id="+id(pc)+" AND identity_id="+id(a.i));await denied(actor.who,args(a));
sql("INSERT INTO "+knowledge+" VALUES("+id(pc)+","+id(a.i)+",'synthetic-explicit-character-grant')");
mark(325,"current explicit recipe knowledge required; legacy purchase rows do not supply fallback");
assert.equal((await actor.who.auth.getSession()).data.session.access_token,actor.token);
sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+id(pc)+" AND user_id="+id(actor.id));await denied(actor.who,args(a));
mark(326,"same-JWT permission revocation denies intent read");
sql("UPDATE public.character_permissions SET can_edit=true WHERE character_id="+id(pc)+" AND user_id="+id(actor.id));
assert.equal((await ok(actor.who,args(a))).intent_digest,digest(a));mark(327,"permission restoration reveals unchanged original intent, not a rewritten plan");
const v2=randomUUID();sql("INSERT INTO "+revisions+" VALUES("+id(a.i)+","+id(v2)+",'{\"synthetic\":2}'::jsonb,'ignored'); UPDATE "+active+" SET revision_id="+id(v2)+" WHERE identity_id="+id(a.i));
const old=await ok(actor.who,args(a));assert.equal(old.state,"prior-revision-review");assert.equal(old.revision_id,a.v);assert.equal(old.intent_digest,digest(a));
mark(328,"rebalance holds prior intent without silently repricing or switching its revision");
sql("DELETE FROM "+active+" WHERE identity_id="+id(a.i));assert.equal((await ok(actor.who,args(a))).state,"no-active-revision");
sql("INSERT INTO "+active+" VALUES("+id(a.i)+","+id(a.v)+")");mark(329,"missing active pointer holds intent; original revision retained");
assert.equal(sql("SELECT has_table_privilege('authenticated','"+intent+"','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') OR has_table_privilege('anon','"+intent+"','SELECT')"),"f");
for(const who of [actor.who,gm.who]){const res=await who.schema("private").from("c33_craft_intent_research").insert({plan_id:randomUUID()});assert.ok(res.error)}
mark(330,"no direct signed intent mutation or GM publication path; fixture setup only");
assert.deepEqual(preserved.map(fp),before);assert.equal(sql("SELECT count(*) FROM "+intent),"4");
assert.equal((await ok(actor.who,args(a))).can_attempt,false);
mark(331,"legacy purchases, learned recipes, NPC knowledge and source archive unchanged; attempt and completion remain held");
