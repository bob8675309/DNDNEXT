// C33TX-196–209: genuine local GoTrue/PostgREST read-only reference projection.
// Reuses the already accepted Stage1–3 and role fixture. No browser/writer or hosted SQL.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {execFileSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_ONLY",DNDNEXT_NPC_PROFILE_LOCAL_URL:"http://127.0.0.1:54321"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");assert.ok(env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY);
const sql=q=>execFileSync("psql",["-X","-v","ON_ERROR_STOP=1","-qAt","-c",q],{encoding:"utf8",timeout:30000}).trim();
const file=p=>execFileSync("psql",["-X","-v","ON_ERROR_STOP=1","-f",p],{encoding:"utf8",timeout:30000});
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id=x=>{assert.match(x,uuid);return lit(x)+"::uuid"};
const mark=(n,s)=>console.log("PASS C33TX-"+n+": "+s);
function pinned(p,sha){
 const b=readFileSync(p),actual=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
 assert.equal(actual,sha,p);return b.toString("utf8");
}
assert.equal(sql("SELECT current_database()"),"postgres");
assert.match(sql("SHOW server_version"),/^17\./);
assert.equal(sql("SELECT to_regclass('private.npc_profile_test_admins') IS NOT NULL AND to_regprocedure('public.test_authoritative_character_create_v1(jsonb)') IS NOT NULL AND to_regprocedure('public.can_edit_creator_backstory_v1(uuid)') IS NOT NULL AND to_regclass('public.user_profiles') IS NOT NULL AND to_regclass('public.recipes') IS NULL AND to_regclass('public.npc_known_recipes') IS NULL"),"t");
assert.equal(sql("SELECT md5(pg_get_functiondef('private.can_access_character_v1(uuid,text)'::regprocedure))"),"97b5e6b059e6467e24c4283fe420c83e");
// Source-retained #398 projection: the old guard names a different disposable fixture.
// Install only the EXACT function+ACL block under the verified fixture guards above.
const selected=pinned("scripts/integration/c33/source_c33_selected_presentation_pg17.sql","b98a49024863dc09b00cf9002104ea5fb7b07324");
const start=selected.indexOf("CREATE OR REPLACE FUNCTION public.c33_get_selected_presentation_research_v1("),end=selected.lastIndexOf("COMMIT;");
assert.ok(start>0&&end>start);
sql("BEGIN; ALTER TABLE public.characters ADD COLUMN last_known_location_id bigint, ADD COLUMN storefront_title text, ADD COLUMN storefront_tagline text, ADD COLUMN storefront_bg_url text, ADD COLUMN storefront_bg_video_url text, ADD COLUMN storefront_bg_image_url text; CREATE TABLE public.locations(id bigint PRIMARY KEY,is_hidden boolean NOT NULL DEFAULT false); "+selected.slice(start,end)+" COMMIT;");
const old1="sql/20260630_01_npc_known_recipes.sql",old2="sql/20260630_02_npc_known_recipe_keys.sql";
pinned(old1,"bdc67681c8d81b99bc9d83f1d367dc931a9c9ef1");pinned(old2,"69317a4195fbe50abb989442febf4f132fc0c84b");
pinned("sql/20260619_02_recipe_purchase_unlocks_and_reroll.sql","e5d724a7915f5d52be10c07f72517b901ca1996e");
// Reduced recipes/legacy account fixture, NOT original full commerce schema or purchase behavior.
sql("CREATE TABLE public.recipes(id uuid PRIMARY KEY,discipline text NOT NULL); CREATE TABLE private.c33_legacy_purchase_probe(player_id uuid NOT NULL,recipe_id uuid NOT NULL,PRIMARY KEY(player_id,recipe_id)); REVOKE ALL ON private.c33_legacy_purchase_probe FROM PUBLIC,anon,authenticated;");
assert.equal(sql("SELECT to_regprocedure('public.is_admin(uuid)') IS NULL"),"t");
sql("CREATE FUNCTION public.is_admin(p_user_id uuid) RETURNS boolean LANGUAGE sql STABLE AS 'SELECT p_user_id=auth.uid() AND private.current_user_is_admin()';");
file(old1);file(old2);
sql("GRANT SELECT ON public.npc_known_recipes TO anon,authenticated; GRANT INSERT,UPDATE,DELETE ON public.npc_known_recipes TO authenticated;");
file("scripts/integration/c33/c33_recipe_reference_projection_pg17.sql");
// Execute exact previous source census function with one in-memory output extension.
// No edits to the original harness; its 20 assertions still run independently.
const prev=pinned("scripts/integration/c33/test_source_backed_recipe_census.mjs","c204a747ccddbc4db6a7512ab65ed3f8eacaebe6");
const pa=prev.indexOf("const pins="),pb=prev.indexOf("function examine(inputs)"),pe=prev.indexOf("\nconst inputs={};",pb);
assert.ok(pa>0&&pb>pa&&pe>pb);
const pins=new Function(prev.slice(pa,pb)+"return pins;")();
const inputs=Object.fromEntries(Object.entries(pins).map(([p,h])=>[p,pinned(p,h)]));
const oldReturn="return {results,counts,rawCounts:",replacement="return {candidates,results,counts,rawCounts:";
const examineSource=prev.slice(pb,pe);assert.equal(examineSource.split(oldReturn).length,2);
const census=new Function(examineSource.replace(oldReturn,replacement)+"\nreturn examine;")()(inputs);
assert.equal(census.results.length,20);assert.ok(census.results.every(x=>x.pass));assert.equal(census.candidates.length,267);
const groups=new Map();
for(const r of census.candidates){if(!groups.has(r.key))groups.set(r.key,[]);groups.get(r.key).push(r)}
assert.equal(groups.size,249);
const catalog=[...groups].map(([key,rows])=>{
 const professions=[...new Set(rows.map(r=>r.discipline.toLowerCase()))];assert.equal(professions.length,1);
 return {legacy_key:key,profession:professions[0],canonical_key:key,db_id:null,classification:rows.length===1?"generated-reference":"legacy-collision-held"};
});
assert.equal(catalog.filter(r=>r.classification==="legacy-collision-held").length,18);
const dbA=randomUUID(),dbB=randomUUID(),dbC=randomUUID();
for(const [db,profession] of [[dbA,"alchemy"],[dbB,"alchemy"],[dbC,"smithing"]]){
 sql("INSERT INTO public.recipes VALUES("+id(db)+","+lit(profession)+")");
 for(const key of [db,"db:"+db])catalog.push({legacy_key:key,profession,canonical_key:"db:"+db,db_id:db,classification:"db-reference"});
}
sql("INSERT INTO private.c33_recipe_reference_catalog SELECT * FROM jsonb_to_recordset("+lit(JSON.stringify(catalog))+"::jsonb) AS x(legacy_key text,profession text,canonical_key text,db_id uuid,classification text); NOTIFY pgrst,'reload schema'");
const client=()=>createClient(env.DNDNEXT_NPC_PROFILE_LOCAL_URL,env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email="c33-recipe-"+randomUUID()+"@example.invalid",password="Disposable-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);assert.equal(verified.data.user.id,signed.data.user.id);
 return {who,id:verified.data.user.id,token:signed.data.session.access_token};
}
const [actor,other]=await Promise.all([account(),account()]);
const provider=randomUUID(),alternate=randomUUID(),hidden=randomUUID(),empty=randomUUID(),pcA=randomUUID(),pcB=randomUUID();
const profs={professions:{alchemy:{rank:"trained",offersService:true},smithing:{rank:"trained",offersService:true}}};
for(const [cid,kind,hide,pc] of [[provider,"merchant",false,false],[alternate,"npc",false,false],[hidden,"npc",true,false],[empty,"npc",false,false],[pcA,"npc",false,true],[pcB,"npc",false,true]]){
 sql("INSERT INTO public.characters(id,name,kind,is_hidden,tags) VALUES("+id(cid)+",'Synthetic reference provider',"+lit(kind)+","+hide+","+(pc?"ARRAY['player-character']":"'{}'::text[]")+"); INSERT INTO public.character_sheets(character_id,sheet) VALUES("+id(cid)+","+lit(JSON.stringify(profs))+"::jsonb)");
}
for(const cid of [pcA,pcB])sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit) VALUES("+id(cid)+","+id(actor.id)+",true)");
sql("INSERT INTO private.c33_legacy_purchase_probe VALUES("+id(actor.id)+","+id(dbA)+")");
const unique=catalog.find(r=>r.profession==="alchemy"&&r.classification==="generated-reference").legacy_key;
const alternateKey=catalog.find(r=>r.profession==="alchemy"&&r.classification==="generated-reference"&&r.legacy_key!==unique).legacy_key;
const grant=(cid,key,db=null)=>sql("INSERT INTO public.npc_known_recipes(character_id,recipe_key,recipe_id) VALUES("+id(cid)+","+lit(key)+","+(db?id(db):"NULL")+")");
grant(provider,unique);grant(provider,"alchemy:antitoxin");grant(provider,"temper:progression");grant(provider,dbA,dbA);
grant(provider,"db:"+dbB,dbC); // deliberately conflicting recipe UUID and key
grant(provider,"unknown-probe-key");grant(alternate,alternateKey);grant(hidden,unique);
const rpc="c33_get_recipe_references_research_v1";
const args=(p,profession="alchemy",request=randomUUID())=>({p_provider_id:p,p_profession:profession,p_request_id:request});
const call=(who,a)=>who.rpc(rpc,a);
const ok=async(who,a)=>{const r=await call(who,a);assert.ifError(r.error);return r.data};
const unavailable=async(who,a)=>{const r=await call(who,a);assert.ok(r.error||r.data===null);return r};
const keys=r=>r.references.map(x=>x.recipe_key);
const find=(r,key)=>r.references.find(x=>x.recipe_key===key);
const original=()=>sql("SELECT md5(coalesce(string_agg(row_to_json(g)::text,'|' ORDER BY g.id),'')) FROM public.npc_known_recipes g");
const fingerprint=original();
const a=args(provider),r=await ok(actor.who,a);assert.equal(r.actor_id,actor.id);assert.equal(r.provider_id,provider);assert.equal(r.profession,"alchemy");assert.equal(r.request_id,a.p_request_id);
assert.equal(r.catalog_closed,false);assert.equal(r.can_submit,false);assert.equal(r.can_complete,false);assert.equal(r.state,"reference-only");
mark(196,"genuine signed current service provider, bound actor and request; catalog and writers held");
assert.deepEqual(find(r,unique),{recipe_key:unique,recipe_id:null,classification:"generated-reference"});mark(197,"actual unique generated key exposed as reference only");
assert.deepEqual(find(r,"alchemy:antitoxin"),{recipe_key:"alchemy:antitoxin",recipe_id:null,classification:"legacy-collision-held"});mark(198,"actual non-equivalent dynamic/legacy key explicitly held");
assert.deepEqual(find(r,"db:"+dbA),{recipe_key:"db:"+dbA,recipe_id:dbA,classification:"db-reference"});mark(199,"historical bare UUID resolves to synthetic DB reference");
assert.ok(!keys(r).includes("db:"+dbB)&&!keys(r).includes("db:"+dbC)&&!keys(r).includes("unknown-probe-key"));mark(200,"conflicting UUID and unknown grant not exposed as reference");
assert.ok(!keys(r).includes("temper:progression"));const smith=await ok(actor.who,args(provider,"smithing"));assert.deepEqual(keys(smith),["temper:progression"]);mark(201,"profession projection isolates smithing and alchemy");
const alt=await ok(actor.who,args(alternate));assert.deepEqual(keys(alt),[alternateKey]);mark(202,"separate provider does not inherit known keys");
await unavailable(actor.who,args(hidden));await unavailable(actor.who,args(provider,"enchanting"));mark(203,"hidden provider and unoffered profession denied");
const unconfigured=await ok(actor.who,args(empty));assert.equal(unconfigured.state,"configuration-undetermined");assert.deepEqual(keys(unconfigured),[]);mark(204,"empty records do not assert configured or unconfigured service policy");
await unavailable(actor.who,args(pcA));await unavailable(actor.who,args(pcB));assert.equal(sql("SELECT count(*) FROM private.c33_legacy_purchase_probe WHERE player_id="+id(actor.id)),"1");mark(205,"same-account PC legacy purchase preserved; both PC projections held pending policy");
await unavailable(client(),args(provider));const second=await ok(other.who,args(provider));assert.equal(second.actor_id,other.id);mark(206,"anonymous denied; independent actor receipt bound to actual JWT");
function accept(data,scope,current){
 assert.equal(current(),true);assert.deepEqual(Object.keys(data).sort(),["actor_id","provider_id","profession","request_id","state","catalog_closed","can_submit","can_complete","references"].sort());
 for(const k of ["actor_id","provider_id","profession","request_id"])assert.equal(data[k],scope[k]);
 assert.equal(data.catalog_closed,false);assert.equal(data.can_submit,false);assert.equal(data.can_complete,false);
 return data;
}
let current=true;const captured=await ok(actor.who,a);current=false;
assert.throws(()=>accept(captured,{actor_id:actor.id,provider_id:provider,profession:"alchemy",request_id:a.p_request_id},()=>current));
assert.throws(()=>accept(captured,{actor_id:other.id,provider_id:provider,profession:"alchemy",request_id:a.p_request_id},()=>true));
assert.throws(()=>accept(captured,{actor_id:actor.id,provider_id:alternate,profession:"alchemy",request_id:a.p_request_id},()=>true));mark(207,"captured real response cannot be accepted under expired actor/selection scope (unmounted)");
sql("UPDATE public.character_sheets SET sheet=jsonb_set(sheet,'{professions,alchemy,offersService}','false'::jsonb) WHERE character_id="+id(provider));
const token=(await actor.who.auth.getSession()).data.session.access_token;assert.equal(token,actor.token);
await unavailable(actor.who,args(provider));mark(208,"current service revoke denied with same genuine JWT");
assert.equal(original(),fingerprint);const direct=await actor.who.from("npc_known_recipes").insert({character_id:provider,recipe_key:"unauthorized-probe"});assert.ok(direct.error);
assert.equal(original(),fingerprint);assert.equal(sql("SELECT count(*) FROM private.c33_legacy_purchase_probe"),"1");
mark(209,"no recipe grants or legacy purchases mutated; original ordinary grant denial retained");
