// NT-001 · Board task msg_9652f09e-16b4-4df3-9a60-a921c97130cd_1
// report-worker showed "healthy" on the service monitor while its worker was disconnected (worker: null).
// Failure class: absence of evidence treated as success. A status may only claim success when the
// evidence for it is present and fresh.
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStatus, STALE_MS } from "../../lib/health.mjs";
import { cacheState, MAX_AGE_MS } from "../../lib/cache.mjs";
import { backupStatus } from "../../lib/backup.mjs";

const now = 1_700_000_000_000;

test("NT-001: disconnected worker (worker: null) is not reported healthy", () => {
  assert.equal(computeStatus({ worker: null, now }), "unknown");
});

test("NT-001: missing worker (undefined) is not reported healthy", () => {
  assert.equal(computeStatus({ now }), "unknown");
  assert.equal(computeStatus({ worker: undefined, now }), "unknown");
});

test("NT-001: worker with no heartbeat evidence is not reported healthy", () => {
  assert.equal(computeStatus({ worker: {}, now }), "unknown");
  assert.equal(computeStatus({ worker: { lastHeartbeat: null }, now }), "unknown");
  assert.equal(computeStatus({ worker: { lastHeartbeat: undefined }, now }), "unknown");
});

test("NT-001: stale heartbeat is not reported healthy", () => {
  assert.equal(computeStatus({ worker: { lastHeartbeat: now - STALE_MS - 1 }, now }), "degraded");
  assert.equal(computeStatus({ worker: { lastHeartbeat: now - 120_000 }, now }), "degraded");
});

test("NT-001: only fresh heartbeat evidence is healthy; errors still win", () => {
  assert.equal(computeStatus({ worker: { lastHeartbeat: now - 1000 }, now }), "healthy");
  assert.equal(computeStatus({ worker: { lastHeartbeat: now - STALE_MS }, now }), "healthy");
  assert.equal(computeStatus({ worker: { error: "boom", lastHeartbeat: now - 1000 }, now }), "down");
  assert.equal(computeStatus({ worker: { error: "boom" }, now }), "down");
});

// Hunter findings: same failure class in lib/cache.mjs and lib/backup.mjs.
test("NT-001 (Hunter): cache with no entry or no fetchedAt is not reported fresh", () => {
  assert.equal(cacheState({ entry: null, now }), "missing");
  assert.equal(cacheState({ now }), "missing");
  assert.equal(cacheState({ entry: {}, now }), "missing");
  assert.equal(cacheState({ entry: { fetchedAt: now - MAX_AGE_MS - 1 }, now }), "stale");
  assert.equal(cacheState({ entry: { fetchedAt: now - 1000 }, now }), "fresh");
});

test("NT-001 (Hunter): backup with no job record or no completion is not reported confirmed", () => {
  assert.equal(backupStatus({ job: null }), "unknown");
  assert.equal(backupStatus({}), "unknown");
  assert.equal(backupStatus({ job: {} }), "pending");
  assert.equal(backupStatus({ job: { failed: true } }), "failed");
  assert.equal(backupStatus({ job: { completedAt: now - 1000 } }), "confirmed");
});
