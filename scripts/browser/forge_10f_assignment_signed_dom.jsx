import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import AssignItemButton from "../../components/AssignItemButton";
import { supabase } from "../../utils/supabaseClient";

// Fictional fixture view; the actual inventory page is not mounted. The
// inventory read uses its existing recipient query, with the actual client.
function Fixture({ ownerType, ownerId, item, readOnly }) {
  const [completed, setCompleted] = useState(0);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    let query = supabase.from("inventory_items").select("*").order("created_at", { ascending: false });
    query = ownerType === "player"
      ? query.eq("user_id", ownerId).or("owner_type.is.null,owner_type.eq.player")
      : query.eq("owner_type", ownerType).eq("owner_id", ownerId);
    const result = await query;
    if (result.error) { setError(result.error.message); return; }
    setRows(result.data || []);
  }, [ownerType, ownerId]);
  useEffect(() => { if (readOnly) void refresh(); }, [readOnly, refresh]);
  return <main>
    <h1>{readOnly ? "Received inventory" : "Assign campaign equipment"}</h1>
    {!readOnly && <AssignItemButton item={item} ownerType={ownerType} ownerId={ownerId}
      onAssigned={() => { setCompleted(count => count + 1); void refresh(); }}>Assign reward</AssignItemButton>}
    <output id="completed">{completed}</output>
    {error && <p role="alert">{error}</p>}
    <ul aria-label="Inventory result">
      {rows.filter(row => row.item_id === item.id).map(row => <li key={row.id}>
        {row.item_name} | {row.item_type} | AC +{row.card_payload?.bonusAc}
      </li>)}
    </ul>
  </main>;
}
window.mountAssignmentFixture = async ({ email, password, ...props }) => {
  const result = await supabase.auth.signInWithPassword({ email, password });
  if (result.error) throw new Error("Fictional fixture sign-in failed");
  createRoot(document.getElementById("fixture-root")).render(<Fixture {...props} />);
  return result.data.user.id;
};
