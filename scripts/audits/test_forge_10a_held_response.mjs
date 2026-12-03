import assert from "node:assert/strict";
import { test } from "node:test";
import { createHeldResponseGate } from "../integration/tranche10a/held-response.mjs";

const localUrl = "http://127.0.0.1:54321";
const character = "synthetic-target";
const get = localUrl + "/rest/v1/character_permissions?character_id=eq.synthetic-target&order=created_at.asc";
const patch = localUrl + "/rest/v1/character_permissions?character_id=eq.synthetic-target&can_edit=eq.false&can_inventory=eq.false&can_convert=eq.false";
const request = (method, url) => ({ method: () => method, url: () => url });
const makeGate = (timeoutMs = 100) => createHeldResponseGate({ localUrl, character, timeoutMs });

for (const [method, url, other] of [["GET", get, "PATCH"], ["PATCH", patch, "GET"]]) {
 test(method + " claim is method-qualified, exclusive, and delivered only after release", async () => {
  const gate = makeGate();
  const response = { ok: () => true };
  let fetched = 0, fulfilled = 0, delivery;
  await gate.hold(method, async () => {
   assert.equal(gate.claim(request(other, url)), null);
   assert.equal(gate.claim(request(method, url.replace("synthetic-target", "other"))), null);
   assert.equal(gate.claim(request(method, url.replace(localUrl, "https://example.invalid"))), null);
   assert.equal(gate.claim(request(method, url.split("&")[0])), null);
   const handle = gate.claim(request(method, url));
   assert.equal(typeof handle, "function");
   assert.equal(gate.claim(request(method, url)), null);
   delivery = handle({
    fetch: async () => { fetched++; return response; },
    fulfill: async value => { assert.equal(value.response, response); fulfilled++; },
   });
  }, async () => {
   assert.equal(fetched, 1);
   assert.equal(fulfilled, 0);
   assert.equal(gate.claim(request(method, url)), null);
  });
  await delivery;
  assert.equal(fulfilled, 1);
  assert.equal(gate.claim(request(method, url)), null);
 });
}
test("non-success response fails the hold and does not fulfill", async () => {
 const gate = makeGate();
 let fulfilled = 0;
 await assert.rejects(gate.hold("GET", async () => {
  void gate.claim(request("GET", get))({
   fetch: async () => ({ ok: () => false }), fulfill: async () => { fulfilled++; },
  });
 }, async () => assert.fail("must not proceed")), /signed PostgREST/);
 assert.equal(fulfilled, 0);
 assert.equal(gate.claim(request("GET", get)), null);
});
test("fulfillment error fails the awaiting hold", async () => {
 const gate = makeGate();
 await assert.rejects(gate.hold("PATCH", async () => {
  void gate.claim(request("PATCH", patch))({
   fetch: async () => ({ ok: () => true }), fulfill: async () => { throw new Error("delivery failed"); },
  });
 }, async () => {}), /delivery failed/);
});
test("action failure clears unclaimed hold; during failure releases a claimed route", async () => {
 const gate = makeGate();
 await assert.rejects(gate.hold("GET", async () => { throw new Error("action failed"); }, async () => {}), /action failed/);
 assert.equal(gate.claim(request("GET", get)), null);
 let fulfilled = 0;
 await assert.rejects(gate.hold("GET", async () => {
  void gate.claim(request("GET", get))({
   fetch: async () => ({ ok: () => true }), fulfill: async () => { fulfilled++; },
  });
 }, async () => { throw new Error("during failed"); }), /during failed/);
 assert.equal(fulfilled, 1);
});
test("capture timeout fails and clears an unclaimed hold", async () => {
 const gate = makeGate(5);
 await assert.rejects(gate.hold("GET", async () => {}, async () => assert.fail("must not proceed")), /Timed out holding GET/);
 assert.equal(gate.claim(request("GET", get)), null);
});
