// Real React editor stays mounted across signed account and character changes.
// Only the import alias switches between exact original and successor.
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import CreatorBackstoryPanel from "c33-story-under-test";
import { supabase } from "../../utils/supabaseClient";
function Host() {
  const [mounted, setMounted] = useState(false);
  const [characterId, setCharacterId] = useState(window.__C33_CHARACTER_ID__);
  useEffect(() => {
    window.__C33_LOGIN__ = async (email, password) => {
      const r = await supabase.auth.signInWithPassword({ email, password });
      if (r.error) throw Error(r.error.message);
      return r.data.user.id;
    };
    window.__C33_LOGOUT__ = async () => {
      const r = await supabase.auth.signOut();
      if (r.error) throw Error(r.error.message);
    };
    window.__C33_MOUNT__ = () => setMounted(true);
    window.__C33_SELECT__ = id => setCharacterId(id);
    window.__C33_READY__ = true;
  }, []);
  return <main>{mounted ? <CreatorBackstoryPanel characterId={characterId}/> : null}</main>;
}
createRoot(document.getElementById("root")).render(<Host/>);
