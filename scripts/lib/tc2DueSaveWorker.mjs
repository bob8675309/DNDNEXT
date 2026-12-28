// Disposable scheduling kernel. No DB connection, credentials, role grants,
// cron installation, production imports, or automatic startup. A trusted
// adapter must discover from DB time and dispatch ONE transaction per event.
import assert from "node:assert/strict";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const timestamp=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;
const states={due:new Set(["resolved","stale","busy","retry","held"]),arm:new Set(["armed","stale","busy","held"])};
function validate(raw,limit,phase){
 const key=phase==="arm"?"issued_at":"due_at";
 assert.ok(Array.isArray(raw)&&raw.length<=limit,"invalid due-event batch");
 const seen=new Set();
 for(const c of raw){
  assert.ok(c&&uuid.test(c.event_id)&&uuid.test(c.encounter_id)&&Number.isSafeInteger(c.turn_epoch)&&c.turn_epoch>0
    &&typeof c[key]==="string"&&timestamp.test(c[key])&&Number.isFinite(Date.parse(c[key])),"invalid due-event candidate");
  assert.ok(!seen.has(c.event_id),"duplicate due-event candidate");
  seen.add(c.event_id);
 }
 return raw.map(c=>Object.freeze({event_id:c.event_id,encounter_id:c.encounter_id,turn_epoch:c.turn_epoch,[key]:c[key]}));
}
export async function runDueSavePass({discover,dispatch,limit=16,concurrency=4,signal,phase="due"}){
 assert.ok(phase==="arm"||phase==="due","invalid worker phase");
 assert.ok(typeof discover==="function"&&typeof dispatch==="function");
 assert.ok(Number.isInteger(limit)&&limit>=1&&limit<=32);
 assert.ok(Number.isInteger(concurrency)&&concurrency>=1&&concurrency<=4);
 if(signal?.aborted)return [];
 const candidates=validate(await discover(limit),limit,phase);
 // Process each encounter sequentially, independent encounters in parallel.
 // Competing processes still require the DB's nonblocking encounter lock.
 const groups=new Map();
 for(const c of candidates){
  if(!groups.has(c.encounter_id))groups.set(c.encounter_id,[]);
  groups.get(c.encounter_id).push(c);
 }
 const queue=[...groups.values()],results=[];
 const work=async()=>{
  while(queue.length&&!signal?.aborted){
   const group=queue.shift();
   for(const candidate of group){
    if(signal?.aborted)return;
    try{
     const r=await dispatch(candidate);
     assert.ok(r?.eventId===candidate.event_id&&states[phase].has(r.status));
     results.push({eventId:r.eventId,status:r.status,...(r.status==="retry"&&Number.isInteger(r.attempt)?{attempt:r.attempt}:{})});
    }catch{
     // Do not expose driver/database details to an untrusted caller.
     // No assumption that a missing transport receipt means no commit.
     results.push({eventId:candidate.event_id,status:"transport-error"});
    }
   }
  }
 };
 await Promise.all(Array.from({length:Math.min(concurrency,queue.length)},work));
 return results;
}
// Bounded, nonoverlapping poll passes for a disposable worker invocation.
// A host scheduler is deliberately NOT installed. Abort stops new dispatch;
// in-flight transactions finish or roll back in the adapter.
export async function runDueSavePoller({maxPasses=1,intervalMs=250,signal,discoverUnarmed,arm,...options}){
 assert.ok((discoverUnarmed===undefined&&arm===undefined)||(typeof discoverUnarmed==="function"&&typeof arm==="function"),"arm adapters must be paired");
 assert.ok(Number.isInteger(maxPasses)&&maxPasses>=1&&maxPasses<=120);
 assert.ok(Number.isInteger(intervalMs)&&intervalMs>=100&&intervalMs<=5000);
 const passes=[];
 for(let i=0;i<maxPasses&&!signal?.aborted;i++){
  const armed=arm?await runDueSavePass({...options,discover:discoverUnarmed,dispatch:arm,phase:"arm",signal}):[];
  const due=await runDueSavePass({...options,signal});
  passes.push([...armed,...due]);
  if(i+1<maxPasses&&!signal?.aborted)await new Promise(resolve=>setTimeout(resolve,intervalMs));
 }
 return passes;
}
