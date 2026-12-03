#!/usr/bin/env node
// C34 T46-P3-P0: exact active-consumer source custody / negative integration
// preflight. T0 STATIC ONLY. No hosted or disposable SQL, no app mount, no
// assertion of production safety. Later signed original panels are required.
import {test} from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { runInNewContext } from "node:vm";
import {fileURLToPath} from "node:url";
import { buildSecureManagerCandidate } from "./candidates/t46_p3_p3_manager_overlay.mjs";
import { buildGuardedSheetPanel, buildManagerWithGuard } from "./candidates/t46_p3_p4a_composed_overlays.mjs";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../..");
const read=filename=>fs.readFileSync(path.join(root,filename),"utf8");
const blob=filename=>{
  const bytes=fs.readFileSync(path.join(root,filename));
  return crypto.createHash("sha1")
    .update(Buffer.concat([Buffer.from("blob "+bytes.length+"\0"),bytes]))
    .digest("hex");
};

const ORIGINAL=Object.freeze({
  "components/NpcPanel.js":"e4cde1ae8bf8d9bb7b03fdf855cdb0ef9e6cb1db",
  "components/character/CharacterInteractionPanel.js":"28a2dde5696376ee39c01a498b76a146f30aaffa",
  "pages/npcs.js":"7fc00b9b3ace6233d1648a3d017f8a05e072d722",
  "pages/town/[id].js":"c66508b798645e189bb900e63bc17b85b8662e10",
  "pages/inventory.js":"02d52821d0f22aa82ad92263c5014712906ee385",
  "components/CharacterSheetPanel.js":"cb3511bf25a97be3a07c6e5d93ee62bb16570327",
  "utils/printableCharacterSheet.js":"adbb1ca2a5482622711f0ec5601d42cd0d8bd7ae",
  "utils/characterSheetRules.js":"2eda6512e44bf54a1bc6fc282469fc52b998b339",
  "utils/characterSheetActions.js":"61da2e89823c7bf6dfb3b1c86a063fdbacad5911",
  "utils/playerFacingText.js":"f674e235bb9ba717730c75bbcbe466056a1b5378",
  "utils/officialCharacterSheetPdf.js":"a11c3432b40aa938c572d543ecb2e9316878cce2",
  "public/forms/5E_CharacterSheet_Fillable.pdf":"0c5646e4af9d544ca8bdf906af611f708ed583ce",
  "hooks/useNpcSheetActionData.js":"61e3acb114c032cd275eb77d4d4c6f245da5ad20",
  "components/CharacterClassPanel.js":"d39d2bceab944d3d4ec42cc2cfda92609ce51a2b",
  "components/MapPageClient.js":"61f8738da2ca3d8635b5a413bfdc18c094228a0a",
  "components/c34/DiscoveredProgressionIntel.jsx":"9dcb19a057680dc5b987449373185d4570d29bf6",
  "components/c34/NonMapNpcProfileResearchShell.jsx":"8ddd3c451449cbd8aa256d237f1f17902e614b98",
  "scripts/integration/c34/sources/02_npc_profile_stage1.sql":"9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3",
  "scripts/integration/c34/sources/03_npc_dossier_stage2.sql":"afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac",
  "scripts/integration/c34/sources/04_private_story_stage3.sql":"01e48823ac3a46aa5880e98200e97c2595501ce7",
  "scripts/integration/c34/candidates/t46_progression_visibility_discovery_pg17.sql":"fe2f8ee1bd694601912e28a03ccf3e9a6df4adaa"
});

test("T46-P3-P0-01: current actual consumers, protected map, and original staged privacy blobs are unchanged",()=>{
  for(const [filename,sha] of Object.entries(ORIGINAL))
    assert.equal(blob(filename),sha,filename+" changed without renewed source review");
});

test("T46-P3-P0-02: source-original active NPC Profile/manager still use raw data paths (known unsafe integration boundary)",()=>{
  const npc=read("components/NpcPanel.js");
  const manager=read("pages/npcs.js");
  assert.match(npc,/loadCharacterSecrets\(supabase/);
  assert.match(npc,/\.from\("characters"\)/);
  assert.match(npc,/\.from\("character_sheets"\)\.select\("sheet"\)/);
  assert.match(npc,/supabase\.rpc\("get_character_progression_v1"/);
  assert.match(manager,/\.from\("character_sheets"\)/);
  assert.match(manager,/sheetCacheRef\.current\.set\(/);
  assert.match(manager,/loadCharacterSecrets\(supabase/);
  assert.doesNotMatch(manager,/onAuthStateChange\(/);
  // These intentionally positive source-characterization asserts MUST be
  // replaced with signed RED -> actual consumer GREEN before live cutover.
});

test("T46-P3-P0-03: shared Interaction, Class and action hook need authenticated per-actor invalidation",()=>{
  const ui=read("components/character/CharacterInteractionPanel.js");
  const cls=read("components/CharacterClassPanel.js");
  const hook=read("hooks/useNpcSheetActionData.js");
  assert.match(ui,/requestedIsAdmin \|\| resolvedAdmin/);
  assert.match(ui,/rpc\("is_admin"\)/);
  assert.match(ui,/rpc\("can_manage_character_progression_v1"/);
  assert.doesNotMatch(ui,/onAuthStateChange\(/);
  assert.match(cls,/rpc\("get_character_progression_v1"/);
  assert.match(hook,/rpc\("get_character_progression_v1"/);
  assert.match(hook,/\.from\("character_sheets"\)/);
});

test("T46-P3-P0: the PDF exporter package matches the signed P4A lock entry", () => {
  const lock = JSON.parse(read("package-lock.json"));
  const { version, resolved, integrity } = lock.packages["node_modules/pdf-lib"];
  assert.equal(version, "1.17.1");
  assert.equal(resolved, "https://registry.npmjs.org/pdf-lib/-/pdf-lib-1.17.1.tgz");
  assert.equal(integrity, "sha512-V/mpyJAoTsN4cnP31vc0wfNA1+p20evqqnap0KLoRUN0Yk/p3wN52DOEsL4oBFcLdb76hlpKPtzJIgo67j/XLw==");
});

test("T46-P3-P0-04: actual printable Sheet consumes parent-provided private data; print must be invalidated on role change",()=>{
  const manager=read("pages/npcs.js");
  const panel=read("components/CharacterSheetPanel.js");
  const pdf=read("utils/officialCharacterSheetPdf.js");
  assert.match(manager,/printProfile=\{printableProfile\}/);
  assert.match(manager,/printNotes=\{notes\}/);
  assert.match(panel,/async function openOfficialPrintableSheet\(/);
  assert.match(panel,/buildPrintableCharacterSheetModel\(/);
  assert.match(panel,/buildOfficialCharacterSheetPdf\(/);
  assert.match(panel,/window\.open\("", "_blank"\)/);
  assert.match(panel,/URL\.createObjectURL\(blob\)/);
  assert.match(pdf,/export const OFFICIAL_CHARACTER_SHEET_TEMPLATE_URL/);
  // Original printing is NOT a server authorization barrier; role and
  // character-switch invalidation belong upstream before any private model.
});

test("T46-P3-P0-05: verified Stage3-only published clue and server-authorized GM adjudication stay separate",()=>{
  const stage3=read("scripts/integration/c34/sources/04_private_story_stage3.sql");
  const candidate=read("scripts/integration/c34/candidates/t46_progression_visibility_discovery_pg17.sql");
  const intel=read("components/c34/DiscoveredProgressionIntel.jsx");
  assert.match(stage3,/character_public_secret_revelations/);
  assert.match(candidate,/up\.role IN \('admin', 'gm', 'dm'\)/);
  assert.match(candidate,/CREATE OR REPLACE FUNCTION public\.c34_t46_set_progression_discovery_v1/);
  assert.match(candidate,/p_source NOT IN \('gm_direct','dialogue','ability_check'\)/);
  assert.match(candidate,/NOT private\.current_user_is_admin\(\)/);
  assert.match(intel,/c34_t46_get_progression_discoveries_v1/);
  assert.match(intel,/get_npc_profile_visible_v1/);
  assert.doesNotMatch(intel,/c34_t46_set_progression_discovery_v1/);
  assert.doesNotMatch(intel,/get_character_progression_v1|client\.from\(/);
});

test("T46-P3-P0-06: no T46 client mounted in active routes and protected world map unchanged",()=>{
  for(const p of [
    "pages/_app.js","components/MapPageClient.js","components/NpcPanel.js",
    "components/character/CharacterInteractionPanel.js",
    "pages/npcs.js","pages/inventory.js","pages/town/[id].js"
  ])assert.ok(!read(p).includes("DiscoveredProgressionIntel"),p+" unexpectedly imports unapproved T46 discovery UI");
  const town=read("pages/town/[id].js");
  assert.match(town,/T28_P2_TOWN_SHOP_ENABLED = process\.env\.NEXT_PUBLIC_C34_T28_P2_TOWN_SHOP === "1"/);
  assert.match(town,/T33_TOWN_SAFE_ENABLED = T28_P2_TOWN_SHOP_ENABLED && /);
  assert.match(read("components/c34/DiscoveredProgressionIntel.jsx"),/UNMOUNTED research-only/);
});

test("T46-P3-P0: the P4A overlays preserve the original manager delete path", () => {
  const manager = read("pages/npcs.js");
  const deleteHandler = /^  async function handleDeleteNpc\([\s\S]*?^  }$/m;
  const deleteCallback = /^ +onDelete=\{\(\) => handleDeleteNpc\(selected\?\.id\)\}$/m;
  const secureManager = buildSecureManagerCandidate(manager);
  for (const pattern of [deleteHandler, deleteCallback]) {
    const original = manager.match(pattern);
    assert.ok(original, "original manager delete source missing");
    assert.equal(secureManager.match(pattern)?.[0], original[0]);
    assert.equal(buildManagerWithGuard(secureManager).match(pattern)?.[0], original[0]);
  }

  const sheet = read("components/CharacterSheetPanel.js");
  const deleteBinding = source => source.split("\n").filter(line => line.includes("onDelete"));
  const originalBinding = deleteBinding(sheet);
  assert.ok(originalBinding.some(line => line.includes("onClick={onDelete}")));
  assert.deepEqual(deleteBinding(buildGuardedSheetPanel(sheet)), originalBinding);
});

test("T46-P3-P0: the P4A overlays preserve selection reset with private cache reads disabled", () => {
  const manager = read("pages/npcs.js");
  const selectionHelper = /^  const selectCharacterKey = useCallback\([\s\S]*?^  }, \[\]\);$/m;
  const original = manager.match(selectionHelper)?.[0];
  assert.ok(original, "original selection helper missing");
  const cacheLookup = "const hasCachedSheet = Boolean(selectedId) && sheetCacheRef.current.has(String(selectedId));";
  assert.ok(original.includes(cacheLookup), "original cache lookup missing");
  const expected = original.replace(cacheLookup, "const hasCachedSheet = false;");
  const secureManager = buildSecureManagerCandidate(manager);
  assert.equal(secureManager.match(selectionHelper)?.[0], expected);
  assert.equal(buildManagerWithGuard(secureManager).match(selectionHelper)?.[0], expected);
});

test("T46-P3-P0: the P4A manager overlays retain default selection after a roster reload", () => {
  const manager = read("pages/npcs.js");
  const defaultSelection = /^  \/\* pick default selection once roster exists \*\/\n[\s\S]*?^  }, \[roster, selectedKey, selectCharacterKey\]\);$/m;
  const original = manager.match(defaultSelection)?.[0];
  assert.ok(original, "original roster selection effect missing");
  const secureManager = buildSecureManagerCandidate(manager);
  assert.equal(secureManager.match(defaultSelection)?.[0], original);
  assert.equal(buildManagerWithGuard(secureManager).match(defaultSelection)?.[0], original);
});

test("T46-P3-P0: a delayed P4A roster distinguishes the selected key from the selected row", async () => {
  const manager = buildManagerWithGuard(buildSecureManagerCandidate(read("pages/npcs.js")));
  const resolveSelection = manager.match(/^  const selected = useMemo\([\s\S]*?^  }, \[selectedKey, roster\]\);$/m)?.[0];
  const selectDefault = manager.match(/\/\* pick default selection once roster exists \*\/([\s\S]*?^  }, \[roster, selectedKey, selectCharacterKey\]\);)/m)?.[1];
  const keyHelpers = manager.match(/^const keyOf = [\s\S]*?^};$/m)?.[0];
  assert.ok(resolveSelection && selectDefault && keyHelpers);

  const removed = { type: "npc", id: "removed" };
  const survivor = { type: "npc", id: "surviving" };
  const state = {
    roster: [removed, survivor],
    selectedKey: null,
    window: { location: { search: "?focus=npc:removed" } },
    URLSearchParams,
    useMemo: resolve => resolve(),
    useEffect: effect => effect(),
    selectCharacterKey: key => { state.selectedKey = key; },
  };

  const renderSelection = () => runInNewContext(
    keyHelpers + "\n" + resolveSelection + "\n" + selectDefault + "\nselected",
    { ...state },
  );
  renderSelection();
  assert.equal(state.selectedKey, "npc:removed");
  assert.equal(renderSelection(), removed);

  state.roster = [survivor];
  assert.equal(renderSelection(), null);
  assert.equal(state.selectedKey, "npc:removed");
  const guardSource = Buffer.from(read("utils/npcSelectionGuard.js")).toString("base64");
  const { isCurrentNpcSelectionRequest } = await import("data:text/javascript;base64," + guardSource);
  assert.equal(isCurrentNpcSelectionRequest({
    activeKey: state.selectedKey,
    requestedKey: "npc:removed",
    activeRequestId: 2,
    requestId: 1,
  }), false, "the key alone cannot revive a pre-reset Sheet request");
});

const syntheticSheet = { marker: "synthetic response" };
const sheetRequestCases = [
  {
    name: "a new Sheet request clears state when its roster row is gone",
    grants: [true],
    expectedCalls: ["authority", "from", "read"],
    expectedError: "No authorized character Sheet is available.",
  },
  {
    name: "initial authority denial prevents a private Sheet read",
    grants: [false],
    expectedCalls: ["authority"],
    expectedError: "Private character Sheet access is not currently granted.",
  },
  {
    name: "final authority denial discards a previously authorized Sheet read",
    grants: [true, false],
    readData: { sheet: syntheticSheet },
    expectedCalls: ["authority", "from", "read", "authority"],
    expectedError: "Private character Sheet authorization expired.",
  },
  {
    name: "the same actor receives the Sheet after both authority checks grant access",
    grants: [true, true],
    readData: { sheet: syntheticSheet },
    expectedCalls: ["authority", "from", "read", "authority", "setCharPerm", "publishSheet", "publishDraft"],
    expectedSheet: syntheticSheet,
  },
  {
    name: "an actor change discards the Sheet even when both authority checks grant access",
    grants: [true, true],
    actorIds: ["fixture-actor", "replacement-actor"],
    readData: { sheet: syntheticSheet },
    expectedCalls: ["authority", "from", "read", "authority"],
    expectedError: "Private character Sheet authorization expired.",
  },
];

for (const {
  name, grants, actorIds = grants.map(() => "fixture-actor"), readData = null,
  expectedCalls, expectedError = "", expectedSheet = null,
} of sheetRequestCases) {
  test("T46-P3-P0: " + name, async () => {
    const manager = buildManagerWithGuard(buildSecureManagerCandidate(read("pages/npcs.js")));
    const loader = manager.match(/^  const loadSelectedSheet = useCallback\([\s\S]*?^  }, \[\]\);$/m)?.[0];
    const keyHelpers = manager.match(/^const keyOf = [\s\S]*?^};$/m)?.[0];
    assert.ok(loader && keyHelpers);
    const guardSource = Buffer.from(read("utils/npcSelectionGuard.js")).toString("base64");
    const guard = await import("data:text/javascript;base64," + guardSource);
    const state = { sheet: { marker: "previous" }, loading: false, error: "" };
    const selectedKeyRef = { current: "npc:removed" };
    const sheetRequestRef = { current: 2 };
    const calls = [];
    const remainingGrants = [...grants];
    const remainingActorIds = [...actorIds];
    const readQuery = {
      select() { return this; },
      eq(column, value) {
        assert.equal(column, "character_id");
        assert.equal(value, "removed");
        return this;
      },
      async maybeSingle() {
        calls.push("read");
        return { data: readData, error: null };
      },
    };

    const loadSheet = runInNewContext(keyHelpers + "\n" + loader + "\nloadSelectedSheet", {
      ...guard,
      useCallback: callback => callback,
      selectedKeyRef,
      sheetRequestRef,
      supabase: {
        auth: {
          async getUser() {
            return { data: { user: { id: remainingActorIds.shift() } } };
          },
        },
        async rpc(name) {
          assert.equal(name, "c34_t46_get_npc_manager_authority_v1");
          calls.push("authority");
          return { data: { can_edit: remainingGrants.shift() } };
        },
        from(table) {
          calls.push("from");
          assert.equal(table, "character_sheets");
          return readQuery;
        },
      },
      deepClone: structuredClone,
      setCharPerm: () => { calls.push("setCharPerm"); },
      setSheet: value => {
        if (value !== null) calls.push("publishSheet");
        state.sheet = value;
      },
      setSheetDraft: value => {
        if (Object.keys(value).length) calls.push("publishDraft");
        state.draft = value;
      },
      setSheetEditMode: value => { state.editMode = value; },
      setSheetLoading: value => { state.loading = value; },
      setSheetLoadError: value => { state.error = value; },
    });

    assert.equal(await loadSheet(selectedKeyRef.current), expectedSheet);
    assert.deepEqual(calls, expectedCalls);
    assert.deepEqual(remainingGrants, []);
    assert.deepEqual(remainingActorIds, []);
    assert.equal(sheetRequestRef.current, 3);
    assert.equal(selectedKeyRef.current, "npc:removed");
    assert.deepEqual(state.sheet, expectedSheet);
    if (expectedSheet) {
      assert.deepEqual(state.draft, expectedSheet);
      assert.notEqual(state.sheet, expectedSheet);
      assert.notEqual(state.draft, state.sheet);
    } else {
      assert.deepEqual(Object.keys(state.draft), []);
    }
    assert.equal(state.editMode, false);
    assert.equal(state.loading, false);
    assert.equal(state.error, expectedError);
  });
}

async function startOverlappingSheetRequests(newerId = "newer") {
  const manager = buildManagerWithGuard(buildSecureManagerCandidate(read("pages/npcs.js")));
  const loader = manager.match(/^  const loadSelectedSheet = useCallback\([\s\S]*?^  }, \[\]\);$/m)?.[0];
  const keyHelpers = manager.match(/^const keyOf = [\s\S]*?^};$/m)?.[0];
  assert.ok(loader && keyHelpers);
  const guardSource = Buffer.from(read("utils/npcSelectionGuard.js")).toString("base64");
  const guard = await import("data:text/javascript;base64," + guardSource);
  const selectedKeyRef = { current: "npc:older" };
  const sheetRequestRef = { current: 0 };
  const state = {};
  const olderRead = Promise.withResolvers();
  const newerRead = Promise.withResolvers();
  const olderStarted = Promise.withResolvers();
  const newerStarted = Promise.withResolvers();
  const reads = [
    { id: "older", started: olderStarted, reply: olderRead },
    { id: newerId, started: newerStarted, reply: newerRead },
  ];
  const loadSheet = runInNewContext(keyHelpers + "\n" + loader + "\nloadSelectedSheet", {
    ...guard,
    useCallback: callback => callback,
    selectedKeyRef,
    sheetRequestRef,
    supabase: {
      auth: { getUser: async () => ({ data: { user: { id: "fixture-actor" } } }) },
      rpc: async () => ({ data: { can_edit: true } }),
      from: () => ({
        select: () => ({
          eq(_column, id) {
            const request = reads.shift();
            assert.equal(id, request.id);
            const { started, reply } = request;
            return { maybeSingle() { started.resolve(); return reply.promise; } };
          },
        }),
      }),
    },
    deepClone: structuredClone,
    setCharPerm: value => { state.permissions = value; },
    setSheet: value => { state.sheet = value; },
    setSheetDraft: value => { state.draft = value; },
    setSheetEditMode: value => { state.editMode = value; },
    setSheetLoading: value => { state.loading = value; },
    setSheetLoadError: value => { state.error = value; },
  });

  const older = loadSheet("npc:older");
  await olderStarted.promise;
  selectedKeyRef.current = "npc:" + newerId;
  const newer = loadSheet(selectedKeyRef.current);
  await newerStarted.promise;
  return { state, older, newer, olderRead, newerRead };
}

test("T46-P3-P0: an older Sheet failure cannot change a newer pending selection", { timeout: 2000 }, async () => {
  const { state, older, newer, olderRead, newerRead } = await startOverlappingSheetRequests();
  const pendingState = { ...state };
  assert.equal(pendingState.loading, true);
  assert.equal(pendingState.error, "");

  olderRead.resolve({ error: { message: "synthetic older read failure" } });
  assert.equal(await older, null);
  assert.deepEqual(state, pendingState);

  newerRead.resolve({ data: { sheet: syntheticSheet } });
  assert.equal(await newer, syntheticSheet);
  assert.deepEqual(state.sheet, syntheticSheet);
  assert.equal(state.loading, false);
  assert.equal(state.error, "");
});

test("T46-P3-P0: a late successful Sheet response cannot overwrite the newer Sheet", { timeout: 2000 }, async () => {
  const { state, older, newer, olderRead, newerRead } = await startOverlappingSheetRequests();
  newerRead.resolve({ data: { sheet: syntheticSheet } });
  assert.equal(await newer, syntheticSheet);
  assert.deepEqual(state.sheet, syntheticSheet);
  assert.deepEqual(state.draft, syntheticSheet);
  assert.equal(state.loading, false);
  assert.equal(state.error, "");
  const newerState = structuredClone(state);

  olderRead.resolve({ data: { sheet: { marker: "older synthetic response" } } });
  assert.equal(await older, null);
  assert.deepEqual(state, newerState);
});

test("T46-P3-P0: only the newer request can publish when the character key stays the same", { timeout: 2000 }, async () => {
  const { state, older, newer, olderRead, newerRead } = await startOverlappingSheetRequests("older");
  newerRead.resolve({ data: { sheet: syntheticSheet } });
  assert.equal(await newer, syntheticSheet);
  assert.deepEqual(state.sheet, syntheticSheet);
  assert.deepEqual(state.draft, syntheticSheet);
  const newerState = structuredClone(state);

  olderRead.resolve({ data: { sheet: { marker: "older generation of the same Sheet" } } });
  assert.equal(await older, null);
  assert.deepEqual(state, newerState);
});
