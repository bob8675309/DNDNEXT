// Test-only GREEN: actual signed RPC outcomes, lost first acknowledgement, guarded player recovery.
// Never install against hosted services. Invoked only after the retained LIFE suite.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const origin = "http://127.0.0.1:54321";
const rpcName = "create_player_character_with_private_backstory_v1";
const endpoint = origin + "/rest/v1/rpc/" + rpcName;
const q = value => "'" + String(value).replaceAll("'", "''") + "'";
const tables = [
  "public.characters", "public.character_sheets", "public.character_progression",
  "public.character_level_events", "public.character_class_option_grant_instances",
  "public.character_option_grants", "public.character_option_grant_instances",
  "public.character_spells", "public.character_spell_slots", "public.inventory_items",
  "public.character_currency", "public.character_stock", "public.character_permissions",
  "public.character_backstory_secrets", "private.character_creator_attribution",
  "private.player_creation_intent_reservations_v1", "public.players",
];
const snapshot = sql => sql("SELECT jsonb_build_array(" + tables.map(table =>
  "(SELECT md5(coalesce(string_agg(to_jsonb(t)::text,'' ORDER BY to_jsonb(t)::text),'')) FROM " + table + " t)"
).join(",") + ")");

async function observeTimeout({ browser, sql, creator, mode, modal, payload, story, stock }) {
  const page = browser.page;
  const nonce = payload.creation_request_id;
  const fresh = mode === "fresh-edit" || mode === "revoked";
  const expectedPriorStory = mode === "changed" ? "Earlier committed disposable Story" : story;
  const expectedCode = mode === "changed" ? "22023" : mode === "revoked" ? "42501" : null;
  let canonicalId, replayError;
  const laterStory = "Later authorized disposable Story edit";
  let resume;
  const hold = new Promise(resolve => { resume = resolve; });
  let report, rejectReport;
  const serverResult = new Promise((resolve, reject) => { report = resolve; rejectReport = reject; });
  let finished;
  const handlerFinished = new Promise(resolve => { finished = resolve; });
  let firstRequest, firstBody, firstAuthorization;
  let failedRequest;
  const onFailure = request => { if (request === firstRequest) failedRequest = request; };
  page.on("requestfailed", onFailure);
  // Mark promises handled even if a Playwright action fails before they are awaited.
  serverResult.catch(() => {});
  handlerFinished.catch(() => {});
  const reads = [];
  const onResponse = response => {
    const u = new URL(response.url());
    if (u.origin === origin && u.pathname === "/rest/v1/characters" &&
        response.request().method() === "GET" &&
        u.searchParams.get("creation_request_id") === "eq." + nonce) reads.push(response);
  };
  page.on("response", onResponse);
  let calls = 0;
  let submittedAt;
  const handler = async route => {
    try {
      const ordinal = ++calls;
      assert.ok(ordinal <= 2, "Unexpected third browser submission");
      if (ordinal === 2) {
        const request = route.request();
        assert.equal(request.url(), endpoint);
        assert.equal(request.method(), "POST");
        assert.equal(request.postData(), firstBody, "Replay must use the exact submitted wire intent");
        assert.equal((await request.allHeaders()).authorization, firstAuthorization);
        const result = await route.fetch({ timeout: 8000, maxRedirects: 0, maxRetries: 0 });
        assert.equal(result.url(), endpoint);
        assert.equal(result.status(), expectedCode === "42501" ? 403 : expectedCode === "22023" ? 400 : 200);
        const body = await result.json();
        if (expectedCode) {
          assert.equal(body.code, expectedCode);
          assert.ok(body.message);
          replayError = body.message;
        } else assert.equal(body, canonicalId);
        await route.fulfill({ response: result });
        return;
      }
      const request = route.request();
      assert.equal(request.url(), endpoint);
      assert.equal(request.method(), "POST");
      assert.match((await request.allHeaders()).authorization || "", /^Bearer [^ ]+$/);
      firstRequest = request;
      firstBody = request.postData();
      firstAuthorization = (await request.allHeaders()).authorization;
      const actual = request.postDataJSON();
      assert.equal(actual.p_payload.creation_request_id, nonce);
      assert.equal(actual.p_payload.secret, null);
      assert.equal(actual.p_private_backstory, story);
      assert.equal(actual.p_payload.sheet.startingEquipmentSelections.marketPurchases[0].stockId, stock);
      // Fresh cases send the real mounted first request without a seed RPC.
      // Existing cases preserve the prior signed control and conflict witnesses.
      assert.equal(sql("SELECT count(*) FROM public.characters WHERE creation_request_id=" + q(nonce)), "0");
      assert.equal(sql("SELECT qty FROM public.character_stock WHERE id=" + q(stock)), "2");
      let result, id, baseline;
      if (fresh) {
        result = await route.fetch({ timeout: 8000, maxRedirects: 0, maxRetries: 0 });
        assert.equal(result.url(), endpoint);
        assert.ok(result.ok(), "Genuine first creation failed HTTP " + result.status());
        id = await result.json();
      } else {
        const prior = structuredClone(actual);
        prior.p_private_backstory = expectedPriorStory;
        const seed = await route.fetch({ postData: prior, timeout: 8000, maxRedirects: 0, maxRetries: 0 });
        assert.equal(seed.url(), endpoint);
        assert.ok(seed.ok(), "Prior signed creation failed HTTP " + seed.status());
        id = await seed.json();
        baseline = snapshot(sql);
        result = await route.fetch({ timeout: 8000, maxRedirects: 0, maxRetries: 0 });
        assert.equal(result.url(), endpoint);
        const body = await result.json();
        if (mode === "identical") {
          assert.ok(result.ok(), "Identical signed replay failed");
          assert.equal(body, id);
        } else {
          assert.equal(result.status(), 400);
          assert.equal(body.code, "22023");
        }
        assert.equal(snapshot(sql), baseline, "Initial replay changed durable state");
      }
      assert.match(id, /^[a-f0-9-]{36}$/);
      canonicalId = id;
      assert.equal(sql("SELECT count(*) FROM public.characters WHERE creation_request_id=" + q(nonce)), "1");
      assert.equal(sql("SELECT secret_text FROM public.character_backstory_secrets WHERE character_id=" + q(id)), expectedPriorStory);
      assert.equal(sql("SELECT qty FROM public.character_stock WHERE id=" + q(stock)), "1");
      if (fresh) {
        assert.equal(sql("SELECT count(*) FROM public.inventory_items WHERE owner_type='character' AND owner_id=" + q(id)), "1");
        assert.equal(sql("SELECT count(*) FROM public.character_currency WHERE character_id=" + q(id)), "1");
        assert.equal(sql("SELECT count(*) FROM public.character_level_events WHERE character_id=" + q(id) + " AND event_type='player_character_created'"), "1");
        assert.equal(sql("SELECT count(*) FROM private.player_creation_intent_reservations_v1 WHERE request_id=" + q(nonce) + " AND character_id=" + q(id)), "1");
      }
      // Intentional authorized changes happen between commit and acknowledgement.
      // Snapshot AFTER the change: recovery itself may not undo it.
      if (mode === "fresh-edit") {
        assert.equal(creator.id, browser.actorId);
        const edit = await creator.client.from("character_backstory_secrets")
          .update({ secret_text: laterStory }).eq("character_id", id).select("secret_text").single();
        assert.ifError(edit.error);
        assert.equal(edit.data.secret_text, laterStory);
        assert.equal(sql("SELECT secret_text FROM public.character_backstory_secrets WHERE character_id=" + q(id)), laterStory);
      }
      if (mode === "revoked") {
        // The disposable administrator fixture models an independent grant revocation.
        // This is the retained original I1C-06 mutation, not a permission expansion.
        sql("UPDATE public.character_permissions SET can_edit=false WHERE character_id=" + q(id) + " AND user_id=" + q(creator.id));
        assert.equal(sql("SELECT can_edit FROM public.character_permissions WHERE character_id=" + q(id) + " AND user_id=" + q(creator.id)), "f");
      }
      const before = snapshot(sql);
      assert.ok(Date.now() - submittedAt < 12000, "Server witness did not finish before the real 12-second browser timeout");
      report({ id, before, actual });
      // The client must not receive the first acknowledgement. The real
      // second RPC response alone determines the UI result.
      await hold;
      await route.abort("aborted").catch(() => {});
      finished();
    } catch (error) {
      rejectReport(error);
      if (calls === 1) finished();
      await route.abort().catch(() => {});
      throw error;
    }
  };
  await page.route(endpoint, handler);
  try {
    assert.equal(await page.evaluate(() => window.i2jMounted.created ?? null), null);
    submittedAt = Date.now();
    await modal.getByRole("button", { name: "Create Player Character", exact: true }).click();
    const { id, before, actual } = await serverResult;
    await page.waitForFunction(() =>
      Boolean(window.i2jMounted.created?.id || document.querySelector(".npc-forge-error")?.textContent),
      null, { timeout: 22000 });
    const outcome = await page.evaluate(() => ({
      created: window.i2jMounted.created ?? null,
      error: document.querySelector(".npc-forge-error")?.textContent || "",
    }));
    assert.ok(Date.now() - submittedAt >= 12000, "UI result was not observed on timeout path");
    assert.equal(sql("SELECT has_column_privilege('authenticated','public.characters','creation_request_id','SELECT')"), "f");
    assert.equal(reads.length, 0, "Guarded recovery must not query restricted nonce columns");
    assert.equal(calls, 2);
    assert.equal(snapshot(sql), before, "Recovery changed durable state");
    if (!expectedCode) {
      assert.equal(outcome.created?.id, id);
      assert.equal(outcome.error, "");
    } else {
      assert.equal(outcome.created, null);
      assert.equal(outcome.error, replayError, "UI must preserve the actual signed rejection message");
      assert.doesNotMatch(outcome.error, /taking longer|could not be confirmed/i);
    }
    resume();
    await handlerFinished;
    assert.deepEqual(browser.writes, [rpcName, rpcName]);
    assert.deepEqual(browser.errors, []);
    assert.deepEqual(browser.offsite, []);
    // Only cancellation of the deliberately withheld first response is allowed.
    // Browser cancellation must not be confused with a second transport failure.
    assert.equal(failedRequest, firstRequest);
    assert.equal(browser.transportErrors.length, 1);
    assert.match(browser.transportErrors[0], /^\/rest\/v1\/rpc\/create_player_character_with_private_backstory_v1 .*ERR_ABORTED/);
    assert.deepEqual(browser.failedReads, expectedCode ? [(expectedCode === "42501" ? "403" : "400") + " /rest/v1/rpc/" + rpcName] : []);
    assert.equal(snapshot(sql), before);
    if (mode === "fresh-edit") assert.equal(sql("SELECT secret_text FROM public.character_backstory_secrets WHERE character_id=" + q(id)), laterStory);
    if (mode === "revoked") assert.equal(sql("SELECT can_edit FROM public.character_permissions WHERE character_id=" + q(id) + " AND user_id=" + q(creator.id)), "f");
    console.log({
      identical: "PASS C33-FORGE-ACK-CONTROL: original ID confirmed by exact signed replay, no nonce read or duplicate state",
      changed: "PASS C33-FORGE-ACK-CHANGED-STORY: exact signed replay preserves genuine 22023 conflict, no nonce read or state change",
      "fresh-edit": "PASS C33-FORGE-ACK-FRESH-EDIT: genuine first commit lost acknowledgement, one exact replay confirms ID and preserves later signed Story edit",
      revoked: "PASS C33-FORGE-ACK-REVOKED: genuine first commit followed by current editor revocation; exact replay returns actual 42501, no callback or state change",
    }[mode]);
    return { data: id, request: actual, error: null };
  } finally {
    resume();
    await page.unroute(endpoint, handler);
    page.off("response", onResponse);
    page.off("requestfailed", onFailure);
  }
}

export async function characterizeCanonicalForgeTimeout({ mounted, sql, creator, payload }) {
  const env = process.env;
  assert.equal(env.GITHUB_ACTIONS, "true");
  assert.equal(env.DNDNEXT_I2J_MOUNTED_LIFECYCLE, "DISPOSABLE_I1H_BROWSER_ONLY");
  assert.equal(env.DNDNEXT_I1G_LOCAL_URL, origin);
  assert.equal(env.PGHOST, "127.0.0.1");
  assert.equal(env.PGPORT, "55622");
  assert.equal(env.PGDATABASE, "postgres");
  assert.match(sql("SHOW server_version"), /^17\./);
  assert.equal(sql("SELECT to_regclass('private.player_creation_intent_reservations_v1') IS NOT NULL AND to_regclass('private.i2j_effect_baseline') IS NOT NULL"), "t");
  assert.equal(creator.id, mounted.actorId);
  for (const mode of ["identical", "changed", "fresh-edit", "revoked"]) {
    const merchantId = randomUUID(), stock = randomUUID(), nonce = randomUUID();
    const specimen = structuredClone(payload);
    specimen.name = "Disposable timeout specimen " + mode;
    specimen.creation_request_id = nonce;
    const story = "Submitted disposable Story " + mode;
    sql("INSERT INTO public.characters(id,name,kind,storefront_enabled) VALUES(" +
      [q(merchantId), q("Disposable timeout merchant " + mode), "'merchant'", "true"].join(",") + "); " +
      "INSERT INTO public.character_stock(id,character_id,qty,display_name,card_payload,price_gp,item_id) VALUES(" +
      [q(stock), q(merchantId), 2, "'Training Dagger'", q(JSON.stringify({item_type:"weapon",item_rarity:"mundane"})), 1, "'training-dagger'"].join(",") + ");");
    const browser = new mounted.constructor({ sql, ...mounted.credentials, actorId: mounted.actorId });
    browser.characterizeTimeout = args => observeTimeout({ ...args, browser, sql, creator, mode });
    try {
      const result = await browser.create({ payload: specimen, story, stock, merchantId });
      assert.ifError(result.error);
    } finally {
      await browser.close();
    }
  }
  console.log("PASS C33-FORGE-ACK-BOUNDED: four signed mounted timeout successors passed; disposable subset only");
}
