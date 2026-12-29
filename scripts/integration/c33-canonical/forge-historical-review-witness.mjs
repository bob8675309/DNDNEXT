import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { normalizeWrappedClassFeatureReferences } from "../../research/c33-class-feature-reference-candidate.mjs";
import { fullFighterProjection } from "../../research/c33-fighter-source-projection.mjs";

// Historical PUBLIC composition only. The recovered choice-gap wrapper is
// not identical to this public August 27 version. No current-source parity,
// approved production catalogue, or completion authority is implied.
export async function verifyHistoricalForgeReview({pg, uuid, fighter, snapshot, owner, editor, admin}) {
  for (const [key,value] of Object.entries({
    CI:"true", GITHUB_ACTIONS:"true", PGHOST:"127.0.0.1", PGPORT:"55624", PGDATABASE:"postgres",
    DNDNEXT_PROGRESS_READER_LOCAL_URL:"http://127.0.0.1:54321",
    DNDNEXT_PROGRESS_READER_PROFILE_CONFIRM:"DISPOSABLE_SOURCE_COMPLETE_LOCAL_PG17_ONLY",
  })) assert.equal(process.env[key],value,key);
  assert.equal(process.env.PGSERVICE,undefined);
  assert.equal(process.env.PGHOSTADDR,undefined);
  const pinned = (path, hash) => {
    assert.equal(execFileSync("git",["hash-object",path],{encoding:"utf8"}).trim(),hash,path);
    return readFileSync(path,"utf8");
  };
  const july = pinned("sql/20260710_07_transactional_level_up_completion.sql","4a39927c667fab9a2dd87ef1785aadb785e47d38");
  const august15 = pinned("sql/20260808_15_level_up_review_fail_closed_choice_deltas.sql","aa71d3dc8cad6e679bdd95b32f857207621597cb");
  const august19 = pinned("sql/20260808_19_source_aware_level_up_spell_access.sql","ba4443302d37bb99532695e438bd1c0d0f1e4e5c");
  const august27 = pinned("sql/20260808_27_earned_subclass_choice_progression.sql","291a72ea85a70854f1623b8a05d09b042bf63022");
  const fn=(s,name,delimiter="$$")=>{
    const start=s.indexOf("create or replace function "+name+"(");
    assert.ok(start>=0,name);
    const end=s.indexOf(delimiter+";",start);
    assert.ok(end>start,name);
    return [s.slice(start,end+delimiter.length+1),delimiter];
  };
  const definitions=[
    [fn(july,"private.highest_spell_level_from_slots_v1"),"private.highest_spell_level_from_slots_v1(jsonb)"],
    [fn(july,"private.level_has_feature_v1"),"private.level_has_feature_v1(jsonb,text)"],
    [fn(august19,"private.unsupported_level_choice_features_v1"),"private.unsupported_level_choice_features_v1(jsonb)"],
    [fn(august27,"private.level_up_persistent_choice_gaps_base_v1"),"private.level_up_persistent_choice_gaps_base_v1(text,text,integer,integer)"],
    [fn(august27,"private.level_up_persistent_choice_gaps_v1"),"private.level_up_persistent_choice_gaps_v1(text,text,integer,integer)"],
    [fn(august15,"public.begin_character_level_up_v1","$function$"),"public.begin_character_level_up_v1(uuid)"],
    [fn(july,"public.get_character_level_up_review_v1"),"public.get_character_level_up_review_v1(uuid)"],
  ];
  const endpointAcl=()=>pg("SELECT jsonb_object_agg(proname,proacl) FROM pg_proc WHERE oid IN ('public.begin_character_level_up_v1(uuid)'::regprocedure,'public.get_character_level_up_review_v1(uuid)'::regprocedure)");
  const beforeAcl=JSON.parse(endpointAcl());
  // Reuse the retained signed fixture's original endpoint grants. Do not
  // install a completion function or replace any existing permission helper.
  pg(["BEGIN;",...definitions.map(d=>d[0][0]),"COMMIT;"].join("\n"));
  assert.deepEqual(JSON.parse(endpointAcl()),beforeAcl);
  for(const [[definition,delimiter],signature] of definitions){
    const actual=pg("SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='"+signature+"'::regprocedure");
    assert.equal(actual,createHash("sha256").update(definition.split(delimiter)[1]).digest("hex"),signature);
  }
  for(const name of ["begin_character_level_up_v1","get_character_level_up_review_v1"]){
    const sig="'public."+name+"(uuid)'::regprocedure";
    assert.equal(pg("SELECT has_function_privilege('anon',"+sig+",'EXECUTE')"),"f");
    assert.equal(pg("SELECT has_function_privilege('authenticated',"+sig+",'EXECUTE')"),"t");
  }
  console.log("PASS C33-FORGE-HISTORICAL-REVIEW-SOURCE pinned public August review and helpers, July 07 getter; retained endpoint ACL; recovered wrapper parity explicitly held");

  const rowId=uuid(fighter.classId);
  const rows=(table,where="true")=>JSON.parse(pg("SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]') FROM public."+table+" t WHERE "+where));
  const sessions=()=>rows("character_level_up_sessions");
  const unrelated=()=>[rows("class_catalog","id<>"+rowId),rows("class_level_progression","class_id<>"+rowId)];
  const protectedBefore=snapshot(), sessionsBefore=sessions(), otherBefore=unrelated();
  const args={p_character_id:fighter.id};
  const rpc=async(actor,name,params=args)=>{
    const result=await actor.who.rpc(name,params);
    assert.ifError(result.error);
    return result.data;
  };

  // One immutable public source GET, no credentials or uploaded contents.
  // The input is never committed, printed or attached as an artifact.
  const upstream="https://raw.githubusercontent.com/5etools-mirror-3/5etools-src/ac1c045bb5bf3eb7cf1cfb85fcbee71b5d455fc4/data/class/class-fighter.json";
  const rawBytes=execFileSync("curl",["--fail","--silent","--show-error","--proto","=https","--max-time","35",upstream],{timeout:40000,maxBuffer:2*1024*1024});
  assert.equal(execFileSync("git",["hash-object","--stdin"],{input:rawBytes,encoding:"utf8"}).trim(),"9ae216570467c382f5b9c785b3a0fb16137b1fda");
  const records=JSON.parse(rawBytes.toString("utf8")).class.filter(x=>x.name==="Fighter"&&x.source==="XPHB");
  assert.equal(records.length,1);
  const raw=records[0], projection=fullFighterProjection();
  for(const key of Object.keys(projection)) assert.deepEqual(raw[key],projection[key],key);
  const normalized=normalizeWrappedClassFeatureReferences(raw,"class-fighter.json");
  assert.equal(Object.keys(normalized.class_features_by_level).length,20);
  assert.equal(Object.values(normalized.class_features_by_level).flat().length,27);
  assert.ok(Object.keys(normalized.starting_proficiencies).length>0);
  assert.ok(Object.keys(normalized.multiclassing).length>0);
  assert.deepEqual(await rpc(admin,"import_class_progression_batch_v1",{p_payload:{class_progressions:[normalized]}}),{classes:1});
  // Compare the full normalized payload by canonical JSON digest, avoiding
  // dumping unrelated source content if a regression occurs.
  const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==="object"?
    Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
  const digest=value=>createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
  const [stored]=rows("class_catalog","id="+rowId);
  assert.equal(digest(stored.raw_payload),digest(normalized));
  assert.deepEqual(stored.class_features_by_level,normalized.class_features_by_level);
  const levels=rows("class_level_progression","class_id="+rowId).sort((a,b)=>a.class_level-b.class_level);
  assert.equal(levels.length,20);
  for(const row of levels){
    assert.deepEqual(row.features,normalized.class_features_by_level[String(row.class_level)]);
    assert.deepEqual(row.raw_payload,{source:"5etools_class_progression"});
  }
  assert.deepEqual(unrelated(),otherBefore);
  assert.deepEqual(snapshot(),protectedBefore);
  assert.deepEqual(sessions(),sessionsBefore);
  console.log("PASS C33-FORGE-HISTORICAL-REVIEW-IMPORT exact upstream blob normalized from full base class record and imported through original RPC; not historical owner approval");

  const getReview="get_character_level_up_review_v1", begin="begin_character_level_up_v1";
  assert.equal(await rpc(owner,getReview),null);
  const award=await rpc(admin,"add_character_xp_v1",{...args,p_amount:1,p_reason:"Historical review fixture threshold"});
  assert.deepEqual([award.progression.class_level,award.xp.current,award.progression.pending_level_up],[2,900,true]);
  const opened=await rpc(owner,begin);
  assert.equal(opened.metadataReady,true);
  assert.equal(opened.canComplete,true);
  assert.deepEqual([opened.session.character_id,opened.session.created_by,opened.session.from_level,opened.session.to_level,opened.session.status,opened.session.metadata_ready],[fighter.id,owner.id,2,3,"open",true]);
  assert.deepEqual(opened.preview.features,levels[2].features);
  assert.deepEqual(opened.preview.unsupportedChoices,[]);
  assert.deepEqual(opened.preview.persistentChoiceGaps,[]);
  assert.deepEqual(opened.session.required_choices,[
    {key:"hp_method",type:"single",label:"Hit Point Increase",options:["fixed","roll"],required:true,hitDie:10},
    {key:"subclass_name",type:"text",label:"Subclass",required:true},
  ]);
  assert.deepEqual(opened.session.selections,{});
  assert.deepEqual(opened.session.preview,opened.preview);
  assert.deepEqual(sessions().filter(row=>row.status==="open"),[opened.session]);
  console.log("PASS C33-FORGE-HISTORICAL-REVIEW-READY historical public review reports readiness with d10 HP and subclass choices; no completion attempted");
  for(const actor of [owner,editor]){
    const read=await rpc(actor,getReview);
    assert.deepEqual(read,opened);
  }
  console.log("PASS C33-FORGE-HISTORICAL-REVIEW-REOPEN July 07 getter preserves historical ready flag and persisted preview");
  const cancelled=await rpc(owner,"cancel_character_level_up_v1");
  assert.equal(cancelled.id,opened.session.id);
  assert.equal(cancelled.status,"cancelled");
  const correction=await rpc(admin,"add_character_xp_v1",{...args,p_amount:-1,p_reason:"Historical review fixture cleanup"});
  assert.deepEqual([correction.progression.class_level,correction.xp.current,correction.progression.pending_level_up],[2,899,false]);
  assert.equal(await rpc(owner,getReview),null);
  const finalSessions=sessions();
  assert.deepEqual(finalSessions.filter(row=>row.id!==opened.session.id),sessionsBefore);
  assert.equal(finalSessions.length,sessionsBefore.length+1);
  assert.deepEqual(finalSessions.find(row=>row.id===opened.session.id),cancelled);
  const after=snapshot();
  const stripTime=row=>Object.fromEntries(Object.entries(row).filter(([k])=>k!=="updated_at"));
  const beforeProgress=protectedBefore[6].find(row=>row.character_id===fighter.id);
  const afterProgress=after[6].find(row=>row.character_id===fighter.id);
  assert.deepEqual(stripTime(afterProgress),stripTime(beforeProgress));
  const oldIds=new Set(protectedBefore[7].map(row=>row.id));
  const added=after[7].filter(row=>!oldIds.has(row.id));
  assert.equal(added.length,4);
  assert.ok(added.every(row=>row.character_id===fighter.id&&row.from_level===2));
  assert.deepEqual(added.map(row=>row.event_type).sort(),["level_up_review_cancelled","level_up_review_started","xp_changed","xp_changed"]);
  assert.equal(added.find(row=>row.event_type==="level_up_review_started").details.sessionId,opened.session.id);
  assert.equal(added.find(row=>row.event_type==="level_up_review_cancelled").details.sessionId,opened.session.id);
  for(const state of [protectedBefore,after])state[6]=state[6].filter(row=>row.character_id!==fighter.id);
  after[7]=after[7].filter(row=>oldIds.has(row.id));
  assert.deepEqual(after,protectedBefore);
  assert.deepEqual(unrelated(),otherBefore);
  console.log("PASS C33-FORGE-HISTORICAL-REVIEW-PRESERVATION one cancelled session and four expected events; Fighter returns to 899 XP, no permanent advancement or unrelated changes");
}
