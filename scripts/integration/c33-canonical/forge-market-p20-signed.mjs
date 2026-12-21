import {prerequisites,cleanup,witness} from "./forge-j103.mjs";
// Called after the original commerce browser closes, with its loopback-only clients.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {execFileSync, spawn} from "node:child_process";
import {readFileSync} from "node:fs";
import {once} from "node:events";
import {setTimeout as delay} from "node:timers/promises";
import {runInNewContext} from "node:vm";
import {loadP20Gate} from "./earned-inscribe-signed.mjs";

function originalMarket() {
  const runner="scripts/test_forge_immutable_creation_replay_local_auth.mjs";
  for(const [file,hash] of [
    [runner,"0535c5d1d5a60ca5b027b3cd3b7e36f19b7e51bf"],
    ["scripts/fixtures/forge_equipment_validator_local_auth_extension_pg17.sql","ef7c25d2bb3c83708e80eed0b244ded500f78772"],
    ["scripts/fixtures/forge_equipment_validator_original_pg17.sql","01c0a4e5f7ff48266e3e41c3a500de4592d122fe"],
    ["scripts/fixtures/forge_v3_market_source_local_auth_extension_pg17.sql","7b592be1c2f177c15051e9c2156c865ddb20902d"],
    ["scripts/fixtures/forge_market_cash_original_functions_pg17.sql","6cf2e51820166bc88bb24ee544a8bb1403a6ea41"],
  ]) assert.equal(execFileSync("git",["hash-object",file],{encoding:"utf8"}).trim(),hash,file);
  const source=readFileSync(runner,"utf8");
  function section(start,end) {
    const i=source.indexOf(start), j=source.indexOf(end,i);
    assert.ok(i>=0 && j>i);
    return source.slice(i,j);
  }
  // Evaluate only pinned synthetic seed and builder declarations. Capture SQL as data.
  const seed=[];
  const fixture=runInNewContext(section("const id=(n)=>","const wizard=")+
    section("const marketMerchant=id(9490)","const v3market=")+
    "({marketMerchant,marketStock,excessiveStock,recipeStock,marketDraft,id})",
    {sql:statement=>seed.push(statement)});
  assert.equal(seed.length,1);
  return {...fixture,section,seed:seed[0]};
}

// Hold the last unit until BOTH independent signed requests are waiting in PG.
// A successful pair of sequential calls would not witness lock contention.
async function contend(sql,q,stock,submit) {
  const lock=spawn("psql",["-XqAt","-v","ON_ERROR_STOP=1"],{stdio:["pipe","pipe","inherit"]});
  const exit=once(lock,"exit");
  const label="forge-market-"+randomUUID();
  lock.stdin.write(`BEGIN; SET LOCAL application_name=${q(label)};
    SELECT id FROM public.character_stock WHERE id=${q(stock)} FOR UPDATE;\n`);
  async function until(query,expected) {
    for(let i=0;i<45;i++) {
      if(sql(query)===expected) return;
      await delay(60);
    }
    assert.fail("Missing stock lock evidence: "+expected);
  }
  let pending;
  try {
    await until("SELECT count(*) FROM pg_stat_activity WHERE application_name="+q(label)+
      " AND state='idle in transaction'","1");
    pending=submit();
    await until(`WITH RECURSIVE blocked(pid) AS (
      SELECT pid FROM pg_stat_activity WHERE application_name=${q(label)}
      UNION SELECT a.pid FROM pg_stat_activity a JOIN blocked b ON b.pid=ANY(pg_blocking_pids(a.pid))
    ) SELECT count(DISTINCT l.pid) FROM pg_locks l JOIN blocked b USING(pid)
      WHERE l.relation='public.character_stock'::regclass AND l.mode='RowShareLock'
      AND l.granted AND cardinality(pg_blocking_pids(l.pid))>0`,"2");
  } finally {
    lock.stdin.end("ROLLBACK;\n");
    assert.equal((await exit)[0],0);
    if(pending) await pending;
  }
  return pending;
}

export async function runMarket({sql,q,actor,buy,ok,wallet,qty,ruleset,j103=false}) {
  assert.ok(["vanilla","dndnext-homebrew"].includes(ruleset));
  assert.equal(process.env.PGUSER,"postgres");
  assert.ok(!process.env.PGSERVICE && !process.env.PGHOSTADDR);
  assert.match(sql("SHOW server_version"),/^17\./);
  const vanilla=ruleset==="vanilla", budget=vanilla?15500:30000;
  const pass=(name,detail)=>console.log("PASS C33-MARKET-"+(vanilla?"VANILLA":"HOMEBREW")+"-"+name+" "+detail);
  const {marketMerchant:seller,marketStock:rope,excessiveStock:armor,recipeStock:recipe,
    marketDraft,id,seed,section}=originalMarket();
  const overlay=loadP20Gate(process.env.INVENTORY_HELD);
  const soldier=id(9150), scarce=randomUUID();
  const ledger="private.c34_b14_p20a_earned_item_receipts";
  const intents="private.player_creation_intent_reservations_v1";
  const gate="c34_b14_p20a_temporary_signed_insert_gate";
  const cash="private.player_forge_cash_equipment_option_v1", format="private.format_copper_currency_v1";
  const validator="private.validate_player_forge_starting_equipment_sheet_v1";
  const tables=["characters","character_permissions","character_progression","character_level_events",
    "character_sheets","character_backstory_secrets","character_currency","character_stock","inventory_items",
    "class_catalog","character_option_catalog","character_option_grant_instances","items_catalog",
    "players","user_profiles","player_wallets","player_recipes","locations"].map(t=>"public."+t);
  tables.push("public.character_spells","public.spells_catalog",intents,"private.character_creator_attribution");
  const rows=table=>" (SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text) FROM "+table+" t)";
  const data=()=>sql("SELECT jsonb_build_array("+tables.map(rows).join(",")+")");
  const schema=()=>sql(`SELECT jsonb_build_array(
    (SELECT jsonb_agg(to_jsonb(t) ORDER BY oid) FROM pg_trigger t WHERE NOT tgisinternal),
    (SELECT jsonb_agg(to_jsonb(p) ORDER BY oid) FROM pg_proc p WHERE pronamespace IN ('public'::regnamespace,'private'::regnamespace)))`);
  const policies=()=>JSON.parse(sql("SELECT jsonb_agg(to_jsonb(p) ORDER BY policyname) FROM pg_policies p WHERE schemaname='public' AND tablename='inventory_items'"));
  const original=policies(), before=data(), functions=schema();
  assert.equal(original.length,4);
  const fighter="class_key='fighter' AND source='XPHB'";
  assert.equal(sql("SELECT count(*) FROM public.class_catalog WHERE "+fighter),"1");
  const raw=sql("SELECT raw_payload FROM public.class_catalog WHERE "+fighter);
  assert.equal(sql("SELECT to_regprocedure("+q(validator+"()")+") IS NULL"),"t");
  const actors=[], requests=[];
  let installed=false, restricted=false;
  try {
    // Preserve both stub OIDs, argument names and grants. J94 requires four policies.
    sql(`BEGIN;
      ALTER FUNCTION ${cash}(jsonb) RENAME TO c33_saved_cash;
      ALTER FUNCTION ${format}(bigint) RENAME TO c33_saved_format;
      \\i scripts/fixtures/forge_equipment_validator_local_auth_extension_pg17.sql
      \\i scripts/fixtures/forge_v3_market_source_local_auth_extension_pg17.sql
      ${j103?prerequisites(sql):""}
      ${seed}
      INSERT INTO public.character_stock(id,character_id,qty,display_name,card_payload,price_gp,item_id)
        SELECT ${q(scarce)},character_id,1,display_name,card_payload,price_gp,item_id
        FROM public.character_stock WHERE id=${q(rope)};
      COMMIT;`);
    installed=true;
    assert.equal(sql("SELECT md5(pg_get_functiondef("+q(validator+"()")+"::regprocedure))"),"41cb1758bd2e1eb9b3998389deabb49b");
    assert.equal(sql(`SELECT count(*) FROM pg_trigger WHERE tgenabled IN ('A','O') AND tgdeferrable AND tginitdeferred
      AND ((tgrelid='public.character_sheets'::regclass AND tgfoid='${validator}()'::regprocedure)
        OR (tgrelid='public.character_progression'::regclass AND tgfoid='private.materialize_player_forge_starting_equipment_trigger_v1()'::regprocedure))`),"2");
    assert.equal(sql(`SELECT ${cash}(raw_payload#>'{startingEquipment,defaultData}')->>'copper' FROM public.class_catalog WHERE ${fighter}`),"15500");
    assert.deepEqual(policies(),original);
    sql(overlay);
    restricted=true;
    const active=policies();
    assert.equal(active.length,5);
    assert.deepEqual(active.filter(p=>p.policyname!==gate),original);
    const policy=active.find(p=>p.policyname===gate);
    assert.deepEqual([policy.permissive,policy.cmd,policy.roles],["RESTRICTIVE","INSERT",["authenticated"]]);
    assert.match(policy.with_check,/c34_b14_p16_is_item_grant_manager_v1/);
    function guarded() {
      assert.deepEqual(policies(),active);
      assert.equal(sql(`SELECT count(*) FROM pg_trigger WHERE tgrelid='public.inventory_items'::regclass
        AND tgenabled IN ('O','A') AND tgname IN ('c34_b14_p16_guard_direct_inventory_dml',
        'c34_b14_p18_guard_direct_character_item_creation')`),"2");
      assert.equal(sql("SELECT count(*) FROM "+ledger),"0");
    }
    guarded();
    if(j103) {
      console.log("PASS C33-J103-ACTIVE four-policy preflight, P16/P18 and restrictive P20A");
      for(const label of ["owner","foreign"]) actors.push(await actor("J103 "+label,20));
      const wallets=sql("SELECT"+rows("public.player_wallets"));
      await witness({section,sql,q,owner:actors[0],rival:actors[1],ok,guarded,data,rows,requests,
        marketDraft,marketMerchant:seller,marketStock:rope,id});
      assert.equal(sql("SELECT"+rows("public.player_wallets")),wallets);
    } else await existingMarkets();
    async function existingMarkets() {
    pass("ACTIVE","J17, J94 option C 15500, deferred triggers, four policies plus restrictive P20A");
    for(const label of ["creator","rival","contender"]) actors.push(await actor(ruleset+" "+label,20));
    const [owner,rival,third]=actors;
    const wallets=()=>sql("SELECT"+rows("public.player_wallets"));
    const initialWallets=wallets();
    function draft(stock=rope,units=1) {
      const nonce=randomUUID();
      requests.push(nonce);
      const payload=marketDraft("Market "+nonce,nonce,stock,units,ruleset);
      const purchase=payload.sheet.startingEquipmentSelections.marketPurchases[0];
      if(stock===scarce) purchase.itemId="p13-market-rope";
      purchase.priceGp=0; // J105 client quote must never control the debit.
      return payload;
    }
    const create=(who,payload)=>who.client.rpc("create_player_character_v3",{
      p_payload:payload,p_spell_choices:[],p_magic_selections:[]});
    async function reject(payload,pattern) {
      const prior=data();
      const {error}=await create(owner,payload);
      assert.equal(error?.code,"P0001");
      assert.match(error.message,pattern);
      assert.equal(data(),prior,"failed market intent mutated selected rows");
    }
    await reject(draft(armor),/exceed the active ruleset starting budget/i);
    await reject(draft(randomUUID()),/no longer sold/i);
    await reject(draft(rope,4),/not enough stock/i);
    await reject(draft(recipe),/recipes are not starting-equipment purchases/i);
    sql("UPDATE public.characters SET storefront_enabled=false WHERE id="+q(seller));
    await reject(draft(),/no longer sold/i);
    sql("UPDATE public.characters SET storefront_enabled=true WHERE id="+q(seller));
    guarded();
    pass("DENY","over budget, missing stock, oversell, recipe and disabled storefront rolled back");

    const order=draft(rope,2);
    // Observe the real inventory and stock mutations inside the deferred transaction.
    sql(`BEGIN;
      CREATE FUNCTION private.c33_market_abort() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
      BEGIN
        IF NEW.updated_by=${q(owner.id)} AND NEW.copper_value=${budget-1800}
          AND (SELECT qty FROM public.character_stock WHERE id=${q(rope)})=1
          AND EXISTS(SELECT FROM public.inventory_items WHERE owner_id=NEW.character_id::text
            AND quantity=2 AND card_payload->>'stock_id'=${q(rope)}) THEN
          RAISE EXCEPTION 'C33 market late rollback after delivery';
        END IF;
        RETURN NEW;
      END $fn$;
      CREATE TRIGGER c33_market_abort AFTER INSERT ON public.character_currency
        FOR EACH ROW EXECUTE FUNCTION private.c33_market_abort();
      COMMIT;`);
    try { await reject(order,/C33 market late rollback after delivery/); }
    finally { sql("DROP TRIGGER c33_market_abort ON public.character_currency; DROP FUNCTION private.c33_market_abort()"); }
    guarded();
    pass("ROLLBACK","observed stock 3 to 1, quantity two and remaining currency before failure; full selected snapshot restored");

    async function verify(who,foreign,character,request,stock,units) {
      const where="character_id="+q(character);
      assert.equal(sql("SELECT count(*) FROM "+intents+" WHERE "+where+" AND request_id="+q(request.creation_request_id)+
        " AND owner_user_id="+q(who.id)+" AND completed_at IS NOT NULL"),"1");
      assert.equal(sql("SELECT creator_user_id FROM private.character_creator_attribution WHERE "+where),who.id);
      const saved=JSON.parse(sql("SELECT jsonb_agg(to_jsonb(i)) FROM public.inventory_items i WHERE owner_id="+q(character)));
      assert.equal(saved.length,1);
      const [item]=saved, card=item.card_payload;
      assert.deepEqual([item.user_id,item.owner_type,item.owner_id,item.item_id,item.quantity,item.is_equipped],
        [who.id,"character",character,"p13-market-rope",units,false]);
      assert.deepEqual([card.startingEquipment,card.startingMarket,card.startingEquipmentRuleset,
        card.purchase_price_gp,card.purchase_qty,card.merchant_id,card.stock_id],[true,true,ruleset,9,units,seller,stock]);
      const read=async a=>ok(await a.client.from("inventory_items").select("*").eq("id",item.id));
      assert.deepEqual(await read(who),saved);
      assert.deepEqual(await read(foreign),[]);
      const spent=900*units;
      const currency=JSON.parse(sql("SELECT to_jsonb(c) FROM public.character_currency c WHERE "+where));
      assert.deepEqual([currency.copper_value,currency.updated_by],[budget-spent,who.id]);
      assert.deepEqual(currency.source_breakdown,{mode:"market",ruleset,vanillaSourceCopper:15500,
        homebrewBaseFloorCopper:30000,classCashOption:"C",backgroundCashOption:"",classMarketCopper:15500,
        backgroundMarketCopper:0,higherLevelCopper:0,higherLevelRoll:null,marketBudgetCopper:budget,
        marketSpentCopper:spent,magicItemGuide:{}});
      const sheet=JSON.parse(sql("SELECT sheet FROM public.character_sheets WHERE "+where));
      assert.equal(sheet.startingCurrencyCopper,budget-spent);
      assert.deepEqual(sheet.startingEquipmentSummary,[{scope:"market",merchantId:seller,stockId:stock,
        itemKey:"p13-market-rope",name:"J94 Source Market Rope",quantity:units,priceGp:9}]);
      return item;
    }
    const character=ok(await create(owner,order));
    const item=await verify(owner,rival,character,order,rope,2);
    assert.equal(qty(rope),1);
    const committed=data();
    assert.equal(ok(await create(owner,order)),character);
    assert.equal((await create(owner,{...order,name:"Changed intent"})).error?.code,"22023");
    assert.equal((await create(rival,order)).error?.code,"42501");
    for(const type of ["character","player"]) {
      const result=await owner.client.from("inventory_items").insert({id:randomUUID(),user_id:owner.id,
        owner_type:type,owner_id:type==="character"?character:owner.id,item_id:item.item_id,
        item_name:item.item_name,item_type:item.item_type,item_rarity:item.item_rarity,
        quantity:1,is_equipped:false,card_payload:item.card_payload});
      assert.equal(result.error?.code,"42501");
    }
    assert.equal(data(),committed);
    guarded();
    pass("CREATE","signed two ropes at 9 GP despite zero quote, remaining copper "+(budget-1800)+", owner isolation, replay and mint denials");

    const contenders=[rival,third], attempts=contenders.map(()=>draft(scarce));
    const results=await contend(sql,q,scarce,()=>Promise.all(contenders.map((a,i)=>create(a,attempts[i]))));
    const win=results.findIndex(r=>!r.error), lose=1-win;
    assert.ok(win>=0);
    assert.equal(results[lose].error?.code,"P0001");
    assert.match(results[lose].error.message,/no longer sold/i);
    assert.equal(sql("SELECT count(*) FROM "+intents+" WHERE request_id="+q(attempts[lose].creation_request_id)),"0");
    assert.equal(sql("SELECT count(*) FROM public.characters WHERE creation_request_id="+q(attempts[lose].creation_request_id)),"0");
    assert.equal(sql("SELECT count(*) FROM public.character_stock WHERE id="+q(scarce)),"0");
    assert.equal(sql("SELECT count(*) FROM public.inventory_items WHERE card_payload->>'stock_id'="+q(scarce)),"1");
    await verify(contenders[win],contenders[lose],ok(results[win]),attempts[win],scarce,1);
    assert.equal(wallets(),initialWallets);
    guarded();
    pass("LOCK","two blocked signed requests observed, one winner, no losing intent or delivery, account wallets unchanged");

    assert.equal(ok(await buy(owner,seller,rope)),1);
    assert.equal(wallet(owner),11);
    assert.equal(sql("SELECT count(*) FROM public.character_stock WHERE id="+q(rope)),"0");
    assert.equal(sql("SELECT count(*) FROM public.inventory_items WHERE owner_type='player' AND user_id="+q(owner.id)+
      " AND card_payload->>'stock_id'="+q(rope)),"1");
    assert.deepEqual(await verify(owner,rival,character,order,rope,2),item);
    guarded();
    pass("WALLET","J102 separate shop debit 20 to 11 GP, unchanged character gear and currency, zero claims");
    }
  } finally {
    if(installed) {
      const list=values=>values.map(q).join(",")||"NULL";
      const users=list(actors.map(a=>a.id)), nonces=list(requests);
      const selected="(SELECT id FROM public.characters WHERE creation_request_id IN ("+nonces+"))";
      const children=["public.character_level_events","public.character_progression","public.character_currency",
        "public.character_backstory_secrets","private.character_creator_attribution","public.character_permissions","public.character_sheets"];
      sql(`BEGIN;
        ${j103?cleanup:""}
        ${j103?`DELETE FROM public.inventory_items WHERE owner_type='character' AND owner_id IN (SELECT id::text FROM ${selected} AS c);`:""}
        DELETE FROM public.inventory_items WHERE user_id IN (${users}) AND card_payload->>'stock_id' IN (${list([rope,scarce])});
        DELETE FROM ${intents} WHERE request_id IN (${nonces}) AND owner_user_id IN (${users});
        ${children.map(t=>"DELETE FROM "+t+" WHERE character_id IN "+selected+";").join("\n")}
        DELETE FROM public.characters WHERE creation_request_id IN (${nonces});
        DELETE FROM public.character_stock WHERE character_id=${q(seller)};
        DELETE FROM public.characters WHERE id=${q(seller)};
        DELETE FROM public.player_wallets WHERE user_id IN (${users});
        DELETE FROM public.players WHERE user_id IN (${users});
        DELETE FROM public.user_profiles WHERE id IN (${users});
        DELETE FROM auth.users WHERE id IN (${users});
        ${restricted?`DROP POLICY ${gate} ON public.inventory_items;
          DROP FUNCTION public.c34_b14_p20a_claim_earned_account_item_v1(uuid);
          DROP TABLE ${ledger};`:""}
        DROP TRIGGER character_sheets_validate_player_forge_starting_equipment_v1 ON public.character_sheets;
        DROP FUNCTION ${validator}();
        DELETE FROM public.character_option_catalog WHERE id=${q(soldier)};
        UPDATE public.class_catalog SET raw_payload=${q(raw)}::jsonb WHERE ${fighter};
        DROP FUNCTION ${cash}(jsonb), ${format}(bigint);
        ALTER FUNCTION private.c33_saved_cash(jsonb) RENAME TO player_forge_cash_equipment_option_v1;
        ALTER FUNCTION private.c33_saved_format(bigint) RENAME TO format_copper_currency_v1;
        NOTIFY pgrst,'reload schema';
        COMMIT;`);
      assert.equal(sql("SELECT count(*) FROM auth.users WHERE id IN ("+users+")"),"0");
    }
    assert.equal(data(),before,"market fixture rows changed");
    assert.deepEqual(policies(),original);
    assert.equal(schema(),functions,"market function or trigger drift");
    assert.equal(sql("SELECT to_regclass("+q(ledger)+") IS NULL"),"t");
  }
  if(j103) console.log("PASS C33-J103-RESTORE selected rows, placeholder, grants, guards, functions and policies restored");
  else pass("RESTORE","catalogs, stock, players, wallets, intents, gear, roles, guards, functions and four policies restored");
}
