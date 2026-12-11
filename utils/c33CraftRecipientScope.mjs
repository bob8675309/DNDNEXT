// The recipient list is a read-only capability projection, not permission to submit.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const professions=["alchemy","smithing","enchanting"];
const targetTypes=["character","npc","merchant"];
const exactKeys=(obj,keys)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
export async function readC33CraftRecipients(scope,profession,current=()=>true) {
  const providerId=scope?.presentation?.id;
  const active=()=>scope?.isCurrent?.()===true&&current()===true;
  if(!active()||!UUID.test(providerId)||!professions.includes(profession)||!scope.craftProfessions?.includes(profession))throw Error("Craft recipient scope unavailable.");
  const {data,error}=await scope.client.rpc("c33_get_craft_recipients_research_v1",{p_provider_id:providerId,p_profession:profession});
  if(!active())throw Error("Craft recipient scope expired.");
  if(error||!exactKeys(data,["provider_id","profession","recipients"])||data.provider_id!==providerId||data.profession!==profession||!Array.isArray(data.recipients))throw Error("Craft recipient scope unavailable.");
  const seen=new Set();
  return data.recipients.map(row=>{
    if(!exactKeys(row,["id","name","target_type"])||typeof row.id!=="string"||!UUID.test(row.id)||seen.has(row.id)||typeof row.name!=="string"||!row.name.trim()||!targetTypes.includes(row.target_type))throw Error("Invalid craft recipient projection.");
    seen.add(row.id);
    return Object.freeze({id:row.id,name:row.name,target_type:row.target_type});
  });
}
