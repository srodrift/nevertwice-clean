// Synthetic data only.
export function fleet(now: number) {
  return [
    { name: "ingest-worker", worker: { lastHeartbeat: now - 2_000 } },
    { name: "billing-worker", worker: { error: "ECONNREFUSED" } },
    { name: "report-worker", worker: null },                              // disconnected
    { name: "notify-worker", worker: { lastHeartbeat: now - 120_000 } },  // silent for 2 min
  ];
}
