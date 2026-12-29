import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { useC33Actor } from "./C33NpcProfileHost";
import C33InventoryProfileConsumer from "./C33InventoryProfileConsumer";
import { OPEN_NPC_PROFILE_EVENT } from "../utils/npcProfileOverlay";
import { NPC_UUID_RE } from "../utils/c34/readNonMapNpcProfileCandidate.mjs";

const focusableSelector = [
  "a[href]", "button:not([disabled])", "input:not([disabled])",
  "select:not([disabled])", "textarea:not([disabled])", '[tabindex]:not([tabindex="-1"])',
].join(",");

export default function GlobalNpcProfileOverlay() {
  const router = useRouter();
  const actorId = useC33Actor();
  const [request, setRequest] = useState(null);
  const surface = useRef(null);
  const opener = useRef(null);
  const close = useCallback(() => setRequest(null), []);
  // Inventory is the approved shell consumer. The existing manager, map
  // and Town retain their own interaction controllers.
  const open = Boolean(request && actorId === request.actorId && router.pathname === "/inventory");

  useEffect(() => {
    if (request && actorId !== request.actorId) close();
  }, [actorId, request, close]);

  useEffect(() => {
    function onOpen(event) {
      const characterId = String(event.detail?.characterId ?? "");
      if (router.pathname !== "/inventory" || !actorId || !NPC_UUID_RE.test(characterId)) return;
      const active = document.activeElement;
      if (!surface.current?.contains(active)) opener.current = active;
      setRequest({ actorId, characterId });
    }
    window.addEventListener(OPEN_NPC_PROFILE_EVENT, onOpen);
    router.events.on("routeChangeStart", close);
    return () => {
      window.removeEventListener(OPEN_NPC_PROFILE_EVENT, onOpen);
      router.events.off("routeChangeStart", close);
    };
  }, [actorId, router.pathname, router.events, close]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    surface.current?.focus();

    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
        return;
      }
      const dialog = surface.current;
      if (event.key !== "Tab" || !dialog) return;
      const elements = [...dialog.querySelectorAll(focusableSelector)]
        .filter(element => element.tabIndex >= 0 && element.getClientRects().length);
      const first = elements[0];
      const last = elements.at(-1);
      const active = document.activeElement;
      if (!first || !dialog.contains(active) || active === dialog ||
          (event.shiftKey ? active === first : active === last)) {
        event.preventDefault();
        (event.shiftKey ? last ?? dialog : first ?? dialog).focus();
      }
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (opener.current?.isConnected) opener.current.focus();
      opener.current = null;
    };
  }, [open, close]);

  if (!open) return null;
  return (
    <div className="app-npc-profile-backdrop" onMouseDown={event => {
      if (event.currentTarget === event.target) close();
    }}>
      <section ref={surface} tabIndex={-1} className="app-npc-profile-shell"
        role="dialog" aria-modal="true" aria-label="Character profile">
        <div className="p-2 d-flex justify-content-end">
          <button type="button" className="btn btn-sm btn-outline-light" onClick={close}>Close</button>
        </div>
        <div className="app-npc-profile-body">
          <C33InventoryProfileConsumer key={actorId + ":" + request.characterId} actorId={actorId} characterId={request.characterId} />
        </div>
      </section>
    </div>
  );
}
