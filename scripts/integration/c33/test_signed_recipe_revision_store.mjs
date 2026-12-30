// C33TX-246–263: actual disposable PG17 revision persistence + signed read-only references.
// All definitions and grants are synthetic. No real recipe values or publication policy selected.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {execFileSync,spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_ONLY",DNDNEXT_NPC_PROFILE_LOCAL_URL:"http://127.0.0.1:54321"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");assert.ok(env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY);
const sql=q=>execFileSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-c",q],{encoding:"utf8",timeout:30000}).trim();
const rejects=(q,code)=>{const p=spawnSync("psql",["-X","-v","ON_ERROR_STOP=1","-v","VERBOSITY=verbose","-qAt","-c",q],{encoding:"utf8",timeout:30000});assert.ok(p.status===1||p.status===3,String(p.stderr));assert.ok(p.stderr.includes('ERROR:  '+code+':'),String(p.stderr))};
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id=x=>{assert.match(x,uuid);return lit(x)+"::uuid"};
const mark=(n,s)=>console.log("PASS C33TX-"+n+": "+s);
for(const [p,sha] of [
 ["scripts/integration/c33/c33_pc_recipe_knowledge_pg17.sql","c891f64a673cc286ae833cbc634ab16c3552fbd3"],
 ["scripts/integration/c33/test_recipe_revision_contract_candidate.mjs","507653225d7f1d947d061db46025c3f7b2a09672"],
 ["components/CraftingWorkspace.js","e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba"]
]){
 const b=readFileSync(p === "components/CraftingWorkspace.js" ? new URL("./original/CraftingWorkspace.js.txt", import.meta.url) : p);assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha,p);
}
assert.equal(sql("SELECT current_database()"),"postgres");
assert.match(sql("SHOW server_version"),/^17\./);
assert.equal(sql("SELECT count(*) FROM private.c33_recipe_reference_catalog WHERE classification='legacy-collision-held'"),"18");
execFileSync("psql",["-X","-v","ON_ERROR_STOP=1","-f","scripts/integration/c33/c33_recipe_revision_store_pg17.sql"],{encoding:"utf8",timeout:30000});
const client=()=>createClient(env.DNDNEXT_NPC_PROFILE_LOCAL_URL,env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email="c33-revision-"+randomUUID()+"@example.invalid",password="Disposable-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);assert.equal(verified.data.user.id,signed.data.user.id);
 return {who,id:verified.data.user.id,token:signed.data.session.access_token};
}
const [actor,outsider,gm]=await Promise.all([account(),account(),account()]);
sql("INSERT INTO public.user_profiles(id,role) VALUES("+id(gm.id)+",'gm')");
const pcA=randomUUID(),pcB=randomUUID();
for(const cid of [pcA,pcB]){
 sql("INSERT INTO public.characters(id,name,kind,is_hidden,tags) VALUES("+id(cid)+",'Synthetic revision PC','npc',true,ARRAY['player-character']); INSERT INTO public.character_sheets(character_id,sheet) VALUES("+id(cid)+",'{}'::jsonb)");
 sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit) VALUES("+id(cid)+","+id(actor.id)+",true)");
}
const fingerprint=table=>sql("SELECT md5(coalesce(string_agg(row_to_json(x)::text,'|' ORDER BY row_to_json(x)::text),'')) FROM "+table+" x");
const legacy=fingerprint("private.c33_legacy_purchase_probe"),npc=fingerprint("public.npc_known_recipes");
const identity=(profession,key,cid)=>{
 const i=randomUUID();
 sql("INSERT INTO private.c33_pc_recipe_identity_research VALUES("+id(i)+",'generated','fixture:revision-source',"+lit(profession)+","+lit(key)+")");
 sql("INSERT INTO private.c33_pc_recipe_knowledge_research VALUES("+id(cid)+","+id(i)+",'synthetic-explicit-character-grant')");
 return {i,profession,cid};
};
const records=["alchemy","smithing","enchanting"].map(profession=>identity(profession,sql("SELECT canonical_key FROM private.c33_recipe_reference_catalog WHERE profession="+lit(profession)+" AND classification='generated-reference' ORDER BY canonical_key LIMIT 1"),pcA));
const [a,s,e]=records;
const collision=identity("alchemy","alchemy:antitoxin",pcA);
const knowledge=fingerprint("private.c33_pc_recipe_knowledge_research");
const revisionTable="private.c33_recipe_revision_research",activeTable="private.c33_recipe_active_revision_research";
const baseline={name:"Synthetic definition",dc:11,quantity:1,price:7,materials:[{key:"first",quantity:1},{key:"second",quantity:2}],effect:{duration:1,value:2}};
const changed={...baseline,dc:12,quantity:2,price:9,materials:[{key:"first",quantity:2},{key:"second",quantity:2}],effect:{duration:2,value:3}};
const insertSQL=(r,v,definition,digest="client-forged")=>"INSERT INTO "+revisionTable+"(identity_id,revision_id,definition,content_digest) VALUES("+id(r.i)+","+id(v)+","+lit(JSON.stringify(definition))+"::jsonb,"+lit(digest)+")";
const insert=(r,definition)=>{const v=randomUUID();sql(insertSQL(r,v,definition));return {v,d:sql("SELECT content_digest FROM "+revisionTable+" WHERE identity_id="+id(r.i)+" AND revision_id="+id(v)),definition}};
const publish=(r,v)=>sql("INSERT INTO "+activeTable+" VALUES("+id(r.i)+","+id(v)+") ON CONFLICT(identity_id) DO UPDATE SET revision_id=excluded.revision_id");
const initial=records.map(r=>insert(r,baseline));
records.forEach((r,i)=>publish(r,initial[i].v));
assert.ok(initial.every(r=>/^[0-9a-f]{64}$/.test(r.d)));assert.equal(initial[0].d,initial[1].d);mark(246,"server computes SHA-256 from stored PostgreSQL17 JSONB; caller digest ignored");
const reordered=insert(a,Object.fromEntries(Object.entries(baseline).reverse()));assert.equal(reordered.d,initial[0].d);mark(247,"same JSONB object property order has same persisted digest");
const next=records.map(r=>insert(r,changed));assert.ok(next.every((r,i)=>r.d!==initial[i].d));mark(248,"changed synthetic recipe values yield distinct persisted content digests in all professions");
const rpc="c33_get_recipe_revision_research_v1";
const args=(r,options={})=>({p_character_id:r.cid,p_profession:r.profession,p_identity_id:r.i,p_request_id:randomUUID(),p_revision_id:null,p_content_digest:null,...options});
const call=(who,x)=>who.rpc(rpc,x);
const ok=async(who,x)=>{const result=await call(who,x);assert.ifError(result.error);assert.ok(result.data);assert.equal(result.data.catalog_closed,false);assert.equal(result.data.can_submit,false);assert.equal(result.data.can_complete,false);return result.data};
const denied=async(who,x)=>{const result=await call(who,x);assert.ok(result.error||result.data===null)};
const expect=(result,state,rev)=>{assert.equal(result.state,state);assert.equal(result.revision_id,rev?.v??null);assert.equal(result.content_digest,rev?.d??null);assert.deepEqual(result.definition,rev?.definition??null)};
sql("NOTIFY pgrst,'reload schema'");
for(const [i,r] of records.entries()){
 const q=args(r),out=await ok(actor.who,q);expect(out,"current-revision-reference",initial[i]);
 assert.equal(out.actor_id,actor.id);assert.equal(out.identity_id,r.i);assert.equal(out.character_id,r.cid);assert.equal(out.profession,r.profession);assert.equal(out.request_id,q.p_request_id);assert.equal(out.digest_encoding,"pg17-jsonb-text-sha256-v1");
}
mark(249,"signed current reference is scoped and persisted for all three professions");
records.forEach((r,i)=>publish(r,next[i].v));
for(const [i,r] of records.entries())expect(await ok(actor.who,args(r)),"current-revision-reference",next[i]);mark(250,"active pointer can move to new synthetic definitions without changing identity");
assert.equal(fingerprint("private.c33_pc_recipe_knowledge_research"),knowledge);
for(const [i,r] of records.entries())expect(await ok(actor.who,args(r,{p_revision_id:initial[i].v,p_content_digest:initial[i].d})),"prior-revision-review",initial[i]);mark(251,"old revision is intact and explicitly review-held after publication pointer changes");
rejects(insertSQL(a,initial[0].v,changed),"23505");mark(252,"duplicate revision identifier cannot replace persisted content");
const before=fingerprint(revisionTable);
rejects("UPDATE "+revisionTable+" SET definition='{}'::jsonb WHERE revision_id="+id(initial[0].v),"55000");
rejects("DELETE FROM "+revisionTable+" WHERE revision_id="+id(reordered.v),"55000");
rejects("TRUNCATE "+revisionTable+","+activeTable,"55000");
assert.equal(fingerprint(revisionTable),before);mark(253,"update/delete/truncate blocked even in privileged fixture path");
rejects("UPDATE "+activeTable+" SET revision_id="+id(initial[1].v)+" WHERE identity_id="+id(a.i),"23503");
rejects("UPDATE "+activeTable+" SET revision_id="+id(randomUUID())+" WHERE identity_id="+id(a.i),"23503");mark(254,"active pointer rejects missing and foreign-identity revisions");
expect(await ok(actor.who,args(a,{p_revision_id:next[0].v,p_content_digest:initial[0].d})),"revision-mismatch");mark(255,"mismatched digest yields no definition or revision receipt");
expect(await ok(actor.who,args(a,{p_revision_id:initial[1].v,p_content_digest:initial[1].d})),"revision-mismatch");mark(256,"matching content digest alone cannot cross recipe identity");
expect(await ok(actor.who,args(a,{p_revision_id:next[0].v})),"incomplete-receipt");mark(257,"partial client receipt held without definition");
sql("DELETE FROM "+activeTable+" WHERE identity_id="+id(a.i));expect(await ok(actor.who,args(a)),"no-active-revision");publish(a,next[0].v);mark(258,"missing active pointer holds reference without deleting history");
rejects(insertSQL(collision,randomUUID(),baseline),"23514");await denied(actor.who,args(collision));mark(259,"ambiguous legacy identity cannot receive a revision or signed reference");
await denied(actor.who,args(a,{p_character_id:pcB}));await denied(actor.who,args(a,{p_profession:"smithing"}));await denied(outsider.who,args(a));await denied(client(),args(a));mark(260,"same-account other PC, wrong profession, outsider and anonymous denied");
expect(await ok(gm.who,args(a)),"current-revision-reference",next[0]);assert.equal(sql("SELECT has_table_privilege('authenticated','"+revisionTable+"','INSERT') OR has_table_privilege('authenticated','"+activeTable+"','UPDATE') OR has_table_privilege('anon','"+revisionTable+"','SELECT')"),"f");
for(const who of [actor.who,gm.who]){const res=await who.schema("private").from("c33_recipe_active_revision_research").update({revision_id:initial[0].v}).eq("identity_id",a.i);assert.ok(res.error)}
mark(261,"signed GM read does not confer publication or direct table access");
assert.equal((await actor.who.auth.getSession()).data.session.access_token,actor.token);
sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+id(pcA)+" AND user_id="+id(actor.id));await denied(actor.who,args(a));
sql("UPDATE public.character_permissions SET can_edit=true WHERE character_id="+id(pcA)+" AND user_id="+id(actor.id));expect(await ok(actor.who,args(a)),"current-revision-reference",next[0]);mark(262,"same JWT scope revoked and restored against current permission");
assert.equal(fingerprint(revisionTable),before);assert.equal(fingerprint("private.c33_pc_recipe_knowledge_research"),knowledge);
assert.equal(fingerprint("private.c33_legacy_purchase_probe"),legacy);assert.equal(fingerprint("public.npc_known_recipes"),npc);
mark(263,"revision publication research does not modify prior grants, legacy purchases or NPC knowledge; writers held");
