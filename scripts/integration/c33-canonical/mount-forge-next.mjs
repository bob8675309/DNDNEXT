import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";

const isSiteVisit = (request, origin) =>
  request.method() === "POST" && request.url() === origin + "/rest/v1/rpc/record_site_visit_v1";

export async function startCanonicalForge(draft) {
  const env = process.env;
  const origin = "http://127.0.0.1:54321";
  const base = "http://127.0.0.1:3174";
  assert.equal(env.DNDNEXT_I2J_MOUNTED_LIFECYCLE, "DISPOSABLE_I1H_BROWSER_ONLY");
  assert.equal(env.GITHUB_ACTIONS, "true");
  assert.equal(env.DNDNEXT_I1G_LOCAL_URL, origin);
  assert.ok(env.DNDNEXT_I1G_LOCAL_ANON_KEY);
  assert.ok(path.isAbsolute(env.C33_BROWSER_TOOL_ROOT) && path.isAbsolute(env.C33_BROWSER_CHROME));
  const { chromium } = createRequire(path.join(env.C33_BROWSER_TOOL_ROOT, "playwright-anchor.cjs"))("playwright-core");
  this.browser = await chromium.launch({
    executablePath: env.C33_BROWSER_CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const context = await this.browser.newContext({
    viewport: { width: 1560, height: 1080 },
    serviceWorkers: "block",
  });
  await context.addInitScript(value => {
    localStorage.setItem("dndnext:player-character-forge:draft:v1:i2j-mounted-lifecycle", JSON.stringify(value));
  }, draft);
  this.page = await context.newPage();
  this.page.setDefaultTimeout(14000);
  this.page.on("pageerror", error => this.errors.push(error.message));
  this.page.on("requestfailed", request => {
    const address = new URL(request.url());
    if (address.origin === origin && !isSiteVisit(request, origin)) this.transportErrors.push(address.pathname + " " + request.failure()?.errorText);
  });
  this.page.on("request", request => {
    const name = new URL(request.url()).pathname.split("/rpc/")[1];
    if (name === "create_player_character_with_private_backstory_v1" ||
        name?.startsWith("complete_character_level_up_") || name === "update_character_spell_use_v1") {
      this.writes.push(name);
    }
  });
  this.page.on("response", response => {
    const address = new URL(response.url());
    if (address.origin === origin && response.status() >= 400) {
      this.failedReads.push(response.status() + " " + address.pathname);
    }
  });
  await context.route("**/*", route => {
    // The real Next shell runs site analytics. The Forge database only
    // contains character contracts, so block telemetry before it is sent.
    if (isSiteVisit(route.request(), origin)) return route.abort();
    const address = new URL(route.request().url());
    if (address.origin === base || address.origin === origin) return route.continue();
    // The canonical Next shell references these known CSS assets. Block them
    // without permitting network access, as in the retained privacy browser.
    if (!(address.origin === "https://cdn.jsdelivr.net" &&
        address.pathname.startsWith("/npm/bootstrap@5.3.2/dist/"))) this.offsite.push(address.origin);
    return route.abort();
  });
  await this.page.goto(base + "/__c33_canonical_forge");
  await this.page.waitForFunction(() => Boolean(window.i2jMounted));
  assert.equal(await this.page.evaluate(({ email, password }) =>
    window.i2jMounted.login(email, password), this.credentials), this.actorId);
}

export async function verifyCanonicalForgeProfile({ id, payload, story }) {
  await this.page.evaluate(id => window.i2jMounted.openProfile(id), id);
  const profile = this.page.getByRole("region", { name: "Canonical character profile" });
  await profile.getByRole("heading", { name: payload.name, exact: true }).waitFor();
  await profile.getByText("Private Backstory", { exact: true }).waitFor();
  const field = profile.locator("textarea");
  await this.page.waitForFunction(story => Array.from(document.querySelectorAll(
    '[aria-label="Canonical character profile"] textarea',
  )).some(field => field.value === story), story);
  assert.equal(await field.count(), 1);
  assert.ok(!(await profile.innerText()).includes(story));
  await profile.getByRole("button", { name: "Sheet & Rolls" }).click();
  await profile.getByRole("button", { name: /Print/ }).first().waitFor();
  assert.equal(await field.count(), 0);
  assert.ok(!(await profile.innerText()).includes(story));
  assert.ok(!(await profile.getByText("No character sheet is available to this account.").count()));
  console.log("PASS C33-FORGE-PROFILE: same Forge character opened canonical Profile, creator Story and Sheet without exposing Story in sheet text.");
}

export async function verifyCanonicalForgeReplay({ id, mountedRequest, rpc, creator, snapshot }) {
  const before = snapshot();
  assert.equal(mountedRequest.p_payload.secret, null);
  assert.ok(!JSON.stringify(mountedRequest.p_payload).includes(mountedRequest.p_private_backstory));
  assert.ok(!JSON.stringify(before.character).includes(mountedRequest.p_private_backstory));
  assert.ok(!JSON.stringify(before.mirrors).includes(mountedRequest.p_private_backstory));

  const variants = {
    ability: args => { args.p_payload.sheet.abilities.str.score += 1; },
    class: args => { args.p_payload.sheet.classKey = "fighter"; },
    spell: args => { args.p_magic_selections = args.p_magic_selections.slice(1); },
    equipment: args => { args.p_payload.sheet.startingEquipmentSelections.marketPurchases = []; },
  };
  for (const [label, change] of Object.entries(variants)) {
    const modified = structuredClone(mountedRequest);
    change(modified);
    assert.notDeepEqual(modified, mountedRequest, label);
    const result = await rpc(creator.client, "create_player_character_with_private_backstory_v1", modified);
    assert.equal(result.error?.code, "22023", label);
    assert.deepEqual(snapshot(), before, label + " replay changed persisted state");
    console.log("PASS C33-FORGE-REPLAY-" + label.toUpperCase() + " changed intent rejected with 22023 and no persistent changes for " + id);
  }
}
