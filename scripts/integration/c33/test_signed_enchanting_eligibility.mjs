// Disposable signed Enchanting reference checks. Same local guards as C33TX-348–363.
import {verifyBinding} from "./verify_enchanting_transaction.mjs";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {execFileSync} from "node:child_process";
import {createClient} from "@supabase/supabase-js";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGDATABASE:"postgres",PGUSER:"postgres",DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_ONLY",DNDNEXT_NPC_PROFILE_LOCAL_URL:"http://127.0.0.1:54321"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");assert.ok(env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY);
const psql=["-X","-h","127.0.0.1","-p","54322","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1"];
const sql=q=>execFileSync("psql",[...psql,"-qAt","-c",q],{encoding:"utf8",timeout:30000}).trim();
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const id=x=>{assert.match(x,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);return lit(x)+"::uuid"};

execFileSync("psql",[...psql,"-f","scripts/integration/c33/enchanting_eligibility_pg17.sql"],{timeout:30000});
execFileSync("psql",[...psql,"-f","scripts/integration/c33/enchanting_transaction_pg17.sql"],{timeout:30000});
const client=()=>createClient(env.DNDNEXT_NPC_PROFILE_LOCAL_URL,env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
async function account(){
 const who=client(),email="c33-enchant-"+randomUUID()+"@example.invalid",password="Disposable-"+randomUUID()+"!";
 assert.ifError((await who.auth.signUp({email,password})).error);
 const signed=await who.auth.signInWithPassword({email,password});assert.ifError(signed.error);
 const verified=await who.auth.getUser();assert.ifError(verified.error);assert.equal(verified.data.user.id,signed.data.user.id);
 return {who,id:verified.data.user.id};
}

const [actor,other]=await Promise.all([account(),account()]);
const pc=randomUUID(),sibling=randomUUID();
for(const c of [pc,sibling])sql("INSERT INTO public.characters(id,name,kind,is_hidden,tags) VALUES("+id(c)+",'Synthetic material PC','npc',true,ARRAY['player-character']); INSERT INTO public.character_sheets(character_id,sheet) VALUES("+id(c)+",'{}'::jsonb); INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory) VALUES("+id(c)+","+id(actor.id)+",true,true)");
sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory) VALUES("+id(pc)+","+id(other.id)+",true,true)");
const identities="private.c33_pc_recipe_identity_research",revisions="private.c33_recipe_revision_research",active="private.c33_recipe_active_revision_research",knowledge="private.c33_pc_recipe_knowledge_research",intent="private.c33_craft_intent_research";

const catalog=JSON.parse(readFileSync("public/items/magicvariants.json","utf8")).variants;
const json=value=>lit(JSON.stringify(value))+"::jsonb";
function revision(key) {
  const variant=catalog.find(v=>v.key===key);
  assert.ok(variant);
  const i=randomUUID(),v=randomUUID();
  sql(`insert into ${identities} values(${id(i)},'generated','fixture:enchant','enchanting',${lit("enchant:"+key)});
    insert into ${knowledge} values(${id(pc)},${id(i)},'synthetic-explicit-character-grant');
    insert into ${revisions} values(${id(i)},${id(v)},${json(variant)},'ignored');
    insert into ${active} values(${id(i)},${id(v)})`);
  return {p:"enchanting",i,v};
}
const makeItem=(owner,ownerType,user,qty)=>{
 const item=randomUUID();sql("INSERT INTO public.inventory_items(id,owner_id,owner_type,user_id,item_name,quantity) VALUES("+[id(item),lit(owner),lit(ownerType),id(user),"'Synthetic reference'",qty].join(",")+")");return item;
};

const selection=(item,slot="one",quantity=1)=>({slot_key:slot,inventory_item_id:item,quantity_required:quantity});
const makePlan=(q,materials,baseItem=null)=>{
 const plan=randomUUID();sql("INSERT INTO "+intent+" VALUES("+[id(plan),id(actor.id),id(randomUUID()),id(pc),id(pc),lit(q.p),id(q.i),id(q.v),lit(JSON.stringify(materials))+"::jsonb",baseItem?id(baseItem):"NULL","'ignored'"].join(",")+")");
 return {...q,plan,digest:sql("SELECT intent_digest FROM "+intent+" WHERE plan_id="+id(plan))};
};

const rpc="c33_enchanting_eligibility_research_v1";
async function check(q,slot=null,who=actor.who,character=pc) {
  const request=randomUUID();
  const {data,error}=await who.rpc(rpc,{p_plan_id:q.plan,p_character_id:character,p_request_id:request});
  assert.ifError(error);
  if (!slot) return assert.equal(data,null);
  assert.deepEqual(data,{slot,plan_id:q.plan,request_id:request,intent_digest:q.digest,
    reserved:false,can_submit:false,can_complete:false});
}
const setCard=(item,card)=>sql("update public.inventory_items set card_payload="+json(card)+" where id="+id(item));
const change=(item,assignment)=>sql("update public.inventory_items set "+assignment+" where id="+id(item));
const fingerprint=()=>sql("select md5(jsonb_agg(i order by id)::text) from public.inventory_items i");
for (const [key,slot,tier,kind,rarity] of [
  ["moon_touched","A",1,"weapon","Common"],["zephyr","B",2,"armor","Uncommon"],["sharpness","C",3,"weapon","Rare"]
]) {
  const recipe=revision(key);
  const base=makeItem(pc,"character",actor.id,1),dust=makeItem(pc,"character",actor.id,2);
  const gear={item_type:kind,enhancement_tier:tier,dmgType:slot==="A"?"B":"S"};
  const catalyst={category:"Catalyst",rarity};
  setCard(base,gear);
  setCard(dust,catalyst);
  const keyName="enchant-"+slot.toLowerCase()+"-catalyst";
  const plan=makePlan(recipe,[selection(dust,keyName)],base);
  const before=fingerprint();
  await check(plan,slot);
  await check(plan,null,other.who);
  await check(plan,null,actor.who,sibling);
  await check(makePlan(recipe,[selection(base,keyName)],base));
  await check(makePlan(recipe,[selection(dust,"wrong")],base));
  await check(makePlan(recipe,[selection(dust,keyName,2)],base));
  await check(makePlan(recipe,[selection(dust,keyName),selection(dust,"extra")],base));
  assert.equal(fingerprint(),before);
  setCard(base,{...gear,item_type:"shield"}); await check(plan);
  setCard(base,{...gear,enhancement_tier:tier-1}); await check(plan);
  if(slot==="C"){setCard(base,{...gear,dmgType:"B"});await check(plan);}
  setCard(base,gear);
  setCard(dust,{...catalyst,category:"Ore"});await check(plan);
  setCard(dust,{...catalyst,rarity:slot==="A"?"Mundane":"Common"});await check(plan);
  setCard(dust,catalyst);
  for(const item of [base,dust]){
    // Explicit fixture moves only. No transfer RPC or account-wide fallback.
    change(item,"owner_type='player',owner_id="+lit(actor.id)); await check(plan);
    change(item,"owner_type='npc',owner_id="+lit(pc)); await check(plan);
    change(item,"owner_type='merchant'"); await check(plan);
    change(item,"owner_type='character',owner_id="+lit(sibling)); await check(plan);
    change(item,"owner_id="+lit(pc)+",user_id="+id(other.id)); await check(plan);
    change(item,"user_id="+id(actor.id)+",quantity=0"); await check(plan);
    change(item,"quantity="+(item===base?1:2));
  }
  const grants=" where character_id="+id(pc)+" and user_id="+id(actor.id);
  sql("update public.character_permissions set can_edit=false,can_inventory=false"+grants);
  await check(plan);
  sql("update public.character_permissions set can_edit=true,can_inventory=true"+grants);
  await check(plan,slot);
  assert.equal(fingerprint(),before);
  // A fresh plan is required for the new inventory row. The old reference
  // cannot silently follow a replacement, even on the same account.
  const replacement=makeItem(actor.id,"player",actor.id,1);
  setCard(replacement,gear);
  const next=makePlan(recipe,[selection(dust,keyName)],replacement);
  await check(next);
  change(replacement,"owner_type='character',owner_id="+lit(pc));
  await check(next,slot);
  change(base,"quantity=0");
  await check(plan);
  await check(next,slot);
  await check(next,null,other.who);
  change(replacement,"owner_id="+lit(sibling));
  await check(next);
  change(replacement,"owner_id="+lit(pc));
  await check(next,slot);
  console.log("PASS signed replacement "+slot+" exact crafter, new plan, no account fallback");
  change(base,"quantity=1");
  await check(plan,slot);
  await verifyBinding({sql,id,lit,actor,other,pc,sibling,recipe,slot,gear,catalyst,
    makeItem,makePlan,selection,setCard,change,keyName,grants,active});
  sql("delete from "+active+" where identity_id="+id(recipe.i));
  await check(plan);
  await check(next);
  console.log("PASS signed Enchanting slot "+slot+" ownership, inputs, revocation, stale revision, no inventory changes");
}
