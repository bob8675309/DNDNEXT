import React from "react";
import dynamic from "next/dynamic";
import NpcPanel from "../C33CombinedScopedNpc";
import { createClient } from "@supabase/supabase-js";
import { readC33InteractionScope } from "../../utils/c33InteractionScope.mjs";
import { supabase } from "../../utils/supabaseClient";
import { CharacterInteractionContext } from "./CharacterInteractionContext";
import { c33InventorySharedClassCandidate } from "../../utils/c33InventorySharedProfileCandidate";
import { readScopedInventoryClass, useInventoryClassCapability } from "./C33InventoryClassMount";
import C33ReadOnlyClassView from "../C33ReadOnlyClassView";

import C33CraftRecipientBoundary from "./C33CraftRecipientBoundary";
const CharacterClassWorkspace = dynamic(() => import("../CharacterClassWorkspace"), { ssr: false });
const CharacterSpellbookPanel = dynamic(() => import("../CharacterSpellbookPanel"), { ssr: false });
const CharacterFeaturesPanel = dynamic(() => import("../CharacterFeaturesPanel"), { ssr: false });

function characterCraftPortraitUrl(character) {
  const direct = character?.portrait_shop_url || character?.portrait_thumb_url || character?.portrait_url || character?.image_url || "";
  if (direct) return direct;
  const storagePath = character?.portrait_storage_path || "";
  if (!storagePath) return "";
  const cleanPath = String(storagePath).replace(/^\/+/, "");
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ucggczovhmauhshvhusx.supabase.co";
  return `${baseUrl}/storage/v1/object/public/npc-portraits/${cleanPath}`;
}

export const CHARACTER_INTERACTION_VIEWS = ["profile", "class", "features", "sheet", "inventory", "spells", "account", "shop", "craft"];

export function normalizeCharacterInteractionView(value) {
  const view = String(value || "profile").trim().toLowerCase();
  return CHARACTER_INTERACTION_VIEWS.includes(view) ? view : "profile";
}

const craftLabels=Object.freeze({alchemy:"Alchemy",smithing:"Smithing",enchanting:"Enchanting"});

function isMerchantCharacter(character) {
  return String(character?.kind || character?.type || "").toLowerCase() === "merchant";
}

function characterInteractionLabel(view) {
  switch (view) {
    case "class": return "Class";
    case "features": return "Feats & Boons";
    case "sheet": return "Sheet & Rolls";
    case "inventory": return "Inventory";
    case "spells": return "Spellbook";
    case "account": return "Account";
    case "shop": return "Shop";
    case "craft": return "Craft";
    case "profile":
    default:
      return "Profile";
  }
}

export function buildCharacterInteractionTabs({ hasCraftCapability = false, hasShopCapability = false, hasAccountCapability = false } = {}) {
  return CHARACTER_INTERACTION_VIEWS.filter((view) => {
    if (view === "craft") return !!hasCraftCapability;
    if (view === "shop") return !!hasShopCapability;
    if (view === "account") return !!hasAccountCapability;
    return true;
  });
}

function CharacterInteractionTabs({ tabs = [], activeView = "profile", onSelectView = null }) {
  return React.createElement(
    "div",
    { className: "btn-group btn-group-sm character-interaction-tabs", role: "tablist", "aria-label": "Character interaction views" },
    tabs.map((view) => React.createElement(
      "button",
      {
        key: view,
        type: "button",
        className: `btn ${activeView === view ? "btn-primary" : "btn-outline-light"}`,
        onClick: () => typeof onSelectView === "function" ? onSelectView(view) : null,
      },
      characterInteractionLabel(view)
    ))
  );
}

function CharacterCraftShell({ craftProfession = "" }) {
  return React.createElement(
    "div",
    { className: "npc-card character-craft-shell", "data-craft-profession": craftProfession || "" },
    React.createElement("div", { className: "npc-card-title" }, "Craft"),
    React.createElement(
      "div",
      { className: "text-muted" },
      craftProfession ? `Crafting workspace reserved for ${craftProfession}.` : "Crafting workspace reserved."
    )
  );
}

function CharacterInteractionShell({ character = null, activeView = "profile", renderTabs = null, renderCraftView = null }) {
  let body = React.createElement(
    "div",
    { className: "npc-card character-interaction-shell-placeholder" },
    React.createElement("div", { className: "npc-card-title" }, character?.name || "Character"),
    React.createElement("div", { className: "text-muted" }, "Profile shell reserved for shared character interactions.")
  );

  if (activeView === "craft" && typeof renderCraftView === "function") {
    body = renderCraftView() || body;
  }

  return React.createElement(
    "div",
    { className: "character-interaction-shell" },
    typeof renderTabs === "function" ? renderTabs() : null,
    body
  );
}

function CharacterWidePanelShell({ character = null, renderTabs = null, onClose = null, shellClassName = "", children = null, hideClose = false }) {
  const status = String(character?.status || "unknown").toLowerCase();
  const subline = [character?.role, character?.affiliation, character?.race].filter(Boolean).join(" • ");

  return React.createElement(
    "div",
    { className: `npc-panel-inner ${shellClassName}`.trim() },
    React.createElement(
      "div",
      { className: "npc-panel-header" },
      React.createElement(
        "div",
        { className: "d-flex align-items-start justify-content-between gap-3" },
        React.createElement(
          "div",
          { className: "min-w-0" },
          React.createElement(
            "div",
            { className: "d-flex align-items-center gap-2 flex-wrap" },
            React.createElement("h3", { className: "npc-name m-0 text-truncate" }, character?.name || "Character"),
            React.createElement("span", { className: `badge npc-status badge-${status}` }, status)
          ),
          subline ? React.createElement("div", { className: "npc-subline text-truncate" }, subline) : null
        ),
        React.createElement(
          "div",
          { className: "d-flex align-items-center gap-2 flex-wrap justify-content-end flex-shrink-0" },
          typeof renderTabs === "function" ? renderTabs() : null,
          hideClose ? null : React.createElement(
            "button",
            { type: "button", className: "btn btn-sm btn-outline-light", onClick: () => onClose?.(), "aria-label": "Close", title: "Close" },
            "✕"
          )
        )
      )
    ),
    React.createElement(
      "div",
      { className: "npc-panel-body d-block" },
      React.createElement("div", { className: "p-2" }, children)
    )
  );
}

function CharacterClassShell({ character = null, isAdmin = false, renderTabs = null, onClose = null }) {
  return React.createElement(
    CharacterWidePanelShell,
    { character, renderTabs, onClose, shellClassName: "character-class-shell" },
    React.createElement(CharacterClassWorkspace, { character, isAdmin })
  );
}

function CharacterFeaturesShell({ character = null, isAdmin = false, renderTabs = null, onClose = null }) {
  return React.createElement(
    CharacterWidePanelShell,
    { character, renderTabs, onClose, shellClassName: "character-features-shell" },
    React.createElement(CharacterFeaturesPanel, { character, isAdmin })
  );
}

function CharacterSpellbookShell({ character = null, isAdmin = false, renderTabs = null, onClose = null }) {
  return React.createElement(
    CharacterWidePanelShell,
    { character, renderTabs, onClose, shellClassName: "character-spellbook-shell" },
    React.createElement(CharacterSpellbookPanel, { character, isAdmin })
  );
}

function CharacterAccountShell({ character = null, renderTabs = null, onClose = null, accountContent = null }) {
  return React.createElement(
    CharacterWidePanelShell,
    { character, renderTabs, onClose, shellClassName: "character-account-shell" },
    accountContent
  );
}

function ScopedInteractionPanel({ scope, inventoryPreview = false, initialView = "profile", onInteractionViewChange = null, useCharacterInteractionShell = false, accountContent = null, ...props }) {
  const panelCharacter = scope.presentation;
  const panelCharacterId = panelCharacter.id;
  const effectiveIsAdmin = scope.isAdmin;
  const canManageCharacter = scope.canManageCharacter;
  // Only the selected server projection can advertise an NPC workshop.
  const craftProfession = craftLabels[scope.craftProfessions?.[0]] || null;
  const hasCraftCapability = !!craftProfession;
  const hasShopCapability = isMerchantCharacter(panelCharacter) && panelCharacter.storefront_enabled === true;
  const hasAccountCapability = Boolean(accountContent);
  const classDisplay = useInventoryClassCapability(scope, inventoryPreview && c33InventorySharedClassCandidate);
  const interactionTabs = React.useMemo(
    () => buildCharacterInteractionTabs({ hasCraftCapability, hasShopCapability, hasAccountCapability })
      .filter(view => !inventoryPreview || ["profile", "sheet", "shop"].includes(view) || (view === "class" && classDisplay)),
    [hasAccountCapability, hasCraftCapability, hasShopCapability, inventoryPreview, classDisplay]
  );
  const requestedView = normalizeCharacterInteractionView(initialView);
  const safeInitialView = interactionTabs.includes(requestedView) ? requestedView : "profile";
  const [interactionView, setInteractionView] = React.useState(() => safeInitialView);
  const visibleView = inventoryPreview && !interactionTabs.includes(interactionView) ? "profile" : interactionView;

  React.useEffect(() => {
    setInteractionView(safeInitialView);
  }, [safeInitialView, panelCharacterId]);

  const setSafeInteractionView = React.useCallback((nextView) => {
    const normalized = normalizeCharacterInteractionView(nextView);
    const safeView = interactionTabs.includes(normalized) ? normalized : "profile";
    setInteractionView(safeView);
    if (typeof onInteractionViewChange === "function") onInteractionViewChange(safeView);
  }, [interactionTabs, onInteractionViewChange]);

  const renderInteractionTabs = React.useCallback(() => React.createElement(CharacterInteractionTabs, {
    tabs: interactionTabs,
    activeView: visibleView,
    onSelectView: setSafeInteractionView,
  }), [interactionTabs, visibleView, setSafeInteractionView]);

  const renderCraftView = React.useCallback(() => {
    if (!hasCraftCapability) return null;
    const portraitUrl = characterCraftPortraitUrl(panelCharacter);
    return React.createElement(
      "div",
      { className: "character-craft-workspace-shell", "data-craft-profession": craftProfession || "" },
      React.createElement(
        "div",
        { className: "character-craft-workspace-frame", "data-has-portrait": portraitUrl ? "true" : "false" },
        portraitUrl ? React.createElement(
          "aside",
          { className: "character-craft-crafter-card" },
          React.createElement("img", { className: "character-craft-crafter-card__image", src: portraitUrl, alt: "" }),
          React.createElement("div", { className: "character-craft-crafter-card__name" }, panelCharacter?.name || "Crafter"),
          React.createElement("div", { className: "character-craft-crafter-card__discipline" }, craftProfession || "Craft")
        ) : null,
        React.createElement(
          "div",
          { className: "character-craft-workspace-main" },
          React.createElement(C33CraftRecipientBoundary, {scope, profession: scope.craftProfessions[0]})
        )
      )
    );
  }, [craftProfession, effectiveIsAdmin, hasCraftCapability, panelCharacter, panelCharacterId, scope]);

  const wrapWithContext = React.useCallback((node) => React.createElement(
    CharacterInteractionContext.Provider,
    { value: { characterId: panelCharacterId, canManageCharacter: effectiveIsAdmin || canManageCharacter } },
    node
  ), [canManageCharacter, effectiveIsAdmin, panelCharacterId]);

  if (visibleView === "class" && inventoryPreview) {
    // This branch never mounts the writable workspace, or uses its manager context.
    return React.createElement(CharacterWidePanelShell, {
      character: panelCharacter, renderTabs: renderInteractionTabs,
      shellClassName: "character-class-shell", hideClose: true,
    }, React.createElement(C33ReadOnlyClassView, {
      client: supabase, actorId: scope.actorId, characterId: panelCharacterId,
      scope, readScopedDisplay: readScopedInventoryClass,
    }));
  }
  if (visibleView === "class") {
    return wrapWithContext(React.createElement(CharacterClassShell, {
      character: panelCharacter,
      isAdmin: effectiveIsAdmin,
      renderTabs: renderInteractionTabs,
      onClose: props?.onClose,
    }));
  }

  if (interactionView === "features") {
    return wrapWithContext(React.createElement(CharacterFeaturesShell, {
      character: panelCharacter,
      isAdmin: effectiveIsAdmin,
      renderTabs: renderInteractionTabs,
      onClose: props?.onClose,
    }));
  }

  if (interactionView === "spells") {
    return wrapWithContext(React.createElement(CharacterSpellbookShell, {
      character: panelCharacter,
      isAdmin: effectiveIsAdmin,
      renderTabs: renderInteractionTabs,
      onClose: props?.onClose,
    }));
  }

  if (interactionView === "account" && hasAccountCapability) {
    return wrapWithContext(React.createElement(CharacterAccountShell, {
      character: panelCharacter,
      renderTabs: renderInteractionTabs,
      onClose: props?.onClose,
      accountContent,
    }));
  }

  if (useCharacterInteractionShell) {
    return wrapWithContext(React.createElement(CharacterInteractionShell, {
      character: panelCharacter,
      activeView: visibleView,
      renderTabs: renderInteractionTabs,
      renderCraftView,
    }));
  }

  return wrapWithContext(React.createElement(NpcPanel, {
    ...props,
    scope,
    inventoryPreview,
    isAdmin: effectiveIsAdmin,
    npc: panelCharacter,
    initialView: visibleView,
    interactionView: visibleView,
    interactionTabs,
    setInteractionView: setSafeInteractionView,
    renderInteractionTabs,
    craftProfession,
    hasCraftCapability,
    renderCraftView,
  }));
}

/** Unmounted C33 successor. Only the selected identity is accepted from a caller. */
export default function C33CharacterInteractionCandidate({character=null,npc=null,inventoryPreview=false,expectedActorId=null,...props}) {
  const id=String((character||npc)?.id||"");
  const tokenRef=React.useRef(null),actorRef=React.useRef(null),serial=React.useRef(0);
  const [actor,setActor]=React.useState(null);
  React.useEffect(()=>{
    let active=true;
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      if(!active)return;
      const uid=event==="SIGNED_OUT"?null:session?.user?.id||null;
      const token=uid?session?.access_token:null;
      tokenRef.current=token;
      if(actorRef.current?.id===(token?uid:null))return;
      const next=token?{id:uid,epoch:++serial.current}:null;
      actorRef.current=next;setActor(next);
    });
    return()=>{active=false;actorRef.current=null;tokenRef.current=null;subscription.unsubscribe();};
  },[]);
  if(!actor||!id||(inventoryPreview&&actor.id!==expectedActorId))return null;
  return React.createElement(SelectedInteraction,{...props,inventoryPreview,key:actor.epoch+":"+id,actor,id,actorRef,tokenRef});
}

function SelectedInteraction({actor,id,actorRef,tokenRef,...props}) {
  const live=React.useRef(false),generation=React.useRef(0);
  const [scope,setScope]=React.useState(null);
  const [loading,setLoading]=React.useState(true);
  React.useLayoutEffect(()=>{live.current=true;return()=>{live.current=false;generation.current++;};},[]);
  const refresh=React.useCallback(async()=>{
    const ticket=++generation.current;
    const current=()=>live.current&&actorRef.current===actor&&generation.current===ticket;
    setScope(null);setLoading(true);
    const token=tokenRef.current;
    if(!token||!current())return;
    const bound=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{accessToken:async()=>token});
    try{
      const result=await readC33InteractionScope(bound,actor.id,id,current);
      if(!current()||!result)return;
      const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{
        accessToken:async()=>{if(!current()||!tokenRef.current)throw Error("Character scope expired");return tokenRef.current;}
      });
      setScope({...result,actorId:actor.id,client,isCurrent:current,recheck:()=>readC33InteractionScope(client,actor.id,id,current),ticket});
    }catch{}finally{if(current())setLoading(false);}
  },[actor,id,actorRef,tokenRef]);
  React.useEffect(()=>{
    const focus=()=>{if(document.visibilityState==="visible")void refresh();};
    void refresh();
    window.addEventListener("focus",focus);
    document.addEventListener("visibilitychange",focus);
    return()=>{generation.current++;window.removeEventListener("focus",focus);document.removeEventListener("visibilitychange",focus);};
  },[refresh]);
  if(!scope||!scope.isCurrent())return React.createElement("div",{className:"npc-panel-inner",role:"status"},
    loading?"Loading character profile…":"Character Profile unavailable.",
    props.inventoryPreview?null:React.createElement("button",{type:"button",onClick:props.onClose},"Close"));
  return React.createElement(ScopedInteractionPanel,{...props,key:scope.ticket,scope});
}
