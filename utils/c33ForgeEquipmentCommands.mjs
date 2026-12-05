// Unmounted canonical Forge equipment command adapter.
// Caller supplies a verified actor-pinned client and current session/owner scope.
// No retries, raw DML or legacy RPC fallback. No persistent idempotency claim.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const slots=new Set(["face","throat","body","waist","hands","feet","head","shoulders","arms","ring_1","ring_2","misc_1","misc_2","weapon_1","weapon_2","weapon_3"]);
const denied=new Set(["42501","40001","23505","22023","PGRST202"]);
const timestamp=value=>typeof value==="string" && Number.isFinite(Date.parse(value));

export function prepareForgeEquipment(characterId,row,slot) {
  if (typeof characterId!=="string" || !UUID.test(characterId) || typeof row?.id!=="string" || !UUID.test(row.id)
    || row.owner_type!=="character" || row.owner_id!==characterId
    || (row.is_equipped!==null && typeof row.is_equipped!=="boolean")
    || (row.equip_slot!==null && typeof row.equip_slot!=="string")
    || !timestamp(row.updated_at) || (slot!==null && !slots.has(slot))) {
    throw Error("Choose an exact current character-owned equipment row and valid slot.");
  }
  return {
    p_character_id:characterId,p_item_id:row.id,p_is_equipped:slot!==null,p_equip_slot:slot,
    p_expected_equipped:row.is_equipped===true,p_expected_slot:row.equip_slot,
    p_expected_updated_at:row.updated_at,
  };
}

export async function executeForgeEquipment(client,characterId,row,slot,isCurrent) {
  if(typeof client?.rpc!=="function" || typeof isCurrent!=="function") throw Error("A pinned signed client and current scope are required.");
  const args=prepareForgeEquipment(characterId,row,slot);
  if(!isCurrent()) return {state:"obsolete",dispatched:false};
  let result;
  try {result=await client.rpc("c33_set_forge_equipment_research_v1",args);}
  catch {return {state:isCurrent()?"uncertain":"obsolete",dispatched:true};}
  const live=isCurrent();
  if(result?.error){
    const code=result.error.code,status=result.status;
    const rejected=denied.has(code)&&Number.isInteger(status)&&status>=400&&status<=500&&status!==408;
    if(!live)return {state:"obsolete",dispatched:true,outcome:rejected?"rejected":"uncertain"};
    return rejected?{state:"rejected",code,dispatched:true}:{state:"uncertain",dispatched:true};
  }
  const data=result?.data;
  const confirmed=data?.id===args.p_item_id && data.character_id===characterId &&
    data.is_equipped===args.p_is_equipped && data.equip_slot===slot &&
    timestamp(data.updated_at) && data.updated_at!==args.p_expected_updated_at;
  if(!live)return {state:"obsolete",dispatched:true,outcome:confirmed?"confirmed":"uncertain"};
  return confirmed?{state:"confirmed",data,dispatched:true}:{state:"uncertain",dispatched:true};
}
