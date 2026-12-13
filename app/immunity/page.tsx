import { evidence } from "@/lib/evidence";
export const dynamic = "force-static";

const Seal = ({ ok, yes, no }: { ok: boolean; yes: string; no: string }) => <span className={`seal ${ok ? "ok" : "bad"}`}>{ok ? yes : no}</span>;
const short = (s?: string) => (s ? String(s).slice(0, 7) : "—");

export default function Report() {
  const { rules, gate, hunter, challenge: ch, frozen } = evidence();
  const ran = ch?.status === "ran";
  const g = (t: string, exc = false) => gate?.report?.find((x: any) => !!x.exception === exc && x.target === t);
  const exc = gate?.report?.find((x: any) => x.exception);
  const muts = ran ? ch.neverTwice.details.flatMap((d: any) => d.mutations) : [];

  return (<>
    <header className="pagehead">
      <span className="kicker">Holiday readiness report</span>
      <h1>What this codebase <em>learned</em> this Christmas.</h1>
      <p className="lede">Generated at build time from the real test suite, the deploy gate, the Hunter scan and the held-out challenge.</p>
      <div className="chips">
        <span className="chip gold">{rules.length} learned rule{rules.length === 1 ? "" : "s"}</span>
        <span className="chip">deploy gate {gate ? (gate.failures === 0 ? "passing" : `${gate.failures} violation(s)`) : "not run"}</span>
        {frozen && <span className="chip">frozen at {short(frozen.commit)}</span>}
      </div>
    </header>

    {ran && (
      <section className="reveal compact">
        <span className="kicker">The immunity challenge</span>
        <h2>{ch.neverTwice.detected && !ch.originalSuite.caught
          ? `A frozen rule caught a failure it had never seen. ${ch.originalSuite.pass} passing tests missed it.`
          : ch.neverTwice.detected ? "The frozen rule detected the held-out failure." : "The frozen rule did not detect the held-out failure."}</h2>
        <div className="duel">
          <div className="side miss"><span className="kicker">Original test suite</span><div className="verdictWord">{ch.originalSuite.caught ? "Caught" : "Missed"}</div>
            <p>{ch.originalSuite.pass} tests passing · {ch.originalSuite.exercisesHoldout ? "exercise this module" : "none touch this module"}</p></div>
          <div className="side hit"><span className="kicker">Frozen NeverTwice rule</span><div className="verdictWord">{ch.neverTwice.detected ? "Detected" : "Missed"}</div>
            <ul>{muts.map((m: any) => <li key={m.mutation}>{m.mutation} → <b>{m.violation ? `“${m.output}”` : String(m.output)}</b></li>)}</ul></div>
        </div>
        <div className="ledger">
          <div><span>Held-out module</span><code>{ch.holdout?.module}</code></div>
          <div><span>Rules frozen</span><b>{ch.frozen?.rules?.map((r: any) => `${r.id} v${r.version}`).join(", ")} at {short(ch.frozen?.commit)}</b></div>
          <div><span>Held-out failure present at freeze</span><b>{ch.frozen?.holdoutPresentAtFreeze ? "yes" : "no"}</b></div>
          <div><span>Fingerprints since freeze</span><Seal ok={ch.rulesUnchangedSinceFreeze} yes="Unchanged" no="Modified" /></div>
          <div><span>Correct version of the same module</span><Seal ok={!ch.negativeControl.falsePositive} yes="No false alarm" no="False alarm" /></div>
        </div>
      </section>
    )}

    <section>
      <div className="sh"><span className="kicker">Learned rules</span><h2>The ornaments on the tree</h2>
        <p>Written by the Guardian Droid, reviewed and merged by a human, enforced on every Vercel build.</p></div>
      {rules.map((r: any) => (
        <article className="parchment" key={r.id}>
          <span className="kicker">{r.id} · version {r.version} · {r.failureClass}</span>
          <h3>{r.title}</h3>
          <p>{r.rule}</p>
          <div className="ledger">
            {r.scope.map((t: any) => { const x = g(`${t.module}#${t.export}`); return (
              <div key={t.module}><span><code>{t.module}</code> · {t.origin}</span>{x ? <Seal ok={x.ok} yes="Protected" no="Violated" /> : <span>not run</span>}</div>); })}
            {(r.exceptions ?? []).map((e: any) => { const x = g(`${e.module}#${e.export}`, true); return (
              <div key={e.module}><span><code>{e.module}</code> · legitimate fallback</span>{x ? <Seal ok={x.ok} yes={`Preserved · “${x.output}”`} no="Changed" /> : <span>not run</span>}</div>); })}
          </div>
          <p className="fine">Incident: {r.incident}</p>
        </article>
      ))}
    </section>

    <section>
      <div className="sh"><span className="kicker">Hunter</span><h2>Checked the whole workshop</h2>
        <p>Hunter parses every exported status function and confirms each finding by running it with its evidence removed.</p></div>
      <div className="twin">
        <article className="parchment"><h3>Found and fixed</h3><div className="ledger">
          {rules.flatMap((r: any) => r.scope).filter((s: any) => /hunter/i.test(s.origin ?? "")).map((s: any) =>
            <div key={s.module}><code>{s.module}</code><span>said “{s.positive?.[0]}” with no evidence</span></div>)}</div></article>
        <article className="parchment"><h3>Scan of today’s code</h3><div className="ledger">
          {hunter ? hunter.scanned.map((s: any) => <div key={s.module + s.export}><code>{s.module}</code>
            {s.confirmed ? <Seal ok={false} yes="" no="Open finding" /> : <Seal ok yes={s.candidate ? "Cleared" : "Not applicable"} no="" />}</div>)
            : <div><span>Hunter has not run.</span></div>}</div></article>
      </div>
    </section>

    <section>
      <div className="sh"><span className="kicker">Paper trail</span><h2>Signed, sealed, delivered</h2></div>
      <article className="parchment"><div className="ledger">
        <div><span>Intake and handoffs</span><b>Vercel Board task msg_9652f09e…_1</b></div>
        <div><span>Fix, rule and Hunter repairs</span><b>Pull request #1 · co-authored by factory-droid[bot] · merged by a human</b></div>
        <div><span>Model calls</span><b>Factory Droid via Vercel AI Gateway</b></div>
        <div><span>Regression check</span><b>Bug reintroduced on a branch → Vercel build refused by the NT-001 gate</b></div>
        {exc && <div><span>Legitimate fallback</span><b>theme preference still falls back to “{exc.output}”</b></div>}
      </div></article>
    </section>
  </>);
}
