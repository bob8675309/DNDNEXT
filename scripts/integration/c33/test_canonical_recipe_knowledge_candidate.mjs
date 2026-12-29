// C33TX-120–149: isolated recipe-knowledge contract prototype, T0 only.
// Synthetic server projection inputs; no runtime import, DB, browser, or write authority.
// Based on original CraftingWorkspace.js e584b7eb1a394e9d9f6525cbeb3e8e1a477f34ba and June 30 known-recipe migrations.
// Catalog provenance and canonical PC knowledge inputs are proposed, not deployed contracts.
function normalizeRecipeIdentity(entry) {
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const key=x=>typeof x==="string"?x.trim().toLowerCase():"";
  const discipline=key(entry?.discipline), id=key(entry?.id), source=key(entry?.sourceId);
  if(!["alchemy","smithing","enchanting"].includes(discipline)||!id||!source) return null;
  if(entry.sourceKind==="db"){
    const raw=id.startsWith("db:")?id.slice(3):id;
    if(!uuid.test(raw)|| (entry.recipe_id!=null && key(entry.recipe_id)!==raw)) return null;
    return {canonical:JSON.stringify(["db",source,discipline,raw]),aliases:[raw,"db:"+raw],uuid:raw,discipline};
  }
  if(entry.sourceKind!=="generated"||uuid.test(id)||id.startsWith("db:")||entry.recipe_id!=null) return null;
  return {canonical:JSON.stringify(["generated",source,discipline,id]),aliases:[id],uuid:null,discipline};
}

function resolveRecipeKnowledge({current,receipt,catalog,requestedIdentity}) {
  // Inputs model a trusted, freshly scoped server projection. This is NOT a server endpoint.
  const deny=(reason,browse=false)=>({state:reason,browse,known:false,canSubmit:false,canComplete:false});
  const fields=["actorId","providerId","discipline","requestId"];
  if(!current||current.authorized!==true||!fields.every(k=>typeof current[k]==="string"&&current[k].trim())||
     !["alchemy","smithing","enchanting"].includes(current.discipline)||
     !Array.isArray(current.providerDisciplines)||!current.providerDisciplines.includes(current.discipline)) return deny("scope-denied");
  const browse=current.adminBrowse===true;
  if(!receipt||!fields.every(k=>receipt[k]===current[k])) return deny("stale-scope");
  if(receipt.status!=="ready") return deny(["loading","error","unconfigured"].includes(receipt.status)?receipt.status:"invalid-receipt",browse);
  if(!Array.isArray(catalog)||!Array.isArray(receipt.rows)) return deny("invalid-receipt",browse);
  const identities=catalog.map(normalizeRecipeIdentity);
  if(identities.some(x=>!x)) return deny("invalid-catalog",browse);
  const selected=identities.filter(x=>x.canonical===requestedIdentity);
  if(selected.length!==1||selected[0].discipline!==current.discipline) return deny("invalid-selection",browse);
  const target=selected[0];
  const aliasMap=new Map();
  for(const identity of identities) for(const alias of identity.aliases){
    if(!aliasMap.has(alias)) aliasMap.set(alias,[]);
    aliasMap.get(alias).push(identity);
  }
  const rowKeys=new Set();
  for(const row of receipt.rows) {
    if(!row||row.character_id!==current.providerId) return deny("foreign-knowledge",browse);
    const key=typeof row.recipe_key==="string"?row.recipe_key.trim().toLowerCase():"";
    const uuid=typeof row.recipe_id==="string"?row.recipe_id.trim().toLowerCase():"";
    if(!key&&!uuid) return deny("invalid-knowledge",browse);
    // A legacy bare UUID and db:UUID are aliases; never fall back to a name or an unrelated key.
    const matches=aliasMap.get(key||uuid)||[];
    if(matches.length!==1) return deny(matches.length?"ambiguous-knowledge":"unresolved-knowledge",browse);
    const match=matches[0];
    if(row.recipe_id!=null&&(!uuid||match.uuid!==uuid)) return deny("conflicting-knowledge",browse);
    rowKeys.add(match.canonical);
  }
  const known=rowKeys.has(target.canonical);
  return {state:known?"known":receipt.rows.length?"reference":"empty",browse:known||browse,known,canSubmit:false,canComplete:false};
}

function runCases(){
  const uuid="12345678-1234-4123-8123-123456789abc", uuid2="12345678-1234-4123-8123-123456789abd";
  const db={sourceKind:"db",sourceId:"public.recipes",discipline:"Smithing",id:"db:"+uuid,recipe_id:uuid,name:"Same Name"};
  const gen={sourceKind:"generated",sourceId:"fixture-original-forge-catalog",discipline:"Smithing",id:"forge:Same Name:weapon",name:"Same Name"};
  const alc={sourceKind:"generated",sourceId:"fixture-herbal-formula",discipline:"Alchemy",id:"synthetic-potion"};
  const other={...db,id:"db:"+uuid2,recipe_id:uuid2};
  const catalog=[db,gen,alc,other];
  const current={actorId:"actor-1",providerId:"pc-1",discipline:"smithing",requestId:"request-1",authorized:true,providerDisciplines:["smithing"]};
  const row=(key,id=null,provider="pc-1")=>({character_id:provider,recipe_key:key,recipe_id:id});
  const resolve=(rows,options={})=>{
    const scope={...current,...options.current};
    const receipt={actorId:current.actorId,providerId:current.providerId,discipline:current.discipline,requestId:current.requestId,status:"ready",rows,...options.receipt};
    return resolveRecipeKnowledge({current:scope,receipt,catalog:options.catalog||catalog,requestedIdentity:options.identity??normalizeRecipeIdentity(options.recipe||db)?.canonical});
  };
  const cases=[
    ["bare UUID backfill alias",()=>resolve([row(uuid,uuid)]).known],
    ["db-prefixed key alias",()=>resolve([row("db:"+uuid)]).known],
    ["case normalized UUID",()=>resolve([row("DB:"+uuid.toUpperCase(),uuid.toUpperCase())]).known],
    ["generated stable key",()=>resolve([row("forge:same name:weapon")],{recipe:gen}).known],
    ["same-name generated does not grant database recipe",()=>resolve([row(gen.id)]).state==="reference"],
    ["same-name database does not grant generated recipe",()=>resolve([row(uuid)],{recipe:gen}).state==="reference"],
    ["plain display name not accepted",()=>resolve([row("Same Name")]).state==="unresolved-knowledge"],
    ["unknown generated key does not grant",()=>resolve([row("forge:unknown")]).state==="unresolved-knowledge"],
    ["conflicting UUID and key refused",()=>resolve([row(uuid,uuid2)]).state==="conflicting-knowledge"],
    ["generated key with UUID refused",()=>resolve([row(gen.id,uuid)],{recipe:gen}).state==="conflicting-knowledge"],
    ["catalog name-only DB fallback refused",()=>resolve([],{catalog:[{...db,id:"db:Same Name",recipe_id:null}]}).state==="invalid-catalog"],
    ["catalog conflicting UUID refused",()=>resolve([],{catalog:[{...db,recipe_id:uuid2}]}).state==="invalid-catalog"],
    ["ambiguous legacy key across distinct catalog sources refused",()=>resolve([row(gen.id)],{recipe:gen,catalog:[...catalog,{...gen,sourceId:"fixture-other-source"}]}).state==="ambiguous-knowledge"],
    ["duplicate canonical selection refused",()=>resolve([row(uuid)],{catalog:[...catalog,db]}).state==="invalid-selection"],
    ["ready empty explicit",()=>resolve([]).state==="empty"&&!resolve([]).known],
    ["unconfigured remains distinct from empty",()=>resolve([],{receipt:{status:"unconfigured"}}).state==="unconfigured"],
    ["loading does not inherit prior grants",()=>resolve([row(uuid)],{receipt:{status:"loading"}}).state==="loading"],
    ["error does not inherit prior grants",()=>resolve([row(uuid)],{receipt:{status:"error"}}).state==="error"],
    ["wrong discipline refused",()=>resolve([],{recipe:alc}).state==="invalid-selection"],
    ["provider profession revoked",()=>resolve([row(uuid)],{current:{providerDisciplines:[]}}).state==="scope-denied"],
    ["unauthorized actor refused even admin flag",()=>resolve([row(uuid)],{current:{authorized:false,adminBrowse:true}}).state==="scope-denied"],
    ["same-account different PC stale response",()=>resolve([row(uuid)],{current:{providerId:"pc-2"}}).state==="stale-scope"],
    ["foreign PC grant row refused",()=>resolve([row(uuid,null,"pc-2")]).state==="foreign-knowledge"],
    ["independent second PC knowledge",()=>resolve([row(uuid2,null,"pc-2")],{recipe:other,current:{providerId:"pc-2"},receipt:{providerId:"pc-2"}}).known],
    ["actor switch stale response",()=>resolve([row(uuid)],{current:{actorId:"actor-2"}}).state==="stale-scope"],
    ["request revision stale response",()=>resolve([row(uuid)],{current:{requestId:"request-2"}}).state==="stale-scope"],
    ["admin reference browse not knowledge",()=>{const r=resolve([],{current:{adminBrowse:true}});return r.browse&&!r.known&&!r.canSubmit&&!r.canComplete}],
    ["admin known still not write permission",()=>{const r=resolve([row(uuid)],{current:{adminBrowse:true}});return r.known&&!r.canSubmit&&!r.canComplete}],
    ["ordinary known still not write permission",()=>{const r=resolve([row(uuid)]);return r.known&&!r.canSubmit&&!r.canComplete}],
    ["malformed receipt refused",()=>resolve(null).state==="invalid-receipt"]
  ];
  return cases.map(([name,test],i)=>({id:120+i,name,pass:test()===true}));
}

const rows=runCases();
for(const row of rows) console.log(`${row.pass?'PASS':'FAIL'} C33TX-${row.id}: ${row.name}`);
const passed=rows.filter(x=>x.pass).length;
console.log(`C33TX-120–149: ${passed}/${rows.length} isolated candidate assertions`);
if(rows.length!==30||passed!==30) process.exitCode=1;
