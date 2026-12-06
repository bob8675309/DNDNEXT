// Source-derived C33 successor to historical T46-GLOBAL-G2; unmounted.
import assert from "node:assert/strict";
import {buildG2GlobalPlayerProfileOverlay} from "./t46_global_g2_player_profile_overlay.mjs";
export function buildC33PlayerProfileCandidate(source) {
  let out=buildG2GlobalPlayerProfileOverlay(source);
  const replace=(from,to)=>{
    assert.equal(out.split(from).length,2,"C33 source anchor drift: "+from);
    out=out.replace(from,to);
  };
  // The original G2 transformation drops both fallbacks. Remove the now-unused
  // direct-permission request and the obsolete safe-column selector.
  const selectorStart=out.indexOf("function characterSelectColumns() {");
  const selectorEnd=out.indexOf("function isCurrentProfileLoadRequest",selectorStart);
  assert.ok(selectorStart>=0 && selectorEnd>selectorStart);
  out=out.slice(0,selectorStart)+out.slice(selectorEnd);
  replace("listResult, playerResult, permissionResult, locationResult, adminResult","listResult, playerResult, locationResult, adminResult");
  replace('        supabase.from("character_permissions").select("character_id,can_inventory,can_edit,can_convert,created_at").eq("user_id", user.id).order("created_at", { ascending: true }),\n',"");
  // Only a successful authoritative empty list (or explicit Create another)
  // can open Forge. Preserve its actor-keyed mounted draft even on failure.
  replace("  const showCreator = creatingCharacter || !character;","  const showCreator = creatingCharacter || (!character && needsCharacter);");
  replace('        <div className={`persistent-player-character-forge ${showCreator && !showLoading ? "" : "is-hidden"}`}', '        {!character && !showLoading && !showCreator && message ? <div className="npc-card m-3" role="alert"><p>{message}</p><button type="button" className="btn btn-sm btn-primary" onClick={openPanel}>Retry linked profiles</button></div> : null}\n\n        <div className={`persistent-player-character-forge ${showCreator && !showLoading ? "" : "is-hidden"}`}');
  // Do not show the error twice when the actual Forge is not available.
  replace('{message ? <div className="alert alert-secondary py-2">{message}</div> : null}','{showCreator && message ? <div className="alert alert-secondary py-2">{message}</div> : null}');
  replace("export default function PlayerCharacterProfilePanelUnified() {","export default function C33PlayerProfileCandidate() {");
  return out;
}
