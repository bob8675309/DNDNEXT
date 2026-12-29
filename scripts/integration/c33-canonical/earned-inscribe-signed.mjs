// Called only by the loopback-only Stage 4/P16/P18 signed runner.
import {exerciseManagerAssignments} from "./manager-assignment-signed.mjs";
import assert from "node:assert/strict";
import {createHash, randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import path from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import {pathToFileURL} from "node:url";

function pinned(file,hash) {
  const bytes=readFileSync(file);
  assert.equal(createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex"),hash,file);
  return bytes.toString();
}

export function loadP20Gate(held) {
  assert.equal(process.env.C34_P20A_SIGNED_CONFIRM,"P20A_EARNED_RECEIPT_DISPOSABLE_PG17_ONLY");
  const root=path.join(held,"scripts/integration/c34");
  const prefix="t46_p3_p4b_c2b14_";
  return pinned(path.join(root,"candidates",prefix+"p20a_disposable_earned_receipt_gate_pg17.sql"),
    "0e70e5271b16bf573103f0e71ece1f0e7383768c");
}

export async function runEarnedInscribe({writers,held,sql,q,accountActor,packageActor,accountProbe,ok,item}) {
  const env=process.env;
  assert.equal(env.C34_P20A_SIGNED_CONFIRM,"P20A_EARNED_RECEIPT_DISPOSABLE_PG17_ONLY");
  assert.equal(env.C34_P20B_SIGNED_CONFIRM,"P20B_ATOMIC_TOWN_INSCRIBE_DISPOSABLE_PG17_ONLY");
  const root=path.join(held,"scripts/integration/c34");
  const prefix="t46_p3_p4b_c2b14_";
  const runner=path.join(root,"run_"+prefix+"p20b_atomic_town_inscribe_signed.mjs");
  const gate=loadP20Gate(held);
  pinned(path.join(root,"candidates",prefix+"p20b_disposable_atomic_town_inscribe_pg17.sql"),
    "300db43749faa6910aa058c9f32daf42d825abf8");
  pinned(runner,"80b882c575a6ea8da852a270315d550de898045a");
  pinned(path.join(held,"pages/town/[id].js"),"c66508b798645e189bb900e63bc17b85b8662e10");
  pinned(path.join(held,"components/TownSheet.js"),"5399097e48f548956807cd93476fefe03e4dee28");
  const {runC34B14P20BAtomicTownInscribeSigned}=await import(pathToFileURL(runner));
  const before=()=>sql(`SELECT jsonb_build_array(
    (SELECT jsonb_agg(to_jsonb(l) ORDER BY id) FROM public.locations l),
    (SELECT jsonb_agg(to_jsonb(t) ORDER BY oid) FROM pg_trigger t WHERE tgrelid='public.inventory_items'::regclass),
    (SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_proc p
      WHERE pronamespace IN ('public'::regnamespace,'private'::regnamespace)))`);
  const baseline=before();
  const rpc="c34_b14_p20a_claim_earned_account_item_v1";
  const ledger="private.c34_b14_p20a_earned_item_receipts";
  const owner=accountActor.client, outsider=packageActor.client;
  async function claim(client,id) {
    for(let attempt=0;attempt<30;attempt++) {
      const result=await client.rpc(rpc,{p_receipt_id:id});
      if(result.error?.code!=="PGRST202") return result;
      await delay(180);
    }
    assert.fail("P20A RPC missing after schema reload");
  }
  // Reuse the original C2B location id only in an empty slot. Never overwrite a fixture.
  assert.equal(sql("SELECT count(*) FROM public.locations WHERE id=81247"),"0");
  sql(gate);
  let added=false;
  try {
    sql("INSERT INTO public.locations(id) VALUES (81247)");
    added=true;
    sql("NOTIFY pgrst,'reload schema'");
    const receipt=randomUUID(), source=randomUUID(), name="P20A "+receipt;
    sql(`INSERT INTO ${ledger}(receipt_id,recipient_user_id,source_kind,source_ref,item_id,item_name)
      VALUES (${q(receipt)},${q(accountActor.id)},'trusted_loot',${q(source)},'P20A_TEST',${q(name)})`);
    for(const row of [accountProbe,{...accountProbe,card_payload:{earned_receipt:receipt,source_ref:source}}]) {
      assert.equal((await owner.from("inventory_items").insert(row)).error?.code,"42501");
      assert.equal(item(row.id),undefined);
    }
    assert.equal((await claim(outsider,receipt)).error?.code,"42501");
    assert.equal((await claim(owner,randomUUID())).error?.code,"42501");
    const [first,second]=await Promise.all([claim(owner,receipt),claim(owner,receipt)]);
    const id=ok(first);
    assert.equal(ok(second),id);
    const row=item(id);
    assert.equal(row.owner_type,"player");
    assert.equal(row.owner_id,accountActor.id);
    assert.equal(row.user_id,accountActor.id);
    assert.equal(row.card_payload.earned_receipt,receipt);
    const count=()=>sql("SELECT count(*) FROM public.inventory_items WHERE item_name="+q(name));
    assert.equal(count(),"1");
    assert.deepEqual(ok(await outsider.from("inventory_items").select("id").eq("id",id)),[]);
    assert.deepEqual(ok(await owner.from("inventory_items").delete().eq("id",id).select("id")),[{id}]);
    assert.equal(ok(await claim(owner,receipt)),id);
    assert.equal(count(),"0");
    assert.equal(item(id),undefined);
    console.log("PASS C33-FORGE-EQUIP-P20A-CLAIM disposable seeded loot only, direct denial, recipient, concurrent claim and no remint");
    await exerciseManagerAssignments({writers,recipient:accountActor,sql,q,ok});
    const actor=({id,client})=>({id,who:client});
    await runC34B14P20BAtomicTownInscribeSigned({env,sql,q,lit:q,
      roles:{OWNER:actor(accountActor),OUTSIDER:actor(packageActor)}});
  } finally {
    sql(`BEGIN;
      ${added?"DELETE FROM public.locations WHERE id=81247;":""}
      DROP POLICY c34_b14_p20a_temporary_signed_insert_gate ON public.inventory_items;
      DROP FUNCTION public.${rpc}(uuid);
      DROP TABLE ${ledger};
      NOTIFY pgrst,'reload schema';
      COMMIT;`);
    assert.equal(before(),baseline,"P20 changed locations, inventory triggers or functions");
  }
}
