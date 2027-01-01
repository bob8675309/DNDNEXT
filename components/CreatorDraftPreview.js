import {useEffect,useRef,useState} from "react";
import {CREATOR_DRAFT_MAX_BYTES,CREATOR_DRAFT_MAX_CHARS,previewCreatorDraft} from "../utils/spellRecipes/creatorDraft.mjs";
import {createCreatorDraft,editCreatorDraft,CREATOR_EFFECT_TEMPLATES} from "../utils/spellRecipes/creatorDraftEdit.mjs";
import {CreatorHeaderFields,CreatorCardFields} from "./CreatorDraftFields";

const wrap={overflowWrap:"anywhere",whiteSpace:"pre-wrap"};
function EffectSummary({view}) {
  if (!view) return <span>Manual rule review</span>;
  if (view.kind==="condition") return <span>Condition: {view.condition} — immunity and timing require review</span>;
  if (view.kind==="light") return <span>Bright {view.brightFeet} ft · total radius {view.outerFeet} ft</span>;
  return <span>Visibility review required</span>;
}

// Local-only draft editor. No callback, network call, assignment or publication.
export default function CreatorDraftPreview({allowedKinds}) {
  const [result,setResult]=useState(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [previous,setPrevious]=useState(null);
  const [editing,setEditing]=useState(null);
  const [kind,setKind]=useState(allowedKinds[0]);
  const [template,setTemplate]=useState("custom");
  const generation=useRef(0);
  useEffect(()=>()=>{generation.current++;},[]);
  async function load(event) {
    const file=event.currentTarget.files?.[0];
    event.currentTarget.value="";
    if (!file) return;
    const request=++generation.current;
    setBusy(true);setError("");
    try {
      if (file.size>CREATOR_DRAFT_MAX_BYTES) throw new Error("Draft file exceeds review limit.");
      const value=previewCreatorDraft(await file.text(),allowedKinds);
      if (request===generation.current) {
        setPrevious(result);setResult(value);setEditing(null);
      }
    } catch (err) {
      if (request===generation.current) setError(err?.message||"Could not read draft.");
    } finally {
      if (request===generation.current) setBusy(false);
    }
  }
  function commit(action) {
    if(!result||busy)throw new Error("No editable draft.");
    const next=editCreatorDraft(JSON.stringify(result.contract),JSON.stringify(action),allowedKinds);
    setPrevious(result);setResult(next);setEditing(null);setError("");
  }
  function act(action) {
    try{commit(action);}catch(err){setError(err?.message||"Could not edit draft.");}
  }
  function create() {
    try {
      const next=createCreatorDraft(kind,allowedKinds);
      generation.current++;setPrevious(result);setResult(next);setError("");setEditing(null);setBusy(false);
    }catch(err){setError(err?.message||"Could not create draft.");}
  }
  function download() {
    if (!result) return;
    const compact=JSON.stringify(result.contract);
    const pretty=JSON.stringify(result.contract,null,2);
    if(compact.length>CREATOR_DRAFT_MAX_CHARS){setError("Versioned draft exceeds review limit; reduce draft size before downloading.");return;}
    const url=URL.createObjectURL(new Blob([pretty.length<=CREATOR_DRAFT_MAX_CHARS?pretty:compact],{type:"application/json"}));
    const link=document.createElement("a");
    link.href=url;link.download="dndnext-creator-draft.json";link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  const draft=result?.contract.draft;
  const locked=busy||editing!==null;
  return (
    <section className="card bg-dark text-light border-secondary mt-3" aria-label="Shared effect draft preview">
      <div className="card-body">
        <h2 className="h6 mb-2">Effect draft editor</h2>
        <p className="small mb-2">Create or open a local effect draft. Changes apply only to the downloadable draft, not the selected catalog entry, Build Variant, inventory, or gameplay.</p>
        <label className="form-label small">Open effect draft ({allowedKinds.join(" / ")})
          <input type="file" accept=".json,application/json" className="form-control form-control-sm" disabled={locked} onChange={load}/>
        </label>
        <div className="d-flex gap-2 align-items-end flex-wrap mb-2">
          {allowedKinds.length>1&&<label className="form-label small mb-0">New draft kind
            <select aria-label="New draft kind" className="form-select form-select-sm" value={kind} disabled={locked} onChange={e=>setKind(e.target.value)}>
              {allowedKinds.map(k=><option key={k} value={k}>{k}</option>)}
            </select>
          </label>}
          <button type="button" className="btn btn-sm btn-outline-light" disabled={locked} onClick={create}>New {allowedKinds.length===1?allowedKinds[0]+" ":""}draft</button>
          <button type="button" className="btn btn-sm btn-outline-light" disabled={locked||(!result&&!error)}
            onClick={()=>{generation.current++;setPrevious(result);setResult(null);setError("");setBusy(false);}}>Clear preview</button>
          <button type="button" className="btn btn-sm btn-outline-light" disabled={locked||!previous}
            onClick={()=>{setResult(previous);setPrevious(null);setError("");}}>Undo last change</button>
          <button type="button" className="btn btn-sm btn-outline-light" disabled={!result||locked}
            onClick={download}>Download creator draft</button>
        </div>
        {busy&&<div role="status">Reading draft…</div>}
        {error&&<div className="alert alert-warning mt-2 mb-0" role="alert">{error}{result?" Previous preview retained.":""}</div>}
        {draft&&<>
          <div className="mt-3" style={wrap}>
            <strong>{draft.name}</strong> · {draft.kind} · {draft.sourceKey}
          </div>
          <p className="small mb-2" role="status">{result.cards.length} cards · {result.partialCount} partial previews · {result.manualCount} manual review</p>
          <p className="small">Source links and historical snapshots are not verified here. All effects require rule review; none are executable.</p>
          <details className="mb-2"><summary>Draft activation, targets and lifecycle</summary>
            <pre className="small mb-0" style={wrap}>{JSON.stringify({activation:draft.activation,targeting:draft.targeting,lifecycle:draft.lifecycle},null,2)}</pre>
          </details>
          <button type="button" className="btn btn-sm btn-outline-light mb-2" disabled={locked}
            onClick={()=>{setError("");setEditing("header");}}>Edit draft details</button>
          {editing==="header"&&<CreatorHeaderFields draft={draft} onSave={commit} onCancel={()=>setEditing(null)}/>}
          <div className="d-flex flex-wrap align-items-end gap-2 mb-2">
            <label className="form-label small mb-0">New effect template
              <select aria-label="New effect template" className="form-select form-select-sm" value={template} disabled={locked} onChange={e=>setTemplate(e.target.value)}>
                {CREATOR_EFFECT_TEMPLATES.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <button type="button" className="btn btn-sm btn-outline-light" disabled={locked||draft.blocks.length>=500}
              onClick={()=>act({type:"add",template})}>Add effect</button>
          </div>
          {result.cards.map(card=><article key={card.position} className="border-top border-secondary py-2" style={wrap}>
            <div className="fw-semibold">{card.position+1}. {card.operation}</div>
            <div className="small"><EffectSummary view={card.preview}/></div>
            {card.recovered&&<div className="small text-warning">Recovered custom effect — historical source only</div>}
            {card.issues.map((issue,i)=><div className="small text-warning" key={i}>{issue}</div>)}
            <details><summary>Parameters and source</summary>
              <pre className="small mb-0" style={wrap}>{JSON.stringify(draft.blocks[card.position],null,2)}</pre>
            </details>
            <div className="d-flex flex-wrap gap-2 mt-2">
              <button type="button" className="btn btn-sm btn-outline-light" disabled={locked}
                onClick={()=>{setError("");setEditing(card.position);}}>Edit card {card.position+1}</button>
              <button type="button" className="btn btn-sm btn-outline-light" disabled={locked||card.position===0}
                onClick={()=>act({type:"move",position:card.position,direction:-1})}>Move card {card.position+1} up</button>
              <button type="button" className="btn btn-sm btn-outline-light" disabled={locked||card.position===result.cards.length-1}
                onClick={()=>act({type:"move",position:card.position,direction:1})}>Move card {card.position+1} down</button>
              <button type="button" className="btn btn-sm btn-outline-danger" disabled={locked}
                onClick={()=>act({type:"remove",position:card.position})}>Remove card {card.position+1}</button>
            </div>
            {editing===card.position&&<CreatorCardFields key={card.position} block={draft.blocks[card.position]}
              position={card.position} onSave={commit} onCancel={()=>setEditing(null)}/>}
          </article>)}
        </>}
      </div>
    </section>
  );
}
