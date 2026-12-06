// Research-only arithmetic/intent normalization, not an authority check,
// database writer, idempotency ledger, or mounted application module.
// Caller supplies explicit recipient order; remainder assignment is a proposed
// policy that must be reviewed before the authoritative implementation.
const MAX_BIGINT = 9223372036854775807n;
const MAX_RECIPIENTS = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function positiveAmount(value) {
  if (typeof value !== "string" || !/^[1-9][0-9]{0,18}$/.test(value)) {
    throw new TypeError("XP amount must be a positive canonical decimal string");
  }
  const n = BigInt(value);
  if (n > MAX_BIGINT) throw new RangeError("XP amount exceeds bigint");
  return n;
}

export function planXpReward({ operation, distribution, amount, recipientIds }) {
  if (operation !== "award" && operation !== "remove") throw new TypeError("Invalid XP operation");
  if (distribution !== "each" && distribution !== "split") throw new TypeError("Invalid XP distribution");
  if (!Array.isArray(recipientIds) || recipientIds.length === 0 || recipientIds.length > MAX_RECIPIENTS) {
    throw new RangeError("Select between one and 100 recipients");
  }
  const ids = Array.from(recipientIds, id => {
    if (typeof id !== "string" || !UUID.test(id)) throw new TypeError("Invalid character ID");
    return id.toLowerCase();
  });
  if (new Set(ids).size !== ids.length) throw new TypeError("Duplicate character recipient");
  const n = positiveAmount(amount);
  const count = BigInt(ids.length);
  if (distribution === "split" && n < count) {
    throw new RangeError("Split pool must give at least one XP to each selected recipient");
  }
  const total = distribution === "each" ? n * count : n;
  if (total > MAX_BIGINT) throw new RangeError("Aggregate XP exceeds bigint");
  const sign = operation === "award" ? 1n : -1n;
  const quotient = distribution === "split" ? n / count : n;
  const remainder = distribution === "split" ? n % count : 0n;
  return {
    operation, distribution, amount: n.toString(),
    requestedTotalDelta: (total * sign).toString(),
    allocations: ids.map((characterId, index) => ({
      characterId,
      requestedDelta: ((quotient + (BigInt(index) < remainder ? 1n : 0n)) * sign).toString(),
    })),
  };
}
