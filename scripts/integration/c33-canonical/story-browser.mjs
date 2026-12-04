import { verifyCanonicalProfile } from "./profile-browser.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";

for (const [name, expected] of Object.entries({
  GITHUB_ACTIONS: "true",
  CI: "true",
  DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM: "DISPOSABLE_LOCAL_GOTRUE_ONLY",
  PGHOST: "127.0.0.1",
  PGPORT: "54322",
  PGDATABASE: "postgres",
  DNDNEXT_NPC_PROFILE_LOCAL_URL: "http://127.0.0.1:54321",
})) assert.equal(process.env[name], expected, name);

const authOrigin = process.env.DNDNEXT_NPC_PROFILE_LOCAL_URL;
const appOrigin = "http://127.0.0.1:3173";
const client = () => createClient(authOrigin, process.env.DNDNEXT_NPC_PROFILE_LOCAL_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const sql = statement => execFileSync("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-qAt", "-c", statement], {
  encoding: "utf8", timeout: 16000,
}).trim();
const idLiteral = id => {
  assert.match(id, /^[0-9a-f-]{36}$/);
  return "'" + id + "'::uuid";
};

async function account() {
  const who = client();
  const email = "c33-canonical-" + randomUUID() + "@example.invalid";
  const password = "Disposable-" + randomUUID() + "!";
  assert.ifError((await who.auth.signUp({ email, password })).error);
  const login = await who.auth.signInWithPassword({ email, password });
  assert.ifError(login.error);
  const verified = await who.auth.getUser();
  assert.ifError(verified.error);
  assert.equal(verified.data.user.id, login.data.user.id);
  return { who, email, password, id: verified.data.user.id };
}

const [creator, editor, gm] = await Promise.all([account(), account(), account()]);
sql("INSERT INTO private.npc_profile_test_admins(id) VALUES (" + idLiteral(gm.id) + ")");
const created = await creator.who.rpc("test_authoritative_character_create_v1", {
  p_payload: { name: "Synthetic canonical Story", creation_request_id: randomUUID() },
});
assert.ifError(created.error);
const character = idLiteral(created.data);
sql("INSERT INTO public.character_permissions(character_id,user_id,can_edit) VALUES (" +
  character + "," + idLiteral(editor.id) + ",true)");
const saved = await creator.who.from("character_backstory_secrets").insert({
  character_id: created.data, secret_text: "Synthetic private Story",
});
assert.ifError(saved.error);

const { chromium } = await import(pathToFileURL(process.env.C33_PLAYWRIGHT_MODULE));
const browser = await chromium.launch({
  executablePath: process.env.C33_BROWSER_CHROME,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
try {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const page = await context.newPage();
  const pageErrors = [];
  const unexpectedOrigins = [];
  const blockedPdfResources = new Set();
  let interceptor;
  function interceptLocalResponse(matches, handle) {
    assert.equal(interceptor, undefined, "A disposable response hold is already registered");
    const registration = { matches, handle };
    interceptor = registration;
    return () => {
      if (interceptor === registration) interceptor = undefined;
    };
  }
  page.on("pageerror", error => pageErrors.push(error.message));
  await context.route("**/*", route => {
    const { host, origin, pathname, protocol } = new URL(route.request().url());
    if (origin === appOrigin || origin === authOrigin) {
      const active = interceptor;
      if (active && active.matches(route.request(), pathname)) {
        interceptor = undefined;
        return active.handle(route);
      }
      return route.continue();
    }
    // Mirror the original 10B/10C browser guard. Native viewer assets stay
    // blocked, but they are not outbound requests.
    const browserHost = protocol + "//" + host;
    if (["chrome://resources", "chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai"].includes(browserHost)) {
      blockedPdfResources.add(browserHost);
      return route.abort();
    }
    if (!(origin === "https://cdn.jsdelivr.net" && pathname.startsWith("/npm/bootstrap@5.3.2/dist/"))) {
      unexpectedOrigins.push(origin === "null" ? browserHost : origin);
    }
    return route.abort();
  });
  await page.goto(appOrigin + "/__c33_canonical_story?id=" + created.data);
  const panel = page.getByRole("region", { name: "Private character backstory" });
  async function waitActor(actor) {
    await page.locator('[data-testid="story-fixture"][data-actor="' + actor + '"]').waitFor();
  }
  async function signIn(person) {
    await page.getByLabel("Fixture email").fill(person.email);
    await page.getByLabel("Fixture password").fill(person.password);
    await page.getByRole("button", { name: "Start fixture session" }).click();
    await waitActor(person.id);
  }
  async function signOut() {
    await page.getByRole("button", { name: "End fixture session" }).click();
    await waitActor("anonymous");
    assert.equal(await panel.count(), 0);
  }

  await waitActor("anonymous");
  assert.equal(await panel.count(), 0);
  await signIn(creator);
  await panel.waitFor();
  assert.equal(await panel.locator("textarea").inputValue(), "Synthetic private Story");
  await panel.locator("textarea").fill("Creator updated the synthetic Story");
  await panel.getByRole("button", { name: "Save private backstory" }).click();
  await panel.getByText("Saved", { exact: true }).waitFor();
  console.log("::notice title=C3.3 mounted Story case::PASS C33-CANON-01: checked-in CreatorBackstoryPanel mounted by Next reads and writes via genuine local session");

  await signOut();
  const authorization = page.waitForResponse(response =>
    response.url() === authOrigin + "/rest/v1/rpc/can_edit_creator_backstory_v1");
  await signIn(editor);
  const denied = await authorization;
  assert.equal(denied.ok(), true);
  assert.equal(await denied.json(), false);
  const editorRows = await editor.who.from("character_backstory_secrets")
    .select("character_id").eq("character_id", created.data);
  assert.ifError(editorRows.error);
  assert.deepEqual(editorRows.data, []);
  assert.equal(await panel.count(), 0);
  console.log("::notice title=C3.3 mounted Story case::PASS C33-CANON-02: logout evicts the creator editor, and signed co-editor cannot read its Story");

  await signOut();
  await signIn(gm);
  await panel.waitFor();
  assert.equal(await panel.locator("textarea").inputValue(), "Creator updated the synthetic Story");
  await signOut();
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(unexpectedOrigins, []);
  console.log("::notice title=C3.3 mounted Story case::PASS C33-CANON-03: GM reads updated Story, final logout removes it, and no unexpected browser errors or origins");
  await verifyCanonicalProfile({ page, appOrigin, created, creator, editor, gm, account, sql, idLiteral, signIn, interceptLocalResponse });
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(unexpectedOrigins, []);
  console.log("::notice title=C3.3 browser isolation::No unexpected browser origins or uncaught errors. Blocked native PDF resources: " +
    ([...blockedPdfResources].join(", ") || "none"));
} catch (error) {
  const message = [error.message, ...error.stack.split("\n").filter(line =>
    /(?:profile|story|manager|inventory-overlay)-browser\.mjs:\d+/.test(line),
  )].join("\n").replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
  console.error("::error title=C3.3 browser assertion::" + message);
  throw error;
} finally {
  await browser.close();
}
