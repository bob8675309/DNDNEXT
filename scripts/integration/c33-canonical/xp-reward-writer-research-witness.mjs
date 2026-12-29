import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { planXpReward } from "../../research/c33-xp-reward-allocation-candidate.mjs";

export async function verifySignedXpRewardResearch({pg,uuid,fighter,snapshot,owner,editor,admin,inventory,outsider}) {
  for(const [key,value] of Object.entries({
    CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"55624",PGDATABASE:"postgres",
    DNDNEXT_PROGRESS_READER_LOCAL_URL:"http://127.0.0.1:54321",
    DNDNEXT_PROGRESS_READER_PROFILE_CONFIRM:"DISPOSABLE_SOURCE_COMPLETE_LOCAL_PG17_ONLY",
  })) assert.equal(process.env[key],value,key);
  assert.equal(process.env.PGSERVICE,undefined);
  assert.equal(process.env.PGHOSTADDR,undefined);
  const signature="public.c33_apply_xp_reward_research_v1(uuid,text,text,text,uuid[],text)";
  const endpoint="c33_apply_xp_reward_research_v1";
  const original=pg("SELECT md5(pg_get_functiondef('public.add_character_xp_v1(uuid,bigint,text)'::regprocedure))");
  assert.equal(original,"5f0da6cff0c2ea57cf344edd83a63516");
  assert.equal(pg("SELECT to_regnamespace('c33_reward_research') IS NULL AND to_regprocedure('"+signature+"') IS NULL"),"t");
  const rows=(table,where="true")=>JSON.parse(pg("SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]') FROM "+table+" t WHERE "+where));
  const sessions=()=>rows("public.character_level_up_sessions");
  const initial=snapshot(), initialSessions=sessions();
  const siblings=initial[6].filter(r=>r.character_id!==fighter.id&&r.created_by===owner.id&&r.class_level===1&&r.experience_points===0);
  assert.equal(siblings.length,1);
  const wizard=siblings[0].character_id;
  assert.equal(initial[6].find(r=>r.character_id===fighter.id).experience_points,899);
  const install=["reward-persistence-research.sql","xp-reward-writer-research.sql"].map(f=>readFileSync("scripts/integration/c33-canonical/"+f,"utf8")).join("\n");
  pg("BEGIN;\n"+install+"\nNOTIFY pgrst,'reload schema';\nCOMMIT;");
  try {
    const ledger=()=>[rows("c33_reward_research.reward_requests"),rows("c33_reward_research.reward_recipients"),rows("c33_reward_research.milestone_entitlements"),rows("c33_reward_research.milestone_resolutions")];
    const initialLedger=ledger();
    assert.deepEqual(initialLedger,[[],[],[],[]]);
    assert.equal(pg("SELECT has_function_privilege('anon','"+signature+"'::regprocedure,'EXECUTE')"),"f");
    assert.equal(pg("SELECT has_function_privilege('authenticated','"+signature+"'::regprocedure,'EXECUTE')"),"t");
    assert.equal(pg("SELECT has_schema_privilege('authenticated','c33_reward_research','USAGE')"),"f");
    const request=(overrides={})=>({p_request_id:randomUUID(),p_operation:"award",p_distribution:"split",p_amount:"101",p_recipient_ids:[fighter.id,wizard],p_reason:"  Fixture earned reward  ",...overrides});
    const denied=async(actor,args)=>{
      const before=[snapshot(),sessions(),ledger()];
      const response=await actor.who.rpc(endpoint,args);
      assert.equal(response.data,null);
      assert.equal(response.error?.code,"42501");
      assert.deepEqual([snapshot(),sessions(),ledger()],before);
    };
    // Wait only on the existing read-only endpoint; the research writer is
    // never retried after an uncertain write response.
    const read=await owner.who.rpc("get_character_progression_v1",{p_character_id:fighter.id});
    assert.ifError(read.error);
    await denied(editor,request());
    await denied(inventory,request({p_recipient_ids:[fighter.id]}));
    await denied(outsider,request({p_recipient_ids:[fighter.id]}));
    console.log("PASS C33-REWARD-XP-ATOMIC-DENIAL ordinary editor mixed-recipient and inventory/unrelated requests leave both canonical and receipt state unchanged");

    const run=async(actor,args,expected)=>{
      const before=ledger();
      const result=await actor.who.rpc(endpoint,args);
      assert.ifError(result.error);
      const receipt=result.data;
      assert.deepEqual([receipt.requestId,receipt.actorId,receipt.operation],[args.p_request_id,actor.id,args.p_operation==="award"?"xp_award":"xp_remove"]);
      assert.ok(Number.isFinite(Date.parse(receipt.recordedAt)));
      assert.equal(receipt.worldTimeStatus,receipt.worldTime===null?"unavailable":"available");
      const allocation=planXpReward({operation:args.p_operation,distribution:args.p_distribution,amount:args.p_amount,recipientIds:args.p_recipient_ids});
      assert.deepEqual(receipt.recipients.map(r=>[r.characterId,r.requestedDelta]),allocation.allocations.map(r=>[r.characterId,r.requestedDelta]));
      assert.deepEqual(receipt.recipients.map(r=>r.xpAfter),expected);
      const [requests,recipients,entitlements,resolutions]=ledger();
      assert.equal(requests.length,before[0].length+1);
      assert.equal(recipients.length,before[1].length+expected.length);
      assert.deepEqual([entitlements,resolutions],[[],[]]);
      const stored=requests.find(r=>r.request_id===args.p_request_id&&r.actor_id===actor.id);
      assert.equal(stored.reason,args.p_reason.trim());
      assert.equal(Date.parse(stored.recorded_at),Date.parse(receipt.recordedAt));
      assert.equal(stored.world_time_status,receipt.worldTimeStatus);
      assert.equal(stored.world_time===null,receipt.worldTime===null);
      if(stored.world_time!==null) assert.equal(Date.parse(stored.world_time),Date.parse(receipt.worldTime));
      for(const item of receipt.recipients){
        const row=recipients.find(r=>r.request_id===args.p_request_id&&r.character_id===item.characterId);
        assert.deepEqual([row.actor_id,row.canonical_event_id,String(row.requested_delta),String(row.xp_before),String(row.xp_after)],[actor.id,item.eventId,item.requestedDelta,item.xpBefore,item.xpAfter]);
        const [event]=rows("public.character_level_events","id="+uuid(item.eventId));
        assert.deepEqual([event.created_by,event.character_id,event.event_type,event.from_level,event.to_level,String(event.xp_before),String(event.xp_after),event.details.rewardRequestId],[actor.id,item.characterId,"xp_changed",event.from_level,event.from_level,item.xpBefore,item.xpAfter,args.p_request_id]);
        assert.equal(Date.parse(event.created_at),Date.parse(receipt.recordedAt));
        const [progress]=rows("public.character_progression","character_id="+uuid(item.characterId));
        assert.equal(String(progress.experience_points),item.xpAfter);
      }
      return receipt;
    };
    const award=await run(owner,request(),["950","50"]);
    assert.equal(award.recipients[0].requestedDelta,"51");
    assert.equal(award.recipients[1].requestedDelta,"50");
    console.log("PASS C33-REWARD-XP-PARTY signed owner split 101 XP across genuine Fighter/Wizard; exact 51/50 persisted with receipt/event links");
    await run(editor,request({p_operation:"remove",p_distribution:"each",p_amount:"51",p_recipient_ids:[fighter.id]}),["899"]);
    await run(owner,request({p_operation:"remove",p_distribution:"each",p_amount:"1000",p_recipient_ids:[wizard]}),["0"]);
    await run(admin,request({p_distribution:"each",p_amount:"1",p_recipient_ids:[fighter.id]}),["900"]);
    await run(admin,request({p_operation:"remove",p_distribution:"each",p_amount:"1",p_recipient_ids:[fighter.id]}),["899"]);
    console.log("PASS C33-REWARD-XP-CORRECTION signed editor and owner deductions including zero floor, plus ordinary administrator award/correction");
    const after=snapshot(), [requests,recipients]=ledger();
    assert.equal(requests.length,5);
    assert.equal(recipients.length,6);
    const strip=row=>Object.fromEntries(Object.entries(row).filter(([k])=>k!=="updated_at"));
    assert.deepEqual(after[6].map(strip),initial[6].map(strip));
    const oldIds=new Set(initial[7].map(e=>e.id));
    assert.deepEqual(after[7].filter(e=>oldIds.has(e.id)),initial[7]);
    assert.deepEqual(after[7].filter(e=>!oldIds.has(e.id)).map(e=>e.id).sort(),recipients.map(r=>r.canonical_event_id).sort());
    for(let i=0;i<initial.length;i++) if(i!==6&&i!==7) assert.deepEqual(after[i],initial[i]);
    assert.deepEqual(sessions(),initialSessions);
    console.log("PASS C33-REWARD-XP-AUDIT five receipts and six linked canonical events with server actor/time; final progression, original history, sessions and other protected state retained");
  } finally {
    pg("BEGIN; DROP FUNCTION "+signature+"; DROP SCHEMA c33_reward_research CASCADE; NOTIFY pgrst,'reload schema'; COMMIT;");
  }
  assert.equal(pg("SELECT to_regnamespace('c33_reward_research') IS NULL AND to_regprocedure('"+signature+"') IS NULL"),"t");
  assert.equal(pg("SELECT md5(pg_get_functiondef('public.add_character_xp_v1(uuid,bigint,text)'::regprocedure))"),original);
  console.log("PASS C33-REWARD-XP-CLEANUP research endpoint and ledger removed; original XP body unchanged; disposable character/event teardown remains required");
}
