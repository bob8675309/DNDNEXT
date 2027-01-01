import {sharedCosts} from './sharedCosts.mjs';
import {termReview} from './resourceTermsDraft.mjs';
import {assignmentReview} from './effectAssignments.mjs';

// Each call either returns a complete new ledger or leaves the input untouched.
export function simulateCosts(draft,state,event,priorGroups=new Set()){
  const fail=message=>({ok:false,message,state});
  const next=structuredClone(state);
  const name=s=>String(s??'').trim().toLowerCase();
  if(event.type==='reset')return {ok:true,state:{pools:[],limits:[],spent:[]},message:'Simulation restarted.'};
  if(event.type==='recharge'){
    const pool=next.pools.find(p=>p.name===event.pool);
    if(!pool)return fail('Select a used pool.');
    if(!Number.isSafeInteger(event.amount)||event.amount<1)return fail('Enter a positive whole recharge amount.');
    pool.remaining=Math.min(pool.capacity,pool.remaining+event.amount);
    return {ok:true,state:next,message:'Pool recharged.'};
  }
  if(event.type==='interval'){
    if(!['Turn','Round','Encounter','Short rest','Long rest','Day'].includes(event.period))
      return fail('Choose a reset interval.');
    for(const limit of next.limits)if(limit.period===event.period)limit.used=0;
    return {ok:true,state:next,message:event.period+' counters reset.'};
  }
  if(event.type!=='activate'||!Array.isArray(event.cards)||!event.cards.length||
    new Set(event.cards).size!==event.cards.length||
    event.cards.some(i=>!Number.isInteger(i)||!draft.blocks[i]))return fail('Select distinct cards.');
  const selected={kind:draft.kind,blocks:event.cards.map(i=>structuredClone(draft.blocks[i]))};
  const issues=[...termReview(selected),...assignmentReview(selected)].flatMap(r=>r.issues);
  if(issues.length)return fail(issues[0]);
  const base=sharedCosts(selected);
  if(base.issues.length)return fail(base.issues[0]);
  const counted=new Set();
  for(const [j,b] of selected.blocks.entries()){
    const t=b.terms||{};
    if(t.consent&&t.consent!=='Neither'&&event.consent!==true)return fail('Confirm simulated consent first.');
    if(t.scale){
      const steps=event.steps?.[t.scale]??0;
      if(!Number.isSafeInteger(steps)||steps<0)return fail('Use nonnegative whole scaling steps.');
      const amount=Math.min(Number(t.cap||Infinity),Number(t.amount)+steps*Number(t.increment));
      if(!Number.isSafeInteger(amount))return fail('Scaled amount exceeds safe precision.');
      t.amount=String(amount);
    }
    if(!t.limit)continue;
    const group=name(b.links?.limitGroup);
    const key=group?'group:'+group:'card:'+(event.cards[j]+1);
    if(counted.has(key))continue;
    counted.add(key);
    let limit=next.limits.find(l=>l.key===key);
    if(!limit){
      limit={key,period:t.period,maximum:Number(t.limit),used:0};
      next.limits.push(limit);
    }
    if(limit.maximum!==Number(t.limit)||limit.period!==t.period)return fail('Conflicting limit definition.');
    if(group&&priorGroups.has(key))continue;
    if(limit.used>=limit.maximum)return fail('Usage limit reached for '+key+'.');
    limit.used++;
  }
  const bill=sharedCosts(selected);
  if(bill.issues.length)return fail(bill.issues[0]);
  if(!bill.totals.length&&!counted.size)return fail('Select an effect with a configured cost or use limit.');
  for(const p of bill.pools){
    const pool=next.pools.find(x=>x.name===p.name);
    if(!pool){next.pools.push({name:p.name,payer:p.payer,capacity:p.capacity,remaining:p.remaining});continue}
    if(pool.capacity!==p.capacity||pool.payer!==p.payer)return fail('Conflicting pool definition.');
    if(pool.remaining<p.spent)return fail('Insufficient charges in '+p.name+'.');
    pool.remaining-=p.spent;
  }
  for(const t of bill.totals){
    const prior=next.spent.find(x=>['payer','timing','unit','pool'].every(k=>x[k]===t[k]));
    if(!prior)next.spent.push(t);
    else{
      prior.amount+=t.amount;
      if(!Number.isSafeInteger(prior.amount))return fail('Cumulative amount exceeds safe precision.');
    }
  }
  return {ok:true,state:next,message:'Activation simulated.',totals:bill.totals};
}
