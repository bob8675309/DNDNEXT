import {simulateCosts} from './simulateCosts.mjs';

// Derive selectable accounts only from explicit draft terms. No live actors.
export function stageAccounts(draft){
  const accounts=new Map();
  for(const b of draft.blocks){
    const payer=b.assignment?.payer;
    if(!payer||payer==='No payment')continue;
    for(const r of [{unit:b.terms?.unit,...b.links},...(b.extraCosts||[])]){
      if(!r.unit)continue;
      const pool=(r.pool||'').trim().toLowerCase();
      const capacity=pool?Number(r.capacity):null;
      if(pool&&(r.unit!=='Charges'||!Number.isSafeInteger(capacity)||capacity<1))continue;
      const key=JSON.stringify([payer,r.unit,pool]);
      accounts.set(key,{key,payer,unit:r.unit,pool,capacity});
    }
  }
  return [...accounts.values()];
}

export function simulateStage(draft,state,event,priorGroups){
  if(event.type==='reset')return simulateCosts(draft,state,event);
  const fail=message=>({ok:false,state,message});
  const next=structuredClone(state);
  next.balances??=[];
  next.events??=[];
  if(event.type==='start'||event.type==='restore'){
    const account=stageAccounts(draft).find(x=>x.key===event.key);
    if(!account)return fail('Select a configured resource.');
    const {payer,unit,pool,capacity}=account;
    if(!Number.isSafeInteger(event.amount)||event.amount<(event.type==='start'?0:1))
      return fail('Check the whole resource amount.');
    const list=pool?next.pools:next.balances;
    const row=list.find(x=>pool?x.name===pool:x.payer===payer&&x.unit===unit);
    if(event.type==='start'){
      if(next.spent.length||next.limits.length)return fail('Restart before setting opening balances.');
      const maximum=capacity??event.maximum;
      if(!Number.isSafeInteger(maximum)||maximum<1||event.amount>maximum)
        return fail('Use a positive maximum at least as large as the opening balance.');
      if(row&&row.payer!==payer)return fail('Conflicting pool payer.');
      const data={payer,unit,name:pool,remaining:event.amount,capacity:maximum};
      if(row)Object.assign(row,data);else list.push(data);
    }else{
      if(!row||row.payer!==payer)return fail('Set a starting balance or activate the pool first.');
      row.remaining=Math.min(row.capacity,row.remaining+event.amount);
    }
    const message=payer+' · '+(pool||unit)+' balance '+(row?.remaining??event.amount);
    next.events.push(message);
    return {ok:true,state:next,message};
  }
  if(event.type==='sequence'){
    if(!event.stages?.length)return fail('Queue at least one stage.');
    let current=state;
    const totals=[],links=new Map(),schedule=[];
    for(const [i,stage] of event.stages.entries()){
      if(stage.type!=='activate')return fail('Only activation stages can be queued.');
      const id=String(stage.useName??'').trim().toLowerCase();
      let link;
      if(id){
        if(!stage.phase)return fail('Choose a specific phase for linked stages.');
        link=links.get(id)??{phases:new Set(),groups:new Set(),payments:new Set()};
        if(link.phases.has(stage.phase))return fail('Choose distinct phases for each linked use.');
        link.phases.add(stage.phase);
        const payments=new Set();
        for(const index of stage.cards){
          const b=draft.blocks[index];
          if(!b||(b.assignment?.timing||'No payment')!==stage.phase)continue;
          for(const row of [b.links,...(b.extraCosts||[])]){
            const payment=String(row?.payment??'').trim().toLowerCase();
            if(!payment)continue;
            if(link.payments.has(payment))return fail('A payment name spans linked phases. Give separate costs distinct names.');
            payments.add(payment);
          }
        }
        for(const payment of payments)link.payments.add(payment);
        links.set(id,link);
      }
      schedule.push({stage,link});
    }
    for(const [i,{stage,link}] of schedule.entries()){
      const result=simulateStage(draft,current,stage,link?.groups);
      if(!result.ok)return fail('Stage '+(i+1)+' · '+result.message);
      if(link)for(const limit of result.state.limits){
        if(limit.key.startsWith('group:')&&limit.used>(current.limits.find(l=>l.key===limit.key)?.used??0))
          link.groups.add(limit.key);
      }
      totals.push(...result.totals);
      current=result.state;
    }
    return {ok:true,state:current,totals,message:event.stages.length+' stages simulated.'};
  }
  let request=event;
  if(event.type==='activate'&&event.phase){
    const cards=event.cards.filter(i=>(draft.blocks[i]?.assignment?.timing||'No payment')===event.phase);
    if(!cards.length)return fail('No selected card matches this payment phase.');
    request={...event,cards};
  }
  const result=simulateCosts(draft,next,request,priorGroups);
  if(!result.ok)return fail(result.message);
  for(const t of result.totals||[]){
    if(t.pool)continue;
    const row=result.state.balances.find(x=>x.payer===t.payer&&x.unit===t.unit);
    if(!row)continue;
    if(row.remaining<t.amount)return fail('Insufficient '+t.unit+' for '+t.payer+'.');
    row.remaining-=t.amount;
  }
  result.state.events.push(event.type==='activate'?
    (event.phase||'All timings')+' · cards '+request.cards.map(i=>i+1).join(', '):result.message);
  return result;
}
