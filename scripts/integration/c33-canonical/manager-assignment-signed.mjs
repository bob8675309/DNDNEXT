// Only invoked inside the disposable P20A window. Preserve 10F's original handler,
// fictional targets and separate Inventory queries. No assignment policy here.
import assert from "node:assert/strict";
import {createHash, randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

export async function exerciseManagerAssignments({writers,recipient,sql,q,ok}) {
  const bytes=readFileSync("components/AssignItemButton.js");
  assert.equal(createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex"),
    "dc09dc77c66896ed842d240c584225cde26581db");
  const source=bytes.toString();
  const start=source.indexOf("  function extractCardPayload(it) {");
  const end=source.indexOf("\n  return (\n    <>",start);
  assert.ok(start>=0 && end>start);
  const handler=source.slice(start,end)+"\nhandleAssign";
  const targets=[
    ["player",recipient.id],
    ["npc","00000000-0000-0000-0000-000000009873"],
    ["merchant","00000000-0000-0000-0000-000000009870"],
  ];
  for(const [kind,id] of targets.slice(1))
    assert.equal(sql("SELECT kind FROM public.characters WHERE id="+q(id)),kind);
  assert.equal(new Set([...writers,recipient].map(a=>a.id)).size,4);
  const roleOf=id=>sql("SELECT role FROM public.user_profiles WHERE id="+q(id));
  for(const a of [...writers,recipient]) assert.equal(roleOf(a.id),"player");
  const change=(id,from,to)=>assert.equal(sql("UPDATE public.user_profiles SET role="+q(to)+
    " WHERE id="+q(id)+" AND role="+q(from)+" RETURNING role"),to);
  const gate=()=>{
    const policies=JSON.parse(sql("SELECT jsonb_agg(to_jsonb(p) ORDER BY policyname) FROM pg_policies p WHERE schemaname='public' AND tablename='inventory_items'"));
    assert.equal(policies.length,5);
    const overlay=policies.find(p=>p.policyname==="c34_b14_p20a_temporary_signed_insert_gate");
    assert.equal(overlay.permissive,"RESTRICTIVE");
    assert.equal(overlay.cmd,"INSERT");
    assert.deepEqual(overlay.roles,["authenticated"]);
    assert.match(overlay.with_check,/c34_b14_p16_is_item_grant_manager_v1/);
    return policies;
  };
  const policies=gate();
  const rows=(table,where="true")=>sql("SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY id),'[]') FROM public."+table+" t WHERE "+where);
  const inventory=rows("inventory_items"), profiles=rows("user_profiles");
  const ids=[];
  async function assign({client},[ownerType,ownerId],deniedCode) {
    const item={id:randomUUID(),name:"10F training shield",type:"armor",rarity:"common",
      item_description:"Fictional assignment witness",weight:"6",cost:"10",bonusAc:2,
      card_payload:{bonusSavingThrow:1}};
    const errors=[],loading=[],responses=[];
    let completed=0;
    // Forward the original request unchanged, recording the SQLSTATE that
    // handleAssign reduces to a message before updating the component.
    const supabase={from(table){return {async insert(payload){
      const result=await client.from(table).insert(payload);
      responses.push(result);
      return result;
    }}}};
    await runInNewContext(handler,{item,ownerType,ownerId,supabase,
      setLoading:v=>loading.push(v),setError:v=>errors.push(v),onAssigned:()=>completed++})();
    assert.deepEqual(loading,[true,false]);
    assert.equal(responses.length,1);
    const saved=JSON.parse(rows("inventory_items","item_id="+q(item.id)));
    if(deniedCode) {
      assert.equal(responses[0].error?.code,deniedCode,ownerType+" denial");
      assert.deepEqual(errors,[null,responses[0].error.message]);
      assert.equal(completed,0);
      assert.deepEqual(saved,[]);
      return;
    }
    ok(responses[0]);
    assert.deepEqual(errors,[null]);
    assert.equal(completed,1);
    assert.equal(saved.length,1);
    const [record]=saved;
    ids.push(record.id);
    const player=ownerType==="player";
    assert.deepEqual([record.owner_type,record.owner_id,record.user_id,record.item_name,
      record.item_type,record.item_rarity,record.item_description,record.item_weight,
      record.item_cost,record.is_equipped,record.card_payload.bonusAc,record.card_payload.bonusSavingThrow],
      [ownerType,ownerId,player?ownerId:null,item.name,item.type,item.rarity,item.item_description,
        item.weight,item.cost,false,2,1]);
    const query=(player?recipient.client:client).from("inventory_items").select("*")
      .order("created_at",{ascending:false});
    const visible=ok(await (player?query.eq("user_id",ownerId).or("owner_type.is.null,owner_type.eq.player"):
      query.eq("owner_type",ownerType).eq("owner_id",ownerId)));
    assert.deepEqual(visible.filter(r=>r.id===record.id),[record]);
  }
  async function denyAll(actor) {
    for(const target of targets) await assign(actor,target,"42501");
  }
  const token=async actor=>ok(await actor.client.auth.getSession()).session.access_token;
  try {
    await denyAll(writers[0]);
    const observer=writers[1];
    change(observer.id,"player","observer");
    try { await denyAll(observer); }
    finally { change(observer.id,"observer","player"); }
    console.log("PASS C33-FORGE-EQUIP-P20-MANAGER-DENY player and observer denied all three explicit targets");
    for(const [i,role] of ["admin","gm","dm"].entries()) {
      const actor=writers[i];
      const jwt=await token(actor);
      assert.equal(ok(await actor.client.auth.getUser(jwt)).user.id,actor.id);
      change(actor.id,"player",role);
      try {
        assert.deepEqual(gate(),policies);
        for(const target of targets) await assign(actor,target);
        await assign(actor,["invalid",targets[1][1]],"23514");
      } finally { change(actor.id,role,"player"); }
      await denyAll(actor);
      assert.ok(await token(actor)===jwt,"JWT changed during role transition");
      console.log("PASS C33-FORGE-EQUIP-P20-MANAGER-"+role.toUpperCase()+
        " player recipient and NPC/merchant inventory readback, invalid type rejected, same-token revocation all three");
    }
    assert.equal(new Set(ids).size,9);
    assert.equal(JSON.parse(rows("inventory_items")).length,JSON.parse(inventory).length+9);
  } finally {
    if(ids.length) sql("DELETE FROM public.inventory_items WHERE id IN ("+ids.map(q).join(",")+")");
    assert.equal(rows("inventory_items"),inventory);
    assert.equal(rows("user_profiles"),profiles);
    assert.deepEqual(gate(),policies);
  }
  console.log("PASS C33-FORGE-EQUIP-P20-MANAGER-RESTORE nine rewards removed, all profiles and inventory restored under restrictive INSERT");
}
