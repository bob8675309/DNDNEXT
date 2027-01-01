// Draft-only overrides. An absent assignment leaves original terms intact.
export function assignmentOptions(kind){
  const actor={spell:'Caster',item:'Item user',potion:'Drinker'}[kind];
  return {
    payer:[actor,'Selected target','Secondary casters','Creator','No payment'],
    recipient:[actor,'Selected target','Each affected creature','Object','Area','No recipient'],
    timing:['Preparation','Activation','On trigger','Each use','Each turn','Final cast','On expiry','No payment']
  };
}

export function assignmentReview(draft){
  const options=assignmentOptions(draft.kind);
  const result=[];
  draft.blocks.forEach((b,position)=>{
    if(!Object.hasOwn(b,'assignment'))return;
    const a=b.assignment;
    const issues=[];
    for(const [key,values] of Object.entries(options))
      if(!values.includes(a?.[key]))issues.push('Choose a valid '+(key==='timing'?'payment time':key)+'.');
    if((a?.payer==='No payment')!==(a?.timing==='No payment'))
      issues.push('Use No payment for both payer and timing, or choose a payer and a payment time.');
    if(a?.payer==='Secondary casters'&&draft.kind!=='spell')
      issues.push('Identify the participating casters before using this effect outside a spell.');
    result.push({position,issues});
  });
  return result;
}
