// Disposable-only signed read-side composition, after original browser tests.
// No application flag, writer, production migration or hosted SQL.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {randomUUID} from "node:crypto";
import {createClient} from "@supabase/supabase-js";
import {sanitizeReadOnlyProgression} from "../../../utils/c33ProgressionReader.mjs";

const pins={
 "sql/20260710_02_character_progression_foundation.sql":"b1b9781e06e9210a30c520b7f531bce7cbdbd82a",
 "sql/20260710_04_character_xp_level_up_review.sql":"81bce9bec9c59b3b673aeaada913cd054e4b74c7",
 "sql/20260612_90_patch0_crafting_authorization_hardening.sql":"d60b0ded3f94cd9f7db9aa687e72ee0fc589c416",
 "utils/c33ProgressionReader.mjs":"2f19f268e8926a1fdea88f2f49da3c291b20f9b6"
};
const expectedMissing={
 class_catalog:"edition source_file primary_abilities saving_throws caster_progression prepared_spells_formula summary cantrip_progression spells_known_progression spells_known_progression_fixed spells_known_progression_fixed_by_level slot_progression unlock_levels class_features_by_level created_at",
 class_level_progression:"cantrips_known spells_known features choices raw_payload created_at updated_at",
 character_progression:"subclass_name subclass_source level_choices created_at",
 character_level_events:""
};
const readSig="public.get_character_progression_v1(uuid)";
const capSig="public.c33_can_read_progression_research_v1(uuid)";
const predSig="private.c33_can_read_progression_research_v1(uuid)";
const adminSig="private.c33_progression_read_admin_research_v1()";
const displaySig="public.c33_get_class_display_research_v1(uuid)";
const featuresSig="private.c33_class_display_features_research_v1(jsonb)";
// Disposable-only display contract. Keep the original reader as the source
// of truth, but never return its full rows or event history to this consumer.
const displayFeaturesSql=`CREATE FUNCTION private.c33_class_display_features_research_v1(p_features jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('name',name) ORDER BY ord),'[]'::jsonb)
 FROM (
  SELECT ord, left(btrim(CASE jsonb_typeof(value)
   WHEN 'string' THEN split_part(value #>> '{}','|',1)
   WHEN 'object' THEN CASE
    WHEN jsonb_typeof(value->'name')='string' AND value->>'name'<>'' THEN value->>'name'
    WHEN jsonb_typeof(value->'label')='string' AND value->>'label'<>'' THEN value->>'label'
    WHEN jsonb_typeof(value->'title')='string' THEN value->>'title'
    ELSE '' END
   ELSE '' END),180) AS name
  FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_features)='array' THEN p_features ELSE '[]'::jsonb END)
   WITH ORDINALITY AS f(value,ord) WHERE ord<=30
 ) names WHERE name<>'';
$$;`;
const displayReaderSql=`CREATE FUNCTION public.c33_get_class_display_research_v1(p_character_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public,private,auth AS $$
DECLARE r jsonb;
BEGIN
 r := public.get_character_progression_v1(p_character_id);
 IF r->'progression'='null'::jsonb THEN
  RETURN jsonb_build_object('character',jsonb_build_object('id',r#>'{character,id}','name',r#>'{character,name}'),'progression',null);
 END IF;
 RETURN jsonb_build_object(
  'character',jsonb_build_object('id',r#>'{character,id}','name',r#>'{character,name}'),
  'progression',jsonb_build_object('class_level',r#>'{progression,class_level}','subclass_name',r#>'{progression,subclass_name}'),
  'class',jsonb_build_object('class_name',r#>'{class,class_name}','source',r#>'{class,source}'),
  'currentLevel',jsonb_build_object('class_level',r#>'{currentLevel,class_level}','proficiency_bonus',r#>'{currentLevel,proficiency_bonus}',
   'features',private.c33_class_display_features_research_v1(r#>'{currentLevel,features}')),
  'nextLevel',CASE WHEN r->'nextLevel'='null'::jsonb THEN null ELSE jsonb_build_object('class_level',r#>'{nextLevel,class_level}',
   'features',private.c33_class_display_features_research_v1(r#>'{nextLevel,features}')) END,
  'xp',jsonb_build_object('current',r#>'{xp,current}','levelFloor',r#>'{xp,levelFloor}','nextThreshold',r#>'{xp,nextThreshold}','percent',r#>'{xp,percent}'));
END;
$$;`;
const originalFunctions=["private.current_user_is_admin()","private.can_manage_character_progression_v1(uuid)","public.can_manage_character_progression_v1(uuid)","public.xp_threshold_for_level_v1(integer)","public.c34_t46_get_progression_discoveries_v1(uuid)"];
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,"Original source anchor: "+a);return s.replace(a,()=>b);};
function fn(source,name,terminator="\n$$;"){
 const anchor="create or replace function "+name+"(",lower=source.toLowerCase();
 assert.equal(lower.split(anchor).length,2,name);
 const start=lower.indexOf(anchor),end=source.indexOf(terminator,start);
 assert.ok(end>start,name);return source.slice(start,end+terminator.length);
}
export async function verifyInventoryClassReadComposition({origin,buyer,gm,seller,other,sql,q,protectedRows,functionPrints,missingColumns,verifyMount=null}){
 for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",PGDATABASE:"postgres",DNDNEXT_TRANCHE10D_CONFIRM:"DISPOSABLE_10D_PG17_ONLY",DNDNEXT_C33_SCOPE_CONFIRM:"C33_SHARED_SCOPE_LOCAL_ONLY",NEXT_PUBLIC_C33_PROGRESSION_READER:"0",NEXT_PUBLIC_C33_INVENTORY_SHARED_PROFILE:"disposable"}))assert.equal(process.env[k],v,k);
 assert.equal(origin,"http://127.0.0.1:54321");
 assert.ok(!process.env.PGSERVICE&&!process.env.PGHOSTADDR&&process.env.VERCEL!=="1");
 assert.match(sql("SHOW server_version"),/^17\./);
 assert.equal(sql("SELECT current_database()='postgres' AND to_regclass('private.character_creator_attribution') IS NOT NULL AND (SELECT count(*) FROM pg_policy WHERE polrelid='public.inventory_items'::regclass)=4"),"t");
 const [foundation,review,admin]=Object.keys(pins).map(path=>{
  assert.equal(execFileSync("git",["hash-object",path],{encoding:"utf8"}).trim(),pins[path],path);
  return readFileSync(path,"utf8");
 });
 const tables=Object.keys(expectedMissing),adds=[],drops=[];
 for(const table of tables){
  assert.deepEqual(missingColumns[table],expectedMissing[table].split(" ").filter(Boolean),"Census drift: "+table);
  const start=foundation.indexOf("create table if not exists public."+table+" (");
  assert.ok(start>=0,table);const end=foundation.indexOf("\n);",start);assert.ok(end>start,table);
  const lines=foundation.slice(start,end).split("\n").map(l=>l.trim());
  for(const column of missingColumns[table]){
   const matches=lines.filter(l=>l.startsWith(column+" "));
   assert.equal(matches.length,1,table+"."+column);
   adds.push("ALTER TABLE public."+table+" ADD COLUMN "+matches[0].replace(/,$/,"")+";");
   drops.unshift("ALTER TABLE public."+table+" DROP COLUMN "+column+";");
  }
 }
 assert.equal(adds.length,26);
 // Preserve broader manager helpers; use distinct narrow source-derived read authority.
 const adminRead=once(fn(admin,"private.current_user_is_admin","\n$function$;"),"private.current_user_is_admin()","private.c33_progression_read_admin_research_v1()");
 const predicate=once(once(fn(foundation,"private.can_manage_character_progression_v1"),"private.can_manage_character_progression_v1(","private.c33_can_read_progression_research_v1("),"private.current_user_is_admin()","private.c33_progression_read_admin_research_v1()");
 const capability=once(once(fn(review,"public.can_manage_character_progression_v1"),"public.can_manage_character_progression_v1(","public.c33_can_read_progression_research_v1("),"private.can_manage_character_progression_v1(p_character_id)","private.c33_can_read_progression_research_v1(p_character_id)");
 const oldGate="  if auth.uid() is null and not private.current_user_is_admin() then\n    raise exception 'Sign in is required to view character progression.' using errcode = '42501';\n  end if;";
 const newGate="  if auth.uid() is null or private.c33_can_read_progression_research_v1(p_character_id) is not true then\n    raise exception 'You do not have permission to view character progression.' using errcode = '42501';\n  end if;";
 const original=fn(foundation,"public.get_character_progression_v1"),guarded=once(original,oldGate,newGate);
 assert.equal(once(guarded,newGate,oldGate),original);
 const snapshot=()=>sql("BEGIN READ ONLY; SELECT jsonb_build_object('rows',jsonb_build_array("+tables.map(t=>"(SELECT md5(coalesce(string_agg(to_jsonb(r)::text,E'\\n' ORDER BY to_jsonb(r)::text),'')) FROM public."+t+" r)").join(",")+"),'schema',(SELECT jsonb_agg(jsonb_build_object('name',c.relname,'rls',c.relrowsecurity,'force',c.relforcerowsecurity,'acl',c.relacl,'columns',(SELECT jsonb_agg(jsonb_build_array(a.attname,format_type(a.atttypid,a.atttypmod),a.attnotnull,pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attname) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),'constraints',(SELECT jsonb_agg(pg_get_constraintdef(k.oid) ORDER BY k.conname) FROM pg_constraint k WHERE k.conrelid=c.oid),'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.policyname) FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=c.relname)) ORDER BY c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ("+tables.map(q).join(",")+")),'functions',jsonb_build_array("+originalFunctions.map(f=>"(SELECT jsonb_build_array(md5(pg_get_functiondef(oid)),proacl) FROM pg_proc WHERE oid="+q(f)+"::regprocedure)").join(",")+")); COMMIT;");
 const originalState=snapshot(),protectedBefore=protectedRows(),originalPrints=functionPrints();
 const functionAbsent=()=>sql("SELECT "+[readSig,capSig,predSig,adminSig,displaySig,featuresSig].map(s=>"to_regprocedure("+q(s)+") IS NULL").join(" AND "));
 assert.equal(functionAbsent(),"t");
 const selected=q(seller),viewer=q(buyer.id),manager=q(gm.id),classId=q("00000000-0000-0000-0000-000000000001"),eventId=q(randomUUID());
 const discovery="private.c34_t46_progression_discoveries",marker="C33_PRIVATE_PROGRESSION_EVENT_SPECIMEN";
 assert.equal(sql("SELECT role FROM public.user_profiles WHERE id="+manager),"gm");
 assert.equal(sql("SELECT class_name||':'||source FROM public.class_catalog WHERE id="+classId),"Fighter:XPHB");
 const absent=()=>sql("SELECT NOT EXISTS(SELECT 1 FROM public.character_progression WHERE character_id="+selected+") AND NOT EXISTS(SELECT 1 FROM public.character_level_events WHERE character_id="+selected+") AND NOT EXISTS(SELECT 1 FROM public.character_permissions WHERE character_id="+selected+" AND user_id IN ("+viewer+","+manager+")) AND NOT EXISTS(SELECT 1 FROM "+discovery+" WHERE character_id="+selected+" AND viewer_user_id="+viewer+")");
 // Read-only synthetic fixture diagnosis; retain the original refusal to overwrite.
 const baseline=JSON.parse(sql("BEGIN READ ONLY; SELECT jsonb_build_object("+
  "'progression',(SELECT count(*) FROM public.character_progression WHERE character_id="+selected+"),"+
  "'levelEvents',(SELECT count(*) FROM public.character_level_events WHERE character_id="+selected+"),"+
  "'buyerPermissions',(SELECT count(*) FROM public.character_permissions WHERE character_id="+selected+" AND user_id="+viewer+"),"+
  "'gmPermissions',(SELECT count(*) FROM public.character_permissions WHERE character_id="+selected+" AND user_id="+manager+"),"+
  "'buyerDiscoveries',(SELECT count(*) FROM "+discovery+" WHERE character_id="+selected+" AND viewer_user_id="+viewer+")); COMMIT;"));
 console.log("SOURCE C33INVENTORY-CLASS-BASELINE-COUNTS "+JSON.stringify(baseline));
 assert.equal(absent(),"t");
 assert.equal(sql("SELECT count(*) FROM pg_policy WHERE polrelid IN ('public.character_progression'::regclass,'public.character_level_events'::regclass)"),"0");
 assert.equal(sql("SELECT bool_and(NOT relrowsecurity AND NOT relforcerowsecurity) FROM pg_class WHERE oid IN ('public.character_progression'::regclass,'public.character_level_events'::regclass)"),"t");
 // Retain the existing XP helper, check the thresholds needed by this specimen.
 assert.equal(sql("SELECT public.xp_threshold_for_level_v1(2)=300 AND public.xp_threshold_for_level_v1(3)=900"),"t");
 const levels=[];
 for(const level of [2,3]){
  const n=Number(sql("SELECT count(*) FROM public.class_level_progression WHERE class_id="+classId+" AND class_level="+level));
  assert.ok(n===0||n===1,"Ambiguous existing class level");if(n===0)levels.push(level);
 }
 const acl=[adminSig,predSig,capSig,readSig].map(s=>"REVOKE ALL ON FUNCTION "+s+" FROM PUBLIC,anon,authenticated,service_role;");
 acl.push("GRANT EXECUTE ON FUNCTION "+capSig+", "+readSig+" TO authenticated;");
 const read=actor=>actor.client.rpc("get_character_progression_v1",{p_character_id:seller});
 const canRead=actor=>actor.client.rpc("c33_can_read_progression_research_v1",{p_character_id:seller});
 const canManage=actor=>actor.client.rpc("can_manage_character_progression_v1",{p_character_id:seller});
 const ok=r=>{assert.ifError(r.error);return r.data;};
 const deny=async actor=>{assert.equal(ok(await canRead(actor)),false);const r=await read(actor);assert.equal(r.error?.code,"42501");assert.equal(r.data,null);};
 const token=async actor=>{const s=ok(await actor.client.auth.getSession());assert.ok(s.session?.access_token);return s.session.access_token;};
 const buyerJwt=await token(buyer),gmJwt=await token(gm);
 let installed=false,displayInstalled=false;
 try{
  sql(["BEGIN;",...adds,"ALTER TABLE public.character_progression ENABLE ROW LEVEL SECURITY;","ALTER TABLE public.character_level_events ENABLE ROW LEVEL SECURITY;",adminRead,predicate,capability,guarded,...acl,
   ...levels.map(level=>"INSERT INTO public.class_level_progression(class_id,class_level,proficiency_bonus,xp_threshold,spell_slots) VALUES("+classId+","+level+",2,public.xp_threshold_for_level_v1("+level+"),'[]'::jsonb);"),
   "INSERT INTO public.character_progression(character_id,class_id,class_level,experience_points,pending_level_up,created_by,updated_at) VALUES("+selected+","+classId+",2,450,false,"+manager+",now());",
   "INSERT INTO public.character_level_events(id,character_id,event_type,from_level,to_level,xp_before,xp_after,details,created_by,created_at) VALUES("+eventId+","+selected+",'c33_read_specimen',1,2,300,450,jsonb_build_object('private',"+q(marker)+"),"+manager+",now());",
   "COMMIT; NOTIFY pgrst,'reload schema';"].join("\n"));
  installed=true;
  const body=guarded.split("as $$")[1].split("$$;")[0];
  assert.equal(sql("SELECT encode(convert_to(prosrc,'UTF8'),'hex') FROM pg_proc WHERE oid="+q(readSig)+"::regprocedure"),Buffer.from(body,"utf8").toString("hex"));
  assert.equal(sql("SELECT NOT has_function_privilege('anon',"+q(readSig)+",'EXECUTE') AND has_function_privilege('authenticated',"+q(readSig)+",'EXECUTE') AND NOT has_function_privilege('authenticated',"+q(predSig)+",'EXECUTE') AND NOT has_function_privilege('authenticated',"+q(adminSig)+",'EXECUTE')"),"t");
  let ready;
  for(let i=0;i<30;i++){ready=await canRead(buyer);if(ready.error?.code!=="PGRST202")break;await new Promise(r=>setTimeout(r,250));}
  assert.equal(ok(ready),false);await deny(buyer);await deny(gm);
  assert.equal(ok(await canManage(gm)),true,"Existing GM manager must remain authorized");
  const anonymous={client:createClient(origin,process.env.DNDNEXT_TRANCHE10D_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})};
  const anonResult=await read(anonymous);assert.ok(anonResult.error);assert.equal(anonResult.data,null);
  for(const table of ["character_progression","character_level_events"]){
   const direct=await buyer.client.from(table).select("*").eq("character_id",seller);
   if(direct.error)assert.equal(direct.error.code,"42501");else assert.deepEqual(direct.data,[]);
  }
  sql("INSERT INTO "+discovery+"(character_id,viewer_user_id,field_key,revealed,discovery_source,adjudicated_by) VALUES("+selected+","+viewer+",'class',true,'gm_direct',"+manager+");");
  assert.deepEqual(ok(await buyer.client.rpc("c34_t46_get_progression_discoveries_v1",{p_character_id:seller})),{characterId:seller,class:{name:"Fighter",source:"XPHB"}});
  await deny(buyer);
  sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory,can_convert) VALUES("+selected+","+viewer+",false,true,false);");
  await deny(buyer);
  sql("UPDATE public.character_permissions SET can_edit=true WHERE character_id="+selected+" AND user_id="+viewer);
  assert.equal(ok(await canRead(buyer)),true);
  const result=ok(await read(buyer));
  assert.equal(result.character.id,seller);assert.equal(result.progression.class_level,2);
  assert.equal(result.xp.current,450);assert.equal(result.xp.percent,25);
  assert.ok(JSON.stringify(result.events).includes(marker),"Original private event specimen absent");
  const projection=sanitizeReadOnlyProgression(result,seller);
  assert.equal(projection?.progression?.className,"Fighter");assert.equal(projection.progression.level,2);
  assert.ok(!JSON.stringify(projection).includes(marker));
  const otherRead=await buyer.client.rpc("get_character_progression_v1",{p_character_id:other});assert.equal(otherRead.error?.code,"42501");
  sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+selected+" AND user_id="+viewer);
  await deny(buyer);assert.equal(await token(buyer),buyerJwt);
  sql("UPDATE public.user_profiles SET role='admin' WHERE id="+manager);
  assert.equal(ok(await canRead(gm)),true);assert.equal(ok(await read(gm)).character.id,seller);
  sql("UPDATE public.user_profiles SET role='gm' WHERE id="+manager);
  await deny(gm);assert.equal(ok(await canManage(gm)),true);assert.equal(await token(gm),gmJwt);
  assert.deepEqual(functionPrints(),originalPrints);
  console.log("PASS C33INVENTORY-CLASS-COMPOSITION: original reader with separate narrow read predicate; signed editor/admin positive, inventory/discovery/unrelated/GM-without-edit/anon denial, unchanged JWT revocation, private-event projection exclusion, existing GM manager preserved");
  // Second phase: no browser-side filtering as the privacy boundary. The
  // full reader is no longer directly executable by signed clients here.
  sql(["BEGIN;",displayFeaturesSql,displayReaderSql,
   ...[displaySig,featuresSig,readSig].map(s=>"REVOKE ALL ON FUNCTION "+s+" FROM PUBLIC,anon,authenticated,service_role;"),
   "GRANT EXECUTE ON FUNCTION "+displaySig+" TO authenticated;",
   "COMMIT; NOTIFY pgrst,'reload schema';"].join("\n"));
  displayInstalled=true;
  assert.equal(sql("SELECT NOT has_function_privilege('authenticated',"+q(readSig)+",'EXECUTE') AND NOT has_function_privilege('anon',"+q(displaySig)+",'EXECUTE') AND NOT has_function_privilege('authenticated',"+q(featuresSig)+",'EXECUTE') AND has_function_privilege('authenticated',"+q(displaySig)+",'EXECUTE')"),"t");
  const specimen=[" Action Surge|XPHB ",{name:"Second Wind",private:marker},{label:"Tactical Mind",details:marker},{title:"Extra Attack",private:marker},null,42,{}];
  assert.deepEqual(JSON.parse(sql("SELECT private.c33_class_display_features_research_v1("+q(JSON.stringify(specimen))+"::jsonb)")),[{name:"Action Surge"},{name:"Second Wind"},{name:"Tactical Mind"},{name:"Extra Attack"}]);
  const display=(actor,id=seller)=>actor.client.rpc("c33_get_class_display_research_v1",{p_character_id:id});
  const displayDeny=async(actor,id=seller)=>{const r=await display(actor,id);assert.equal(r.error?.code,"42501");assert.equal(r.data,null);};
  let displayReady;
  for(let i=0;i<30;i++){displayReady=await display(buyer);if(displayReady.error?.code!=="PGRST202")break;await new Promise(r=>setTimeout(r,250));}
  assert.equal(displayReady.error?.code,"42501");assert.equal(displayReady.data,null);
  await displayDeny(gm);assert.equal(ok(await canManage(gm)),true);
  const anonDisplay=await display(anonymous);assert.ok(anonDisplay.error);assert.equal(anonDisplay.data,null);
  sql("UPDATE public.character_permissions SET can_edit=true WHERE character_id="+selected+" AND user_id="+viewer);
  const minimal=ok(await display(buyer));
  const keys=(value,expected)=>assert.deepEqual(Object.keys(value).sort(),expected.split(" ").sort());
  keys(minimal,"character progression class currentLevel nextLevel xp");
  keys(minimal.character,"id name");keys(minimal.progression,"class_level subclass_name");keys(minimal.class,"class_name source");
  keys(minimal.currentLevel,"class_level proficiency_bonus features");keys(minimal.nextLevel,"class_level features");keys(minimal.xp,"current levelFloor nextThreshold percent");
  for(const feature of [...minimal.currentLevel.features,...minimal.nextLevel.features])keys(feature,"name");
  assert.ok(!JSON.stringify(minimal).includes(marker));
  assert.deepEqual(sanitizeReadOnlyProgression(minimal,seller),projection);
  const fullDenied=await read(buyer);assert.ok(fullDenied.error);assert.equal(fullDenied.data,null);
  await displayDeny(buyer,other);
  sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id="+selected+" AND user_id="+viewer);
  await displayDeny(buyer);assert.equal(await token(buyer),buyerJwt);
  sql("UPDATE public.user_profiles SET role='admin' WHERE id="+manager);
  assert.deepEqual(ok(await display(gm)),minimal);
  sql("UPDATE public.user_profiles SET role='gm' WHERE id="+manager);
  await displayDeny(gm);assert.equal(ok(await canManage(gm)),true);assert.equal(await token(gm),gmJwt);
  assert.deepEqual(functionPrints(),originalPrints);
  console.log("PASS C33INVENTORY-CLASS-DISPLAY-CONTRACT: signed narrow server projection, exact field allowlist, feature labels only, raw reader denied, same-JWT revocation and existing GM manager preserved");
  if(verifyMount){
   const mountedBefore=snapshot(),mountedProtected=protectedRows();
   const updatePermission=(column,value)=>{
    assert.ok(["can_edit","can_inventory"].includes(column));assert.equal(typeof value,"boolean");
    sql("UPDATE public.character_permissions SET "+column+"="+value+" WHERE character_id="+selected+" AND user_id="+viewer+";");
   };
   await verifyMount({
    setEdit:value=>updatePermission("can_edit",value),
    setInventory:value=>updatePermission("can_inventory",value),
    setDiscovery:value=>{assert.equal(typeof value,"boolean");sql("UPDATE "+discovery+" SET revealed="+value+" WHERE character_id="+selected+" AND viewer_user_id="+viewer+" AND field_key='class';");},
    setRole:value=>{assert.ok(["admin","gm"].includes(value));sql("UPDATE public.user_profiles SET role="+q(value)+" WHERE id="+manager+";");},
    marker
   });
   assert.equal(snapshot(),mountedBefore,"Mounted Class must not change progression rows, schema or original function state");
   assert.equal(protectedRows(),mountedProtected);assert.deepEqual(functionPrints(),originalPrints);
   assert.equal(ok(await canRead(buyer)),false);assert.equal(ok(await canRead(gm)),false);
   assert.equal(ok(await canManage(gm)),true);
  }
 }finally{
  if(installed)sql(["BEGIN;",
   "UPDATE public.user_profiles SET role='gm' WHERE id="+manager+";",
   "DELETE FROM "+discovery+" WHERE character_id="+selected+" AND viewer_user_id="+viewer+";",
   "DELETE FROM public.character_permissions WHERE character_id="+selected+" AND user_id="+viewer+";",
   "DELETE FROM public.character_level_events WHERE character_id="+selected+";",
   "DELETE FROM public.character_progression WHERE character_id="+selected+";",
   ...levels.map(level=>"DELETE FROM public.class_level_progression WHERE class_id="+classId+" AND class_level="+level+";"),
   ...(displayInstalled?[displaySig,featuresSig].map(s=>"DROP FUNCTION "+s+";"):[]),
   ...[readSig,capSig,predSig,adminSig].map(s=>"DROP FUNCTION "+s+";"),
   "ALTER TABLE public.character_level_events DISABLE ROW LEVEL SECURITY;","ALTER TABLE public.character_progression DISABLE ROW LEVEL SECURITY;",
   ...drops,"COMMIT; NOTIFY pgrst,'reload schema';"].join("\n"));
  assert.equal(functionAbsent(),"t");assert.equal(absent(),"t");
  assert.equal(snapshot(),originalState,"Progression fixture data/schema/ACL/function restoration");
  assert.equal(protectedRows(),protectedBefore);assert.deepEqual(functionPrints(),originalPrints);
  assert.equal(sql("SELECT role FROM public.user_profiles WHERE id="+manager),"gm");
 }
 console.log("PASS C33INVENTORY-CLASS-COMPOSITION-RESTORE: additive columns, guarded functions, synthetic rows and role restored; original schema/data/function fingerprints unchanged");
}
