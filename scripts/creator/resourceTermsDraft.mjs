// Optional draft terms. Keep raw input for correction and never debit a resource.
export function termFields(){
  return {
    amount:['Base amount'],
    unit:['Resource unit',['Hit Dice','HP','Temporary HP','Spell slots','Charges','GP','CP','Ammunition','Doses','Components']],
    scale:['Increase for each',['Higher slot level','Additional target','Additional use']],
    increment:['Amount per increase'],
    cap:['Maximum amount'],
    consent:['Required consent',['Payer','Recipient','Both','DM review','Neither']],
    limit:['Maximum uses'],
    period:['Reset interval',['Turn','Round','Encounter','Short rest','Long rest','Day','Never']]
  };
}

export function termReview(draft){
  const result=[];
  draft.blocks.forEach((b,position)=>{
    const t=b.terms;
    if(!t)return;
    const issues=[],summary=[];
    const fields=termFields();
    const valid=v=>typeof v==='string'&&/^[1-9][0-9]*$/.test(v)&&Number.isSafeInteger(Number(v));
    for(const [key,[label,options]] of Object.entries(fields)){
      if(!Object.hasOwn(t,key))continue;
      if(options?!options.includes(t[key]):!valid(t[key]))issues.push('Check '+label.toLowerCase()+'.');
    }
    const cost=['amount','unit','increment','scale','cap'].some(k=>Object.hasOwn(t,k));
    let examples=[];
    if(cost){
      if(!t.amount||!t.unit)issues.push('Enter a base amount and resource unit.');
      if(!b.assignment?.payer||!b.assignment?.timing)issues.push('Choose a payer and payment timing.');
      if(b.assignment?.payer==='No payment'||b.assignment?.timing==='No payment')
        issues.push('Remove the cost or change No payment.');
      if(Boolean(t.scale)!==Boolean(t.increment))issues.push('Choose both a scaling rule and an increase.');
      if(t.cap&&Number(t.cap)<Number(t.amount))issues.push('Maximum amount is below the base.');
      if(!issues.length){
        for(const step of t.scale?[0,1,2]:[0]){
          const value=Math.min(Number(t.cap||Infinity),Number(t.amount)+step*Number(t.increment||0));
          if(!Number.isSafeInteger(value)){issues.push('Scaled amount is too large.');break}
          examples.push(value);
        }
        summary.push(examples.join(' → ')+' '+t.unit+(t.scale?' · '+t.scale.toLowerCase():'')+(t.cap?' · cap '+t.cap:''));
      }
    }
    if(Boolean(t.limit)!==Boolean(t.period))issues.push('Choose both maximum uses and reset interval.');
    if(t.limit&&t.period)summary.push(t.limit+' uses · '+(t.period==='Never'?'no reset':'reset each '+t.period.toLowerCase()));
    if(t.consent){
      summary.push('Consent · '+t.consent);
      if(['Both','Payer'].includes(t.consent)&&(!b.assignment?.payer||b.assignment.payer==='No payment'))
        issues.push('Payer consent needs a payer.');
      if(['Both','Recipient'].includes(t.consent)&&(!b.assignment?.recipient||
        ['Area','Object','No recipient'].includes(b.assignment.recipient)))
        issues.push('Recipient consent needs a creature.');
    }
    result.push({position,issues,examples:issues.length?[]:examples,summary:issues.length?'':summary.join(' · ')});
  });
  return result;
}
