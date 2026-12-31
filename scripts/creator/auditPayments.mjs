// Group the broad transfer flags for human review. A match can describe a
// waiver, a condition or an alternative. Never infer a payable amount.
import {transferReport} from './auditTransfers.mjs';
import {analyze} from './spellDrafts.mjs';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const categories={
  examination:/\bcareful examination\b/i,
  dice:/\b(?:spent|reserved) dice\b/i,
  injury:/\bcost\b.*\bdamage\b/i,
  action:/\b(?:actions?|reactions?|study)\b/i,
  movement:/\b(?:movement|speed|feet|foot|ft)\b/i,
  vitality:/\b(?:hp|hit points?|hit dice|hit die|blood|life)\b/i,
  slot:/\bslots?\b/i,
  goods:/\b(?:gp|gold|materials?|rod|pieces|ammunition|meal|components?|body|corpse|objects?|items?|gems?|diamonds?)\b/i,
  pool:/\b(?:charges?|pool|points?|threads?|tokens?|motes?|shared ward|expend effect)\b/i
};
export function paymentReport(row){
  return transferReport(row).cards.filter(card=>card.flags.includes('payment')).map(({index,flags})=>{
    const [operation,when,params]=row.steps[index];
    const text=JSON.stringify([operation,when,params]).replace(/([a-z])([A-Z])/g,'$1 $2').replaceAll('_',' ');
    const topics=Object.keys(categories).filter(topic=>categories[topic].test(text));
    if(params?.cost==='none'||params?.cost===0||params?.actionCost===0)topics.push('explicitZero');
    return {key:row.key,index,operation,expiry:flags.includes('expiry'),topics:topics.length?topics:['unclassified']};
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=analyze(JSON.parse(readFileSync(process.argv[2],'utf8')));
  console.log(JSON.stringify(rows.flatMap(paymentReport),null,2));
}
