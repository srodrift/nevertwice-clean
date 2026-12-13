import path from "node:path";
import { pathToFileURL } from "node:url";

const clone = (o) => structuredClone(o);
function setPath(obj, p, val, remove = false) {
  const keys = p.split("."); const out = clone(obj); let cur = out;
  for (let i = 0; i < keys.length - 1; i++) { if (cur[keys[i]] == null || typeof cur[keys[i]] !== "object") return out; cur = cur[keys[i]]; }
  const k = keys.at(-1); if (remove) delete cur[k]; else cur[k] = val; return out;
}

export async function load(root, mod, exp) {
  const m = await import(pathToFileURL(path.join(root, mod)).href + `?t=${Date.now()}`);
  return m[exp];
}

/** "absence-not-success": remove / null / stale each evidence field; a positive result is a violation. */
export function absenceNotSuccess(fn, target) {
  const results = [];
  const control = fn(clone(target.valid));
  const happyPathOk = target.positive.includes(control);
  for (const f of target.evidence) {
    const muts = [[`${f} removed`, setPath(target.valid, f, undefined, true)], [`${f} null`, setPath(target.valid, f, null)]];
    if (target.stale?.[f] !== undefined) muts.push([`${f} stale`, setPath(target.valid, f, target.stale[f])]);
    for (const [label, input] of muts) {
      let out; try { out = fn(input); } catch (e) { out = `threw: ${e.message}`; }
      results.push({ mutation: label, output: out, violation: target.positive.includes(out) });
    }
  }
  return { happyPathOk, happyPathOutput: control, mutations: results, violations: results.filter(r => r.violation).length };
}

export const CHECKS = { "absence-not-success": absenceNotSuccess };
