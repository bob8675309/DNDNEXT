// C33TX-348–363: signed immutable intent -> live disposable physical reference read.
 // Prior private C33TX-24–52 remain authoritative only for their local transaction specimens.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {execFileSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_ONLY",DNDNEXT_NPC_PROFILE_LOCAL_URL:"http://127.0.0.1:54321"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");assert.ok(env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY);
const psql=["-X","-h","127.0.0.1","-p","54322","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1"];
const sql=q=>execFileSync("psql",[...psql,"-qAt","-c",q],{encoding:"utf8",timeout:30000}).trim();
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const id=x=>{assert.match(x,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);return lit(x)+"::uuid"};
const mark=(n,s)=>console.log("PASS C33TX-"+n+": "+s);
const pins=[
 ["components/CraftingWorkspace.js","e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba"],
 ["sql/20260617_01_enchanting_completion_v1.sql","80b8d3f9ecb5340aa0cac644d2243db4b7e40e02"],
 ["sql/20260614_01_crafting_virtual_stock_hotfix.sql","84488f0a79b8a1201118977a2ed1f6326eb041b6"],
 ["sql/candidates/20261105_inventory_character_owner_constraint_and_dml_review_v1.sql","4532ddb8db642d0d0ab14646a3e87c034d4134c6"],
 ["scripts/fixtures/p1_3_original_merchant_inventory_extension_pg17.sql","cd2db6a6197fa706c14c42c20ea523daadfb0e73"],
 ["scripts/integration/c33-canonical/inventory-overlay-fixture.sql","b15385c765e4bf9d1ea3d6a8def940ccc7efae84"],
 ["scripts/integration/c33/c33_craft_intent_pg17.sql","c186656afaef7a1dd52d3e59086e18b66ca46d8d"]
].map(([p,sha])=>{const b=readFileSync(p === "components/CraftingWorkspace.js" ? new URL("./original/CraftingWorkspace.js.txt", import.meta.url) : p);assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha,p);return b.toString("utf8")});
assert.ok(pins[0].includes("quantity_required: selected?.existing_work || isAdminVirtual ? 0 : 1")&&pins[1].includes("if v_material_id = v_base.id then")&&pins[1].includes("v_material->>'quantity_required'")&&pins[2].includes("is_admin_virtual")&&pins[4].includes("quantity integer NOT NULL DEFAULT 1"));
mark(348,"seven exact original/source fixture pins; legacy quantity_required, physical/base and virtual paths distinguished");
execFileSync("psql",[...psql,"-f","scripts/integration/c33/c33_craft_material_availability_pg17.sql"],{encoding:"utf8",timeout:30000});
const client=()=>createClient(env.DNDNEXT_NPC_PROFILE_LOCAL_URL,env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email="c33-material-"+randomUUID()+"@example.invalid",password="Disposable-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);assert.equal(verified.data.user.id,signed.data.user.id);
 return {who,id:verified.data.user.id,token:signed.data.session.access_token};
}
const [actor,other,gm]=await Promise.all(Array.from({length:3},()=>account()));
sql("INSERT INTO public.user_profiles(id,role) VALUES("+id(gm.id)+",'gm')");
const pc=randomUUID(),sibling=randomUUID();
for(const c of [pc,sibling])sql("INSERT INTO public.characters(id,name,kind,is_hidden,tags) VALUES("+id(c)+",'Synthetic material PC','npc',true,ARRAY['player-character']); INSERT INTO public.character_sheets(character_id,sheet) VALUES("+id(c)+",'{}'::jsonb); INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory) VALUES("+id(c)+","+id(actor.id)+",true,true)");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory) VALUES("+id(pc)+","+id(other.id)+",true,true)");
const identities="private.c33_pc_recipe_identity_research",revisions="private.c33_recipe_revision_research",active="private.c33_recipe_active_revision_research",knowledge="private.c33_pc_recipe_knowledge_research",intent="private.c33_craft_intent_research";
const records=["alchemy","smithing","enchanting"].map(p=>{
 const key=sql("SELECT canonical_key FROM private.c33_recipe_reference_catalog WHERE profession="+lit(p)+" AND classification='generated-reference' ORDER BY canonical_key LIMIT 1");
 const i=randomUUID(),v=randomUUID();
 sql("INSERT INTO "+identities+" VALUES("+id(i)+",'generated','fixture:material-source',"+lit(p)+","+lit(key)+"); INSERT INTO "+knowledge+" VALUES("+id(pc)+","+id(i)+",'synthetic-explicit-character-grant'); INSERT INTO "+revisions+" VALUES("+id(i)+","+id(v)+",'{}'::jsonb,'ignored'); INSERT INTO "+active+" VALUES("+id(i)+","+id(v)+")");
 return {p,i,v};
});
const [a,s,e]=records;
const makeItem=(owner,ownerType,user,qty)=>{
 const item=randomUUID();sql("INSERT INTO public.inventory_items(id,owner_id,owner_type,user_id,item_name,quantity) VALUES("+[id(item),lit(owner),lit(ownerType),id(user),"'Synthetic reference'",qty].join(",")+")");return item;
};
const owned=makeItem(pc,"character",actor.id,3),base=makeItem(pc,"character",actor.id,1),foreign=makeItem(sibling,"character",actor.id,99),accountItem=makeItem(actor.id,"player",actor.id,99),wrongAccount=makeItem(pc,"character",other.id,99),npcItem=makeItem(pc,"npc",actor.id,99),absent=randomUUID();
const selection=(item,slot="one",quantity=1)=>({slot_key:slot,inventory_item_id:item,quantity_required:quantity});
const makePlan=(q,materials,baseItem=null)=>{
 const plan=randomUUID();sql("INSERT INTO "+intent+" VALUES("+[id(plan),id(actor.id),id(randomUUID()),id(pc),id(pc),lit(q.p),id(q.i),id(q.v),lit(JSON.stringify(materials))+"::jsonb",baseItem?id(baseItem):"NULL","'ignored'"].join(",")+")");
 return {...q,plan,digest:sql("SELECT intent_digest FROM "+intent+" WHERE plan_id="+id(plan))};
};
const exact=makePlan(a,[selection(owned,"one",1),selection(owned,"two",2)]),over=makePlan(a,[selection(owned,"one",2),selection(owned,"two",2)]),smith=makePlan(s,[selection(owned)],base),enchant=makePlan(e,[selection(owned)],base);
const rpc="c33_get_craft_material_availability_research_v1";
const args=(q,c=pc)=>({p_plan_id:q.plan,p_character_id:c,p_request_id:randomUUID()});
const ok=async(who,q,state)=>{
 const req=args(q),z=await who.rpc(rpc,req);assert.ifError(z.error);assert.ok(z.data);
 const out=z.data;assert.equal(out.actor_id,actor.id);assert.equal(out.character_id,pc);assert.equal(out.request_id,req.p_request_id);assert.equal(out.plan_id,q.plan);assert.equal(out.intent_digest,q.digest);
 assert.equal(out.state,state);assert.equal(out.physical_reference_matched,state==="physical-reference-matched");
 for(const k of ["materials_validated","slot_eligibility_validated","base_eligibility_validated","reserved","catalog_closed","can_submit","can_attempt","can_complete"])assert.equal(out[k],false,k);
 assert.deepEqual(Object.keys(out).sort(),["actor_id","character_id","request_id","plan_id","intent_digest","state","physical_reference_matched","materials_validated","slot_eligibility_validated","base_eligibility_validated","reserved","catalog_closed","can_submit","can_attempt","can_complete"].sort());
 return out;
};
const denied=async(who,q)=>{const z=await who.rpc(rpc,q);assert.ok(z.error||z.data===null)};
sql("NOTIFY pgrst,'reload schema'");
await ok(actor.who,exact,"physical-reference-matched");mark(349,"distinct slots may reference one character-owned stack when aggregate quantity is available");
await ok(actor.who,over,"physical-reference-unavailable");mark(350,"aggregate required quantity exceeds stack despite individually sufficient selections");
await ok(actor.who,smith,"physical-reference-matched");await ok(actor.who,enchant,"physical-reference-matched");mark(351,"signed Smithing/Enchanting base reference and Alchemy share physical read only, no rule or eligibility claim");
for(const item of [foreign,accountItem,wrongAccount,npcItem,absent])await ok(actor.who,makePlan(a,[selection(item)]),"physical-reference-unavailable");
mark(352,"sibling PC, legacy account/NPC, different account and absent item cannot satisfy exact canonical owner binding; same opaque state");
for(const item of [foreign,accountItem,absent])await ok(actor.who,makePlan(e,[selection(owned)],item),"physical-reference-unavailable");
mark(353,"foreign or absent base reference fails without disclosure");
await ok(actor.who,makePlan(e,[selection(owned)],owned),"base-catalyst-overlap");mark(354,"base cannot also be a selected catalyst, preserving original Enchanting exclusion");
for(const invalid of [selection(owned,"one",0),selection(owned,"one",-1),selection(owned,"one",1.5),selection(owned,"one","1"),selection("catalog-virtual"),{...selection(owned),is_admin_virtual:true},{...selection(owned),existing_work:true},{slot_key:"one",inventory_item_id:owned,quantity:1},null])await ok(actor.who,makePlan(a,[invalid]),"invalid-physical-intent");
mark(355,"missing, malformed, nonpositive, virtual and existing-work selections held rather than coerced or consumed");
await ok(actor.who,makePlan(a,[selection(owned,"same"),selection(owned," same ")]),"invalid-physical-intent");
await ok(actor.who,makePlan(a,[]),"no-physical-intent");mark(356,"duplicate slot and empty physical request held; no claim that all required slots are filled");
sql("UPDATE public.inventory_items SET quantity=2 WHERE id="+id(owned));await ok(actor.who,exact,"physical-reference-unavailable");
sql("UPDATE public.inventory_items SET quantity=3 WHERE id="+id(owned));await ok(actor.who,exact,"physical-reference-matched");mark(357,"current stock change reflected on same intent; availability is not a reservation");
await denied(other.who,args(exact));await denied(gm.who,args(exact));await denied(client(),args(exact));await denied(actor.who,args(exact,sibling));
mark(358,"nonrequester editor, GM, anonymous and other selected PC denied");
assert.equal((await actor.who.auth.getSession()).data.session.access_token,actor.token);
sql("UPDATE public.character_permissions SET can_inventory=false WHERE character_id="+id(pc)+" AND user_id="+id(actor.id));await ok(actor.who,exact,"physical-reference-matched");
sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+id(pc)+" AND user_id="+id(actor.id));await denied(actor.who,args(exact));
mark(359,"original inventory authority includes can_edit; both grants revoked deny same JWT without inventing stricter role semantics");
sql("UPDATE public.character_permissions SET can_inventory=true WHERE character_id="+id(pc)+" AND user_id="+id(actor.id));await denied(actor.who,args(exact));
sql("UPDATE public.character_permissions SET can_edit=true WHERE character_id="+id(pc)+" AND user_id="+id(actor.id));await ok(actor.who,exact,"physical-reference-matched");mark(360,"inventory-only does not confer original requester intent edit grant; restoring edit recovers read");
sql("DELETE FROM "+active+" WHERE identity_id="+id(a.i));await ok(actor.who,exact,"revision-review-held");
sql("INSERT INTO "+active+" VALUES("+id(a.i)+","+id(a.v)+")");mark(361,"inactive revision blocks physical-reference acceptance");
assert.equal(sql("SELECT has_table_privilege('authenticated','public.inventory_items','UPDATE,INSERT,DELETE')"),"f");
const fp=t=>sql("SELECT md5(coalesce(string_agg(row_to_json(x)::text,'|' ORDER BY row_to_json(x)::text),'')) FROM "+t+" x");
const tables=["public.inventory_items","public.player_wallets","public.character_stock",intent,knowledge,revisions,"private.c33_attempt_receipt_research","private.c33_legacy_purchase_probe","public.npc_known_recipes"];
const before=tables.map(fp);
await ok(actor.who,exact,"physical-reference-matched");await ok(actor.who,over,"physical-reference-unavailable");await denied(other.who,args(exact));
assert.deepEqual(tables.map(fp),before);mark(362,"signed read successes and denials mutate no inventory, wallet, stock, intent, attempts, revisions or legacy records");
assert.equal(sql("SELECT count(*) FROM public.inventory_items WHERE id="+id(owned)+" AND quantity=3"),"1");mark(363,"physical reference matched only; no material eligibility, fee, reservation, consumption or completion authority");
