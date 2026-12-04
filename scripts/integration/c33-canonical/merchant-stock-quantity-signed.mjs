// Disposable canonical B8 composition. The two old town-fixture sentinels
// are replaced with the accepted canonical 10F/commerce preconditions only.
// The source-pinned B8 function body and ACL are otherwise unchanged.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { executeStockCommand, prepareStockCommand } from "../../../utils/c33MerchantStockCommands.mjs";

const origin = "http://127.0.0.1:54321";
for (const [key, value] of Object.entries({
  CI: "true", GITHUB_ACTIONS: "true", PGHOST: "127.0.0.1", PGPORT: "54322",
  PGDATABASE: "postgres", PGUSER: "postgres", DNDNEXT_TRANCHE10D_URL: origin,
  DNDNEXT_TRANCHE10D_CONFIRM: "DISPOSABLE_10D_PG17_ONLY",
  C33_STOCK_CONFIRM: "AFTER_SIGNED_CANONICAL_COMMERCE_ONLY",
})) assert.equal(process.env[key], value, key);
assert.ok(!process.env.PGSERVICE && !process.env.PGHOSTADDR);
const held = path.resolve(process.argv[2]);
const file = path.join(held, "scripts/integration/c34/candidates/t46_p3_p4b_c2b8_manager_quantity_pg17.sql");
const git = (...args) => execFileSync("git", ["-C", held, ...args], {encoding:"utf8"}).trim();
assert.equal(git("rev-parse","HEAD"), "ce2e0cee3b33fa2c665db96b24189debe0d1947b");
assert.equal(git("hash-object",file), "f99b7f0dc3047b554d6c57fed6614fca7ed3feb8");
const original = readFileSync(file,"utf8");
const oldGuard = "     OR to_regclass('private.test_admins') IS NULL\n     OR to_regprocedure('public.c34_t46_get_town_presence_v1(bigint)') IS NULL";
const canonicalGuard = "     OR to_regprocedure('public.c34_b14_p14_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)') IS NULL\n     OR (SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass) <> 4\n     OR to_regprocedure('public.c34_game_manager_capabilities_research_v1()') IS NULL\n     OR to_regprocedure('public.wallet_get(uuid)') IS NULL";
assert.equal(original.split(oldGuard).length, 2);
const candidate = original.replace(oldGuard, canonicalGuard);
assert.equal(candidate.replace(canonicalGuard, oldGuard), original);
const sql = input => execFileSync("psql", ["-XqAt","-v","ON_ERROR_STOP=1"], {input,encoding:"utf8"}).trim();
const q = value => "'" + String(value).replaceAll("'","''") + "'";
const signature = "public.c34_t46_manage_stock_qty_v1(uuid,text,integer,integer,timestamptz)";
const buyerSignature = "public.buy_from_merchant(uuid,uuid,integer)";
const walletSignature = "public.wallet_get(uuid)";
const fingerprint = name => sql("SELECT md5(pg_get_functiondef(" + q(name) + "::regprocedure))");
assert.match(sql("SHOW server_version;"), /^17\./);
assert.equal(sql("SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass"),"4");
assert.match(sql("SELECT pg_get_functiondef(" + q(buyerSignature) + "::regprocedure)"),/Merchant unavailable/);
assert.match(sql("SELECT pg_get_functiondef(" + q(walletSignature) + "::regprocedure)"),/current_user_can_manage_player_gold_v1/);
const buyerFingerprint = fingerprint(buyerSignature), walletFingerprint = fingerprint(walletSignature);
for (const privilege of ["INSERT","UPDATE","DELETE"]) {
  assert.equal(sql("SELECT has_table_privilege('authenticated','public.character_stock'," + q(privilege) + ")"),"f");
}
// Identify each prerequisite before running the original fail-closed SQL guard.
for (const [label, predicate] of [
  ["Postgres fixture database", "current_database() = 'postgres'"],
  ["PG17", "current_setting('server_version_num')::integer BETWEEN 170000 AND 179999"],
  ["P14 six-argument batch intent", "to_regprocedure('public.c34_b14_p14_dispatch_batch_intent_v1(uuid,uuid[],text,text,text,text)') IS NOT NULL"],
  ["four Inventory policies", "(SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass) = 4"],
  ["T31 role projection", "to_regprocedure('public.c34_game_manager_capabilities_research_v1()') IS NOT NULL"],
  ["wallet getter", "to_regprocedure('public.wallet_get(uuid)') IS NOT NULL"],
  ["guarded buyer", "to_regprocedure('public.buy_from_merchant(uuid,uuid,integer)') IS NOT NULL"],
  ["stock table", "to_regclass('public.character_stock') IS NOT NULL"],
  ["role table", "to_regclass('public.user_profiles') IS NOT NULL"],
  ["fresh B8 installation", "to_regprocedure('public.c34_t46_manage_stock_qty_v1(uuid,text,integer,integer,timestamptz)') IS NULL"],
]) assert.equal(sql("SELECT (" + predicate + ") IS TRUE"), "t", "B8 prerequisite: " + label);
sql("BEGIN;\n"+candidate+"\nCOMMIT;");
const body = original.split("AS $b8$")[1].split("\n$b8$;")[0]+"\n";
assert.equal(sql("SELECT encode(convert_to(prosrc,'UTF8'),'hex') FROM pg_proc WHERE oid="+q(signature)+"::regprocedure"),Buffer.from(body,"utf8").toString("hex"),"B8 function body must be exact");
assert.equal(sql("SELECT has_function_privilege('anon',"+q(signature)+",'EXECUTE')"),"f");
assert.equal(sql("SELECT has_function_privilege('authenticated',"+q(signature)+",'EXECUTE')"),"t");
assert.equal(fingerprint(buyerSignature),buyerFingerprint);
assert.equal(fingerprint(walletSignature),walletFingerprint);
console.log("PASS C33-STOCK-SOURCE pinned B8 body and ACL with canonical-only fixture preflight; original buyer and wallet unchanged");

const api = token => createClient(origin, process.env.DNDNEXT_TRANCHE10D_ANON_KEY, token ?
  {accessToken:async()=>token} : {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const ok = reply => {assert.ifError(reply.error);return reply.data;};
async function actor(label,role,balance=20) {
  const auth = api(), email = "c33-stock-"+randomUUID()+"@example.invalid", password=randomUUID()+"-S8!";
  ok(await auth.auth.signUp({email,password}));
  const {user,session}=ok(await auth.auth.signInWithPassword({email,password}));
  assert.match(user.id,/^[0-9a-f-]{36}$/);
  assert.equal(ok(await auth.auth.getUser(session.access_token)).user.id,user.id);
  sql("INSERT INTO public.user_profiles VALUES ("+q(user.id)+","+q(role)+");"+
      "INSERT INTO public.players(user_id,name) VALUES ("+q(user.id)+","+q(label)+");"+
      "INSERT INTO public.player_wallets(user_id,gp) VALUES ("+q(user.id)+","+balance+");");
  const client=api(session.access_token);
  assert.equal(ok(await client.rpc("wallet_get",{p_user:null})),balance);
  return {id:user.id,client};
}
const admin=await actor("Canonical Stock Admin","admin"),
  gm=await actor("Canonical Stock GM","gm"),
  dm=await actor("Canonical Stock DM","dm"),
  buyer=await actor("Canonical Stock Buyer","player");
const seller=randomUUID(), otherSeller=randomUUID(), npc=randomUUID();
sql("INSERT INTO public.characters(id,name,kind,state,is_hidden,storefront_enabled) VALUES "+
    "("+q(seller)+",'Canonical B8 Moving Seller','merchant','moving',false,true),"+
    "("+q(otherSeller)+",'Canonical B8 Other Seller','merchant','resting',false,true),"+
    "("+q(npc)+",'Canonical B8 Nonmerchant','npc','resting',false,false);");
function seed(owner,name,qty,price=5) {
  const id=randomUUID();
  sql("INSERT INTO public.character_stock(id,character_id,display_name,qty,price_gp,card_payload,updated_at) VALUES ("+
    [q(id),q(owner),q(name),qty,price,q(JSON.stringify({name,item_type:"weapon",item_rarity:"common"})), "clock_timestamp()"].join(",")+");");
  return id;
}
const stock=seed(seller,"Canonical B8 Sword",3), foreignStock=seed(otherSeller,"Unrelated shelf",2);
const npcStock=seed(npc,"Not merchant stock",3), zeroStock=seed(seller,"Zero control",1);
const excludedActors=[admin.id,gm.id,dm.id,buyer.id].map(q).join(",");
const excludedSellers=[seller,otherSeller,npc].map(q).join(",");
const protectedSnapshot=()=>sql("SELECT jsonb_build_array("+
  "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM pg_policies t WHERE tablename='inventory_items'),"+
  "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_sheets t),"+
  "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_backstory_secrets t),"+
  "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.locations t),"+
  "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.inventory_items t WHERE user_id IS NULL OR user_id NOT IN ("+excludedActors+")),"+
  "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.player_wallets t WHERE user_id NOT IN ("+excludedActors+")),"+
  "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.character_stock t WHERE character_id NOT IN ("+excludedSellers+")),"+
  "(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public.characters t))");
const baseline=protectedSnapshot();
const readStock=async (who,id=stock)=>ok(await who.client.from("character_stock").select("*").eq("id",id).single());
const snapshot= id=>sql("SELECT to_jsonb(s)::text FROM public.character_stock s WHERE id="+q(id));
const wallet=who=>Number(sql("SELECT gp FROM public.player_wallets WHERE user_id="+q(who.id)));
const qty=id=>Number(sql("SELECT qty FROM public.character_stock WHERE id="+q(id)));
const current=()=>true;
const call=(who,row,type,value)=>executeStockCommand(who.client,seller,{type,row,value},current);
const invoke=(who,id,mode,value,extra={})=>who.client.rpc("c34_t46_manage_stock_qty_v1",{p_stock_id:id,p_mode:mode,p_value:value,...extra});
const before=await readStock(gm);
// Poll only a signed denial (never a write-capable caller) for schema visibility.
let denied;
for(let attempt=0;attempt<25;attempt++){
  denied=await invoke(buyer,stock,"delta",1);
  if(denied.error?.code!=="PGRST202")break;
  await new Promise(resolve=>setTimeout(resolve,180));
}
assert.equal(denied.error?.code,"42501");
assert.deepEqual(await call(buyer,before,"delta",1),{state:"rejected",code:"42501"});
assert.ok(["PGRST202","42501"].includes((await api().rpc("c34_t46_manage_stock_qty_v1",{p_stock_id:stock,p_mode:"delta",p_value:1})).error?.code));
for(const who of [admin,gm,dm]) {
  const raw=await who.client.from("character_stock").update({qty:999}).eq("id",stock).select("id");
  assert.ok(raw.error||!raw.data?.length);
}
assert.equal(qty(stock),3);
assert.equal((await invoke(gm,npcStock,"delta",1)).error?.code,"42501");
assert.equal(qty(npcStock),3);
assert.equal((await invoke(gm,randomUUID(),"delta",1)).error?.code,"P0002");
assert.equal((await invoke(gm,stock,"set",9)).error?.code,"22023");
assert.equal((await invoke(gm,stock,"delta",-4)).error?.code,"22023");
assert.equal(qty(stock),3);
console.log("PASS C33-STOCK-ACL signed player/anon/nonmerchant/invalid denial, no manager raw PATCH, no stock mutation");

for(const [who,delta,expected] of [[admin,1,4],[gm,2,6],[dm,-1,5]]){
  const row=await readStock(who);
  assert.deepEqual(await call(who,row,"delta",delta),{state:"confirmed",data:expected});
  assert.equal(qty(stock),expected);
}
let row=await readStock(gm);
assert.deepEqual(await call(gm,row,"set",3),{state:"confirmed",data:3});
assert.equal(qty(stock),3);
assert.ok((await readStock(gm)).updated_at!==row.updated_at);
assert.deepEqual(await call(dm,await readStock(dm,zeroStock),"delta",-1),{state:"confirmed",data:0});
assert.equal(qty(zeroStock),0);
assert.ok(snapshot(zeroStock));
console.log("PASS C33-STOCK-MANAGERS genuine admin/gm/dm relative adjustments, absolute CAS and retained zero row");

const stale=await readStock(gm);
const purchase=()=>buyer.client.rpc("buy_from_merchant",{p_merchant_id:seller,p_stock_uuid:stock,p_qty:1});
assert.equal(ok(await purchase()),1);
assert.equal(qty(stock),2);
assert.equal(wallet(buyer),15);
let posts=0;
const counted={rpc:(name,args)=>{posts++;return gm.client.rpc(name,args);}};
assert.deepEqual(await executeStockCommand(counted,seller,{type:"set",row:stale,value:7},current),{state:"rejected",code:"40001"});
assert.equal(posts,1);
assert.equal(qty(stock),2);
assert.equal(wallet(buyer),15);
const fresh=await readStock(gm);
assert.deepEqual(await executeStockCommand(counted,seller,{type:"set",row:fresh,value:3},current),{state:"confirmed",data:3});
assert.equal(posts,2);
assert.equal(qty(stock),3);
assert.equal(wallet(buyer),15);
console.log("PASS C33-STOCK-CONFLICT stale buyer CAS rejected once; explicit fresh signed read then deliberate SET succeeds without duplicate debit");

row=await readStock(gm);
const [delta,purchased]=await Promise.all([call(gm,row,"delta",1),purchase()]);
assert.equal(delta.state,"confirmed");
assert.ok([3,4].includes(delta.data));
assert.equal(ok(purchased),1);
assert.equal(qty(stock),3);
assert.equal(wallet(buyer),10);
const items=ok(await buyer.client.from("inventory_items").select("id,owner_type,owner_id,user_id").eq("user_id",buyer.id).filter("card_payload->>stock_id","eq",stock));
assert.equal(items.length,2);
assert.ok(items.every(item=>item.user_id===buyer.id && item.owner_type==="player"));
console.log("PASS C33-STOCK-CONTENTION independent signed buyer and manager delta both settle; exact final quantity, two debits and two recipient items");

row=await readStock(gm);
const beforeRevoke=snapshot(stock);
sql("UPDATE public.user_profiles SET role='player' WHERE id="+q(gm.id));
assert.deepEqual(await call(gm,row,"delta",1),{state:"rejected",code:"42501"});
assert.equal(snapshot(stock),beforeRevoke);
assert.equal(wallet(buyer),10);
assert.equal(qty(foreignStock),2);
assert.throws(()=>prepareStockCommand(seller,{type:"delta",row:{...row,character_id:otherSeller},value:1}),/foreign/);
assert.equal(protectedSnapshot(),baseline);
assert.equal(fingerprint(buyerSignature),buyerFingerprint);
assert.equal(fingerprint(walletSignature),walletFingerprint);
assert.equal(sql("SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass"),"4");
console.log("PASS C33-STOCK-PRESERVATION same-token demotion denied; unrelated stock, protected rows, four policies and buyer/wallet definitions unchanged");
