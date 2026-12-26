// Historical fixture provenance and signed-receipt projection. No production access.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {projectVitalityShadow} from "./lib/vitalityShadow.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const pinned={
  "scripts/fixtures/generate_eldritch_blast_local_auth_fixture.mjs": "068915cbb42ec53a238b7b8782171d4cea70fbd6",
  "scripts/test_eldritch_blast_local_auth.mjs": "18a1add79e10876332ecb7febd39085dabce42ea",
  "scripts/lib/eldritchBlastSignedInAssertions.mjs": "ac8243452d2d880f4274744316d81ee7beaa4034",
  "scripts/fixtures/eldritch_blast_candidate_pg16.sql": "847bceefaf32c7160a9bb8f56b693c390bda2214",
  "scripts/fixtures/eldritch_blast_production_damage_pg17.sql": "46651a2fc13b0b5471d58b57ef9ce654611da7c2",
  "scripts/fixtures/eldritch_blast_production_targeting_pg17.sql": "3d862dd2d13207dcc953698fc9b32bff2889655e",
  "scripts/fixtures/eldritch_blast_production_profile_pg17.sql": "bfb719792e36729d4693de33f77011f9eaec8773",
  "scripts/fixtures/eldritch_blast_activate_profile_pg17.sql": "e9a17e5a053ef90337160495f08b4e00404022d2",
  "scripts/fixtures/eldritch_blast_activate_targeting_pg17.sql": "a6f4376c92eeb5945c545eef6896a4b1c51f2c77",
  "sql/candidates/20261029_eldritch_blast_atomic_candidate.sql": "a41e34c545e7c84c607b383061847b048fa1a764",
  "sql/candidates/20261030_warlock_cantrip_damage_bonus_candidate.sql": "6530385a146685bfd58bc1d2bf4659729d600dce",
  "sql/candidates/20261030_eldritch_blast_authenticated_bridge_candidate.sql": "26f26401b7e2e0522f85b25e1293e00a252a0c7a",
  "sql/candidates/20261031_tactical_spell_profile_known_metadata_candidate.sql": "c5eb49b26b1bc1b84f3a23f177d01e8998ef58e5",
  "scripts/fixtures/eldritch_blast_candidate_race.sh": "cbdca229d49602c0f3b1e5fd6f020a266aa477bb",
  "scripts/fixtures/eldritch_blast_lock_contention.sh": "94e1c0eb4aab4e59e0875c0d30dda2c9050344cf",
  "scripts/fixtures/eldritch_blast_pending_lock_timeout.sh": "0bf7b5c619c8ceed487bfcfc59eeb7923d3c8cca",
  "scripts/fixtures/eldritch_blast_auth_bridge_pg16.sql": "2da2d583243b662f9ea6d6f01a71a94cab66925c"
};
const target="00000000-0000-0000-0000-000000000021";
const blob=path=>{
 const bytes=readFileSync(path);
 return createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
};
assert.equal(blob(resolve(root,"scripts/lib/eldritchBlastSignedInAssertions.mjs")),
 pinned["scripts/lib/eldritchBlastSignedInAssertions.mjs"],"main signed readback assertions differ");
function verify(rootPath){
 for(const [p,expected] of Object.entries(pinned))assert.equal(blob(resolve(rootPath,p)),expected,p);
 console.log("PASS 17 exact historical #309/#312 fixture blobs and current signed assertions");
}

// Only examine completed, signed fixture receipts; original harness makes the
// authoritative RLS/permission assertions. We do not derive affinity inputs
// from the damage result: they are the known fixture conditions established
// by the pinned harness before the two distinct signed casts.
function verifyReceipt(receipt, immune){
 assert.equal(receipt.count,1,"exactly one command ledger row");
 assert.deepEqual(receipt.detail,receipt.ledger,"command result and combat log differ");
 const cast=receipt.detail;
 assert.equal(cast.spellKey.toLowerCase(),"eldritch-blast|xphb");
 assert.equal(cast.slotLevel,null);
 assert.equal(cast.actionType,"action");
 assert.equal(cast.beamCount,2);
 assert.deepEqual(cast.targetIds,[target,target]);
 assert.equal(cast.beams.length,2);
 // 200 HP/4 temporary HP are explicitly seeded in original signed harness;
 // max HP is a research bound only (the reduced participant table lacks it).
 let state={id:target,hp:200,maxHp:200,tempHp:4,defeated:false};
 for(const beam of cast.beams){
   assert.equal(beam.targetId,target);
   assert.equal(beam.hit,true);
   const d=beam.damage;
   assert.equal(d.damageType,"force");
   assert.equal(d.rawDamage,beam.rawDamage);
   assert.equal(d.equipmentResistance,true);
   assert.equal(d.resistant,true);
   assert.equal(d.immune,immune);
   assert.equal(d.vulnerable,true);
   assert.equal(d.flatReductionAvailable,3);
   assert.deepEqual(d.mitigationSources,["CI Force Ward"]);
   const expected=projectVitalityShadow(state,{kind:"damage",amount:beam.rawDamage,damageType:"force",
      mitigation:{damageType:"force",resistant:false,equipmentResistance:true,immune,vulnerable:true,flatReduction:3}});
   const r=expected.result;
   assert.deepEqual([d.damageAfterResistance,d.flatReductionApplied,d.damageAfterFlatReduction,d.damage],
     [r.afterResistance,r.flatApplied,r.afterFlat,r.damage],"shared projection vs database typed mitigation");
   assert.deepEqual([d.targetHp,d.targetTempHp,d.defeated],[expected.state.hp,expected.state.tempHp,expected.state.defeated],
      "shared projection vs database sequential vitality");
   state=expected.state;
 }
}
function selectReceipts(rows){
 assert.ok(Array.isArray(rows)&&rows.length>0&&rows.length<=1000);
 const matching=rows.filter(r=>r.detail?.beamCount===2&&
   r.detail.targetIds?.length===2&&r.detail.targetIds.every(x=>x===target)&&
   r.detail.beams?.length===2&&r.detail.beams.every(b=>b.hit&&b.damage?.equipmentResistance===true&&b.damage?.vulnerable===true));
 const ward=matching.find(r=>r.detail.beams.every(b=>b.damage.immune===false));
 const immune=matching.find(r=>r.detail.beams.every(b=>b.damage.immune===true));
 assert.ok(ward&&immune,"missing signed ward/immunity receipts");
 assert.notEqual(ward.detail.requestId,immune.detail.requestId);
 verifyReceipt(ward,false);verifyReceipt(immune,true);
 console.log("PASS shared vitality projection vs signed SQL receipts: 2 casts, 4 sequential beams, exact ledger/log parity");
}
function selfTest(){
 const make=(immune,id)=>{
  // Independent fixed arithmetic: raw 15 -> floor(15/2)=7 -> 4 -> 8;
  // second raw 7 -> 3 -> 0. First hit consumes 4 temp and 4 HP.
  const beams=[15,7].map((raw,i)=>({targetId:target,hit:true,rawDamage:raw,
    damage:{damageType:"force",rawDamage:raw,equipmentResistance:true,resistant:true,immune,vulnerable:true,
      flatReductionAvailable:3,mitigationSources:["CI Force Ward"],damageAfterResistance:immune?0:i?3:7,
      flatReductionApplied:immune?0:3,damageAfterFlatReduction:immune?0:i?0:4,damage:immune?0:i?0:8,
      targetHp:immune?200:196,targetTempHp:immune?4:0,defeated:false}}));
  const detail={spellKey:"eldritch-blast|XPHB",slotLevel:null,actionType:"action",beamCount:2,targetIds:[target,target],beams,requestId:id};
  return {count:1,detail,ledger:structuredClone(detail)};
 };
 const ward=make(false,"ward"),immune=make(true,"immune");
 // Call the exact same checking path but label synthetic separately.
 verifyReceipt(ward,false);verifyReceipt(immune,true);
 const mutate=[
   r=>r.count=2,r=>r.ledger.beamCount=1,
   r=>{r.detail.beams[0].damage.targetHp++;r.ledger=structuredClone(r.detail);},
   r=>{r.detail.beams[0].damage.damage++;r.ledger=structuredClone(r.detail);},
   r=>{r.detail.beams[1].damage.targetTempHp=1;r.ledger=structuredClone(r.detail);},
   r=>{r.detail.beams[0].damage.immune=true;r.ledger=structuredClone(r.detail);}
 ];
 for(const change of mutate){const bad=structuredClone(ward);change(bad);assert.throws(()=>verifyReceipt(bad,false));}
 console.log("PASS synthetic receipt-checker self-test: two casts, six negative controls; not signed acceptance");
}
function readSigned(){
 const e=process.env;
 assert.ok(e.GITHUB_ACTIONS==="true"&&e.CI==="true"&&e.DNDNEXT_EB_LOCAL_CI_CONFIRM==="CI_DISPOSABLE_LOCAL_ONLY"
  &&e.PGHOST==="127.0.0.1"&&e.PGPORT==="54322"&&e.PGDATABASE==="postgres"&&e.PGUSER==="postgres"&&e.PGPASSWORD==="postgres"
  &&e.DNDNEXT_EB_LOCAL_URL==="http://127.0.0.1:54321","refusing non-disposable connection");
 // Read only, explicit local endpoint, no credential or receipt output.
 const q=`select coalesce(json_agg(json_build_object('detail',l.detail,'count',
   (select count(*) from public.encounter_command_requests r where r.request_id::text=l.detail->>'requestId'),
   'ledger',(select r.result from public.encounter_command_requests r where r.request_id::text=l.detail->>'requestId'))
   order by l.id),'[]'::json) from public.encounter_combat_log l where lower(l.detail->>'spellKey')='eldritch-blast|xphb';`;
 const result=spawnSync("psql",["-X","-w","-h","127.0.0.1","-p","54322","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1","-qAt","-c",q],
   {encoding:"utf8",env:{...e,PGOPTIONS:"-c default_transaction_read_only=on"}});
 assert.equal(result.status,0,"disposable read-only receipt query failed");
 selectReceipts(JSON.parse(result.stdout));
}
const [mode,folder]=process.argv.slice(2);
if(mode==="--verify"){assert.ok(folder);verify(folder);}
else if(mode==="--signed")readSigned();
else if(mode==="--self-test")selfTest();
else throw Error("Use --verify <historical checkout>, --self-test, or --signed in disposable CI");
