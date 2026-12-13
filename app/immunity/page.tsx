import fs from "node:fs";
import path from "node:path";
export const dynamic = "force-static";

const read = (p: string) => { try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), p), "utf8")); } catch { return null; } };
const Badge = ({ ok, yes, no }: { ok: boolean; yes: string; no: string }) => <span className={`badge ${ok ? "ok" : "fail"}`}>{ok ? yes : no}</span>;

export default function Report() {
  const dir = path.join(process.cwd(), "immunity/rules");
  const rules = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => read(`immunity/rules/${f}`)) : [];
  const gate = read("immunity/results/gate.json"), hunt = read("immunity/results/hunter.json"), ch = read("immunity/results/challenge.json");
  return (<>
    <h1>Holiday Readiness Report</h1>
    <p className="dim">Every verified incident becomes a versioned rule, enforced on every build. This page is generated at build time from real test runs.</p>

    <h2>Immunity rules</h2>
    {rules.length === 0 && <div className="card dim">No learned rules yet. Report an incident on Vercel Board to start the factory.</div>}
    {rules.map((r: any) => (
      <div className="card" key={r.id}>
        <div className="row"><b>{r.id} v{r.version} · {r.title}</b><span className="dim">{r.failureClass}</span></div>
        <p style={{ margin: "8px 0 4px" }}>{r.rule}</p>
        <div className="dim" style={{ marginBottom: 10 }}>Incident: {r.incident}</div>
        {r.scope.map((t: any) => {
          const g = gate?.report?.find((x: any) => !x.exception && x.target === `${t.module}#${t.export}`);
          return <div className="row" key={t.module}><span><code>{t.module}</code> <span className="dim">· {t.origin}</span></span>
            {g ? <Badge ok={g.ok} yes="protected" no="violated" /> : <span className="dim">not run</span>}</div>;
        })}
        {(r.exceptions ?? []).map((x: any) => {
          const g = gate?.report?.find((y: any) => y.exception && y.target === `${x.module}#${x.export}`);
          return <div className="row" key={x.module}><span><code>{x.module}</code> <span className="dim">· exception: {x.reason}</span></span>
            {g ? <Badge ok={g.ok} yes="preserved" no="broken" /> : <span className="dim">not run</span>}</div>;
        })}
      </div>
    ))}

    <h2>Hunter · same failure class, elsewhere</h2>
    {!hunt ? <div className="card dim">Hunter has not run.</div> : (
      <div className="card">
        <div className="dim" style={{ marginBottom: 6 }}>Scanned {hunt.scanned.length} exported functions for “{hunt.failureClass}”. Each finding is confirmed by executing the function with its evidence removed.</div>
        {hunt.scanned.map((s: any) => (
          <div className="row" key={s.module + s.export}><span><code>{s.module}</code> <span className="dim">#{s.export}</span></span>
            {s.confirmed ? <span className="badge fail">returns “{s.defaultOutcome}” without evidence</span>
              : <span className="badge ok">{s.candidate ? "cleared" : "not applicable"}</span>}</div>
        ))}
      </div>
    )}

    <h2>Immunity challenge · held-out failure</h2>
    {!ch || ch.status !== "ran" ? <div className="card dim">No held-out failure introduced yet. Freeze the rules first, then introduce one.</div> : (<>
      <div className="card">
        <div className="row"><span className="dim">Rules frozen</span><span>{ch.frozen?.rules?.map((r: any) => `${r.id} v${r.version}`).join(", ")} at <code>{String(ch.frozen?.commit).slice(0, 12)}</code></span></div>
        <div className="row"><span className="dim">Held-out failure present at freeze</span><span>{ch.frozen?.holdoutPresentAtFreeze ? "yes" : "no"}</span></div>
        <div className="row"><span className="dim">Detection logic changed since freeze</span><Badge ok={ch.rulesUnchangedSinceFreeze} yes="unchanged" no="modified" /></div>
        <div className="row"><span className="dim">Held-out module</span><span><code>{ch.holdout?.module}</code> {ch.holdout?.description}</span></div>
      </div>
      <div className="vs" style={{ marginTop: 14 }}>
        <div className="card"><div className="dim">Original test suite · {ch.originalSuite.pass} passing</div>
          <div className="big" style={{ margin: "10px 0" }}><Badge ok={ch.originalSuite.caught} yes="caught" no="missed" /></div>
          <div className="dim">{ch.originalSuite.exercisesHoldout ? "Suite exercises this module." : "No existing test touches this module."}</div></div>
        <div className="card"><div className="dim">Frozen NeverTwice rules</div>
          <div className="big" style={{ margin: "10px 0" }}><Badge ok={ch.neverTwice.detected} yes="detected" no="missed" /></div>
          {ch.neverTwice.details.flatMap((d: any) => d.mutations.filter((m: any) => m.violation)).map((m: any) =>
            <div className="dim" key={m.mutation}>✗ {m.mutation} → “{m.output}”</div>)}</div>
      </div>
      <h2>Negative control</h2>
      <div className="card">
        <div className="row"><span>Correctly written version of the held-out module</span><Badge ok={!ch.negativeControl.falsePositive} yes="no false positive" no="false positive" /></div>
        <div className="row"><span>Theme fallback to system default</span>{(() => { const e = gate?.report?.find((x: any) => x.exception); return e ? <Badge ok={e.ok} yes={`unchanged · “${e.output}”`} no="changed" /> : <span className="dim">not run</span>; })()}</div>
      </div>
    </>)}
  </>);
}
