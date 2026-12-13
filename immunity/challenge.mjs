// Immunity Challenge: held-out failure vs. (a) the original test suite and (b) the FROZEN learned rules.
// Reports real outcomes only. Never fails the build.
import { spawnSync } from "node:child_process"; import fs from "node:fs"; import crypto from "node:crypto";
import { rules } from "./registry.mjs"; import { CHECKS, load } from "./engine.mjs";
const root = process.cwd(); const write = (o) => { fs.mkdirSync("immunity/results", { recursive: true }); fs.writeFileSync("immunity/results/challenge.json", JSON.stringify(o, null, 2)); };
if (!fs.existsSync("challenge/holdout/contract.json")) { write({ status: "not-introduced" }); console.log("Immunity Challenge: no held-out failure introduced yet."); process.exit(0); }
const frozen = fs.existsSync("immunity/frozen.json") ? JSON.parse(fs.readFileSync("immunity/frozen.json", "utf8")) : null;
const h = (p) => fs.existsSync(p) ? crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex") : null;
const unchanged = !!frozen && Object.entries(frozen.hashes).every(([f, x]) => h(f) === x);
const contract = JSON.parse(fs.readFileSync("challenge/holdout/contract.json", "utf8"));

const suite = spawnSync(process.execPath, ["--test", "tests/**/*.test.mjs"], { encoding: "utf8" });
const pass = +(/# pass (\d+)/.exec(suite.stdout)?.[1] ?? 0), fail = +(/# fail (\d+)/.exec(suite.stdout)?.[1] ?? 0);
const touches = fs.readdirSync("tests", { recursive: true }).filter(f => String(f).endsWith(".mjs"))
  .some(f => fs.readFileSync(`tests/${f}`, "utf8").includes("challenge/holdout"));

const learned = rules(root);
const run = async (file) => { const fn = await load(root, file, contract.export); return learned.map(r => ({ rule: `${r.id} v${r.version}`, ...CHECKS[r.check](fn, contract) })); };
const onBug = await run(contract.module);
const onCorrect = await run(contract.control);
const r = {
  status: "ran", at: new Date().toISOString(),
  frozen: frozen ? { commit: frozen.commit, frozenAt: frozen.frozenAt, rules: frozen.rules, holdoutPresentAtFreeze: frozen.holdoutPresentAtFreeze } : null,
  rulesUnchangedSinceFreeze: unchanged,
  holdout: { module: contract.module, description: contract.description },
  originalSuite: { pass, fail, exercisesHoldout: touches, caught: touches && fail > 0 },
  neverTwice: { detected: onBug.some(x => x.violations > 0), details: onBug },
  negativeControl: { falsePositive: onCorrect.some(x => x.violations > 0 || !x.happyPathOk), details: onCorrect },
};
write(r);
console.log(`Immunity Challenge · frozen at ${frozen?.commit?.slice(0, 12) ?? "NOT FROZEN"} · rules unchanged: ${unchanged}`);
console.log(`  original suite (${pass} pass / ${fail} fail): ${r.originalSuite.caught ? "CAUGHT" : "MISSED"}`);
console.log(`  frozen rules: ${r.neverTwice.detected ? "DETECTED" : "MISSED"}` + onBug.flatMap(d => d.mutations.filter(m => m.violation)).map(m => `\n     ✗ ${m.mutation} → "${m.output}"`).join(""));
console.log(`  negative control (correct module): ${r.negativeControl.falsePositive ? "FALSE POSITIVE" : "no false positive"}`);
