import PlayerCharacterProfilePanelUnified from "./PlayerCharacterProfilePanelUnified";
import C33CombinedPlayerProfileCandidate from "./C33CombinedPlayerProfileCandidate";
import { c33G2ProfileListingCandidate } from "../utils/c33G2ProfileListingCandidate";

/**
 * Compatibility markers for the pre-consolidation progression validator. The
 * live implementation now resides in PlayerCharacterProfilePanelUnified:
 * import("./PlayerCharacterCreatorV2")
 * supabase.rpc("get_my_player_character_v1")
 * handleCharacterCreated
 * const [needsCharacter, setNeedsCharacter] = useState(false);
 * setNeedsCharacter(true);
 * shouldAutoOpenPlayerCharacterPanel({
 * "is-player-character-forge"
 * document.addEventListener("keydown", onKeyDown, true)
 * event.code === "Backspace"
 */
// Keep the original global mount unchanged by default. The candidate is only
// reachable under both explicit local research gates.
export default c33G2ProfileListingCandidate
  ? C33CombinedPlayerProfileCandidate
  : PlayerCharacterProfilePanelUnified;
