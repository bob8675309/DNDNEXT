// Called only from the guarded C33 disposable signed harness.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";

export async function verifyBinding({sql,id,lit,actor,other,pc,sibling,recipe,slot,gear,catalyst,
  makeItem,makePlan,selection,setCard,change,keyName,grants,active}) {
  const receipts="private.c33_binding_receipt";
  const approvals="private.c33_binding_approval";
  const request=randomUUID();
  const rpc=(q,req=request,client=actor.who,character=pc)=>client.rpc("c33_bind_fixture_v1",{
    p_plan:q.plan,p_character:character,p_request:req
  });
  const state=()=>sql(`select jsonb_build_array(
    (select jsonb_agg(i order by id) from public.inventory_items i),
    (select jsonb_agg(r order by plan_id) from ${receipts} r))`);
  async function deny(...args) {
    const before=state();
    const {error,data}=await rpc(...args);
    assert.ifError(error);
    assert.equal(data,null);
    assert.equal(state(),before);
  }
  function prepare() {
    const base=makeItem(pc,"character",actor.id,1);
    const dust=makeItem(pc,"character",actor.id,slot==="B"?1:2);
    const original={A:{name:"Old A"},B:{name:"Old B"},C:{name:"Old C"}};
    const card={...gear,enchanting:{slots:original},marker:"preserve"};
    setCard(base,card);
    setCard(dust,catalyst);
    change(base,"is_equipped=true,equip_slot='fixture'");
    const q=makePlan(recipe,[selection(dust,keyName)],base);
    return {q,base,dust,card,original};
  }
  function approve({q,base,dust},roll=17) {
    const evidence=randomUUID(),attempt=randomUUID();
    sql(`insert into private.c33_attempt_input_research values(
        ${id(evidence)},${id(q.plan)},${lit(q.digest)},${roll},15,'synthetic-fixture-input');
      insert into private.c33_attempt_receipt_research values(
        ${id(attempt)},${id(q.plan)},${id(evidence)},${lit(q.digest)},0,0,'ignored','ignored');
      insert into ${approvals} select ${id(q.plan)},${id(attempt)},to_jsonb(b),to_jsonb(d)
        from public.inventory_items b, public.inventory_items d where b.id=${id(base)} and d.id=${id(dust)}`);
  }
  const failed=prepare();
  approve(failed,10);
  await deny(failed.q);
  const sample=prepare();
  const {q,base,dust,card,original}=sample;
  await deny(q);
  approve(sample);
  await deny(q,request,other.who);
  await deny(q,request,actor.who,sibling);
  change(base,"owner_id="+lit(sibling));
  await deny(q);
  change(base,"owner_id="+lit(pc));
  setCard(base,{...card,marker:"changed since approval"});
  await deny(q);
  setCard(base,card);
  setCard(dust,{...catalyst,category:"Ore"});
  await deny(q);
  setCard(dust,catalyst);
  sql("update public.character_permissions set can_edit=false,can_inventory=false"+grants);
  await deny(q);
  sql("update public.character_permissions set can_edit=true,can_inventory=true"+grants);
  const deactivate=()=>sql("delete from "+active+" where identity_id="+id(recipe.i));
  const activate=()=>sql("insert into "+active+" values("+id(recipe.i)+","+id(recipe.v)+")");
  deactivate();
  await deny(q);
  activate();

  const competitor={...sample,q:makePlan(recipe,[selection(dust,keyName)],base)};
  approve(competitor);
  const [first,retry]=await Promise.all([rpc(q),rpc(q)]);
  assert.ifError(first.error);
  assert.ifError(retry.error);
  assert.ok(first.data?.output_id);
  assert.deepEqual(first.data,retry.data);
  const output=first.data.output_id;
  assert.deepEqual(first.data,{plan_id:q.plan,request_id:request,slot,output_id:output});
  assert.equal(sql("select count(*) from "+receipts+" where plan_id="+id(q.plan)),"1");
  assert.equal(sql("select count(*) from public.inventory_items where id="+id(base)),"0");
  assert.equal(sql("select quantity from public.inventory_items where id="+id(dust)),slot==="B"?"":"1");
  const row=JSON.parse(sql("select to_jsonb(i) from public.inventory_items i where id="+id(output)));
  assert.deepEqual([row.owner_type,row.owner_id,row.user_id,row.quantity,row.is_equipped,row.equip_slot],
    ["character",pc,actor.id,1,true,"fixture"]);
  const expected=JSON.parse(sql("select definition from private.c33_recipe_revision_research where revision_id="+id(recipe.v)));
  assert.deepEqual(row.card_payload.enchanting.slots,{...original,[slot]:{...expected,slot}});
  assert.equal(row.card_payload.marker,"preserve");
  assert.equal(row.card_payload.enchanting.source_base_inventory_item_id,base);
  await deny(competitor.q,randomUUID());
  await deny(q,randomUUID());
  await deny(q,request,other.who);
  change(output,"owner_id="+lit(sibling));
  await deny(q);
  change(output,"owner_id="+lit(pc));
  sql("update public.character_permissions set can_edit=false,can_inventory=false"+grants);
  await deny(q);
  sql("update public.character_permissions set can_edit=true,can_inventory=true"+grants);
  deactivate();
  await deny(q);
  activate();
  assert.deepEqual((await rpc(q)).data,first.data);

  // The receipt insert is deliberately last. A cross-plan request collision
  // must undo both material changes and the replacement inventory insert.
  const collision=prepare();
  approve(collision);
  const before=state();
  const conflict=await rpc(collision.q);
  assert.equal(conflict.error?.code,"23505");
  assert.equal(state(),before);
  console.log("PASS atomic binding "+slot+" signed eligibility, delivery, concurrent retry, stale denial, late rollback");
}
