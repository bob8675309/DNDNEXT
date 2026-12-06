// Disposable player Story candidate only. The server is the sole intent authority.
// Never retry another user's request, mint a nonce, read the reservation table,
// or infer a successful write from a matching character row.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uncertain = () => ({ data: null, error: { message: "Character creation could not be confirmed. Keep this draft and retry the same request while signed in to the original account." } });
const changed = () => ({ data: null, error: { code: "42501", message: "Your sign-in changed during character creation. Return to the original account before retrying." } });
const timeout = Symbol("timeout");

async function bounded(work, ms, abort) {
  let timer;
  try {
    return await Promise.race([
      Promise.resolve().then(work),
      new Promise(resolve => { timer = setTimeout(() => resolve(timeout), ms); }),
    ]);
  } finally {
    clearTimeout(timer);
    abort?.();
  }
}

// send must be the original Story RPC, with an explicit signed bearer and
// AbortSignal. Snapshot the entire wire request once, never recompute draft
// choices after an ambiguous acknowledgement. No tokens or Story are logged.
export async function acknowledgeC33ForgeCreation({ auth, send, args, timeoutMs = 12000 }) {
  if (!uuid.test(args?.p_payload?.creation_request_id || "")) {
    return { data: null, error: { code: "22023", message: "A valid creation request ID is required before submitting this character." } };
  }
  const serialized = JSON.stringify(args);
  let actorId;
  let invalidated = false;
  let pending;
  const { data: { subscription } } = auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" || (actorId && session?.user?.id !== actorId)) {
      invalidated = true;
      pending?.abort();
    }
  });
  try {
    const session = async () => {
      const result = await bounded(() => auth.getSession(), timeoutMs);
      if (result === timeout || result?.error) return null;
      return result?.data?.session || null;
    };
    const initial = await session();
    if (!initial?.user?.id || !initial?.access_token || invalidated) return changed();
    actorId = initial.user.id;
    for (let attempt = 0; attempt < 2; attempt++) {
      const current = attempt === 0 ? initial : await session();
      if (invalidated || current?.user?.id !== actorId || !current?.access_token) return changed();
      pending = new AbortController();
      const controller = pending;
      const result = await bounded(() => {
        if (invalidated) return changed();
        return send(JSON.parse(serialized), current.access_token, controller.signal);
      }, timeoutMs, () => controller.abort());
      pending = undefined;
      if (invalidated) return changed();
      // A transport failure (status 0) or timeout is ambiguous, not a rejection.
      // Only these permit one exact replay; server errors are returned intact.
      if (result === timeout || result?.status === 0) continue;
      const confirmed = await session();
      if (invalidated || confirmed?.user?.id !== actorId || !confirmed?.access_token) return changed();
      if (result?.error) return result;
      if (typeof result?.data === "string" && uuid.test(result.data)) return result;
      return uncertain();
    }
    return uncertain();
  } finally {
    pending?.abort();
    subscription.unsubscribe();
  }
}
