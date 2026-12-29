import assert from "node:assert/strict";
import test from "node:test";
import {prepareForgeEquipment,executeForgeEquipment} from "../../../utils/c33ForgeEquipmentCommands.mjs";
const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const [owner,item,other]=[1,2,3].map(id);
const row={id:item,owner_type:"character",owner_id:owner,is_equipped:false,equip_slot:null,updated_at:"2026-12-04T18:00:00.000001+00:00"};
const receipt={id:item,character_id:owner,is_equipped:true,equip_slot:"body",updated_at:"2026-12-04T18:00:00.000002+00:00"};
const current=()=>true;
test("exact Forge character and revision preserve microsecond strings",()=>{
 assert.deepEqual(prepareForgeEquipment(owner,row,"body"),{p_character_id:owner,p_item_id:item,p_is_equipped:true,p_equip_slot:"body",p_expected_equipped:false,p_expected_slot:null,p_expected_updated_at:row.updated_at});
 assert.deepEqual(prepareForgeEquipment(owner,{...row,is_equipped:true,equip_slot:"body"},null),{p_character_id:owner,p_item_id:item,p_is_equipped:false,p_equip_slot:null,p_expected_equipped:true,p_expected_slot:"body",p_expected_updated_at:row.updated_at});
});
test("invalid or foreign row and unsupported slot fail before dispatch",async()=>{
 let calls=0;const client={rpc:async()=>{calls++;return {data:receipt};}};
 for(const [r,slot] of [[{...row,owner_type:"player"},"body"],[{...row,owner_id:other},"body"],[{...row,updated_at:null},"body"],[{...row,is_equipped:"false"},"body"],[{...row,equip_slot:undefined},"body"],[row,"invalid"]]){
  await assert.rejects(executeForgeEquipment(client,owner,r,slot,current),/exact current/);
 }
 assert.equal(calls,0);
});
test("exact receipt required, wrong target or malformed success uncertain; no retry",async()=>{
 for(const [data,state] of [[receipt,"confirmed"],[{...receipt,character_id:other},"uncertain"],[{...receipt,equip_slot:"head"},"uncertain"],[{...receipt,updated_at:row.updated_at},"uncertain"],[null,"uncertain"]]){
  let calls=0;const client={rpc:async(name,args)=>{calls++;assert.equal(name,"c33_set_forge_equipment_research_v1");assert.deepEqual(args,prepareForgeEquipment(owner,row,"body"));return {data};}};
  const result=await executeForgeEquipment(client,owner,row,"body",current);assert.equal(result.state,state);assert.equal(result.dispatched,true);assert.equal(calls,1);
 }
});
test("explicit rejection and unknown transport remain separate",async()=>{
 for(const [code,status,state] of [["40001",500,"rejected"],["23505",409,"rejected"],["42501",403,"rejected"],["PGRST202",404,"rejected"],["",503,"uncertain"],["40001",408,"uncertain"],["40001",504,"uncertain"],["",0,"uncertain"]]){
  let calls=0;const client={rpc:async()=>{calls++;return {error:{code},status};}};
  const result=await executeForgeEquipment(client,owner,row,"body",current);assert.equal(result.state,state);assert.equal(calls,1);
 }
 let calls=0;const client={rpc:async()=>{calls++;throw Error("lost");}};
 assert.deepEqual(await executeForgeEquipment(client,owner,row,"body",current),{state:"uncertain",dispatched:true});assert.equal(calls,1);
});
test("obsolete scope suppresses publication but retains confirmed outcome classification",async()=>{
 let live=false,calls=0;
 const client={rpc:async()=>{calls++;live=false;return {data:receipt};}};
 assert.deepEqual(await executeForgeEquipment(client,owner,row,"body",()=>live),{state:"obsolete",dispatched:false});
 assert.equal(calls,0);live=true;
 assert.deepEqual(await executeForgeEquipment(client,owner,row,"body",()=>live),{state:"obsolete",dispatched:true,outcome:"confirmed"});
 assert.equal(calls,1);
});
