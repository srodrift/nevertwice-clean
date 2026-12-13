// NT-001 · Board task msg_9652f09e-16b4-4df3-9a60-a921c97130cd_1
// report-worker showed "healthy" on the service monitor while its worker was disconnected (worker: null).
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStatus } from "../../lib/health.mjs";

const now = 1_700_000_000_000;

test("NT-001: disconnected worker (worker: null) is not reported healthy", () => {
  assert.equal(computeStatus({ worker: null, now }), "unknown");
});
