import assert from "node:assert/strict";
import test from "node:test";
import { prepareStockCommand, executeStockCommand } from "../../../utils/c33MerchantStockCommands.mjs";
const id = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const [merchant, other, a, b] = [1,2,3,4].map(id);
const row = (stockId=a, seller=merchant) => ({id:stockId,character_id:seller,qty:3,updated_at:"2026-12-04T12:00:00Z",price_gp:5,card_payload:{name:"Test item"}});
const current = () => true;

test("B8 delta omits stale snapshot; SET preserves quantity and revision", () => {
  assert.deepEqual(prepareStockCommand(merchant,{type:"delta",row:row(),value:-1}).args,{p_stock_id:a,p_mode:"delta",p_value:-1});
  assert.deepEqual(prepareStockCommand(merchant,{type:"set",row:row(),value:2}).args,{p_stock_id:a,p_mode:"set",p_value:2,p_expected_qty:3,p_expected_updated_at:row().updated_at});
});
test("B10 whole row and UUID-sorted shelf retain independent snapshots", () => {
  const first=row(a),second=row(b),rows=[second,first];
  const remove=prepareStockCommand(merchant,{type:"remove",row:first});
  const dump=prepareStockCommand(merchant,{type:"dump",rows});
  first.card_payload.name="changed";
  assert.equal(remove.args.p_expected.card_payload.name,"Test item");
  assert.equal(dump.args.p_expected[0].card_payload.name,"Test item");
  assert.deepEqual(dump.args.p_expected.map(r=>r.id),[a,b]);
  assert.deepEqual(rows.map(r=>r.id),[b,a]);
  assert.deepEqual(prepareStockCommand(merchant,{type:"dump",rows:[]}).args.p_expected,[]);
});
test("B9 explicit arguments and B10 add payload are source-shaped", () => {
  assert.deepEqual(prepareStockCommand(merchant,{type:"reroll",theme:"general",count:30}),{rpc:"reroll_merchant_inventory_v2",args:{p_merchant_id:merchant,p_theme:"general",p_count:30},type:"reroll"});
  assert.deepEqual(prepareStockCommand(merchant,{type:"add",name:"Potion",price:5,qty:2,payload:{item_id:"test"}}).args,{p_merchant_id:merchant,p_action:"add",p_display_name:"Potion",p_price_gp:5,p_qty:2,p_payload:{item_id:"test"}});
});
test("foreign or invalid intents fail before RPC", async () => {
  let calls=0;const client={rpc:async()=>{calls++;return {data:1};}};
  for(const intent of [{type:"delta",row:row(a,other),value:1},{type:"set",row:row(),value:-1},{type:"dump",rows:[row(),row()]},{type:"remove",row:{...row(),updated_at:null}},{type:"reroll",theme:"general",count:33},{type:"add",name:"X",price:-1,qty:1,payload:{}},{type:"unknown"}]) await assert.rejects(executeStockCommand(client,merchant,intent,current));
  assert.equal(calls,0);
});
test("confirmed receipts bind operation and target; malformed replies are uncertain", async () => {
  const cases=[
    [{type:"delta",row:row(),value:1},4],
    [{type:"set",row:row(),value:2},2],
    [{type:"add",name:"X",price:1,qty:1,payload:{}},{action:"add",id:b,qty:1}],
    [{type:"remove",row:row()},{action:"remove",id:a,deleted:1}],
    [{type:"dump",rows:[row()]},{action:"dump",deleted:1}],
    [{type:"reroll",theme:"general",count:30},[{merchant_id:merchant,inserted_count:30}]]
  ];
  for(const [intent,data] of cases){
    let calls=0;const client={rpc:async()=>{calls++;return {data};}};
    assert.equal((await executeStockCommand(client,merchant,intent,current)).state,"confirmed");assert.equal(calls,1);
  }
  for(const data of [{action:"remove",id:b,deleted:1},null,{action:"remove",id:a,deleted:0}]) assert.equal((await executeStockCommand({rpc:async()=>({data})},merchant,{type:"remove",row:row()},current)).state,"uncertain");
});
test("known signed denials reject once; transport uncertainty never retries",async()=>{
  for(const [code,status,state] of [["40001",500,"rejected"],["42501",403,"rejected"],["PGRST202",404,"rejected"],["40001",408,"uncertain"],["",503,"uncertain"],["",0,"uncertain"],["40001",504,"uncertain"]]){
    let calls=0;const client={rpc:async()=>{calls++;return {error:{code},status};}};
    assert.equal((await executeStockCommand(client,merchant,{type:"set",row:row(),value:2},current)).state,state);assert.equal(calls,1);
  }
  let calls=0;assert.equal((await executeStockCommand({rpc:async()=>{calls++;throw Error("lost response");}},merchant,{type:"delta",row:row(),value:1},current)).state,"uncertain");assert.equal(calls,1);
});
test("obsolete scope neither starts a request nor publishes a late response",async()=>{
  let live=false,calls=0;const client={rpc:async()=>{calls++;live=false;return {data:4};}};
  const intent={type:"delta",row:row(),value:1};
  assert.deepEqual(await executeStockCommand(client,merchant,intent,()=>live),{state:"obsolete"});assert.equal(calls,0);
  live=true;assert.deepEqual(await executeStockCommand(client,merchant,intent,()=>live),{state:"obsolete",confirmed:true});assert.equal(calls,1);
});

test("late ambiguity cannot establish a committed stock receipt", async () => {
  const intent = { type: "delta", row: row(), value: 1 };
  for (const reply of [{ data: null }, { error: { code: "42501" }, status: 403 }]) {
    let live = true;
    const client = { rpc: async () => { live = false; return reply; } };
    assert.deepEqual(await executeStockCommand(client, merchant, intent, () => live), { state: "obsolete" });
  }
});
