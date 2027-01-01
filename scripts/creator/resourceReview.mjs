import {sameDiceValue} from './auditDiceChains.mjs';
// Embedded in the private workshop. Always describe original source terms.
// A recipient, payer or price must never be inferred from a draft kind.
export function resourceTerms([op,when,p]){
  if(op==='spend'&&(p.hitDice||p.hpDice||p.requiredHPDice))
    return ['casterDice','Caster spends '+(p.hitDice||p.hpDice||p.requiredHPDice)+' Hit Dice.'+
      (p.optionalExtraPerSlotAbove7?' Extra dice above slot 7 are optional.':'')];
  if(op==='cost'&&p.optionalExtraHPDicePerSlotAbove1)
    return ['casterDice','Caster spends one Hit Die. Up to two extra dice per slot above 1 are optional.'];
  if(op==='cost'&&p.spendHPDice&&p.consume)
    return ['combined','Caster spends '+p.spendHPDice+' Hit Dice and consumes '+p.consume+'. Check the material only once.'];
  if(op==='damage'&&p.spendHitDice)
    return ['casterDice','Caster spends '+p.spendHitDice+' Hit Die. Higher slots raise the temporary HP cap only.'];
  if(op==='heal'&&p.spendTargetHPDice)
    return ['targetDice','Target may spend Hit Dice equal to the triggering slot level. Keep the original caster modifier.'];
  if(op==='heal'&&p.optional&&p.spendHitDice)
    return ['targetDice','Chosen creature may spend one Hit Die plus extra dice for higher slots. Keep the casting modifier separate.'];
  if(op==='grant'&&p.bonusAction?.includes('spend one HP die'))
    return ['optionalDice','Recipient may spend one Hit Die on the healing bonus action. Check the fire lockout.'];
  if(op==='transfer'&&p.maxHitDiceFraction)
    return ['maximum','Optional at the end of a long rest on the same plane. Check the half-dice limit, caster maximum HP floor and restoration.'];
  if(op==='cost'&&p.damage&&p.reducible===false)
    return ['damage','Caster takes '+p.damage+' damage. It cannot be reduced.'];
  if(op==='sacrifice'&&p.consumeBody)return ['sacrifice','Caster dies and the body is consumed. Review return conditions.'];
  if(op==='die'&&p.hp===0&&when==='caster')return ['death','Caster dies. Preserve remaining HP before setting HP to zero.'];
  if(op==='consume'&&p.pieces&&p.endWhenEmpty)return ['shot','Spend one piece per shot even on a successful save.'];
  if(op==='consume'&&p.limitScope==='new draws')return ['draw','Count each new ammunition draw against the limit.'];
  if(p.consumeMaterials==='last cast')return ['deferred','Consume materials on the last cast of the 30-day sequence at the same place.'];
  if(p.lifecycle?.cure?.componentsPerCaster)return ['cure','Check components per curing caster during the simultaneous cure.'];
  if(op==='negotiate'&&p.suggestedGP)return ['service','Negotiate service payment. Suggested prices are optional.'];
  if(op==='release'&&p.paidUpFront)return ['prepaid','Stored spell paid at setup. Avoid charging again at release.'];
  const minimum=p.minimumSlotEachSecondary??p.minimumSlotEach??p.eachSecondaryMustSpendSlotAtLeast;
  if(minimum&&/circle/.test(op+' '+when))return ['circle','Circle path only. Each secondary caster needs a slot of level '+minimum+' or higher.'+
    (p.consume?' Check consumption of '+p.consume+'.':'')];
  return null;
}

export function reviewResources(blocks,sources){
  const seen=new Set(),result=[];
  blocks.forEach((b,position)=>{
    if(!Number.isInteger(b.index)||!Object.hasOwn(sources,b.sourceKey))return;
    const step=sources[b.sourceKey][b.index];
    if(!step)return;
    const terms=resourceTerms(step);
    if(!terms)return;
    const id=b.sourceKey+'#'+b.index;
    const edited=b.operation!==step[0]||b.when!==step[1]||!sameDiceValue(b.params,step[2]);
    const repeated=seen.has(id);
    seen.add(id);
    result.push({position,key:b.sourceKey,index:b.index,category:terms[0],edited,repeated,
      message:(repeated?'Repeated cost card. Verify separate uses. ':'')+
        (edited?'Edited card. Original rule follows. ':'')+terms[1]});
  });
  return result;
}
