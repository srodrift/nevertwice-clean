"use client";
import { useMemo, useState } from "react";

const WORKER = `
const block = () => { throw new Error("Network access is disabled in the playground"); };
const KEYS = ["fetch","XMLHttpRequest","WebSocket","EventSource","importScripts","indexedDB","caches","BroadcastChannel","Worker","SharedWorker","WebTransport","navigator"];
// Remove network/storage APIs from the global scope AND every prototype up the chain.
for (let o = self; o; o = Object.getPrototypeOf(o)) {
  for (const k of KEYS) { try { Object.defineProperty(o, k, { value: block, writable: false, configurable: false }); } catch (e) {} }
}
for (const C of ["XMLHttpRequest","WebSocket","EventSource","Request","Response"]) {
  try { const P = self[C] && self[C].prototype; if (P) for (const m of Object.getOwnPropertyNames(P)) { try { Object.defineProperty(P, m, { value: block }); } catch (e) {} } } catch (e) {}
}
self.onmessage = (ev) => {
  const { engineBody, code, fnName, target } = ev.data;
  try {
    const { CHECKS } = new Function(engineBody + "\\nreturn { CHECKS };")();
    const fn = new Function('"use strict";\\n' + code + '\\nreturn ' + fnName + ';')();
    if (typeof fn !== "function") throw new Error("No function named " + fnName + ".");
    const r = CHECKS["absence-not-success"](fn, target);
    r.happyPathOutput = String(r.happyPathOutput);
    r.mutations = r.mutations.map(m => ({ ...m, output: String(m.output) }));
    self.postMessage({ result: r });
  } catch (e) { self.postMessage({ error: String(e && e.message || e) }); }
};`;

type Preset = { id: string; label: string; note: string; fn: string; code: string; contract: string; story?: { says: string; reality: string; fixId?: string } };

const PRESETS: Preset[] = [
  { id: "order-bug", story: { says: "Order #4521 · Confirmed ✓", reality: "The restaurant never received it. There is no kitchen acknowledgment at all.", fixId: "order-fix" }, label: "Order confirmation · as an AI might write it", note: "A restaurant app. Says “confirmed” unless the order was cancelled.",
    fn: "orderStatus",
    code: `function orderStatus({ order }) {
  if (order?.cancelled) return "cancelled";
  return "confirmed";
}`,
    contract: `{
  "positive": ["confirmed"],
  "valid": { "order": { "kitchenAckAt": 1700000000000 } },
  "evidence": ["order", "order.kitchenAckAt"]
}` },
  { id: "order-fix", story: { says: "Order #4521 · Pending", reality: "It only says “confirmed” once the kitchen acknowledges the order." }, label: "Order confirmation · fixed", note: "Only says “confirmed” when the kitchen acknowledged the order.",
    fn: "orderStatus",
    code: `function orderStatus({ order }) {
  if (!order) return "unknown";
  if (order.cancelled) return "cancelled";
  if (typeof order.kitchenAckAt !== "number") return "pending";
  return "confirmed";
}`,
    contract: `{
  "positive": ["confirmed"],
  "valid": { "order": { "kitchenAckAt": 1700000000000 } },
  "evidence": ["order", "order.kitchenAckAt"]
}` },
  { id: "session-bug", story: { says: "Session · Active ✓", reality: "The login expired yesterday. The app still lets the user in." }, label: "Login session · expired tokens", note: "Says “active” unless revoked, even when the session has expired.",
    fn: "sessionState",
    code: `function sessionState({ session, now }) {
  if (session?.revoked) return "revoked";
  return "active";
}`,
    contract: `{
  "positive": ["active"],
  "valid": { "session": { "expiresAt": 1700000900000 }, "now": 1700000000000 },
  "evidence": ["session", "session.expiresAt"],
  "stale": { "session.expiresAt": 1699990000000 }
}` },
  { id: "agent-bug", story: { says: "AI agent · Task completed ✓", reality: "There is no exit code and no finish time. Nothing proves the task ever ran." }, label: "AI agent · “task completed”", note: "An AI agent reports a task as completed unless it explicitly failed, even with no execution evidence.",
    fn: "taskStatus",
    code: `function taskStatus({ run }) {
  if (run?.failed) return "failed";
  return "completed";
}`,
    contract: `{
  "positive": ["completed"],
  "valid": { "run": { "exitCode": 0, "finishedAt": 1700000000000 } },
  "evidence": ["run", "run.exitCode", "run.finishedAt"]
}` },
];

export function TryIt({ engineSrc, engineHash, frozenHash }: { engineSrc: string; engineHash: string; frozenHash: string }) {
  const [p, setP] = useState(PRESETS[0]);
  const [code, setCode] = useState(PRESETS[0].code);
  const [fnName, setFnName] = useState(PRESETS[0].fn);
  const [contract, setContract] = useState(PRESETS[0].contract);
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState("");
  const match = engineHash === frozenHash;

  // The frozen engine's exact source. Only its two Node file-loading imports are stubbed (unused here),
  // and `export` keywords are removed so it can run in the browser.
  const engineBody = useMemo(() => engineSrc
    .replace('import path from "node:path";', "const path = { join: () => '' };")
    .replace('import { pathToFileURL } from "node:url";', "const pathToFileURL = () => ({ href: '' });")
    .replace(/^export /gm, ""), [engineSrc]);

  const pick = (x: Preset) => { setP(x); setCode(x.code); setFnName(x.fn); setContract(x.contract); setRes(null); setErr(""); };

  // Isolation: user code runs in a separate Web Worker (no DOM, no cookies, no localStorage),
  // with network APIs removed before it runs, and is terminated after 1 second.
  const run = () => {
    setErr(""); setRes(null);
    let target: any;
    try { target = JSON.parse(contract); } catch (e: any) { setErr("Contract is not valid JSON: " + e.message); return; }
    const worker = new Worker(URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" })));
    const timer = setTimeout(() => { worker.terminate(); setErr("Stopped after 1 second (possible infinite loop)."); }, 1000);
    worker.onmessage = (ev) => { clearTimeout(timer); worker.terminate(); ev.data.error ? setErr(ev.data.error) : setRes(ev.data.result); };
    worker.onerror = (ev) => { clearTimeout(timer); worker.terminate(); setErr(ev.message || "Your code threw an error."); };
    worker.postMessage({ engineBody, code: code.replace(/^\s*export\s+(default\s+)?/gm, ""), fnName, target });
  };
  const crashes = res ? res.mutations.filter((m: any) => String(m.output).startsWith("threw:")).length : 0;
  const blocked = res && (res.violations > 0 || !res.happyPathOk);
  const unclear = res && !blocked && crashes > 0;
  const [copied, setCopied] = useState(false);
  const firstFail = res?.mutations?.find((m: any) => m.violation);
  const incident = res && blocked ? [
    `NT-001 violation in ${fnName}(): claims "${firstFail?.output ?? res.happyPathOutput}" without evidence`,
    ``,
    `Failed check: ${firstFail ? firstFail.mutation : "valid input does not produce a success value"}`,
    `Observed: "${firstFail?.output ?? res.happyPathOutput}" · Expected: a non-success value (e.g. "unknown" or "pending")`,
    `Violations: ${res.violations} · Rule: NT-001 v1 "Absence of evidence is not success"`,
    ``,
    `Code:`, code, ``, `Contract:`, contract,
  ].join("\n") : "";
  const boardCmd = res && blocked ? `npx -y vercel@latest board tasks create nevertwice "NT-001 violation in ${fnName}(): claims success without evidence"` : "";
  const copy = async () => { try { await navigator.clipboard.writeText(boardCmd + "\n\n" + incident); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} };

  return (
    <div className="try">
      <div className="tryLeft">
        <div className="presets">{PRESETS.map(x =>
          <button key={x.id} className={x.id === p.id ? "on" : ""} onClick={() => pick(x)}>{x.label}</button>)}</div>
        {p.story && (
          <div className="story">
            <div className="screen"><span>What the app shows</span><b>{p.story.says}</b></div>
            <div className={`truth ${p.story.fixId ? "" : "good"}`}><span>What actually happened</span><p>{p.story.reality}</p></div>
          </div>
        )}
        <p className="note">{p.note}</p>
        <button className="btn primary run" onClick={run}>Run the NeverTwice check</button>
        <details className="adv">
          <summary>Advanced developer view: code and contract</summary>
          <label>Status function <input value={fnName} onChange={e => setFnName(e.target.value)} spellCheck={false} /></label>
          <textarea value={code} onChange={e => setCode(e.target.value)} spellCheck={false} rows={7} />
          <label>Contract <span>which outputs claim success · a valid input · which fields are evidence</span></label>
          <textarea value={contract} onChange={e => setContract(e.target.value)} spellCheck={false} rows={6} />
          <button className="btn run2" onClick={run}>Run frozen rule NT-001 on this code</button>
        </details>
        <p className={`fp ${match ? "ok" : "bad"}`}>Engine fingerprint <code>{engineHash.slice(0, 12)}</code> {match ? "matches the freeze record" : "does NOT match the freeze record"} · runs in an isolated worker in your browser: no network, 1-second limit</p>
      </div>
      <div className={`tryRight ${res ? (blocked ? "blocked" : unclear ? "unclear" : "passed") : ""}`}>
        {!res && !err && <div className="idle"><span className="kicker">Result</span><p>Press <b>Run the NeverTwice check</b> to test this example.</p><p className="hint">Want to test your own code? Open <b>Advanced developer view</b> under the button on the left.</p></div>}
        {err && <div className="idle"><span className="kicker">Couldn’t run</span><p className="errtxt">{err}</p></div>}
        {res && (<>
          <span className="kicker">Verdict</span>
          <div className="verdictWord small">{blocked ? "Blocked" : unclear ? "Unclear" : "Ships"}</div>
          <p className="why">{blocked
            ? (res.violations > 0 ? `Caught. It says “${res.mutations.find((m: any) => m.violation)?.output}” even when the proof is missing (${res.violations} ways). The same rule fails Vercel’s build, so this can’t deploy.` : "The valid input doesn’t produce a success value, so the contract or the code is wrong.")
            : unclear ? `No false success, but ${crashes} input${crashes === 1 ? "" : "s"} crashed. Crashing is not proof of safe behavior. Return an explicit non-success value instead.`
            : "Passes safety rule NT-001. Without proof it never claims success, so Vercel’s build gate would let it through. Nothing is deployed from this page."}</p>
          {blocked && p.story?.fixId && (
            <button className="btn primary fixbtn" onClick={() => { const f = PRESETS.find(x => x.id === p.story!.fixId)!; pick(f); setTimeout(() => document.querySelector<HTMLButtonElement>(".run")?.click(), 50); }}>
              Use the corrected version →</button>)}
          <details className="adv small" open={false}><summary>Show the {res.mutations.length} checks NeverTwice ran</summary>
          <ul>
            <li className={res.happyPathOk ? "ok" : "bad"}>valid input → “{String(res.happyPathOutput)}” {res.happyPathOk ? "(success, as expected)" : "(expected a success value)"}</li>
            {res.mutations.map((m: any) => <li key={m.mutation} className={m.violation ? "bad" : "ok"}>{m.mutation} → “{String(m.output)}” {m.violation ? "✗ claims success" : String(m.output).startsWith("threw:") ? "⚠ crashed (not verified safe)" : "✓"}</li>)}
          </ul></details>
          {blocked && (
            <div className="incident">
              <span className="kicker">Next: turn this into an incident</span>
              <p>Copy a ready-made Vercel Board task. Filing it starts the same workflow: Board → Factory Droid → PR → human merge → gate. Nothing is filed automatically.</p>
              <pre>{boardCmd}</pre>
              <button className="btn" onClick={copy}>{copied ? "Copied" : "Generate incident · copy"}</button>
            </div>
          )}
        </>)}
      </div>
    </div>
  );
}
