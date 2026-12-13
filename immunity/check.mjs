// Deploy gate: every learned rule is enforced on its whole scope. Any violation exits 1 → Vercel build fails.
import { rules } from "./registry.mjs"; import { CHECKS, load } from "./engine.mjs";
import fs from "node:fs";
const root = process.cwd(); const all = rules(root); let bad = 0; const report = [];
for (const r of all) {
  for (const t of r.scope) {
    const res = CHECKS[r.check](await load(root, t.module, t.export), t);
    const ok = res.violations === 0 && res.happyPathOk;
    if (!ok) bad++;
    report.push({ rule: r.id, target: `${t.module}#${t.export}`, origin: t.origin, ok, ...res });
    console.log(`${ok ? "PASS" : "FAIL"} ${r.id} ${t.module}#${t.export}` + (res.happyPathOk ? "" : " (happy path broken)") +
      res.mutations.filter(m => m.violation).map(m => `\n     ✗ ${m.mutation} → "${m.output}"`).join(""));
  }
  for (const x of r.exceptions ?? []) {
    const out = (await load(root, x.module, x.export))(x.control.input);
    const ok = out === x.control.expected; if (!ok) bad++;
    report.push({ rule: r.id, target: `${x.module}#${x.export}`, exception: true, ok, output: out, expected: x.control.expected });
    console.log(`${ok ? "PASS" : "FAIL"} ${r.id} exception preserved ${x.module}#${x.export} → "${out}"`);
  }
}
if (!all.length) console.log("No learned rules yet.");
fs.mkdirSync("immunity/results", { recursive: true });
fs.writeFileSync("immunity/results/gate.json", JSON.stringify({ at: new Date().toISOString(), rules: all.length, failures: bad, report }, null, 2));
if (bad) { console.error(`\nNeverTwice gate: ${bad} violation(s). Deployment blocked.`); process.exit(1); }
