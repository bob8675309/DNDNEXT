// Disposable commerce-only composition. All purchases use the installed guarded RPC.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import path from "node:path";

export async function verifyMerchantP20({sql,q,ok,buy,stock,wallet,qty,buyer,other,poor,
  rival,seller,second,hidden,hiddenItem,disabled,closedItem,mounted}) {
  const env=process.env;
  assert.equal(env.C34_P20A_SIGNED_CONFIRM,"P20A_EARNED_RECEIPT_DISPOSABLE_PG17_ONLY");
  assert.equal(env.PGUSER,"postgres");
  assert.ok(!env.PGSERVICE && !env.PGHOSTADDR);
  const gate=path.join(env.INVENTORY_HELD,"scripts/integration/c34/candidates",
    "t46_p3_p4b_c2b14_p20a_disposable_earned_receipt_gate_pg17.sql");
  assert.equal(execFileSync("git",["hash-object",gate],{encoding:"utf8"}).trim(),
    "0e70e5271b16bf573103f0e71ece1f0e7383768c");
  const ledger="private.c34_b14_p20a_earned_item_receipts";
  const policy="c34_b14_p20a_temporary_signed_insert_gate";
  const policies=()=>JSON.parse(sql(`SELECT jsonb_agg(to_jsonb(p) ORDER BY policyname)
    FROM pg_policies p WHERE schemaname='public' AND tablename='inventory_items'`));
  const original=policies();
  assert.equal(original.length,4);
  const catalogue=()=>sql(`SELECT jsonb_build_array(
    (SELECT jsonb_agg(to_jsonb(p) ORDER BY oid) FROM pg_proc p
      WHERE pronamespace IN ('public'::regnamespace,'private'::regnamespace)),
    (SELECT jsonb_agg(to_jsonb(t) ORDER BY oid) FROM pg_trigger t WHERE NOT tgisinternal))`);
  const functions=catalogue();
  const state=()=>sql("SELECT jsonb_build_array("+[
    "player_wallets","character_stock","inventory_items","player_recipes","user_profiles","characters"
  ].map(table=>"(SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM public."+table+" t)").join(",")+")");
  const baseline=state();
  const initialItems=Number(sql("SELECT count(*) FROM public.inventory_items"));
  const who=[buyer,other,rival].map(a=>q(a.id)).join(",");
  const wallets=sql("SELECT jsonb_agg(to_jsonb(w)) FROM public.player_wallets w WHERE user_id IN ("+who+")");
  assert.equal(JSON.parse(wallets).length,3);
  assert.equal(sql("SELECT role FROM public.user_profiles WHERE id="+q(buyer.id)),"player");
  assert.deepEqual([wallet(buyer),wallet(other),wallet(rival)],[30,-1,2]);
  const recipe=randomUUID(), ids=[];
  function offer(name,units,price,unlock) {
    const id=stock(seller,name,units,price,unlock);
    ids.push(id);
    return id;
  }
  const noReceipt=()=>assert.equal(sql("SELECT count(*) FROM "+ledger),"0");
  const deliveries=id=>JSON.parse(sql("SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY id),'[]') "+
    "FROM public.inventory_items i WHERE card_payload->>'stock_id'="+q(id)));
  async function checkGoods(actor,stranger,id,name,price,count) {
    const saved=deliveries(id);
    assert.equal(saved.length,count);
    assert.equal(new Set(saved.map(row=>row.id)).size,count);
    const read=async a=>ok(await a.client.from("inventory_items").select("*")
      .in("id",saved.map(row=>row.id)).order("id"));
    assert.deepEqual(await read(actor),saved);
    assert.deepEqual(await read(stranger),[]);
    for(const row of saved) {
      assert.deepEqual([row.user_id,row.owner_type,row.owner_id,row.item_id,row.item_name,
        row.item_type,row.item_rarity,row.is_equipped],[actor.id,"player",actor.id,id,name,"weapon","common",false]);
      const expected={name,item_type:"weapon",item_rarity:"common",purchase_qty:1,
        purchase_price_gp:price,purchase_total_gp:price,merchant_id:seller,stock_id:id};
      for(const [key,value] of Object.entries(expected)) assert.equal(row.card_payload[key],value,key);
    }
    noReceipt();
  }
  async function denied(request,code,message) {
    const before=state();
    const {error}=await request;
    assert.equal(error?.code,code,message);
    if(message) assert.equal(error.message,message);
    assert.equal(state(),before,"failed settlement changed fixture state");
    noReceipt();
  }
  sql(readFileSync(gate,"utf8"));
  try {
    const active=policies();
    assert.deepEqual(active.filter(p=>p.policyname!==policy),original);
    const added=active.find(p=>p.policyname===policy);
    assert.deepEqual([added.permissive,added.cmd,added.roles],["RESTRICTIVE","INSERT",["authenticated"]]);
    assert.match(added.with_check,/c34_b14_p16_is_item_grant_manager_v1/);
    function guarded() {
      assert.deepEqual(policies(),active);
      assert.equal(sql(`SELECT count(*) FROM pg_trigger WHERE tgrelid='public.inventory_items'::regclass
        AND tgenabled IN ('O','A') AND tgname IN ('c34_b14_p16_guard_direct_inventory_dml',
        'c34_b14_p18_guard_direct_character_item_creation')`),"2");
      noReceipt();
    }
    guarded();
    const name="P20 Market Sword", goods=offer(name,6,3);
    const book=offer("Recipe: P20 Brew",2,4,recipe);
    const last=offer("P20 Last Sword",1,1);
    const direct=()=>buyer.client.from("inventory_items").insert({id:randomUUID(),owner_type:"player",
      owner_id:buyer.id,user_id:buyer.id,item_id:goods,item_name:name,item_type:"weapon",
      item_rarity:"common",quantity:1,is_equipped:false,card_payload:{stock_id:goods,merchant_id:seller}});
    await denied(direct(),"42501");
    await denied(buy(buyer,hidden,hiddenItem),"42501","Merchant unavailable");
    await denied(buy(buyer,disabled,closedItem),"42501","Merchant unavailable");
    await denied(buy(buyer,second,goods),"P0001","Stock not found");
    await denied(buy(poor,seller,goods),"P0001","Insufficient funds");
    await denied(buy(buyer,seller,goods,7),"P0001","Not enough stock");
    console.log("PASS C33-COMMERCE-P20-DENY restrictive INSERT, hidden, disabled, association, funds and stock");

    // AFTER INSERT sees the real debit, stock mutation and new row in this transaction.
    sql(`BEGIN;
      CREATE FUNCTION private.c33_p20_late_purchase() RETURNS trigger LANGUAGE plpgsql
      SET search_path=pg_catalog AS $body$
      BEGIN
        IF NEW.user_id=${q(buyer.id)} AND NEW.card_payload->>'stock_id'=${q(goods)}
          AND (SELECT gp FROM public.player_wallets WHERE user_id=NEW.user_id)=27
          AND (SELECT qty FROM public.character_stock WHERE id=${q(goods)})=5
          AND EXISTS(SELECT FROM public.inventory_items WHERE id=NEW.id) THEN
          RAISE EXCEPTION 'P20 observed debit, decrement and delivery' USING ERRCODE='P0001';
        END IF;
        RETURN NEW;
      END $body$;
      CREATE TRIGGER c33_p20_late_purchase AFTER INSERT ON public.inventory_items
        FOR EACH ROW EXECUTE FUNCTION private.c33_p20_late_purchase();
      COMMIT;`);
    try {
      await denied(buy(buyer,seller,goods),"P0001","P20 observed debit, decrement and delivery");
    } finally {
      sql("DROP TRIGGER c33_p20_late_purchase ON public.inventory_items; DROP FUNCTION private.c33_p20_late_purchase()");
    }
    guarded();
    console.log("PASS C33-COMMERCE-P20-ROLLBACK injected AFTER INSERT saw 27 GP, five stock and delivery; all rows restored");

    // One mounted intent, then a separate deliberate order. No request key exists.
    await mounted();
    guarded();
    assert.deepEqual([wallet(buyer),qty(goods)],[27,5]);
    await checkGoods(buyer,other,goods,name,3,1);
    assert.equal(ok(await buy(buyer,seller,goods)),1);
    assert.deepEqual([wallet(buyer),qty(goods)],[24,4]);
    await checkGoods(buyer,other,goods,name,3,2);
    await denied(direct(),"42501");
    console.log("PASS C33-COMMERCE-P20-MOUNT Profile double-click one order, deliberate second order, signed isolated readback and provenance");

    const infinite=offer("P20 Infinite Sword",2,7);
    const unlimited=()=>sql("SELECT to_jsonb(w) FROM public.player_wallets w WHERE user_id="+q(other.id));
    const unchanged=unlimited();
    assert.equal(ok(await buy(other,seller,infinite)),1);
    assert.equal(unlimited(),unchanged);
    assert.equal(qty(infinite),1);
    await checkGoods(other,buyer,infinite,"P20 Infinite Sword",7,1);
    assert.equal(ok(await buy(buyer,seller,book)),1);
    assert.deepEqual([wallet(buyer),qty(book),deliveries(book)],[20,1,[]]);
    assert.equal(sql("SELECT count(*) FROM public.player_recipes WHERE recipe_id="+q(recipe)),"1");
    assert.equal(sql("SELECT player_id FROM public.player_recipes WHERE recipe_id="+q(recipe)),buyer.id);
    await denied(buy(buyer,seller,book),"P0001","Recipe already known");
    guarded();
    console.log("PASS C33-COMMERCE-P20-RECIPE infinite wallet unchanged, finite discovery once, duplicate fully inert");

    const contenders=[buyer,rival];
    const results=await Promise.all(contenders.map(actor=>buy(actor,seller,last)));
    const winner=results.findIndex(r=>!r.error);
    assert.ok(winner>=0);
    assert.equal(ok(results[winner]),1);
    assert.equal(results[1-winner].error?.code,"P0001");
    assert.equal(results[1-winner].error.message,"Stock not found");
    assert.equal(sql("SELECT count(*) FROM public.character_stock WHERE id="+q(last)),"0");
    assert.deepEqual([wallet(buyer),wallet(rival)],winner===0?[19,2]:[20,1]);
    await checkGoods(contenders[winner],contenders[1-winner],last,"P20 Last Sword",1,1);
    assert.equal(Number(sql("SELECT count(*) FROM public.inventory_items")),initialItems+4);
    guarded();
    console.log("PASS C33-COMMERCE-P20-LAST one winner, one debit, one delivery, no earned receipt");
  } finally {
    const list=ids.map(q).join(",") || "NULL";
    sql(`BEGIN;
      DELETE FROM public.inventory_items WHERE card_payload->>'stock_id' IN (${list}) AND user_id IN (${who});
      DELETE FROM public.player_recipes WHERE recipe_id=${q(recipe)} AND player_id=${q(buyer.id)};
      DELETE FROM public.character_stock WHERE character_id=${q(seller)} AND id IN (${list});
      DELETE FROM public.player_wallets WHERE user_id IN (${who});
      INSERT INTO public.player_wallets SELECT * FROM jsonb_populate_recordset(NULL::public.player_wallets,${q(wallets)}::jsonb);
      DROP POLICY ${policy} ON public.inventory_items;
      DROP FUNCTION public.c34_b14_p20a_claim_earned_account_item_v1(uuid);
      DROP TABLE ${ledger};
      NOTIFY pgrst,'reload schema';
      COMMIT;`);
    assert.equal(state(),baseline);
    assert.deepEqual(policies(),original);
    assert.equal(catalogue(),functions);
    assert.equal(sql("SELECT to_regclass("+q(ledger)+") IS NULL"),"t");
  }
  console.log("PASS C33-COMMERCE-P20-RESTORE rows, four policies, functions, triggers and ledger absence restored");
}
