import test from "node:test";
import assert from "node:assert/strict";
import { readActorPinnedProgression, sanitizeReadOnlyProgression } from "../../../utils/c33ProgressionReader.mjs";

const actorId = "11111111-1111-4111-8111-111111111111";
const characterId = "22222222-2222-4222-8222-222222222222";
const response = {
  character: { id: characterId, name: "Synthetic Fighter", kind: "npc" },
  progression: { class_level: 2, subclass_name: "Champion", events: [{ details: { secret: "NEVER RENDER" } }] },
  class: { class_name: "Fighter", source: "XPHB" },
  currentLevel: { class_level: 2, proficiency_bonus: 2, features: ["Action Surge|fighter" ] },
  nextLevel: { class_level: 3, features: [{ name: "Martial Archetype" }] },
  xp: { current: 400, levelFloor: 300, nextThreshold: 900, percent: 20 },
  events: [{ details: { privateAcquisition: "NEVER RENDER" } }],
};

function harness({ rpcResult = { data: response, error: null }, isCurrent = () => true, afterSession } = {}) {
  let getSessionCalls = 0;
  const client = {
    auth: {
      async getSession() {
        getSessionCalls += 1;
        return { data: { session: { user: { id: actorId }, access_token: getSessionCalls > 1 && afterSession ? afterSession : "token-1" } }, error: null };
      },
      async getUser(token) { return { data: { user: { id: token === "wrong" ? characterId : actorId } }, error: null }; },
    },
  };
  let callCount = 0;
  let pinnedOptions;
  const makeClient = (_url, _key, options) => {
    pinnedOptions = options;
    return { async rpc(name, args) { callCount += 1; assert.equal(name, "get_character_progression_v1"); assert.deepEqual(args, { p_character_id: characterId }); return rpcResult; } };
  };
  return {
    client, isCurrent, makeClient,
    get calls() { return callCount; },
    get pinnedOptions() { return pinnedOptions; },
  };
}

test("sanitizes the source reader to class, XP, level features and identity only", () => {
  const safe = sanitizeReadOnlyProgression(response, characterId);
  assert.equal(safe.characterName, "Synthetic Fighter");
  assert.deepEqual(safe.progression.currentFeatures, ["Action Surge"]);
  assert.deepEqual(safe.progression.nextLevel.features, ["Martial Archetype"]);
  assert.equal(safe.progression.xp.percent, 20);
  assert.equal(JSON.stringify(safe).includes("NEVER RENDER"), false);
  assert.equal(sanitizeReadOnlyProgression(response, "33333333-3333-4333-8333-333333333333"), null);
});

test("rejects malformed levels, percentages and reader payloads", () => {
  assert.equal(sanitizeReadOnlyProgression({ ...response, progression: { class_level: 21 } }, characterId), null);
  assert.equal(sanitizeReadOnlyProgression({ ...response, xp: { ...response.xp, percent: 150 } }, characterId), null);
  assert.equal(sanitizeReadOnlyProgression({ ...response, currentLevel: { class_level: 1 } }, characterId), null);
});

test("pins a verified actor JWT and rechecks actor, token and request generation", async () => {
  const h = harness();
  const result = await readActorPinnedProgression(h.client, actorId, characterId, h.isCurrent, h.makeClient);
  assert.equal(result.progression.level, 2);
  assert.equal(h.calls, 1);
  assert.equal(await h.pinnedOptions.accessToken(), "token-1");

  const stale = harness({ afterSession: "refreshed-token" });
  assert.equal(await readActorPinnedProgression(stale.client, actorId, characterId, stale.isCurrent, stale.makeClient), null);
  const requestStale = harness({ isCurrent: () => false });
  assert.equal(await readActorPinnedProgression(requestStale.client, actorId, characterId, requestStale.isCurrent, requestStale.makeClient), null);
  assert.equal(requestStale.calls, 0);
});

test("permission and missing-function errors fail closed without a fallback RPC", async () => {
  const denied = harness({ rpcResult: { data: null, error: { code: "42501" } } });
  assert.equal(await readActorPinnedProgression(denied.client, actorId, characterId, denied.isCurrent, denied.makeClient), null);
  assert.equal(denied.calls, 1);
  const missing = harness({ rpcResult: { data: null, error: { code: "PGRST202" } } });
  assert.equal(await readActorPinnedProgression(missing.client, actorId, characterId, missing.isCurrent, missing.makeClient), null);
  assert.equal(missing.calls, 1);
});
