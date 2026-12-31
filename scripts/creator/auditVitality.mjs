// Offline triage of source plans. Roles describe review needs, never charges.
import {pathToFileURL} from 'node:url';
import {plans} from './spellPlans.mjs';
import {paymentReport} from './auditPayments.mjs';

export function vitalityRole([op,when,p]){
  if(p.spendTargetHPDice||op==='heal'&&p.spendHitDice&&p.optional)return 'targetDice';
  if(p.requiredHPDice||p.spendHPDice||p.spendHitDice||
    (op==='spend'&&(p.hitDice||p.hpDice))||when==='spend one HP die or fail')return 'casterDice';
  if(op==='reserve dice'&&/HP dice/.test(p.pool))return 'reserveDice';
  if(op==='grant'&&p.bonusAction?.includes('spend one HP die'))return 'optionalHealingDice';
  if(op==='transfer'&&p.maxHitDiceFraction)return 'maximumTransfer';
  if(op==='temporary HP'||Object.hasOwn(p,'temporaryHP'))return 'temporaryHP';
  if(op==='damage'&&when.includes('zero HP'))return 'zeroTrigger';
  if(op==='ward'&&p.consumeBloodAtEnd)return 'bloodMaterial';
  return new Map([
    ['allocate','effectBudget'],['compare','threshold'],['retarget','zeroTrigger'],
    ['replace HP','wardReplacement'],['modify HP','currentAndMaximum'],
    ['transform','form'],['switch form','form'],['form vitality','form'],['possess','form'],
    ['animate','animation'],['summon','summon'],['heal','healing'],
    ['darts','reuseSpentDice'],['staged effect','stageReview'],['sacrifice','sacrifice']
  ]).get(op)??'review';
}

export function vitalityReport(){
  return Object.entries(plans).flatMap(([key,steps])=>{
    const flags=new Set(paymentReport({key,steps,casting:{},targeting:{},lifecycle:{}})
      .filter(c=>c.topics.includes('vitality')).map(c=>c.index));
    return steps.flatMap((step,index)=>{
      const [operation,when,p]=step;
      const flagged=flags.has(index);
      if(!flagged&&operation!=='temporary HP'&&!['temporaryHP','requiredHPDice','spendTargetHPDice',
        'spendHitDice','spendHPDice'].some(field=>Object.hasOwn(p,field)))return [];
      return [{key,index,operation,when,flagged,role:vitalityRole(step)}];
    });
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(vitalityReport(),null,2));
