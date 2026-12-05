/**
 * Small GET cache for the API client.
 *
 * - Identical GET requests that are already in flight share one network call.
 * - A finished GET is reused for a short time (TTL), so moving between screens does not refetch
 *   the same list again.
 * - Any write (POST, PUT, PATCH, DELETE), a session change or an explicit refetch clears everything,
 *   so data is never older than the last change this browser made.
 *
 * Each caller receives its own copy of the JSON, so one screen cannot change another's data.
 */
const TTL_MS = 15_000;

const entries = new Map(); // key -> { promise, settledAt }

const clone = (value) => (value === undefined || value === null ? value : structuredClone(value));

export function clearRequestCache() {
  entries.clear();
}

export async function cachedRequest(key, load) {
  const now = Date.now();
  const hit = entries.get(key);
  if (hit && (hit.settledAt === null || now - hit.settledAt < TTL_MS)) {
    return clone(await hit.promise);
  }

  const entry = { promise: null, settledAt: null };
  entry.promise = load().then(
    (value) => {
      entry.settledAt = Date.now();
      return value;
    },
    (error) => {
      if (entries.get(key) === entry) entries.delete(key);
      throw error;
    }
  );
  entries.set(key, entry);
  return clone(await entry.promise);
}
