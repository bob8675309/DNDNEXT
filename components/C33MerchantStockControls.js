import { useState } from "react";

// Disposable non-map manager subset. No legacy stock, reroll or travel actions.
export default function C33MerchantStockControls({ commerce, row }) {
  const [quantityDraft, setQuantityDraft] = useState(null);
  const quantity = quantityDraft?.id === row?.id ? quantityDraft?.value ?? "" : "";
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [count, setCount] = useState("1");
  const [payload, setPayload] = useState("{}");
  const [error, setError] = useState("");
  const disabled = commerce.busy || commerce.loading || commerce.uncertain || commerce.stockBlocked || Boolean(commerce.err);
  const run = intent => { setError(""); void commerce.manageStock(intent); };
  function add(event) {
    event.preventDefault();
    try {
      const card = JSON.parse(payload);
      if (!card || typeof card !== "object" || Array.isArray(card)) throw Error("Item payload must be a JSON object.");
      if (!name.trim() || price.trim() === "" || count.trim() === "") throw Error("Enter a name, price and quantity.");
      run({ type: "add", name, price: Number(price), qty: Number(count), payload: card });
    } catch (failure) { setError(failure.message); }
  }
  return <section className="merchant-admin-console" aria-label="Canonical stock management">
    <h3 className="h6">Manage stock</h3>
    <p className="small">Manual stock only. Reroll, bulk rebuilding, wallet administration and travel tools remain unavailable.</p>
    {commerce.stockBlocked && <p role="status">Stock changes blocked. Refresh after a conflict; an unknown transaction requires reconciliation.</p>}
    {error && <p role="alert">{error}</p>}
    <form onSubmit={add} className="d-flex flex-wrap gap-2 align-items-end">
      <label>Stock name<input className="form-control form-control-sm" value={name} onChange={e=>setName(e.target.value)} required disabled={disabled}/></label>
      <label>Stock price GP<input type="number" min="0" step="any" className="form-control form-control-sm" value={price} onChange={e=>setPrice(e.target.value)} required disabled={disabled}/></label>
      <label>Stock quantity<input type="number" min="1" step="1" className="form-control form-control-sm" value={count} onChange={e=>setCount(e.target.value)} required disabled={disabled}/></label>
      <label>Stock JSON payload<textarea className="form-control form-control-sm" value={payload} onChange={e=>setPayload(e.target.value)} disabled={disabled}/></label>
      <button type="submit" className="btn btn-sm btn-outline-success" disabled={disabled}>Add manual stock</button>
    </form>
    {row && <div key={row.id} className="d-flex flex-wrap gap-2 align-items-end mt-2">
      <span>{row.display_name}: {row.qty}</span>
      <button type="button" className="btn btn-sm btn-outline-light" disabled={disabled} onClick={()=>run({type:"delta",row,value:1})}>Increase quantity</button>
      <button type="button" className="btn btn-sm btn-outline-light" disabled={disabled || row.qty===0} onClick={()=>run({type:"delta",row,value:-1})}>Decrease quantity</button>
      <label>Absolute stock quantity<input type="number" min="0" step="1" className="form-control form-control-sm" value={quantity} onChange={e=>setQuantityDraft({id:row.id,value:e.target.value})} disabled={disabled}/></label>
      <button type="button" className="btn btn-sm btn-outline-light" disabled={disabled || quantity.trim()===""} onClick={()=>run({type:"set",row,value:Number(quantity)})}>Set quantity</button>
      <button type="button" className="btn btn-sm btn-outline-danger" disabled={disabled} onClick={()=>{if(window.confirm("Remove this stock row?"))run({type:"remove",row});}}>Remove stock row</button>
    </div>}
    <button type="button" className="btn btn-sm btn-outline-danger mt-2" disabled={disabled || !commerce.completeShelf}
      onClick={()=>{if(window.confirm("Dump the complete merchant shelf?"))run({type:"dump",rows:commerce.stock});}}>Dump complete stock</button>
  </section>;
}
