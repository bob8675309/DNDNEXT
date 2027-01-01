import {termReview,termFields} from './resourceTermsDraft.mjs';
import {assignmentReview} from './effectAssignments.mjs';

// One hypothetical activation of each configured card. No live balances.
export function sharedCosts(draft){
  const pools=new Map(),limits=new Map(),payments=new Map(),totals=new Map(),issues=[];
  const name=v=>String(v??'').trim().toLowerCase();
  const blocked=new Set([...termReview(draft),...assignmentReview(draft)]
    .filter(r=>r.issues.length).map(r=>r.position));
  draft.blocks.forEach((b,i)=>{
    const a=b.assignment||{},t=b.terms||{},link=b.links||{};
    const warn=message=>issues.push('Card '+(i+1)+' · '+message);
    const limit=name(link.limitGroup);
    if(limit){
      if(!t.limit||!t.period||blocked.has(i))warn('Complete the linked usage limit and assignment.');
      else{
        const prior=limits.get(limit);
        if(!prior)limits.set(limit,{name:limit,maximum:Number(t.limit),period:t.period,cards:[i+1]});
        else if(prior.maximum!==Number(t.limit)||prior.period!==t.period)warn('Linked limits need matching counts and resets.');
        else prior.cards.push(i+1);
      }
    }
    const rows=[{amount:t.amount,unit:t.unit,...link},...(b.extraCosts||[])];
    const seen=new Map();
    rows.forEach((r,j)=>{
      const pool=name(r.pool),id=name(r.payment);
      if(!j&&!t.amount&&!t.unit&&!t.scale&&!t.increment&&!t.cap&&!pool&&!id&&!r.capacity)return;
      if(blocked.has(i)||!a.payer||a.payer==='No payment'||!a.timing||a.timing==='No payment'){
        warn('Resolve the assignment and cost before totaling.');return;
      }
      const positive=v=>/^[1-9][0-9]*$/.test(v)&&Number.isSafeInteger(Number(v));
      if(!positive(r.amount)||!termFields().unit[1].includes(r.unit)){
        warn('Cost '+(j+1)+' needs a whole amount and unit.');return;
      }
      if(pool||r.capacity){
        if(!pool||!positive(r.capacity)||r.unit!=='Charges'){
          warn('A charge pool needs a name, Charges unit and positive capacity.');return;
        }
        const prior=pools.get(pool);
        if(!prior)pools.set(pool,{name:pool,capacity:Number(r.capacity),payer:a.payer,spent:0});
        else if(prior.capacity!==Number(r.capacity)||prior.payer!==a.payer){
          warn('Pool capacity and payer must match.');return;
        }
      }
      const signature=JSON.stringify([a.payer,a.timing,r.unit,r.amount,pool,j?null:t.scale??null,
        j?null:t.increment??null,j?null:t.cap??null,t.consent??null]);
      if(id&&payments.has(id)){
        const prior=payments.get(id);
        if(prior.signature!==signature)warn('Shared payment '+id+' has conflicting terms.');
        else prior.cards.push(i+1);
        return;
      }
      if(id)payments.set(id,{name:id,signature,cards:[i+1]});
      if(seen.has(signature)&&(!id||!seen.get(signature)))warn('Repeated cost on one card. Give separate payments distinct names or share one name.');
      seen.set(signature,id);
      const key=JSON.stringify([a.payer,a.timing,r.unit,pool]);
      if(!totals.has(key))totals.set(key,{payer:a.payer,timing:a.timing,unit:r.unit,pool,amount:0});
      const total=totals.get(key);
      total.amount+=Number(r.amount);
      if(!Number.isSafeInteger(total.amount))warn('Total exceeds safe precision.');
      if(pool)pools.get(pool).spent+=Number(r.amount);
    });
  });
  for(const p of pools.values()){
    p.remaining=p.capacity-p.spent;
    if(p.remaining<0)issues.push('Pool '+p.name+' exceeds capacity.');
  }
  return {previewOnly:true,issues,totals:issues.length?[]:[...totals.values()],
    pools:issues.length?[]:[...pools.values()],limits:issues.length?[]:[...limits.values()],
    payments:issues.length?[]:[...payments.values()].map(({name,cards})=>({name,cards}))};
}
