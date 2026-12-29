import React from "react";
import dynamic from "next/dynamic";
import {readC33CraftRecipients} from "../../utils/c33CraftRecipientScope.mjs";

// The original 822 KB workspace has unscoped readers and writers. Never mount it
// here unless the disposable source-pinned read-only overlay is installed.
const ReadOnlyWorkspace=dynamic(()=>import("../CraftingWorkspace").then(mod=>
  mod.C33_RECIPIENT_RESEARCH_VERSION===1?mod.default:
    function HeldWorkspace(){return <p role="status" className="text-muted">Crafting workspace integration is held for recipient delivery validation.</p>;}
),{ssr:false});

export default function C33CraftRecipientBoundary({scope,profession}) {
  const [snapshot,setSnapshot]=React.useState({status:"loading",rows:[]});
  const [selected,setSelected]=React.useState("");
  const [revision,retry]=React.useReducer(n=>n+1,0);
  React.useEffect(()=>{
    let active=true;
    setSelected("");
    setSnapshot({status:"loading",rows:[]});
    readC33CraftRecipients(scope,profession,()=>active).then(rows=>{
      if(active&&scope.isCurrent())setSnapshot({status:"ready",rows});
    },()=>{
      if(active&&scope.isCurrent())setSnapshot({status:"error",rows:[]});
    });
    return()=>{active=false;};
  },[scope,profession,revision]);
  if(!scope.isCurrent())return null;
  const {status,rows}=snapshot;
  return <section className="npc-card c33-craft-recipient-boundary" data-c33-recipient-state={status}>
    <div className="npc-card-title">Craft recipients</div>
    {status==="loading"?<p role="status">Checking authorized recipients…</p>:null}
    {status==="error"?<><p role="alert">Craft recipient data unavailable.</p><button type="button" className="btn btn-outline-light" onClick={retry}>Retry recipients</button></>:null}
    {status==="ready"?<>
      {rows.length===0?<p role="status">No authorized craft recipients.</p>:<label className="d-block">Authorized craft recipient
        <select aria-label="Authorized craft recipient" className="form-select" value={selected} onChange={e=>setSelected(rows.some(row=>row.id===e.target.value)?e.target.value:"")}>
          <option value="">Select recipient</option>
          {rows.map(row=><option key={row.id} value={row.id}>{row.name} ({row.target_type==="character"?"Player character":row.target_type})</option>)}
        </select>
      </label>}
      <p className="small text-muted">Read-only research: submission and item delivery are not enabled.</p>
      <ReadOnlyWorkspace mode="panel" disciplineLock={profession[0].toUpperCase()+profession.slice(1)} crafterId={scope.presentation.id} crafter={{id:scope.presentation.id,name:scope.presentation.name,role:scope.presentation.role}} isAdmin={false} startView="recipes" showDisciplineSwitcher={false} c33RecipientRows={rows} />
    </>:null}
  </section>;
}
