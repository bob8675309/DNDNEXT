import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { guard } from "../tranche10a/sources.mjs";
import { loadSource, verifySource } from "../../audits/verify_forge_tranche10c.mjs";

export const inventoryRoute = "/__tranche10c_inventory";
export const optIn = "DISPOSABLE_10C_GLOBAL_PROFILE_ONLY";
const roleImport = 'import { readTownGameManagerCapabilitiesCandidate } from "../utils/c34/t31GameManagerRoleProfileCandidate.mjs";';

export function replaceOnce(src, anchor, replacement) {
 assert.equal(src.split(anchor).length, 2, "10C exact source anchor: " + anchor.slice(0, 92));
 return src.replace(anchor, replacement);
}

export function deriveOverlay(src) {
 src = replaceOnce(src, 'import { OPEN_NPC_PROFILE_EVENT } from "../utils/npcProfileOverlay";',
  'import { OPEN_NPC_PROFILE_EVENT } from "../utils/npcProfileOverlay";\nimport { readTownGameManagerNpcProfileCandidate } from "../utils/c34/t31GameManagerRoleProfileCandidate.mjs";\n' + roleImport);
 src = replaceOnce(src, '() => import("./character/CharacterInteractionPanel")', '() => import("./character/Tranche10cCharacterInteractionPanel")');
 const originalColumns = src.slice(src.indexOf("// Explicitly exclude"), src.indexOf("export default function"));
 assert.match(originalColumns, /const PROFILE_COLUMNS/);
 src = replaceOnce(src, originalColumns, "");
 src = replaceOnce(src, "  const requestRef = useRef(0);", "  const requestRef = useRef(0);\n  const openedAuthority = useRef(null);");
 src = replaceOnce(src, "    requestRef.current += 1; // invalidate pending profile/role reads",
  "    requestRef.current += 1; // invalidate pending profile/role reads\n    openedAuthority.current = null;");
 src = replaceOnce(src, '      if (router.pathname === "/npcs") return;',
  '      if (router.pathname === "/npcs" || router.pathname === "/__tranche10a_npcs") return;');
 src = replaceOnce(src, "      const currentRequest = ++requestRef.current;",
  "      const currentRequest = ++requestRef.current;\n      openedAuthority.current = null;");
 const read = src.slice(src.indexOf("        const [rowResult"), src.indexOf("        setLoading(false);\n      })"));
 assert.match(read, /supabase\.rpc\("is_admin"/);
 src = replaceOnce(src, read, `        const isCurrent = () => currentRequest === requestRef.current;
        const result = await readTownGameManagerNpcProfileCandidate(supabase, id, {isCurrent});
        if (!isCurrent()) return;
        if (result.status !== "ok" || result.profile?.id !== id) {
          setError("This character profile is unavailable to your account.");
          setLoading(false);
          return;
        }
        const snapshot = await readTownGameManagerCapabilitiesCandidate(supabase, {isCurrent});
        if (!isCurrent()) return;
        if (snapshot.status !== "ok" || snapshot.actorId !== authUserIdRef.current ||
            snapshot.capabilities.role !== result.roleCapabilities.role) {
          setError("This character profile is unavailable to your account.");
          setLoading(false);
          return;
        }
        const {data: canEdit, error: editError} = await supabase.rpc("can_manage_character_progression_v1", {p_character_id:id});
        if (!isCurrent()) return;
        if (editError) {
          setError("This character profile is unavailable to your account.");
          setLoading(false);
          return;
        }
        openedAuthority.current = {actorId:snapshot.actorId, role:snapshot.capabilities.role, id, canEdit};
        setCharacter(result.profile);
        setIsAdmin(snapshot.capabilities.isGameManager);
`);
 src = replaceOnce(src, "  if (!requested) return null;", `  useEffect(() => {
    async function revalidate() {
      const previous = openedAuthority.current;
      const epoch = requestRef.current;
      if (!previous || !requested || document.visibilityState !== "visible") return;
      const isCurrent = () => epoch === requestRef.current && previous === openedAuthority.current;
      const current = await readTownGameManagerCapabilitiesCandidate(supabase, {isCurrent});
      if (!isCurrent()) return;
      if (current.status !== "ok" || current.actorId !== previous.actorId || current.capabilities.role !== previous.role) {
        close();
        return;
      }
      const {data, error} = await supabase.rpc("can_manage_character_progression_v1", {p_character_id:previous.id});
      if (isCurrent() && (error || data !== previous.canEdit)) close();
    }
    const check = () => { void revalidate().catch(() => close()); };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [requested, close]);

  if (!requested) return null;`);
 src = replaceOnce(src, "            key={character.id}", '            key={openedAuthority.current.actorId + ":" + character.id}\n            profileActorId={openedAuthority.current.actorId}');
 src = replaceOnce(src, "export default function GlobalNpcProfileOverlay()", "function GlobalNpcProfileOverlay()");
 // Activate at the scoped inventory entry. The original overlay then stays
 // mounted in the app shell as the user moves to other non-map routes.
 return src + `

export default function InventoryActivatedGlobalNpcProfileOverlay() {
  const {pathname} = useRouter();
  const isInventory = pathname === "/inventory" || pathname === "/__tranche10c_inventory";
  const [activated, setActivated] = useState(false);
  useEffect(() => { if (isInventory) setActivated(true); }, [isInventory]);
  return activated || isInventory ? <>
    <span hidden data-tranche10c-global-mounted="" />
    <GlobalNpcProfileOverlay />
  </> : null;
}
`;
}

export function deriveInteraction(src) {
 src = replaceOnce(src, 'import NpcPanel from "../NpcPanel";', 'import NpcPanel from "../Tranche10cNpcPanel";');
 const fallback = src.slice(src.indexOf("  React.useEffect(() => {\n    if (requestedIsAdmin)"),
  src.indexOf("  React.useEffect(() => {\n    let active = true;\n    async function resolveCharacterManagement"));
 assert.match(fallback, /supabase\.rpc\("is_admin"\)/);
 src = replaceOnce(src, fallback, "");
 return replaceOnce(src, "  const [resolvedAdmin, setResolvedAdmin] = React.useState(requestedIsAdmin);\n  const [canManageCharacter, setCanManageCharacter] = React.useState(requestedIsAdmin);\n  const effectiveIsAdmin = requestedIsAdmin || resolvedAdmin;",
 "  const [canManageCharacter, setCanManageCharacter] = React.useState(requestedIsAdmin);\n  const effectiveIsAdmin = requestedIsAdmin;");
}

export function deriveInventory(src) {
 src = replaceOnce(src, 'import { openNpcProfile } from "@/utils/npcProfileOverlay";',
  'import { openNpcProfile } from "@/utils/npcProfileOverlay";\n' + roleImport);
 src = replaceOnce(src, "export default function InventoryPage() {", "function InventoryPage() {");
 const legacy = src.slice(src.indexOf("      // Prefer SECURITY DEFINER RPC"), src.indexOf("      // Players/NPCs/Merchants lists"));
 assert.match(legacy, /supabase\.rpc\("is_admin"/);
 src = replaceOnce(src, legacy, `      const current = await readTownGameManagerCapabilitiesCandidate(supabase, {isCurrent: () => mounted});
      if (!mounted || current.actorId !== sess.user.id || current.status !== "ok") return;
      const admin = current.capabilities.canManageCharacterInventory;
      setIsAdmin(admin);

`);
 const merchantMetadata = `          const { data: mer } = await supabase
            .from("characters")
            .select("id,name,kind,location_id,state")
            .eq("id", charId)
            .maybeSingle();`;
 // Stage 1 never granted the legacy internal movement state column.
 src = replaceOnce(src, merchantMetadata, `          const { data: mer } = await supabase
            .rpc("get_npc_profile_visible_v1", {p_character_id:charId});`);
 src = replaceOnce(src, "if (mer.state) extras.push(mer.state);", "if (mer.status) extras.push(mer.status);");
 // Remount the complete page on actor change. Keep its original signed-out
 // cleanup and protect pending initial reads with the existing mount flag.
 return src + `

export default function ScopedInventoryPage() {
  const router = useRouter();
  const [actor, setActor] = useState(undefined);
  const [authorityRevision, setAuthorityRevision] = useState(0);
  useEffect(() => {
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event, session) => {
      setActor(session?.user?.id || null);
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!actor) return;
    let generation = 0;
    let previous;
    async function refreshAuthority() {
      const request = ++generation;
      const isCurrent = () => request === generation;
      const result = await readTownGameManagerCapabilitiesCandidate(supabase, {isCurrent});
      if (!isCurrent()) return;
      const role = result.status === "ok" && result.actorId === actor ? result.capabilities.role : null;
      if (previous !== undefined && previous !== role) setAuthorityRevision(value => value + 1);
      previous = role;
    }
    const refresh = () => { void refreshAuthority(); };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      generation++;
      window.removeEventListener("focus", refresh);
    };
  }, [actor]);
  const key = JSON.stringify([actor, router.query.ownerType, router.query.ownerId, authorityRevision]);
  return <div data-tranche10c-inventory="original">
    {actor === undefined ? null : <InventoryPage key={key} />}
  </div>;
}
`;
}

export async function injectGlobalProfile(root, pages) {
 assert.ok(guard());
 assert.equal(process.env.DNDNEXT_TRANCHE10C_CONFIRM, optIn);
 assert.ok(root.startsWith(process.env.RUNNER_TEMP + "/tranche10a-"));
 const manifest = loadSource();
 verifySource(manifest, root);
 const original = path => readFileSync(manifest.original.find(row => row.path === path).archive, "utf8");
 const held = path => readFileSync(join(root, path), "utf8");
 const write = (path, value, flag = "wx") => writeFileSync(join(root, path), value, {flag});
 const p4a = await import(pathToFileURL(join(root, "scripts/integration/c34/candidates/t46_p3_p4a_composed_overlays.mjs")));

 let npc = p4a.buildHeldNpcWithIntelAndPrint(original("components/NpcPanel.js"));
 npc = replaceOnce(npc, 'from "./CharacterSheetPanel"', 'from "./Tranche10cCharacterSheetPanel"');
 npc = replaceOnce(npc, 'import("./MerchantPanel")', 'import("./Tranche10cMerchantPanel")');
 npc = replaceOnce(npc, "NpcPanel({ npc, isAdmin", "NpcPanel({ npc, profileActorId, isAdmin");
 npc = replaceOnce(npc, "                  freshPrintAuthorizationCharacterId={npcId}",
  "                  freshPrintAuthorizationCharacterId={npcId}\n                  freshPrintActorId={profileActorId}\n                  freshPrintRequiresManager={isAdmin}");
 let sheet = p4a.buildGuardedSheetPanel(held("components/CharacterSheetPanel.js"));
 sheet = roleImport + "\n" + sheet;
 sheet = replaceOnce(sheet, "  freshPrintAuthorizationCharacterId = null,",
  "  freshPrintAuthorizationCharacterId = null,\n  freshPrintActorId = null,\n  freshPrintRequiresManager = false,");
 sheet = replaceOnce(sheet, "(printActor && printActor !== uid)", "uid !== freshPrintActorId || (printActor && printActor !== uid)");
 sheet = replaceOnce(sheet, '      const after = await supabase.auth.getUser();',
  `      if (freshPrintRequiresManager) {
        const current = await readTownGameManagerCapabilitiesCandidate(supabase);
        if (current.status !== "ok" || current.actorId !== printActor || !current.capabilities.isGameManager)
          throw new Error("Character Sheet print authorization expired.");
      }
      const after = await supabase.auth.getUser();`);
 write("components/Tranche10cNpcPanel.js", npc);
 write("components/Tranche10cCharacterSheetPanel.js", sheet);
 write("components/Tranche10cMerchantPanel.js", p4a.buildMerchantReturnToProfile(held("components/MerchantPanel.js")));
 write("components/character/Tranche10cCharacterInteractionPanel.js", deriveInteraction(held("components/character/CharacterInteractionPanel.js")));
 write("components/GlobalNpcProfileOverlay.js", deriveOverlay(original("components/GlobalNpcProfileOverlay.js")));
 write("utils/npcProfileOverlay.js", original("utils/npcProfileOverlay.js"));
 write("pages" + inventoryRoute + ".jsx", deriveInventory(original("pages/inventory.js")));
 const app = held("pages/_app.js");
 const appWithImport = replaceOnce(app, 'import AppNavbar from "../components/AppNavbar";',
  'import AppNavbar from "../components/AppNavbar";\nimport GlobalNpcProfileOverlay from "../components/GlobalNpcProfileOverlay";');
 write("pages/_app.js", replaceOnce(appWithImport, "<Component {...pageProps} />",
  "<Component {...pageProps} /><GlobalNpcProfileOverlay />"), "w");
 return { ...pages, inventoryRoute };
}
