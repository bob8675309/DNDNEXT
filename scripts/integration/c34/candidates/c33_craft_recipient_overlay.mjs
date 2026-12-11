// Exact original source is hash-checked by signed runner before this transform.
// Scratch-only read-only original recipe surface; no global Supabase access.
export function buildC33CraftRecipientOverlay(source){
 const replace=(a,b)=>{if(source.split(a).length!==2)throw Error("Craft overlay anchor drift: "+a.slice(0,100));source=source.replace(a,()=>b);};
 replace('import { supabase } from "../utils/supabaseClient";','export const C33_RECIPIENT_RESEARCH_VERSION = 1;\nconst supabase = new Proxy({}, {get(){throw Error("Read-only C33 craft preview has no global database client");}});');
 const legacy=source.split("\n").filter(line=>line.startsWith("const LETHO_TEST_TARGET = "));
 if(legacy.length!==1)throw Error("Legacy test recipient source drift");
 replace(legacy[0]+"\n","");
 replace('[...playerRows, LETHO_TEST_TARGET].forEach','playerRows.forEach');
 replace('showDisciplineSwitcher = true } = {}) {','showDisciplineSwitcher = true, c33RecipientRows = [] } = {}) {');
 replace('const panelCraftTabs = TABS.filter(([id]) => ["recipes", "forage", "mastery"].includes(id));','const panelCraftTabs = TABS.filter(([id]) => id === "recipes");');
 replace('if (!isNpcCrafterPanel || !crafterId) {','if (true) {');
 replace('if (!isAdmin || !isNpcCrafterPanel || !recipe || !crafterId) return;','return; // C33 research: recipe writes held.');
 replace('loadStep("auth", () => supabase.auth.getUser().catch(() => ({ data: { user: null } })), { data: { user: null } }, 5000),','Promise.resolve({ data: { user: null } }),');
 for(const [label,table,select,order] of [
  ["recipes","recipes","*","name"],["inventory items","inventory_items","*","item_name"],["plant catalog","plants","*","name"],["items catalog","items_catalog","*","item_name"],["player recipes","player_recipes","*","recipe_id"],["craft plans","craft_plans","*","created_at"],["craft attempts","crafting_attempts","*","created_at"],["characters","characters","*","name"],["players","players","*","name"],["recipe rules","crafting_recipe_rules","*","discipline"],["material effects","crafting_material_effects","*","material_category"],["locations","locations","id,name,description,biome_id","name"],["forage tables","forage_tables","*","name"],["forage entries","forage_table_entries","*, plants(*)","roll_min"]]){
   replace('loadStep("'+label+'", () => selectSafe("'+table+'", "'+select+'", "'+order+'"), [], 9000),','Promise.resolve([]),');
 }
 replace('loadStep("player plants", () => selectPlayerPlantsSafe(), [], 9000),','Promise.resolve([]),');
 replace('setCharacters(mergeCraftTargetOptions(characterRows, playerRows));','setCharacters(c33RecipientRows);');
 replace('async function submitPreviewCraftPlan() {','async function submitPreviewCraftPlan() {\n    setPlanError("Craft submission is held for delivery validation."); return;');
 replace('disabled={savingPlan || !craftRollTotal || !targetCharacterId}','disabled={true}');
 replace('if (!currentUser || !isAdminCraftingUser(currentUser)) return undefined;','if (true) return undefined;');
 replace('const isAdminTestResources = adminResourceOverride || isAdminCraftingUser(currentUser);','const isAdminTestResources = false;');
 return source;
}
