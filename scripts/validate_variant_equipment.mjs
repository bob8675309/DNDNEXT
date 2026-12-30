import assert from "node:assert/strict";
import {stageVariant,assignVariant} from "./fixtures/staged_magic_variant.mjs";
import {deriveEquippedItemEffects} from "../utils/equipmentEffects.js";

for(const [tab,type,ac,category] of [["shield","S",2],["armor","LA",11,"light"],["armor","MA",14,"medium"],["armor","HA",16,"heavy"]]) {
  const item=stageVariant(tab,type+"|XPHB",ac);
  let row;
  const outcome=await assignVariant(item,"synthetic",{from(table){
    assert.equal(table,"inventory_items");
    return {async insert(data){row=JSON.parse(JSON.stringify(data));return {error:null};}};
  }});
  assert.deepEqual(outcome,{completed:1,error:null});
  assert.equal(row.is_equipped,false);
  assert.equal(row.item_type,tab==="shield"?"Shield":"Armor");
  assert.equal(row.card_payload.type,type+"|XPHB");
  assert.equal(row.card_payload.base_item.type,type+"|XPHB");
  const {effects}=deriveEquippedItemEffects([{...row,is_equipped:true}]);
  const gear=effects.equipment[tab];
  assert.ok(gear,"Missing "+type+" in equipment projection");
  assert.equal(effects.ac,0,"enhancement must not count twice");
  if(tab==="shield") assert.equal(gear.bonusAc,ac+1);
  else {assert.equal(gear.baseAc,ac+1);assert.equal(gear.category,category);}
}
console.log("PASS staged +1 shield and light, medium and heavy armor through assignment serialization and local projection");
