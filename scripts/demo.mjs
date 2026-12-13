// demo:seed      → seeded starting state (buggy lib, no learned rules)
// demo:reference → reference repairs + NT-001 rule + regression test (fallback if Droids stall)
// demo:holdout   → introduce the held-out failure (run ONLY after `npm run freeze`)
// demo:break     → reintroduce the original health bug (build gate must fail)
import fs from "node:fs"; import path from "node:path";
// Held-out bug and reference solutions live OUTSIDE the repo (agents can't see them).
// Default vault: ../nevertwice-vault next to the repo. Override with NT_VAULT=/path.
const V = process.env.NT_VAULT || path.resolve("..", "nevertwice-vault");
if (!fs.existsSync(V)) { console.error(`Vault not found at ${V}. Set NT_VAULT.`); process.exit(1); }
const cp = (a, b) => { fs.mkdirSync(b.split("/").slice(0, -1).join("/"), { recursive: true }); fs.copyFileSync(a, b); };
const mode = process.argv[2];
if (mode === "seed") {
  for (const f of ["health", "cache", "backup"]) cp(`demo/seed/${f}.mjs`, `lib/${f}.mjs`);
  for (const p of ["immunity/rules/NT-001.json", "tests/regressions/NT-001-disconnected-worker.test.mjs", "immunity/frozen.json", "challenge"]) fs.rmSync(p, { recursive: true, force: true });
} else if (mode === "reference") {
  for (const f of ["health", "cache", "backup"]) cp(`${V}/reference/lib/${f}.mjs`, `lib/${f}.mjs`);
  cp(`${V}/reference/rules/NT-001.json`, "immunity/rules/NT-001.json");
  cp(`${V}/reference/tests/NT-001-disconnected-worker.test.mjs`, "tests/regressions/NT-001-disconnected-worker.test.mjs");
} else if (mode === "holdout") {
  if (!fs.existsSync("immunity/frozen.json")) { console.error("Run `npm run freeze` first."); process.exit(1); }
  for (const f of fs.readdirSync(`${V}/holdout`)) cp(`${V}/holdout/${f}`, `challenge/holdout/${f}`);
} else if (mode === "break") cp("demo/seed/health.mjs", "lib/health.mjs");
else { console.error("usage: seed | reference | holdout | break"); process.exit(1); }
console.log(`demo:${mode} applied`);
