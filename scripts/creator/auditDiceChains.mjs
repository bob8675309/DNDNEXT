// Inspect source provenance only. A partial copy may intentionally omit a
// casting cost. Never insert it, debit it or collapse independent casts here.
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {plans} from './spellPlans.mjs';
import {chainIndexes,dependencyWarnings} from './spellDrafts.mjs';

export function inspectDiceChains(blocks){
  const findings=[];
  const seen=new Map();
  for(const [position,b] of blocks.entries()){
    const steps=Object.hasOwn(plans,b.sourceKey)?plans[b.sourceKey]:null;
    if(!steps||steps[0][0]!=='reserve dice'||!Number.isInteger(b.index)||!steps[b.index])continue;
    const prior=seen.get(b.sourceKey)??[];
    const issue=reason=>findings.push({position,key:b.sourceKey,index:b.index,reason});
    if(b.index===0){
      if(prior.length)issue('repeated reservation');
      if(b.operation!=='reserve dice'||b.when!==steps[0][1]||!isDeepStrictEqual(b.params,steps[0][2]))
        issue('edited reservation');
      prior.push(position);
      seen.set(b.sourceKey,prior);
    }else if(!prior.length){
      issue(chainIndexes({steps},b.index).includes(0)?'missing earlier reservation':'review omitted casting cost');
    }else if(prior.length>1)issue('ambiguous reservation');
  }
  return {warnings:dependencyWarnings(blocks),findings};
}

export function diceChainReport(){
  return Object.entries(plans).filter(([,steps])=>steps[0][0]==='reserve dice')
    .flatMap(([key,steps])=>steps.map(([operation],index)=>{
      const chain=chainIndexes({steps},index);
      return {key,index,operation,chain,includesReservation:chain.includes(0)};
    }));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(diceChainReport(),null,2));
