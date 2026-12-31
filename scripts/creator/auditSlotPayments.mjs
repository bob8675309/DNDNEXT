// Review the slot subset of paymentReport. No cast, charge or transfer authority.
import {pathToFileURL} from 'node:url';
import {paymentReport} from './auditPayments.mjs';
import {plans} from './spellPlans.mjs';

const scaling=/^(?:eachSlotAbove\d+|perHigherSlot|optionalExtraPerSlotAbove7|extraTargetsPerSlot|attacksByMinSlot|optionalExtraHPDicePerSlotAbove1|extraD12PerSlotAbove1|extraHitDicePerSlot|perSlotAboveFive|extraDicePerSlotAboveTwo)$/;

export function slotReview([operation,when,p]){
  const signals=new Set();
  function visit(value){
    if(value&&typeof value==='object'){
      for(const [name,child] of Object.entries(value)){
        if(/slot/i.test(name)){
          if(scaling.test(name))signals.add('scaling');
          else if(name==='effectiveSlotBonus'&&operation==='empower')signals.add('effectiveLevel');
          else if(name==='spendSlot'&&child===false)signals.add('preserveInterruptedSlot');
          else if(name==='spentSlotConsumed'&&child===true)signals.add('alreadySpent');
          else if(['minimumSlotEach','minimumSlotEachSecondary','eachSecondaryMustSpendSlotAtLeast'].includes(name)
            &&Number.isInteger(child)&&child>0&&child<=9&&/circle/.test(operation+' '+when))
            signals.add('secondaryCaster');
          else if(name!=='failIfMissingSlot'||child!==true)signals.add('review');
        }
        visit(child);
      }
    }else if(typeof value==='string'&&/\bslots?\b/i.test(value)){
      if(value==='glyph slot'&&p.paidUpFront===true&&operation==='release')signals.add('prepaid');
      else if(value==='normal slot spent, no effect'&&p.failure===value)signals.add('spentOnFailure');
      else if(value==='slot level'&&p.spendTargetHPDice===value)signals.add('targetHitDice');
      else signals.add('review');
    }
  }
  visit([operation,when,p]);
  if(p.failIfMissingSlot&&!signals.has('secondaryCaster'))signals.add('review');
  if(!signals.size)signals.add('review');
  return [...signals].sort();
}

export function slotReport(){
  return Object.entries(plans).flatMap(([key,steps])=>{
    const cards=paymentReport({key,steps,casting:{},targeting:{},lifecycle:{}});
    return cards.filter(c=>c.topics.includes('slot')).map(({index,operation,expiry})=>
      ({key,index,operation,expiry,signals:slotReview(steps[index])}));
  });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(slotReport(),null,2));
