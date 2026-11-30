import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gitBlob } from "../pr318/paired_sources.mjs";
import { guard } from "../tranche10a/sources.mjs";
import { loadCustody } from "../../audits/verify_forge_tranche10b.mjs";

const inputs = [
 "components/NpcPanel.js",
 "components/CreatorBackstoryPanel.js",
 "styles/npc-profile-centered.css",
 "utils/officialCharacterSheetPdf.js",
];
const rows = new Map(loadCustody().contributions.map(row => [row.originalPath, row]));
function replaceOnce(source, from, to) {
 assert.equal(source.split(from).length, 2, "Tranche 10B source anchor: " + from);
 return source.replace(from, to);
}

export function attachProfile(manager) {
 let code = replaceOnce(manager, 'import CharacterSheetPanel from "../components/CharacterSheetPanel";',
  'import CharacterSheetPanel from "../components/CharacterSheetPanel";\nimport OriginalProfilePanel from "../components/NpcPanel";');
 code = replaceOnce(code, "function NpcsPage() {", `function NpcsPage() {
  const [researchProfileKey, setResearchProfileKey] = useState(null);`);
 const anchor = '<div className="h5 mb-1" data-testid="t25-selected-character" data-character-id={selected.id}>{selected.name}</div>';
 return replaceOnce(code, anchor, anchor + `
                    {userId && selectedPrivateResult?.profile?.id === selected.id ? (() => {
                      const key = [userId, selected.id, permissionEpoch, isAdmin].join(":");
                      return <>
                        <button type="button" className="btn btn-sm btn-outline-light"
                          onClick={() => setResearchProfileKey(key)}>Open selected Profile</button>
                        {researchProfileKey === key ? (
                          <div className="app-npc-profile-backdrop" data-testid="tr10b-profile">
                            <section className="app-npc-profile-shell" role="dialog" aria-modal="true"
                              aria-label={selected.name + " character profile"}>
                              <OriginalProfilePanel key={key} npc={selectedPrivateResult.profile}
                                isAdmin={isAdmin && selectedPrivateResult.roleCapabilities.isGameManager}
                                locations={locations} initialView="profile"
                                onClose={() => setResearchProfileKey(null)} />
                            </section>
                          </div>
                        ) : null}
                      </>;
                    })() : null}`);
}

export function injectProfile(root, pages) {
 assert.ok(guard());
 assert.equal(process.env.DNDNEXT_TRANCHE10B_CONFIRM, "DISPOSABLE_10B_PROFILE_ONLY");
 assert.ok(root.startsWith(process.env.RUNNER_TEMP + "/tranche10a-"));
 const oldHeld = {
  "components/NpcPanel.js": "e4cde1ae8bf8d9bb7b03fdf855cdb0ef9e6cb1db",
  "utils/officialCharacterSheetPdf.js": "a11c3432b40aa938c572d543ecb2e9316878cce2",
 };
 for (const path of inputs) {
  const { preservation, originalBlob } = rows.get(path);
  const bytes = readFileSync(preservation.path);
  assert.equal(gitBlob(bytes), originalBlob, path);
  if (oldHeld[path]) assert.equal(gitBlob(readFileSync(join(root, path))), oldHeld[path], path);
  writeFileSync(join(root, path), bytes, { flag: oldHeld[path] ? "w" : "wx" });
 }
 const app = join(root, "pages/_app.js");
 const code = readFileSync(app);
 assert.equal(gitBlob(code), "e5f68c0abb293089d6ad09d4e3e4035612eac598");
 writeFileSync(app, 'import "../styles/npc-profile-centered.css";\n' + code.toString());
 return { ...pages, manager: attachProfile(pages.manager) };
}
