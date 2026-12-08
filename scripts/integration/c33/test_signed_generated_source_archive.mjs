// C33TX-280–291: actual disposable archive ingestion of 267 source-backed generated rows.
// Historical definitions, no active revisions, no actual DB recipe catalog, no grant migration.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {execFileSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
import {prepareSourceRecipeDefinitions} from "./prepare_source_recipe_definitions.mjs";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_ONLY",DNDNEXT_NPC_PROFILE_LOCAL_URL:"http://127.0.0.1:54321"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");assert.ok(env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY);
const sql=q=>execFileSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-c",q],{encoding:"utf8",timeout:30000,maxBuffer:8*1024*1024}).trim();
const stdin=q=>execFileSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-f","-"],{input:q,encoding:"utf8",timeout:30000,maxBuffer:8*1024*1024}).trim();
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const id=x=>{assert.match(x,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);return lit(x)+"::uuid"};
const mark=(n,s)=>console.log("PASS C33TX-"+n+": "+s);
for(const [p,sha] of [
 ["scripts/integration/c33/prepare_source_recipe_definitions.mjs","c66dbd88d22211ed2c69c6892a1e0c0453a010e4"],
 ["scripts/integration/c33/c33_recipe_revision_store_pg17.sql","77e6e53fe4952107d6422bbe3c8fea7bb39ddb12"]
]){
 const b=readFileSync(p);assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha,p);
}
assert.equal(sql("SELECT current_database()"),"postgres");assert.match(sql("SHOW server_version"),/^17\./);
const {rows,displayOnly}=prepareSourceRecipeDefinitions();
const displayKeys=new Set(displayOnly.flatMap(r=>r.keys));
const expected=JSON.parse(JSON.stringify(rows.map(r=>({source_id:r.sourceId,source_path:r.sourcePath,source_blob:r.sourceBlob,ordinal:r.ordinal,recipe_key:r.key,profession:r.profession,disposition:r.disposition,display_collision:displayKeys.has(r.key),definition:r.definition}))));
assert.equal(expected.length,267);assert.equal(displayKeys.size,4);
execFileSync("psql",["-X","-v","ON_ERROR_STOP=1","-f","scripts/integration/c33/c33_generated_source_archive_pg17.sql"],{encoding:"utf8",timeout:30000});
const archive="private.c33_generated_source_archive_research",identities="private.c33_pc_recipe_identity_research",revisions="private.c33_recipe_revision_research",active="private.c33_recipe_active_revision_research",knowledge="private.c33_pc_recipe_knowledge_research";
const join=" FROM "+archive+" a JOIN "+identities+" i ON i.source_kind='generated' AND i.source_id=a.source_id AND i.profession=a.profession AND i.recipe_key=a.recipe_key ";
const fingerprint=t=>sql("SELECT md5(coalesce(string_agg(row_to_json(x)::text,'|' ORDER BY row_to_json(x)::text),'')) FROM "+t+" x");
const tables=[knowledge,active,"private.c33_legacy_purchase_probe","public.npc_known_recipes"];
const before=tables.map(fingerprint);
stdin("BEGIN; SET LOCAL standard_conforming_strings=on; INSERT INTO "+archive+" SELECT * FROM jsonb_to_recordset("+lit(JSON.stringify(expected))+"::jsonb) AS x(source_id text,source_path text,source_blob text,ordinal integer,recipe_key text,profession text,disposition text,display_collision boolean,definition jsonb); DO $check$ BEGIN IF EXISTS(SELECT 1 FROM "+archive+" a JOIN private.c33_recipe_reference_catalog r ON r.legacy_key=a.recipe_key AND r.profession=a.profession WHERE r.classification<>CASE WHEN a.disposition='legacy-collision-held' THEN 'legacy-collision-held' ELSE 'generated-reference' END) THEN RAISE EXCEPTION 'archive reference classification mismatch'; END IF; END $check$; INSERT INTO "+identities+"(identity_id,source_kind,source_id,profession,recipe_key) SELECT gen_random_uuid(),'generated',source_id,profession,recipe_key FROM "+archive+" WHERE disposition='unique-source-reference'; INSERT INTO "+revisions+"(identity_id,revision_id,definition,content_digest) SELECT i.identity_id,gen_random_uuid(),a.definition,'server-generated'"+join+" WHERE a.disposition='unique-source-reference'; COMMIT;");
assert.equal(sql("SELECT count(*) FROM "+archive),"267");mark(280,"all 267 generated source definitions persisted in one local transaction");
const stored=JSON.parse(sql("SELECT jsonb_agg(to_jsonb(a)) FROM "+archive+" a"));
const byKey=r=>JSON.stringify([r.source_id,r.recipe_key]);
const storedMap=new Map(stored.map(r=>[byKey(r),r]));assert.equal(storedMap.size,267);
for(const row of expected)assert.deepEqual(storedMap.get(byKey(row)),row);
mark(281,"every stored raw source, original projection and provenance equals the JSON-serialized original input");
assert.equal(sql("SELECT count(*)||':'||count(DISTINCT recipe_key) FROM "+archive+" WHERE disposition='legacy-collision-held'"),"36:18");
assert.equal(sql("SELECT count(*)"+join+"WHERE a.disposition='legacy-collision-held'"),"0");mark(282,"36 ambiguous-source records retained; no identity silently promoted");
assert.equal(sql("SELECT count(*)||':'||count(DISTINCT a.recipe_key)"+join+"WHERE a.display_collision"),"4:4");mark(283,"four distinct display-collision keys retained separately, no name-based merge");
assert.equal(sql("SELECT count(*)"+join+"JOIN "+revisions+" v ON v.identity_id=i.identity_id"),"231");mark(284,"231 unambiguous source references have inactive historical revision records");
assert.equal(sql("SELECT count(*)"+join+"JOIN "+revisions+" v ON v.identity_id=i.identity_id WHERE v.content_digest=encode(sha256(convert_to(v.definition::text,'UTF8')),'hex')"),"231");mark(285,"all historical revisions fingerprinted by the server");
assert.equal(sql("SELECT count(*)"+join+"JOIN "+revisions+" v ON v.identity_id=i.identity_id WHERE v.definition=a.definition"),"231");mark(286,"stored historical revisions match archived source definitions, not synthetic rebalance values");
assert.equal(sql("SELECT count(*)"+join+"JOIN "+active+" p ON p.identity_id=i.identity_id"),"0");
assert.deepEqual(tables.map(fingerprint),before);mark(287,"ingestion publishes no active revision and changes no existing grants or legacy records");
const client=()=>createClient(env.DNDNEXT_NPC_PROFILE_LOCAL_URL,env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email="c33-source-"+randomUUID()+"@example.invalid",password="Disposable-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);assert.equal(verified.data.user.id,signed.data.user.id);
 return {who,id:verified.data.user.id};
}
const [actor,other]=await Promise.all([account(),account()]);
const pc=randomUUID(),sibling=randomUUID();
for(const cid of [pc,sibling])sql("INSERT INTO public.characters(id,name,kind,is_hidden,tags) VALUES("+id(cid)+",'Synthetic archive reader','npc',true,ARRAY['player-character']); INSERT INTO public.character_sheets(character_id,sheet) VALUES("+id(cid)+",'{}'::jsonb); INSERT INTO public.character_permissions(character_id,user_id,can_edit) VALUES("+id(cid)+","+id(actor.id)+",true)");
const selected=["alchemy","smithing","enchanting"].map(p=>({p,i:sql("SELECT i.identity_id"+join+"WHERE a.profession="+lit(p)+" AND NOT a.display_collision ORDER BY a.recipe_key LIMIT 1")}));
for(const r of selected)sql("INSERT INTO "+knowledge+" VALUES("+id(pc)+","+id(r.i)+",'synthetic-explicit-character-grant')");
const afterGrant=fingerprint(knowledge);
const rpc="c33_get_recipe_revision_research_v1";
const args=(r,cid=pc)=>({p_character_id:cid,p_profession:r.p,p_identity_id:r.i,p_request_id:randomUUID(),p_revision_id:null,p_content_digest:null});
for(const r of selected){
 const out=await actor.who.rpc(rpc,args(r));assert.ifError(out.error);assert.ok(out.data);
 assert.equal(out.data.state,"no-active-revision");assert.equal(out.data.definition,null);assert.equal(out.data.revision_id,null);assert.equal(out.data.content_digest,null);
 assert.equal(out.data.catalog_closed,false);assert.equal(out.data.can_submit,false);assert.equal(out.data.can_complete,false);
}mark(288,"signed knowledge of actual generated identities cannot activate historical definitions in any profession");
for(const [who,cid] of [[actor.who,sibling],[other.who,pc],[client(),pc]]){const out=await who.rpc(rpc,args(selected[0],cid));assert.ok(out.error||out.data===null)}
mark(289,"same-account other PC, outsider and anonymous cannot read archived identity revision");
const direct=await actor.who.schema("private").from("c33_generated_source_archive_research").select("definition").limit(1);assert.ok(direct.error);
assert.equal(sql("SELECT has_table_privilege('authenticated','"+archive+"','SELECT') OR has_table_privilege('authenticated','"+archive+"','INSERT') OR has_table_privilege('anon','"+archive+"','SELECT')"),"f");mark(290,"raw historical archive not directly readable or writable by clients");
assert.equal(fingerprint(knowledge),afterGrant);assert.deepEqual(tables.slice(1).map(fingerprint),before.slice(1));
assert.equal(sql("SELECT count(*) FROM "+archive+" WHERE definition->>'source_kind'<>'generated'"),"0");mark(291,"generated-only evidence preserved; DB catalogue closure, migration and all writers remain held");
