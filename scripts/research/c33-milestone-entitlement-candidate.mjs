// Isolated research projection only. No authentication, mutation, grant
// ledger, mode switching, completion transaction, or application mounting.
// Inputs represent a hypothetical server-validated snapshot, not client
// authority. Pending milestone records are ordered by durable grant sequence.
const MAX_LEVEL = 20;
const MAX_BIGINT = 9223372036854775807n;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Pin the historical July XP schedule in the source-contract test.
const XP_FLOORS = Object.freeze([0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000]);
export const xpFloors = XP_FLOORS;

function parseSnapshot({mode,level,xp,pendingMilestones}) {
  if (mode!=="xp" && mode!=="milestone") throw new TypeError("Unknown advancement mode");
  if (!Number.isInteger(level)||level<1||level>MAX_LEVEL) throw new RangeError("Invalid character level");
  if (typeof xp!=="string"||!/^(?:0|[1-9][0-9]{0,18})$/.test(xp)||BigInt(xp)>MAX_BIGINT) {
    throw new TypeError("XP must be a nonnegative bigint decimal string");
  }
  // Existing entitlements may outlast available levels after XP-mode
  // advancement. Retain them; only NEW grants are capacity-limited.
  if (!Array.isArray(pendingMilestones)) {
    throw new TypeError("Pending milestones must be an array");
  }
  const ids=new Set(), sequences=new Set();
  const queue=Array.from(pendingMilestones, row=>{
    if (!row||typeof row.id!=="string"||!UUID.test(row.id)) throw new TypeError("Invalid entitlement identity");
    if (!Number.isSafeInteger(row.sequence)||row.sequence<1) throw new TypeError("Invalid entitlement sequence");
    const id=row.id.toLowerCase();
    if (ids.has(id)||sequences.has(row.sequence)) throw new TypeError("Duplicate pending entitlement identity or sequence");
    ids.add(id); sequences.add(row.sequence);
    return {id,sequence:row.sequence};
  }).sort((a,b)=>a.sequence-b.sequence);
  return {mode,level,xp,queue};
}

export function projectAdvancement(snapshot) {
  const {mode,level,xp,queue}=parseSnapshot(snapshot);
  const nextLevel=level<MAX_LEVEL?level+1:null;
  const nextXpThreshold=nextLevel===null?null:String(XP_FLOORS[nextLevel-1]);
  const eligible=nextLevel!==null&&(mode==="xp"?BigInt(xp)>=BigInt(nextXpThreshold):queue.length>0);
  return {
    mode,level,xp,nextLevel,nextXpThreshold,
    pendingMilestoneCount:queue.length,
    milestoneCapacity:Math.max(0,MAX_LEVEL-level-queue.length),
    surplusMilestoneCount:Math.max(0,queue.length-(MAX_LEVEL-level)),
    eligible,
    // Binding for a future transactional review, not a completion token.
    nextEntitlementId:eligible&&mode==="milestone"?queue[0].id:null,
    nextEntitlementSequence:eligible&&mode==="milestone"?queue[0].sequence:null,
  };
}

export function planMilestoneGrant(snapshot,count) {
  const projection=projectAdvancement(snapshot);
  if (projection.mode!=="milestone") throw new Error("Milestone grants require milestone mode");
  if (!Number.isSafeInteger(count)||count<1) throw new RangeError("Invalid milestone count");
  if (count>projection.milestoneCapacity) throw new RangeError("Milestone grant exceeds remaining levels");
  // Only requested queue accounting; actual IDs, sequence, actor, timestamps,
  // and event persistence belong to the server-authoritative transaction.
  return {
    requestedCount:count,
    pendingBefore:projection.pendingMilestoneCount,
    pendingAfter:projection.pendingMilestoneCount+count,
    levelBefore:projection.level,
    levelAfter:projection.level,
    xpBefore:projection.xp,
    xpAfter:projection.xp,
    eligibleAfter:true,
  };
}
