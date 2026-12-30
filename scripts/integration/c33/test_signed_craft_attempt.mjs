// C33TX-332–347: original integer-band parity + immutable, exact-plan signed attempt receipts.
// No real roll/DC authority, fee, material, inventory, completion or retry policy.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {execFileSync,spawnSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_ONLY",DNDNEXT_NPC_PROFILE_LOCAL_URL:"http://127.0.0.1:54321"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");assert.ok(env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY);
const psql=["-X","-h","127.0.0.1","-p","54322","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1"];
const sql=q=>execFileSync("psql",[...psql,"-qAt","-c",q],{encoding:"utf8",timeout:30000,maxBuffer:4*1024*1024}).trim();
const rejects=(q,code)=>{const p=spawnSync("psql",[...psql,"-v","VERBOSITY=verbose","-qAt","-c",q],{encoding:"utf8",timeout:30000});assert.ok(p.status===1||p.status===3,String(p.stderr));assert.ok(p.stderr.includes("ERROR:  "+code+":"),String(p.stderr))};
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const id=x=>{assert.match(x,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);return lit(x)+"::uuid"};
const mark=(n,s)=>console.log("PASS C33TX-"+n+": "+s);
const pin=(p,sha)=>{const b=readFileSync(p === "components/CraftingWorkspace.js" ? new URL("./original/CraftingWorkspace.js.txt", import.meta.url) : p);assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha,p);return b.toString("utf8")};
const original=pin("components/CraftingWorkspace.js","e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba");
pin("scripts/integration/c33/c33_craft_intent_pg17.sql","c186656afaef7a1dd52d3e59086e18b66ca46d8d");
pin("scripts/integration/c33/test_original_crafting_calculations.mjs","4c24f8f22c570ba94994878acaa5502edf0c61cf");
pin("sql/20260612_90_patch0_crafting_authorization_hardening.sql","d60b0ded3f94cd9f7db9aa687e72ee0fc589c416");
const lines=original.split(/\r?\n/);
const extract=name=>{const start=lines.findIndex(x=>x.startsWith("function "+name+"("));const end=lines.findIndex((x,i)=>i>start&&x==="}");assert.ok(start>=0&&end>start);return lines.slice(start,end+1).join("\n")};
const originalFns=new Function(extract("resolveCraftAttemptBand")+"\n"+extract("successfulAttemptTier")+"\nreturn {resolveCraftAttemptBand,successfulAttemptTier};")();
const approve=original.slice(original.indexOf("  async function approveCraft()"));
assert.ok(approve.includes('order("created_at", { ascending: false }).limit(1)')&&approve.includes("p_attempt_id: attemptId"));
mark(332,"four exact source pins and original compact review latest-attempt fallback preserved; new reader requires exact attempt");
assert.equal(sql("SELECT current_database()"),"postgres");assert.match(sql("SHOW server_version"),/^17\./);
execFileSync("psql",[...psql,"-f","scripts/integration/c33/c33_craft_attempt_pg17.sql"],{encoding:"utf8",timeout:30000});
const grid=JSON.parse(sql("SELECT jsonb_agg(jsonb_build_array(r,d,private.c33_attempt_band_research(r,d))) FROM generate_series(-5,65) r CROSS JOIN generate_series(-5,55) d"));
assert.equal(grid.length,4331);
for(const [r,d,t] of grid)assert.equal(t,originalFns.resolveCraftAttemptBand(r,d).tier,"original parity "+r+"/"+d);
mark(333,"4331 integer roll/DC pairs match executable exact original band, not a new rules engine");
const edge=JSON.parse(sql("SELECT jsonb_agg(jsonb_build_array(r,d,private.c33_attempt_band_research(r,d))) FROM (VALUES (-2147483648),(2147483647)) x(r) CROSS JOIN (VALUES (-2147483648),(2147483647)) y(d)"));
for(const [r,d,t] of edge)assert.equal(t,originalFns.resolveCraftAttemptBand(r,d).tier);
assert.equal(sql("SELECT private.c33_attempt_band_research(NULL,20) IS NULL"),"t");
mark(334,"integer extremes preserve original comparison without subtraction overflow; missing evidence not coerced to a roll");
const client=()=>createClient(env.DNDNEXT_NPC_PROFILE_LOCAL_URL,env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email="c33-attempt-"+randomUUID()+"@example.invalid",password="Disposable-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);assert.equal(verified.data.user.id,signed.data.user.id);
 return {who,id:verified.data.user.id,token:signed.data.session.access_token};
}
const [actor,other,gm]=await Promise.all(Array.from({length:3},()=>account()));
sql("INSERT INTO public.user_profiles(id,role) VALUES("+id(gm.id)+",'gm')");
const pc=randomUUID(),sibling=randomUUID();
for(const c of [pc,sibling])sql("INSERT INTO public.characters(id,name,kind,is_hidden,tags) VALUES("+id(c)+",'Synthetic attempt PC','npc',true,ARRAY['player-character']); INSERT INTO public.character_sheets(character_id,sheet) VALUES("+id(c)+",'{}'::jsonb); INSERT INTO public.character_permissions(character_id,user_id,can_edit) VALUES("+id(c)+","+id(actor.id)+",true)");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit) VALUES("+id(pc)+","+id(other.id)+",true)");
const identities="private.c33_pc_recipe_identity_research",revisions="private.c33_recipe_revision_research",active="private.c33_recipe_active_revision_research",knowledge="private.c33_pc_recipe_knowledge_research",intent="private.c33_craft_intent_research",inputs="private.c33_attempt_input_research",receipts="private.c33_attempt_receipt_research";
const records=["alchemy","smithing","enchanting"].map(p=>{
 const key=sql("SELECT canonical_key FROM private.c33_recipe_reference_catalog WHERE profession="+lit(p)+" AND classification='generated-reference' ORDER BY canonical_key LIMIT 1");
 const i=randomUUID(),v=randomUUID(),plan=randomUUID();
 sql("INSERT INTO "+identities+" VALUES("+id(i)+",'generated','fixture:attempt-source',"+lit(p)+","+lit(key)+"); INSERT INTO "+knowledge+" VALUES("+id(pc)+","+id(i)+",'synthetic-explicit-character-grant'); INSERT INTO "+revisions+" VALUES("+id(i)+","+id(v)+",'{}'::jsonb,'ignored'); INSERT INTO "+active+" VALUES("+id(i)+","+id(v)+"); INSERT INTO "+intent+" VALUES("+[id(plan),id(actor.id),id(randomUUID()),id(pc),id(pc),lit(p),id(i),id(v),"'[]'::jsonb","NULL","'ignored'"].join(",")+")");
 return {p,i,v,plan,digest:sql("SELECT intent_digest FROM "+intent+" WHERE plan_id="+id(plan))};
});
const [a,s,e]=records;
const fp=t=>sql("SELECT md5(coalesce(string_agg(row_to_json(x)::text,'|' ORDER BY row_to_json(x)::text),'')) FROM "+t+" x");
const preserved=[intent,knowledge,revisions,"private.c33_legacy_purchase_probe","public.npc_known_recipes","private.c33_generated_source_archive_research"];
const before=preserved.map(fp);
const inputSQL=(q,evidence,roll,dc,digest=q.digest,provenance="synthetic-fixture-input")=>"INSERT INTO "+inputs+" VALUES("+[id(evidence),id(q.plan),lit(digest),roll,dc,lit(provenance)].join(",")+")";
const attemptSQL=(q,evidence,attempt,digest=q.digest)=>"INSERT INTO "+receipts+" VALUES("+[id(attempt),id(q.plan),id(evidence),lit(digest),99,1,"'completed'","'forged'"].join(",")+")";
const create=(q,roll,dc)=>{const evidence=randomUUID(),attempt=randomUUID();sql(inputSQL(q,evidence,roll,dc)+"; "+attemptSQL(q,evidence,attempt));return {...q,evidence,attempt,roll,dc,tier:originalFns.resolveCraftAttemptBand(roll,dc).tier}};
const [aa,ss,ee]=[create(a,15,20),create(s,20,20),create(e,30,20)];
for(const q of [aa,ss,ee]){
 const actual=JSON.parse(sql("SELECT to_jsonb(x) FROM "+receipts+" x WHERE attempt_id="+id(q.attempt)));
 assert.equal(actual.roll_total,q.roll);assert.equal(actual.dc,q.dc);assert.equal(actual.result_tier,q.tier);assert.match(actual.receipt_digest,/^[0-9a-f]{64}$/);
}
mark(335,"receipt derives outcome from separate immutable synthetic inputs, overwriting supplied roll/DC/tier in all three professions");
const partial=create(a,16,20),mishap=create(a,1,0);
assert.equal(partial.tier,"partial_success");assert.equal(mishap.tier,"mishap");
assert.ok(!originalFns.successfulAttemptTier(partial.tier)&&!originalFns.successfulAttemptTier(mishap.tier)&&originalFns.successfulAttemptTier(ss.tier)&&originalFns.successfulAttemptTier(ee.tier));
mark(336,"original success, partial, failure and mishap distinctions retained; no completion grant");
rejects(inputSQL(a,randomUUID(),30,20,s.digest),"23514");
rejects(inputSQL(a,randomUUID(),30,20,a.digest,"client-declared-roll"),"23514");
mark(337,"input evidence with foreign intent digest or nonfixture provenance rejected");
rejects(attemptSQL(s,aa.evidence,randomUUID()),"23514");
rejects(attemptSQL(a,randomUUID(),randomUUID()),"23514");
rejects(attemptSQL(a,aa.evidence,randomUUID(),s.digest),"23514");
mark(338,"foreign-plan evidence, missing evidence, or wrong receipt intent cannot bind");
rejects(attemptSQL(a,aa.evidence,randomUUID()),"23505");
mark(339,"one persisted receipt per evidence ID; no fabricated retry/replay writer");
const immutable=[fp(inputs),fp(receipts)];
for(const table of [inputs,receipts]){
 rejects("UPDATE "+table+" SET roll_total=99","55000");
 rejects("DELETE FROM "+table,"55000");
}
rejects("TRUNCATE "+inputs+","+receipts,"55000");assert.deepEqual([fp(inputs),fp(receipts)],immutable);
mark(340,"evidence and derived receipts immutable under ordinary row and truncate trigger paths");
const rpc="c33_get_craft_attempt_research_v1";
const args=(q,c=pc)=>({p_plan_id:q.plan,p_attempt_id:q.attempt,p_character_id:c,p_request_id:randomUUID()});
const ok=async(who,x)=>{const z=await who.rpc(rpc,x);assert.ifError(z.error);assert.ok(z.data);for(const k of ["source_roll_validated","source_dc_validated","materials_validated","catalog_closed","can_submit","can_attempt","can_complete"])assert.equal(z.data[k],false,k);return z.data};
const denied=async(who,x)=>{const z=await who.rpc(rpc,x);assert.ok(z.error||z.data===null)};
sql("NOTIFY pgrst,'reload schema'");
for(const q of [aa,ss,ee,partial,mishap]){
 const req=args(q),out=await ok(actor.who,req);
 assert.equal(out.actor_id,actor.id);assert.equal(out.request_id,req.p_request_id);assert.equal(out.character_id,pc);
 assert.equal(out.plan_id,q.plan);assert.equal(out.attempt_id,q.attempt);assert.equal(out.evidence_id,q.evidence);
 assert.equal(out.identity_id,q.i);assert.equal(out.revision_id,q.v);assert.equal(out.intent_digest,q.digest);assert.equal(out.roll_total,q.roll);assert.equal(out.dc,q.dc);assert.equal(out.result_tier,q.tier);assert.equal(out.state,"current-revision-reference");assert.equal(out.provenance,"synthetic-fixture-input");
 assert.equal(out.receipt_digest,sql("SELECT receipt_digest FROM "+receipts+" WHERE attempt_id="+id(q.attempt)));
}
mark(341,"signed exact attempt read preserves original plan and immutable revision; no latest-attempt selection");
await denied(actor.who,{...args(aa),p_attempt_id:null});await denied(actor.who,{...args(aa),p_attempt_id:ss.attempt});await denied(actor.who,args(aa,sibling));await denied(actor.who,{...args(aa),p_request_id:null});
mark(342,"missing/foreign attempt, different selected PC and missing request denied");
for(const who of [other.who,gm.who,client()])await denied(who,args(aa));
mark(343,"another editor, GM and anonymous cannot read private actor receipt");
assert.equal((await actor.who.auth.getSession()).data.session.access_token,actor.token);
sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+id(pc)+" AND user_id="+id(actor.id));await denied(actor.who,args(aa));
sql("UPDATE public.character_permissions SET can_edit=true WHERE character_id="+id(pc)+" AND user_id="+id(actor.id));
assert.equal((await ok(actor.who,args(aa))).result_tier,aa.tier);
mark(344,"same JWT revocation rechecked before read; restored permission returns original outcome");
sql("DELETE FROM "+knowledge+" WHERE character_id="+id(pc)+" AND identity_id="+id(a.i));await denied(actor.who,args(aa));
sql("INSERT INTO "+knowledge+" VALUES("+id(pc)+","+id(a.i)+",'synthetic-explicit-character-grant')");
sql("DELETE FROM "+active+" WHERE identity_id="+id(a.i));assert.equal((await ok(actor.who,args(aa))).state,"no-active-revision");
sql("INSERT INTO "+active+" VALUES("+id(a.i)+","+id(a.v)+")");
mark(345,"explicit knowledge and active revision remain distinct from historical attempt; no automatic authorization");
for(const table of [inputs,receipts]){
 assert.equal(sql("SELECT has_table_privilege('authenticated','"+table+"','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') OR has_table_privilege('anon','"+table+"','SELECT')"),"f");
}
assert.equal(sql("SELECT has_function_privilege('authenticated','private.c33_attempt_band_research(integer,integer)','EXECUTE')"),"f");
for(const who of [actor.who,gm.who]){const z=await who.schema("private").from("c33_attempt_receipt_research").insert({attempt_id:randomUUID()});assert.ok(z.error)}
mark(346,"no public attempt issuance or direct signed input/receipt writes; derived band helper private");
assert.deepEqual(preserved.map(fp),before);assert.deepEqual([fp(inputs),fp(receipts)],immutable);
assert.equal(sql("SELECT count(*) FROM "+receipts),"5");
mark(347,"original intent, revision, knowledge and legacy archive unchanged; no stock, fee or completion execution");
