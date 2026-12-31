// Offline review of original plans only. Never infer inventory deductions.
import {pathToFileURL} from 'node:url';
import {plans} from './spellPlans.mjs';
import {paymentReport} from './auditPayments.mjs';

export function goodsRole([op,when,p]){
  if(op==='consume'){
    if(when==='each shot regardless of save'&&p.pieces===1&&p.endWhenEmpty)return 'perShot';
    if(when==='ammunition drawn'&&p.quantity===1&&p.limitScope==='new draws')return 'perDraw';
    if(when==='complete meal'&&p.hours===1)return 'mealCompletion';
  }
  if(op==='extend'&&when==='same place daily'&&p.days===30&&p.consumeMaterials==='last cast')
    return 'finalCast';
  const cure=p.lifecycle?.cure;
  if(op==='staged effect'&&cure?.simultaneous&&cure.componentsPerCaster===1&&cure.distinctCastersPerStage===1)
    return 'curePerCaster';
  if(op==='negotiate'&&p.suggestedGP)return 'negotiatedService';
  if(op==='circle override'&&when==='only on circle casting'&&p.consume)return 'circleMaterial';
  if(op==='cost'&&p.spendHPDice===9&&p.consume&&p.failIfInsufficient)return 'reactionMaterialAndDice';
  if(op==='transform'&&p.consume==='rod')return 'transformationInput';
  if(op==='access'&&when==='consume brain of non-undead corpse')return 'corpseInput';
  if(op==='sacrifice'&&p.consumeBody&&p.death)return 'bodySacrifice';
  if(op==='create material'&&p.material==='iron')return 'output';
  if(op==='animate'&&p.budget&&p.cost)return 'targetBudget';
  if(op==='pin'&&p.extraClimbCost===false)return 'movementExemption';
  if(op==='transform'&&p.form==='ghost')return 'formChange';
  if(['appearance','aura','release'].includes(op)&&['action','Magic action'].includes(p.editCost??p.cost))
    return 'action';
  return 'review';
}

export function goodsReport(){
  return Object.entries(plans).flatMap(([key,steps])=>{
    const cards=paymentReport({key,steps,casting:{},targeting:{},lifecycle:{}});
    return cards.filter(c=>c.topics.includes('goods')).map(({index})=>{
      const step=steps[index];
      return {key,index,operation:step[0],when:step[1],role:goodsRole(step)};
    });
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(goodsReport(),null,2));
