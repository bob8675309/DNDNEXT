import assert from "node:assert/strict";

// Single context-route owner. Only a matching request can claim a hold;
// unrelated local traffic continues through the existing allowlist.
export function createHeldResponseGate({ localUrl, character, timeoutMs = 15000 }) {
 let active;
 function claim(request) {
  const hold = active;
  if (!hold || hold.claimed || request.method() !== hold.method) return null;
  const url = new URL(request.url());
  if (url.origin !== localUrl || url.pathname !== "/rest/v1/character_permissions" ||
      url.searchParams.get("character_id") !== "eq." + character) return null;
  const matches = hold.method === "GET"
   ? url.searchParams.get("order")?.startsWith("created_at") === true
   : ["can_edit", "can_inventory", "can_convert"].every(flag => url.searchParams.has(flag));
  if (!matches) return null;
  hold.claimed = true;
  return async route => {
   try {
    const response = await route.fetch();
    assert.ok(response.ok(), "Delayed response must come from signed PostgREST");
    hold.captured.resolve({});
    await hold.release.promise;
    await route.fulfill({ response });
    hold.delivered.resolve({});
   } catch (error) {
    // The awaiting hold owns the failure. Resolve both signals so errors
    // cannot become orphaned rejections or be silently treated as success.
    hold.captured.resolve({ error });
    hold.delivered.resolve({ error });
   }
  };
 }
 async function hold(method, action, during) {
  assert.ok(method === "GET" || method === "PATCH", "Unsupported held method");
  assert.equal(active, undefined, "Concurrent holds are not permitted");
  const state = { method, claimed: false, captured: Promise.withResolvers(),
    delivered: Promise.withResolvers(), release: Promise.withResolvers() };
  active = state;
  let timer;
  try {
   await action();
   const capture = await Promise.race([
    state.captured.promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Timed out holding " + method)), timeoutMs); }),
   ]);
   if (capture.error) throw capture.error;
   await during();
  } finally {
   clearTimeout(timer);
   active = undefined;
   state.release.resolve();
   if (state.claimed) {
    const delivery = await state.delivered.promise;
    if (delivery.error) throw delivery.error;
   }
  }
 }
 return { claim, hold };
}
