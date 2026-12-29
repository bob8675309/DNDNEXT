// Research-only canonical B8/B9/B10 command adapter.
// The caller must supply a verified actor-pinned client, complete visible shelf,
// current actor/merchant generation, and serialize pending commands. Database
// role/ownership checks remain authoritative. Never automatically retry an
// uncertain operation; a new session is not an idempotency guarantee.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DENIALS = new Set(["40001","42501","22023","22003","P0002","PGRST202"]);

function requireCondition(condition,message){if(!condition)throw new Error(message);}

function cloneJson(value){return JSON.parse(JSON.stringify(value));}

function stockSnapshot(row,merchantId){
  requireCondition(row && typeof row==="object" && !Array.isArray(row) && typeof row.id==="string" && UUID.test(row.id) &&
    row.character_id===merchantId && Number.isSafeInteger(row.qty) && row.qty>=0 &&
    typeof row.updated_at==="string" && Number.isFinite(Date.parse(row.updated_at)), "Invalid or foreign stock snapshot.");
  return cloneJson(row);
}

export function prepareStockCommand(merchantId,intent){
  requireCondition(typeof merchantId==="string" && UUID.test(merchantId) && intent && typeof intent==="object","Invalid merchant stock intent.");
  const type=intent.type;
  if(type==="delta"||type==="set"){
    const row=stockSnapshot(intent.row,merchantId),value=intent.value;
    requireCondition(Number.isInteger(value)&&value>=-2147483648&&value<=2147483647&&(type==="delta"?value!==0:value>=0),"Invalid stock quantity.");
    const args={p_stock_id:row.id,p_mode:type,p_value:value};
    if(type==="set"){args.p_expected_qty=row.qty;args.p_expected_updated_at=row.updated_at;}
    return {rpc:"c34_t46_manage_stock_qty_v1",args,type};
  }
  if(type==="reroll"){
    requireCondition(typeof intent.theme==="string"&&intent.theme.trim().length>0&&Number.isInteger(intent.count)&&intent.count>=28&&intent.count<=32,"Invalid merchant reroll request.");
    return {rpc:"reroll_merchant_inventory_v2",args:{p_merchant_id:merchantId,p_theme:intent.theme,p_count:intent.count},type};
  }
  const args={p_merchant_id:merchantId,p_action:type};
  if(type==="add"){
    requireCondition(typeof intent.name==="string"&&intent.name.trim().length>0&&intent.name.length<=255&&
      typeof intent.price==="number"&&Number.isFinite(intent.price)&&intent.price>=0&&intent.price<=1000000000&&
      Number.isInteger(intent.qty)&&intent.qty>=1&&intent.qty<=1000000&&intent.payload&&typeof intent.payload==="object"&&!Array.isArray(intent.payload),"Invalid manual stock details.");
    Object.assign(args,{p_display_name:intent.name,p_price_gp:intent.price,p_qty:intent.qty,p_payload:cloneJson(intent.payload)});
  }else if(type==="remove"){
    const row=stockSnapshot(intent.row,merchantId);
    Object.assign(args,{p_stock_id:row.id,p_expected:row});
  }else if(type==="dump"){
    requireCondition(Array.isArray(intent.rows),"A complete shelf snapshot is required.");
    const rows=intent.rows.map(row=>stockSnapshot(row,merchantId));
    requireCondition(new Set(rows.map(row=>row.id)).size===rows.length,"Duplicate stock rows.");
    args.p_expected=rows.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  }else throw new Error("Unsupported merchant stock intent.");
  return {rpc:"c34_t46_manage_merchant_stock_v1",args,type};
}

function validStockReceipt(command,data){
  const {args,type}=command;
  if(type==="delta"||type==="set")return Number.isInteger(data)&&data>=0&&data<=2147483647&&(type!=="set"||data===args.p_value);
  if(type==="reroll"){
    const row=Array.isArray(data)&&data.length===1?data[0]:null;
    return row?.merchant_id===args.p_merchant_id&&Number.isInteger(row.inserted_count)&&row.inserted_count>=0&&row.inserted_count<=args.p_count;
  }
  if(data?.action!==type)return false;
  if(type==="add")return typeof data.id==="string"&&UUID.test(data.id)&&data.qty===args.p_qty;
  if(type==="remove")return data.id===args.p_stock_id&&data.deleted===1;
  if(type==="dump")return data.deleted===args.p_expected.length;
  return false;
}

export async function executeStockCommand(client,merchantId,intent,isCurrent){
  requireCondition(typeof isCurrent==="function"&&client&&typeof client.rpc==="function","A pinned signed client and current-scope guard are required.");
  const command=prepareStockCommand(merchantId,intent);
  if(!isCurrent())return {state:"obsolete"};
  let result;
  try{result=await client.rpc(command.rpc,command.args);}
  catch{ return {state:isCurrent()?"uncertain":"obsolete"}; }
  if(!isCurrent()){
    return !result?.error && validStockReceipt(command,result?.data)
      ?{state:"obsolete",confirmed:true}:{state:"obsolete"};
  }
  if(result?.error){
    const code=result.error.code,status=result.status;
    return DENIALS.has(code)&&Number.isInteger(status)&&status>=400&&status<=500&&status!==408
      ?{state:"rejected",code}:{state:"uncertain"};
  }
  return validStockReceipt(command,result?.data)?{state:"confirmed",data:result.data}:{state:"uncertain"};
}
