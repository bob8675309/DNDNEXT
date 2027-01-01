import {useEffect,useRef,useState} from "react";
import {CREATOR_DRAFT_MAX_BYTES,previewCreatorDraft} from "../utils/spellRecipes/creatorDraft.mjs";

const wrap={overflowWrap:"anywhere",whiteSpace:"pre-wrap"};
function EffectSummary({view}) {
  if (!view) return <span>Manual rule review</span>;
  if (view.kind==="condition") return <span>Condition: {view.condition} — immunity and timing require review</span>;
  if (view.kind==="light") return <span>Bright {view.brightFeet} ft · total radius {view.outerFeet} ft</span>;
  return <span>Visibility review required</span>;
}

// Local-only preview. No callback, network call, assignment or publication.
export default function CreatorDraftPreview({allowedKinds}) {
  const [result,setResult]=useState(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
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
      if (request===generation.current) setResult(value);
    } catch (err) {
      if (request===generation.current) setError(err?.message||"Could not read draft.");
    } finally {
      if (request===generation.current) setBusy(false);
    }
  }
  function download() {
    if (!result) return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(result.contract,null,2)],{type:"application/json"}));
    const link=document.createElement("a");
    link.href=url;link.download="dndnext-creator-draft.json";link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  const draft=result?.contract.draft;
  return (
    <section className="card bg-dark text-light border-secondary mt-3" aria-label="Shared effect draft preview">
      <div className="card-body">
        <h2 className="h6 mb-2">Effect draft preview</h2>
        <p className="small mb-2">Open Export draft JSON from the workshop. This is a local preview only. It does not change the selected catalog entry, Build Variant, inventory, or gameplay.</p>
        <label className="form-label small">Open effect draft ({allowedKinds.join(" / ")})
          <input type="file" accept=".json,application/json" className="form-control form-control-sm" onChange={load}/>
        </label>
        <button type="button" className="btn btn-sm btn-outline-light ms-2" disabled={!result&&!busy&&!error}
          onClick={()=>{generation.current++;setResult(null);setError("");setBusy(false);}}>Clear preview</button>
        <button type="button" className="btn btn-sm btn-outline-light ms-2" disabled={!result||busy}
          onClick={download}>Download creator draft</button>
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
          {result.cards.map(card=><article key={card.position} className="border-top border-secondary py-2" style={wrap}>
            <div className="fw-semibold">{card.position+1}. {card.operation}</div>
            <div className="small"><EffectSummary view={card.preview}/></div>
            {card.recovered&&<div className="small text-warning">Recovered custom effect — historical source only</div>}
            {card.issues.map((issue,i)=><div className="small text-warning" key={i}>{issue}</div>)}
            <details><summary>Parameters and source</summary>
              <pre className="small mb-0" style={wrap}>{JSON.stringify(draft.blocks[card.position],null,2)}</pre>
            </details>
          </article>)}
        </>}
      </div>
    </section>
  );
}
