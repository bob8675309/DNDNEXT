// Embedded verbatim in the offline workshop. Never spend or rewrite source data.
export function previewMaterials(activation, {ordinary=false, expensive=true}={}) {
  const settings={ordinary,expensive,thresholdGP:100};
  const components=activation?.components;
  const result={settings,status:'review',effectiveComponents:null,prices:[],previewOnly:true};
  if(!Array.isArray(components)||components.some(c=>typeof c!=='string'))return result;
  const material=activation.material;
  const listed=components.some(c=>c.toLowerCase()==='m');
  if(!listed){
    if(material||activation.materialReview)return result;
    return {...result,status:'none',effectiveComponents:[...components]};
  }
  const units={cp:1,sp:10,ep:50,gp:100,pp:1000};
  const prices=material?.listedAmounts??(material?.catalogCostCP!=null?
    [{amount:material.catalogCostCP,unit:'cp'}]:[]);
  if(!Array.isArray(prices))return result;
  for(const price of prices){
    const {amount,unit}=price??{};
    if(!Number.isSafeInteger(amount)||amount<0||typeof unit!=='string'||!Object.hasOwn(units,unit))
      return result;
    const cp=amount*units[unit];
    if(!Number.isSafeInteger(cp))return result;
    result.prices.push({amount,unit,required:cp>settings.thresholdGP*100?expensive:ordinary});
  }
  result.checkQuantity=!!material?.checkQuantity;
  result.checkSource=!!material?.checkSource||!['unknown','retained','conditional','consumed'].includes(material?.consumption);
  if(!prices.length&&result.checkSource&&ordinary!==expensive)return result;
  const decisions=prices.length?result.prices.map(p=>p.required):[ordinary];
  const required=decisions.some(Boolean);
  result.status=!required?'waived':decisions.every(Boolean)?'required':'partial';
  result.effectiveComponents=components.filter(c=>required||c.toLowerCase()!=='m');
  return result;
}
