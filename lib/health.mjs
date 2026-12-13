// Computes the status shown on the service monitor.
export const STALE_MS = 30_000;

export function computeStatus({ worker, now }) {
  if (!worker) return "unknown";
  if (worker.error) return "down";
  return "healthy";
}
