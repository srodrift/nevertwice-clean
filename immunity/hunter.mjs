// Hunter (local scanner). Failure class: "absence of evidence treated as success".
// Format-independent: parses each module into an AST (acorn), so one-line, multi-line, arrow and
// expression-bodied functions are handled the same way.
// 1) Static: find each exported function's DEFAULT outcome: its final unconditional `return "<literal>"`,
//    or the else-branch literal of a final conditional. Outcomes that are clearly non-success
//    (unknown, pending, stale, failed, down, error, declined, bounced, …) are ignored.
// 2) Dynamic: call the function with its evidence inputs absent / null. If it still returns that default
//    outcome, the finding is CONFIRMED by execution.
// Usage: node immunity/hunter.mjs [dir=lib] [--out=immunity/results/hunter.json]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import * as acorn from "acorn";
const args = process.argv.slice(2);
const dir = args.find(a => !a.startsWith("--")) ?? "lib";
const outFile = args.find(a => a.startsWith("--out="))?.slice(6) ?? "immunity/results/hunter.json";
const NON_SUCCESS = /^(unknown|pending|stale|failed|failure|down|error|declined|bounced|degraded|missing|none|invalid|unverified)$/i;
const NOW = 1_700_000_000_000; const root = process.cwd();

function defaultOutcome(fnNode) {
  const lit = (n) => (n?.type === "Literal" && typeof n.value === "string" ? n.value : null);
  const fromExpr = (e) => lit(e) ?? (e?.type === "ConditionalExpression" ? lit(e.alternate) : null);
  if (fnNode.body.type !== "BlockStatement") return fromExpr(fnNode.body);           // expression-bodied arrow
  const last = fnNode.body.body.at(-1);
  return last?.type === "ReturnStatement" ? fromExpr(last.argument) : null;
}
function exportedFunctions(ast) {
  const out = [];
  for (const node of ast.body) {
    if (node.type !== "ExportNamedDeclaration" || !node.declaration) continue;
    const d = node.declaration;
    if (d.type === "FunctionDeclaration") out.push({ name: d.id.name, fn: d });
    if (d.type === "VariableDeclaration") for (const v of d.declarations)
      if (/^(ArrowFunctionExpression|FunctionExpression)$/.test(v.init?.type)) out.push({ name: v.id.name, fn: v.init });
  }
  return out;
}

const files = fs.readdirSync(path.resolve(root, dir)).filter(f => f.endsWith(".mjs")).sort();
const scanned = [], findings = [];
for (const f of files) {
  const file = path.resolve(root, dir, f); const src = fs.readFileSync(file, "utf8");
  const ast = acorn.parse(src, { ecmaVersion: "latest", sourceType: "module" });
  const mod = await import(pathToFileURL(file).href + `?t=${Date.now()}`);
  for (const { name, fn } of exportedFunctions(ast)) {
    const p0 = fn.params[0];
    const params = p0?.type === "ObjectPattern" ? p0.properties.map(p => p.key?.name).filter(Boolean) : [];
    const outcome = defaultOutcome(fn);
    const candidate = !!outcome && !NON_SUCCESS.test(outcome) && params.length > 0;
    const entry = { module: path.isAbsolute(dir) ? f : `${dir}/${f}`, export: name, params, defaultOutcome: outcome, candidate };
    scanned.push(entry);
    if (!candidate) continue;
    const base = Object.fromEntries(params.filter(p => p === "now").map(p => [p, NOW]));
    const probes = [["all evidence absent", base], ...params.filter(p => p !== "now").map(p => [`${p} null`, { ...base, [p]: null }])];
    entry.runs = probes.map(([probe, input]) => { let output; try { output = mod[name](input); } catch (e) { output = `threw: ${e.message}`; } return { probe, output }; });
    entry.confirmed = entry.runs.some(r => r.output === outcome);
    if (entry.confirmed) findings.push({ module: entry.module, export: name, claims: outcome, runs: entry.runs });
  }
}
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ at: new Date().toISOString(), dir, failureClass: "absence of evidence treated as success", scanned, findings }, null, 2));
console.log(`Hunter scanned ${scanned.length} exported function(s) in ${dir}/ · candidates ${scanned.filter(s => s.candidate).length} · confirmed ${findings.length}`);
for (const s of scanned) console.log(`  ${s.confirmed ? "FOUND  " : s.candidate ? "cleared" : "skipped"} ${s.module}#${s.export}` +
  (s.confirmed ? ` → returns "${s.defaultOutcome}" with no evidence` : s.candidate ? " (absent evidence does not yield success)" : ` (default outcome: ${s.defaultOutcome ?? "none"})`));
