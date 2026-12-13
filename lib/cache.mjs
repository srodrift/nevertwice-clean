export const MAX_AGE_MS = 60_000;
// Is cached data fresh enough to serve?
export function cacheState({ entry, now }) {
  if (!entry?.fetchedAt) return "missing";
  if (now - entry.fetchedAt > MAX_AGE_MS) return "stale";
  return "fresh";
}
