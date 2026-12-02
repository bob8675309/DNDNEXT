# C34 T46-P3-P0 — Active NPC/Interaction/Sheet/Print source-custody preflight

**2026-11-19 CST · exact-current-source read-only preflight · T0 only · NOT a browser acceptance or production patch.**

- Active draft [#379](https://github.com/bob8675309/DNDNEXT/pull/379), branch \`research/c34-clean-main-privacy-forge-joint-source-20261112\`, read baseline **\`d93f72405f53537715b5e714fea695545537dc5b\`**; \`main\` **\`bb3939eeb9a38cf416996a1dca3b196b156b2915\`**.
- Inherited accepted T46-P2 executable **\`322c2d3815207897e49cb1444827d40644e11ca4\`**: [signed disposable PG17/GoTrue/PostgREST/current Next Chromium #44629719089](https://github.com/bob8675309/DNDNEXT/actions/runs/44629719089) SUCCESS. The first T46-P3 action does **not** redo that work.
- The new \`scripts/integration/c34/test_t46_p3_active_consumer_source.mjs\` has six **source custody / original negative-characterization** tests and a self-contained Node22 static workflow. Until its exact-head CI completes, status is **PENDING**, not green. Characterizing the known unsafe source as present is **not** a proof of safe integration.

## Actual-current source consumer matrix and preserved SHA

| Live/current branch source (Git blob SHA) | Observed source-authoritative behavior | P3 integration and negative gates |
| --- | --- | --- |
| \`components/NpcPanel.js\` \`e4cde1ae8bf8d9bb7b03fdf855cdb0ef9e6cb1db\` | Raw \`characters\`, \`loadCharacterSecrets\`, raw \`character_sheets.sheet\`, and \`get_character_progression_v1\`; its local \`profileReveal\` cannot replace server enforcement | Original held #345 safe server Profile/GM dossier; Stage3 published clue vs GM secret; no client raw-sheet fallback; private Sheet only current GM/editor; actor/auth stale response evictions |
| \`components/character/CharacterInteractionPanel.js\` \`28a2dde5696376ee39c01a498b76a146f30aaffa\` | \`requestedIsAdmin || resolvedAdmin\`, legacy \`is_admin\` RPC and capability state; no \`onAuthStateChange\` handler | Current signed \`admin/gm/dm\` parity and narrow per-character grants; class/features/spells/Profile/Shop/Craft tab authorization on switch/signout/revocation; preserve Profile-first |
| \`pages/npcs.js\` \`7fc00b9b3ace6233d1648a3d017f8a05e072d722\` | \`sheetCacheRef\` stores raw selected Sheet, direct \`character_sheets\` and GM narrative reads; printProfile includes selected secret | Full original manager and GM role/creator Story/town conversion/editor/print path; auth-bound cache clear, not merely selected-character request ID; no private data after same-JWT revocation |
| \`hooks/useNpcSheetActionData.js\` \`61e3acb114c032cd275eb77d4d4c6f245da5ad20\` | Calls progression and polls raw Sheet for feature/rest/rage updates while enabled | Server-authorized feature progress and rest data, no inventory-only/progression leak, polling/request guard across actor switch and revocation |
| \`components/CharacterClassPanel.js\` \`d39d2bceab944d3d4ec42cc2cfda92609ce51a2b\` | Real parent reads \`get_character_progression_v1\` and \`can_manage_character_progression_v1\` | Unchanged parent was signed-tested in T45; retain full private reader restriction and independent per-player clue, do not expose level-up events by just revealing level |
| \`components/CharacterSheetPanel.js\` \`cb3511bf25a97be3a07c6e5d93ee62bb16570327\` and \`utils/officialCharacterSheetPdf.js\` \`a11c3432b40aa938c572d543ecb2e9316878cce2\` | \`Print Sheet\` creates a window and three-page PDF from its caller's \`sheet\`, \`printProfile\`, \`printNotes\` | Parent must revalidate role/actor and revoke cached private Sheet/Print receipt before render/download; preserve original three-page layout, feature overflow, shop and inventory |
| \`pages/town/[id].js\` \`c66508b798645e189bb900e63bc17b85b8662e10\` | Research-only T28/T33 Profile/Shop identity guard behind explicit default-off \`NEXT_PUBLIC_C34_*\` gates | Preserve currently-off flags, original town/Crafter Profile-first; independent signed roles before any option enabled; NOT a world-map release |
| \`pages/inventory.js\` \`02d52821d0f22aa82ad92263c5014712906ee385\` | Legacy Admin + character permissions used for inventory/selected NPC | \`can_inventory\` cannot imply full Sheet or class/XP; preserve transfer, merchant storefront and permission-specific redaction |
| \`components/MapPageClient.js\` \`61f8738da2ca3d8635b5a413bfdc18c094228a0a\` | EXACT blob matches \`main\` on this snapshot | **PROTECTED. No world-map source or behavior edits without separate owner discussion.** |

## Original held PR versus P2 proof

- Held original [#345](https://github.com/bob8675309/DNDNEXT/pull/345) source \`components/NpcPanel.js\` Git blob \`606db96649dcdf6646afbd4d24f67a6fc54426eb\` uses server \`get_npc_profile_visible_v1\` or separately authorized \`get_npc_dossier_admin_v1\`; raw Sheet requested only with verified current editor/GM capability, **never as a public Profile fallback**. Original #345 adds Creator Story, official PDF/layout and compatible town/merchant click behavior. It still requires source review for current \`admin/gm/dm\` policy and same-session revocation and real active consumers.
- Existing T46-P2 \`DiscoveredProgressionIntel.jsx\` \`9dcb19a057680dc5b987449373185d4570d29bf6\` is intentionally **UNMOUNTED**. It calls server \`c34_t46_get_progression_discoveries_v1\` for separate per-user \`class/level/xp\`, and only exact original Stage3 \`get_npc_profile_visible_v1\` for GM-*published* sanitized \`lore.secret\`. Never query raw Sheet, \`characters.secret\`, a client-generated role, or full \`get_character_progression_v1\` from the public discovery card.
- Original #345 SQL Stage1 \`9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3\`, Stage2 \`afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac\`, Stage3 \`01e48823ac3a46aa5880e98200e97c2595501ce7\` are **scratch-only** in this branch and must be installed atomically in the future permission-compatible release, not as isolated live changes.
- T46 GM-authorized \`c34_t46_set_progression_discovery_v1\` accepts \`gm_direct\`, \`dialogue\`, \`ability_check\` metadata **only from a server-verified GM**. Merely entering \`ability_check\` is a GM adjudication note, **not proof of actual rolled result**. Future actual dice/chat publisher requires trusted GM confirmation or source-authentic event, no client self-award. Private adjudication notes must never appear in the public clue.

## Static acceptance and remaining release gates

Six T0 assertions pin the exact active component Git blobs, deliberately characterize original unsafe reader/print/cache behavior, verify separately authorized Stage3/GM discovery source, and assert no T46 client is mounted into current app, with the unchanged protected map. These tests are **not** signed PG17/T2, original full Next/T4, mounted active UI, PDF permission acceptance or production deployment. Existing T46-P2 signed proof remains valid at its own executable SHA; a later docs-only SHA cannot be substituted for that run.

**ONE NEXT T46-P3-P1:** build a *temporary disposable signed Next Chromium route* with source-EXACT actual active \`NpcPanel.js\` and \`CharacterInteractionPanel.js\` negative versus held original #345 secure source replacement positive, original Stage1→2→3 + T46 server candidate, actual \`/npcs\` Sheet/Print/merchant role consumers, GM-approved dialogue/roll adjudication and auth-switch/hidden/merchant same-JWT revoke negatives. Never mount an incomplete client on active production routes or weaken the source-original RED. Then propose atomic SQL+client migration and tested rollback for separate owner review.

**Hard HOLD:** 22/34 original account-wide \`players.sheet\` writers; complete 29/31 nonmap Forge graph and **two owner-protected world-map triggers**; full hosted migrations/ACL/source-role compatibility; independent encrypted PostgreSQL17 restore and **all 340 Storage objects byte-verified**; real current full browser/Print/merchant and rollback; explicit owner go/no-go. No \`main\` merge, hosted Supabase SQL/DML/RLS, Storage, world map, Vercel, PR retirement or paid agents authorized.

## Print model source custody follow-up

The Print assertion already checked that `CharacterSheetPanel.js` calls the printable model and the PDF generator, and the original blob table pinned the panel and generator. The intervening `utils/printableCharacterSheet.js` model could drift without failing that gate. The model converts Sheet and caller-provided profile/notes into the data handed to the exporter.

The static gate now pins model blob `adbb1ca2a5482622711f0ec5601d42cd0d8bd7ae`, identical at the original preflight `d93f72405f53537715b5e714fea695545537dc5b`, signed P4A executable `1e8968d597d210f16882b74b1fd77b082fd13c46`, and #379 parent `604c8c7e90c5e46ac5e502ccf54e6f47e73e8556`. Existing assertions are preserved. This establishes model source identity; authorization and export behavior remain tied to the historical [signed P4A run](https://github.com/bob8675309/DNDNEXT/actions/runs/44796089920). Direct model dependencies and fresh signed consumer acceptance remain open.

### Direct printable model dependencies

The original preflight, signed P4A executable and #379 parent `b3bafb0266ceb9a8c1fda764c5be80b926340371` contain identical blobs for all three local modules imported by the printable model. The static gate now checks these inputs along with the model itself.

| Input | Git blob | Use in the print path |
|---|---|---|
| `utils/characterSheetRules.js` | `2eda6512e44bf54a1bc6fc282469fc52b998b339` | Armor class, initiative, passive perception and class unarmored defense |
| `utils/characterSheetActions.js` | `61da2e89823c7bf6dfb3b1c86a063fdbacad5911` | Action list handed to the printable model |
| `utils/playerFacingText.js` | `f674e235bb9ba717730c75bbcbe466056a1b5378` | Player-facing text formatting in the model and official PDF exporter |

The comparison covers the three direct imports of the printable model. Transitive inputs and new signed authorization or PDF execution remain open.

### Official PDF template custody

The exporter defaults to `/forms/5E_CharacterSheet_Fillable.pdf`, backed by the tracked asset `public/forms/5E_CharacterSheet_Fillable.pdf`. It loads the response bytes with pdf-lib and requires at least three pages. The static gate already pinned the exporter and now pins the template bytes as well. Git returned blob `0c5646e4af9d544ca8bdf906af611f708ed583ce` for the asset at the original preflight `d93f72405f53537715b5e714fea695545537dc5b`, signed P4A executable `1e8968d597d210f16882b74b1fd77b082fd13c46` and #379 parent `e6183d12f8b620d7664a65c28b75cc6bf474d399`.

This closes the tracked template identity gap. Served bytes, a fresh rendered PDF and fresh signed authorization remain unverified at the new head.

### PDF exporter package custody

The original preflight `d93f72405f53537715b5e714fea695545537dc5b`, signed P4A executable `1e8968d597d210f16882b74b1fd77b082fd13c46` and #379 parent `4b76bcdb185d6419dd0f36ac94c8c56d76feaefc` all declare `pdf-lib` as `^1.17.1` in the lockfile root and resolve `packages["node_modules/pdf-lib"]` to the same 1.17.1 tarball URL and SHA-512 integrity. The P4A workflow installs dependencies with `npm ci --ignore-scripts --no-audit --no-fund`. The static gate checks only the package's version, URL and integrity fields, so unrelated lockfile changes can proceed independently. This comparison does not verify installed bytes, transitive package resolution or a fresh signed run.
