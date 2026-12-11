// Isolated C33 selected actor/character authority. Historical role RPC is not installed live.
import { validateGameManagementProjection } from "./c34/t31GameManagerRoleProfileCandidate.mjs";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const safeFields=["id","name","kind","race","role","affiliation","status","location_id","storefront_enabled","portrait_url","portrait_storage_path","portrait_thumb_url","portrait_shop_url","portrait_source","image_url","description"];
const loreFields=["background","traits","ideals","bonds","flaws","motivation","quirk","mannerism","secret"];
const pick=(row,fields)=>Object.fromEntries(fields.filter(k=>Object.hasOwn(row||{},k)).map(k=>[k,row[k]]));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const craftKeys=["alchemy","smithing","enchanting"];
const storeFields=["storefront_title","storefront_tagline","storefront_bg_url","storefront_bg_video_url","storefront_bg_image_url"];
function selectedMetadata(row,id) {
  if(!valid(row,id)||typeof row.storefront_enabled!=="boolean"||
     !Array.isArray(row.craft_professions)||
     !row.craft_professions.every(key=>craftKeys.includes(key))||
     new Set(row.craft_professions).size!==row.craft_professions.length)return null;
  if(Object.keys(row).some(key=>!["id","storefront_enabled","last_known_location_id","craft_professions",...storeFields].includes(key)))return null;
  if(storeFields.some(key=>Object.hasOwn(row,key)&&typeof row[key]!=="string"))return null;
  if(Object.hasOwn(row,"last_known_location_id")&&!Number.isSafeInteger(row.last_known_location_id))return null;
  if(!row.storefront_enabled&&storeFields.some(key=>Object.hasOwn(row,key)))return null;
  const display=pick(row,["storefront_enabled","last_known_location_id",...storeFields]);
  // Preserve the original merchant renderer's explicit alias precedence.
  for(const [source,target] of [["storefront_bg_video_url","bg_video_url"],["storefront_bg_image_url","bg_image_url"],["storefront_bg_url","bg_url"]])
    if(Object.hasOwn(display,source))display[target]=display[source];
  return {display,craftProfessions:craftKeys.filter(key=>row.craft_professions.includes(key))};
}
const valid=(x,id)=>x&&typeof x==="object"&&!Array.isArray(x)&&String(x.id).toLowerCase()===id.toLowerCase();
export async function readC33InteractionScope(client,actorId,id,current) {
  if(!UUID.test(actorId)||!UUID.test(id)||!current())return null;
  const role=async()=>{
    const r=await client.rpc("c34_game_manager_capabilities_research_v1");
    return r.error?null:validateGameManagementProjection(r.data);
  };
  const permission=async()=>{
    const r=await client.from("character_permissions").select("can_edit,can_inventory,can_convert").eq("character_id",id).eq("user_id",actorId).maybeSingle();
    if(r.error)return null;
    return {edit:r.data?.can_edit===true,inventory:r.data?.can_inventory===true,convert:r.data?.can_convert===true};
  };
  const [first,grant]=await Promise.all([role(),permission()]);
  if(!current()||!first||!grant)return null;
  const isAdmin=first.isGameManager;
  const r=await client.rpc(isAdmin?"get_npc_dossier_admin_v1":"get_npc_profile_visible_v1",{p_character_id:id});
  if(!current()||r.error||!valid(r.data,id))return null;
  const profile=isAdmin?r.data:{...pick(r.data,safeFields),lore:pick(r.data.lore,loreFields)};
  const presentation=pick(profile,safeFields);
  if(isAdmin)Object.assign(presentation,pick(profile,["last_known_location_id","map_icon_id","storefront_title","storefront_tagline","storefront_bg_url","storefront_bg_video_url","storefront_bg_image_url","tags"]));
  let sheet=null;
  if(isAdmin||grant.edit){
    const s=await client.from("character_sheets").select("sheet").eq("character_id",id).maybeSingle();
    if(!current()||s.error)return null;
    sheet=s.data?.sheet||null;
    if(sheet&&typeof sheet==="object"&&!Array.isArray(sheet))presentation.character_sheet=sheet;
  }
  const manage=await client.rpc("can_manage_character_progression_v1",{p_character_id:id});
  if(!current()||manage.error)return null;
  const metadata=await client.rpc("c33_get_selected_presentation_research_v1",{p_character_id:id});
  const selected=metadata.error?null:selectedMetadata(metadata.data,id);
  if(!current()||!selected)return null;
  Object.assign(profile,selected.display);
  Object.assign(presentation,selected.display);
  const [last,again]=await Promise.all([role(),permission()]);
  if(!current()||!same(first,last)||!same(grant,again))return null;
  const canView=isAdmin||((presentation.kind!=="merchant")&&(grant.inventory||grant.edit));
  return {profile,sheet,presentation,isAdmin,craftProfessions:selected.craftProfessions,canManageCharacter:manage.data===true,
    inventoryAccess:{checked:true,canView,canManage:canView,canEdit:isAdmin||((presentation.kind!=="merchant")&&grant.edit)}};
}
