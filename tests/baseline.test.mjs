import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStatus } from "../lib/health.mjs";

const now = 1_700_000_000_000;
test("fresh heartbeat is healthy", () => {
  assert.equal(computeStatus({ worker: { lastHeartbeat: now - 1000 }, now }), "healthy");
});
test("worker error is down", () => {
  assert.equal(computeStatus({ worker: { error: "boom" }, now }), "down");
});
