import {useId,useState} from "react";
import {parseCreatorEditJson} from "../utils/spellRecipes/creatorDraftEdit.mjs";
import {CREATOR_EFFECT_OPERATIONS} from "../utils/spellRecipes/creatorEffectVocabulary.mjs";

const common={
  damage:[["dice","Damage dice","text"],["type","Damage type","text"],["flat","Flat damage","number"]],
  heal:[["dice","Healing dice","text"],["flat","Flat healing","number"]],
  "temporary HP":[["dice","Temporary HP dice","text"],["flat","Flat temporary HP","number"],["amount","Temporary HP amount","number"]],
  save:[["ability","Save ability","text"],["failure","Failed save outcome","text"],["success","Successful save outcome","text"]],
  condition:[["condition","Condition","text"]],
  light:[["brightFt","Bright light (ft)","number"],["additionalDimFt","Additional dim light (ft)","number"]],
  reveal:[["dimFt","Dim light (ft)","number"]],
  speed:[["addFt","Added speed (ft)","number"],["factor","Speed multiplier","number"],["ft","Set speed (ft)","number"]],
  resist:[["type","Damage type","text"]],
  "grant sense":[["mode","Sense","text"],["rangeFt","Sense range (ft)","number"]],
  teleport:[["maxFt","Maximum distance (ft)","number"]],
  area:[["shape","Area shape","text"],["radiusFt","Radius (ft)","number"],["sideFt","Side length (ft)","number"]]
};
const json=v=>JSON.stringify(v,null,2);
const parse=(text,label)=>{
  try{return parseCreatorEditJson(text);}catch(e){throw new Error(label+": "+(e?.message||"Invalid JSON."));}
};
function JsonField({label,value,onChange,rows=4}) {
  return <label className="form-label small d-block mb-2">{label}
    <textarea aria-label={label} className="form-control form-control-sm font-monospace" rows={rows}
      spellCheck={false} value={value} onChange={e=>onChange(e.target.value)}/>
  </label>;
}
function TextField({label,value,onChange,...props}) {
  return <label className="form-label small d-block mb-2">{label}
    <input aria-label={label} className="form-control form-control-sm" value={value} onChange={e=>onChange(e.target.value)} {...props}/>
  </label>;
}
function EditButtons({onApply,onCancel,error}) {
  return <>
    {error&&<div className="alert alert-warning py-2" role="alert">{error} Draft unchanged.</div>}
    <div className="d-flex gap-2 flex-wrap">
      <button type="button" className="btn btn-sm btn-primary" onClick={onApply}>Apply changes</button>
      <button type="button" className="btn btn-sm btn-outline-light" onClick={onCancel}>Cancel editing</button>
    </div>
  </>;
}
export function CreatorHeaderFields({draft,onSave,onCancel}) {
  const [name,setName]=useState(draft.name);
  const [values,setValues]=useState(()=>Object.fromEntries(["activation","targeting","lifecycle"].map(k=>[k,json(draft[k])])));
  const [error,setError]=useState("");
  function apply() {
    try{onSave({type:"header",changes:{name,...Object.fromEntries(Object.entries(values).map(([k,v])=>[k,parse(v,k)]))}});}
    catch(e){setError(e?.message||"Invalid draft details.");}
  }
  return <div className="border border-secondary rounded p-2 mb-2">
    <TextField label="Draft name" value={name} onChange={setName} maxLength={300}/>
    {Object.entries(values).map(([k,v])=><JsonField key={k} label={k[0].toUpperCase()+k.slice(1)+" (JSON)"} value={v}
      onChange={x=>setValues(old=>({...old,[k]:x}))}/>)}
    <EditButtons onApply={apply} onCancel={onCancel} error={error}/>
  </div>;
}

export function CreatorCardFields({block,position,onSave,onCancel}) {
  const operationsId=useId();
  const [operation,setOperation]=useState(block.operation);
  const [when,setWhen]=useState(block.when);
  const [params,setParams]=useState(()=>json(block.params));
  const [extra,setExtra]=useState(()=>Object.fromEntries(["assignment","terms","links","extraCosts"].map(k=>[k,Object.hasOwn(block,k)?json(block[k]):""])));
  const [error,setError]=useState("");
  let object=null;
  try {
    const parsed=parseCreatorEditJson(params);
    if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed))object=parsed;
  }catch{}
  function changeParam(key,type,value) {
    if(!object)return;
    // The object is parsed from JSON; not an arbitrary object or prototype path.
    const next={...object};
    if(value==="")delete next[key];
    else if(type==="number"){
      const n=Number(value);if(!Number.isFinite(n))return;
      next[key]=n;
    }else next[key]=value;
    setParams(json(next));
  }
  function apply() {
    try {
      const changes={operation,when,params:parse(params,"Parameters")};
      for(const [k,v] of Object.entries(extra))changes[k]=v.trim()?parse(v,k):null;
      onSave({type:"card",position,changes});
    } catch(e){setError(e?.message||"Invalid effect card.");}
  }
  return <div className="border border-secondary rounded p-2 mt-2">
    <TextField label="Effect operation" value={operation} onChange={setOperation} maxLength={300} list={operationsId}/>
    <datalist id={operationsId}>{CREATOR_EFFECT_OPERATIONS.map(op=><option key={op} value={op}/>)}</datalist>
    <TextField label="Trigger or branch" value={when} onChange={setWhen} maxLength={300}/>
    {Object.hasOwn(common,operation)&&object&&<div className="row g-2">
      {common[operation].map(([key,label,type])=>{
        const v=Object.hasOwn(object,key)?object[key]:undefined;
        const incompatible=v!==undefined&&typeof v!==(type==="number"?"number":"string");
        return <div className="col-sm-6" key={key}>
          <TextField label={label} value={incompatible?"":v??""} type={type==="number"?"number":"text"} step={type==="number"?"any":undefined}
            disabled={incompatible} onChange={x=>changeParam(key,type,x)}/>
          {incompatible&&<div className="small text-warning">Existing structured value — edit in parameters below.</div>}
        </div>;
      })}
    </div>}
    <JsonField label="Parameters (JSON)" value={params} onChange={setParams} rows={5}/>
    <details className="mb-2">
      <summary>Assignments, costs and linked resources</summary>
      <p className="small mb-2">Leave an optional field empty to remove its override. These values are authored draft data, not validated payment or execution instructions.</p>
      {Object.entries(extra).map(([k,v])=><JsonField key={k} label={k==="extraCosts"?"Additional costs (JSON array)":k[0].toUpperCase()+k.slice(1)+" (JSON)"}
        value={v} onChange={x=>setExtra(old=>({...old,[k]:x}))} rows={3}/>)}
    </details>
    <EditButtons onApply={apply} onCancel={onCancel} error={error}/>
  </div>;
}
