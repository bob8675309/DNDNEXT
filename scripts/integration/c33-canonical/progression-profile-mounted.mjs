import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { verifyForgeLevelUpReview } from "./forge-level-up-review-witness.mjs";
import { verifyForgeCatalogueImport } from "./forge-catalogue-import-witness.mjs";
import { verifyHistoricalForgeReview } from "./forge-historical-review-witness.mjs";
import { verifyRewardPersistenceResearch } from "./reward-persistence-research-witness.mjs";
import { verifySignedXpRewardResearch } from "./xp-reward-writer-research-witness.mjs";
import { verifyForgeXpLostResponse } from "./forge-xp-lost-response.mjs";
import { verifyForgeXp } from "./forge-xp-witness.mjs";
import { verifyForgeProgression } from "./forge-progression-witness.mjs";
import { createClient } from "@supabase/supabase-js";

for (const [name, expected] of Object.entries({
  CI: "true", GITHUB_ACTIONS: "true",
  DNDNEXT_PROGRESS_READER_PROFILE_CONFIRM: "DISPOSABLE_SOURCE_COMPLETE_LOCAL_PG17_ONLY",
  DNDNEXT_PROGRESS_READER_LOCAL_URL: "http://127.0.0.1:54321",
  PGHOST: "127.0.0.1", PGPORT: "55624", PGDATABASE: "postgres",
  NEXT_PUBLIC_C33_PROFILE_CANDIDATE: "disposable",
  NEXT_PUBLIC_C33_PROGRESSION_READER: "disposable",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
})) assert.equal(process.env[name], expected, name);
assert.ok(process.env.DNDNEXT_PROGRESS_READER_LOCAL_ANON_KEY);
assert.ok(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
assert.ok(process.env.C33_BROWSER_TOOL_ROOT && process.env.C33_BROWSER_CHROME);

// Run the exact locally tested scoped adapter before signed browser cases.
for (const [file, hash] of [["utils/c33ScopedClassProjection.mjs","a09c33762de277b3477392eb03fb5594b075c87d"],["scripts/integration/c33-canonical/test-scoped-class-projection.mjs","939f0f2b23061943410d037ba699f1bcd2d03390"],["utils/c33ProgressionReader.mjs","2f19f268e8926a1fdea88f2f49da3c291b20f9b6"]]) {
  assert.equal(execFileSync("git", ["hash-object", file], { encoding: "utf8" }).trim(), hash, file);
}
execFileSync(process.execPath, ["--test", "scripts/integration/c33-canonical/test-scoped-class-projection.mjs"], { stdio: "inherit" });
const genuineForge = process.argv.includes("--genuine-forge");
const apiUrl = process.env.DNDNEXT_PROGRESS_READER_LOCAL_URL;
const appOrigin = "http://127.0.0.1:3176";
const pg = sql => execFileSync("psql", ["-XqAt", "-v", "ON_ERROR_STOP=1"], { input: sql, encoding: "utf8", timeout: 20000 }).trim();
const q = value => "'" + String(value).replaceAll("'", "''") + "'";
const uuid = value => { assert.match(value, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i); return q(value) + "::uuid"; };
const api = () => createClient(apiUrl, process.env.DNDNEXT_PROGRESS_READER_LOCAL_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const accounts = [];
const markers = ["C33_PRIVATE_LEVEL_EVENT_A_" + randomUUID(), "C33_PRIVATE_LEVEL_EVENT_B_" + randomUUID()];
const names = ["Synthetic Aster Vale", "Synthetic Rowan Vale"];
const ids = [randomUUID(), randomUUID()];
const owner = await makeAccount("player", "class owner");
const editor = await makeAccount("player", "explicit editor");
const inventory = await makeAccount("player", "inventory only");
const outsider = await makeAccount("player", "unrelated player");
const discoverer = await makeAccount("player", "discovery only");
const gm = genuineForge ? null : await makeAccount("gm", "GM role");
const dm = genuineForge ? null : await makeAccount("dm", "DM role");

function makeAccount(role, label) {
  return (async () => {
    const who = api();
    const email = `c33-class-${randomUUID()}@example.invalid`;
    const password = `Class-${randomUUID()}!`;
    const signup = await who.auth.signUp({ email, password });
    assert.ifError(signup.error);
    let user = signup.data.user;
    if (!signup.data.session) {
      const login = await who.auth.signInWithPassword({ email, password });
      assert.ifError(login.error);
      user = login.data.user;
    }
    assert.match(user.id, /^[0-9a-f-]{36}$/i);
    accounts.push({ id: user.id, email, password, role, label, who });
    return accounts.at(-1);
  })();
}

const actorRows = accounts.map(account => `(${uuid(account.id)},${q(account.role)})`).join(",");
const level3Floor = Number(pg("SELECT public.xp_threshold_for_level_v1(3)"));
const level4Floor = Number(pg("SELECT public.xp_threshold_for_level_v1(4)"));
assert.ok(Number.isSafeInteger(level3Floor) && Number.isSafeInteger(level4Floor) && level4Floor > level3Floor);
const xpA = level3Floor + 100;
const xpB = 100;
pg(`INSERT INTO public.user_profiles(id,role) VALUES ${actorRows};`);
if (!genuineForge) pg(`
INSERT INTO public.class_level_progression(class_id,class_level,proficiency_bonus,xp_threshold,features,choices)
VALUES ('00000000-0000-0000-0000-000000000071',4,2,public.xp_threshold_for_level_v1(4),'["Ability Score Improvement"]'::jsonb,'[]'::jsonb)
ON CONFLICT (class_id,class_level) DO UPDATE SET features=EXCLUDED.features;
UPDATE public.class_level_progression SET features=CASE class_level
 WHEN 1 THEN '["Second Wind"]'::jsonb WHEN 2 THEN '["Action Surge"]'::jsonb
 WHEN 3 THEN '["Martial Archetype"]'::jsonb ELSE features END
WHERE class_id='00000000-0000-0000-0000-000000000071' AND class_level BETWEEN 1 AND 3;
INSERT INTO public.characters(id,name,kind,role,description,tags,is_hidden,storefront_enabled,secret)
VALUES
 (${uuid(ids[0])},${q(names[0])},'npc','Synthetic Fighter','Private profile description',ARRAY['player-character'],false,false,${q(markers[0])}),
 (${uuid(ids[1])},${q(names[1])},'npc','Synthetic Fighter','Second private profile description',ARRAY['player-character'],false,false,${q(markers[1])});
INSERT INTO public.character_sheets(character_id,sheet) VALUES
 (${uuid(ids[0])},'{"profileReveal":{},"description":"Synthetic sheet A"}'::jsonb),
 (${uuid(ids[1])},'{"profileReveal":{},"description":"Synthetic sheet B"}'::jsonb);
INSERT INTO public.character_progression(character_id,class_id,subclass_name,subclass_source,class_level,experience_points,pending_level_up,created_by)
VALUES
 (${uuid(ids[0])},'00000000-0000-0000-0000-000000000071','Champion','XPHB',3,${xpA},false,${uuid(owner.id)}),
 (${uuid(ids[1])},'00000000-0000-0000-0000-000000000071',NULL,NULL,1,${xpB},false,${uuid(owner.id)});
INSERT INTO public.character_level_events(character_id,event_type,from_level,to_level,xp_before,xp_after,details,created_by)
VALUES
 (${uuid(ids[0])},'level_up_completed',2,3,900,${xpA},jsonb_build_object('privateMarker',${q(markers[0])}),${uuid(owner.id)}),
 (${uuid(ids[1])},'level_up_completed',NULL,1,0,${xpB},jsonb_build_object('privateMarker',${q(markers[1])}),${uuid(owner.id)});
INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert) VALUES
 (${uuid(ids[0])},${uuid(owner.id)},true,true,false),
 (${uuid(ids[1])},${uuid(owner.id)},true,true,false),
 (${uuid(ids[0])},${uuid(editor.id)},false,true,false),
 (${uuid(ids[0])},${uuid(inventory.id)},true,false,false);
INSERT INTO private.character_creator_attribution(character_id,creator_user_id) VALUES
 (${uuid(ids[0])},${uuid(owner.id)}),(${uuid(ids[1])},${uuid(owner.id)});
INSERT INTO public.character_backstory_secrets(character_id,secret_text) VALUES
 (${uuid(ids[0])},'Synthetic private Story A'),(${uuid(ids[1])},'Synthetic private Story B');
INSERT INTO private.c34_t46_progression_discoveries(character_id,viewer_user_id,field_key,revealed,discovery_source,adjudication_note)
VALUES (${uuid(ids[0])},${uuid(discoverer.id)},'class',true,'gm_direct','class-only mounted reader test');
`);

const originalMd5 = pg("SELECT md5(pg_get_functiondef('public.get_character_progression_v1(uuid)'::regprocedure))");
const originalAcl = pg("SELECT coalesce(array_to_string(proacl,','),'') FROM pg_proc WHERE oid='public.get_character_progression_v1(uuid)'::regprocedure");
assert.equal(originalMd5, "8df340fa72ee78973e6c6616e32e1ba8", "Source-complete original reader fingerprint changed");
const candidate = await import("node:fs/promises").then(fs => fs.readFile("scripts/integration/c33-canonical/progression-reader-guard-candidate.sql", "utf8"));
execFileSync("psql", ["-Xq", "-v", "ON_ERROR_STOP=1"], {
  input: `SET c33.progression_reader_original_definition_md5=${q(originalMd5)};\n${candidate}`,
  encoding: "utf8", timeout: 30000,
});
assert.match(pg("SELECT prosrc FROM pg_proc WHERE oid='public.get_character_progression_v1(uuid)'::regprocedure"), /private\.can_manage_character_progression_v1\(p_character_id\) is not true/i);
assert.equal(pg("SELECT coalesce(array_to_string(proacl,','),'') FROM pg_proc WHERE oid='public.get_character_progression_v1(uuid)'::regprocedure"), originalAcl, "Guard replacement must preserve execute ACL");
assert.equal(pg("SELECT has_function_privilege('anon','public.get_character_progression_v1(uuid)','EXECUTE')"), "f");
assert.equal(pg("SELECT has_function_privilege('authenticated','public.get_character_progression_v1(uuid)','EXECUTE')"), "t");
for (const account of [gm, dm].filter(Boolean)) {
  const managed = await account.who.rpc("can_manage_character_progression_v1", { p_character_id: ids[0] });
  assert.ifError(managed.error);
  assert.equal(managed.data, false, `${account.role} must not gain implicit admin progression access`);
  const denied = await account.who.rpc("get_character_progression_v1", { p_character_id: ids[0] });
  assert.equal(denied.error?.code, "42501");
}
if (!genuineForge) console.log("PASS C33-CLASS-ROLE-BOUNDARY exact lowercase-admin helper preserved; GM and DM roles cannot call guarded full reader without can_edit");

const forgeWitness = genuineForge ? await verifyForgeProgression({ pg, uuid, q, owner, editor, inventory, outsider }) : null;

const require = createRequire(`${process.env.C33_BROWSER_TOOL_ROOT}/playwright-anchor.cjs`);
const { chromium } = require("playwright-core");
const browser = await chromium.launch({ executablePath: process.env.C33_BROWSER_CHROME, headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const context = await browser.newContext({ serviceWorkers: "block" });
const page = await context.newPage();
page.setDefaultTimeout(12000);
const errors = [];
const unexpectedOrigins = [];
const blockedBootstrapAssets = [];
const progressReads = [];
const progressionPayloads = [];
const progressionErrors = [];
const writerReads = [];
page.on("pageerror", error => errors.push(error.message));
page.on("request", async request => {
  const address = new URL(request.url());
  if (address.origin !== apiUrl || !address.pathname.endsWith("/rpc/get_character_progression_v1")) {
    if (address.origin === apiUrl && /\/(rpc\/)?(set_character_progression|add_character_xp|begin_character_level_up|cancel_character_level_up|complete_character_level_up)/.test(address.pathname)) writerReads.push(address.pathname);
    return;
  }
  const token = (await request.headers()).authorization?.replace(/^Bearer\s+/i, "");
  let sub = null;
  try { sub = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).sub; } catch {}
  progressReads.push({ characterId: request.postDataJSON()?.p_character_id, actorId: sub });
});
page.on("response", async response => {
  const request = response.request();
  if (!request.url().endsWith("/rest/v1/rpc/get_character_progression_v1")) return;
  if (!response.ok()) {
    progressionErrors.push({ characterId: request.postDataJSON()?.p_character_id, status: response.status(), body: await response.json().catch(() => null) });
    return;
  }
  try {
    progressionPayloads.push({
      characterId: request.postDataJSON()?.p_character_id,
      payload: await response.json(),
    });
  } catch {}
});
await context.route("**/*", route => {
  const address = new URL(route.request().url());
  if (address.origin === apiUrl || address.origin === appOrigin) return route.continue();
  // The shared Next app shell references Bootstrap on jsDelivr. Match the
  // established Forge browser policy: abort these exact static assets before
  // any network access, and account for them separately from unexpected
  // origins. No other CDN path or external request is permitted.
  if (address.origin === "https://cdn.jsdelivr.net" && [
    "/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css",
    "/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js",
  ].includes(address.pathname)) {
    blockedBootstrapAssets.push(address.pathname);
    return route.abort();
  }
  unexpectedOrigins.push(address.origin === "null" ? address.protocol : address.origin);
  return route.abort();
});

try {
  await page.goto(appOrigin + "/__c33_progression_profile");
  await page.waitForFunction(() => Boolean(window.c33ProgressionFixture));
  const actorDisplay = page.getByTestId("signed-actor");
  const profile = page.getByRole("region", { name: "Canonical character profile" });
  async function signIn(account) {
    const id = await page.evaluate(({ email, password }) => window.c33ProgressionFixture.login(email, password), {
      email: account.email, password: account.password,
    });
    assert.equal(id, account.id);
    await actorDisplay.getByText(account.id, { exact: true }).waitFor();
  }
  async function signOut() {
    const { error } = await page.evaluate(() => window.c33ProgressionFixture.signOut());
    assert.equal(error, null);
    await actorDisplay.getByText("anonymous", { exact: true }).waitFor();
  }
  async function openCharacter(id, name) {
    await page.evaluate(value => window.c33ProgressionFixture.openCharacter(value), id);
    await profile.getByRole("heading", { name, exact: true }).waitFor();
  }
  async function openClass() {
    await profile.getByRole("button", { name: "Class", exact: true }).click();
  }
  async function waitProgression(level, xp, subclass) {
    const view = profile.getByRole("region", { name: "Class progression" });
    await view.getByText(`Level ${level}`, { exact: false }).first().waitFor();
    await view.getByText(`${xp.toLocaleString("en-US")} XP`, { exact: true }).waitFor();
    // Source, level and subclass share one heading node in the actual Profile view.
    if (subclass) await view.getByText(subclass, { exact: false }).waitFor();
    return view;
  }
  async function waitPayload(characterId) {
    const deadline = Date.now() + 5000;
    while (!progressionPayloads.some(row => row.characterId === characterId && row.payload?.progression)) {
      if (Date.now() >= deadline) throw new Error("Authorized progression response was not captured for " + characterId);
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    return progressionPayloads.findLast(row => row.characterId === characterId && row.payload?.progression).payload;
  }

  if (forgeWitness) {
    const { fighter, snapshot, revokedBaseline } = forgeWitness;
    await signIn(owner);
    await openCharacter(fighter.id, fighter.name);
    await openClass();
    const view = await waitProgression(fighter.level, fighter.xp, null);
    await view.getByRole("heading", { name: fighter.className, exact: true }).waitFor();
    await view.getByText("2024 Player’s Handbook · Level 2", { exact: true }).waitFor();
    await view.getByText(fighter.feature, { exact: true }).waitFor();
    await view.getByText(fighter.next, { exact: true }).waitFor();
    await view.getByText("Next level at 900 XP", { exact: true }).waitFor();
    assert.deepEqual(await waitPayload(fighter.id), fighter.payload);
    assert.equal(await view.getByRole("progressbar").getAttribute("aria-valuenow"), String(fighter.payload.xp.percent));
    const rendered = await view.innerText();
    for (const marker of [fighter.id, fighter.events[0].id, "player_character_created", "startingSpellSelectionPending"]) {
      assert.equal(rendered.includes(marker), false, "event internals must stay out of the Class view");
    }
    assert.ok(progressReads.some(read => read.actorId === owner.id && read.characterId === fighter.id));
    assert.deepEqual(snapshot(), revokedBaseline);
    console.log("PASS C33-FORGE-CLASS-MOUNT real canonical Profile renders signed progression from the Forge-created character");
  } else {
    await signIn(owner);
    await openCharacter(ids[0], names[0]);
    await openClass();
    const a = await waitProgression(3, xpA, "Champion");
    await a.getByText("Martial Archetype", { exact: true }).waitFor();
    await a.getByText("Ability Score Improvement", { exact: true }).waitFor();
    assert.equal((await profile.innerText()).includes(markers[0]), false, "raw event details must never reach the Class surface");
    assert.equal((await profile.innerText()).includes("Synthetic private Story A"), false, "private Story content remains on the Profile surface, not the Class view");
    assert.equal(await a.getByRole("progressbar", { name: "Experience progress" }).getAttribute("aria-valuenow"),
      String((await waitPayload(ids[0])).xp.percent));
    console.log("PASS C33-CLASS-MOUNT-01 owner opens the actual canonical Profile Class tab with source, subclass, level, server XP/progress, current and upcoming features; event JSON is absent");

    await page.evaluate(id => window.c33ProgressionFixture.openCharacter(id), ids[1]);
    await profile.getByRole("heading", { name: names[1], exact: true }).waitFor();
    await openClass();
    const b = await waitProgression(1, xpB, null);
    await b.getByText("Second Wind", { exact: true }).waitFor();
    assert.equal((await profile.innerText()).includes("Champion"), false, "second character must not inherit prior subclass state");
    assert.equal(progressReads.some(read => read.characterId === ids[0] && read.actorId === owner.id), true);
    assert.equal(progressReads.some(read => read.characterId === ids[1] && read.actorId === owner.id), true);
    console.log("PASS C33-CLASS-MOUNT-02 two independently linked characters display only their own signed progression identity");

    await signOut();
    await signIn(editor);
    await openCharacter(ids[0], names[0]);
    await openClass();
    await waitProgression(3, xpA, "Champion");
    pg(`UPDATE public.character_permissions SET can_edit=false WHERE character_id=${uuid(ids[0])} AND user_id=${uuid(editor.id)}`);
    await page.evaluate(() => window.c33ProgressionFixture.refreshProfile());
    await profile.getByRole("status", { name: "Class progression unavailable" }).waitFor();
    assert.equal((await profile.innerText()).includes("Martial Archetype"), false);
    pg(`UPDATE public.character_permissions SET can_edit=true WHERE character_id=${uuid(ids[0])} AND user_id=${uuid(editor.id)}`);
    console.log("PASS C33-CLASS-MOUNT-03 same-token edit revocation plus Profile refresh clears protected progression");

    await signOut();
    await signIn(inventory);
    await openCharacter(ids[0], names[0]);
    await openClass();
    await profile.getByRole("status", { name: "Class progression unavailable" }).waitFor();
    assert.equal((await profile.innerText()).includes(markers[0]), false);
    await signOut();
    await signIn(outsider);
    await openCharacter(ids[0], names[0]);
    await openClass();
    await profile.getByRole("status", { name: "Class progression unavailable" }).waitFor();
    assert.equal((await profile.innerText()).includes("Martial Archetype"), false);
    console.log("PASS C33-CLASS-MOUNT-04 inventory-only and unrelated actors cannot obtain full progression through the Profile Class surface");

    await signOut();
    await signIn(discoverer);
    await openCharacter(ids[0], names[0]);
    const discovered = profile.getByRole("region", { name: "Discovered character intel" });
    await discovered.getByText("Fighter", { exact: true }).waitFor();
    assert.deepEqual(await discovered.locator("dt").allTextContents(), ["Class"]);
    assert.equal((await discovered.innerText()).includes("XP"), false);
    await openClass();
    await profile.getByRole("status", { name: "Class progression unavailable" }).waitFor();
    assert.equal((await profile.innerText()).includes("Martial Archetype"), false);
    console.log("PASS C33-CLASS-MOUNT-05 explicit class discovery remains narrow while the full Class view stays denied");

    await signOut();
    await signIn(owner);
    await openCharacter(ids[0], names[0]);
    await openClass();
    await waitProgression(3, xpA, "Champion");
    const sameActorCaptures = await holdProgressionResponse(context, ids[0]);
    await page.evaluate(() => window.c33ProgressionFixture.refreshProfile());
    await sameActorCaptures.waitFor(1);
    assert.equal(await page.evaluate(() => window.c33ProgressionFixture.reauthenticate()), owner.id);
    await sameActorCaptures.waitFor(2);
    await profile.getByRole("status", { name: "Class progression loading" }).waitFor();
    assert.equal((await profile.innerText()).includes("Martial Archetype"), false, "same-actor reauthentication must evict the prior request data");
    sameActorCaptures.release();
    await waitProgression(3, xpA, "Champion");
    sameActorCaptures.dispose();
    console.log("PASS C33-CLASS-MOUNT-06 same-actor reauthentication invalidates old-token progression and reloads with the new session");

    const staleCapture = await holdProgressionResponse(context, ids[0]);
    await page.evaluate(() => window.c33ProgressionFixture.refreshProfile());
    await staleCapture.waitFor(1);
    await page.evaluate(id => window.c33ProgressionFixture.openCharacter(id), ids[1]);
    await profile.getByRole("heading", { name: names[1], exact: true }).waitFor();
    await openClass();
    await waitProgression(1, xpB, null);
    staleCapture.release();
    await page.waitForTimeout(100);
    assert.equal((await profile.innerText()).includes("Martial Archetype"), false);
    assert.equal((await profile.innerText()).includes("Champion"), false);
    staleCapture.dispose();
    console.log("PASS C33-CLASS-MOUNT-07 delayed old-character response cannot populate the newly selected Profile Class view");

  }

  // Exercise the same renderer under the selected-scope contract, without
  // adding the reduced Inventory fixture or another progression reader.
  const scoped = page.getByRole("region", { name: "Scoped Class preview", exact: true });
  const scopedView = scoped.getByRole("region", { name: "Class progression", exact: true });
  const selectScoped = async (id, name) => {
    await page.evaluate(value => window.c33ProgressionFixture.openCharacter(value), id);
    await scoped.getByRole("heading", { name, exact: true }).waitFor();
  };
  const checkScoped = async (level, xp, feature) => {
    await scopedView.getByText("Level " + level, { exact: false }).first().waitFor();
    await scopedView.getByText(xp.toLocaleString("en-US") + " XP", { exact: true }).waitFor();
    await scopedView.getByText(feature, { exact: true }).waitFor();
  };
  await page.evaluate(() => window.c33ProgressionFixture.showScopedClass(true));
  if (forgeWitness) {
    const { fighter, snapshot, revokedBaseline } = forgeWitness;
    await selectScoped(fighter.id, fighter.name);
    await checkScoped(fighter.level, fighter.xp, fighter.feature);
    assert.equal(await scopedView.getByRole("progressbar").getAttribute("aria-valuenow"), String(fighter.payload.xp.percent));
    for (const marker of [fighter.id, fighter.events[0].id, "player_character_created", "startingSpellSelectionPending"]) {
      assert.ok(!(await scoped.innerText()).includes(marker));
    }
    assert.deepEqual(snapshot(), revokedBaseline);
    console.log("PASS C33-SCOPED-CLASS-FORGE genuine Forge-created progression renders through the selected-scope adapter without mutations");
  } else {
    await selectScoped(ids[1], names[1]);
    await checkScoped(1, xpB, "Second Wind");
    await selectScoped(ids[0], names[0]);
    await checkScoped(3, xpA, "Martial Archetype");
    assert.ok(!(await scoped.innerText()).includes(markers[0]));
    assert.ok(!(await scoped.innerText()).includes("Synthetic private Story A"));
    await signOut(); await signIn(editor);
    await selectScoped(ids[0], names[0]);
    await checkScoped(3, xpA, "Martial Archetype");
    try {
      pg(`UPDATE public.character_permissions SET can_edit=false WHERE character_id=${uuid(ids[0])} AND user_id=${uuid(editor.id)}`);
      await page.evaluate(() => window.c33ProgressionFixture.refreshProfile());
      await scoped.getByRole("status", { name: "Class progression unavailable" }).waitFor();
      assert.equal(await scopedView.count(), 0);
      assert.ok(!(await scoped.innerText()).includes("Martial Archetype"));
    } finally {
      pg(`UPDATE public.character_permissions SET can_edit=true WHERE character_id=${uuid(ids[0])} AND user_id=${uuid(editor.id)}`);
    }
    await page.evaluate(() => window.c33ProgressionFixture.refreshProfile());
    await checkScoped(3, xpA, "Martial Archetype");
    for (const account of [inventory, outsider, discoverer]) {
      await signOut(); await signIn(account);
      const count = progressReads.filter(read => read.actorId === account.id).length;
      await selectScoped(ids[0], names[0]);
      await scoped.getByRole("status", { name: "Class progression unavailable" }).waitFor();
      assert.equal(await scopedView.count(), 0);
      assert.equal(progressReads.filter(read => read.actorId === account.id).length, count, "Denied scope must not call the full progression reader");
    }
    console.log("PASS C33-SCOPED-CLASS-MOUNT signed selection, editor revoke/restore, inventory-only/unrelated/discovery-only denial and private event exclusion");
  }
  await page.evaluate(() => window.c33ProgressionFixture.showScopedClass(false));

  assert.deepEqual(writerReads, [], "read-only Class view must submit no progression mutation");
  assert.deepEqual(unexpectedOrigins, [], "Class Profile browser must not attempt any unrecognized external request");
  assert.deepEqual(blockedBootstrapAssets.slice().sort(), [
    "/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css",
    "/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js",
  ], "only the two known app-shell Bootstrap assets may be attempted, and both must be intercepted before network access");
  assert.deepEqual(errors, [], "Mounted Class Profile must have no uncaught browser errors");
  if (!genuineForge) {
    const ownerReads = progressReads.filter(read => read.actorId === owner.id);
    assert.ok(ownerReads.some(read => read.characterId === ids[0]));
    assert.ok(ownerReads.some(read => read.characterId === ids[1]));
    assert.ok(progressReads.some(read => read.actorId === editor.id && read.characterId === ids[0]));
    for (const actor of [inventory, outsider, discoverer]) {
      assert.ok(progressionErrors.some(row => row.characterId === ids[0] && row.body?.code === "42501" &&
        progressReads.some(read => read.actorId === actor.id && read.characterId === ids[0])),
      `${actor.label} must receive a signed permission denial from the original guarded RPC`);
    }
  }
  console.log("PASS C33-CLASS-MOUNT-ISOLATION JWT actor binding, zero progression writes, and only the two exact app-shell Bootstrap assets intercepted before network access");
  if (!genuineForge) console.log("PASS C33-CLASS-MOUNT-CLEANUP signed synthetic profile fixture assertions complete; enclosing job removes auth data, disposable database, service containers, and temporary route");
} finally {
  await context.close();
  await browser.close();
  if (!genuineForge) {
    const cleanup = pg(`DELETE FROM private.c34_t46_progression_discoveries WHERE character_id=ANY(ARRAY[${ids.map(uuid).join(",")}]::uuid[]);
        DELETE FROM public.character_level_events WHERE character_id=ANY(ARRAY[${ids.map(uuid).join(",")}]::uuid[]);
        DELETE FROM public.character_progression WHERE character_id=ANY(ARRAY[${ids.map(uuid).join(",")}]::uuid[]);
        DELETE FROM public.character_backstory_secrets WHERE character_id=ANY(ARRAY[${ids.map(uuid).join(",")}]::uuid[]);
        DELETE FROM private.character_creator_attribution WHERE character_id=ANY(ARRAY[${ids.map(uuid).join(",")}]::uuid[]);
        DELETE FROM public.character_sheets WHERE character_id=ANY(ARRAY[${ids.map(uuid).join(",")}]::uuid[]);
        DELETE FROM public.character_permissions WHERE character_id=ANY(ARRAY[${ids.map(uuid).join(",")}]::uuid[]);
        DELETE FROM public.characters WHERE id=ANY(ARRAY[${ids.map(uuid).join(",")}]::uuid[]);
        DELETE FROM public.user_profiles WHERE id=ANY(ARRAY[${accounts.map(account => uuid(account.id)).join(",")}]::uuid[]);
        DELETE FROM auth.users WHERE id=ANY(ARRAY[${accounts.map(account => uuid(account.id)).join(",")}]::uuid[]);
        SELECT count(*) FROM public.characters WHERE id=ANY(ARRAY[${ids.map(uuid).join(",")}]::uuid[]);
        SELECT count(*) FROM auth.users WHERE id=ANY(ARRAY[${accounts.map(account => uuid(account.id)).join(",")}]::uuid[]);`);
    assert.equal(cleanup, "0\n0", "mounted Profile actor and synthetic character rows must be removed");
  }
}

if (genuineForge) {
  const admin = await verifyForgeXp({
    pg, uuid, q, fighter: forgeWitness.fighter, snapshot: forgeWitness.snapshot,
    owner, editor, inventory, outsider, makeAccount, api,
  });
  await verifyForgeXpLostResponse({
    pg, uuid, fighter: forgeWitness.fighter, snapshot: forgeWitness.snapshot, editor, owner,
  });
  await verifyForgeLevelUpReview({
    pg, uuid, fighter: forgeWitness.fighter, snapshot: forgeWitness.snapshot, owner, editor, admin, inventory, outsider, api,
  });
  await verifyForgeCatalogueImport({
    pg, uuid, fighter: forgeWitness.fighter, snapshot: forgeWitness.snapshot, owner, admin, outsider,
  });
  await verifyHistoricalForgeReview({
    pg, uuid, fighter: forgeWitness.fighter, snapshot: forgeWitness.snapshot, owner, editor, admin,
  });
  verifyRewardPersistenceResearch({pg, snapshot: forgeWitness.snapshot});
  await verifySignedXpRewardResearch({pg, uuid, fighter: forgeWitness.fighter, snapshot: forgeWitness.snapshot, owner, editor, admin, inventory, outsider});
}

async function holdProgressionResponse(context, characterId) {
  const captured = [];
  let release;
  const releasePromise = new Promise(resolve => { release = resolve; });
  let waiters = [];
  let released = false;
  const handler = async route => {
    if (route.request().postDataJSON()?.p_character_id !== characterId) return route.continue();
    const response = await route.fetch();
    captured.push(true);
    for (const wake of waiters.splice(0)) wake();
    if (released) return route.fulfill({ response });
    await releasePromise;
    return route.fulfill({ response });
  };
  await context.route("**/rest/v1/rpc/get_character_progression_v1", handler);
  async function waitFor(count) {
    const deadline = Date.now() + 12000;
    while (captured.length < count) {
      if (Date.now() >= deadline) throw new Error(`Timed out waiting for ${count} held progression responses; captured ${captured.length}`);
      await new Promise(resolve => waiters.push(resolve));
    }
  }
  return {
    waitFor,
    release() { released = true; release(); },
    dispose() { return context.unroute("**/rest/v1/rpc/get_character_progression_v1", handler); },
  };
}
