// Freezes learned detection logic BEFORE any held-out bug exists: hashes rules + engine, records git commit.
import fs from "node:fs"; import crypto from "node:crypto"; import { spawnSync } from "node:child_process";
const h = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const files = ["immunity/engine.mjs", ...fs.readdirSync("immunity/rules").filter(f => f.endsWith(".json")).map(f => `immunity/rules/${f}`)];
const git = (...a) => spawnSync("git", a, { encoding: "utf8" }).stdout.trim();
const dirty = git("status", "--porcelain", "--", ...files);
if (dirty) { console.error("Commit the rules and engine before freezing:\n" + dirty); process.exit(1); }
const rules = files.filter(f => f.endsWith(".json")).map(f => { const r = JSON.parse(fs.readFileSync(f, "utf8")); return { id: r.id, version: r.version }; });
const out = { frozenAt: new Date().toISOString(), commit: git("rev-parse", "HEAD") || "unavailable", rules,
  holdoutPresentAtFreeze: fs.existsSync("challenge/holdout"), hashes: Object.fromEntries(files.map(f => [f, h(f)])) };
fs.writeFileSync("immunity/frozen.json", JSON.stringify(out, null, 2));
console.log(`Frozen ${rules.map(r => `${r.id} v${r.version}`).join(", ")} at commit ${out.commit.slice(0, 12)} · held-out present: ${out.holdoutPresentAtFreeze}`);
