// Canonical B10 manual stock subset, disposable only. Reroll and bulk are
// separately held: do not claim full B8/B9/B10 co-residency. The old B9
// fixture sentinel is replaced with canonical buyer/wallet/Stage4 checks.
// Exact original B10 function body and ACL are installed without alteration.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { executeStockCommand } from "../../../utils/c33MerchantStockCommands.mjs";

const origin="http://127.0.0.1:54321";
for(const [key,value] of Object.entries({
  CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",PGDATABASE:"postgres",
  DNDNEXT_TRANCHE10D_URL:origin,DNDNEXT_TRANCHE10D_CONFIRM:"DISPOSABLE_10D_PG17_ONLY",
  C33_MANUAL_STOCK_CONFIRM:"AFTER_SIGNED_CANONICAL_B8_ONLY",
})) assert.equal(process.env[key],value,key);
assert.ok(!process.env.PGSERVICE&&!process.env.PGHOSTADDR);
const held=path.resolve(process.argv[2]);
const file=path.join(held,"scripts/integration/c34/candidates/t46_p3_p4b_c2b10_manual_stock_pg17.sql");
const git=(...args)=>execFileSync("git",["-C",held,...args],{encoding:"utf8"}).trim();
assert.equal(git("rev-parse","HEAD"),"ce2e0cee3b33fa2c665db96b24189debe0d1947b");
assert.equal(git("hash-object",file),"68475518e8aa870c4ef0d7415c7716b36c84bedb");
const original=readFileSync(file,"utf8");
const prior="    OR to_regprocedure('public.reroll_merchant_inventory_v2(uuid,text,integer)') IS NULL";
const replacement="    OR to_regprocedure('public.buy_from_merchant(uuid,uuid,integer)') IS NULL\n    OR to_regprocedure('public.wallet_get(uuid)') IS NULL\n    OR to_regprocedure('public.c34_b14_p14_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)') IS NULL\n    OR (SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass) <> 4";
assert.equal(original.split(prior).length,2);
const candidate=original.replace(prior,replacement);
assert.equal(candidate.replace(replacement,prior),original);
const sql=input=>execFileSync("psql",["-XqAt","-v","ON_ERROR_STOP=1"],{input,encoding:"utf8",timeout:60000}).trim();
const q=value=>"'"+String(value).replaceAll("'","''")+"'";
const sig="public.c34_t46_manage_merchant_stock_v1(uuid,text,uuid,jsonb,text,numeric,integer,jsonb)";
const preservedFunctions=["public.buy_from_merchant(uuid,uuid,integer)","public.wallet_get(uuid)","public.c34_t46_manage_stock_qty_v1(uuid,text,integer,integer,timestamptz)"];
const fingerprints=()=>preservedFunctions.map(s=>sql("SELECT md5(pg_get_functiondef("+q(s)+"::regprocedure))"));
for(const [label,predicate] of [
 ["PG17","current_setting('server_version_num')::integer BETWEEN 170000 AND 179999"],
 ["fixture database","current_database()='postgres'"],
 ["B8 installed","to_regprocedure("+q(preservedFunctions[2])+") IS NOT NULL"],
 ["B2 guard","pg_get_functiondef("+q(preservedFunctions[0])+"::regprocedure) LIKE '%Merchant unavailable%'"],
 ["T29 wallet","pg_get_functiondef("+q(preservedFunctions[1])+"::regprocedure) LIKE '%current_user_can_manage_player_gold_v1%'"],
 ["P14 dispatcher","to_regprocedure('public.c34_b14_p14_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)') IS NOT NULL"],
 ["Stage4","(SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass)=4"],
 ["fresh B10","to_regprocedure("+q(sig)+") IS NULL"],
 ["reroll explicitly held","to_regprocedure('public.reroll_merchant_inventory_v2(uuid,text,integer)') IS NULL"],
]) assert.equal(sql("SELECT ("+predicate+") IS TRUE"),"t","B10 prerequisite: "+label);
const initialFingerprints=fingerprints();
for(const privilege of ["INSERT","UPDATE","DELETE"])assert.equal(sql("SELECT has_table_privilege('authenticated','public.character_stock',"+q(privilege)+")"),"f");
// Original merchant fixture uses a database-generated UUID; the older
// Forge-only fixture used explicitly assigned IDs. Restore only the omitted
// default in scratch, atomically with B10, without changing existing rows.
const stockFixture=path.join(held,"scripts/fixtures/p1_3_original_merchant_inventory_extension_pg17.sql");
assert.equal(git("hash-object",stockFixture),"cd2db6a6197fa706c14c42c20ea523daadfb0e73");
assert.match(readFileSync(stockFixture,"utf8"),/CREATE TABLE public\.character_stock\(\s*id uuid PRIMARY KEY DEFAULT gen_random_uuid\(\),/);
const defaultExpr="SELECT coalesce((SELECT pg_get_expr(d.adbin,d.adrelid) FROM pg_attrdef d JOIN pg_attribute a ON a.attrelid=d.adrelid AND a.attnum=d.adnum WHERE d.adrelid='public.character_stock'::regclass AND a.attname='id'),'')";
assert.equal(sql("SELECT count(*) FROM pg_attribute WHERE attrelid='public.character_stock'::regclass AND attname='id' AND atttypid='uuid'::regtype AND attnotnull AND NOT attisdropped"),"1");
const previousDefault=sql(defaultExpr);
assert.ok(["","gen_random_uuid()","pg_catalog.gen_random_uuid()"].includes(previousDefault),"Unexpected stock UUID default; refuse replacement");
const stockBefore=sql("SELECT md5(coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.id),'[]'::jsonb)::text) FROM public.character_stock s");
const defaultDDL=previousDefault===""?"ALTER TABLE public.character_stock ALTER COLUMN id SET DEFAULT pg_catalog.gen_random_uuid();":"";
sql("BEGIN;\n"+defaultDDL+"\n"+candidate+"\nCOMMIT;");
assert.ok(["gen_random_uuid()","pg_catalog.gen_random_uuid()"].includes(sql(defaultExpr)));
assert.equal(sql("SELECT md5(coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.id),'[]'::jsonb)::text) FROM public.character_stock s"),stockBefore);
for(const privilege of ["INSERT","UPDATE","DELETE"])assert.equal(sql("SELECT has_table_privilege('authenticated','public.character_stock',"+q(privilege)+")"),"f");
console.log("PASS C33-MANUAL-UUID source-pinned scratch UUID default, existing stock rows and direct DML denial unchanged");
const body=original.split("AS $b10$")[1].split("\n$b10$;")[0]+"\n";
assert.equal(sql("SELECT encode(convert_to(prosrc,'UTF8'),'hex') FROM pg_proc WHERE oid="+q(sig)+"::regprocedure"),Buffer.from(body,"utf8").toString("hex"));
assert.equal(sql("SELECT has_function_privilege('anon',"+q(sig)+",'EXECUTE')"),"f");
assert.equal(sql("SELECT has_function_privilege('authenticated',"+q(sig)+",'EXECUTE')"),"t");
assert.deepEqual(fingerprints(),initialFingerprints);
console.log("PASS C33-MANUAL-SOURCE exact original B10 body and ACL, canonical B8/B2/T29 retained, reroll not installed");

const api=token=>createClient(origin,process.env.DNDNEXT_TRANCHE10D_ANON_KEY,token?{accessToken:async()=>token}:{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const ok=reply=>{assert.ifError(reply.error);return reply.data;};
async function actor(label,role){
 const auth=api(),email="c33-manual-"+randomUUID()+"@example.invalid",password=randomUUID()+"-M7!";
 ok(await auth.auth.signUp({email,password}));
 const {user,session}=ok(await auth.auth.signInWithPassword({email,password}));
 assert.equal(ok(await auth.auth.getUser(session.access_token)).user.id,user.id);
 sql("INSERT INTO public.user_profiles VALUES ("+q(user.id)+","+q(role)+");"+
 "INSERT INTO public.players(user_id,name) VALUES ("+q(user.id)+","+q(label)+");"+
 "INSERT INTO public.player_wallets(user_id,gp) VALUES ("+q(user.id)+",30);");
 const client=api(session.access_token);
 assert.equal(ok(await client.rpc("wallet_get",{p_user:null})),30);
 return {id:user.id,client};
}
const admin=await actor("B10 Admin","admin"),gm=await actor("B10 GM","gm"),dm=await actor("B10 DM","dm"),buyer=await actor("B10 Buyer","player");
const seller=randomUUID(),other=randomUUID(),npc=randomUUID();
sql("INSERT INTO public.characters(id,name,kind,state,is_hidden,storefront_enabled) VALUES "+
 "("+q(seller)+",'B10 moving merchant','merchant','moving',false,true),"+
 "("+q(other)+",'B10 other merchant','merchant','resting',false,true),"+
 "("+q(npc)+",'B10 nonmerchant','npc','resting',false,false);");
const excludedActors=[admin.id,gm.id,dm.id,buyer.id].map(q).join(",");
const excludedSellers=[seller,other,npc].map(q).join(",");
const stable=()=>sql("SELECT jsonb_build_array("+
 "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM pg_policies t WHERE tablename='inventory_items'),"+
 "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_sheets t),"+
 "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_backstory_secrets t),"+
 "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.locations t),"+
 "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.inventory_items t WHERE user_id IS NULL OR user_id NOT IN ("+excludedActors+")),"+
 "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.player_wallets t WHERE user_id NOT IN ("+excludedActors+")),"+
 "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_stock t WHERE character_id NOT IN ("+excludedSellers+")),"+
 "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.characters t))");
const baseline=stable();
const rpc="c34_t46_manage_merchant_stock_v1";
const invoke=(who,args)=>who.client.rpc(rpc,args);
const current=()=>true;
const command=(who,merchant,intent)=>executeStockCommand(who.client,merchant,intent,current);
const addIntent=(name,qty=3,price=5)=>({type:"add",name,qty,price,payload:{name,item_type:"weapon",item_rarity:"common",item_id:"c33-manual-"+name}});
const addArgs=(merchant,name,qty=3,price=5)=>({p_merchant_id:merchant,p_action:"add",p_display_name:name,p_qty:qty,p_price_gp:price,p_payload:{}});
const row=async(who,id)=>ok(await who.client.from("character_stock").select("*").eq("id",id).single());
const shelf=async(who,merchant)=>ok(await who.client.from("character_stock").select("*").eq("character_id",merchant).order("id"));
const serverShelf=merchant=>sql("SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.id),'[]'::jsonb)::text FROM public.character_stock s WHERE character_id="+q(merchant));
const quantity=id=>sql("SELECT coalesce((SELECT qty::text FROM public.character_stock WHERE id="+q(id)+"),'gone')");
const wallet=()=>Number(sql("SELECT gp FROM public.player_wallets WHERE user_id="+q(buyer.id)));
const purchase=(merchant,id)=>buyer.client.rpc("buy_from_merchant",{p_merchant_id:merchant,p_stock_uuid:id,p_qty:1});
const expectDenied=(reply,code)=>assert.equal(reply.error?.code,code,reply.error?.message);
let denied;
for(let i=0;i<25;i++){
 denied=await invoke(buyer,addArgs(seller,"Denied"));
 if(denied.error?.code!=="PGRST202")break;
 await new Promise(resolve=>setTimeout(resolve,180));
}
expectDenied(denied,"42501");
assert.ok(["42501","PGRST202"].includes((await api().rpc(rpc,addArgs(seller,"Anon"))).error?.code));
const add=async(who,merchant,name,qty=3,price=5)=>{
 const result=await command(who,merchant,addIntent(name,qty,price));
 assert.equal(result.state,"confirmed",JSON.stringify(result));
 const stock=await row(who,result.data.id);
 assert.equal(stock.character_id,merchant);assert.equal(stock.qty,qty);
 assert.equal(Number(stock.price_gp),price);assert.equal(stock.display_name,name);
 return stock;
};
const first=await add(admin,seller,"Manual A"),second=await add(gm,other,"Manual B"),spare=await add(dm,seller,"Manual C",1,0);
for(const intent of [addIntent("Forbidden"),{type:"remove",row:first},{type:"dump",rows:await shelf(buyer,seller)}])
 assert.deepEqual(await command(buyer,seller,intent),{state:"rejected",code:"42501"});
for(const who of [admin,gm,dm,buyer]){
 for(const query of [
  who.client.from("character_stock").update({qty:999}).eq("id",first.id).select("id"),
  who.client.from("character_stock").delete().eq("id",first.id).select("id"),
  who.client.from("character_stock").insert({id:randomUUID(),character_id:seller,display_name:"Raw forbidden",qty:1,price_gp:1,card_payload:{}}).select("id")
 ]){const result=await query;assert.ok(result.error||!result.data?.length);}
}
assert.equal(quantity(first.id),"3");
assert.equal((await shelf(admin,seller)).length,2);
for(const args of [addArgs(seller,"bad",-1,5),addArgs(seller,"bad",1,-1),addArgs(seller,"",1,5),
 {p_merchant_id:seller,p_action:"remove",p_stock_id:first.id},{p_merchant_id:seller,p_action:"dump"},
 {p_merchant_id:seller,p_action:"rename"}])expectDenied(await invoke(gm,args),"22023");
expectDenied(await invoke(admin,addArgs(npc,"NPC")),"42501");
expectDenied(await invoke(gm,{p_merchant_id:other,p_action:"remove",p_stock_id:first.id,p_expected:first}),"P0002");
console.log("PASS C33-MANUAL-ACL genuine manager adds; player/anon/foreign seller/invalid requests and raw DML denied");

const frozen=await row(gm,first.id);
// Controlled privileged legacy-writer probe, only in this isolated fixture.
sql("UPDATE public.character_stock SET price_gp=price_gp+1,card_payload=card_payload||'{\"manual_probe\":true}'::jsonb WHERE id="+q(first.id));
const changed=await row(gm,first.id);
assert.equal(changed.qty,frozen.qty);assert.equal(changed.updated_at,frozen.updated_at);
assert.deepEqual(await command(gm,seller,{type:"remove",row:frozen}),{state:"rejected",code:"40001"});
assert.equal(quantity(first.id),"3");
sql("UPDATE public.character_stock SET price_gp=price_gp-1,card_payload=card_payload-'manual_probe' WHERE id="+q(first.id));
console.log("PASS C33-MANUAL-FULLROW price/payload drift invalidates complete row CAS even when revision and quantity unchanged");

const old=await row(gm,first.id);
assert.equal(ok(await purchase(seller,first.id)),1);
assert.equal(wallet(),25);assert.equal(quantity(first.id),"2");
let posts=0;
const counted={rpc:(name,args)=>{posts++;return gm.client.rpc(name,args);}};
assert.deepEqual(await executeStockCommand(counted,seller,{type:"remove",row:old},current),{state:"rejected",code:"40001"});
assert.equal(posts,1);
assert.deepEqual(await executeStockCommand(counted,seller,{type:"remove",row:await row(gm,first.id)},current),
 {state:"confirmed",data:{action:"remove",id:first.id,deleted:1}});
assert.equal(posts,2);assert.equal(quantity(first.id),"gone");assert.equal(wallet(),25);
assert.deepEqual(await command(gm,seller,{type:"remove",row:old}),{state:"rejected",code:"P0002"});
console.log("PASS C33-MANUAL-REMOVE stale buyer snapshot rejects once; deliberate fresh remove affects exactly one UUID");

const oldShelf=await shelf(dm,other);
assert.equal(ok(await purchase(other,second.id)),1);
assert.equal(wallet(),20);
assert.deepEqual(await command(dm,other,{type:"dump",rows:oldShelf}),{state:"rejected",code:"40001"});
assert.deepEqual(await command(dm,other,{type:"dump",rows:[]}),{state:"rejected",code:"40001"});
assert.equal(quantity(second.id),"2");
assert.deepEqual(await command(dm,other,{type:"dump",rows:await shelf(dm,other)}),{state:"confirmed",data:{action:"dump",deleted:1}});
assert.equal(serverShelf(other),"[]");assert.equal(quantity(spare.id),"1");
assert.equal(wallet(),20);
console.log("PASS C33-MANUAL-DUMP stale and incomplete shelf denied; fresh complete dump merchant-scoped");

const raceStock=await add(admin,other,"Race item",2,5);
const raceSnapshot=await shelf(admin,other);
const [dump,buy]=await Promise.all([command(admin,other,{type:"dump",rows:raceSnapshot}),purchase(other,raceStock.id)]);
if(dump.state==="confirmed"){
 assert.equal(dump.data.deleted,1);expectDenied(buy,"P0001");assert.match(buy.error.message,/Stock not found/i);
 assert.equal(serverShelf(other),"[]");assert.equal(wallet(),20);
}else{
 assert.deepEqual(dump,{state:"rejected",code:"40001"});assert.equal(ok(buy),1);
 assert.equal(quantity(raceStock.id),"1");assert.equal(wallet(),15);
}
const items=ok(await buyer.client.from("inventory_items").select("id,owner_type,user_id,card_payload").eq("user_id",buyer.id));
const receipts=items.filter(item=>[first.id,second.id,raceStock.id].includes(item.card_payload?.stock_id));
assert.equal(receipts.length,dump.state==="confirmed"?2:3);
assert.ok(receipts.every(item=>item.user_id===buyer.id&&item.owner_type==="player"));
console.log("PASS C33-MANUAL-RACE concurrent buyer/dump yields exactly one valid ordering, matching debit and independently signed receipt");

const before=serverShelf(seller);
sql("UPDATE public.user_profiles SET role='player' WHERE id="+q(gm.id));
assert.deepEqual(await command(gm,seller,addIntent("Revoked")),{state:"rejected",code:"42501"});
assert.deepEqual(await command(gm,seller,{type:"remove",row:await row(gm,spare.id)}),{state:"rejected",code:"42501"});
assert.equal(serverShelf(seller),before);
assert.equal(stable(),baseline);
assert.deepEqual(fingerprints(),initialFingerprints);
for(const privilege of ["INSERT","UPDATE","DELETE"])assert.equal(sql("SELECT has_table_privilege('authenticated','public.character_stock',"+q(privilege)+")"),"f");
assert.equal(sql("SELECT to_regprocedure('public.reroll_merchant_inventory_v2(uuid,text,integer)') IS NULL"),"t");
console.log("PASS C33-MANUAL-PRESERVATION same-token demotion, protected data and original authorities retained; reroll still held");
