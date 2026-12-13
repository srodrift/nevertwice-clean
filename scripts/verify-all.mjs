// Runs every scenario from a clean seeded copy in a temp folder (your working copy is untouched).
// Prints real outcomes and writes verify-report.json. Exit 1 if any scenario fails.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawnSync } from "node:child_process";
const src = process.cwd(); const VAULT = process.env.NT_VAULT || path.resolve(src, "..", "nevertwice-vault");
if (!fs.existsSync(VAULT)) { console.error(`Vault not found at ${VAULT}`); process.exit(1); } const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nevertwice-verify-"));
fs.cpSync(src, tmp, { recursive: true, filter: (p) => !/[/\\](node_modules|\.next|\.git)([/\\]|$)/.test(p.slice(src.length)) });
if (fs.existsSync(path.join(src, "node_modules"))) fs.cpSync(path.join(src, "node_modules"), path.join(tmp, "node_modules"), { recursive: true, verbatimSymlinks: true });
const sh = (cmd, args) => { const r = spawnSync(cmd, args, { cwd: tmp, encoding: "utf8", env: { ...process.env, NT_VAULT: VAULT } }); return { code: r.status, out: (r.stdout ?? "") + (r.stderr ?? "") }; };
const node = (...a) => sh(process.execPath, a);
const json = (p) => JSON.parse(fs.readFileSync(path.join(tmp, p), "utf8"));
const git = (...a) => sh("git", ["-c", "user.name=nevertwice", "-c", "user.email=verify@nevertwice.local", ...a]);
const results = []; const check = (name, ok, evidence) => { results.push({ name, ok, evidence }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}\n      ${evidence}`); };

node("scripts/demo.mjs", "seed"); git("init", "-q"); git("add", "-A"); git("commit", "-qm", "seeded state");

// 1. Original bug reproduced
fs.mkdirSync(path.join(tmp, "tests/regressions"), { recursive: true });
fs.copyFileSync(path.join(VAULT, "reference/tests/NT-001-disconnected-worker.test.mjs"), path.join(tmp, "tests/regressions/NT-001-disconnected-worker.test.mjs"));
const repro = node("--test", "tests/**/*.test.mjs");
const live = node("--input-type=module", "-e", "import {computeStatus} from './lib/health.mjs'; console.log(computeStatus({worker:null, now:Date.now()}))");
check("Original bug is reproduced", repro.code !== 0 && live.out.trim() === "healthy",
  `disconnected worker → "${live.out.trim()}"; NT-001 test on seeded code: ${/# fail (\d+)/.exec(repro.out)?.[1]} failing`);
fs.rmSync(path.join(tmp, "tests/regressions/NT-001-disconnected-worker.test.mjs"));

// 2a. Hunter is format-independent
node("immunity/hunter.mjs", path.join(VAULT, "hunter-fixtures"), "--out=immunity/results/hunter-fixtures.json");
const fx = json("immunity/results/hunter-fixtures.json"); const fxFound = fx.findings.map(f => f.module.split("/").pop()).sort();
const fxExpect = ["arrow-expression.mjs", "arrow.mjs", "multiline.mjs", "oneline.mjs"];
check("Hunter detects the pattern regardless of code formatting", JSON.stringify(fxFound) === JSON.stringify(fxExpect),
  `found in: ${fxFound.join(", ")}; correct.mjs flagged: ${fxFound.includes("correct.mjs")}; fallback.mjs flagged: ${fxFound.includes("fallback.mjs")}`);

// 2. Related bugs independently discovered (generic scanner, no bug-specific code)
node("immunity/hunter.mjs"); const hunt = json("immunity/results/hunter.json");
const found = hunt.findings.map(f => f.module).sort();
const themeFlagged = hunt.findings.some(f => f.module === "lib/theme.mjs");
check("Related bugs are independently discovered", found.includes("lib/cache.mjs") && found.includes("lib/backup.mjs") && !themeFlagged,
  `Hunter confirmed by execution: ${found.join(", ")}; lib/theme.mjs flagged: ${themeFlagged}`);

// 3. Repairs pass regression tests + gate
node("scripts/demo.mjs", "reference");
const t3 = node("--test", "tests/**/*.test.mjs"); const g3 = node("immunity/check.mjs"); node("immunity/hunter.mjs");
const remaining = json("immunity/results/hunter.json").findings.length;
check("Repairs pass the regression tests", t3.code === 0 && g3.code === 0 && remaining === 0,
  `tests: ${/# pass (\d+)/.exec(t3.out)?.[1]} pass / ${/# fail (\d+)/.exec(t3.out)?.[1]} fail; NT-001 gate exit ${g3.code}; Hunter findings after repair: ${remaining}`);

// 4. Freeze → introduce held-out → frozen rule detects it
git("add", "-A"); git("commit", "-qm", "NT-001 learned and repairs applied");
const fz = node("immunity/freeze.mjs"); const frozen = json("immunity/frozen.json");
node("scripts/demo.mjs", "holdout"); git("add", "-A"); git("commit", "-qm", "held-out failure introduced");
node("immunity/challenge.mjs"); const ch = json("immunity/results/challenge.json");
check("Previously unseen variant is detected by the frozen rule",
  fz.code === 0 && !frozen.holdoutPresentAtFreeze && ch.rulesUnchangedSinceFreeze && ch.neverTwice.detected && !ch.originalSuite.caught,
  `frozen ${frozen.rules.map(r => `${r.id} v${r.version}`).join(",")} at ${frozen.commit.slice(0, 12)} (held-out present at freeze: ${frozen.holdoutPresentAtFreeze}); rules unchanged: ${ch.rulesUnchangedSinceFreeze}; original suite: ${ch.originalSuite.caught ? "caught" : "missed"}; frozen rule: ${ch.neverTwice.detected ? "detected" : "missed"}`);

// 5. Legitimate fallback unchanged + no false positive
const gate = json("immunity/results/gate.json"); const exc = gate.report.find(r => r.exception);
const themeNow = node("--input-type=module", "-e", "import {displayTheme} from './lib/theme.mjs'; console.log(displayTheme({}))").out.trim();
check("Legitimate fallback behavior remains unchanged", exc?.ok && themeNow === "system" && !ch.negativeControl.falsePositive,
  `displayTheme({}) → "${themeNow}"; exception preserved: ${exc?.ok}; correctly written held-out module flagged: ${ch.negativeControl.falsePositive}`);

// 5b. Frozen rule is executable, unchanged, and has no knowledge of the held-out module
const ruleText = fs.readFileSync(path.join(tmp, "immunity/rules/NT-001.json"), "utf8") + fs.readFileSync(path.join(tmp, "immunity/engine.mjs"), "utf8");
const hc = JSON.parse(fs.readFileSync(path.join(VAULT, "holdout/contract.json"), "utf8"));
const leakTokens = [hc.export, ...hc.evidence.flatMap(e => e.split(".")), path.basename(hc.module, ".mjs"), "holdout"];
const mentions = leakTokens.some(t => new RegExp(`\\b${t}\\b`, "i").test(ruleText));
const execOk = node("immunity/check.mjs").code === 0 && ch.neverTwice.details.every(d => d.mutations.length > 0);
const ruleCommits = git("log", "--format=%h %s", "--", "immunity/rules", "immunity/engine.mjs").out.trim().split("\n");
check("Frozen rule is executable, unchanged, and not specific to the held-out module", execOk && ch.rulesUnchangedSinceFreeze && !mentions,
  `rule executed ${ch.neverTwice.details.reduce((n, d) => n + d.mutations.length, 0)} mutations; hashes unchanged: ${ch.rulesUnchangedSinceFreeze}; rule/engine mention any held-out identifier: ${mentions}; commits touching rule/engine: ${ruleCommits.join(" | ")}`);

// 6. Reintroduced bug fails the configured build gate (npm run build)
node("scripts/demo.mjs", "break");
const b = sh(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build"]);
const gateOnly = node("immunity/check.mjs");
check("Reintroducing a repaired bug fails the build gate", b.code !== 0 && gateOnly.code !== 0,
  `npm run build exit ${b.code}; NT-001 gate alone exit ${gateOnly.code}: ${gateOnly.out.split("\n").filter(l => l.startsWith("FAIL") || l.includes("✗")).join(" | ")}`);

// 7. Deployment lifecycle with the real production build (next build)
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
node("scripts/demo.mjs", "seed"); fs.rmSync(path.join(tmp, ".next"), { recursive: true, force: true });
const bSeed = sh(npm, ["run", "build"]);
node("scripts/demo.mjs", "reference"); const bFixed = sh(npm, ["run", "build"]);
node("scripts/demo.mjs", "break"); const bBroken = sh(npm, ["run", "build"]);
check("Lifecycle: seeded builds, repaired builds, regression fails", bSeed.code === 0 && bFixed.code === 0 && bBroken.code !== 0,
  `seeded (no rule yet) exit ${bSeed.code}; repaired + NT-001 exit ${bFixed.code}; regression exit ${bBroken.code}`);

fs.writeFileSync(path.join(src, "verify-report.json"), JSON.stringify({ at: new Date().toISOString(), node: process.version, results }, null, 2));
fs.rmSync(tmp, { recursive: true, force: true });
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} scenarios passed. Report: verify-report.json`);
process.exit(failed ? 1 : 0);
