import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fullFighterProjection } from "../../research/c33-fighter-source-projection.mjs";
import { normalizeWrappedClassFeatureReferences } from "../../research/c33-class-feature-reference-candidate.mjs";

// End-of-fixture research import only. No production importer changes, no
// synthetic review approval and no level-up session or completion calls.
export async function verifyForgeCatalogueImport({pg, uuid, fighter, snapshot, owner, admin, outsider}) {
  for (const [key, value] of Object.entries({
    CI: "true", GITHUB_ACTIONS: "true", PGHOST: "127.0.0.1", PGPORT: "55624",
    PGDATABASE: "postgres", DNDNEXT_PROGRESS_READER_LOCAL_URL: "http://127.0.0.1:54321",
    DNDNEXT_PROGRESS_READER_PROFILE_CONFIRM: "DISPOSABLE_SOURCE_COMPLETE_LOCAL_PG17_ONLY",
  })) assert.equal(process.env[key], value, key);
  assert.equal(process.env.PGSERVICE, undefined);
  assert.equal(process.env.PGHOSTADDR, undefined);
  const pinned = (path, hash) => {
    assert.equal(execFileSync("git", ["hash-object", path], {encoding:"utf8"}).trim(), hash, path);
    return readFileSync(path,"utf8");
  };
  const foundation = pinned("sql/20260710_02_character_progression_foundation.sql","b1b9781e06e9210a30c520b7f531bce7cbdbd82a");
  const grants = pinned("sql/20260710_03_character_progression_rpc_grants.sql","946a105d5894ddadf12fb2aa0e6d42980974d985");
  const adminSource = pinned("sql/20260617_02_npc_forge_foundation_v1.sql","76b57620d3dfcc5b91b6983f5e838df1c97f2377");
  const preferred = pinned("sql/20260711_01_canonical_spell_class_and_character_option_catalogs.sql","43e6261e4dd906d713e4a53150b37e0a5d1e6abc");
  const extract = (s, re) => {
    const matches = [...s.matchAll(re)];
    assert.equal(matches.length, 1, String(re));
    return matches[0][0];
  };
  const fn = (s, name, delimiter = "$$") => {
    const start = s.indexOf("create or replace function " + name + "(");
    assert.ok(start >= 0, name);
    const end = s.indexOf(delimiter + ";", start);
    assert.ok(end > start, name);
    return s.slice(start,end+delimiter.length+1);
  };
  const definitions = [
    [fn(adminSource,"private.require_character_admin_v1","$function$"),"private.require_character_admin_v1()","$function$"],
    [fn(foundation,"private.seed_class_spell_slots_v1"),"private.seed_class_spell_slots_v1(text,text,integer)","$$"],
    [fn(foundation,"public.import_class_progression_batch_v1"),"public.import_class_progression_batch_v1(jsonb)","$$"],
    [fn(preferred,"public.character_source_priority_v1"),"public.character_source_priority_v1(text)","$$"],
    [fn(preferred,"public.is_preferred_class_version_v1"),"public.is_preferred_class_version_v1(uuid)","$$"],
  ];
  const view = extract(preferred,/create or replace view public\.class_catalog_preferred[\s\S]*?;/gi);
  const viewGrant = extract(preferred,/grant select on public\.class_catalog_preferred to anon, authenticated;/gi);
  const importRevoke = extract(grants,/revoke execute on function public\.import_class_progression_batch_v1\(jsonb\) from public, anon;/gi);
  const importGrant = extract(grants,/grant execute on function public\.import_class_progression_batch_v1\(jsonb\) to authenticated;/gi);
  pg(["BEGIN;",...definitions.slice(0,4).map(d=>d[0]),view,viewGrant,definitions[4][0],importRevoke,importGrant,"NOTIFY pgrst,'reload schema';","COMMIT;"].join("\n"));
  for (const [definition,signature,delimiter] of definitions) {
    const body = definition.split(delimiter)[1];
    assert.equal(pg("SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='"+signature+"'::regprocedure"),
      createHash("sha256").update(body).digest("hex"),signature);
  }
  const signature = "'public.import_class_progression_batch_v1(jsonb)'::regprocedure";
  assert.equal(pg("SELECT has_function_privilege('anon',"+signature+",'EXECUTE')"),"f");
  assert.equal(pg("SELECT has_function_privilege('authenticated',"+signature+",'EXECUTE')"),"t");
  assert.equal(pg("SELECT prosecdef FROM pg_proc WHERE oid="+signature),"t");
  assert.match(pg("SELECT pg_get_viewdef('public.class_catalog_preferred'::regclass,true)"),/character_source_priority_v1/i);
  assert.equal(pg("SELECT 'security_invoker=true'=ANY(reloptions) FROM pg_class WHERE oid='public.class_catalog_preferred'::regclass"),"t");
  console.log("PASS C33-FORGE-CATALOGUE-SOURCE pinned original controlled import, admin and slot helpers, preferred selector and security-invoker view");

  const raw = fullFighterProjection();
  const normalized = normalizeWrappedClassFeatureReferences(raw,"class-fighter.json");
  const payload = { class_progressions:[normalized] };
  assert.deepEqual([normalized.class_key,normalized.source,normalized.hit_die],["fighter","XPHB",10]);
  assert.equal(Object.values(normalized.class_features_by_level).flat().length,27);
  assert.equal(Object.keys(normalized.class_features_by_level).length,20);
  assert.equal(Object.hasOwn(normalized,"raw_payload"),false);
  const classId = uuid(fighter.classId);
  const rows = (table, where="true") => JSON.parse(pg("SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]') FROM public."+table+" t WHERE "+where));
  const protectedState = () => [snapshot(),rows("character_level_up_sessions")];
  const catalogue = () => [rows("class_catalog"),rows("class_level_progression")];
  const before = protectedState();
  const initial = catalogue();
  const unrelated = () => [rows("class_catalog","id<>"+classId),rows("class_level_progression","class_id<>"+classId)];
  const other = unrelated();
  // Wait only for the read-only schema-cache probe, never retry a write.
  let probe;
  for (let attempt=0;attempt<20;attempt++) {
    probe = await owner.who.rpc("is_preferred_class_version_v1",{p_class_id:fighter.classId});
    if (!probe.error) break;
    assert.equal(probe.error.code,"PGRST202");
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  assert.ifError(probe.error);
  assert.equal(probe.data,true);
  for (const actor of [owner,outsider]) {
    const result=await actor.who.rpc("import_class_progression_batch_v1",{p_payload:payload});
    assert.equal(result.data,null);
    assert.equal(result.error?.code,"42501");
    assert.deepEqual(catalogue(),initial);
    assert.deepEqual(protectedState(),before);
  }
  console.log("PASS C33-FORGE-CATALOGUE-ACL ordinary signed non-administrators cannot import; catalogue and character state unchanged");

  const imported=await admin.who.rpc("import_class_progression_batch_v1",{p_payload:payload});
  assert.ifError(imported.error);
  assert.deepEqual(imported.data,{classes:1});
  const [stored]=rows("class_catalog","id="+classId);
  assert.deepEqual([stored.id,stored.class_key,stored.source,stored.ruleset,stored.hit_die],[fighter.classId,"fighter","XPHB","2024",10]);
  assert.deepEqual(stored.raw_payload,normalized);
  assert.deepEqual(stored.class_features_by_level,normalized.class_features_by_level);
  const levelRows=rows("class_level_progression","class_id="+classId).sort((a,b)=>a.class_level-b.class_level);
  assert.equal(levelRows.length,20);
  for (const [i,row] of levelRows.entries()) {
    const level=i+1;
    assert.equal(row.class_level,level);
    assert.equal(row.proficiency_bonus,2+Math.floor(i/4));
    assert.equal(row.xp_threshold,Number(pg("SELECT public.xp_threshold_for_level_v1("+level+")")));
    assert.deepEqual(row.features,normalized.class_features_by_level[String(level)]);
    assert.deepEqual(row.raw_payload,{source:"5etools_class_progression"});
    assert.deepEqual(row.spell_slots,[]);
  }
  assert.equal(levelRows.flatMap(row=>row.features).length,27);
  assert.deepEqual(unrelated(),other);
  assert.deepEqual(protectedState(),before);
  console.log("PASS C33-FORGE-CATALOGUE-IMPORT signed admin imported bounded public mechanical projection through original RPC; 20 levels and 27 references persisted with unchanged character and unrelated catalogue data");
  const read=await owner.who.rpc("get_character_progression_v1",{p_character_id:fighter.id});
  assert.ifError(read.error);
  assert.deepEqual([read.data.progression.class_level,read.data.xp.current,read.data.progression.pending_level_up],[2,899,false]);
  const {raw_payload,...next}=levelRows[2];
  assert.deepEqual(read.data.nextLevel,next);
  assert.deepEqual(next.features,[{classFeature:"Fighter Subclass|Fighter|XPHB|3",gainSubclassFeature:true,name:"Fighter Subclass",level:3}]);
  const preferredResult=await owner.who.rpc("is_preferred_class_version_v1",{p_class_id:fighter.classId});
  assert.ifError(preferredResult.error);
  assert.equal(preferredResult.data,true);
  assert.deepEqual(protectedState(),before);
  console.log("PASS C33-FORGE-CATALOGUE-READBACK guarded Class reader sees imported level-three subclass reference; no session or advancement mutation");
}
