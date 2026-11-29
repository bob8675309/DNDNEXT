import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gitBlob, pairedPage } from "../pr318/paired_sources.mjs";

export const c34 = "ce2e0cee3b33fa2c665db96b24189debe0d1947b";
export const managerPage = "pages/__tranche10a_npcs.jsx";
export const noticePage = "pages/admin/__tranche10a_activity.jsx";
export const originalEditorPath = "docs/research/pr318-original/components/character/AdminCharacterPermissionsPanel.js.txt";

function once(source, from, to) {
  assert.equal(source.split(from).length,2,"Expected exactly one source anchor");
  return source.replace(from,to);
}

export function guard(env=process.env) {
  if (env.DNDNEXT_TRANCHE10A_ROUTE !== "1") return false;
  assert.notEqual(env.VERCEL,"1","Hosted research route refused");
  assert.notEqual(env.NODE_ENV,"production","Production research route refused");
  for (const [key,value] of Object.entries({
    CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",
    PGDATABASE:"postgres",DNDNEXT_ADMIN_NOTICE_LOCAL_URL:"http://127.0.0.1:54321",
    DNDNEXT_TRANCHE10A_CONFIRM:"DISPOSABLE_10A_PG17_ONLY",
  })) assert.equal(env[key],value,`Unsafe 10A research environment ${key}`);
  return true;
}

export function spliceManager(original, archivedNpc) {
  const start = "                {/* Existing Admin-only grants, independent of future delegated combat control.";
  const end = '                <div className="row g-3">';
  const a = archivedNpc.indexOf(start), b = archivedNpc.indexOf(end,a);
  assert.ok(a>=0 && b>a);
  let mount = archivedNpc.slice(a,b).trimEnd();
  // The full original editor supplies query cancellation on unmount. Include
  // signed actor identity in the key so changing users remounts even at the same ID.
  mount = once(mount,"{isAdmin && selected?.id ? (","{userId && isAdmin && selected?.id ? (");
  mount = once(mount,"key={String(selected.id)}",'key={userId + ":" + String(selected.id)}');
  let code = once(original,'import { supabase } from "../utils/supabaseClient";',
    'import { supabase } from "../utils/supabaseClient";\nimport AdminCharacterPermissionsPanel from "../components/character/AdminCharacterPermissionsPanel";');
  code = once(code,'                <hr style={{ borderColor: BORDER }} />',
    '                <hr style={{ borderColor: BORDER }} />\n\n'+mount);
  return once(code,'<div style={{ color: MUTED }}>Select an NPC…</div>',
    '<div style={{ color: MUTED }}>{selectedKey ? "Requested character is unavailable." : "Select an NPC…"}</div>');
}

export async function derivePages(root) {
  assert.ok(guard(),"Explicit local opt-in required");
  const original = readFileSync(join(root,"pages/npcs.js"));
  assert.equal(gitBlob(original),"7fc00b9b3ace6233d1648a3d017f8a05e072d722");
  const editor = readFileSync(originalEditorPath);
  assert.equal(gitBlob(editor),"c49bea9def0bd8c62ebdc1afaeccb582dcdd111a");
  const archivedNpc = readFileSync("docs/research/pr318-original/pages/npcs.js.txt");
  assert.equal(gitBlob(archivedNpc),"b3febb8b0619980fa7875808115d2b30c8720d3e");
  const module = await import(pathToFileURL(join(root,"scripts/integration/c34/prepare_t38_convert_only_npcs_route.mjs")));
  return {editor,manager:spliceManager(module.makeT38R4ConvertOnlySource(),archivedNpc.toString("utf8")),notices:pairedPage()};
}
